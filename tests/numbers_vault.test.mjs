// Fingertip-number formatting and quiz choices; sealing thoughts the same way the refresh does. Run: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fmtFigure, figureChoices, numberQuestion, rngFrom, sigOf } from "../js/core.js";
import * as Vault from "../js/vault.js";

const LIB = JSON.parse(readFileSync(new URL("../data/library.json", import.meta.url), "utf8"));
const FX = JSON.parse(readFileSync(new URL("./fixtures/vault.json", import.meta.url), "utf8"));

test("figures read the way they're quoted", () => {
  assert.equal(fmtFigure(1.48e9, "count"), "148 crore");
  assert.equal(fmtFigure(2.5e10, "count"), "2,500 crore");
  assert.equal(fmtFigure(2.3e6, "count", 2), "23 lakh");
  assert.equal(fmtFigure(64000, "count", 2), "64,000");
  assert.equal(fmtFigure(3.46e14, "inr"), "₹346 lakh crore");
  assert.equal(fmtFigure(1.4e15, "inr", 2), "₹1,400 lakh crore");
  assert.equal(fmtFigure(2.16e12, "inr"), "₹2.16 lakh crore");
  assert.equal(fmtFigure(3.2e11, "inr", 2), "₹32,000 crore");
  assert.equal(fmtFigure(2.34e5, "inr"), "₹2.34 lakh");
  assert.equal(fmtFigure(7000, "inr", 2), "₹7,000");
  assert.equal(fmtFigure(8.63e11, "usd"), "$863 billion");
  assert.equal(fmtFigure(2.16e13, "usd"), "$21.6 trillion");
  assert.equal(fmtFigure(8.3e9, "intl", 2), "8.3 billion");
  assert.equal(fmtFigure(6.09, "pct"), "6.09%");
  assert.equal(fmtFigure(86400, "num"), "86,400");
  assert.deepEqual([552, 4.3, 6, 1.48e9, 1846].map(sigOf), [3, 2, 2, 3, 3]);
});

test("every quiz number gets four distinct, sensible choices with the answer among them", () => {
  const items = LIB.numbers.flatMap((g) => g.items.filter((i) => i.n).map((i) => ({ ...i, field: g.field })));
  assert.ok(items.length >= 40);
  const positions = new Set();
  for (let r = 0; r < 25; r++) {
    const rng = rngFrom(`numbers-${r}`);
    for (const it of items) {
      const { opts, ans } = figureChoices(it.n, it.fmt, rng, it.max || 0);
      assert.equal(opts.length, 4, `${it.label}: four options`);
      assert.equal(new Set(opts).size, 4, `${it.label}: distinct options ${opts}`);
      assert.equal(opts[ans], fmtFigure(it.n, it.fmt, sigOf(it.n)), `${it.label}: the answer is the true figure`);
      positions.add(ans);
      if (it.fmt === "pct") assert.ok(opts.every((o) => parseFloat(o) > 0 && parseFloat(o) < 100), `${it.label}: shares stay under 100%: ${opts}`);
      if (it.max) assert.ok(opts.every((o) => parseFloat(o.replace(/,/g, "")) < it.max), `${it.label}: under its cap: ${opts}`);
    }
  }
  assert.deepEqual([...positions].sort(), [0, 1, 2, 3], "the answer isn't always in the same place");
  const q = numberQuestion({ ...LIB.numbers[0].items[0], field: LIB.numbers[0].field }, rngFrom("q"));
  assert.match(q.q, /^\*\*Population\*\* \(India\)/);
  assert.ok(q.opts[q.ans].startsWith("148 crore"));
  assert.match(q.exp, /UN World Population Prospects/);
});

test("thoughts sealed here open in the refresh, and the refresh's open here", async () => {
  assert.ok(Vault.supported());
  assert.equal(await Vault.kcv(FX.key), FX.kcv);
  assert.deepEqual(await Vault.open(FX.key, FX.py_token), FX.plain, "opens what scripts/thoughts.py sealed");
  const token = await Vault.seal(FX.key, { text: "Plan ✓", mode: "plan" });
  assert.match(token, /^psai1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(await Vault.open(FX.key, token), { text: "Plan ✓", mode: "plan" });
  assert.notEqual(await Vault.seal(FX.key, { a: 1 }), await Vault.seal(FX.key, { a: 1 }), "a fresh nonce every time");
  const other = Vault.newKey();
  assert.equal(other.length, 43);
  await assert.rejects(Vault.open(other, token), "a different key can't open it");
  await assert.rejects(Vault.open(FX.key, token.slice(0, -2) + (token.endsWith("AA") ? "BB" : "AA")), "tampering is caught");
  for (const bad of ["", "short", FX.key.slice(1), `${FX.key}AA`, "has spaces in it, so no"]) assert.throws(() => Vault.parseKey(bad));
  assert.match(Vault.newId(), /^[A-Za-z0-9_-]{12}$/);
});
