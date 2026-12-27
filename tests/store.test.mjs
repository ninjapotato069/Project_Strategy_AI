// Progress must survive updates, corrupt saves and resets. Run: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { dayKey } from "../js/core.js";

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

test("a 1.3 save gains mental-strength and thoughts defaults, and their rules hold", async () => {
  shim({ [KEY]: saved({ xp: 500, practice: { level: 3, reps: { 1: 5 }, log: {}, picks: {}, notes: {}, nx: {} }, guides: { talk: 1 } }) });
  const St = await loadStore();
  const s = St.state();
  assert.equal(s.xp, 500);
  assert.equal(s.practice.level, 3);
  assert.deepEqual(s.mind, { done: {}, notes: {}, breaths: 0, bx: {}, kims: { best: {}, n: 0, x: {} }, recs: [], rx: {}, days: {} });
  assert.deepEqual(s.thoughts, { list: [], x: {}, gone: [] });
  St.checkBadges(); // settle badges this save already qualifies for, so XP below is exact

  // the programme: one day at a time, at most one new day per calendar day
  assert.deepEqual(St.planState(30), { next: 1, doneToday: false, count: 0, finished: false });
  assert.equal(St.planDone(2, 30), false, "can't skip ahead");
  let xp = s.xp;
  assert.equal(St.planDone(1, 30), true);
  assert.equal(s.xp, xp + 20);
  assert.equal(St.planDone(2, 30), false, "day 2 unlocks tomorrow");
  assert.deepEqual(St.planState(30), { next: 2, doneToday: true, count: 1, finished: false });
  s.mind.done = Object.fromEntries(Array.from({ length: 29 }, (_, i) => [i + 1, "2026-01-01"]));
  assert.equal(St.planDone(30, 30), true);
  assert.ok(s.badges.mind7 && s.badges.mind30);
  assert.equal(St.planState(30).finished, true);
  St.planRestart();
  assert.equal(St.planState(30).next, 1);

  // breathing and Kim's game: XP capped at three a day, best scores kept
  xp = s.xp;
  for (let i = 0; i < 10; i++) St.breathDone();
  assert.equal(s.mind.breaths, 10);
  assert.equal(s.xp - xp, 15 + 25, "three sessions earn XP, plus the Cool head badge");
  assert.ok(s.badges.breathe10);
  assert.equal(St.kimsDone(3, 12), true);
  assert.equal(St.kimsDone(3, 9), false);
  assert.equal(s.mind.kims.best[3], 12);
  assert.ok(!s.badges.kims3);
  St.kimsDone(3, 16);
  assert.ok(s.badges.kims3, "full marks at level 3");

  // records: XP once a day
  xp = s.xp;
  const r = St.addRecord("abc", { a: "Missed the train", b: "I always mess up" });
  St.addRecord("aar", { plan: "Pitch", real: "Ran long" });
  assert.equal(s.xp, xp + 10);
  assert.equal(s.mind.recs.length, 2);
  St.removeRecord(r.id);
  assert.deepEqual(s.mind.recs.map((x) => x.kind), ["aar"]);

  // thoughts: sending earns XP, insights and steps too; deleted ones don't come back
  xp = s.xp;
  assert.equal(St.addThought({ id: "t1", text: "Offer or wait?", mode: "decide", at: 1 }), true);
  assert.equal(St.addThought({ id: "t1", text: "dupe" }), false);
  assert.equal(s.xp, xp + 10);
  St.updateThought("t1", { ins: { title: "Offer or wait", summary: "…", next: ["Write criteria", "Ask a mentor"] }, engine: "basic" });
  assert.ok(s.badges.insight1);
  xp = s.xp;
  assert.equal(St.readThought("t1"), true);
  assert.equal(St.readThought("t1"), false);
  assert.equal(St.thoughtStep("t1", 1, true), true);
  assert.equal(St.thoughtStep("t1", 1, false), false);
  assert.equal(St.thoughtStep("t1", 1, true), false, "step XP only once");
  assert.equal(s.xp, xp + 5 + 3);
  assert.deepEqual(s.thoughts.list[0].done, [1]);
  St.removeThought("t1");
  assert.equal(St.addThought({ id: "t1", text: "from another device" }, false), false, "a deleted thought stays deleted");
  St.flush();
  const back = JSON.parse(globalThis.localStorage.getItem(KEY));
  assert.equal(back.mind.breaths, 10);
  assert.deepEqual(back.thoughts.gone, ["t1"]);
});

