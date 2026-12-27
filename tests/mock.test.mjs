// Mock interviews: complete, varied, and scored fairly. Run: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rngFrom } from "../js/core.js";

globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
const M = await import("../js/mock.js");
const LIB = JSON.parse(readFileSync(new URL("../data/library.json", import.meta.url), "utf8"));

test("every role and length builds a complete interview", () => {
  for (const role of Object.keys(M.ROLES)) for (const kind of Object.keys(M.KINDS)) {
    for (let k = 0; k < 40; k++) {
      const parts = M.buildMock(kind, role, LIB, rngFrom(`${role}-${kind}-${k}`));
      assert.equal(parts.length, M.KINDS[kind].parts.length);
      assert.equal(new Set(parts.map((p) => p.id + p.q)).size, parts.length, `${role}: no part twice`);
      for (const p of parts) {
        assert.ok(p.q && p.secs >= 45 && p.w > 0 && M.PART_NAME[p.k], JSON.stringify(p).slice(0, 200));
        assert.doesNotMatch(`${p.q}${p.model || ""}`, /undefined|\[object/);
        if (p.way === "guess") assert.ok(p.ref > 0 && p.steps.length);
        if (p.way === "mcq") assert.ok(p.opts[p.ans]);
        if (["say", "write"].includes(p.way)) assert.ok(p.model || p.shape, `${p.k} ${p.id} has something to compare with`);
      }
      const mins = parts.reduce((a, p) => a + p.secs, 0) / 60;
      assert.ok(Math.abs(mins - M.KINDS[kind].mins) <= M.KINDS[kind].mins * 0.35, `${kind} takes about ${M.KINDS[kind].mins} min (${mins.toFixed(1)})`);
      const c = parts.find((p) => p.k === "case"), r = parts.find((p) => p.k === "reco");
      if (c) assert.equal(c.title, r.title, "one case all the way through");
    }
  }
});

test("role questions are worth asking: real ones where there are any, and concepts a client would care about", () => {
  const byId = new Map(LIB.cards.map((c) => [c.id, c]));
  const seen = {};
  for (const role of Object.keys(M.ROLES)) {
    seen[role] = [];
    for (let k = 0; k < 400; k++) for (const p of M.buildMock("quick", role, LIB, rngFrom(`know-${role}-${k}`))) if (p.k === "know") seen[role].push(p);
    for (const p of seen[role]) {
      const c = byId.get(p.card);
      if (c) assert.doesNotMatch(`${c.cat} ${c.term}`, /Playbook|Guesstimate|Numbers|Formats|Buzz|Jira|shortcuts/, `${role}: ${p.q}`);
      if (/ vs /.test(p.q) && !c?.kind) assert.match(p.q, /what's the difference/, p.q);
    }
  }
  const asked = (role) => seen[role].filter((p) => !/^Explain|what's the difference/.test(p.q)).length / seen[role].length;
  for (const role of ["consult", "pm", "data", "saas"]) assert.ok(asked(role) > 0.6 && asked(role) < 0.9, `${role}: ${asked(role)}`);
  assert.ok(seen.saas.some((p) => byId.get(p.card)?.cat === "Efficiency & profitability"), "a word inside another word doesn't rule a category out");
});

test("recent questions aren't repeated while there are others", () => {
  const first = M.buildMock("full", "data", LIB, rngFrom("a"));
  const avoid = new Set(first.map((p) => p.id));
  for (let k = 0; k < 30; k++) {
    const next = M.buildMock("full", "data", LIB, rngFrom(`b${k}`), avoid);
    for (const p of next) if (["fit", "story", "know", "case"].includes(p.k)) assert.ok(!avoid.has(p.id), `${p.k} ${p.id} came up again`);
  }
});

test("marks: maths and estimates mark themselves, the rest waits for your rating", () => {
  const say = { k: "fit", way: "say", w: 10, set: "fit", secs: 90 }, write = { k: "case", way: "write", w: 10 };
  const mcq = { k: "maths", way: "mcq", w: 5, ans: 2 }, guess = { k: "guess", way: "guess", w: 15, ref: 1000 };
  assert.equal(M.scorePart(mcq, { pick: 2 }), 100);
  assert.equal(M.scorePart(mcq, { pick: 1 }), 0);
  assert.deepEqual([1000, 1900, 3500, 9000, 90000].map((you) => M.scorePart(guess, { you })), [100, 85, 60, 30, 10]);
  assert.equal(M.scorePart(guess, {}), 0);
  assert.equal(M.scorePart(say, { text: "" }), null, "not scored until you rate it");
  assert.equal(M.scorePart(write, { r: 3 }), 95);
  assert.equal(M.scorePart(say, { skip: true }), 0);
  const long = "I run customer operations for a large insurer. First, I cut cost by 30 percent. Second, I moved 25 percent of volume to digital. Third, I led a team of twelve people. That is why I want this role now.";
  const strong = M.scorePart(say, { text: long, secs: 80, r: 3 }), weak = M.scorePart(say, { text: long, secs: 80, r: 1 });
  assert.ok(strong > weak + 30 && strong <= 100, `${strong} against ${weak}`);
  const parts = [say, write, mcq, guess];
  const half = M.scoreMock(parts, [{ text: "" }, { r: 2 }, { pick: 2 }, { you: 1000 }]);
  assert.equal(half.open, 1);
  const all = M.scoreMock(parts, [{ r: 2 }, { r: 2 }, { pick: 2 }, { you: 1000 }]);
  assert.equal(all.total, Math.round((10 * 65 + 10 * 65 + 5 * 100 + 15 * 100) / 40));
});

test("fix first is the part that cost the most marks", () => {
  const parts = [{ k: "fit", w: 12 }, { k: "guess", w: 18 }, { k: "maths", w: 5 }];
  assert.equal(M.fixFirst(parts, [60, 60, 0], "data").k, "guess");
  assert.match(M.fixFirst(parts, [100, 100, 0], "saas").href, /drill\/saas/);
  assert.equal(M.fixFirst(parts, [100, 100, 100], "data"), null);
});

test("the debrief for Claude carries the answers and fits in a link", () => {
  const parts = M.buildMock("full", "consult", LIB, rngFrom("c")).map((p) => ({ ...p, text: "word ".repeat(700), you: 5000, pick: 0, s: 50 }));
  const prompt = M.debriefPrompt({ role: "consult", parts });
  assert.ok(prompt.length < 5800, String(prompt.length));
  assert.match(prompt, /1\. Warm-up/);
  assert.match(prompt, /Hire, borderline or no hire/);
});
