// Progress must survive updates, corrupt saves and resets. Run: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const KEY = "psai.v1";
const BKEY = "psai.backups";

/** In-memory localStorage; `limit` (characters) simulates a full origin. */
function shim(initial = {}, limit = Infinity) {
  const m = new Map(Object.entries(initial));
  const size = () => [...m.values()].reduce((a, v) => a + v.length, 0);
  globalThis.localStorage = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      const prev = m.get(k);
      m.set(k, String(v));
      if (size() > limit) { if (prev === undefined) m.delete(k); else m.set(k, prev); throw new Error("QuotaExceededError"); }
    },
    removeItem: (k) => { m.delete(k); },
  };
  return m;
}
let n = 0;
const loadStore = () => import(`../js/store.js?instance=${++n}`); // a fresh module = a fresh app launch

const saved = (over = {}) => JSON.stringify({
  v: 1, created: 1, xp: 0, days: {}, streak: { cur: 0, best: 0, last: null, freezes: 0 },
  cards: {}, cases: {}, guesses: {}, guessHits: 0, drills: { n: 0, ok: 0, best: {}, sprints: 0 }, quiz: { n: 0, ok: 0 },
  daily: {}, drops: {}, news: {}, badges: {}, custom: [], settings: { goal: 60, theme: "auto", newPerDay: 15 }, ...over,
});

test("an older save loads with its progress, new defaults filled in and unknown fields kept", async () => {
  const old = JSON.parse(saved({ xp: 640, cards: { "ai:mcp": { b: 3, d: 1, s: 4, ok: 3, ko: 1 } }, futureField: { keep: true } }));
  delete old.settings.newPerDay; // a setting this save predates
  delete old.drills.sprints;
  shim({ [KEY]: JSON.stringify(old) });
  const St = await loadStore();
  const s = St.state();
  assert.equal(s.xp, 640);
  assert.equal(s.cards["ai:mcp"].b, 3);
  assert.equal(s.settings.newPerDay, 15);
  assert.equal(s.settings.goal, 60);
  assert.equal(s.drills.sprints, 0);
  assert.deepEqual(s.futureField, { keep: true });
});

test("a corrupt save falls back to the newest backup and keeps the bad copy", async () => {
  const m = shim({ [KEY]: "{not json", [BKEY]: JSON.stringify([{ at: 2, reason: "Daily", xp: 120, data: saved({ xp: 120 }) }]) });
  const St = await loadStore();
  assert.equal(St.state().xp, 120);
  assert.equal(m.get(KEY + ".corrupt"), "{not json");
});

test("daily backup keeps the progress from before today's first change", async () => {
  shim({ [KEY]: saved({ xp: 50, cards: { x: { b: 1, d: 0, s: 1, ok: 1, ko: 0 } } }) });
  const St = await loadStore();
  St.award(10);
  St.saveNow();
  const b = St.backups();
  assert.equal(b.length, 1);
  assert.equal(b[0].reason, "Daily");
  assert.equal(b[0].xp, 50);
  St.award(5);
  St.saveNow();
  assert.equal(St.backups().length, 1, "only one daily backup per day");
});

test("reset keeps a backup and restore brings the progress back", async () => {
  shim();
  const St = await loadStore();
  St.award(300); // plus the "First steps" badge
  St.saveNow();
  const had = St.state().xp;
  St.resetAll();
  assert.equal(St.state().xp, 0);
  const before = St.backups().find((b) => b.reason === "Before reset");
  assert.ok(before, "a backup is taken before reset");
  St.award(5); // some new progress after the reset, which the restore must back up too
  St.restoreBackup(before.at);
  assert.equal(St.state().xp, had);
  assert.ok(St.backups().some((b) => b.reason === "Before restoring a backup"));
  const again = await loadStore(); // relaunch: the restored progress was saved
  assert.equal(again.state().xp, had);
});

test("import checks the file before replacing anything", async () => {
  shim();
  const St = await loadStore();
  St.award(90);
  St.saveNow();
  const had = St.state().xp;
  assert.throws(() => St.importData("{}"), /isn't a Project Strategy AI progress export/);
  assert.throws(() => St.importData("not json"));
  assert.equal(St.state().xp, had);
  St.importData(saved({ xp: 777 }));
  assert.equal(St.state().xp, 777);
  assert.equal(St.backups()[0].reason, "Before import");
  assert.equal(St.backups()[0].xp, had);
});

test("when storage is full, old backups make room for the progress itself", async () => {
  const big = saved({ xp: 10, news: Object.fromEntries(Array.from({ length: 400 }, (_, i) => [`h${i}`, i])) });
  const list = Array.from({ length: 6 }, (_, i) => ({ at: 10 - i, reason: "Daily", xp: 10, data: big }));
  const m = shim({ [BKEY]: JSON.stringify(list) }, JSON.stringify(list).length + 100);
  const St = await loadStore();
  St.award(40);
  assert.equal(St.saveNow(), true);
  assert.equal(JSON.parse(m.get(KEY)).xp, St.state().xp);
  assert.ok(St.backups().length < 6, "oldest backups were dropped");
});

test("backups are capped at eight", async () => {
  shim();
  const St = await loadStore();
  for (let i = 0; i < 12; i++) { St.award(1); St.backup(`step ${i}`); }
  assert.equal(St.backups().length, 8);
  assert.equal(St.backups()[0].reason, "step 11");
});

test("a 1.2 save gains soft-skills practice defaults, and practice rules hold", async () => {
  shim({ [KEY]: saved({ xp: 300, notes: { "data:q1": "my answer" }, inbox: [] }) });
  const St = await loadStore();
  const s = St.state();
  assert.equal(s.xp, 300);
  assert.equal(s.notes["data:q1"], "my answer");
  assert.deepEqual(s.practice, { level: 1, reps: {}, log: {}, picks: {}, notes: {}, nx: {} });
  assert.deepEqual(s.guides, {});

  const rep = { area: "conversation", lvl: 1 };
  assert.equal(St.practiceDone("p:greet", rep), true);
  assert.equal(St.practiceDone("p:greet", rep), false, "once per practice per day");
  assert.equal(s.practice.reps[1], 1, "conversation reps count towards the rung");
  St.practiceDone("p:read-aloud", { area: "speaking", lvl: 1 });
  assert.equal(s.practice.reps[1], 1, "other areas don't");
  assert.ok(s.badges.rep1, "First rep badge");

  St.setLadder(9);
  assert.equal(s.practice.level, 6, "ladder is capped at six rungs");
  assert.ok(s.badges.rung3 && s.badges.rung6);
  St.setLadder(0);
  assert.equal(s.practice.level, 1);

  const day = Object.keys(s.practice.log)[0];
  assert.equal(St.setReflection(day, "short"), false);
  const xp = s.xp;
  assert.equal(St.setReflection(day, "Asked the guard about his village and he lit up."), true);
  assert.equal(s.xp, xp + 5);
  assert.equal(St.setReflection(day, "Asked the guard about his village and he lit up. Again."), false, "reflection XP once a day");
  assert.equal(St.markGuide("talk"), true);
  assert.equal(St.markGuide("talk"), false);
  St.flush();
  const back = JSON.parse(globalThis.localStorage.getItem(KEY));
  assert.ok(back.practice.log[day].includes("p:greet"));
  assert.ok(back.guides.talk);
});
