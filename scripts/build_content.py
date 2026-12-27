#!/usr/bin/env python3
"""Build data/library.json from the Markdown sources in content/.

Format (one entry per '## ' heading):

    # Category name          <- applies to the entries that follow
    ## Entry title
    key: value               <- a field
    more text                <- continues the previous field (new line)

Card keys:      aka, lvl, def, why, ex, f, rel, buzz, src, code
                kind: qa marks an interview question (title = question) with
                test (what's tested), def (how to answer), ex (model answer),
                code, fu (follow-ups), story (make it yours)
Inbox keys:     card keys plus track (ai|consult|pm|data|soft|mind|saas|mentalist) and added (date);
                content/inbox.md holds words dropped in the app (scripts/inbox.py).
                Problems in inbox.md are warnings, never build failures.
Case keys:      type, firm, lvl, time, prompt, clarify, structure, data,
                analysis, reco, tests, traps, fingertips
Guess keys:     lvl, type, answer, ans, approach, check, tips
Question keys:  cat, lvl, q, ok, no (repeatable), exp     ('# ' = track id)
Guide keys:     guides.md: '# ' = guide; '## About' has for, blurb, time, lvl, play, rel;
                other '## ' entries are steps (goal, do, say, avoid, why) or, with kind: kit, side boxes
Practice keys:  practice.md: '# Ladder' rungs (lvl, do); '# Speaking prompts' (titles only);
                other '# ' = area, entries have lvl, time, do, tip, why, guide, rel, kind (speak)
Plan keys:      mind_plan.md: '# ' = block, each '## ' = one day of the 30-day programme, in order:
                time, do, why, card (names separated by ;), tool, reflect
                mentalist_plan.md: the same for the 42-day Mentalist programme, with learn, drill, do and reflect
                on every day, and one or more tools separated by ;
Routine keys:   routines.md: each '## ' = one piece to perform: lvl, time, need, blurb, secret, do, say, fix, tool, card
Number keys:    numbers.md: '# ' = field, each '## ' = one number: v, n, fmt, unit, asof, src, note, max
Speak keys:     speak.md: '# ' = set (Fit and motivation, Behavioural (STAR), Case openers,
                Insurance and operations, Firm-specific), each '## ' = a question to answer out loud:
                id, secs, test, shape, ex, fu, tips, tags, firm, core, link

Run:  python3 scripts/build_content.py          (exit 1 on errors)
"""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
OUT = ROOT / "data" / "library.json"

TRACKS = {
    "ai": {"name": "AI & Agentic", "files": ["ai.md"]},
    "consult": {"name": "Consulting", "files": ["consulting.md"]},
    "pm": {"name": "PM, Lean & Six Sigma", "files": ["pm.md"]},
    "data": {"name": "Data & Business Analysis", "files": ["data.md", "interview.md"]},
    "soft": {"name": "Soft Skills", "files": ["soft.md"]},
    "mind": {"name": "Mental Strength", "files": ["mind.md"]},
    "saas": {"name": "B2B SaaS", "files": ["saas.md"]},
    "mentalist": {"name": "Mentalist", "files": ["mentalist.md"]},
}
CARD_KEYS = {"aka", "lvl", "def", "why", "ex", "f", "rel", "buzz", "src", "code", "kind", "test", "fu", "story"}
INBOX_KEYS = CARD_KEYS | {"track", "added"}
INBOX = "inbox.md"
YOUR_WORDS = "Your words"
CASE_KEYS = {"type", "firm", "lvl", "time", "prompt", "clarify", "structure", "data",
             "analysis", "reco", "tests", "traps", "fingertips"}
GUESS_KEYS = {"lvl", "type", "answer", "ans", "approach", "check", "tips", "added"}
Q_KEYS = {"cat", "lvl", "q", "ok", "no", "exp", "added"}
# written by scripts/fresh.py each day (only when ANTHROPIC_API_KEY is set); same formats, plus 'added: YYYY-MM-DD'
FRESH_QUESTIONS = "fresh_questions.md"
FRESH_PUZZLES = "fresh_puzzles.md"
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
GUIDE_KEYS = {"for", "blurb", "time", "lvl", "play", "rel", "goal", "do", "say", "avoid", "why", "kind"}
PRACTICE_KEYS = {"lvl", "time", "do", "tip", "why", "guide", "rel", "kind"}
AREAS = {"conversation": "Conversation", "listening": "Listening", "speaking": "Speaking",
         "presence": "Presence", "mindset": "Mindset", "relationships": "Relationships"}