test("daily sets: a new set each day, but only once the previous set is finished", async () => {
  shim({ [KEY]: saved({ xp: 100 }) });
  const St = await loadStore();
  const s = St.state();
  St.checkBadges();
  assert.deepEqual(s.sets.hist, {});
  let built = 0;
  const build = (n) => {
    built++;
    return { items: Array.from({ length: 3 }, (_, i) => ({ q: `set ${n} q${i}`, opts: ["a", "b"], ans: 0 })), puzzle: { id: `g${n}` },
      seen: { q: [`q${n}a`, `q${n}b`], n: [`n${n}`], g: [`g${n}`] } };
  };
  // day 1: the first set is issued and stays until it's finished
  let st = St.ensureSet(build, "2026-12-01");
  assert.equal(st.n, 1);
  assert.equal(St.ensureSet(build, "2026-12-01").n, 1);
  assert.equal(built, 1, "not rebuilt on every visit");
  assert.equal(St.answerSet(0, 0, true, "2026-12-01"), true);
  assert.equal(St.answerSet(0, 1, false, "2026-12-01"), false, "first answer only");
  // day 2: unfinished, so it carries over instead of a new set
  st = St.ensureSet(build, "2026-12-02");
  assert.equal(st.n, 1);
  assert.equal(st.carried, true);
  assert.equal(st.answered, 1);
  St.answerSet(1, 0, true, "2026-12-02");
  St.answerSet(2, 1, false, "2026-12-02");
  assert.equal(St.setState("2026-12-02").done, null, "the puzzle is still to do");
  const xp = s.xp;
  assert.equal(St.puzzleSet({ ratio: 1.5, you: 10 }, "2026-12-02"), true);
  assert.equal(s.sets.done, "2026-12-02");
  assert.equal(s.xp, xp + 50, "set bonus");
  assert.deepEqual(s.sets.hist[1], { day: "2026-12-02", score: 2, of: 3, ratio: 1.5 });
  // finishing a carried-over set unlocks the next one straight away (it's a new day's set)
  st = St.ensureSet(build, "2026-12-02");
  assert.equal(st.n, 2);
  assert.equal(st.at, "2026-12-02");
  // finished on the day it was issued: the next one waits for tomorrow
  for (let i = 0; i < 3; i++) St.answerSet(i, 0, true, "2026-12-02");
  St.puzzleSet({ skip: true }, "2026-12-02");
  st = St.ensureSet(build, "2026-12-02");
  assert.equal(st.n, 2);
  assert.equal(st.waiting, true);
  assert.equal(St.ensureSet(build, "2026-12-03").n, 3, "tomorrow brings set 3");
  // skipped days don't pile up: a week away still means one set waiting
  assert.equal(St.ensureSet(build, "2026-12-10").n, 3);
  assert.equal(St.ensureSet(build, "2026-12-10").carried, true);
  assert.deepEqual(s.sets.seenQ, ["q1a", "q1b", "q2a", "q2b", "q3a", "q3b"]);
  assert.deepEqual(s.sets.seenG, ["g1", "g2", "g3"]);
  assert.equal(s.daily["2026-12-02"].set, 1, "the day's first finished set counts toward the streak badges");
  St.flush();
  const back = JSON.parse(globalThis.localStorage.getItem(KEY));
  assert.equal(back.sets.n, 3);
  assert.equal(back.sets.items[0].q, "set 3 q0");
});

