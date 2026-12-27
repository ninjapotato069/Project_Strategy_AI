#!/usr/bin/env python3
"""Write new practice material every day, so daily sets keep getting questions you haven't seen.

Once a day (by Indian time), when ANTHROPIC_API_KEY is set, this asks Claude for four new scenario questions (the
tracks take turns) and one new guesstimate puzzle, checks each one, and appends them with today's date to
content/fresh_questions.md and content/fresh_puzzles.md. The app puts them first in your next daily set, and the
puzzles also appear under Consulting > Guesstimates > Daily puzzles.

Without the key it does nothing: daily sets then draw on the built-in questions and the puzzle generator.
Anything that fails a check is dropped, and if the new text would break the content build it's rolled back,
so nothing here can fail the refresh.

Usage: python3 scripts/fresh.py [--root DIR] [--now UNIX_SECONDS]
Env:   ANTHROPIC_API_KEY; FRESH_MODEL (optional, default claude-sonnet-5-6)
"""
from __future__ import annotations

import argparse
import datetime as dt
import importlib
import json
import os
import pathlib
import re
import time

from inbox import claude_body, claude_text, log, one_line

ROOT = pathlib.Path(__file__).resolve().parent.parent
TZ = dt.timezone(dt.timedelta(hours=5, minutes=30))  # the app's day turns over at midnight in India
ROTATION = ["ai", "consult", "pm", "data", "soft", "mind", "saas", "mentalist"]
PER_DAY = 4
QUESTIONS = "fresh_questions.md"
PUZZLES = "fresh_puzzles.md"
HEADERS = {
    QUESTIONS: "<!-- Written by scripts/fresh.py: new scenario questions, a few each day. Same format as questions.md. -->\n",
    PUZZLES: "<!-- Written by scripts/fresh.py: a new guesstimate puzzle each day. Same format as guesstimates.md. -->\n",
}
KEY_LINE = re.compile(r"^[a-z]+:")


def today(now: float) -> str:
    return dt.datetime.fromtimestamp(now, TZ).date().isoformat()


def tracks_for(day: str) -> list[str]:
    """Four tracks a day, taking turns so every track gets the same share."""
    n = dt.date.fromisoformat(day).toordinal()
    return [ROTATION[(n * PER_DAY + k) % len(ROTATION)] for k in range(PER_DAY)]


def norm(text: str) -> str:
    return re.sub(r"[^a-z0-9 ]+", "", str(text).lower())[:90].strip()


def line(value, limit: int) -> str:
    """One safe line for the line-based content format: no line breaks, no leading '#'."""
    return one_line(str(value or ""), limit).lstrip("#").strip()


def stands_out(ok: str, no: list[str]) -> bool:
    import build_content as bc
    return bc.stands_out(ok, no)


def clean_questions(raw, wanted: list[str], cats: dict[str, list[str]], existing: set[str]) -> list[dict]:
    out, used = [], set()
    for q in raw if isinstance(raw, list) else []:
        if not isinstance(q, dict):
            continue
        track = str(q.get("track", "")).strip().lower()
        if track not in wanted or track in used:
            continue
        text, ok, exp = line(q.get("q"), 400), line(q.get("ok"), 220), line(q.get("exp"), 500)
        no = []
        for x in q.get("no") if isinstance(q.get("no"), list) else []:
            x = line(x, 220)
            if x and x.lower() != ok.lower() and x.lower() not in (n.lower() for n in no):
                no.append(x)
        if len(text) < 20 or not ok or len(no) < 3 or not exp or norm(text) in existing:
            continue
        if stands_out(ok, no[:3]):  # a right answer you can spot by its length teaches nothing
            continue
        options = {c.lower(): c for c in cats.get(track, [])}
        cat = options.get(str(q.get("cat", "")).strip().lower()) or (cats.get(track) or [""])[0]
        lvl = q.get("lvl") if q.get("lvl") in (1, 2, 3) else 2
        out.append({"track": track, "cat": cat, "lvl": lvl, "q": text, "ok": ok, "no": no[:3], "exp": exp})
        used.add(track)
        existing.add(norm(text))
    return out