RUNGS = 6
PLAN_KEYS = {"time", "do", "why", "card", "tool", "reflect"}
PLAN_TOOLS = {"breathe": {"box", "sigh"}, "kims": {"1", "2", "3"}, "record": {"abc", "aar"}, "numbers": set()}
PLAN_DAYS = 30
# the Mentalist programme: every day has the same four steps, and its drills open in the gym
GYM_LEVELS = {"1", "2", "3"}
GYM_TOOLS = {"witness": GYM_LEVELS, "spot": GYM_LEVELS, "faces": GYM_LEVELS, "list": GYM_LEVELS, "digits": GYM_LEVELS,
             "square": GYM_LEVELS, "choice": {"1"}, "calibrate": {"1"}, "kims": GYM_LEVELS,
             "maths": {"", "tricks", "calendar", "cubes"}, "numbers": {""}, "quiz": {""}, "speak": {""}}
MENTALIST_KEYS = {"time", "learn", "drill", "tool", "do", "card", "reflect"}
MENTALIST_WEEKS, WEEK = 6, 7
ROUTINE_KEYS = {"lvl", "time", "need", "blurb", "secret", "do", "say", "fix", "tool", "card"}
NUMBER_KEYS = {"v", "n", "fmt", "unit", "asof", "src", "note", "max"}
NUMBER_FMTS = {"count", "intl", "inr", "usd", "pct", "num"}
LIST_KEYS = {"no"}
SPEAK_FILE = "speak.md"
SPEAK_KEYS = {"id", "secs", "test", "shape", "ex", "fu", "tips", "tags", "firm", "core", "link"}
SPEAK_SETS = {"Fit and motivation": "fit", "Behavioural (STAR)": "story", "Case openers": "case",
              "Insurance and operations": "domain", "Firm-specific": "firm"}
SPEAK_FIRMS = {"deloitte", "ey", "kpmg", "pwc"}

KEY_RE = re.compile(r"^([a-z]+):\s?(.*)$")
UNITS = {
    "k": 1e3, "thousand": 1e3, "l": 1e5, "lakh": 1e5, "lakhs": 1e5, "lac": 1e5,
    "cr": 1e7, "crore": 1e7, "crores": 1e7, "m": 1e6, "mn": 1e6, "million": 1e6,
    "b": 1e9, "bn": 1e9, "billion": 1e9, "t": 1e12, "tn": 1e12, "trillion": 1e12,
}

errors: list[str] = []
warnings: list[str] = []


def slug(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:60] or "x"


def parse_num(text: str) -> float | None:
    """'1.4M', '14 lakh', '2,50,000', '3e6', '1.2 bn' -> float."""
    t = text.strip().lower().replace(",", "").replace("₹", "").replace("$", "")
    m = re.match(r"^~?\s*([0-9]*\.?[0-9]+(?:e[0-9]+)?)\s*([a-z]*)", t)
    if not m:
        return None
    val = float(m.group(1))
    unit = m.group(2)
    if unit:
        if unit not in UNITS:
            return None
        val *= UNITS[unit]
    return val


def parse_file(path: pathlib.Path, allowed: set[str]) -> list[dict]:
    """Generic parser -> list of {title, cat, fields:{...}, line}."""
    entries: list[dict] = []
    cat = ""
    cur: dict | None = None
    field: str | None = None
    for n, raw in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.rstrip()
        if line.startswith("<!--") or line.strip() == "---":
            continue
        if line.startswith("## "):
            cur = {"title": line[3:].strip(), "cat": cat, "fields": {}, "line": n}
            entries.append(cur)
            field = None
            continue
        if line.startswith("# "):
            cat = line[2:].strip()
            cur, field = None, None
            continue
        if cur is None:
            continue
        m = KEY_RE.match(line)
        if m and m.group(1) in allowed:
            key, val = m.group(1), m.group(2).strip()
            if key in LIST_KEYS:
                cur["fields"].setdefault(key, []).append(val)
            else:
                if key in cur["fields"]:
                    errors.append(f"{path.name}:{n} duplicate field '{key}' in '{cur['title']}'")
                cur["fields"][key] = val
            field = key
            continue
        if not line.strip():
            continue
        if field is None:
            errors.append(f"{path.name}:{n} text outside a field in '{cur['title']}': {line[:60]}")
            continue
        f = cur["fields"]
        if field in LIST_KEYS:
            f[field][-1] += "\n" + line.strip()
        else:
            f[field] = (f[field] + "\n" + line.strip()).strip()
    return entries


