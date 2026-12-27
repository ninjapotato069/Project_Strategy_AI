#!/usr/bin/env python3
"""Turn words dropped in the app into cards.

The app's "Drop a word" screen files a GitHub issue: title "Inbox: …", body with a psai-inbox marker,
"Track:" and "Note:" lines and one "- word" line per word. On each refresh this script:

1. reads open inbox issues opened by the repository owner (anyone else's are ignored);
2. skips words already in the library and records which card they match;
3. writes a card for each new word: with Claude when ANTHROPIC_API_KEY is set, otherwise from Wikipedia,
   adding a recent Hacker News headline as "why it matters" when there is one;
4. appends the new cards to content/inbox.md and records every word's status in data/inbox.json;
5. comments on each issue with the result and closes it.

A network failure leaves the issue open for the next run. A word with no definition anywhere is reported as
not found. Nothing here can fail the refresh: errors are logged and the script exits 0.

Usage: python3 scripts/inbox.py [--root DIR] [--now UNIX_SECONDS]
Env:   GITHUB_TOKEN and GITHUB_REPOSITORY (set by Actions); ANTHROPIC_API_KEY, ANTHROPIC_MODEL (optional)
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import pathlib
import re
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = "ProjectStrategyAI/1.0 (+https://github.com/ninjapotato069/Project_Strategy_AI)"
MARK = "psai-inbox"
MAX_WORDS_PER_RUN = 30
TRACKS = {"ai", "data", "consult", "pm", "soft", "mind", "saas", "mentalist"}
TRACK_NAMES = {"ai": "AI & Agentic", "data": "Data & Business Analysis", "consult": "Consulting", "pm": "PM, Lean & Six Sigma",
               "soft": "Soft Skills", "mind": "Mental Strength", "saas": "B2B SaaS", "mentalist": "Mentalist"}
TRACK_ALIASES = {"auto": "auto", "any": "auto", "ai": "ai", "ai & agentic": "ai", "data": "data", "data & ba": "data",
                 "data & business analysis": "data", "consult": "consult", "consulting": "consult", "pm": "pm",
                 "pm, lean & six sigma": "pm", "soft": "soft", "soft skills": "soft", "mind": "mind",
                 "mental strength": "mind", "mindset": "mind", "saas": "saas", "b2b saas": "saas",
                 "mentalist": "mentalist", "mentalism": "mentalist"}
TRACK_WORDS = {
    # SaaS goes first so it wins ties with the broader data and consulting words
    "saas": re.compile(r"\b(saas|software as a service|b2b|arr|mrr|net revenue retention|nrr|ndr|gross revenue retention|"
                       r"churn|cac|ltv|go-to-market|gtm|product-led|plg|recurring revenue|subscriptions?|customer success|"
                       r"usage-based|per-seat|seats|pipeline coverage|quota|upsell|cross-sell|soc ?2|multi-tenan\w*|rule of 40|"
                       r"burn multiple|magic number|meddp?icc|unit economics)\b", re.I),
    "data": re.compile(r"\b(data|databases?|sql|analytics?|statistic\w*|business intelligence|dashboards?|warehous\w*|"
                       r"requirements?|business analys\w*|metrics?|kpis?|etl|pipelines?|visuali[sz]ation|spreadsheets?|reporting)\b", re.I),
    "ai": re.compile(r"\b(artificial intelligence|machine learning|neural|language models?|llms?|generative|ai|agents?|agentic|"
                     r"deep learning|chatbots?|transformers?)\b", re.I),
    "pm": re.compile(r"\b(projects?|programmes?|program management|agile|scrum|kanban|lean|six sigma|process improvement|"
                     r"quality management|sprints?)\b", re.I),
    "soft": re.compile(r"\b(communication skills?|conversations?|feedback|negotiat\w*|listening|presentations?|public speaking|"
                       r"emotional intelligence|empathy|persuasion|influenc\w*|networking|interpersonal|assertive\w*|"
                       r"rapport|small talk|body language|social skills?|storytelling)\b", re.I),
    "mentalist": re.compile(r"\b(mentalis\w*|magicians?|cold reading|mnemonics?|mental (arithmetic|calculation|maths?)|"
                            r"critical thinking|logical fallac\w*|fallac\w*|misdirection|forecasting accuracy|calibrated|"
                            r"reasoning error|observation skills?|sleight of hand)\b", re.I),
    "mind": re.compile(r"\b(resilien\w*|mindset|mental (strength|toughness)|stoic\w*|psycholog\w*|stress|anxiety|breathing|"
                       r"meditation|mindfulness|memory|memori[sz]\w*|learning techniques?|focus|discipline|willpower|habits?|"
                       r"cognitive bias\w*|emotions?|self-talk|manipulat\w*|cognitive behaviou?ral)\b", re.I),
    "consult": re.compile(r"\b(strategy|strategic|markets?|finance|financial|valuation|pricing|consulting|economics?|"
                          r"business models?|competitive|investments?)\b", re.I),
}
TRACK_HINT = {"data": "data analytics", "ai": "artificial intelligence", "pm": "project management", "consult": "business strategy",
              "soft": "communication psychology", "mind": "psychology", "saas": "software as a service business",
              "mentalist": "psychology reasoning"}
STOP = {"the", "a", "an", "of", "and", "or", "in", "on", "for", "to", "with", "by"}
HEADER = """<!-- Words dropped in the app (Today > Your words > Drop a word), turned into cards by scripts/inbox.py.
     Edit freely: improve a definition, move a card to another track, or delete an entry. -->