def clean_puzzle(raw, titles: set[str], slug, parse_num) -> dict | None:
    if not isinstance(raw, dict):
        return None
    title = line(raw.get("title"), 150)
    ans = line(raw.get("ans"), 40)
    answer = line(raw.get("answer"), 300)
    steps = []
    for s in str(raw.get("approach") or "").splitlines():
        s = line(s, 300)
        if s:
            steps.append(s[0].upper() + s[1:] if KEY_LINE.match(s) else s)  # 'households: …' would read as a key
    value = parse_num(ans) if ans else None
    if not (15 <= len(title) and title.endswith("?")) or not answer or not value or value <= 0 or not 3 <= len(steps) <= 12:
        return None
    if slug(title) in titles:
        return None
    lvl = raw.get("lvl") if raw.get("lvl") in (1, 2, 3) else 2
    return {"title": title, "lvl": lvl, "type": line(raw.get("type"), 80) or "Guesstimate", "answer": answer, "ans": ans,
            "approach": "\n".join(steps), "check": line(raw.get("check"), 400), "tips": line(raw.get("tips"), 400)}


def question_md(q: dict, day: str) -> str:
    rows = [f"# {q['track']}", "", "## Q", f"cat: {q['cat']}", f"lvl: {q['lvl']}", f"q: {q['q']}", f"ok: {q['ok']}",
            *[f"no: {n}" for n in q["no"]], f"exp: {q['exp']}", f"added: {day}", ""]
    return "\n".join(rows) + "\n"


def puzzle_md(p: dict, day: str) -> str:
    rows = ["# Daily puzzles", "", f"## {p['title']}", f"lvl: {p['lvl']}", f"type: {p['type']}", f"answer: {p['answer']}",
            f"ans: {p['ans']}", f"approach: {p['approach']}"]
    rows += [f"check: {p['check']}"] if p["check"] else []
    rows += [f"tips: {p['tips']}"] if p["tips"] else []
    rows += [f"added: {day}", ""]
    return "\n".join(rows) + "\n"


def build_errors(root: pathlib.Path) -> list[str]:
    """Run the content build's parsers over the files as they are now; return errors about the fresh files."""
    import build_content as bc
    bc = importlib.reload(bc)
    bc.CONTENT = root / "content"
    bc.build_questions(set(bc.TRACKS))
    bc.build_guesses()
    return [e for e in bc.errors if QUESTIONS in e or PUZZLES in e]


def append_safely(root: pathlib.Path, additions: dict[str, str]) -> bool:
    """Append to the fresh files; roll back if the content build would reject the result."""
    paths = {root / "content" / name: text for name, text in additions.items() if text}
    before = {p: p.read_text(encoding="utf-8") if p.exists() else None for p in paths}
    for p, text in paths.items():
        base = before[p] if before[p] is not None else HEADERS[p.name]
        p.write_text(base.rstrip("\n") + "\n\n" + text, encoding="utf-8")
    bad = build_errors(root)
    if bad:
        for p, old in before.items():
            if old is None:
                p.unlink(missing_ok=True)
            else:
                p.write_text(old, encoding="utf-8")
        log(f"fresh: rolled back, the build would reject it: {bad[0]}")
        return False
    return True


