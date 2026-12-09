#!/usr/bin/env python3
"""Turn thoughts sent from the app into insights, without ever publishing them in the clear.

The app's Thoughts screen seals each thought on the phone with AES-256-GCM, using a key made on that device, and files
a GitHub issue titled "Thought" whose body holds only a marker, an id, a key check value and the sealed text.
On each refresh this script:

1. reads open thought issues opened by the repository owner (anyone else's are ignored);
2. opens each one with the THOUGHTS_KEY secret (the same key, copied from the app into the repo's secrets);
3. writes an insight: with Claude when ANTHROPIC_API_KEY is set, otherwise a structured breakdown with related cards;
4. seals the thought and its insight with the same key and adds them to data/thoughts.json;
5. comments a short note with no content on the issue and closes it.

Without THOUGHTS_KEY the issues stay open until the secret is added. A thought sealed with a different key gets a
comment and is closed. When Claude is busy the thought waits for the next run (for up to two days, then the basic
breakdown is used). Nothing here can fail the refresh: errors are logged and the script exits 0.

Usage: python3 scripts/thoughts.py [--root DIR] [--now UNIX_SECONDS]
Env:   GITHUB_TOKEN and GITHUB_REPOSITORY (set by Actions); THOUGHTS_KEY;
       ANTHROPIC_API_KEY and THOUGHTS_MODEL (optional, default claude-sonnet-5-5)
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import hashlib
import json
import os
import pathlib
import re
import socket
import time
import urllib.error
import urllib.request

from inbox import UA, GitHub, Net, log, one_line

ROOT = pathlib.Path(__file__).resolve().parent.parent
MARK = "psai-thought"
PREFIX = "psai1"  # sealed-token version; also the AES-GCM associated data
ENC_LABEL = b"psai-thoughts-enc:"
KCV_LABEL = b"psai-thoughts-check:"
MAX_PER_RUN = 10
KEEP = 200
WAIT_FOR_CLAUDE = 2 * 86400  # seconds a thought may wait for Claude before the basic breakdown is used
MODES = {
    "think": "Help me think it through: what's really going on, and what matters most.",
    "decide": "I need to make a decision: lay out the options, the criteria and the trade-offs, and say what you'd do.",
    "plan": "I want a plan: the goal, the constraints, the first steps and how I'll know it's working.",
    "learn": "I want to understand this topic: the core ideas, how they connect, and how to learn it fast.",
    "challenge": "Challenge me: stress-test my thinking, find the weak spots and give me the strongest counter-arguments.",
}
CRISIS = re.compile(r"\b(suicid\w*|kill(ing)? myself|end(ing)? my (own )?life|take my (own )?life|want to die|"
                    r"don'?t want to (live|be alive)|self[- ]?harm\w*|no reason to live|better off dead)\b", re.I)
KINDS = {  # checked in this order when the mode doesn't decide
    "feeling": re.compile(r"\b(feel\w*|anxious|anxiety|worr\w+|afraid|scared|fear\w*|angry|anger|upset|frustrat\w*|stress\w*|"
                          r"overwhelm\w*|sad|lonely|tired|exhausted|nervous|jealous|guilty|ashamed|insecure|burn\w* out)\b", re.I),
    "decision": re.compile(r"\b(should i|or not|vs\.?|versus|choose|choosing|decide|deciding|decision|which (one|option)|whether|"
                           r"pick between)\b", re.I),
    "problem": re.compile(r"\b(problems?|issues?|stuck|not working|fail\w*|struggl\w*|broken|blocked|delay\w*|bugs?|complain\w*|"
                          r"miss(es|ed|ing)?|late|behind schedule|slipp\w*|overrun\w*)\b", re.I),
    "learn": re.compile(r"\b(what is|what are|how does|how do .* work|learn\w*|understand\w*|explain|topic|concept)\b", re.I),
    "plan": re.compile(r"\b(plan\w*|how (do|can|should|would) i|i want to|goal|by (next|the end)|start\w*|launch\w*|build\w*|"
                       r"get (into|a job)|switch\w*|move to)\b", re.I),
    "idea": re.compile(r"\b(idea|what if|could (we|i)|startup|side project|business|product|app)\b", re.I),
}
MODE_KIND = {"decide": "decision", "plan": "plan", "learn": "learn", "challenge": "challenge"}
DEFAULT_CARDS = {
    "decision": ["Pre-mortem", "Dichotomy of control", "The 24-hour rule", "Sunk cost and opportunity cost"],
    "plan": ["Segmenting", "Commander's intent", "OKRs", "Pre-mortem", "Focus blocks"],
    "problem": ["5 Whys", "Issue tree", "ABC model", "OODA loop"],
    "feeling": ["Affect labelling", "Physiological sigh", "ABC model", "Dichotomy of control", "Put it in perspective"],
    "idea": ["Minimum viable product (MVP)", "Jobs to be done", "Pre-mortem", "Segmenting"],
    "learn": ["Feynman technique", "Retrieval practice", "Spaced repetition", "Elaborative interrogation"],
    "challenge": ["Pre-mortem", "Thinking traps", "Conformity pressure", "Detect icebergs"],
    "think": ["Put it in perspective", "Dichotomy of control", "Pre-mortem"],
}
STOP = set("""a about above after again against all also am an and any are aren't as at be because been before being
below between both but by can can't could couldn't did didn't do does doesn't doing don't down during each even few for
from further get got had has have having he her here hers him his how i i'd i'm i've if in into is isn't it it's its
itself just keep know let like make many may me might more most much must my myself need never no nor not now of off on
once one only or other our out over own really same she should so some still such than that that's the their them then
there these they thing things think this those through to too under until up us very want was way we well were what
when where which while who why will with would yes yet you your""".split())


# ------------------------------------------------------------------ sealing (must match js/vault.js)
def b64u(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def unb64u(s: str) -> bytes:
    s = s.strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]*", s):
        raise ValueError("not base64url")
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def parse_key(text: str) -> bytes:
    raw = unb64u(text or "")
    if len(raw) != 32:
        raise ValueError("THOUGHTS_KEY should be the 43-character key from the app")
    return raw


def kcv(key: bytes) -> str:
    """A short fingerprint of the key, so the app can check that the repo holds the same key without revealing it."""
    return hashlib.sha256(KCV_LABEL + key).hexdigest()[:16]


def _aes(key: bytes):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM  # pip install cryptography
    return AESGCM(hashlib.sha256(ENC_LABEL + key).digest())


def seal(key: bytes, obj, iv: bytes | None = None) -> str:
    iv = iv or os.urandom(12)
    data = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()
    return f"{PREFIX}.{b64u(iv)}.{b64u(_aes(key).encrypt(iv, data, PREFIX.encode()))}"


def unseal(key: bytes, token: str):
    parts = (token or "").strip().split(".")
    if len(parts) != 3 or parts[0] != PREFIX:
        raise ValueError("not a sealed thought")
    iv = unb64u(parts[1])
    if len(iv) != 12:
        raise ValueError("bad nonce")
    return json.loads(_aes(key).decrypt(iv, unb64u(parts[2]), PREFIX.encode()))  # raises InvalidTag on a wrong key


# ------------------------------------------------------------------ issues
def parse_issue(issue: dict) -> dict | None:
    body = issue.get("body") or ""
    if MARK not in body:
        return None
    m_id = re.search(r"^id:\s*([A-Za-z0-9_-]{6,40})\s*$", body, re.M)
    m_kcv = re.search(r"^kcv:\s*([0-9a-f]{16})\s*$", body, re.M)
    m_tok = re.search(rf"({PREFIX}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)", body)
    return {"number": issue["number"], "id": m_id.group(1) if m_id else f"issue-{issue['number']}",
            "kcv": m_kcv.group(1) if m_kcv else "", "token": m_tok.group(1) if m_tok else "",
            "created": issue.get("created_at") or ""}


def age_of(created: str, now: float) -> float:
    try:
        return now - dt.datetime.fromisoformat(created.replace("Z", "+00:00")).timestamp()
    except ValueError:
        return 0.0


# ------------------------------------------------------------------ cards
def words(text: str) -> set[str]:
    out = set()
    for w in re.findall(r"[a-z0-9][a-z0-9+#'-]*", str(text).lower()):
        w = w.strip("'-")
        if len(w) < 3 or w in STOP:
            continue
        out.add(w[:-1] if len(w) > 4 and w.endswith("s") and not w.endswith("ss") else w)
    return out


def card_index(lib: dict) -> tuple[dict[str, str], dict[str, dict]]:
    names: dict[str, str] = {}
    by_id: dict[str, dict] = {}
    for c in lib.get("cards", []):
        if c.get("kind") == "qa":
            continue
        by_id[c["id"]] = c
        for n in [c["term"], *c.get("aka", [])]:
            names.setdefault(n.lower(), c["id"])
    return names, by_id


ACRONYM = re.compile(r"^[A-Z][A-Z0-9&/-]{1,7}s?$")


def named_in(c: dict, text: str, low: str) -> bool:
    """True when the thought names the card: its term (any case, plural allowed) or an acronym like RAG (as typed)."""
    short = re.sub(r"\s*\([^)]*\)\s*$", "", c["term"])
    for n in {c["term"], short}:
        if len(n) >= 4 and re.search(rf"(?<![a-z0-9]){re.escape(n.lower())}(?:s|es)?(?![a-z0-9])", low):
            return True
    return any(ACRONYM.match(a) and re.search(rf"(?<![A-Za-z0-9]){re.escape(a)}s?(?![A-Za-z0-9])", text)
               for a in [*c.get("aka", []), *re.findall(r"\(([^)]+)\)", c["term"])])


def related_cards(text: str, lib: dict, k: int = 30, named_only: bool = False) -> list[str]:
    """Card ids that share the most words with the thought; a card the thought names scores highest."""
    q = words(text)
    low = str(text).lower()
    scored = []
    for c in lib.get("cards", []):
        if c.get("kind") == "qa":
            continue
        named = named_in(c, text, low)
        if named_only and not named:
            continue
        score = (3 * len(q & words(c["term"])) + 2 * len(q & words(" ".join(c.get("aka", []))))
                 + min(3, len(q & words(c.get("def", "")))) + (8 if named else 0))
        if score >= 5:
            scored.append((score, c["lvl"], c["id"]))
    scored.sort(key=lambda x: (-x[0], x[1]))
    return [cid for _, _, cid in scored[:k]]


# ------------------------------------------------------------------ insights
def kind_of(text: str, mode: str) -> str:
    """The mode decides when it's specific; otherwise the kind whose words appear most (ties go to the earlier kind)."""
    if mode in MODE_KIND:
        return MODE_KIND[mode]
    scores = {kind: len(rx.findall(text)) for kind, rx in KINDS.items()}
    if len(options_in(text)) == 2 and re.search(r"\?|\bshould\b|\bwhether\b", text, re.I):
        scores["decision"] += 2
    best = max(scores, key=lambda k: scores[k])
    return best if scores[best] else "think"


