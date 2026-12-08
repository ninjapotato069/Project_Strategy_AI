"""Dropped words become cards. Run: python3 -m unittest discover -s tests -p 'test_*.py'"""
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
import inbox  # noqa: E402

NOW = 1796713620  # fixed clock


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


class FakeNet:
    """Answers Wikipedia, Hacker News and Claude requests from small dictionaries."""

    def __init__(self, wiki=None, claude=None, fail=False):
        self.wiki, self.claude, self.fail, self.calls = wiki or {}, claude, fail, []

    def get_json(self, url):
        self.calls.append(url)
        if self.fail:
            raise OSError("network down")
        if "hn.algolia.com" in url:
            if "mesh" in url.lower():
                return {"hits": [{"title": "What we learned running a data mesh for two years", "created_at_i": NOW - 86400}]}
            return {"hits": []}
        if "list=search" in url:
            for term, (title, _) in self.wiki.items():
                if term.lower() in inbox.urllib.parse.unquote(url).lower():
                    return {"query": {"search": [{"title": title, "snippet": ""}]}}
            return {"query": {"search": []}}
        if "page/summary" in url:
            for _, (title, extract) in self.wiki.items():
                if title.replace(" ", "_") in inbox.urllib.parse.unquote(url):
                    return {"type": "standard", "extract": extract,
                            "content_urls": {"desktop": {"page": f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}"}}}
        return {}

    def post_json(self, url, payload, headers):
        self.calls.append(url)
        return {"content": [{"type": "text", "text": json.dumps(self.claude)}]}


def issue(n, terms, track="auto", owner=True, note=""):
    body = "\n".join(["<!-- psai-inbox -->", f"Track: {track}", *([f"Note: {note}"] if note else []), "", *[f"- {t}" for t in terms]])
    return {"number": n, "title": "Inbox: " + ", ".join(terms), "body": body, "author_association": "OWNER" if owner else "NONE",
            "user": {"login": "ninjapotato069" if owner else "someone"}}


WIKI = {"data mesh": ("Data mesh", "Data mesh is a sociotechnical approach to building a decentralised data architecture "
                      "by treating data as a product owned by business domains. It aims to make analytics data easier to "
                      "find and use across a large organisation.")}


class InboxTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        shutil.copytree(ROOT / "content", self.tmp / "content")
        (self.tmp / "data").mkdir()
        shutil.copyfile(ROOT / "data/library.json", self.tmp / "data/library.json")
        (self.tmp / "content/inbox.md").unlink(missing_ok=True)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def build(self):
        importlib.reload(build_content)
        build_content.CONTENT = self.tmp / "content"
        build_content.OUT = self.tmp / "data/library.json"
        self.assertEqual(build_content.main(), 0)
        return json.loads((self.tmp / "data/library.json").read_text())

    def test_parses_what_the_app_sends(self):
        p = inbox.parse_issue(issue(7, ["semantic layer", "Agentforce", "semantic layer", "`code`"], track="data", note="a webinar"))
        self.assertEqual(p, {"number": 7, "track": "data", "note": "a webinar", "terms": ["semantic layer", "Agentforce", "code"]})
        self.assertEqual(inbox.parse_issue({"number": 8, "title": "Inbox: data mesh; dbt", "body": ""})["terms"], ["data mesh", "dbt"])
        self.assertIsNone(inbox.parse_issue({"number": 9, "title": "Bug: chart overlaps", "body": "The chart overlaps"}))

    def test_new_existing_and_unknown_words(self):
        gh = FakeGitHub([issue(1, ["data mesh", "RAG", "Zyzzyxology"]), issue(2, ["data mesh"], owner=False)])
        out = inbox.run(self.tmp, gh, FakeNet(WIKI), NOW)
        self.assertEqual(out, {"issues": 1, "added": 1, "words": 3})
        self.assertEqual(gh.closed, [1], "the stranger's issue is left alone")
        md = (self.tmp / "content/inbox.md").read_text()
        self.assertIn("## Data mesh", md)
        self.assertIn("track: data", md, "track inferred from the definition")
        self.assertIn("In the news:", md)
        self.assertIn("src: https://en.wikipedia.org/wiki/Data_mesh", md)
        log = json.loads((self.tmp / "data/inbox.json").read_text())
        status = {i["term"]: i["status"] for i in log["items"]}
        self.assertEqual(status, {"data mesh": "added", "RAG": "existing", "Zyzzyxology": "not_found"})
        comment = gh.comments[0][1]
        self.assertIn("new card in Data & Business Analysis", comment)
        self.assertIn("already in the app as Retrieval-augmented generation (RAG)", comment)
        self.assertIn("no definition found", comment)
        # the build picks the card up, and the id matches what the app was told
        lib = self.build()
        card = next(c for c in lib["cards"] if c["term"] == "Data mesh" and c.get("inbox"))
        self.assertEqual(card["id"], next(i["id"] for i in log["items"] if i["status"] == "added"))
        self.assertIn("Your words", lib["tracks"]["data"]["cats"])

    def test_claude_writes_the_card_when_a_key_is_set(self):
        claude = {"term": "Data contract (DC)", "track": "data", "def": "An agreed spec between data producers and consumers.",
                  "why": "Stops silent breakages.", "ex": "Orders table schema versioned.", "aka": ["DC"], "lvl": 3}
        gh = FakeGitHub([issue(3, ["data contracts for streams"])])
        inbox.run(self.tmp, gh, FakeNet(WIKI, claude=claude), NOW, key="k", model="m")
        md = (self.tmp / "content/inbox.md").read_text()
        self.assertIn("## Data contract (DC)\ntrack: data\nlvl: 3", md)
        self.assertIn("why: Stops silent breakages.", md)

    def test_unknown_to_claude_falls_back_to_wikipedia(self):
        gh = FakeGitHub([issue(4, ["data mesh"])])
        inbox.run(self.tmp, gh, FakeNet(WIKI, claude={"unknown": True}), NOW, key="k", model="m")
        self.assertIn("## Data mesh", (self.tmp / "content/inbox.md").read_text())

    def test_network_failure_leaves_the_issue_for_next_time(self):
        gh = FakeGitHub([issue(5, ["data mesh"])])
        out = inbox.run(self.tmp, gh, FakeNet(fail=True), NOW)
        self.assertEqual(out["words"], 0)
        self.assertEqual(gh.closed, [])
        self.assertFalse((self.tmp / "content/inbox.md").exists())

    def test_a_canonical_name_already_in_the_library_is_not_duplicated(self):
        claude = {"term": "Retrieval-augmented generation (RAG)", "track": "ai", "def": "Retrieval then generation.", "lvl": 2}
        gh = FakeGitHub([issue(6, ["retrieval augmented gen"])])
        out = inbox.run(self.tmp, gh, FakeNet(claude=claude), NOW, key="k", model="m")
        self.assertEqual(out["added"], 0)
        self.assertIn("already in the app", gh.comments[0][1])

    def test_a_broken_inbox_file_never_fails_the_build(self):
        (self.tmp / "content/inbox.md").write_text(inbox.HEADER + "\n## No track here\ndef: something\n\n"
                                                   "## Fine word\ntrack: pm\ndef: A fine definition.\nadded: 2026-12-08\n"
                                                   "\n## Missing def\ntrack: ai\n\n## SQL joins\ntrack: data\ndef: duplicate of a real card\n")
        lib = self.build()
        terms = [c["term"] for c in lib["cards"] if c.get("inbox")]
        self.assertEqual(terms, ["Fine word"])
        self.assertTrue(any("skipped" in w for w in build_content.warnings))


if __name__ == "__main__":
    unittest.main()
