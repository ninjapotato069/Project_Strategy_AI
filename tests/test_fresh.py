"""The refresh writes a few new questions and a puzzle each day, safely. Run: python3 -m unittest discover -s tests -p 'test_*.py'"""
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
import fresh  # noqa: E402
import inbox  # noqa: E402

NOW = 1797151800  # 13 Dec 2026, 14:20 in India
DAY = fresh.today(NOW)


class FakeClaude:
    def __init__(self, answer=None, error=None):
        self.answer, self.error, self.calls = answer, error, []

    def post_json(self, url, payload, headers):
        self.calls.append(payload)
        if self.error:
            raise self.error
        return {"content": [{"type": "text", "text": "Here:\n" + json.dumps(self.answer)}]}


def question(track, q, cat="whatever"):
    return {"track": track, "cat": cat, "lvl": 2, "q": q, "ok": "The right call, for a clear reason",
            "no": ["A tempting mistake, made in a hurry", "Another slip, for a good reason", "A third idea that sounds clever"], "exp": "Because it fits the situation."}


PUZZLE = {"title": "How many bicycles are sold in Pune each year?", "lvl": 2, "type": "Demand side, population",
          "answer": "≈ 3 lakh bicycles a year (range 2–4 lakh).", "ans": "3 lakh",
          "approach": "1. Pune metro ≈ 75 lakh people.\nhouseholds: 19 lakh at 4 people each\n3. Bicycles owned ≈ 25% of households × 1.2.\n4. Replaced every 5 years → ≈ 3 lakh a year.",
          "check": "Children grow out of bikes fast, so replacement could be quicker.", "tips": "Split children's and adults' bikes."}


class FreshTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        shutil.copytree(ROOT / "content", self.tmp / "content")
        (self.tmp / "content" / fresh.QUESTIONS).unlink(missing_ok=True)
        (self.tmp / "content" / fresh.PUZZLES).unlink(missing_ok=True)
        (self.tmp / "data").mkdir()
        self.build()
        (self.tmp / "data/feed.json").write_text(json.dumps({"news": [{"t": "A lab ships a faster model"}]}), encoding="utf-8")
        self.wanted = fresh.tracks_for(DAY)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def build(self):
        importlib.reload(build_content)
        build_content.CONTENT = self.tmp / "content"
        build_content.OUT = self.tmp / "data/library.json"
        self.assertEqual(build_content.main(), 0, build_content.errors)
        return json.loads((self.tmp / "data/library.json").read_text(encoding="utf-8"))

    def answer(self):
        cats = {t: v["cats"] for t, v in json.loads((self.tmp / "data/library.json").read_text())["tracks"].items()}
        qs = [question(t, f"A realistic situation for the {t} track: what should you do first?", cats[t][1]) for t in self.wanted]
        return {"questions": qs, "puzzle": PUZZLE}

    def test_tracks_take_turns(self):
        days = [fresh.tracks_for(f"2026-12-{d:02d}") for d in range(13, 21)]
        self.assertTrue(all(len(set(d)) == 4 for d in days))
        counts = {t: sum(d.count(t) for d in days) for t in fresh.ROTATION}
        self.assertEqual(set(counts.values()), {4}, "over eight days every track gets four questions")

    def test_without_a_key_nothing_happens(self):
        net = FakeClaude(self.answer())
        self.assertEqual(fresh.run(self.tmp, net, NOW, "")["status"], "no-key")
        self.assertEqual(net.calls, [])
        self.assertFalse((self.tmp / "content" / fresh.QUESTIONS).exists())

    def test_new_questions_and_puzzle_reach_the_library(self):
        net = FakeClaude(self.answer())
        out = fresh.run(self.tmp, net, NOW, "sk-test", "claude-test")
        self.assertEqual(out, {"status": "added", "questions": 4, "puzzle": True})
        prompt = net.calls[0]["messages"][0]["content"]
        self.assertEqual(net.calls[0]["model"], "claude-test")
        self.assertNotIn("output_config", net.calls[0], "only sent to models that know it")
        for t in self.wanted:
            self.assertIn(f"- {t} (", prompt)
        self.assertIn("A lab ships a faster model", prompt)
        self.assertIn("How many cars are there in Pune?", prompt, "existing guesstimates are listed to avoid")
        lib = self.build()
        new_q = [q for q in lib["questions"] if q.get("added") == DAY]
        self.assertEqual(sorted(q["track"] for q in new_q), sorted(self.wanted))
        for q in new_q:
            self.assertIn(q["cat"], lib["tracks"][q["track"]]["cats"])
            self.assertEqual(len(q["no"]), 3)
        g = next(g for g in lib["guesses"] if g.get("added") == DAY)
        self.assertEqual((g["title"], g["cat"], g["ans"]), (PUZZLE["title"], "Daily puzzles", 300000.0))
        self.assertIn("Households: 19 lakh", g["approach"], "a line that looks like a key is defused")
        self.assertEqual(fresh.run(self.tmp, net, NOW + 3600, "sk-test")["status"], "done-today")
        self.assertEqual(len(net.calls), 1, "once a day")

    def test_requests_fit_current_models(self):
        """Claude 5 models think inside max_tokens and return thinking blocks first; cut-off answers aren't used."""
        body = inbox.claude_body("claude-sonnet-5-6", "Hi", 16000, "medium")
        self.assertEqual(body["output_config"], {"effort": "medium"})
        self.assertFalse({"thinking", "temperature", "top_p", "top_k"} & set(body), "5.6 rejects these")
        self.assertEqual([m["role"] for m in body["messages"]], ["user"], "no prefill")
        self.assertNotIn("output_config", inbox.claude_body("claude-haiku-4-5", "Hi", 100))
        thinking = {"stop_reason": "end_turn", "content": [{"type": "thinking", "thinking": "{"}, {"type": "text", "text": "{}"}]}
        self.assertEqual(inbox.claude_text(thinking), "{}")
        for stop in ("max_tokens", "refusal"):
            with self.assertRaises(ValueError):
                inbox.claude_text({"stop_reason": stop, "content": [{"type": "text", "text": "{}"}]})

    def test_a_right_answer_that_stands_out_is_dropped(self):
        a = self.answer()
        a["questions"][0]["ok"] = "A long, careful and very complete answer that mentions every condition, exception and next step"
        a["questions"][0]["no"] = ["Do nothing", "Panic", "Ask someone else"]
        out = fresh.run(self.tmp, FakeClaude(a), NOW, "sk-test")
        self.assertEqual(out["questions"], 3)

    def test_bad_items_are_dropped(self):
        a = self.answer()
        lib_q = json.loads((self.tmp / "data/library.json").read_text())["questions"][0]
        a["questions"] = [
            question("nonsense", "Which track is this? It is not a real track at all."),
            {**question(self.wanted[0], "Too few options here for this to be a fair question?"), "no": ["Only one"]},
            question(self.wanted[1], lib_q["q"]),  # already in the library
            question(self.wanted[2], "A fine question about prioritising two urgent requests at once?", "Not a category"),
        ]
        a["puzzle"] = {**PUZZLE, "ans": "lots"}
        out = fresh.run(self.tmp, FakeClaude(a), NOW, "sk-test")
        self.assertEqual(out, {"status": "added", "questions": 1, "puzzle": False})
        lib = self.build()
        q = next(q for q in lib["questions"] if q.get("added") == DAY)
        self.assertEqual(q["cat"], lib["tracks"][self.wanted[2]]["cats"][0], "an unknown category falls back to the first")
        self.assertFalse((self.tmp / "content" / fresh.PUZZLES).exists())

    def test_errors_never_break_the_refresh(self):
        busy = urllib.error.HTTPError("u", 529, "Overloaded", {}, io.BytesIO(b""))
        self.assertEqual(fresh.run(self.tmp, FakeClaude(error=busy), NOW, "sk-test")["status"], "error")
        self.assertEqual(fresh.run(self.tmp, FakeClaude({"questions": "nope"}), NOW, "sk-test")["status"], "empty")
        broken = "# ai\n\n## Q\ncat: x\nq: A question with no answers at all?\nadded: 2026-12-13\n"
        self.assertFalse(fresh.append_safely(self.tmp, {fresh.QUESTIONS: broken}))
        self.assertFalse((self.tmp / "content" / fresh.QUESTIONS).exists(), "rolled back")
        self.build()


if __name__ == "__main__":
    unittest.main()
