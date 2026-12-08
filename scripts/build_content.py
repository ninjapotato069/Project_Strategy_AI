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
Inbox keys:     card keys plus track (ai|consult|pm|data) and added (date);
                content/inbox.md holds words dropped in the app (scripts/inbox.py).
                Problems in inbox.md are warnings, never build failures.
Case keys:      type, firm, lvl, time, prompt, clarify, structure, data,
                analysis, reco, tests, traps, fingertips
Guess keys:     lvl, type, answer, ans, approach, check, tips
Question keys:  cat, lvl, q, ok, no (repeatable), exp     ('# ' = track id)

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
}
CARD_KEYS = {"aka", "lvl", "def", "why", "ex", "f", "rel", "buzz", "src", "code", "kind", "test", "fu", "story"}
INBOX_KEYS = CARD_KEYS | {"track", "added"}
INBOX = "inbox.md"
YOUR_WORDS = "Your words"
CASE_KEYS = {"type", "firm", "lvl", "time", "prompt", "clarify", "structure", "data",
             "analysis", "reco", "tests", "traps", "fingertips"}
GUESS_KEYS = {"lvl", "type", "answer", "ans", "approach", "check", "tips"}
Q_KEYS = {"cat", "lvl", "q", "ok", "no", "exp"}
LIST_KEYS = {"no"}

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

    # resolve 'rel' terms to ids (same track first, then any track)
    index: dict[str, str] = {}
    for c in cards:
        for name in [c["term"], *c["aka"]]:
            index.setdefault(name.lower(), c["id"])
    for c in cards:
        if "rel" not in c:
            continue
        resolved = []
        for r in c["rel"]:
            rid = index.get(r.lower())
            if not rid:
                warnings.append(f"{c['id']}: related term not found -> '{r}'")
            if rid != c["id"]:
                resolved.append({"t": r, "id": rid} if rid else {"t": r})
        c["rel"] = resolved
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


def build_guesses() -> list[dict]:
    out = []
    path = CONTENT / "guesstimates.md"
    for e in parse_file(path, GUESS_KEYS):
        f = e["fields"]
        where = f"{path.name}:{e['line']} '{e['title']}'"
        for req in ("answer", "approach"):
            if not f.get(req):
                errors.append(f"{where}: missing {req}")
        g = {"id": "g:" + slug(e["title"]), "title": e["title"], "cat": e["cat"],
             "lvl": lvl_of(f, where)}
        for k in ("type", "answer", "approach", "check", "tips"):
            if f.get(k):
                g[k] = f[k]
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


def build_questions(track_ids: set[str]) -> list[dict]:
    out = []
    path = CONTENT / "questions.md"
    for e in parse_file(path, Q_KEYS):
        f = e["fields"]
        track = e["cat"].strip().lower()
        where = f"{path.name}:{e['line']}"
        if track not in track_ids:
            errors.append(f"{where}: '# {e['cat']}' must be one of {sorted(track_ids)}")
        if not f.get("q") or not f.get("ok") or len(f.get("no", [])) < 2:
            errors.append(f"{where}: question needs q, ok and at least two no")
            continue
        qid = "q:" + track + ":" + hashlib.sha1(f["q"].encode()).hexdigest()[:8]
        out.append({"id": qid, "track": track, "cat": f.get("cat", ""), "lvl": lvl_of(f, where),
                    "q": f["q"], "ok": f["ok"], "no": f["no"], "exp": f.get("exp", "")})
    return out


def main() -> int:
    cards, tracks = build_cards()
    cases = build_cases()
    guesses = build_guesses()
    questions = build_questions(set(TRACKS))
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
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(lib, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    per = ", ".join(f"{t}={m['count']}" for t, m in tracks.items())
    print(f"library.json: {len(cards)} cards ({per}), {len(cases)} cases, "
          f"{len(guesses)} guesstimates, {len(questions)} questions, {len(warnings)} warning(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
