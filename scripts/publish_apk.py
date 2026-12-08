#!/usr/bin/env python3
"""Publish a signed Android APK.

Copies it to apk/ProjectStrategyAI.apk (served by GitHub Pages) and records its version, size and checksum in
version.json. The app reads version.json and, inside the Android app, offers the download when versionCode is
higher than the installed one. Bump versionCode and versionName in android/app/build.gradle for every release.

Usage: python3 scripts/publish_apk.py path/to/signed.apk [--root DIR]
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
APK_PATH = "apk/ProjectStrategyAI.apk"


def gradle_version(root: pathlib.Path) -> tuple[int, str]:
    text = (root / "android/app/build.gradle").read_text(encoding="utf-8")
    code = re.search(r"\bversionCode\s*=?\s*(\d+)", text)
    name = re.search(r'\bversionName\s*=?\s*"([^"]+)"', text)
    if not code or not name:
        raise ValueError("android/app/build.gradle: versionCode or versionName not found")
    return int(code.group(1)), name.group(1)


def publish(apk: pathlib.Path, root: pathlib.Path = ROOT, today: dt.date | None = None) -> dict:
    data = pathlib.Path(apk).read_bytes()
    if not data.startswith(b"PK\x03\x04"):
        raise ValueError(f"{apk} is not an APK file")
    code, name = gradle_version(root)
    vpath = root / "version.json"
    meta = json.loads(vpath.read_text(encoding="utf-8"))
    old = meta.get("android") or {}
    digest = hashlib.sha256(data).hexdigest()
    if old and code < int(old.get("versionCode", 0)):
        raise ValueError(f"versionCode {code} is lower than the published {old['versionCode']}")
    if old and code == int(old.get("versionCode", 0)) and digest != old.get("sha256"):
        print("warning: same versionCode as the published APK, so installed apps won't be offered this build", file=sys.stderr)
    dest = root / APK_PATH
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(apk, dest)
    meta["android"] = {
        "versionCode": code,
        "versionName": name,
        "apk": APK_PATH,
        "size": len(data),
        "sha256": digest,
        "published": (today or dt.date.today()).isoformat(),
    }
    vpath.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return meta["android"]


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("apk", type=pathlib.Path)
    ap.add_argument("--root", type=pathlib.Path, default=ROOT)
    args = ap.parse_args()
    info = publish(args.apk, args.root)
    print(f"published {info['apk']}: {info['versionName']} ({info['versionCode']}), {info['size']:,} bytes, sha256 {info['sha256'][:12]}")


if __name__ == "__main__":
    main()
