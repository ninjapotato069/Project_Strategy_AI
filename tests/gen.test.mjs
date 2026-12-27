// Run: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { MATH, PMGEN, DATAGEN, SAASGEN, MENTALGEN, usd, drillItem, drillTopics, guessItem, GUESS, GUESS_ORDER, scoreGuess, sigmaLevel } from "../js/gen.js";
import { rngFrom, parseNum, fmtBig, fmtIN, fmtIntl } from "../js/core.js";

const BAD = /NaN|undefined|Infinity|null|\[object|\d\.\d{4,}/;

function checkItem(it, name) {
  assert.ok(it.q && typeof it.q === "string", `${name}: question text`);
  assert.ok(!BAD.test(it.q), `${name}: bad token in question: ${it.q}`);
  assert.ok(Array.isArray(it.opts) && it.opts.length >= 3, `${name}: at least 3 options`);
  assert.equal(new Set(it.opts).size, it.opts.length, `${name}: options unique: ${it.opts}`);
  assert.ok(it.ans >= 0 && it.ans < it.opts.length, `${name}: answer index`);
  for (const o of it.opts) assert.ok(!BAD.test(o), `${name}: bad option ${o}`);
  assert.ok(Array.isArray(it.steps) && it.steps.length > 0, `${name}: worked steps`);
  for (const s of it.steps) assert.ok(!BAD.test(s), `${name}: bad step ${s}`);
  assert.ok(it.topic, `${name}: topic`);
}

test("every case-maths generator produces valid questions", () => {
  for (const [name, g] of Object.entries(MATH)) {
    const rng = rngFrom("math-" + name);
    for (let i = 0; i < 1500; i++) checkItem(g(rng), name);
  }
});

test("every PM/Six Sigma generator produces valid questions", () => {
  for (const [name, g] of Object.entries(PMGEN)) {
    const rng = rngFrom("pm-" + name);
    for (let i = 0; i < 1500; i++) checkItem(g(rng), name);
  }
});

test("every data and analytics generator produces valid questions", () => {
  for (const [name, g] of Object.entries(DATAGEN)) {
    const rng = rngFrom("data-" + name);
    for (let i = 0; i < 1500; i++) checkItem(g(rng), name);
  }
});

test("every B2B SaaS metrics generator produces valid questions", () => {
  for (const [name, g] of Object.entries(SAASGEN)) {
    const rng = rngFrom("saas-" + name);
    for (let i = 0; i < 1500; i++) checkItem(g(rng), name);
  }
});

test("every lightning-maths generator produces valid questions", () => {
  for (const [name, g] of Object.entries(MENTALGEN)) {
    const rng = rngFrom("mental-" + name);
    for (let i = 0; i < 1500; i++) checkItem(g(rng), name);
  }
});

test("drill topics cover every generator", () => {
  for (const set of ["math", "pm", "data", "saas", "mentalist"]) {
    const topics = drillTopics(set);
    const all = Object.values(topics).flat();
    const gens = { math: MATH, pm: PMGEN, data: DATAGEN, saas: SAASGEN, mentalist: MENTALGEN }[set];
    assert.deepEqual(new Set(all), new Set(Object.keys(gens)));
    for (const t of Object.keys(topics)) {
      const rng = rngFrom(set + t);
      for (let i = 0; i < 50; i++) assert.equal(drillItem(set, rng, t).topic, t);
    }
  }
});

test("EVM maths is right on a known example", () => {
  // Spot-check the formulas through the steps text.
  const rng = rngFrom("evm-check");
  for (let i = 0; i < 200; i++) {
    const it = PMGEN.evm(rng);
    const m = it.q.match(/₹(\d+) crore\. By now the plan was (\d+)% complete; the work is actually (\d+)% complete and ₹([\d.,]+) crore/);
    assert.ok(m, it.q);
    const BAC = +m[1], pl = +m[2] / 100, ap = +m[3] / 100, AC = parseFloat(m[4].replace(/,/g, ""));
    assert.ok(AC < BAC, "AC below BAC so TCPI is defined");
    const metric = it.q.match(/What is the (\w+)\?/)[1];
    const EV = BAC * ap, PV = BAC * pl, CPI = EV / AC;
    const expect = { CPI, SPI: EV / PV, TCPI: (BAC - EV) / (BAC - AC) }[metric];
    if (expect !== undefined) assert.equal(it.opts[it.ans], String(Number(expect.toFixed(2))));
  }
});

test("sigma level conversion matches the standard table", () => {
  assert.ok(Math.abs(sigmaLevel(3.4) - 6) < 0.05);
  assert.ok(Math.abs(sigmaLevel(233) - 5) < 0.05);
  assert.ok(Math.abs(sigmaLevel(6210) - 4) < 0.05);
  assert.ok(Math.abs(sigmaLevel(66807) - 3) < 0.05);
  assert.ok(Math.abs(sigmaLevel(308538) - 2) < 0.05);
});

test("guesstimate templates produce finite, positive answers with steps", () => {
  for (const key of Object.keys(GUESS)) {
    const rng = rngFrom("g-" + key);
    for (let i = 0; i < 400; i++) {
      const g = guessItem(rng, key);
      assert.ok(g.ref > 0 && isFinite(g.ref), `${key}: ref ${g.ref}`);
      assert.ok(!BAD.test(g.q), `${key}: q ${g.q}`);
      for (const [k, v] of g.assume) assert.ok(!BAD.test(String(k) + String(v)), `${key}: assume ${k} ${v}`);
      for (const s of g.steps) assert.ok(!BAD.test(s), `${key}: step ${s}`);
      assert.ok(g.unit && g.tip, `${key}: unit and tip`);
    }
  }
});

test("daily sets have months of different puzzles to walk through", () => {
  assert.ok(Object.keys(GUESS).length >= 37);
  assert.deepEqual([...GUESS_ORDER].sort(), Object.keys(GUESS).sort(), "every type once in the rotation");
  const texts = new Set();
  for (const key of GUESS_ORDER) for (let i = 0; i < 40; i++) texts.add(guessItem(rngFrom(`${key}-${i}`), key).q);
  assert.ok(texts.size >= 300, `${texts.size} distinct puzzles`);
  const a = guessItem(rngFrom("same"), "water"), b = guessItem(rngFrom("same"), "water");
  assert.deepEqual(a, b, "the same seed gives the same puzzle");
});

test("guess scoring bands", () => {
  assert.equal(scoreGuess(100, 100).label, "Bullseye");
  assert.equal(scoreGuess(180, 100).label, "Close");
  assert.equal(scoreGuess(30, 100).label, "Ballpark");
  assert.equal(scoreGuess(1, 100).label, "Rethink the drivers");
  assert.equal(scoreGuess(0, 100), null);
});

test("number parsing and formatting", () => {
  assert.equal(parseNum("14 lakh"), 1.4e6);
  assert.equal(parseNum("1.4M"), 1.4e6);
  assert.equal(parseNum("2,50,000"), 250000);
  assert.equal(parseNum("3e6"), 3e6);
  assert.equal(parseNum("₹16,000 crore"), 1.6e11);
  assert.equal(parseNum("about 8 lakh"), 8e5);
  assert.equal(parseNum("eight"), null);
  assert.equal(fmtBig(800000), "8 lakh");
  assert.equal(fmtBig(1.2e7), "1.2 crore");
  assert.equal(fmtBig(1.6e11), "16,000 crore");
  assert.equal(fmtIN(1234567.8), "12,34,567.8");
  assert.equal(fmtIntl(3.4e9), "3.4B");
});

test("data drills compute the right answers on known cases", () => {
  const rng = rngFrom("data-check");
  for (let i = 0; i < 300; i++) {
    const n = DATAGEN.npsCalc(rng);
    const [, P, Pa, D] = n.q.match(/(\d+) promoters \(9–10\), (\d+) passives \(7–8\) and (\d+) detractors/).map(Number);
    assert.equal(n.opts[n.ans], String(Math.round(((P - D) / (P + Pa + D)) * 100)));
    const a = DATAGEN.apeCalc(rng);
    const [, R, S] = a.q.match(/₹(\d+) crore of annualised regular premium and ₹(\d+) crore of single/).map(Number);
    assert.equal(a.opts[a.ans], `₹${fmtIN(R + 0.1 * S, 0)} crore`);
    const h = DATAGEN.holdoutLift(rng);
    const [, N, sent, hold] = h.q.replace(/,/g, "").match(/went to (\d+) customers and (\d+)% paid on time against (\d+)%/).map(Number);
    assert.equal(h.opts[h.ans], fmtIN(Math.round(((sent - hold) / 100) * N), 0));
  }
});

test("SaaS maths is right on known examples", () => {
  assert.equal(usd(950), "$950");
  assert.equal(usd(8333), "$8,333");
  assert.equal(usd(22000), "$22K");
  assert.equal(usd(150000), "$150K");
  assert.equal(usd(48.4e6), "$48.4M");
  assert.equal(usd(1.2e9), "$1.2B");
  // the correct option always matches the worked answer in the last step
  for (let i = 0; i < 300; i++) {
    const rng = rngFrom("saas-known-" + i);
    const n = SAASGEN.nrrCalc(rng);
    const pct = n.steps.at(-1).match(/= (\d+)%\.$/)[1];
    assert.equal(n.opts[n.ans], `${pct}%`);
    const c = SAASGEN.churnCompound(rng);
    const m = Number(c.q.match(/loses ([\d.]+)%/)[1]) / 100;
    assert.equal(c.opts[c.ans], `${Math.round((1 - (1 - m) ** 12) * 100)}%`);
    const b = SAASGEN.burnMultiple(rng);
    assert.match(b.opts[b.ans], /^[\d.]+: (amazing|great|good|suspect|bad)$/);
    const x = Number(b.opts[b.ans].split(":")[0]);
    const grade = x < 1 ? "amazing" : x <= 1.5 ? "great" : x <= 2 ? "good" : x <= 3 ? "suspect" : "bad";
    assert.ok(b.opts[b.ans].endsWith(grade));
  }
});

test("SaaS puzzles give sensible answers", () => {
  for (let i = 0; i < 200; i++) {
    const m = guessItem(rngFrom("sm-" + i), "saasmarket");
    assert.ok(m.money && m.ref >= 1e8 && m.ref <= 1e11, `market ₹${m.ref}`); // ₹10 crore to ₹10,000 crore
    const r = guessItem(rngFrom("sr-" + i), "saasreps");
    assert.ok(r.ref > 0 && r.ref < 60, `reps ${r.ref}`);
  }
});