def title_of(text: str) -> str:
    first = re.split(r"(?<=[.!?])\s|\n", one_line(text, 400).strip(), maxsplit=1)[0]
    ws = first.split()
    return " ".join(ws[:9]).rstrip(",;:") + ("…" if len(ws) > 9 else "")


def options_in(text: str) -> list[str]:
    m = re.search(r"(?:should i|whether to|between)?\s*([^?.!\n]{3,80}?)\s+or\s+([^?.!\n]{3,80})", text, re.I)
    if not m:
        return []
    a = re.sub(r"^(should i|whether to|i should|to)\s+", "", m.group(1).strip(), flags=re.I)
    b = re.sub(r"^(should i|to)\s+", "", m.group(2).strip(), flags=re.I)
    return [x for x in (a, b) if len(x) > 2]


def care_insight(text: str) -> dict:
    return {
        "title": "This sounds really hard",
        "question": "Who can you talk to today?",
        "summary": "It sounds like you're carrying something heavy, and you don't have to work through it alone. Please talk to "
                   "someone you trust today, or call Tele-MANAS on 14416: it's free, open 24 hours and available in many Indian "
                   "languages. If you're in danger right now, call 112.",
        "angles": [{"name": "Right now", "points": ["Message or call one person you trust and tell them how you're feeling",
                                                    "Call Tele-MANAS on 14416 to talk to a trained counsellor"]},
                   {"name": "If you're researching the topic", "points": ["Use Go deeper with Claude below for a full answer"]}],
        "believe": [], "risks": [],
        "next": ["Reach out to someone you trust today", "Call 14416 if you'd like to talk to a counsellor"],
        "ask": [], "cards": [],
    }


