"""Thoughts are sealed on the phone, opened only in CI and sent back sealed. Run: python3 -m unittest discover -s tests -p 'test_*.py'"""
import importlib
import io
import json
import pathlib
import shutil
import sys
import tempfile
import unittest
import urllib.error

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import build_content  # noqa: E402
import thoughts  # noqa: E402

NOW = 1796713620  # fixed clock
FX = json.loads((ROOT / "tests/fixtures/vault.json").read_text(encoding="utf-8"))
KEY = thoughts.parse_key(FX["key"])
OTHER = bytes(range(1, 33))


class FakeGitHub:
    owner = "ninjapotato069"

    def __init__(self, issues):
        self.issues, self.comments, self.closed = issues, [], []

    def open_issues(self):
        return [i for i in self.issues if i["number"] not in self.closed]

    def is_owner(self, issue):
        return issue.get("author_association") == "OWNER"

    def comment(self, n, body):
        self.comments.append((n, body))

    def close(self, n):
        self.closed.append(n)


class FakeClaude:
    def __init__(self, answer=None, error=None):
        self.answer, self.error, self.calls = answer, error, []

    def post_json(self, url, payload, headers):
        self.calls.append(payload)
        if self.error:
            raise self.error
        return {"content": [{"type": "text", "text": "Here you go:\n" + json.dumps(self.answer)}]}


def thought(n, text, mode="think", key=KEY, owner=True, created="2026-12-09T03:00:00Z", tid=None):
    token = thoughts.seal(key, {"text": text, "mode": mode, "at": NOW * 1000})
    body = "\n".join(["<!-- psai-thought -->", "Sealed on the phone.", f"id: {tid or f'th{n:04d}xyz'}", f"kcv: {thoughts.kcv(key)}", "", token])
    return {"number": n, "title": "Thought", "body": body, "author_association": "OWNER" if owner else "NONE", "created_at": created}


CLAUDE = {"title": "Offer or wait", "question": "Which choice builds the career you want?",
          "summary": "Both paths are good; the real question is which skills you want in three years.",
          "angles": [{"name": "Options", "points": ["Take the offer", "Wait a year"]}, {"name": "Bad", "points": "not a list"}],
          "believe": ["The offer won't come again"], "risks": ["Sunk cost"], "next": ["Write the criteria today", 42],
          "ask": ["What would you tell a friend?"], "cards": ["Pre-mortem", "Not a real card", "pre-mortem"]}


class ThoughtsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        shutil.copytree(ROOT / "content", self.tmp / "content")
        (self.tmp / "data").mkdir()
        importlib.reload(build_content)
        build_content.CONTENT = self.tmp / "content"
        build_content.OUT = self.tmp / "data/library.json"
        self.assertEqual(build_content.main(), 0)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def published(self):
        return json.loads((self.tmp / "data/thoughts.json").read_text(encoding="utf-8"))

    def test_sealing_matches_the_app(self):
        self.assertEqual(thoughts.kcv(KEY), FX["kcv"])
        self.assertEqual(thoughts.unseal(KEY, FX["js_token"]), FX["plain"], "opens what the app's WebCrypto code sealed")
        self.assertEqual(thoughts.seal(KEY, FX["plain"], iv=bytes(range(100, 112))), FX["py_token"])
        with self.assertRaises(Exception):
            thoughts.unseal(OTHER, FX["js_token"])
        tampered = FX["js_token"][:-3] + ("AAA" if not FX["js_token"].endswith("AAA") else "BBB")
        with self.assertRaises(Exception):
            thoughts.unseal(KEY, tampered)
        for bad in ("", "short", FX["key"][:-1], FX["key"] + "AA", "has spaces in it"):
            with self.assertRaises(ValueError):
                thoughts.parse_key(bad)

    def test_claude_insight_is_published_sealed(self):
        text = "Should I take the offer from a consulting firm or wait a year to finish my MBA prep?"
        gh = FakeGitHub([thought(1, text, mode="decide")])
        net = FakeClaude(CLAUDE)
        out = thoughts.run(self.tmp, gh, net, NOW, FX["key"], "sk-test", "claude-test")
        self.assertEqual(out, {"done": 1, "waiting": 0, "errors": 0})
        self.assertEqual(net.calls[0]["model"], "claude-test")
        prompt = net.calls[0]["messages"][0]["content"]
        self.assertIn(text, prompt)
        self.assertIn("Pre-mortem", prompt, "the card shortlist includes the defaults for a decision")
        pub = self.published()
        self.assertEqual((pub["kcv"], pub["engine"]), (FX["kcv"], "claude"))
        raw = (self.tmp / "data/thoughts.json").read_text(encoding="utf-8")
        self.assertNotIn("consulting", raw, "nothing readable is published")
        item = pub["items"][0]
        self.assertEqual((item["id"], item["issue"], item["engine"]), ("th0001xyz", 1, "claude"))
        sealed = thoughts.unseal(KEY, item["token"])
        self.assertEqual((sealed["text"], sealed["mode"], sealed["engine"]), (text, "decide", "claude"))
        ins = sealed["insight"]
        self.assertEqual(ins["cards"], ["mind:pre-mortem"], "only real cards, once")
        self.assertEqual([a["name"] for a in ins["angles"]], ["Options"], "malformed angles are dropped")
        self.assertEqual(ins["next"], ["Write the criteria today"])
        self.assertEqual(gh.closed, [1])
        self.assertNotIn("offer", gh.comments[0][1].lower(), "the comment says nothing about the thought")

    def test_basic_breakdown_without_an_api_key(self):
        gh = FakeGitHub([thought(2, "Should I join a consulting firm or stay in my current role for another year?"),
                         thought(3, "I want to understand how RAG and vector databases work")])
        thoughts.run(self.tmp, gh, None, NOW, FX["key"])
        pub = self.published()
        self.assertEqual(pub["engine"], "basic")
        by_issue = {i["issue"]: thoughts.unseal(KEY, i["token"]) for i in pub["items"]}
        decide = by_issue[2]["insight"]
        self.assertIn("Option A: join a consulting firm", decide["angles"][0]["points"])
        self.assertIn("mind:pre-mortem", decide["cards"])
        learn = by_issue[3]["insight"]
        self.assertIn("ai:retrieval-augmented-generation-rag", learn["cards"])
        self.assertIn("ai:vector-database", learn["cards"])
        self.assertIn("mind:feynman-technique", learn["cards"])
        self.assertTrue(all(i["engine"] == "basic" for i in pub["items"]))
        self.assertEqual(sorted(gh.closed), [2, 3])

    def test_without_the_secret_thoughts_wait(self):
        gh = FakeGitHub([thought(4, "Planning my week")])
        thoughts.run(self.tmp, gh, None, NOW, "")
        self.assertEqual((gh.comments, gh.closed), ([], []))
        pub = self.published()
        self.assertEqual((pub["kcv"], pub["engine"], pub["items"]), (None, "basic", []))

    def test_a_different_key_is_reported_and_closed(self):
        gh = FakeGitHub([thought(5, "Secret plan", key=OTHER)])
        out = thoughts.run(self.tmp, gh, None, NOW, FX["key"])
        self.assertEqual(out["errors"], 1)
        self.assertEqual(self.published()["items"][0], {"id": "th0005xyz", "issue": 5, "at": NOW, "error": "key"})
        self.assertIn("different key", gh.comments[0][1])
        self.assertEqual(gh.closed, [5])

    def test_busy_claude_waits_then_falls_back(self):
        busy = urllib.error.HTTPError("https://api.anthropic.com/v1/messages", 529, "Overloaded", {}, io.BytesIO(b""))
        gh = FakeGitHub([thought(6, "How do I plan my month?")])
        out = thoughts.run(self.tmp, gh, FakeClaude(error=busy), NOW, FX["key"], "sk-test", "m")
        self.assertEqual(out["waiting"], 1)
        self.assertEqual((gh.comments, gh.closed, self.published()["items"]), ([], [], []))
        old = FakeGitHub([thought(7, "How do I plan my month?", created="2026-12-01T00:00:00Z")])
        thoughts.run(self.tmp, old, FakeClaude(error=busy), NOW, FX["key"], "sk-test", "m")
        self.assertEqual(self.published()["items"][0]["engine"], "basic", "after two days the basic breakdown is used")
        bad_key = urllib.error.HTTPError("u", 401, "Unauthorized", {}, io.BytesIO(b""))
        gh2 = FakeGitHub([thought(8, "Another thought")])
        thoughts.run(self.tmp, gh2, FakeClaude(error=bad_key), NOW, FX["key"], "sk-bad", "m")
        self.assertEqual(self.published()["items"][0]["engine"], "basic", "a rejected API key falls back at once")

    def test_only_the_owners_thoughts_are_read(self):
        stranger = thought(9, "Hello", owner=False)
        inbox_issue = {"number": 10, "title": "Inbox: data mesh", "body": "<!-- psai-inbox -->\n- data mesh", "author_association": "OWNER"}
        gh = FakeGitHub([stranger, inbox_issue])
        thoughts.run(self.tmp, gh, None, NOW, FX["key"])
        self.assertEqual((gh.comments, gh.closed), ([], []))

    def test_hard_moments_get_a_caring_answer(self):
        net = FakeClaude(CLAUDE)
        gh = FakeGitHub([thought(11, "Everything is falling apart and I want to die")])
        thoughts.run(self.tmp, gh, net, NOW, FX["key"], "sk-test", "m")
        self.assertEqual(net.calls, [], "not sent to the model")
        item = self.published()["items"][0]
        self.assertEqual(item["engine"], "care")
        self.assertIn("14416", thoughts.unseal(KEY, item["token"])["insight"]["summary"])

    def test_unchanged_runs_leave_the_file_alone(self):
        gh = FakeGitHub([thought(12, "A plan for the week")])
        thoughts.run(self.tmp, gh, None, NOW, FX["key"])
        first = (self.tmp / "data/thoughts.json").read_text()
        thoughts.run(self.tmp, gh, None, NOW + 3600, FX["key"])
        self.assertEqual((self.tmp / "data/thoughts.json").read_text(), first, "no commit just for a timestamp")
        thoughts.run(self.tmp, gh, None, NOW + 7200, FX["key"], "sk-new", "m")
        self.assertEqual(self.published()["engine"], "claude", "adding the API key is announced to the app")


if __name__ == "__main__":
    unittest.main()
