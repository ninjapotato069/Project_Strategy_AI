// The Mentalist gym: every round is playable, drawn correctly and marked fairly. Run: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rngFrom } from "../js/core.js";
import { MENTALGEN, weekdayOf } from "../js/gen.js";
import * as G from "../js/gym.js";

const LIB = JSON.parse(readFileSync(new URL("../data/library.json", import.meta.url), "utf8"));
const numbers = LIB.numbers.flatMap((g) => g.items.filter((i) => i.n).map((i) => ({ ...i, field: g.field })));

test("every drill at every level gives a complete round", () => {
  for (const [id, D] of Object.entries(G.GYM)) for (const level of G.levelsOf(id)) {
    const rng = rngFrom(`${id}-${level}`);
    for (let k = 0; k < 150; k++) {
      const R = G.newRound(id, level, rng, { numbers });
      assert.equal(R.of, D.levels[level].of);
      if (R.mode !== "mcq") continue;
      const items = R.parts.flatMap((p) => p.items);
      assert.equal(items.length, R.of, `${id} ${level}: one mark per question`);
      for (const it of items) {
        assert.equal(it.opts.length, 4, `${id}: ${it.q} ${it.opts}`);
        assert.equal(new Set(it.opts).size, 4, `${id}: options differ: ${it.opts}`);
        assert.ok(it.opts[it.ans], it.q);
        assert.doesNotMatch(it.q + it.opts.join(), /undefined|NaN|null/);
      }
    }
    assert.ok(LIB.cards.some((c) => c.id === D.card), `${id}: its skill card exists`);
    assert.ok(G.GYM_GROUPS.includes(D.group));
    assert.doesNotMatch(D.says(D.levels[level], level), /undefined/);
  }
});

test("witness answers match the scene, and the scene is described for screen readers", () => {
  const rng = rngFrom("scene");
  let lures = 0;
  for (let k = 0; k < 400; k++) {
    const s = G.makeScene(rng, 2 + (k % 2));
    const svg = G.sceneSVG(s);
    assert.match(svg, /aria-label="[^"]*clock at \d+:\d\d/);
    assert.doesNotMatch(svg, /undefined|NaN/);
    for (const it of G.sceneQuestions(s, rng, 12)) {
      const right = it.opts[it.ans];
      if (/clock/.test(it.q)) assert.equal(right, `${s.clock.h}:${String(s.clock.m).padStart(2, "0")}`);
      if (/How many cups/.test(it.q)) assert.equal(right, String(s.cups));
      if (/wearing glasses/.test(it.q)) assert.ok(right.startsWith("The person"), "someone always wears glasses");
      if (/wearing a hat/.test(it.q) && s.people.every((p) => !p.hat)) assert.equal(right, "Nobody");
      if (/umbrella/.test(it.q) && !s.umbrella) { lures++; assert.equal(right, "There was no umbrella"); }
      if (/was on the table/.test(it.q)) assert.ok(s.items.includes(right.replace(/^An? /, "")));
      if (/was not on the table/.test(it.q)) assert.ok(!s.items.includes(right.replace(/^An? /, "")));
    }
  }
  assert.ok(lures > 100, "some questions ask about things that weren't there");
});

test("spot the change: the picture really differs, unless nothing changed", () => {
  const rng = rngFrom("spot");
  let same = 0;
  for (let k = 0; k < 200; k++) for (const p of G.newRound("spot", 1 + (k % 3), rng).parts) {
    const it = p.items[0], right = it.opts[it.ans];
    const differs = G.sceneSVG(it.before) !== G.sceneSVG(it.scene);
    assert.equal(differs, right !== "Nothing changed", right);
    if (!differs) same++;
  }
  assert.ok(same > 10);
});

test("faces: names are distinct, options stay plausible, and each person can be told apart", () => {
  const rng = rngFrom("faces");
  for (let k = 0; k < 200; k++) {
    const R = G.newRound("faces", 1 + (k % 3), rng), { group } = R.parts[0].study;
    assert.equal(new Set(group.map((g) => g.name)).size, group.length);
    assert.equal(new Set(group.map((g) => G.faceSVG(g.p, "x"))).size, group.length);
    for (const it of R.parts[0].items) {
      const who = group.find((g) => g.p === it.face);
      assert.equal(it.opts[it.ans], /do\?/.test(it.q) ? who.job : who.name);
      assert.doesNotMatch(G.describe(it.face), /undefined|false/);
      if (/Who/.test(it.q)) for (const o of it.opts) assert.ok(G.NAMES[it.face.f ? "f" : "m"].includes(o), `${o} fits the face`);
    }
  }
});

test("word lists: any order, small slips forgiven, wrong words not counted", () => {
  assert.equal(new Set(G.WORDS).size, G.WORDS.length, "no repeats in the pool");
  const words = ["candle", "monkey", "bridge", "umbrella", "salt"];
  const all = G.scoreList(words, "candle, monkey, bridge, umbrella, salt");
  assert.deepEqual([all.score, all.inOrder, all.extra], [5, 5, 0]);
  const some = G.scoreList(words, "salt and brigde\nUmbrellas monkeys zebra");
  assert.deepEqual([some.score, some.extra], [4, 1]);
  assert.equal(some.inOrder, 2);
  assert.equal(G.scoreList(["goat", "coat"], "coat boat").score, 1, "short words must be exact");
  assert.equal(G.scoreList(words, "").score, 0);
  assert.equal(G.scoreList(words, "salt salt salt").score, 1, "one mark per word");
});

