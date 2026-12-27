"""Content build checks for guides and daily practice. Run: python3 -m unittest discover -s tests -p 'test_*.py'"""
import importlib
import json
import pathlib
import shutil
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_content  # noqa: E402


class BuildTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        shutil.copytree(ROOT / "content", self.tmp / "content")
        (self.tmp / "data").mkdir()

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def build(self):
        importlib.reload(build_content)
        build_content.CONTENT = self.tmp / "content"
        build_content.OUT = self.tmp / "data/library.json"
        code = build_content.main()
        lib = json.loads(build_content.OUT.read_text()) if code == 0 else None
        return code, lib

    def test_speak_questions(self):
        code, lib = self.build()
        self.assertEqual(code, 0)
        sp = lib["speak"]
        self.assertEqual([s["id"] for s in sp["sets"]], ["fit", "story", "case", "domain", "firm"])
        self.assertGreaterEqual(len(sp["questions"]), 40)
        ids = {q["id"] for q in sp["questions"]}
        for core in ("s:tmay", "s:why-consulting", "s:why-now", "s:why-deloitte", "s:why-ey", "s:why-kpmg", "s:why-pwc"):
            self.assertIn(core, ids)
        self.assertEqual({q["firm"] for q in sp["questions"] if q["set"] == "firm"}, {"deloitte", "ey", "kpmg", "pwc"})
        self.assertTrue(all(20 <= q["secs"] <= 300 and q["test"] and q["shape"] for q in sp["questions"]))
        self.assertTrue(all(q.get("tags") for q in sp["questions"] if q["set"] == "story"), "stories can be matched")

    def test_speak_rejects_bad_questions(self):
        (self.tmp / "content/speak.md").write_text("# Firm-specific\n\n## Why us?\nsecs: 900\ntest: x\nshape: y\n")
        code, _ = self.build()
        self.assertEqual(code, 1)
        joined = " ".join(build_content.errors)
        self.assertIn("secs must be", joined)
        self.assertIn("need a firm", joined)

    def test_real_content_builds_cleanly(self):
        code, lib = self.build()
        self.assertEqual(code, 0)
        self.assertEqual(build_content.warnings, [])
        self.assertIn("soft", lib["tracks"])
        talk = next(g for g in lib["guides"] if g["id"] == "talk-to-anyone-without-freezing")
        self.assertGreaterEqual(len(talk["steps"]), 5)
        self.assertTrue(any("blank" in k["title"] for k in talk["kits"]), "the freeze rescue box is there")
        self.assertTrue(all(r.get("id") for g in lib["guides"] for r in g.get("rel", [])), "guide links resolve")
        P = lib["practice"]
        self.assertEqual([r["lvl"] for r in P["ladder"]], [1, 2, 3, 4, 5, 6])
        for rung in range(1, 7):
            self.assertTrue(any(i["area"] == "conversation" and i["lvl"] == rung for i in P["items"]))
        guide_ids = {g["id"] for g in lib["guides"]}
        self.assertTrue(all(i["guide"] in guide_ids for i in P["items"] if "guide" in i))
        self.assertTrue(any(i.get("kind") == "speak" for i in P["items"]))
        self.assertGreaterEqual(len(P["prompts"]), 30)
        self.assertGreaterEqual(sum(q["track"] == "soft" for q in lib["questions"]), 20)
        soft_cats = set(lib["tracks"]["soft"]["cats"])
        self.assertTrue(all(q["cat"] in soft_cats for q in lib["questions"] if q["track"] == "soft"), "quiz-by-category finds them")

    def test_right_answers_cant_be_guessed_by_length(self):
        """Picking the longest option used to score 81% on this bank. By chance it would be 25%."""
        code, lib = self.build()
        self.assertEqual(code, 0)
        qs = lib["questions"]
        self.assertGreaterEqual(len(qs), 260)
        longest = [q for q in qs if len(q["ok"]) > max(map(len, q["no"]))]
        self.assertLess(len(longest) / len(qs), 0.40, "the right answer is the longest option too often")
        shortest = [q for q in qs if len(q["ok"]) < min(map(len, q["no"]))]
        self.assertLess(len(shortest) / len(qs), 0.40, "and it shouldn't be the shortest too often either")
        for q in qs:
            self.assertEqual(len({o.lower() for o in [q["ok"], *q["no"]]}), 1 + len(q["no"]), q["q"])
            self.assertTrue(q["exp"], q["q"])

    def test_saas_track(self):
        code, lib = self.build()
        self.assertEqual(code, 0)
        self.assertEqual(lib["tracks"]["saas"]["name"], "B2B SaaS")
        saas = [c for c in lib["cards"] if c["track"] == "saas"]
        learn = [c for c in saas if c.get("kind") != "qa"]
        qa = [c for c in saas if c.get("kind") == "qa"]
        self.assertGreaterEqual(len(learn), 100)
        self.assertGreaterEqual(len(qa), 10)
        self.assertTrue(all(c["cat"].startswith("Interview: ") for c in qa), "interview questions sit in their own categories")
        self.assertTrue(all(c.get("test") and c.get("ex") for c in qa), "every interview question has a test and a model answer")
        self.assertTrue(all(r.get("id") for c in saas for r in c.get("rel", [])), "related cards resolve")
        terms = {c["term"].lower() for c in lib["cards"] if c["track"] != "saas"}
        self.assertFalse([c["term"] for c in learn if c["term"].lower() in terms], "no card repeats another track's")
        for term in ("Annual recurring revenue (ARR)", "Net revenue retention (NRR)", "CAC payback period", "Rule of 40",
                     "Product-led growth (PLG)", "Usage-based pricing (UBP)", "SOC 2", "Data fiduciary and data processor (DPDP)"):
            self.assertIn(term, {c["term"] for c in learn})
        cats = set(lib["tracks"]["saas"]["cats"])
        qs = [q for q in lib["questions"] if q["track"] == "saas"]
        self.assertGreaterEqual(len(qs), 25)
        self.assertTrue(all(q["cat"] in cats for q in qs), "quiz-by-category finds them")
        bench = next(g for g in lib["numbers"] if g["field"] == "B2B SaaS benchmarks")
        self.assertGreaterEqual(sum(1 for i in bench["items"] if "n" in i), 8)
        self.assertTrue(all(i.get("src") or i.get("asof") or "note" in i for i in bench["items"]))

    def test_mentalist_track(self):
        code, lib = self.build()
        self.assertEqual(code, 0)
        cards = [c for c in lib["cards"] if c["track"] == "mentalist"]
        self.assertGreaterEqual(len(cards), 55)
        self.assertEqual(lib["tracks"]["mentalist"]["cats"], ["Observation", "Memory Systems", "Lightning Maths", "Reading People",
                                                              "Influence & Showmanship", "Sharper Thinking"])
        self.assertTrue(all(r.get("id") for c in cards for r in c.get("rel", [])), "related cards resolve")
        terms = {c["term"].lower() for c in lib["cards"] if c["track"] != "mentalist"}
        self.assertFalse([c["term"] for c in cards if c["term"].lower() in terms], "no card repeats another track's")
        cats = set(lib["tracks"]["mentalist"]["cats"])
        qs = [q for q in lib["questions"] if q["track"] == "mentalist"]
        self.assertGreaterEqual(len(qs), 35)
        self.assertEqual({q["cat"] for q in qs}, cats, "every category has questions")
        text = " ".join(c["def"] + c.get("why", "") for c in cards).lower()
        for claim in ("54% of the time", "found no support", "little evidence"):
            self.assertIn(claim, text, "the cards say what doesn't work")

    def test_broken_mentalist_day_fails_the_build(self):
        p = self.tmp / "content/mentalist_plan.md"
        p.write_text(p.read_text().replace("tool: witness:1; list:1; digits:1", "tool: witness:9; crystal-ball", 1)
                     .replace("card: Seen or assumed; The four-pass scan", "card: Telepathy", 1).replace("# Influence\n", "# Influence\n\n## Extra day\ndo: x\n", 1))
        code, _ = self.build()
        self.assertEqual(code, 1)
        errs = "\n".join(build_content.errors)
        for want in ("unknown drill 'witness:9'", "unknown drill 'crystal-ball'", "card 'Telepathy' not found", "missing learn", "6 weeks of 7 days"):
            self.assertIn(want, errs)

    def test_broken_guide_and_practice_fail_the_build(self):
        g = self.tmp / "content/guides.md"
        g.write_text(g.read_text() + "\n# Half-written guide\n\n## About\nfor: x\nblurb: y\nplay: z\n\n## Only step\ndo: something\n")
        p = self.tmp / "content/practice.md"
        p.write_text(p.read_text().replace("guide: Work the room at an event", "guide: No such guide", 1)
                     .replace("# Relationships", "# Hobbies", 1))
        code, _ = self.build()
        self.assertEqual(code, 1)
        errs = "\n".join(build_content.errors)
        self.assertIn("needs at least three steps", errs)
        self.assertIn("'No such guide' not found", errs)
        self.assertIn("'# Hobbies' must be", errs)


if __name__ == "__main__":
    unittest.main()
