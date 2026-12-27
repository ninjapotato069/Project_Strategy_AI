// Today's page fits the time you have, stays put during the day, and points at the weakest subject. Run: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { BUDGETS, candidates, choose, pageFor, minutesOf, standing, weakest, week } from "../js/plan.js";
import { addDays } from "../js/core.js";

const FULL = { due: 60, set: "open", setLeft: 10, mentalist: 10, mind: 5, speak: true, mock: false, fresh: true, practice: true };
const none = () => false;
const ids = (list) => list.map((s) => s.id);
const total = (list) => list.reduce((a, s) => a + s.mins, 0);

test("every budget gives a page that fits, most useful steps first", () => {
  for (const b of BUDGETS) {
    const { page, extra } = choose(candidates(FULL, b), b);
    assert.ok(total(page) <= b + 5, `${b} min: ${total(page)}`);
    assert.equal(page.length + extra.length, 7, "nothing is lost");
    assert.equal(page[0].id, "review");
  }
  assert.deepEqual(ids(choose(candidates(FULL, 15), 15).page), ["review", "set", "speak"]);
  assert.deepEqual(ids(choose(candidates(FULL, 30), 30).page), ["review", "set", "mentalist", "speak"]);
  assert.equal(choose(candidates(FULL, 60), 60).extra.length, 0, "an hour covers everything");
  assert.equal(candidates(FULL, 15)[0].n, 10, "short days review fewer cards");
});

test("only what's available goes on the page", () => {
  assert.deepEqual(ids(candidates({ due: 0, set: "", mentalist: 0, mind: 0, speak: true, fresh: false, practice: false }, 30)), ["speak"]);
  assert.deepEqual(ids(candidates({ ...FULL, mock: true }, 30)).includes("speak"), false, "a mock interview replaces the single question");
  assert.deepEqual(candidates({}, 30), []);
  assert.equal(choose([{ id: "set", mins: 40 }], 15).page.length, 1, "never an empty page when there's something to do");
});

test("the page stays put for the day, and changing the time keeps what's done", () => {
  const p1 = pageFor(null, "2026-12-28", 30, FULL, none);
  assert.equal(pageFor(p1, "2026-12-28", 30, { ...FULL, due: 3 }, none), p1, "same day, same page");
  const done = (s) => s.id === "set";
  const p2 = pageFor(p1, "2026-12-28", 60, FULL, done);
  assert.equal(p2.page[0].id, "set", "finished steps stay");
  assert.equal(new Set(ids([...p2.page, ...p2.extra])).size, ids([...p2.page, ...p2.extra]).length, "no step twice");
  assert.ok(p2.page.length > p1.page.length);
  const p3 = pageFor(p1, "2026-12-28", 15, FULL, (s) => ["review", "set", "mentalist"].includes(s.id));
  assert.deepEqual(ids(p3.page), ["review", "set", "mentalist"], "already over a shorter budget: nothing more is asked");
  assert.notEqual(pageFor(p1, "2026-12-29", 30, FULL, none), p1, "a new page each day");
});

test("minutes are read from the programme's own words", () => {
  assert.equal(minutesOf("12 min"), 12);
  assert.equal(minutesOf("5 min, then all day"), 5);
  assert.equal(minutesOf(undefined, 7), 7);
});

test("weakest subject: enough answers, below the bar, lowest first", () => {
  const log = { ai: "1111111111", data: "1010101010", pm: "000", saas: "1110111011" };
  assert.deepEqual(standing(log, ["ai", "pm"]).map((s) => [s.pct, s.enough]), [[100, true], [0, false]]);
  assert.equal(weakest(log, ["ai", "data", "pm", "saas"]).track, "data");
  assert.equal(weakest({ ai: "1111111111" }, ["ai", "data"]), null, "nothing to fix");
  assert.equal(weakest(undefined, ["ai"]), null, "an old save has no log yet");
});

test("the week runs Monday to Sunday", () => {
  const days = { "2026-12-28": { xp: 80 }, "2026-12-30": { xp: 10 } };
  const w = week(days, 60, "2026-12-31", addDays); // a Thursday
  assert.deepEqual(w.map((d) => d.state), ["met", "none", "some", "none", "future", "future", "future"]);
  assert.deepEqual([w[0].key, w[6].key, w[3].today], ["2026-12-28", "2027-01-03", true]);
});