test("digits are marked in place", () => {
  assert.deepEqual(G.scoreDigits("31415926", "3141 5926").score, 8);
  const m = G.scoreDigits("31415926", "31425");
  assert.deepEqual([m.score, m.slip], [4, 4]);
});

test("the magic square adds up in every direction for any number", () => {
  for (let n = 21; n <= 100; n++) {
    const c = G.squareCells(n), sum = (idx) => idx.reduce((a, i) => a + c[i], 0);
    for (const l of G.squareLines) assert.equal(sum(l), n);
    for (const extra of [[0, 3, 12, 15], [5, 6, 9, 10], [0, 1, 4, 5], [2, 3, 6, 7], [8, 9, 12, 13], [10, 11, 14, 15]]) assert.equal(sum(extra), n, "corners, middle and quarters");
  }
  const c = G.squareCells(47);
  assert.equal(G.scoreSquare(47, c, G.squareHoles).score, 4);
  const wrong = c.slice(); wrong[G.squareHoles[0]] += 1;
  assert.equal(G.scoreSquare(47, wrong, G.squareHoles).score, 3);
  const turned = [...Array(16).keys()].map((i) => c[(3 - (i % 4)) * 4 + Math.floor(i / 4)]);
  assert.equal(G.scoreSquare(47, turned, [...Array(16).keys()]).score, 16, "another arrangement that works counts");
});

test("magician's choice always ends on the target", () => {
  const rng = rngFrom("choice");
  for (let k = 0; k < 100; k++) for (const it of G.newRound("choice", 1, rng).parts[0].items) {
    const target = it.q.match(/target is \*\*(.+?)\*\*/)[1], right = it.opts[it.ans];
    const touched = [...it.q.split(/They /)[1].matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);
    if (touched.length === 2) assert.match(right, touched.includes(target) ? /use those two/ : /take those two away/);
    else assert.match(right, touched[0] === target ? /you've chosen/ : /Put that one aside/);
  }
});

test("ranges: lakh, crore, percent and swapped ends are understood", () => {
  const it = (n, fmt) => ({ n, fmt });
  assert.equal(G.scoreRange(it(1.48e9, "count"), "140 crore", "160 crore").hit, true);
  assert.equal(G.scoreRange(it(60, "pct"), "70%", "50 %").hit, true, "ends the wrong way round");
  assert.equal(G.scoreRange(it(3.3e14, "inr"), "₹300 lakh crore", "₹350 lakh crore").hit, true);
  assert.equal(G.scoreRange(it(500, "num"), "10", "20").hit, false);
  assert.equal(G.scoreRange(it(500, "num"), "ten", "20"), null);
  assert.match(G.calibrationVerdict(5, 5), /so far/);
  assert.match(G.calibrationVerdict(10, 20), /narrow/);
  assert.match(G.calibrationVerdict(18, 20), /Well calibrated/);
  assert.match(G.calibrationVerdict(20, 20), /too wide/);
});

test("lightning maths is right", () => {
  const rng = rngFrom("mental");
  const num = (s) => Number(s.replace(/,/g, ""));
  for (let k = 0; k < 1500; k++) {
    const c = MENTALGEN.cubeRoot(rng), cube = num(c.q.match(/\*\*([\d,]+)\*\*/)[1]);
    assert.equal(Number(c.opts[c.ans]) ** 3, cube);
    for (const [g, op] of [["timesEleven", /(\d+) × (\d+)/], ["nearHundred", /(\d+) × (\d+)/], ["middleSquares", /(\d+) × (\d+)/], ["castNines", /(\d+) × (\d+)/]]) {
      const q = MENTALGEN[g](rng), [, a, b] = q.q.match(op);
      assert.equal(num(q.opts[q.ans]), a * b, q.q);
    }
    for (const g of ["weekdayThisYear", "weekdayAnyYear"]) {
      const q = MENTALGEN[g](rng), date = q.q.match(/\*\*(.+?)\*\*/)[1];
      const want = new Date(`${date} 12:00 UTC`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
      assert.equal(q.opts[q.ans], want, date);
      assert.ok(q.steps.at(-1).includes(want));
    }
  }
  assert.equal(weekdayOf(2026, 8, 15), 6, "15 August 2026 is a Saturday");
});

test("the 1,089 routine works for every number that fits its rule", () => {
  const rev = (n) => Number(String(n).padStart(3, "0").split("").reverse().join(""));
  for (let n = 100; n < 1000; n++) {
    if (Math.abs(Math.floor(n / 100) - (n % 10)) < 2) continue;
    const d = Math.abs(n - rev(n));
    assert.equal(d + rev(d), 1089, String(n));
  }
});

test("the programme: six weeks of seven days, every drill opens, every card exists", () => {
  const P = LIB.mentalist, ids = new Set(LIB.cards.map((c) => c.id));
  assert.equal(P.days.length, 42);
  assert.equal(P.blocks.length, 6);
  for (const d of P.days) {
    assert.equal(d.block, Math.floor((d.n - 1) / 7));
    for (const k of ["learn", "drill", "do", "reflect", "time"]) assert.ok(d[k], `day ${d.n}: ${k}`);
    assert.ok(d.tools.length && d.cards.every((c) => ids.has(c)), `day ${d.n}`);
  }
  assert.deepEqual(P.days[0].tools, P.days[41].tools, "the final test repeats the first one");
  assert.ok(P.shows.length >= 10);
  for (const s of P.shows) assert.ok(s.fix && s.secret && s.cards.every((c) => ids.has(c)), s.title);
});
