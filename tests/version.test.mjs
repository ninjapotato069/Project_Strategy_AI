// Version comparison and service-worker precache coverage. Run: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cmpVer } from "../js/core.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("cmpVer orders dotted versions numerically", () => {
  assert.equal(cmpVer("1.10.0", "1.9.2"), 1);
  assert.equal(cmpVer("1.1.0", "1.1"), 0);
  assert.equal(cmpVer("1.1.0", "1.1.1"), -1);
  assert.equal(cmpVer("2.0.0", "10.0.0"), -1);
  assert.equal(cmpVer("dev", "0.0.0"), 0);
  assert.equal(cmpVer(undefined, "1.0.0"), -1);
});

test("every script the app loads is precached for offline use", () => {
  const shell = [...read("sw.js").match(/const SHELL = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const seen = new Set();
  const walk = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const m of read(file).matchAll(/from "\.\/([\w-]+\.js)"/g)) walk(`js/${m[1]}`);
  };
  walk("js/app.js");
  for (const f of seen) assert.ok(shell.includes(f), `${f} is missing from SHELL in sw.js`);
  for (const f of ["./", "index.html", "css/app.css", "manifest.webmanifest"]) assert.ok(shell.includes(f), `${f} missing from SHELL`);
});

test("version.json is well formed", () => {
  const v = JSON.parse(read("version.json"));
  assert.match(v.version, /^\d+\.\d+\.\d+$/);
  assert.ok(Array.isArray(v.notes) && v.notes.every((n) => typeof n === "string" && n.length < 140));
  if (v.android) {
    assert.ok(Number.isInteger(v.android.versionCode) && v.android.versionCode > 0);
    assert.match(v.android.apk, /^apk\/.+\.apk$/);
  }
});