# Your words
"""


def log(msg: str) -> None:
    print(msg, flush=True)


def norm(text: str) -> str:
    return re.sub(r"[^\w]+", " ", str(text).lower()).strip()


def one_line(text: str, limit: int = 600) -> str:
    return re.sub(r"\s+", " ", str(text)).strip()[:limit]


def first_sentences(text: str, n: int = 2, limit: int = 420) -> str:
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", one_line(text, 2000))
    out = " ".join(parts[:n]).strip()
    return out if len(out) <= limit else out[: limit - 1].rsplit(" ", 1)[0] + "…"


# ------------------------------------------------------------------ network
def claude_body(model: str, prompt: str, max_tokens: int, effort: str = "low") -> dict:
    """A Messages API request. From Claude 5 on, thinking is part of the answer: it counts towards max_tokens, so leave
    room for it, and effort (not a thinking switch) sets how much there is. Older models reject the effort setting."""
    body = {"model": model, "max_tokens": max_tokens, "messages": [{"role": "user", "content": prompt}]}
    if re.search(r"claude-[a-z]+-(?:[5-9]|\d{2})(?:-|$)", model):
        body["output_config"] = {"effort": effort}
    return body


def claude_text(resp: dict) -> str:
    """The written answer, without thinking blocks. An answer that was cut off or declined is an error, not a result."""
    if resp.get("stop_reason") in ("max_tokens", "refusal", "model_context_window_exceeded"):
        raise ValueError(f"Claude stopped early ({resp['stop_reason']})")
    return "".join(b.get("text", "") for b in resp.get("content", []) if b.get("type") == "text")


class Net:
    """Plain HTTP for Wikipedia, Hacker News and Claude. Tests swap in a fake with the same methods."""

    def get_json(self, url: str) -> dict:
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=20) as r:
            return json.loads(r.read(2_000_000))

    def post_json(self, url: str, payload: dict, headers: dict) -> dict:
        req = urllib.request.Request(url, data=json.dumps(payload).encode(), method="POST",
                                     headers={"User-Agent": UA, "content-type": "application/json", **headers})
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read())


class GitHub:
    def __init__(self, token: str, repo: str):
        self.token, self.repo = token, repo
        self.owner = repo.split("/")[0].lower()

    def _call(self, method: str, path: str, payload: dict | None = None):
        req = urllib.request.Request(
            f"https://api.github.com/repos/{self.repo}{path}", method=method,
            data=json.dumps(payload).encode() if payload is not None else None,
            headers={"Authorization": f"Bearer {self.token}", "Accept": "application/vnd.github+json",
                     "X-GitHub-Api-Version": "2022-11-28", "User-Agent": UA, "content-type": "application/json"})
        with urllib.request.urlopen(req, timeout=20) as r:
            return json.loads(r.read() or b"null")

    def open_issues(self) -> list[dict]:
        rows = self._call("GET", "/issues?state=open&per_page=50&sort=created&direction=asc") or []
        return [i for i in rows if "pull_request" not in i]

    def is_owner(self, issue: dict) -> bool:
        return issue.get("author_association") == "OWNER" or (issue.get("user") or {}).get("login", "").lower() == self.owner

    def comment(self, number: int, body: str) -> None:
        self._call("POST", f"/issues/{number}/comments", {"body": body})

    def close(self, number: int) -> None:
        self._call("PATCH", f"/issues/{number}", {"state": "closed", "state_reason": "completed"})


# ------------------------------------------------------------------ parsing
def parse_issue(issue: dict) -> dict | None:
    title, body = issue.get("title") or "", issue.get("body") or ""
    if MARK not in body and not re.match(r"^\s*inbox\s*:", title, re.I):
        return None
    track, note, terms = "auto", "", []
    for raw in body.splitlines():
        line = raw.strip()
        if m := re.match(r"^track\s*:\s*(.+)$", line, re.I):
            track = TRACK_ALIASES.get(m.group(1).strip().lower(), "auto")
        elif m := re.match(r"^note\s*:\s*(.+)$", line, re.I):
            note = one_line(m.group(1), 200)
        elif m := re.match(r"^[-*•]\s+(.+)$", line):
            terms.append(m.group(1))
    if not terms:
        terms = re.split(r"[,;]", re.sub(r"^\s*inbox\s*:", "", title, flags=re.I))
    clean: list[str] = []
    for t in terms:
        t = re.sub(r"[`*_<>\[\]#]", "", t).strip(" .:-")[:80]
        if len(t) > 1 and norm(t) not in {norm(c) for c in clean}:
            clean.append(t)
    return {"number": issue["number"], "track": track, "note": note, "terms": clean[:20]}


def name_index(lib: dict) -> dict[str, dict]:
    idx: dict[str, dict] = {}
    for c in lib.get("cards", []):
        for n in [c["term"], re.sub(r"\s*\([^)]*\)\s*$", "", c["term"]), *c.get("aka", [])]:
            idx.setdefault(norm(n), c)
    return idx


def find_existing(term: str, idx: dict[str, dict]) -> dict | None:
    k = norm(term)
    return idx.get(k) or (idx.get(k[:-1]) if k.endswith("s") else None) or idx.get(k + "s")


def infer_track(text: str) -> str:
    scores = {t: len(rx.findall(text)) for t, rx in TRACK_WORDS.items()}
    best = max(scores, key=lambda t: scores[t])
    return best if scores[best] else "ai"


# ------------------------------------------------------------------ sources
def card_from_claude(term: str, track: str, note: str, net, key: str, model: str) -> dict | None:
    """A card dict, None if Claude doesn't recognise the word. Raises on network errors."""
    prompt = (
        "You write study cards for someone preparing for strategy-consulting, B2B SaaS, data and business analysis, "
        f'programme management and AI interviews, and building their soft skills, mental strength and mentalist skills (noticing, memory, clear thinking).\nTerm: "{term}"\n'
        + (f'They heard it here: "{note}"\n' if note else "")
        + (f"Put it in this track: {track}\n" if track in TRACKS else "Choose the best track.\n")
        + "Return one JSON object with keys: term (the usual name, with a common acronym in parentheses if there is one), "
        'track (one of "ai", "data", "consult", "pm", "soft", "mind", "saas", "mentalist"), def (what it is, at most 50 words of plain English), why (why it '
        "matters at work or in interviews, at most 35 words), ex (one concrete example, at most 35 words), aka (up to 4 "
        "other names), lvl (1 basic, 2 intermediate, 3 advanced). If you don't recognise the term or it's too ambiguous "
        'to define, return {"unknown": true}. Return only the JSON.'
    )
    resp = net.post_json("https://api.anthropic.com/v1/messages", claude_body(model, prompt, 3000),
                         {"x-api-key": key, "anthropic-version": "2023-06-01"})
    text = claude_text(resp)
    m = re.search(r"\{.*\}", text, re.S)
    obj = json.loads(m.group(0)) if m else {}
    if not isinstance(obj, dict) or obj.get("unknown") or not isinstance(obj.get("def"), str) or not obj["def"].strip():
        return None
    out_track = obj.get("track") if obj.get("track") in TRACKS else (track if track in TRACKS else "ai")
    lvl = obj.get("lvl") if obj.get("lvl") in (1, 2, 3) else 2
    aka = [one_line(a, 60) for a in obj.get("aka", []) if isinstance(a, str) and a.strip()][:4] if isinstance(obj.get("aka"), list) else []
    name = one_line(obj.get("term") or term, 90).lstrip("#").strip() or term
    return {"term": name, "track": out_track, "lvl": lvl, "aka": aka, "def": one_line(obj["def"], 500),
            "why": one_line(obj.get("why") or "", 350), "ex": one_line(obj.get("ex") or "", 350), "source": "claude"}