def run(root: pathlib.Path, net, now: float, key: str = "", model: str = "claude-sonnet-5-6") -> dict:
    day = today(now)
    if not key:
        log("fresh: no ANTHROPIC_API_KEY, so daily sets use the built-in questions and puzzle generator")
        return {"status": "no-key"}
    content = root / "content"
    for name in (QUESTIONS, PUZZLES):
        p = content / name
        if p.exists() and f"added: {day}" in p.read_text(encoding="utf-8"):
            log(f"fresh: today's questions ({day}) are already written")
            return {"status": "done-today"}
    import build_content as bc
    lib = json.loads((root / "data/library.json").read_text(encoding="utf-8"))
    cats = {t: v.get("cats", []) for t, v in lib.get("tracks", {}).items()}
    names = {t: v.get("name", t) for t, v in lib.get("tracks", {}).items()}
    existing = {norm(q["q"]) for q in lib.get("questions", [])}
    titles = {g["id"].removeprefix("g:") for g in lib.get("guesses", [])}
    wanted = [t for t in tracks_for(day) if t in cats]
    recent = [q["q"] for q in lib.get("questions", []) if q.get("added")][-40:]
    try:
        feed = json.loads((root / "data/feed.json").read_text(encoding="utf-8"))
        headlines = [one_line(n.get("t", ""), 140) for n in feed.get("news", [])[:8] if n.get("t")]
    except (FileNotFoundError, json.JSONDecodeError, AttributeError):
        headlines = []
    prompt = (
        "You write practice material for an interview-prep app. Its user is a working professional preparing for "
        "consulting, product, B2B SaaS, data and AI roles, who is also building soft skills, mental strength and mentalist "
        "skills (observation, memory, mental maths, reading people honestly, influence, clear thinking). "
        f"Today is {day}.\n\n"
        f"Write {len(wanted)} new multiple-choice scenario questions, one for each of these tracks:\n"
        + "".join(f'- {t} ({names[t]}). Use one of these categories: {"; ".join(cats[t])}\n' for t in wanted)
        + "\nEach question puts the reader in a realistic work situation and tests judgment or understanding, not "
        "trivia, dates or news facts. Exactly one option is right; each wrong option is a mistake a smart person would "
        "make, never a silly one. Write all four options in the same style and at about the same length (8 to 14 words "
        "each): the right one must not be the longest, the most detailed or the only careful one. The explanation says in "
        "two or three sentences why the right answer is right and why the most tempting wrong one isn't.\n\nAlso write one new guesstimate puzzle, set in India unless it's naturally global, with a clear "
        "driver tree: numbered steps that state each assumption, a single reference number, a sanity check and a tip.\n"
        + (("\nFor topical ideas only (state nothing about these beyond what's written):\n"
            + "".join(f"- {h}\n" for h in headlines)) if headlines else "")
        + (("\nDon't repeat or closely paraphrase these recent questions:\n" + "".join(f"- {r}\n" for r in recent))
           if recent else "")
        + "\nDon't repeat these guesstimates: " + "; ".join(g["title"] for g in lib.get("guesses", [])) + "\n\n"
        'Return only JSON: {"questions": [{"track": "...", "cat": "...", "lvl": 1, "q": "...", "ok": "...", '
        '"no": ["...", "...", "..."], "exp": "..."}], "puzzle": {"title": "How many ...?", "lvl": 2, "type": "the '
        'method, e.g. Demand side, household method", "answer": "≈ ... (reasonable range ...)", "ans": "the reference '
        'number, e.g. 12 lakh or 3.5 crore", "approach": "1. ...\\n2. ...\\n3. ...", "check": "...", "tips": "..."}}'
    )
    try:
        resp = net.post_json("https://api.anthropic.com/v1/messages", claude_body(model, prompt, 16000, "medium"),
                             {"x-api-key": key, "anthropic-version": "2023-06-01"})
        data = json.loads(re.search(r"\{.*\}", claude_text(resp), re.S).group(0))
    except Exception as e:  # noqa: BLE001  never break the refresh; try again next run
        log(f"fresh: couldn't get today's questions ({str(e)[:160]})")
        return {"status": "error"}
    qs = clean_questions(data.get("questions"), wanted, cats, existing)
    puzzle = clean_puzzle(data.get("puzzle"), titles, bc.slug, bc.parse_num)
    if not qs and not puzzle:
        log("fresh: nothing usable came back today")
        return {"status": "empty"}
    ok = append_safely(root, {QUESTIONS: "".join(question_md(q, day) for q in qs), PUZZLES: puzzle_md(puzzle, day) if puzzle else ""})
    if not ok:
        return {"status": "rolled-back"}
    log(f"fresh: added {len(qs)} question(s) ({', '.join(q['track'] for q in qs)}) and {1 if puzzle else 0} puzzle for {day}")
    return {"status": "added", "questions": len(qs), "puzzle": bool(puzzle)}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", type=pathlib.Path, default=ROOT)
    ap.add_argument("--now", type=float)
    args = ap.parse_args()
    try:
        from thoughts import ClaudeNet
        run(args.root, ClaudeNet(), args.now or time.time(), os.environ.get("ANTHROPIC_API_KEY", "").strip(),
            os.environ.get("FRESH_MODEL", "").strip() or "claude-sonnet-5-6")
    except Exception as e:  # noqa: BLE001
        log(f"fresh: skipped after an error: {str(e)[:200]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