def basic_insight(text: str, mode: str, lib: dict) -> dict:
    """A structured breakdown without a language model: the right questions for this kind of thought, plus related cards."""
    names, by_id = card_index(lib)
    kind = kind_of(text, mode)
    opts = options_in(text) if kind == "decision" else []
    T = {
        "decision": dict(
            question="Which option is best for you, and what would tell you so?",
            summary="This is a decision. Before you choose, write down every option (including waiting), the two or three "
                    "things that matter most to you, and how easy each option is to undo. Reversible choices deserve speed; "
                    "one-way doors deserve care.",
            angles=[("Options", [f"Option A: {opts[0]}", f"Option B: {opts[1]}", "Option C: a mix of both, or waiting a few months"]
                     if len(opts) == 2 else ["List every option, including waiting and doing nothing",
                                             "Look for a third option that combines the best of two"]),
                    ("What matters most", ["Pick two or three criteria and weight them", "Score each option from 1 to 5 against each one"]),
                    ("Reversibility", ["Which options could you undo cheaply?", "What does deciding a month later cost you?"])],
            believe=["The options you've listed are the only ones", "You have enough information to decide now"],
            risks=["Sunk cost: weighing what you've already spent instead of what lies ahead",
                   "Deciding under pressure when a night's sleep would help"],
            next=["Put the options and criteria in a simple table today", "Run a pre-mortem on your favourite option",
                  "Ask one person who has made this choice what they'd do again", "Set a date to decide by"],
            ask=["What would you advise a friend in your position?", "Which option would you regret not trying in ten years?"]),
        "plan": dict(
            question="What exactly do you want, by when, and what's the smallest first step?",
            summary="This is a plan. Make the goal specific and dated, find the one constraint that really limits you, and start "
                    "with a step small enough to do this week.",
            angles=[("The goal", ["Describe what done looks like, and by when", "Write why it matters to you in one line"]),
                    ("The constraint", ["Time, money, skills or people: which one is the real bottleneck?",
                                        "What can you stop doing to make room for this?"]),
                    ("First steps", ["Break it into one-week segments", "Put the first step in your calendar"])],
            believe=["You need more preparation before starting", "Motivation will carry you without a routine"],
            risks=["Planning instead of doing", "A goal too vague to know when you've reached it"],
            next=["Write the goal as one dated sentence", "List the first three steps and do the first one this week",
                  "Pick a weekly time to review progress", "Run a pre-mortem: why might this fail?"],
            ask=["What would make this easy?", "Who has done this already, and what did they do first?"]),
        "problem": dict(
            question="What's the real cause, and what can you change?",
            summary="This is a problem to solve. Separate what you know from what you're assuming, find the root cause before "
                    "picking a fix, and try the cheapest fix first.",
            angles=[("Facts and assumptions", ["Write down only what you know for sure", "Mark each assumption and how you could check it"]),
                    ("Root cause", ["Ask why five times", "Look for what changed just before the problem started"]),
                    ("Fixes", ["List three possible fixes", "Start with the one that's cheapest to test"])],
            believe=["The first explanation that came to mind is the right one", "It's entirely in or entirely out of your hands"],
            risks=["Fixing a symptom instead of the cause", "Thinking traps such as \"always\" or \"everything\" thinking"],
            next=["Write the problem as one specific sentence", "Ask why five times and note each answer",
                  "Test one fix this week", "Decide how you'll know it worked"],
            ask=["When did this start, and what changed then?", "Who else is affected, and what do they think the cause is?"]),
        "feeling": dict(
            question="What's driving this feeling, and what part of it can you control?",
            summary="This sounds like a feeling worth slowing down for. Name it, notice the story you're telling yourself about "
                    "what happened, and separate what you can control from what you can't. Feelings pass faster once they're named.",
            angles=[("What happened", ["Describe the event in facts only, as a camera would", "Notice when the feeling started"]),
                    ("The story", ["What are you telling yourself about it?", "Check it for thinking traps such as mind reading or catastrophising"]),
                    ("What you control", ["List what's up to you and what isn't", "Choose one small action from the first list"])],
            believe=["Your first interpretation is the only one", "The feeling will last as long as the situation does"],
            risks=["Ruminating instead of acting", "Deciding something big while the feeling is at its peak"],
            next=["Name the feeling in one or two words", "Do two minutes of cyclic sighing", "Fill in a thought record",
                  "Talk it through with someone you trust"],
            ask=["What would you say to a friend who felt this way?", "Will this matter in five months?"]),
        "idea": dict(
            question="Is this worth pursuing, and what's the cheapest way to find out?",
            summary="This is an idea. Before investing much, be clear about who it's for, what problem it solves for them, and "
                    "the cheapest test that would show whether it works.",
            angles=[("Who it's for", ["Name the person with the problem", "Describe the problem in their words"]),
                    ("Why now", ["What has changed that makes this possible or needed now?", "Who else is trying it?"]),
                    ("The cheapest test", ["What's the smallest version you could try in a week?", "What result would make you stop?"])],
            believe=["People have this problem and care enough to change", "You're the right person to build it"],
            risks=["Building for months before testing", "Falling in love with the solution rather than the problem"],
            next=["Write a one-line pitch", "Talk to three people who might use it", "Build or fake the smallest test",
                  "Set a stop rule before you start"],
            ask=["What would have to be true for this to work?", "Why hasn't someone already done it?"]),
        "learn": dict(
            question="What do you need to understand, and how will you know you've got it?",
            summary="This is a topic to learn. Start with a three-sentence explanation in plain words, test yourself instead of "
                    "rereading, and connect it to something you already know well.",
            angles=[("The core idea", ["Explain it in three sentences, as if to a 12-year-old", "Find the one example that makes it click"]),
                    ("How it connects", ["Link it to two things you already know", "Ask why it works, not just what it is"]),
                    ("Make it stick", ["Test yourself from memory tomorrow and again in three days", "Teach it to someone this week"])],
            believe=["Reading about it is the same as understanding it", "You need to know everything before using it"],
            risks=["The illusion of knowing: it feels familiar, but you can't explain it", "Cramming instead of spacing"],
            next=["Write your three-sentence explanation from memory", "Find one real-world example",
                  "Make five flashcards and test yourself tomorrow", "Use Go deeper with Claude for the details"],
            ask=["Where does your explanation get vague?", "How would you use this at work or in an interview?"]),
        "challenge": dict(
            question="Where could this thinking be wrong?",
            summary="You asked to be challenged. Find the assumption everything rests on, the strongest argument against your "
                    "view, and the evidence that would change your mind.",
            angles=[("The other side", ["Write the strongest case against your view, as its best advocate would",
                                        "Ask who disagrees and what they'd say"]),
                    ("Evidence", ["What evidence supports your view, and how strong is it?", "What evidence would change your mind?"]),
                    ("The load-bearing assumption", ["Which single assumption, if wrong, breaks the whole argument?",
                                                     "How could you test it cheaply?"])],
            believe=["The people who agree with you are representative", "Past results will continue"],
            risks=["Confirmation bias: noticing only what fits", "Groupthink, if everyone around you already agrees"],
            next=["Write the strongest counter-argument in five lines", "Run a pre-mortem on your view",
                  "Ask someone who disagrees to explain why", "Name one result that would make you change your mind"],
            ask=["What would you need to see to change your mind?", "What would a smart critic say first?"]),
        "think": dict(
            question="What's really going on here, and what matters most?",
            summary="Start by getting it out of your head: what you know, what you're assuming, and what you want. Then pick the "
                    "one part that matters most and decide your next small step.",
            angles=[("What you know", ["List the facts", "Mark what's an assumption"]),
                    ("What you want", ["Describe the outcome you'd be happy with", "Name what's getting in the way"]),
                    ("What's next", ["Pick the part that matters most", "Choose one small step for this week"])],
            believe=["You need to solve everything at once", "Your first framing is the right one"],
            risks=["Going round in circles without writing it down", "Waiting for certainty before taking a small step"],
            next=["Write it out for five minutes without stopping", "Circle the one part that matters most",
                  "Decide one small step and put it in your calendar"],
            ask=["If this went well, what would be different?", "Who could help you think this through?"]),
    }
    t = T.get(kind, T["think"])
    cards: list[str] = []
    for cid in related_cards(text, lib, 3, named_only=True) + [names.get(n.lower()) for n in DEFAULT_CARDS.get(kind, [])]:
        if cid and cid in by_id and cid not in cards:
            cards.append(cid)
    return {"title": title_of(text) or "Your thought", "question": t["question"], "summary": t["summary"],
            "angles": [{"name": n, "points": p} for n, p in t["angles"]], "believe": t["believe"], "risks": t["risks"],
            "next": t["next"], "ask": t["ask"], "cards": cards[:5], "kind": kind}


