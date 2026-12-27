"""Offline tests for the content build and the 4x-daily refresh.
Run: python3 -m unittest discover -s tests -p 'test_*.py'
"""
import importlib.util
import io
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parent.parent
FIX = ROOT / "tests" / "fixtures"
NOW = 1796713620  # 2026-12-08 07:07 UTC = 12:37 IST (midday slot)


def load_refresh():
    spec = importlib.util.spec_from_file_location("refresh", ROOT / "scripts" / "refresh.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class BuildContentTest(unittest.TestCase):
    def test_build_succeeds(self):
        r = subprocess.run([sys.executable, str(ROOT / "scripts" / "build_content.py")], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        lib = json.loads((ROOT / "data" / "library.json").read_text())
        self.assertGreater(len(lib["cards"]), 400)
        ids = [c["id"] for c in lib["cards"]]
        self.assertEqual(len(ids), len(set(ids)))
        for q in lib["questions"]:
            self.assertGreaterEqual(len(q["no"]), 2)
        for g in lib["guesses"]:
            self.assertGreater(g["ans"], 0)


class RefreshTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        shutil.copy(ROOT / "data" / "library.json", self.tmp / "library.json")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def run_refresh(self, now=NOW):
        r = subprocess.run([sys.executable, str(ROOT / "scripts" / "refresh.py"), "--fixtures", str(FIX),
                            "--data", str(self.tmp), "--now", str(now)], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        return json.loads((self.tmp / "feed.json").read_text())

    def test_feed_schema_and_content(self):
        feed = self.run_refresh()
        self.assertEqual(set(feed), {"v", "updated", "drops", "news", "buzz", "sources"})
        titles = [n["t"] for n in feed["news"]]
        self.assertTrue(any("MCP server" in t for t in titles))
        self.assertFalse(any("woodworking" in t for t in titles), "off-topic story should be filtered")
        self.assertFalse(any("sourdough" in t for t in titles), "off-topic blog post should be filtered")
        lib_ids = {c["id"] for c in json.loads((self.tmp / "library.json").read_text())["cards"]}
        drop = feed["drops"][0]
        self.assertEqual(drop["id"], "2026-12-08-1")
        self.assertEqual(drop["label"], "Midday drop")
        self.assertEqual(len(drop["cards"]), 11)
        self.assertTrue(set(drop["cards"]) <= lib_ids)
        tracks = [c.split(":")[0] for c in drop["cards"]]
        self.assertEqual({t: tracks.count(t) for t in ("consult", "pm", "data", "soft", "mind", "saas")},
                         {"consult": 2, "pm": 1, "data": 2, "soft": 1, "mind": 1, "saas": 1})
        self.assertIn("ai:model-context-protocol-mcp", [h["id"] for h in feed["buzz"]["hot"]])
        self.assertIn("FlowBench", [e["term"] for e in feed["buzz"]["emerging"]])
        self.assertIn("OpenAI", [o["name"] for o in feed["buzz"]["orgs"]])

    def test_same_slot_keeps_drop_and_next_slot_rotates(self):
        first = self.run_refresh()
        again = self.run_refresh(NOW + 600)
        self.assertEqual(first["drops"][0], again["drops"][0])
        later = self.run_refresh(NOW + 6 * 3600)  # 18:37 IST
        self.assertEqual(later["drops"][0]["label"], "Evening drop")
        self.assertNotEqual(set(later["drops"][0]["cards"]), set(first["drops"][0]["cards"]))
        turns = [[c.split(":")[0] for c in d["cards"] if c.split(":")[0] in ("mind", "mentalist")] for d in later["drops"]]
        self.assertEqual(turns, [["mentalist"], ["mind"]], "mental strength and mentalist cards take turns")
        self.assertEqual(len(later["drops"]), 2)

    def test_claude_definitions_are_cached_and_validated(self):
        refresh = load_refresh()
        terms = [{"term": "FlowBench", "n": 3, "ex": [{"t": "FlowBench: Evaluating agents", "u": "https://x"}]},
                 {"term": "ZQX", "n": 2, "ex": [{"t": "ZQX says hi", "u": "https://y"}]}]
        payload = {"content": [{"type": "text", "text": json.dumps([
            {"term": "FlowBench", "def": "A benchmark for long-horizon enterprise agents.", "why": "Shows agent reliability."},
            {"term": "ZQX", "def": None, "why": ""}])}]}

        class Resp(io.BytesIO):
            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

        cache = {}
        with mock.patch.dict("os.environ", {"ANTHROPIC_API_KEY": "test-key"}), \
                mock.patch("urllib.request.urlopen", return_value=Resp(json.dumps(payload).encode())) as m:
            n = refresh.define_with_claude(terms, cache)
        self.assertEqual(n, 2)
        req = m.call_args[0][0]
        self.assertEqual(req.full_url, "https://api.anthropic.com/v1/messages")
        self.assertEqual(req.headers.get("X-api-key"), "test-key")
        self.assertEqual(cache["flowbench"]["def"], "A benchmark for long-horizon enterprise agents.")
        self.assertIsNone(cache["zqx"]["def"])
        with mock.patch.dict("os.environ", {"ANTHROPIC_API_KEY": "test-key"}), mock.patch("urllib.request.urlopen") as m2:
            self.assertEqual(refresh.define_with_claude(terms, cache), 0)
            m2.assert_not_called()

    def test_no_key_means_no_network_call(self):
        refresh = load_refresh()
        with mock.patch.dict("os.environ", {"ANTHROPIC_API_KEY": ""}), mock.patch("urllib.request.urlopen") as m:
            self.assertEqual(refresh.define_with_claude([{"term": "X1", "n": 2, "ex": [{"t": "t", "u": "u"}]}], {}), 0)
            m.assert_not_called()


if __name__ == "__main__":
    unittest.main()
