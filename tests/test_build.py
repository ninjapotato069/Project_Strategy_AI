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