def lvl_of(fields: dict, where: str) -> int:
    try:
        v = int(fields.get("lvl", "1"))
        if v not in (1, 2, 3):
            raise ValueError
        return v
    except ValueError:
        errors.append(f"{where}: lvl must be 1, 2 or 3")
        return 1


def split_term(title: str) -> tuple[str, list[str]]:
    """'Retrieval-augmented generation (RAG)' -> ('Retrieval-augmented generation (RAG)', ['RAG', 'Retrieval-augmented generation'])."""
    aliases = []
    m = re.match(r"^(.*?)\s*\(([^)]+)\)\s*$", title)
    if m:
        aliases.append(m.group(2).strip())
        aliases.append(m.group(1).strip())
    return title, aliases


def make_card(e: dict, tid: str, where: str) -> dict:
    f = e["fields"]
    if not e["cat"]:
        errors.append(f"{where}: card before any '# Category' line")
    if not f.get("def"):
        errors.append(f"{where}: missing def")
    kind = f.get("kind", "").strip()
    if kind and kind != "qa":
        errors.append(f"{where}: kind must be 'qa'")
    term, auto_alias = (e["title"], []) if kind == "qa" else split_term(e["title"])
    aka = [a.strip() for a in f.get("aka", "").split(",") if a.strip()]
    for a in auto_alias:
        if a.lower() not in {x.lower() for x in aka}:
            aka.append(a)
    card = {
        "id": f"{tid}:{slug(term)}",
        "track": tid,
        "cat": e["cat"],
        "term": term,
        "aka": aka,
        "lvl": lvl_of(f, where),
        "def": f.get("def", ""),
    }
    if kind:
        card["kind"] = kind
    for k in ("why", "ex", "f", "src", "code", "test", "fu", "story"):
        if f.get(k):
            card[k] = f[k]
    if f.get("rel"):
        card["rel"] = [r.strip() for r in f["rel"].split(";") if r.strip()]
    if f.get("buzz", "").lower() in ("off", "no", "0"):
        card["nobuzz"] = 1
    return card


def build_inbox(cards: list[dict], tracks_meta: dict) -> None:
    """Cards made from words dropped in the app. Anything wrong here is a warning: the build must not fail."""
    path = CONTENT / INBOX
    if not path.exists():
        return
    n_err = len(errors)
    entries = parse_file(path, INBOX_KEYS)
    warnings.extend(f"(inbox) {e}" for e in errors[n_err:])
    del errors[n_err:]
    seen = {c["id"] for c in cards}
    names = {n.lower() for c in cards for n in [c["term"], *c["aka"]]}
    for e in entries:
        f = e["fields"]
        where = f"{INBOX}:{e['line']} '{e['title']}'"
        tid = f.get("track", "").strip().lower()
        if tid not in TRACKS:
            warnings.append(f"{where}: track must be one of {sorted(TRACKS)}; skipped")
            continue
        n_err = len(errors)
        card = make_card({**e, "cat": e["cat"] or YOUR_WORDS}, tid, where)
        if len(errors) > n_err:
            warnings.extend(f"(inbox) {x}; skipped" for x in errors[n_err:])
            del errors[n_err:]
            continue
        if card["id"] in seen or card["term"].lower() in names:
            warnings.append(f"{where}: already in the library; skipped")
            continue
        card["inbox"] = 1
        if f.get("added"):
            card["added"] = f["added"].strip()
        cards.append(card)
        seen.add(card["id"])
        names.update(n.lower() for n in [card["term"], *card["aka"]])
        if card["cat"] not in tracks_meta[tid]["cats"]:
            tracks_meta[tid]["cats"].append(card["cat"])