def clean_insight(obj, names: dict[str, str], fallback_title: str) -> dict:
    """Keep only well-formed fields from Claude's answer; raise ValueError if the essentials are missing."""
    if not isinstance(obj, dict):
        raise ValueError("not an object")

    def s(x, n):
        return one_line(x, n) if isinstance(x, str) else ""

    def lst(x, items, n):
        return [one_line(v, n) for v in x if isinstance(v, str) and v.strip()][:items] if isinstance(x, list) else []

    angles = []
    for a in obj.get("angles", []) if isinstance(obj.get("angles"), list) else []:
        if isinstance(a, dict) and s(a.get("name"), 60) and lst(a.get("points"), 4, 260):
            angles.append({"name": s(a.get("name"), 60), "points": lst(a.get("points"), 4, 260)})
    cards: list[str] = []
    for n in lst(obj.get("cards"), 8, 120):
        cid = names.get(n.lower())
        if cid and cid not in cards:
            cards.append(cid)
    out = {"title": s(obj.get("title"), 80) or fallback_title, "question": s(obj.get("question"), 260),
           "summary": s(obj.get("summary"), 1200), "angles": angles[:4], "believe": lst(obj.get("believe"), 4, 260),
           "risks": lst(obj.get("risks"), 4, 260), "next": lst(obj.get("next"), 5, 260), "ask": lst(obj.get("ask"), 3, 260),
           "cards": cards[:5]}
    if not out["summary"] or not out["next"]:
        raise ValueError("insight without a summary or next steps")
    return out