def relevant(term: str, title: str, snippet: str) -> bool:
    tokens = [w for w in norm(term).split() if w not in STOP and len(w) > 1]
    tl = norm(title)
    if tokens and all(w in tl.split() or w.rstrip("s") in tl for w in tokens):
        return True
    if term.isupper() and 2 <= len(term) <= 6:  # an acronym: match the title's initials or the snippet
        initials = "".join(w[0] for w in re.split(r"[\s\-]+", title) if w and w.lower() not in STOP).upper()
        return initials == term.upper() or re.search(rf"\b{re.escape(term)}\b", snippet or "") is not None
    return False


def card_from_wikipedia(term: str, track: str, net) -> dict | None:
    base = "https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch="
    hints = [TRACK_HINT[track]] if track in TRACK_HINT else ["business", "technology"]
    for q in [term] + [f"{term} {h}" for h in hints]:
        data = net.get_json(base + urllib.parse.quote(q))
        for hit in (data.get("query") or {}).get("search", [])[:3]:
            title = hit.get("title", "")
            if not relevant(term, title, re.sub(r"<[^>]+>", "", hit.get("snippet", ""))):
                continue
            summ = net.get_json("https://en.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(title.replace(" ", "_"), safe=""))
            extract = summ.get("extract") or ""
            if summ.get("type") == "disambiguation" or len(extract) < 40:
                continue
            name = title
            if term.isupper() and norm(term) != norm(title):
                name = f"{title} ({term})"
            out_track = track if track in TRACKS else infer_track(f"{title} {extract}")
            url = ((summ.get("content_urls") or {}).get("desktop") or {}).get("page") or f"https://en.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}"
            return {"term": name, "track": out_track, "lvl": 2, "aka": [term] if norm(term) != norm(title) else [],
                    "def": first_sentences(extract), "src": url, "source": "wikipedia"}
    return None


def news_line(term: str, net, now: float) -> str:
    url = ("https://hn.algolia.com/api/v1/search?" + urllib.parse.urlencode(
        {"query": f'"{term}"', "tags": "story", "numericFilters": f"created_at_i>{int(now - 30 * 86400)},points>10", "hitsPerPage": 3}))
    try:
        hits = net.get_json(url).get("hits", [])
    except Exception:  # noqa: BLE001  (news is a bonus)
        return ""
    for h in hits:
        title = one_line(h.get("title") or "", 140)
        if title and norm(term) in norm(title):
            day = dt.datetime.fromtimestamp(h.get("created_at_i") or now, dt.timezone.utc).strftime("%-d %b %Y")
            return f'In the news: "{title}" (Hacker News, {day}).'
    return ""


# ------------------------------------------------------------------ output
def slug(text: str) -> str:
    return (re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60]) or "x"