def name_index(cards: list[dict]) -> dict[str, str]:
    index: dict[str, str] = {}
    for c in cards:
        for name in [c["term"], *c["aka"]]:
            index.setdefault(name.lower(), c["id"])
    return index


def resolve_rel(names: list[str], index: dict[str, str], owner: str) -> list[dict]:
    out = []
    for r in names:
        rid = index.get(r.lower())
        if not rid:
            warnings.append(f"{owner}: related term not found -> '{r}'")
        if rid != owner:
            out.append({"t": r, "id": rid} if rid else {"t": r})
    return out


def build_cards() -> tuple[list[dict], dict]:
    cards: list[dict] = []
    tracks_meta = {}
    for tid, meta in TRACKS.items():
        cats: list[str] = []
        for fname in meta["files"]:
            path = CONTENT / fname
            for e in parse_file(path, CARD_KEYS):
                card = make_card(e, tid, f"{path.name}:{e['line']} '{e['title']}'")
                cards.append(card)
                if e["cat"] and e["cat"] not in cats:
                    cats.append(e["cat"])
        tracks_meta[tid] = {"name": meta["name"], "cats": cats}
    build_inbox(cards, tracks_meta)

    # resolve 'rel' terms to ids
    index = name_index(cards)
    for c in cards:
        if "rel" in c:
            c["rel"] = resolve_rel(c["rel"], index, c["id"])
    seen = set()
    for c in cards:
        if c["id"] in seen:
            errors.append(f"duplicate card id {c['id']}")
        seen.add(c["id"])
    for tid in tracks_meta:
        tracks_meta[tid]["count"] = sum(1 for c in cards if c["track"] == tid)
    return cards, tracks_meta


def build_cases() -> list[dict]:
    out = []
    path = CONTENT / "cases.md"
    for e in parse_file(path, CASE_KEYS):
        f = e["fields"]
        where = f"{path.name}:{e['line']} '{e['title']}'"
        for req in ("prompt", "structure", "reco"):
            if not f.get(req):
                errors.append(f"{where}: missing {req}")
        case = {"id": "case:" + slug(e["title"]), "title": e["title"], "cat": e["cat"],
                "lvl": lvl_of(f, where)}
        for k in CASE_KEYS - {"lvl"}:
            if f.get(k):
                case[k] = f[k]
        if "time" in case:
            try:
                case["time"] = int(case["time"])
            except ValueError:
                errors.append(f"{where}: time must be minutes (int)")
        out.append(case)
    return out


def content_files(*names: str) -> list[pathlib.Path]:
    """The first file must exist; the rest (written by the refresh) are optional."""
    return [CONTENT / names[0]] + [CONTENT / n for n in names[1:] if (CONTENT / n).exists()]


def added_of(f: dict, where: str) -> str | None:
    if not f.get("added"):
        return None
    if not DATE_RE.match(f["added"].strip()):
        errors.append(f"{where}: added must be a date like 2026-12-13")
        return None
    return f["added"].strip()


def build_guesses() -> list[dict]:
    out = []
    seen: set[str] = set()
    for path, e in ((p, e) for p in content_files("guesstimates.md", FRESH_PUZZLES) for e in parse_file(p, GUESS_KEYS)):
        f = e["fields"]
        where = f"{path.name}:{e['line']} '{e['title']}'"
        for req in ("answer", "approach"):
            if not f.get(req):
                errors.append(f"{where}: missing {req}")
        g = {"id": "g:" + slug(e["title"]), "title": e["title"], "cat": e["cat"],
             "lvl": lvl_of(f, where)}
        if g["id"] in seen:
            errors.append(f"{where}: a guesstimate with this title already exists")
        seen.add(g["id"])
        for k in ("type", "answer", "approach", "check", "tips"):
            if f.get(k):
                g[k] = f[k]
        if added_of(f, where):
            g["added"] = f["added"].strip()
        if f.get("ans"):
            num = parse_num(f["ans"])
            if num is None:
                errors.append(f"{where}: cannot parse ans '{f['ans']}'")
            else:
                g["ans"] = num
        else:
            errors.append(f"{where}: missing numeric ans")
        out.append(g)
    return out


def stands_out(ok: str, no: list[str]) -> bool:
    """True if you could spot the right answer by its length alone, without knowing anything."""
    return len(ok) > 24 and len(ok) > 1.15 * max(len(n) for n in no)