def insight_from_claude(text: str, mode: str, lib: dict, net, key: str, model: str) -> dict:
    names, by_id = card_index(lib)
    shortlist = related_cards(text, lib, 30)
    for n in DEFAULT_CARDS.get(kind_of(text, mode), []):
        cid = names.get(n.lower())
        if cid and cid not in shortlist:
            shortlist.append(cid)
    terms = "; ".join(by_id[c]["term"] for c in shortlist if c in by_id)
    prompt = (
        "You are a sharp, kind thinking partner. Someone has written down a thought or topic that's on their mind and wants "
        "you to rationalise it and bring insights. They're a working professional preparing for consulting, product, data "
        "and AI roles, and training their soft skills and mental strength. Don't assume any other personal details.\n\n"
        f"What they want: {MODES.get(mode, MODES['think'])}\n\n<thought>\n{text}\n</thought>\n\n"
        "Think it through properly: separate facts from assumptions, look at it from a few angles, point out thinking traps "
        "if there are any, and finish with concrete next steps. Be specific to what they wrote, plain-spoken and brief. "
        "If the thought suggests they might harm themselves or someone else, respond with care, encourage them to talk to "
        "someone today, and mention India's free 24/7 Tele-MANAS helpline (14416) in the summary.\n\n"
        "Return only a JSON object with these keys:\n"
        "title: a short title for the thought (at most 8 words)\n"
        "question: the real question underneath it, in one sentence\n"
        "summary: your main insight in two or three sentences\n"
        'angles: 2 to 4 objects like {"name": "a short label", "points": ["2 or 3 short points"]}\n'
        "believe: 1 to 4 assumptions or beliefs worth testing\n"
        "risks: 1 to 4 risks, blind spots or thinking traps\n"
        "next: 2 to 5 concrete next steps for this week, each starting with a verb\n"
        "ask: 1 to 3 questions to ask themselves or someone else\n"
        f"cards: up to 4 names, copied exactly, from this list of techniques and concepts in their app: {terms}"
    )
    resp = net.post_json("https://api.anthropic.com/v1/messages",
                         {"model": model, "max_tokens": 1800, "messages": [{"role": "user", "content": prompt}]},
                         {"x-api-key": key, "anthropic-version": "2023-06-01"})
    out = "".join(b.get("text", "") for b in resp.get("content", []) if b.get("type") == "text")
    m = re.search(r"\{.*\}", out, re.S)
    if not m:
        raise ValueError("no JSON in Claude's answer")
    return clean_insight(json.loads(m.group(0)), names, title_of(text))


