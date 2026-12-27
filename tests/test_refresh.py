"""Offline tests for the content build and the 4x-daily refresh.
Run: python3 -m unittest discover -s tests -p 'test_*.py'
"""
import gzip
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
        self.assertFalse(any("MCP server" in t for t in titles), "Show HN posts aren't headlines, though they still count towards the radar")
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

    def test_business_headlines_have_their_own_lane(self):
        feed = self.run_refresh()
        biz = [n for n in feed["news"] if n["l"] == "biz"]
        self.assertEqual(len(biz), 1, [n["t"] for n in biz])
        self.assertIn("Quick-commerce firms", biz[0]["t"], "one headline per story; no stock tips, no festivals")
        self.assertTrue(all(n["l"] in ("ai", "biz") for n in feed["news"]))
        self.assertFalse({"XYZQ", "NCLAT"} & {e["term"] for e in feed["buzz"]["emerging"]}, "business acronyms stay out of the AI radar")
        again = self.run_refresh(NOW + 6 * 3600)  # read back from the archive
        self.assertEqual([n["l"] for n in again["news"] if n["s"] == "Mint Companies"], ["biz"])

    def test_headlines_are_varied_and_free_of_noise(self):
        refresh = load_refresh()
        def item(t, s="Hacker News", pop=3.0, l=None, age=1):
            return {"h": t[:10] + s, "t": t, "u": "https://example.com/" + str(abs(hash(t))), "s": s, "ts": NOW - age * 3600, "pop": pop, "w": 1.0,
                    "terms": [], "models": [], "orgs": [], **({"l": l} if l else {})}
        items = [item(t, pop=9) for t in ("OpenAI cuts prices for agents", "DeepSeek opens its training data", "GPU rentals fall to a two-year low",
                 "Courts test an AI judge in Estonia", "Why LLM evals keep breaking", "A robot learns to fold laundry with AI", "Nvidia backs a chip rival")]
        items += [item("Show HN: I built an AI calendar"), item("Ask HN: which LLM do you use?"), item("Tell HN: AI ate my homework"),
                  item("Anthropic ships a new Claude model", "TechCrunch", 1.0), item("New Claude model ships from Anthropic", "The Verge", 1.0),
                  item("See the data behind our investigation of deaths at the border", "MIT Technology Review", 1.0),
                  item("Why AI agents still fail at simple jobs", "MIT Technology Review", 1.0), item("Pelican brass band carols", "Simon Willison", 1.0)]
        news = refresh.choose_news(items, NOW, refresh.is_ai)
        titles = [n["t"] for n in news]
        self.assertFalse([t for t in titles if " HN:" in t], "no community posts")
        self.assertEqual(sum(n["s"] == "Hacker News" for n in news), 5, "capped")
        self.assertGreaterEqual(len({n["s"] for n in news[:3]}), 2, "the first three come from different places")
        self.assertEqual(sum("Claude model" in t for t in titles), 1, "one headline per story")
        self.assertFalse([t for t in titles if "border" in t or "Pelican" in t], "broad feeds: only stories about AI")
        self.assertIn("Why AI agents still fail at simple jobs", titles)

    def test_articles_without_a_date_never_pass_for_new(self):
        refresh = load_refresh()
        class Feeds:
            fixtures = None
            def get(self, url, key):
                if key == "biz_mckinsey.xml":
                    return b'<rss version="2.0"><channel><item><title>Economic conditions outlook for company leaders</title><link>https://m.example/a</link></item></channel></rss>'
                if key == "biz_mint_companies.xml":
                    return b'<rss version="2.0"><channel><item><title>Bank plans a share sale to fund growth</title><link>https://n.example/b</link><pubDate>Mon, 07 Dec 2026 07:07:00 GMT</pubDate></item></channel></rss>'
                raise OSError("offline")
        items, _ = refresh.collect(Feeds(), NOW, refresh.is_ai)
        self.assertEqual({it["s"]: it.get("nd") for it in items}, {"McKinsey": 1, "Mint Companies": None})
        for it in items:
            it["h"] = it["s"]; it["terms"] = it["models"] = it["orgs"] = []
        news = refresh.choose_news(items, NOW, refresh.is_ai)
        self.assertEqual([(n["s"], n.get("nd")) for n in news], [("Mint Companies", None), ("McKinsey", 1)], "yesterday's dated story comes first")

    def test_compressed_feeds_are_unpacked(self):
        refresh = load_refresh()
        xml = b'<rss version="2.0"><channel><item><title>T</title><link>https://x.example/a</link></item></channel></rss>'
        self.assertEqual(len(refresh.parse_feed(refresh.unzip(gzip.compress(xml)))), 1)
        self.assertEqual(refresh.unzip(xml), xml)

    def test_feeds_with_relative_links_or_only_an_id(self):
        parse = load_refresh().parse_feed
        atom = b"""<feed xmlns="http://www.w3.org/2005/Atom"><link href="https://x.example/"/>
          <entry><title type="html">Relative &amp;amp; fine</title><link href="/2026/12/a"/><id>tag:x,2026:1</id><updated>2026-12-08T05:00:00Z</updated></entry>
          <entry><title>Only an id</title><id>https://x.example/2026/12/b</id></entry>
          <entry><title>No address at all</title><id>tag:x,2026:3</id></entry></feed>"""
        got = parse(atom, "https://x.example/feed")
        self.assertEqual([(r["title"], r["link"]) for r in got], [("Relative & fine", "https://x.example/2026/12/a"), ("Only an id", "https://x.example/2026/12/b")])
        self.assertTrue(got[0]["ts"])

    def test_noise_is_left_out_without_losing_real_stories(self):
        noise = load_refresh().NOT_NEWS
        for t in ("Show HN: my weekend agent", "Stocks to buy today: five picks", "Gold, silver to remain volatile amid thin holiday trade",
                  "Gold price today: check rates in your city", "CEO gives staff a 12-day break, wins internet", "Manager's reply to a leave request goes viral",
                  "Buying a laptop? Here's why this chip deserves your attention", "The Best of 2026: 25 stories"):
            self.assertRegex(t, noise)
        for t in ("Gold prices slide: why the RBI is weighing relief for gold loan NBFCs", "Interest rates: what a cut means for banks", "Viral Acharya on inflation",
                  "Adaptive Gradient Descent Breaks the Silver Rate", "People are going viral turning a chatbot into a surveillance machine",
                  "Quick-commerce firms raise delivery fees", "What best-of-breed suites cost", "Goldman raises its forecast for AI prices", "Why buying a rival rarely works"):
            self.assertNotRegex(t, noise)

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