def build_questions(track_ids: set[str]) -> list[dict]:
    out = []
    seen: set[str] = set()
    for path, e in ((p, e) for p in content_files("questions.md", FRESH_QUESTIONS) for e in parse_file(p, Q_KEYS)):
        f = e["fields"]
        track = e["cat"].strip().lower()
        where = f"{path.name}:{e['line']}"
        if track not in track_ids:
            errors.append(f"{where}: '# {e['cat']}' must be one of {sorted(track_ids)}")
        if not f.get("q") or not f.get("ok") or len(f.get("no", [])) < 2:
            errors.append(f"{where}: question needs q, ok and at least two no")
            continue
        if stands_out(f["ok"], f["no"]):
            errors.append(f"{where}: the right answer is noticeably longer than every wrong one, so it gives itself away")
        qid = "q:" + track + ":" + hashlib.sha1(f["q"].encode()).hexdigest()[:8]
        if qid in seen:
            errors.append(f"{where}: duplicate question")
            continue
        seen.add(qid)
        q = {"id": qid, "track": track, "cat": f.get("cat", ""), "lvl": lvl_of(f, where),
             "q": f["q"], "ok": f["ok"], "no": f["no"], "exp": f.get("exp", "")}
        if added_of(f, where):
            q["added"] = f["added"].strip()
        out.append(q)
    return out


def build_guides(index: dict[str, str]) -> list[dict]:
    path = CONTENT / "guides.md"
    guides: dict[str, dict] = {}
    for e in parse_file(path, GUIDE_KEYS):
        f, where = e["fields"], f"{path.name}:{e['line']} '{e['title']}'"
        if not e["cat"]:
            errors.append(f"{where}: entry before any '# Guide title' line")
            continue
        gid = slug(e["cat"])
        g = guides.setdefault(gid, {"id": gid, "title": e["cat"], "steps": [], "kits": []})
        if e["title"].lower() == "about":
            for k in ("for", "blurb", "play"):
                if not f.get(k):
                    errors.append(f"{where}: About needs {k}")
            g.update({k: f[k] for k in ("for", "blurb", "time", "play") if f.get(k)})
            g["lvl"] = lvl_of(f, where)
            if f.get("rel"):
                g["rel"] = resolve_rel([r.strip() for r in f["rel"].split(";") if r.strip()], index, f"guide:{gid}")
            continue
        kind = f.get("kind", "").strip()
        if kind not in ("", "kit"):
            errors.append(f"{where}: kind must be 'kit'")
        if not (f.get("do") or f.get("say")):
            errors.append(f"{where}: needs do or say")
        part = {"title": e["title"], **{k: f[k] for k in ("goal", "do", "say", "avoid", "why") if f.get(k)}}
        (g["kits"] if kind == "kit" else g["steps"]).append(part)
    for g in guides.values():
        if "blurb" not in g:
            errors.append(f"{path.name}: guide '{g['title']}' has no '## About'")
        if len(g["steps"]) < 3:
            errors.append(f"{path.name}: guide '{g['title']}' needs at least three steps")
    return list(guides.values())


