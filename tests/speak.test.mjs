// Speak mode helpers. Run: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyse, opening, queue, nextQuestion, claudePrompt, claudeUrl, storiesFor, wordCount, openBank } from "../js/speak.js";

const story = { id: "s:x", set: "story", secs: 120, q: "Tell me about a process you improved", tags: ["process", "cost"] };
const fit = { id: "s:y", set: "fit", secs: 60, q: "Why consulting?" };

const STRONG = "I cut cost per customer communication by 58% in one year. I owned communications across SMS, email and WhatsApp, millions of messages a month. " +
  "First, I built a unit-economics model by channel. Second, I removed duplicate triggers. Third, I moved messages to cheaper channels and renegotiated rates. " +
  "As a result cost per message fell 58% and we met the operating plan, which won an award.";
const WEAK = "So basically we were kind of looking at costs and I think we maybe changed some things and um it was actually a good learning for the team you know and we all worked on it together and we tried things.";

test("a strong STAR answer scores well; a vague one doesn't", () => {
  const good = analyse(STRONG, 70, story);
  const bad = analyse(WEAK, 20, story);
  assert.ok(good.score >= 80, `strong: ${good.score}`);
  assert.ok(bad.score <= 45, `weak: ${bad.score}`);
  const byK = Object.fromEntries(bad.checks.map((c) => [c.k, c]));
  assert.equal(byK.open.status, "warn", "warm-up opening flagged");
  assert.equal(byK.result.status, "bad", "no result flagged");
  assert.notEqual(byK.fillers.status, "ok");
  assert.notEqual(byK.hedges.status, "ok");
  assert.equal(byK.own.status, "bad", "all 'we', no 'I'");
});

test("untimed answers estimate the time from the words and don't judge pace", () => {
  const r = analyse(STRONG, 0, story);
  assert.equal(r.est, true);
  assert.equal(r.pace, null);
  assert.ok(r.secs > 20 && r.secs < 60);
});

test("pace is judged only when it looks spoken", () => {
  assert.equal(analyse(STRONG, 25, fit).pace.status, "ok"); // ~150 wpm
  assert.equal(analyse(STRONG, 300, fit).pace.status, "info"); // typed slowly
});

test("opening: first sentence, or the first 25 words without punctuation", () => {
  assert.equal(opening("Three reasons. First, the work.").text, "Three reasons.");
  const run = Array.from({ length: 40 }, (_, i) => `w${i}`).join(" ");
  const o = opening(run);
  assert.equal(o.full, false);
  assert.equal(wordCount(o.text.replace("…", "")), 25);
});

test("queue: due first, then new core questions, firm questions only for the chosen firm", () => {
  const qs = [
    { id: "a", set: "fit" }, { id: "b", set: "fit", core: true }, { id: "c", set: "story" },
    { id: "d", set: "firm", firm: "ey" }, { id: "e", set: "firm", firm: "kpmg" },
  ];
  const now = 1e12;
  const stats = { c: { due: now - 1000 }, a: { due: now + 1e6 } };
  assert.deepEqual(queue(qs, stats, { now }).map((q) => q.id), ["c", "b", "a"]);
  assert.deepEqual(queue(qs, stats, { now, firm: "ey" }).map((q) => q.id), ["c", "b", "d", "a"]);
  assert.deepEqual(queue(qs, {}, { now, set: "firm" }).map((q) => q.id), ["d", "e"]);
  assert.equal(nextQuestion(qs, stats, { now }, "c").id, "b");
});

test("stories match on tags, best overlap first", () => {
  const bank = { stories: [{ id: "1", tags: ["cost"] }, { id: "2", tags: ["process", "cost"] }, { id: "3", tags: ["ai"] }] };
  assert.deepEqual(storiesFor(story, bank).map((s) => s.id), ["2", "1"]);
  assert.deepEqual(storiesFor({ tags: [] }, bank), []);
  assert.deepEqual(storiesFor(story, null), []);
});

test("Claude prompt carries the question, the answer and the facts, and fits in a link", () => {
  const res = analyse(STRONG, 70, story);
  const p = claudePrompt({ q: story, text: STRONG, res, firm: "kpmg", stories: [{ title: "Cost", sixty: "Cut cost 58%." }] });
  assert.match(p, /KPMG consulting interviewer/);
  assert.match(p, /Tell me about a process you improved/);
  assert.match(p, /58% in one year/);
  assert.match(p, /Verified facts/);
  const long = claudePrompt({ q: story, text: STRONG.repeat(40), res, stories: Array(5).fill({ title: "T", sixty: "x ".repeat(400) }) });
  assert.ok(claudeUrl(long).length < 9000, `url length ${claudeUrl(long).length}`);
});

test("the sealed story bank opens with the right code only", async () => {
  const sealed = JSON.parse(readFileSync(new URL("./fixtures/stories.sealed.json", import.meta.url), "utf8"));
  const bank = await openBank(" test2-code3 abcde-fghjk ", sealed); // spaces, dashes and case don't matter
  assert.equal(bank.stories[0].title, "Test story");
  await assert.rejects(openBank("TEST2-CODE3-ABCDE-FGHJX", sealed));
  await assert.rejects(openBank("TEST2-CODE3-ABCDE-FGHJK", { kdf: "nope" }), /isn't a sealed story bank/);
});