def card_md(card: dict) -> str:
    lines = [f"## {one_line(card['term'], 90).lstrip('#').strip()}", f"track: {card['track']}", f"lvl: {card.get('lvl', 2)}"]
    if card.get("aka"):
        lines.append("aka: " + ", ".join(one_line(a, 60).replace(",", " ") for a in card["aka"]))
    for k in ("def", "why", "ex", "src"):
        if card.get(k):
            lines.append(f"{k}: {one_line(card[k])}")
    lines.append(f"added: {card['added']}")
    return "\n".join(lines)


def append_cards(path: pathlib.Path, cards: list[dict]) -> None:
    text = path.read_text(encoding="utf-8") if path.exists() else HEADER
    if not text.endswith("\n"):
        text += "\n"
    text += "".join("\n" + card_md(c) + "\n" for c in cards)
    path.write_text(text, encoding="utf-8")


def comment_for(results: list[dict]) -> str:
    lines = ["Done on this refresh:", ""]
    for r in results:
        if r["status"] == "added":
            lines.append(f"- **{r['term']}**: new card in {TRACK_NAMES.get(r['track'], r['track'])}"
                         + (f" (as {r['name']})" if norm(r["name"]) != norm(r["term"]) else ""))
        elif r["status"] == "existing":
            lines.append(f"- **{r['term']}**: already in the app as {r['name']}")
        else:
            lines.append(f"- **{r['term']}**: no definition found. Try Ask Claude next to it in the app.")
    lines += ["", "Cards appear in the app when this run finishes deploying: Today > Your words."]
    return "\n".join(lines)