def build_practice(index: dict[str, str], guides: list[dict]) -> dict:
    path = CONTENT / "practice.md"
    by_title = {g["title"].lower(): g["id"] for g in guides}
    ladder, items, prompts, seen = [], [], [], set()
    for e in parse_file(path, PRACTICE_KEYS):
        f, where, cat = e["fields"], f"{path.name}:{e['line']} '{e['title']}'", e["cat"].strip().lower()
        if cat == "speaking prompts":
            prompts.append(e["title"])
            continue
        try:
            lvl = int(f.get("lvl", "1"))
        except ValueError:
            lvl = 0
        if cat == "ladder":
            if lvl != len(ladder) + 1 or not f.get("do"):
                errors.append(f"{where}: ladder rungs need do and lvl 1..{RUNGS} in order")
            ladder.append({"lvl": lvl, "name": e["title"], "do": f.get("do", "")})
            continue
        if cat not in AREAS:
            errors.append(f"{where}: '# {e['cat']}' must be Ladder, Speaking prompts or one of {sorted(AREAS.values())}")
            continue
        top = RUNGS if cat == "conversation" else 3
        if not 1 <= lvl <= top:
            errors.append(f"{where}: lvl must be 1..{top}")
        if not f.get("do"):
            errors.append(f"{where}: missing do")
        pid = "p:" + slug(e["title"])
        if pid in seen:
            errors.append(f"{where}: duplicate practice title")
        seen.add(pid)
        item = {"id": pid, "area": cat, "title": e["title"], "lvl": lvl,
                **{k: f[k] for k in ("time", "do", "tip", "why") if f.get(k)}}
        if f.get("kind"):
            if f["kind"].strip() != "speak":
                errors.append(f"{where}: kind must be 'speak'")
            item["kind"] = f["kind"].strip()
        if f.get("guide"):
            gid = by_title.get(f["guide"].strip().lower())
            if not gid:
                errors.append(f"{where}: guide '{f['guide']}' not found in guides.md")
            item["guide"] = gid
        if f.get("rel"):
            item["rel"] = resolve_rel([r.strip() for r in f["rel"].split(";") if r.strip()], index, pid)
        items.append(item)
    if len(ladder) != RUNGS:
        errors.append(f"{path.name}: the ladder needs {RUNGS} rungs, found {len(ladder)}")
    for rung in range(1, RUNGS + 1):
        if not any(i["area"] == "conversation" and i["lvl"] == rung for i in items):
            errors.append(f"{path.name}: no conversation practice for ladder rung {rung}")
    for area in AREAS:
        if area != "conversation" and not any(i["area"] == area and i["lvl"] == 1 for i in items):
            errors.append(f"{path.name}: area {AREAS[area]} needs at least one lvl 1 practice")
    if len(prompts) < 10:
        errors.append(f"{path.name}: add at least 10 speaking prompts")
    return {"ladder": ladder, "areas": AREAS, "items": items, "prompts": prompts}


def build_mind_plan(index: dict[str, str]) -> dict:
    """The 30-day Mental Strength programme. Every day needs something to do and at least one card behind it."""
    path = CONTENT / "mind_plan.md"
    blocks: list[str] = []
    days: list[dict] = []
    for e in parse_file(path, PLAN_KEYS):
        f, where = e["fields"], f"{path.name}:{e['line']} '{e['title']}'"
        if not e["cat"]:
            errors.append(f"{where}: day before any '# Block' line")
            continue
        if e["cat"] not in blocks:
            blocks.append(e["cat"])
        if not f.get("do"):
            errors.append(f"{where}: missing do")
        day = {"n": len(days) + 1, "block": blocks.index(e["cat"]), "title": e["title"],
               **{k: f[k] for k in ("time", "do", "why", "reflect") if f.get(k)}}
        if f.get("tool"):
            tool, _, mode = f["tool"].strip().partition(":")
            if tool not in PLAN_TOOLS or (mode and mode not in PLAN_TOOLS[tool]) or (not mode and PLAN_TOOLS[tool]):
                errors.append(f"{where}: tool must be one of {', '.join(sorted(f'{t}:{m}' if m else t for t, ms in PLAN_TOOLS.items() for m in (ms or {''})))}")
            day["tool"] = f["tool"].strip()
        names = [r.strip() for r in f.get("card", "").split(";") if r.strip()]
        if not names:
            errors.append(f"{where}: needs at least one card")
        day["cards"] = []
        for name in names:
            cid = index.get(name.lower())
            if cid:
                day["cards"].append(cid)
            else:
                errors.append(f"{where}: card '{name}' not found")
        days.append(day)
    if len(days) != PLAN_DAYS:
        errors.append(f"{path.name}: the programme needs {PLAN_DAYS} days, found {len(days)}")
    return {"blocks": blocks, "days": days}


def gym_tools(text: str, where: str) -> list[str]:
    out = []
    for spec in [t.strip() for t in text.split(";") if t.strip()]:
        tool, _, mode = spec.partition(":")
        if tool not in GYM_TOOLS or mode not in GYM_TOOLS[tool]:
            errors.append(f"{where}: unknown drill '{spec}'")
        out.append(spec)
    return out