test("B2B SaaS badges: half the track mastered, and a 9 in the SaaS metrics sprint", async () => {
  shim({ [KEY]: saved({ xp: 100 }) });
  const St = await loadStore();
  const s = St.state();
  const cards = Array.from({ length: 10 }, (_, i) => ({ id: `saas:c${i}`, track: "saas" }));
  St.setLibrary({ cards, guides: 0, plan: 30, speakStory: [] });
  const ids = St.BADGES.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, "badge ids are unique");
  assert.ok(ids.includes("saas50") && ids.includes("saas9"));
  for (let i = 0; i < 4; i++) s.cards[`saas:c${i}`] = { b: 4, d: Date.now() + 1e9 };
  St.checkBadges();
  assert.ok(!s.badges.saas50, "four of ten isn't half");
  s.cards["saas:c4"] = { b: 5, d: Date.now() + 1e9 };
  St.checkBadges();
  assert.ok(s.badges.saas50, "five of ten mastered is half");
  St.recordDrillSprint("saas", 8, 90);
  assert.ok(!s.badges.saas9);
  St.recordDrillSprint("saas", 9, 120);
  assert.ok(s.badges.saas9, "Board-ready");
  assert.equal(s.drills.best.saas.score, 9);
});

test("a 1.8 save gains the mentalist programme and gym, and their rules hold", async () => {
  const old = JSON.parse(saved({ xp: 900, mind: { done: { 1: "2026-12-01", 2: "2026-12-02" }, notes: { 1: "calmer" }, breaths: 4, bx: {}, kims: { best: { 1: 7 }, n: 3, x: {} }, recs: [], rx: {}, days: {} } }));
  shim({ [KEY]: JSON.stringify(old) });
  const St = await loadStore();
  St.setLibrary({ cards: [], guides: 7, plan: 30, mentalist: 42 });
  const s = St.state();
  assert.equal(s.xp, 900);
  assert.equal(St.planState(30).count, 2, "the mental strength programme keeps its place");
  assert.deepEqual(St.planState(42, "mentalist"), { next: 1, doneToday: false, count: 0, finished: false });

  // one day at a time, and the two programmes don't share a day
  assert.equal(St.planDone(2, 42, "mentalist"), false, "days go in order");
  assert.equal(St.planDone(1, 42, "mentalist"), true);
  assert.equal(St.planDone(2, 42, "mentalist"), false, "one a day");
  assert.equal(St.planDone(3, 30), true, "today's mental strength day is separate");
  St.setPlanNote(1, "witness 3/5", "mentalist");
  assert.equal(s.mentalist.notes[1], "witness 3/5");
  assert.equal(s.mind.notes[1], "calmer", "notes stay apart");
  St.planRestart("mentalist");
  assert.equal(St.planState(42, "mentalist").count, 0);
  assert.equal(St.planState(30).count, 3);
  assert.equal(s.mentalist.notes[1], "witness 3/5", "notes survive a restart");

  // gym: first and best scores, ticks for today, XP for the first six rounds
  const xp0 = s.xp;
  assert.deepEqual(St.gymDone("list", 1, 4, 10), { best: true, xp: 4 });
  assert.deepEqual(St.gymDone("list", 1, 9, 10), { best: true, xp: 9 });
  assert.deepEqual(St.gymDone("list", 1, 6, 10), { best: false, xp: 6 });
  assert.equal(s.gym.first["list:1"].s, 4);
  assert.equal(s.gym.best["list:1"].s, 9);
  assert.ok(St.drilledToday("list:1") && !St.drilledToday("list:2"));
  for (let i = 0; i < 5; i++) St.gymDone("digits", 1, 8, 8);
  assert.equal(s.xp - xp0, 4 + 9 + 6 + 30, "six rounds a day earn XP");

  // performances: 25 XP for a new piece, 5 for repeats, and the badge for three different ones
  assert.equal(St.performed("show:a", "for Asha"), 25);
  assert.equal(St.performed("show:a"), 5);
  assert.equal(s.mentalist.shows["show:a"].n, 2);
  St.performed("show:b"); St.performed("show:c");
  assert.ok(s.badges.show3);
  St.calAdd(37, 40); St.gymDone("calibrate", 1, 5, 5);
  assert.ok(s.badges.calibrated);
  St.gymDone("witness", 3, 8, 8);
  assert.ok(s.badges.eyes);
});