# ------------------------------------------------------------------ main flow
def run(root: pathlib.Path, gh, net, now: float, key: str = "", model: str = "") -> dict:
    lib = json.loads((root / "data/library.json").read_text(encoding="utf-8"))
    idx = name_index(lib)
    log_path = root / "data/inbox.json"
    try:
        log_data = json.loads(log_path.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        log_data = {"v": 1, "items": []}
    issues = [p for i in gh.open_issues() if gh.is_owner(i) and (p := parse_issue(i))]
    today = dt.datetime.fromtimestamp(now, dt.timezone.utc).date().isoformat()
    budget, new_cards, done, items = MAX_WORDS_PER_RUN, [], 0, []
    for issue in issues:
        if budget <= 0:
            break
        results, failed = [], False
        for term in issue["terms"][:budget]:
            budget -= 1
            hit = find_existing(term, idx)
            if hit:
                results.append({"term": term, "status": "existing", "id": hit["id"], "track": hit["track"], "name": hit["term"], "source": "library"})
                continue
            try:
                card = card_from_claude(term, issue["track"], issue["note"], net, key, model) if key else None
                if card is None:
                    card = card_from_wikipedia(term, issue["track"], net)
            except Exception as e:  # noqa: BLE001  network trouble: retry this issue next run
                log(f"  inbox: '{term}' failed ({str(e)[:120]}); will retry")
                failed = True
                break
            if card is None:
                results.append({"term": term, "status": "not_found", "id": None, "track": issue["track"], "name": term, "source": None})
                continue
            if not card.get("why"):
                card["why"] = news_line(term, net, now)
            card["added"] = today
            cid = f"{card['track']}:{slug(card['term'])}"  # same id rule as build_content.py
            dup = find_existing(card["term"], idx)
            if dup:  # the canonical name is already a card (e.g. "RAG" given as "Retrieval-augmented generation")
                results.append({"term": term, "status": "existing", "id": dup["id"], "track": dup["track"], "name": dup["term"], "source": "library"})
                continue
            new_cards.append(card)
            stub = {"id": cid, "term": card["term"], "aka": card.get("aka", []), "track": card["track"]}
            for n in [card["term"], term, *card.get("aka", [])]:
                idx.setdefault(norm(n), stub)
            results.append({"term": term, "status": "added", "id": cid, "track": card["track"], "name": card["term"], "source": card["source"]})
        if failed:
            continue
        for r in results:
            items.append({"term": r["term"], "key": norm(r["term"]), "status": r["status"], "id": r["id"], "track": r["track"],
                          "issue": issue["number"], "at": int(now), "src": r["source"]})
        try:
            gh.comment(issue["number"], comment_for(results))
            gh.close(issue["number"])
            done += 1
        except Exception as e:  # noqa: BLE001  the cards still land; the issue gets closed next time
            log(f"  inbox: couldn't update issue #{issue['number']} ({str(e)[:120]})")
    if new_cards:
        append_cards(root / "content/inbox.md", new_cards)
    if items:
        log_data["items"] = (items + log_data.get("items", []))[:300]
        log_data["updated"] = dt.datetime.fromtimestamp(now, dt.timezone.utc).isoformat(timespec="seconds")
        log_path.write_text(json.dumps(log_data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    summary = {"issues": done, "added": len(new_cards), "words": len(items)}
    log(f"inbox: {done} issue(s), {len(items)} word(s), {len(new_cards)} new card(s)")
    return summary


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", type=pathlib.Path, default=ROOT)
    ap.add_argument("--now", type=float)
    args = ap.parse_args()
    token, repo = os.environ.get("GITHUB_TOKEN", "").strip(), os.environ.get("GITHUB_REPOSITORY", "").strip()
    if not token or not repo:
        log("inbox: GITHUB_TOKEN or GITHUB_REPOSITORY not set; skipping")
        return 0
    key = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    model = os.environ.get("ANTHROPIC_MODEL", "").strip() or "claude-haiku-5-5"
    try:
        run(args.root, GitHub(token, repo), Net(), args.now or time.time(), key, model)
    except Exception as e:  # noqa: BLE001  never break the refresh
        log(f"inbox: skipped after an error: {str(e)[:200]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