def card_ids(text: str, index: dict[str, str], where: str) -> list[str]:
    out = []
    for name in [r.strip() for r in text.split(";") if r.strip()]:
        cid = index.get(name.lower())
        if cid:
            out.append(cid)
        else:
            errors.append(f"{where}: card '{name}' not found")
    if not out:
        errors.append(f"{where}: needs at least one card")
    return out


def build_mentalist(index: dict[str, str]) -> dict:
    """The 42-day Mentalist programme (a week per skill, day 7 is a test) and the pieces to perform."""
    path = CONTENT / "mentalist_plan.md"
    weeks: list[str] = []
    days: list[dict] = []
    for e in parse_file(path, MENTALIST_KEYS):
        f, where = e["fields"], f"{path.name}:{e['line']} '{e['title']}'"
        if not e["cat"]:
            errors.append(f"{where}: day before any '# Week' line")
            continue
        if e["cat"] not in weeks:
            weeks.append(e["cat"])
        for req in ("time", "learn", "drill", "tool", "do", "reflect"):
            if not f.get(req):
                errors.append(f"{where}: missing {req}")
        days.append({"n": len(days) + 1, "block": weeks.index(e["cat"]), "title": e["title"],
                     **{k: f[k] for k in ("time", "learn", "drill", "do", "reflect") if f.get(k)},
                     "tools": gym_tools(f.get("tool", ""), where), "cards": card_ids(f.get("card", ""), index, where)})
    if len(weeks) != MENTALIST_WEEKS or [sum(d["block"] == i for d in days) for i in range(len(weeks))] != [WEEK] * len(weeks):
        errors.append(f"{path.name}: the programme needs {MENTALIST_WEEKS} weeks of {WEEK} days")
    path = CONTENT / "routines.md"
    shows: list[dict] = []
    for e in parse_file(path, ROUTINE_KEYS):
        f, where = e["fields"], f"{path.name}:{e['line']} '{e['title']}'"
        for req in ("need", "blurb", "secret", "do", "say", "fix", "tool"):
            if not f.get(req):
                errors.append(f"{where}: missing {req}")
        shows.append({"id": "show:" + slug(e["title"]), "title": e["title"], "lvl": lvl_of(f, where),
                      **{k: f[k] for k in ("time", "need", "blurb", "secret", "do", "say", "fix") if f.get(k)},
                      "tools": gym_tools(f.get("tool", ""), where), "cards": card_ids(f.get("card", ""), index, where)})
    if len({s["id"] for s in shows}) != len(shows):
        errors.append(f"{path.name}: two routines share a title")
    return {"blocks": weeks, "days": days, "shows": shows}


def build_numbers() -> list[dict]:
    """Fingertip numbers by field. Entries with n and fmt also feed the Numbers sprint."""
    path = CONTENT / "numbers.md"
    fields: list[dict] = []
    seen: set[str] = set()
    for e in parse_file(path, NUMBER_KEYS):
        f, where = e["fields"], f"{path.name}:{e['line']} '{e['title']}'"
        if not e["cat"]:
            errors.append(f"{where}: number before any '# Field' line")
            continue
        if not f.get("v"):
            errors.append(f"{where}: missing v")
        nid = "n:" + slug(f"{e['cat']} {e['title']}")
        if nid in seen:
            errors.append(f"{where}: duplicate title in this field")
        seen.add(nid)
        item = {"id": nid, "label": e["title"], **{k: f[k] for k in ("v", "unit", "asof", "src", "note") if f.get(k)}}
        if f.get("n"):
            fmt = f.get("fmt", "").strip()
            try:
                val = float(f["n"].replace(",", "").replace("_", ""))
            except ValueError:
                val = None
            if val is None or val <= 0:
                errors.append(f"{where}: n must be a positive number, e.g. 1.48e9")
            elif fmt not in NUMBER_FMTS:
                errors.append(f"{where}: fmt must be one of {sorted(NUMBER_FMTS)}")
            elif fmt == "pct" and val >= 100:
                errors.append(f"{where}: a pct must be under 100")
            else:
                item["n"], item["fmt"] = val, fmt
            if f.get("max"):
                try:
                    cap = float(f["max"].replace(",", ""))
                except ValueError:
                    cap = 0
                if val is None or cap <= val:
                    errors.append(f"{where}: max must be a number above n")
                else:
                    item["max"] = cap
        elif f.get("fmt"):
            errors.append(f"{where}: fmt without n")
        group = next((g for g in fields if g["field"] == e["cat"]), None)
        if group is None:
            group = {"field": e["cat"], "items": []}
            fields.append(group)
        group["items"].append(item)
    if sum(1 for g in fields for i in g["items"] if "n" in i) < 40:
        errors.append(f"{path.name}: give at least 40 numbers an n and fmt for the Numbers sprint")
    return fields