class ClaudeNet(Net):
    """A longer timeout than the card writer's: a full insight takes a while to write."""

    def post_json(self, url: str, payload: dict, headers: dict) -> dict:
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), method="POST",
                                     headers={"User-Agent": UA, "content-type": "application/json", **headers})
        with urllib.request.urlopen(req, timeout=150) as r:
            return json.loads(r.read())


class Wait(Exception):
    """Claude is busy or unreachable: try this thought again on the next run."""


def make_insight(text: str, mode: str, lib: dict, net, key: str, model: str, can_wait: bool) -> tuple[dict, str]:
    if CRISIS.search(text):
        return care_insight(text), "care"
    if key:
        try:
            return insight_from_claude(text, mode, lib, net, key, model), "claude"
        except urllib.error.HTTPError as e:
            if e.code in (408, 409, 429, 500, 502, 503, 504, 529) and can_wait:
                raise Wait(f"Claude answered {e.code}") from e
            log(f"  thoughts: Claude answered {e.code}; using the basic breakdown")
        except (urllib.error.URLError, TimeoutError, socket.timeout, ConnectionError) as e:
            if can_wait:
                raise Wait(str(e)[:120]) from e
            log("  thoughts: Claude unreachable for two days; using the basic breakdown")
        except (ValueError, KeyError, TypeError) as e:
            log(f"  thoughts: Claude's answer was unusable ({str(e)[:80]}); using the basic breakdown")
    ins = basic_insight(text, mode, lib)
    ins.pop("kind", None)
    return ins, "basic"


