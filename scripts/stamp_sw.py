#!/usr/bin/env python3
"""Stamp sw.js with the app version (from version.json) and a hash of the app shell.

Browsers install a new service worker only when sw.js changes. Stamping a content hash means people get the
"new version" prompt exactly when the app's code or styling changes, and never for the 4x-a-day data refresh.
Runs in CI right before deploying; the stamped file is deployed, not committed.

Usage: python3 scripts/stamp_sw.py [--root DIR]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
LINES = {
    "VERSION": re.compile(r'^const VERSION = "[^"]*";', re.M),
    "BUILD": re.compile(r'^const BUILD = "[^"]*";', re.M),
}


def shell_files(sw_text: str) -> list[str]:
    m = re.search(r"const SHELL = \[(.*?)\];", sw_text, re.S)
    if not m:
        raise ValueError("sw.js: SHELL list not found")
    return re.findall(r'"([^"]+)"', m.group(1))


def build_hash(root: pathlib.Path) -> str:
    sw = (root / "sw.js").read_text(encoding="utf-8")
    h = hashlib.sha256()
    # the worker's own code (without the stamped lines) plus every precached file
    h.update(LINES["BUILD"].sub("", LINES["VERSION"].sub("", sw)).encode())
    for f in sorted(set(shell_files(sw)) - {"./"}):
        h.update(f.encode() + b"\0" + (root / f).read_bytes())
    return h.hexdigest()[:10]


def stamp(root: pathlib.Path = ROOT) -> tuple[str, str]:
    version = json.loads((root / "version.json").read_text(encoding="utf-8"))["version"]
    if not re.fullmatch(r"\d+\.\d+\.\d+", str(version)):
        raise ValueError(f"version.json: version {version!r} should look like 1.2.3")
    build = build_hash(root)
    path = root / "sw.js"
    text = path.read_text(encoding="utf-8")
    for key, val in (("VERSION", version), ("BUILD", build)):
        text, n = LINES[key].subn(f'const {key} = "{val}";', text)
        if n != 1:
            raise ValueError(f"sw.js: expected exactly one 'const {key} = ...' line")
    path.write_text(text, encoding="utf-8")
    return version, build


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", type=pathlib.Path, default=ROOT)
    args = ap.parse_args()
    version, build = stamp(args.root)
    print(f"sw.js stamped: version {version}, build {build}")


if __name__ == "__main__":
    main()
