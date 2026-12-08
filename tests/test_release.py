"""Service-worker stamping and APK publishing. Run: python3 -m unittest discover -s tests -p 'test_*.py'"""
import hashlib
import json
import pathlib
import re
import shutil
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import publish_apk  # noqa: E402
import stamp_sw  # noqa: E402


def copy_site(dst: pathlib.Path) -> None:
    files = set(stamp_sw.shell_files((ROOT / "sw.js").read_text())) - {"./"}
    for f in files | {"sw.js", "version.json"}:
        (dst / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / f, dst / f)
    (dst / "data").mkdir(exist_ok=True)
    (dst / "data/feed.json").write_text("{}")


class StampTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        copy_site(self.tmp)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def stamped(self):
        stamp_sw.stamp(self.tmp)
        text = (self.tmp / "sw.js").read_text()
        return re.search(r'const VERSION = "([^"]+)"', text)[1], re.search(r'const BUILD = "([^"]+)"', text)[1]

    def test_stamps_version_and_build(self):
        version, build = self.stamped()
        self.assertEqual(version, json.loads((ROOT / "version.json").read_text())["version"])
        self.assertRegex(build, r"^[0-9a-f]{10}$")

    def test_build_is_stable_and_ignores_data(self):
        _, first = self.stamped()
        (self.tmp / "data/feed.json").write_text('{"changed": true}')
        _, again = self.stamped()
        self.assertEqual(first, again, "a data refresh must not prompt an update")

    def test_build_changes_with_the_shell(self):
        _, first = self.stamped()
        with open(self.tmp / "css/app.css", "a") as f:
            f.write("\n/* tweak */\n")
        _, second = self.stamped()
        self.assertNotEqual(first, second)

    def test_rejects_a_bad_version(self):
        (self.tmp / "version.json").write_text(json.dumps({"version": "1.2", "notes": []}))
        with self.assertRaises(ValueError):
            stamp_sw.stamp(self.tmp)


class PublishTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        (self.tmp / "android/app").mkdir(parents=True)
        shutil.copyfile(ROOT / "android/app/build.gradle", self.tmp / "android/app/build.gradle")
        (self.tmp / "version.json").write_text(json.dumps({"version": "1.1.0", "notes": [], "android": None}))
        self.apk = self.tmp / "signed.apk"
        self.apk.write_bytes(b"PK\x03\x04" + b"fake apk body" * 50)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def test_reads_the_gradle_version(self):
        code, name = publish_apk.gradle_version(ROOT)
        self.assertGreaterEqual(code, 1)
        self.assertRegex(name, r"^\d+\.\d+\.\d+$")

    def test_publishes_file_and_metadata(self):
        info = publish_apk.publish(self.apk, self.tmp)
        data = self.apk.read_bytes()
        self.assertEqual((self.tmp / publish_apk.APK_PATH).read_bytes(), data)
        meta = json.loads((self.tmp / "version.json").read_text())
        self.assertEqual(meta["android"], info)
        self.assertEqual(info["size"], len(data))
        self.assertEqual(info["sha256"], hashlib.sha256(data).hexdigest())
        self.assertEqual(meta["version"], "1.1.0", "web version untouched")

    def test_refuses_non_apk_and_downgrades(self):
        bad = self.tmp / "bad.apk"
        bad.write_text("not a zip")
        with self.assertRaises(ValueError):
            publish_apk.publish(bad, self.tmp)
        meta = json.loads((self.tmp / "version.json").read_text())
        meta["android"] = {"versionCode": 99, "sha256": "x"}
        (self.tmp / "version.json").write_text(json.dumps(meta))
        with self.assertRaises(ValueError):
            publish_apk.publish(self.apk, self.tmp)

    def test_published_apk_matches_version_json(self):
        meta = json.loads((ROOT / "version.json").read_text())
        if not meta.get("android"):
            self.skipTest("no APK published yet")
        data = (ROOT / meta["android"]["apk"]).read_bytes()
        self.assertEqual(len(data), meta["android"]["size"])
        self.assertEqual(hashlib.sha256(data).hexdigest(), meta["android"]["sha256"])


if __name__ == "__main__":
    unittest.main()