# ------------------------------------------------------------------ main flow
NOTE_DONE = "Insight ready. Open the app, then Thoughts, to read it. It's sealed with your key, so only your devices can open it."
NOTE_KEY = ("This thought was sealed with a different key from the THOUGHTS_KEY secret, so it can't be read. In the app, open "
            "Thoughts > Key to check the key, update the secret if needed, then send the thought again.")
NOTE_BAD = "This thought couldn't be opened: the sealed text looks incomplete. Please send it again from the app."


def iso(now: float) -> str:
    return dt.datetime.fromtimestamp(now, dt.timezone.utc).isoformat(timespec="seconds")


def run(root: pathlib.Path, gh, net, now: float, key_text: str = "", api_key: str = "", model: str = "") -> dict:
    path = root / "data/thoughts.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data.get("items"), list):
            raise ValueError
    except (FileNotFoundError, json.JSONDecodeError, ValueError, AttributeError):
        data = {"v": 1, "kcv": None, "engine": None, "updated": None, "items": []}
    key = None
    if key_text:
        try:
            key = parse_key(key_text)
        except ValueError as e:
            log(f"thoughts: THOUGHTS_KEY isn't valid ({e}); thoughts stay open")
    engine = "claude" if api_key else "basic"
    check = kcv(key) if key else None
    changed = data.get("kcv") != check or data.get("engine") != engine
    data["kcv"], data["engine"] = check, engine
    issues = [p for i in gh.open_issues() if gh.is_owner(i) and (p := parse_issue(i))]
    if issues and not key:
        log(f"thoughts: {len(issues)} thought(s) waiting; add the THOUGHTS_KEY secret to read them")
        issues = []
    lib = json.loads((root / "data/library.json").read_text(encoding="utf-8"))
    fresh: list[dict] = []
    counts = {"done": 0, "waiting": 0, "errors": 0}
    for it in issues[:MAX_PER_RUN]:
        item = {"id": it["id"], "issue": it["number"], "at": int(now)}
        note = NOTE_DONE
        try:
            if it["kcv"] and it["kcv"] != check:
                raise PermissionError("key")
            try:
                payload = unseal(key, it["token"])
            except Exception as e:  # noqa: BLE001  wrong key or damaged text
                raise PermissionError("bad" if it["kcv"] or not it["token"] else "key") from e
            text = str(payload.get("text") or "").strip()[:4000] if isinstance(payload, dict) else ""
            if not text:
                raise PermissionError("bad")
            mode = payload.get("mode") if payload.get("mode") in MODES else "think"
            insight, used = make_insight(text, mode, lib, net, api_key, model, age_of(it["created"], now) < WAIT_FOR_CLAUDE)
            item["engine"] = used
            item["token"] = seal(key, {"v": 1, "id": it["id"], "text": text, "mode": mode, "at": payload.get("at"),
                                       "engine": used, "made": iso(now), "insight": insight})
            counts["done"] += 1
        except Wait as e:
            log(f"  thoughts: #{it['number']} waits for the next run ({e})")
            counts["waiting"] += 1
            continue
        except PermissionError as e:
            item["error"] = str(e)
            note = NOTE_KEY if str(e) == "key" else NOTE_BAD
            counts["errors"] += 1
        fresh.append(item)
        try:
            gh.comment(it["number"], note)
            gh.close(it["number"])
        except Exception as e:  # noqa: BLE001  the insight is saved; the issue is closed next time
            log(f"  thoughts: couldn't update issue #{it['number']} ({str(e)[:120]})")
    if fresh:
        ids = {x["id"] for x in fresh}
        data["items"] = (fresh + [x for x in data["items"] if x.get("id") not in ids])[:KEEP]
        changed = True
    if changed:
        data["updated"] = iso(now)
        path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    log(f"thoughts: {counts['done']} insight(s), {counts['waiting']} waiting, {counts['errors']} unreadable; engine {engine}"
        f"{'' if key else ', no THOUGHTS_KEY'}")
    return counts


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", type=pathlib.Path, default=ROOT)
    ap.add_argument("--now", type=float)
    args = ap.parse_args()
    token, repo = os.environ.get("GITHUB_TOKEN", "").strip(), os.environ.get("GITHUB_REPOSITORY", "").strip()
    if not token or not repo:
        log("thoughts: GITHUB_TOKEN or GITHUB_REPOSITORY not set; skipping")
        return 0
    model = os.environ.get("THOUGHTS_MODEL", "").strip() or "claude-sonnet-5-5"
    try:
        run(args.root, GitHub(token, repo), ClaudeNet(), args.now or time.time(), os.environ.get("THOUGHTS_KEY", "").strip(),
            os.environ.get("ANTHROPIC_API_KEY", "").strip(), model)
    except Exception as e:  # noqa: BLE001  never break the refresh
        log(f"thoughts: skipped after an error: {str(e)[:200]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