test("a 1.9 save gains today's page, subject scores and mock interviews, and their rules hold", async () => {
  const old = JSON.parse(saved({ xp: 1500, cards: { "ai:mcp": { b: 2, d: 1, s: 2, ok: 2, ko: 0 } }, settings: { goal: 90, theme: "dark", newPerDay: 10 } }));
  shim({ [KEY]: JSON.stringify(old) });
  const St = await loadStore();
  St.setLibrary({ cards: [], guides: 7, plan: 30, mentalist: 42 });
  const s = St.state();
  assert.equal(s.xp, 1500);
  assert.deepEqual([s.settings.goal, s.settings.theme, s.settings.newPerDay], [90, "dark", 10], "settings carry over");
  assert.equal(s.settings.minutes, 30);
  assert.deepEqual([s.skill, s.mocks], [{}, []]);

  // the last 30 results per subject, wherever the question came from
  for (let i = 0; i < 40; i++) St.recordAnswer(i >= 20, { track: "consult" });
  assert.equal(s.skill.consult, "0".repeat(10) + "1".repeat(20));
  St.recordAnswer(false, { cardId: "ai:mcp" });
  St.recordAnswer(true, { cardId: "custom:my-word" });
  assert.equal(s.skill.ai, "01", "a card's own subject, and your own words count as AI");
  St.recordDrill(true, "pm");
  St.recordDrill(true);
  assert.equal(s.skill.pm, "1");
  assert.deepEqual(Object.keys(s.skill).sort(), ["ai", "consult", "pm"], "a drill with no subject isn't logged");

  // reviews and new cards are counted apart, so today's page knows how many reviews are done
  const day = dayKey();
  const before = { rv: s.days[day].rv || 0, nw: s.days[day].nw || 0 };
  St.rate("ai:mcp", 2);
  St.rate("ai:never-seen", 2);
  assert.equal((s.days[day].rv || 0) - before.rv, 1);
  assert.equal(s.days[day].nw - before.nw, 1);

  St.setPage({ day, mins: 45, ids: ["review"] });
  St.flush();
  assert.equal(JSON.parse(localStorage.getItem(KEY)).page.mins, 45, "the page is saved with everything else");

  // mock interviews: XP twice a day, no double saving, newest first, thirty kept
  const mock = (id, over = {}) => ({ id, t: Date.now(), kind: "quick", role: "consult", total: 55, open: 0, parts: [], ...over });
  assert.equal(St.mockSave(mock("m1")), 30);
  assert.ok(s.badges.mock1);
  assert.equal(St.mockSave(mock("m1")), 0, "the same interview isn't saved twice");
  assert.equal(s.mocks.length, 1);
  assert.equal(St.mockSave(mock("m2", { kind: "full", total: 85, open: 2 })), 60);
  assert.ok(!s.badges.mock80, "a score with parts still to rate doesn't count");
  assert.equal(St.mockUpdate("m2", { open: 0, total: 82 }), true);
  assert.ok(s.badges.mock80);
  assert.equal(St.mockUpdate("nope", { total: 100 }), false);
  assert.equal(St.mockSave(mock("m3")), 0, "the third one today is practice only");
  St.mockSave(mock("m4"));
  assert.ok(!s.badges.mock5);
  St.mockSave(mock("m5"));
  assert.ok(s.badges.mock5);
  for (let i = 6; i < 40; i++) St.mockSave(mock(`m${i}`));
  assert.equal(s.mocks.length, 30);
  assert.equal(s.mocks[0].id, "m39");
});