def build_speak() -> dict:
    """speak.md -> {sets: [{id, name}], questions: [...]} for Speak mode (questions answered out loud)."""
    path = CONTENT / SPEAK_FILE
    if not path.exists():
        return {"sets": [], "questions": []}
    sets: list[dict] = []
    questions: list[dict] = []
    seen: set[str] = set()
    for e in parse_file(path, SPEAK_KEYS):
        f = e["fields"]
        where = f"{path.name}:{e['line']} '{e['title'][:50]}'"
        sid = SPEAK_SETS.get(e["cat"])
        if not sid:
            errors.append(f"{where}: unknown set '{e['cat']}'")
            continue
        if not any(x["id"] == sid for x in sets):
            sets.append({"id": sid, "name": e["cat"]})
        for req in ("secs", "test", "shape"):
            if not f.get(req):
                errors.append(f"{where}: missing {req}")
        try:
            secs = int(f.get("secs", "0"))
            if not 20 <= secs <= 300:
                raise ValueError
        except ValueError:
            errors.append(f"{where}: secs must be a whole number from 20 to 300")
            secs = 90
        qid = "s:" + slug(f.get("id") or e["title"])
        if qid in seen:
            errors.append(f"{where}: duplicate question id {qid}")
        seen.add(qid)
        q = {"id": qid, "set": sid, "q": e["title"], "secs": secs}
        for k in ("test", "shape", "ex", "fu", "tips", "link"):
            if f.get(k):
                q[k] = f[k]
        tags = [t.strip().lower() for t in f.get("tags", "").split(",") if t.strip()]
        if tags:
            q["tags"] = tags
        if f.get("firm"):
            firm = f["firm"].strip().lower()
            if firm in SPEAK_FIRMS:
                q["firm"] = firm
            else:
                errors.append(f"{where}: firm must be one of {', '.join(sorted(SPEAK_FIRMS))}")
        if sid == "firm" and "firm" not in q:
            errors.append(f"{where}: firm-specific questions need a firm")
        if f.get("link") and not f["link"].startswith("#/"):
            errors.append(f"{where}: link must be an app route starting with #/")
        if f.get("core", "").strip().lower() in ("yes", "true", "1"):
            q["core"] = True
        questions.append(q)
    return {"sets": sets, "questions": questions}


def main() -> int:
    cards, tracks = build_cards()
    cases = build_cases()
    guesses = build_guesses()
    questions = build_questions(set(TRACKS))
    index = name_index(cards)
    guides = build_guides(index)
    practice = build_practice(index, guides)
    mind = build_mind_plan(index)
    mentalist = build_mentalist(index)
    numbers = build_numbers()
    speak = build_speak()
    for w in warnings:
        print("warn:", w)
    if errors:
        for e in errors:
            print("ERROR:", e)
        print(f"\n{len(errors)} error(s); library.json not written.")
        return 1
    lib = {
        "v": 1,
        "built": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "tracks": tracks,
        "cards": cards,
        "cases": cases,
        "guesses": guesses,
        "questions": questions,
        "guides": guides,
        "practice": practice,
        "mind": mind,
        "mentalist": mentalist,
        "numbers": numbers,
        "speak": speak,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(lib, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    per = ", ".join(f"{t}={m['count']}" for t, m in tracks.items())
    print(f"library.json: {len(cards)} cards ({per}), {len(cases)} cases, "
          f"{len(guesses)} guesstimates, {len(questions)} questions, {len(guides)} guides, "
          f"{len(practice['items'])} practices, {len(mind['days'])} + {len(mentalist['days'])} programme days, "
          f"{len(mentalist['shows'])} routines, "
          f"{sum(len(g['items']) for g in numbers)} numbers, {len(speak['questions'])} speak questions, "
          f"{len(warnings)} warning(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
