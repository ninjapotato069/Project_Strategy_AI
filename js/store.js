// Progress, XP, levels, streaks, spaced repetition and badges.
// Progress lives in this device's localStorage, with a mirror in IndexedDB and rolling backups,
// so it survives app updates: new versions only ever add fields (see migrate()).
import { dayKey, daysBetween, addDays } from "./core.js";

const KEY = "psai.v1";
const BKEY = "psai.backups";
const SCHEMA = 1; // bump with a step in MIGRATIONS when the saved shape changes
const MAX_BACKUPS = 8;
const DAY = 86400000;
export const INTERVALS = [0, 1, 3, 7, 16, 35]; // days per Leitner box (box 0 = 10 minutes)
export const LEVELS = [0, 100, 250, 500, 900, 1500, 2300, 3400, 4800, 6500, 8500, 11000, 14000, 17500, 21500, 26000];
export const TITLES = ["Intern", "Business Analyst", "Senior Analyst", "Associate", "Consultant", "Senior Consultant",
  "Engagement Manager", "Associate Partner", "Partner", "Senior Partner", "Managing Partner"];
const STREAK_XP = 20; // XP needed in a day for it to count toward the streak

function fresh() {
  return {
    v: SCHEMA, created: Date.now(), xp: 0, days: {},
    streak: { cur: 0, best: 0, last: null, freezes: 0 },
    cards: {}, cases: {}, guesses: {}, guessHits: 0,
    drills: { n: 0, ok: 0, best: {}, sprints: 0 }, quiz: { n: 0, ok: 0 },
    daily: {}, drops: {}, news: {}, badges: {}, custom: [], notes: {}, inbox: [],
    // soft-skills daily practice: ladder rung, reps per rung, ids done per day, today's picks, reflections
    practice: { level: 1, reps: {}, log: {}, picks: {}, notes: {}, nx: {} },
    guides: {},
    // mental strength: programme days done (day number -> date), reflections, breathing, Kim's game, records, active days
    mind: { done: {}, notes: {}, breaths: 0, bx: {}, kims: { best: {}, n: 0, x: {} }, recs: [], rx: {}, days: {} },
    // mentalist: programme days done, notes, pieces performed, active days; gym: first and best scores per drill and level
    mentalist: { done: {}, notes: {}, shows: {}, sx: {}, days: {} },
    gym: { first: {}, best: {}, n: {}, x: {}, today: { day: "", ids: [] }, cal: { hits: 0, n: 0 } },
    // thoughts sent for insights: kept on this device; the repository only ever sees them sealed
    thoughts: { list: [], x: {}, gone: [] },
    // daily sets: a new set each day, but only once the one before is finished
    sets: { n: 0, at: null, items: [], puzzle: null, ans: [], score: 0, guess: null, done: null, seenQ: [], seenN: [], seenG: [], hist: {} },
    // the last 30 answers per subject, newest last ("1101…"), to show where you stand
    skill: {},
    // today's page: the steps chosen for the day, so the list doesn't reshuffle while you work
    page: null,
    // mock interviews, newest first
    mocks: [], mx: {},
    // Speak mode: interview answers spoken out loud (newest first), per-question review boxes, the firm being practised for
    speak: { att: [], q: {}, firm: "" },
    settings: { goal: 60, theme: "auto", newPerDay: 15, minutes: 30 },
  };
}

const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

/** Overlay saved data on today's defaults: saved values win, new defaults fill the gaps, unknown keys are kept. */
function deepMerge(base, obj) {
  for (const k of Object.keys(obj || {})) {
    const a = base[k], b = obj[k];
    if (b === undefined || (b === null && isObj(a))) continue;
    base[k] = isObj(a) && isObj(b) ? deepMerge({ ...a }, b) : b;
  }
  return base;
}

// MIGRATIONS[n] turns schema n into n + 1. A migration may reshape data but must never drop progress.
const MIGRATIONS = {};
function migrate(obj) {
  let v = Number(obj.v) || 1;
  while (v < SCHEMA && MIGRATIONS[v]) { obj = MIGRATIONS[v](obj); v += 1; obj.v = v; }
  return obj;
}

const hasProgress = (s) => isObj(s) && (s.xp > 0 || Object.keys(s.cards || {}).length > 0);

/** Parse saved or exported progress; throws if it isn't ours. */
function revive(text) {
  const obj = JSON.parse(text);
  if (!isObj(obj) || typeof obj.xp !== "number" || !isObj(obj.cards)) throw new Error("This file isn't a Project Strategy AI progress export.");
  return deepMerge(fresh(), migrate(obj));
}

function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return fresh(); } // storage blocked
  if (raw) {
    try { return revive(raw); } catch {
      // corrupt: keep the bad copy for recovery and fall back to the newest backup
      try { localStorage.setItem(KEY + ".corrupt", raw); } catch { /* ignore */ }
      for (const b of backups()) { try { return revive(b.data); } catch { /* try the next one */ } }
    }
  }
  return fresh();
}

let S = load();
let LIB = null;
const listeners = new Set();
let timer = null;
let failed = false;

export const state = () => S;
export const setLibrary = (lib) => { LIB = lib; };
export const onChange = (fn) => listeners.add(fn);
const emit = (e) => listeners.forEach((fn) => fn(e));

export function save() {
  clearTimeout(timer);
  timer = setTimeout(saveNow, 120);
}
export function saveNow(mirrorNow = false) {
  clearTimeout(timer);
  const text = JSON.stringify(S);
  dailyBackup();
  if (!writeMain(text)) {
    if (!failed) { failed = true; emit({ type: "save-failed" }); }
    return false;
  }
  failed = false;
  mirror(text, mirrorNow);
  return true;
}
/** Save immediately, mirror included: call when the app is hidden or about to reload. */
export const flush = () => saveNow(true);

function writeMain(text) {
  for (let i = 0; i <= MAX_BACKUPS; i++) {
    try { localStorage.setItem(KEY, text); return true; } catch {
      // storage full (the github.io origin is shared with other apps): drop our oldest backup and retry
      const list = backups();
      if (!list.length) return false;
      list.pop();
      try { if (list.length) localStorage.setItem(BKEY, JSON.stringify(list)); else localStorage.removeItem(BKEY); } catch { return false; }
    }
  }
  return false;
}

// ---------- backups ----------
export function backups() {
  try {
    const list = JSON.parse(localStorage.getItem(BKEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}
function addBackup(reason, data, xp) {
  const list = backups();
  if (list[0]?.data === data) return false;
  list.unshift({ at: Date.now(), reason, xp, data });
  list.length = Math.min(list.length, MAX_BACKUPS);
  while (list.length) {
    try { localStorage.setItem(BKEY, JSON.stringify(list)); return true; } catch { list.pop(); }
  }
  return false;
}
/** Snapshot the current progress (no-op when there is none or nothing changed). */
export function backup(reason) {
  if (!hasProgress(S)) return false;
  return addBackup(reason, JSON.stringify(S), S.xp);
}
/** Once a day, keep the progress as it stood before today's first change. */
function dailyBackup() {
  const list = backups();
  if (list[0] && dayKey(new Date(list[0].at)) === dayKey()) return;
  try {
    const prev = localStorage.getItem(KEY);
    const obj = prev && JSON.parse(prev);
    if (hasProgress(obj)) addBackup("Daily", prev, obj.xp);
  } catch { /* nothing to keep */ }
}
export function restoreBackup(at) {
  const b = backups().find((x) => x.at === at);
  if (!b) throw new Error("That backup is no longer on this device.");
  const next = revive(b.data);
  backup("Before restoring a backup");
  S = next;
  saveNow(true);
  emit({ type: "reset" });
}

// ---------- IndexedDB mirror ----------
// Other apps on the same github.io origin share localStorage and could clear it; IndexedDB keeps a second copy.
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("IndexedDB unavailable")); return; }
    const open = indexedDB.open("psai", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("kv");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("kv", mode);
      const req = fn(tx.objectStore("kv"));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
let mirrorTimer = null;
function mirror(text, now) {
  clearTimeout(mirrorTimer);
  const write = () => idb("readwrite", (st) => st.put({ text, at: Date.now() }, "state")).catch(() => {});
  if (now) write(); else mirrorTimer = setTimeout(write, 1500);
}
/** If localStorage lost our progress but IndexedDB still has it, bring it back. */
export async function recover() {
  if (hasProgress(S)) return false;
  try {
    const rec = await idb("readonly", (st) => st.get("state"));
    const next = rec?.text ? revive(rec.text) : null;
    if (!hasProgress(next) || hasProgress(S)) return false;
    S = next;
    saveNow(true);
    emit({ type: "reset" });
    return true;
  } catch { return false; }
}
/** Ask the browser not to evict our storage under pressure (granted silently or not at all in Chrome). */
export function persist() {
  try { navigator.storage?.persisted?.().then((p) => p || navigator.storage.persist()).catch(() => {}); } catch { /* unsupported */ }
}

// keep tabs in step: another tab saved newer progress
if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try { S = revive(e.newValue); emit({ type: "reset" }); } catch { /* ignore */ }
  });
}

export function today() {
  const k = dayKey();
  if (!S.days[k]) S.days[k] = { xp: 0, n: 0, ok: 0, nw: 0, news: 0 };
  return S.days[k];
}

// ---------- levels & XP ----------
export function levelInfo(xp = S.xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1]) i++;
  let level = i + 1, floor = LEVELS[i], next = LEVELS[i + 1];
  if (i === LEVELS.length - 1) {
    const extra = Math.floor((xp - LEVELS[i]) / 6000);
    level += extra; floor = LEVELS[i] + extra * 6000; next = floor + 6000;
  }
  const base = TITLES[Math.min(level - 1, TITLES.length - 1)];
  const title = level > TITLES.length ? `${base} ${level - TITLES.length + 1}` : base;
  return { level, title, floor, next, into: xp - floor, span: next - floor };
}

export function award(amount, why = "") {
  if (!amount) return;
  const before = levelInfo().level;
  S.xp += amount;
  today().xp += amount;
  touchStreak();
  const li = levelInfo();
  save();
  emit({ type: "xp", amount, why, levelUp: li.level > before ? li : null });
  checkBadges();
}

// ---------- streaks ----------
function touchStreak() {
  const k = dayKey();
  const t = S.days[k];
  const st = S.streak;
  if (!t || t.xp < STREAK_XP || st.last === k) return;
  const gap = st.last ? daysBetween(st.last, k) : null;
  if (gap === 1) st.cur += 1;
  else if (gap === 2 && st.freezes > 0) { st.freezes -= 1; st.cur += 1; }
  else st.cur = 1;
  st.last = k;
  st.best = Math.max(st.best, st.cur);
  if (st.cur % 7 === 0) st.freezes = Math.min(2, st.freezes + 1);
  emit({ type: "streak", cur: st.cur });
}

/** Streak to display right now (0 if it has lapsed beyond repair). */
export function streakNow() {
  const st = S.streak;
  if (!st.last) return 0;
  const gap = daysBetween(st.last, dayKey());
  if (gap <= 1) return st.cur;
  if (gap === 2 && st.freezes > 0) return st.cur;
  return 0;
}
export const streakSafeToday = () => S.streak.last === dayKey();

// ---------- spaced repetition ----------
export const boxOf = (id) => (S.cards[id] ? S.cards[id].b : -1);

export function nextIntervalLabel(id, grade) {
  const b = boxOf(id);
  if (grade === "again") return "10 min";
  if (grade === "hard") { const d = Math.max(0.5, INTERVALS[Math.max(1, b)] * 0.5); return d < 1 ? "12 h" : `${d} d`; }
  const nb = Math.min(5, Math.max(0, b) + 1);
  return `${INTERVALS[nb]} d`;
}

export function rate(id, grade) {
  const now = Date.now();
  const isNew = !S.cards[id];
  const c = S.cards[id] || { b: 0, d: 0, s: 0, ok: 0, ko: 0 };
  if (grade === "again") { c.b = 0; c.d = now + 10 * 60000; c.ko++; }
  else if (grade === "hard") { c.b = Math.max(1, c.b); c.d = now + Math.max(0.5, INTERVALS[c.b] * 0.5) * DAY; c.ok++; }
  else { c.b = Math.min(5, c.b + 1); c.d = now + INTERVALS[c.b] * DAY; c.ok++; }
  c.s++; c.t = now;
  S.cards[id] = c;
  const t = today();
  t.n++;
  if (grade !== "again") t.ok++;
  if (isNew) t.nw++; else t.rv = (t.rv || 0) + 1;
  logSkill(id.split(":")[0], grade !== "again");
  award(grade === "good" ? 5 : grade === "hard" ? 3 : 1, "card");
  return c;
}

export function dueIds(ids) {
  const now = Date.now();
  return ids.filter((id) => S.cards[id] && S.cards[id].d <= now).sort((a, b) => S.cards[a].d - S.cards[b].d);
}
export const newIds = (ids) => ids.filter((id) => !S.cards[id]);
export const newLeftToday = () => Math.max(0, S.settings.newPerDay - (S.days[dayKey()]?.nw || 0));

export function mastery(ids) {
  let m = 0, l = 0, n = 0;
  for (const id of ids) {
    const c = S.cards[id];
    if (!c) n++;
    else if (c.b >= 4) m++;
    else l++;
  }
  return { m, l, n, total: ids.length };
}

// ---------- answers, cases, guesses, drills ----------
const SKILL_KEEP = 30;
/** Remember the last 30 results per subject ("custom" cards belong to AI). */
function logSkill(track, ok) {
  const t = track === "custom" ? "ai" : track;
  if (!t || !/^[a-z]+$/.test(t)) return;
  S.skill[t] = ((S.skill[t] || "") + (ok ? "1" : "0")).slice(-SKILL_KEEP);
}

export function recordAnswer(correct, { cardId = null, lvl = 1, kind = "quiz", track = "" } = {}) {
  const now = Date.now();
  logSkill(track || String(cardId || "").split(":")[0], correct);
  const t = today();
  t.n++;
  if (correct) t.ok++;
  S.quiz.n++;
  if (correct) S.quiz.ok++;
  if (cardId) {
    const c = S.cards[cardId];
    if (correct) {
      if (!c) { S.cards[cardId] = { b: 1, d: now + DAY, s: 1, ok: 1, ko: 0, t: now }; t.nw++; }
      else if (c.d <= now) { c.b = Math.min(5, c.b + 1); c.d = now + INTERVALS[c.b] * DAY; c.ok++; c.s++; c.t = now; }
    } else {
      const cc = c || { b: 0, s: 0, ok: 0, ko: 0 };
      cc.b = 0; cc.d = now + 10 * 60000; cc.ko++; cc.s++; cc.t = now;
      S.cards[cardId] = cc;
    }
  }
  award(correct ? (lvl >= 3 ? 15 : 10) : 2, kind);
}

export function recordDrill(correct, track = "") {
  S.drills.n++;
  logSkill(track, correct);
  if (correct) S.drills.ok++;
  const t = today();
  t.n++;
  if (correct) t.ok++;
  award(correct ? 6 : 1, "drill");
}

export function recordDrillSprint(set, score, secs) {
  S.drills.sprints = (S.drills.sprints || 0) + 1;
  const b = S.drills.best[set];
  const isBest = !b || score > b.score || (score === b.score && secs < b.secs);
  if (isBest) S.drills.best[set] = { score, secs, t: Date.now() };
  if (score >= 8) award(20, "sprint");
  else save();
  return isBest;
}

export function recordCase(id, rating) {
  const prev = S.cases[id];
  S.cases[id] = { r: rating, t: Date.now(), n: (prev?.n || 0) + 1 };
  award({ 3: 40, 2: 25, 1: 10 }[rating] || 10, "case");
}

export function recordGuess(id, ratio, xp) {
  const g = S.guesses[id] || { n: 0, best: null };
  g.n++;
  g.best = g.best ? Math.min(g.best, ratio) : ratio;
  g.t = Date.now();
  S.guesses[id] = g;
  if (ratio <= 2) S.guessHits = (S.guessHits || 0) + 1;
  award(xp, "guess");
}

export function recordDaily(score) {
  const k = dayKey();
  if (S.daily[k]) return false;
  S.daily[k] = { score, t: Date.now() };
  award(50, "daily");
  return true;
}

// ---------- daily sets ----------
const SET_XP = 50;
const answeredAt = (D, i) => Number.isInteger(D.ans[i]);

/** Where the current set stands. carried: issued on an earlier day and not finished; waiting: finished, next set tomorrow. */
export function setState(day = dayKey()) {
  const D = S.sets;
  const answered = D.items.filter((_, i) => answeredAt(D, i)).length;
  return {
    n: D.n, at: D.at, total: D.items.length, answered, score: D.score, guess: D.guess, done: D.done, puzzle: !!D.puzzle,
    carried: !!D.at && D.at < day && !D.done, waiting: !!D.done && D.at >= day,
  };
}

/**
 * The current set, issuing the next one first when it's due: there's no set yet, or the last one is finished
 * and was issued on an earlier day. So at most one new set a day, and never past an unfinished one.
 * build(n) returns { items, puzzle, seen: { q: [], n: [], g: [] } } for set n.
 */
export function ensureSet(build, day = dayKey()) {
  const D = S.sets;
  if (D.n === 0 || !D.items.length || (D.done && D.at < day)) {
    const made = build(D.n + 1);
    if (made?.items?.length) {
      Object.assign(D, { n: D.n + 1, at: day, items: made.items, puzzle: made.puzzle || null, ans: [], score: 0, guess: null, done: null });
      const seen = (key, ids) => { D[key] = [...D[key].filter((x) => !ids.includes(x)), ...ids].slice(-800); };
      seen("seenQ", made.seen?.q || []);
      seen("seenN", made.seen?.n || []);
      seen("seenG", made.seen?.g || []);
      save();
      emit({ type: "set", issued: D.n });
    }
  }
  return setState(day);
}

/** Record the answer to question i of the current set. Only the first answer counts. */
export function answerSet(i, picked, ok, day = dayKey()) {
  const D = S.sets;
  if (i < 0 || i >= D.items.length || answeredAt(D, i)) return false;
  D.ans[i] = picked;
  if (ok) D.score++;
  if (!finishSet(day)) save();
  return true;
}

/** Record the set's puzzle: { ratio, you } for an estimate, or { skip: true } for revealing the answer. */
export function puzzleSet(result, day = dayKey()) {
  const D = S.sets;
  if (!D.puzzle || D.guess) return false;
  D.guess = result;
  if (!finishSet(day)) save();
  return true;
}

function finishSet(day) {
  const D = S.sets;
  if (D.done || !D.items.length || !D.items.every((_, i) => answeredAt(D, i)) || (D.puzzle && !D.guess)) return false;
  D.done = day;
  D.hist[D.n] = { day, score: D.score, of: D.items.length, ratio: D.guess?.ratio ?? null };
  const keys = Object.keys(D.hist).map(Number).sort((a, b) => a - b);
  for (const k of keys.slice(0, Math.max(0, keys.length - 400))) delete D.hist[k];
  if (!S.daily[day]) S.daily[day] = { score: D.score, t: Date.now(), set: D.n };
  award(SET_XP, "set");
  emit({ type: "set", done: D.n });
  return true;
}
const setsDone = (s) => Object.keys(s.sets?.hist || {}).length;

export function recordDrop(id) {
  if (S.drops[id]) return false;
  S.drops[id] = Date.now();
  award(30, "drop");
  return true;
}

export function markNews(h) {
  if (!h || S.news[h]) return;
  S.news[h] = Date.now();
  const keys = Object.keys(S.news);
  if (keys.length > 600) keys.sort((a, b) => S.news[a] - S.news[b]).slice(0, keys.length - 500).forEach((k) => delete S.news[k]);
  const t = today();
  t.news = (t.news || 0) + 1;
  if (t.news <= 5) award(2, "news");
  else save();
}

/** Your own answer notes on interview questions: kept on this device, in exports and backups. */
export function setNote(id, text) {
  const t = String(text || "").slice(0, 4000);
  if (t.trim()) S.notes[id] = t;
  else delete S.notes[id];
  save();
}

/** Words dropped on the Drop a word screen, waiting for (or turned into cards by) the next refresh. */
export function addInbox(items) {
  const known = new Set(S.inbox.map((x) => x.term.toLowerCase()));
  for (const it of items) {
    if (known.has(it.term.toLowerCase())) S.inbox = S.inbox.filter((x) => x.term.toLowerCase() !== it.term.toLowerCase());
    S.inbox.push(it);
  }
  S.inbox = S.inbox.slice(-200);
  save();
  emit({ type: "inbox" });
}

// ---------- soft-skills practice ----------
const RUNGS = 6;
const keepRecent = (obj, days) => {
  const cut = addDays(dayKey(), -days);
  for (const k of Object.keys(obj)) if (k < cut) delete obj[k];
};

/** Today's three practice picks, fixed for the day once chosen. */
export function setPracticePicks(day, ids) {
  S.practice.picks[day] = ids.slice(0, 3);
  keepRecent(S.practice.picks, 14);
  save();
}

/** Log a practice rep for today: +10 XP once per practice per day. Conversation reps count towards the ladder. */
export function practiceDone(id, item = {}) {
  const day = dayKey();
  const log = (S.practice.log[day] ||= []);
  if (log.includes(id)) return false;
  log.push(id);
  if (item.area === "conversation" && item.lvl) S.practice.reps[item.lvl] = (S.practice.reps[item.lvl] || 0) + 1;
  award(10, "practice");
  emit({ type: "practice" });
  return true;
}

export function setLadder(level) {
  S.practice.level = Math.max(1, Math.min(RUNGS, Math.round(level) || 1));
  save();
  emit({ type: "practice" });
  checkBadges();
}

/** Evening reflection, saved on this device. The first 30+ character note each day earns 5 XP. */
export function setReflection(day, text) {
  const t = String(text || "").slice(0, 2000);
  if (t.trim()) S.practice.notes[day] = t;
  else delete S.practice.notes[day];
  if (t.trim().length >= 30 && !S.practice.nx[day]) {
    S.practice.nx[day] = 1;
    keepRecent(S.practice.nx, 60);
    award(5, "reflection");
    return true;
  }
  save();
  return false;
}

/** Mark a guide as read: +15 XP the first time. */
export function markGuide(id) {
  if (S.guides[id]) return false;
  S.guides[id] = Date.now();
  award(15, "guide");
  return true;
}
const practiceDays = (s) => Object.values(s.practice?.log || {}).filter((l) => l.length).length;

// ---------- mental strength ----------
const PLAN_XP = 20;
const capPerDay = (obj, n) => {
  const d = dayKey();
  if ((obj[d] || 0) >= n) return false;
  obj[d] = (obj[d] || 0) + 1;
  keepRecent(obj, 30);
  return true;
};
function mindDay() {
  const d = dayKey();
  S.mind.days[d] = (S.mind.days[d] || 0) + 1;
  keepRecent(S.mind.days, 400);
}
const planCount = (s, which = "mind") => Object.keys(s[which]?.done || {}).length;

/** Where you are in a programme ("mind" or "mentalist"): next day to do, whether today's day is done, days done.
 *  One new day per calendar day. */
export function planState(total = 30, which = "mind") {
  const done = S[which].done;
  let next = 1;
  while (next <= total && done[next]) next++;
  const doneToday = Object.values(done).includes(dayKey());
  return { next, doneToday, count: planCount(S, which), finished: next > total };
}

/** Tick off programme day n: only the next day, and only if no day was finished today. +20 XP. */
export function planDone(n, total = 30, which = "mind") {
  const st = planState(total, which);
  if (n !== st.next || st.doneToday || st.finished) return false;
  S[which].done[n] = dayKey();
  if (which === "mind") mindDay(); else mentalistDay();
  award(PLAN_XP, "programme");
  emit({ type: which });
  return true;
}

/** Start a programme again from day 1; reflections are kept. */
export function planRestart(which = "mind") {
  S[which].done = {};
  save();
  emit({ type: which });
}

export function setPlanNote(n, text, which = "mind") {
  const t = String(text || "").slice(0, 2000);
  if (t.trim()) S[which].notes[n] = t;
  else delete S[which].notes[n];
  save();
}

// ---------- mentalist: gym, 90% ranges, performances ----------
function mentalistDay() {
  const d = dayKey();
  S.mentalist.days[d] = (S.mentalist.days[d] || 0) + 1;
  keepRecent(S.mentalist.days, 400);
}
/** Remember that a drill was done today ("witness:1", "maths:tricks", "quiz"), so the day's plan can tick it off. */
export function markDrill(key) {
  const T = S.gym.today, d = dayKey();
  if (T.day !== d) { T.day = d; T.ids = []; }
  if (!T.ids.includes(key)) { T.ids.push(key); save(); }
}
export const drilledToday = (key) => S.gym.today.day === dayKey() && S.gym.today.ids.includes(key);

/** A finished gym round. The first and best score per level are kept; up to 10 XP for the first six rounds a day. */
export function gymDone(id, level, score, of) {
  const G = S.gym, k = `${id}:${level}`, now = { s: score, of, day: dayKey() };
  const best = !G.best[k] || score > G.best[k].s;
  G.first[k] ||= now;
  if (best) G.best[k] = now;
  G.n[k] = (G.n[k] || 0) + 1;
  markDrill(k);
  mentalistDay();
  const xp = Math.round((10 * score) / of);
  if (xp > 0 && capPerDay(G.x, 6)) { award(xp, "gym"); return { best, xp }; }
  save();
  checkBadges();
  return { best, xp: 0 };
}
export function calAdd(hits, n) { S.gym.cal.hits += hits; S.gym.cal.n += n; }

/** Log a piece performed for someone: +25 XP the first time, then +5 (twice a day at most). Returns the XP earned. */
export function performed(id, note = "") {
  const P = S.mentalist.shows, was = P[id];
  P[id] = { n: (was?.n || 0) + 1, day: dayKey(), note: String(note).slice(0, 1000) };
  mentalistDay();
  const xp = !was ? 25 : capPerDay(S.mentalist.sx, 2) ? 5 : 0;
  if (xp) award(xp, "show"); else { save(); checkBadges(); }
  return xp;
}

/** A finished breathing session: +5 XP for the first three each day. */
export function breathDone() {
  S.mind.breaths += 1;
  mindDay();
  if (capPerDay(S.mind.bx, 3)) { award(5, "breathing"); return 5; }
  save();
  checkBadges();
  return 0;
}

/** A game of Kim's game: XP equal to the score for the first three games each day. Returns whether it's a new best. */
export function kimsDone(level, score) {
  const K = S.mind.kims;
  K.n += 1;
  const best = score > (K.best[level] || 0);
  if (best) K.best[level] = score;
  mindDay();
  if (score > 0 && capPerDay(K.x, 3)) award(score, "kims");
  else { save(); checkBadges(); }
  return best;
}

/** Save a thought record or after-action review: +10 XP for the first one each day. */
export function addRecord(kind, fields) {
  const rec = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, kind, at: Date.now(), f: fields };
  S.mind.recs.unshift(rec);
  S.mind.recs = S.mind.recs.slice(0, 100);
  mindDay();
  if (capPerDay(S.mind.rx, 1)) award(10, "record");
  else save();
  emit({ type: "mind" });
  return rec;
}
export function removeRecord(id) {
  S.mind.recs = S.mind.recs.filter((r) => r.id !== id);
  save();
}

// ---------- thoughts ----------
const findThought = (id) => S.thoughts.list.find((t) => t.id === id);

/** A thought written in the app. Sending earns +10 XP for the first three each day (not for ones synced from elsewhere). */
export function addThought(t, xp = true) {
  if (findThought(t.id) || S.thoughts.gone.includes(t.id)) return false;
  S.thoughts.list.unshift({ done: [], ...t });
  S.thoughts.list = S.thoughts.list.slice(0, 100);
  if (xp && capPerDay(S.thoughts.x, 3)) award(10, "thought");
  else save();
  emit({ type: "thoughts" });
  return true;
}
export function updateThought(id, patch) {
  const t = findThought(id);
  if (!t) return false;
  Object.assign(t, patch);
  save();
  checkBadges();
  return true;
}
/** Opening an insight for the first time: +5 XP. */
export function readThought(id) {
  const t = findThought(id);
  if (!t?.ins || t.read) return false;
  t.read = Date.now();
  award(5, "insight");
  return true;
}
/** Tick a next step on an insight: +3 XP the first time each step is ticked. */
export function thoughtStep(id, i, on) {
  const t = findThought(id);
  if (!t) return false;
  t.done = (t.done || []).filter((x) => x !== i);
  if (on) t.done.push(i);
  t.xp = t.xp || [];
  if (on && !t.xp.includes(i)) { t.xp.push(i); award(3, "step"); return true; }
  save();
  return false;
}
export function removeThought(id) {
  S.thoughts.list = S.thoughts.list.filter((t) => t.id !== id);
  S.thoughts.gone = [id, ...S.thoughts.gone.filter((x) => x !== id)].slice(0, 300);
  save();
  emit({ type: "thoughts" });
}

export function addCustom(card) {
  if (S.custom.some((c) => c.id === card.id)) return false;
  S.custom.push({ ...card, added: Date.now() });
  save();
  emit({ type: "custom" });
  return true;
}

// ---------- badges ----------
const reviews = (s) => Object.values(s.cards).reduce((a, c) => a + (c.s || 0), 0);
const mastered = (s) => Object.values(s.cards).filter((c) => c.b >= 4).length;
function catShare(s, lib, track, cats) {
  if (!lib) return 0;
  const ids = lib.cards.filter((c) => c.track === track && cats.includes(c.cat)).map((c) => c.id);
  if (!ids.length) return 0;
  return ids.filter((id) => s.cards[id] && s.cards[id].b >= 4).length / ids.length;
}
function trackShare(s, lib, track) {
  if (!lib) return 0;
  const ids = lib.cards.filter((c) => c.track === track).map((c) => c.id);
  return ids.filter((id) => s.cards[id] && s.cards[id].b >= 4).length / Math.max(1, ids.length);
}

function interviewShare(s, lib) {
  if (!lib) return 0;
  const ids = lib.cards.filter((c) => c.kind === "qa").map((c) => c.id);
  return ids.filter((id) => s.cards[id] && s.cards[id].b >= 4).length / Math.max(1, ids.length);
}

export const BADGES = [
  { id: "first", name: "First steps", desc: "Earn your first 10 XP", test: (s) => s.xp >= 10 },
  { id: "cards50", name: "Card shark", desc: "Review 50 cards", test: (s) => reviews(s) >= 50 },
  { id: "cards500", name: "Deck master", desc: "Review 500 cards", test: (s) => reviews(s) >= 500 },
  { id: "master25", name: "Locked in", desc: "Master 25 cards", test: (s) => mastered(s) >= 25 },
  { id: "master150", name: "Walking glossary", desc: "Master 150 cards", test: (s) => mastered(s) >= 150 },
  { id: "streak3", name: "Warming up", desc: "Reach a 3-day streak", test: (s) => s.streak.best >= 3 },
  { id: "streak7", name: "Full week", desc: "Reach a 7-day streak", test: (s) => s.streak.best >= 7 },
  { id: "streak30", name: "Habit formed", desc: "Reach a 30-day streak", test: (s) => s.streak.best >= 30 },
  { id: "daily5", name: "Daily regular", desc: "Finish 5 daily sets", test: (s) => Math.max(Object.keys(s.daily).length, setsDone(s)) >= 5 },
  { id: "sets30", name: "Thirty sets in", desc: "Finish 30 daily sets", test: (s) => setsDone(s) >= 30 },
  { id: "drops10", name: "Drop collector", desc: "Collect 10 drops", test: (s) => Object.keys(s.drops).length >= 10 },
  { id: "case1", name: "First case", desc: "Complete a case", test: (s) => Object.keys(s.cases).length >= 1 },
  { id: "case10", name: "Case cracker", desc: "Complete 10 different cases", test: (s) => Object.keys(s.cases).length >= 10 },
  { id: "guess10", name: "Fermi brain", desc: "Land 10 guesstimates within 2×", test: (s) => (s.guessHits || 0) >= 10 },
  { id: "math50", name: "Mental maths", desc: "Get 50 drill questions right", test: (s) => s.drills.ok >= 50 },
  { id: "news25", name: "Plugged in", desc: "Read 25 headlines", test: (s) => Object.keys(s.news).length >= 25 },
  { id: "agents", name: "Agent architect", desc: "Master 80% of Agents & Patterns", test: (s, l) => catShare(s, l, "ai", ["Agents & Patterns"]) >= 0.8 },
  { id: "belt", name: "Black belt", desc: "Master 80% of the Six Sigma cards", test: (s, l) => catShare(s, l, "pm", ["Six Sigma: DMAIC & Tools", "Six Sigma: Statistics"]) >= 0.8 },
  { id: "scrum", name: "Scrum master", desc: "Master 80% of Agile & Scrum", test: (s, l) => catShare(s, l, "pm", ["Agile & Scrum"]) >= 0.8 },
  { id: "numbers", name: "Fingertip facts", desc: "Master every fingertip number", test: (s, l) => catShare(s, l, "consult", ["Fingertip Numbers"]) >= 1 },
  { id: "level5", name: "Consultant", desc: "Reach level 5", test: (s) => levelInfo(s.xp).level >= 5 },
  { id: "polymath", name: "Polymath", desc: "Master half of every track", test: (s, l) => ["ai", "consult", "pm", "data", "soft", "mind", "saas", "mentalist"].every((t) => trackShare(s, l, t) >= 0.5) },
  { id: "sql", name: "Query whisperer", desc: "Master 80% of SQL & Databases", test: (s, l) => catShare(s, l, "data", ["SQL & Databases"]) >= 0.8 },
  { id: "interview", name: "Interview ready", desc: "Master half of the interview questions", test: (s, l) => interviewShare(s, l) >= 0.5 },
  { id: "words10", name: "Word collector", desc: "Drop 10 words for new cards", test: (s) => (s.inbox || []).length >= 10 },
  { id: "rep1", name: "First rep", desc: "Complete a soft-skills practice", test: (s) => practiceDays(s) >= 1 },
  { id: "practice7", name: "People person", desc: "Practise soft skills on 7 different days", test: (s) => practiceDays(s) >= 7 },
  { id: "rung3", name: "Ice breaker", desc: "Reach rung 3 of the conversation ladder", test: (s) => (s.practice?.level || 1) >= 3 },
  { id: "rung6", name: "Connector", desc: "Reach the top of the conversation ladder", test: (s) => (s.practice?.level || 1) >= 6 },
  { id: "guides", name: "Playbook", desc: "Read every soft-skills guide", test: (s, l) => !!l?.guides && Object.keys(s.guides || {}).length >= l.guides },
  { id: "mind7", name: "Steady hand", desc: "Finish 7 days of the mental strength programme", test: (s) => planCount(s) >= 7 },
  { id: "mind30", name: "Battle-tested", desc: "Finish all 30 days of the mental strength programme", test: (s, l) => planCount(s) >= (l?.plan || 30) },
  { id: "breathe10", name: "Cool head", desc: "Finish 10 breathing sessions", test: (s) => (s.mind?.breaths || 0) >= 10 },
  { id: "kims3", name: "Eagle eye", desc: "Get full marks in Kim's game at level 3", test: (s) => (s.mind?.kims?.best?.[3] || 0) >= 16 },
  { id: "mental7", name: "Noticer", desc: "Finish the first week of the Mentalist programme", test: (s) => planCount(s, "mentalist") >= 7 },
  { id: "mental42", name: "Mentalist", desc: "Finish all 42 days of the Mentalist programme", test: (s, l) => planCount(s, "mentalist") >= (l?.mentalist || 42) },
  { id: "eyes", name: "Nothing gets past you", desc: "Full marks in the witness test at level 3", test: (s) => (s.gym?.best?.["witness:3"]?.s || 0) >= 8 },
  { id: "words20", name: "Memory palace", desc: "Remember all 20 words in a level 3 word list", test: (s) => (s.gym?.best?.["list:3"]?.s || 0) >= 20 },
  { id: "lightning9", name: "Human calculator", desc: "Score 9 or more in a Lightning maths sprint", test: (s) => (s.drills?.best?.mentalist?.score || 0) >= 9 },
  { id: "calibrated", name: "Well calibrated", desc: "Give 40 or more 90% ranges and catch 80 to 97% of the answers", test: (s) => { const c = s.gym?.cal || { n: 0 }; return c.n >= 40 && c.hits / c.n >= 0.8 && c.hits / c.n <= 0.97; } },
  { id: "show3", name: "Showtime", desc: "Perform 3 different pieces for real people", test: (s) => Object.keys(s.mentalist?.shows || {}).length >= 3 },
  { id: "insight1", name: "Thinking partner", desc: "Get an insight on one of your thoughts", test: (s) => (s.thoughts?.list || []).some((t) => t.ins) },
  { id: "numbers9", name: "Know your numbers", desc: "Score 9 or more in a Numbers sprint", test: (s) => (s.drills?.best?.numbers?.score || 0) >= 9 },
  { id: "saas50", name: "SaaS fluent", desc: "Master half of the B2B SaaS track", test: (s, l) => trackShare(s, l, "saas") >= 0.5 },
  { id: "saas9", name: "Board-ready", desc: "Score 9 or more in a SaaS metrics sprint", test: (s) => (s.drills?.best?.saas?.score || 0) >= 9 },
  { id: "mock1", name: "In the chair", desc: "Finish a mock interview", test: (s) => (s.mocks || []).length >= 1 },
  { id: "mock5", name: "Regular candidate", desc: "Finish 5 mock interviews", test: (s) => (s.mocks || []).length >= 5 },
  { id: "mock80", name: "Offer-ready", desc: "Score 80 or more in a full mock interview", test: (s) => (s.mocks || []).some((m) => m.kind === "full" && !m.open && m.total >= 80) },
  { id: "speak10", name: "On the record", desc: "Answer 10 interview questions out loud in Speak mode", test: (s) => (s.speak?.att || []).length >= 10 },
  { id: "speak5", name: "Story-ready", desc: "Nail 5 different behavioural questions in Speak mode", test: (s, l) => speakNailed(s, l) >= 5 },
];

export function checkBadges() {
  for (const b of BADGES) {
    if (S.badges[b.id]) continue;
    let ok = false;
    try { ok = b.test(S, LIB); } catch { ok = false; }
    if (ok) {
      S.badges[b.id] = Date.now();
      S.xp += 25;
      today().xp += 25;
      save();
      emit({ type: "badge", badge: b });
    }
  }
}

// ---------- today's page ----------
export function setPage(page) { S.page = page; save(); }

// ---------- mock interviews ----------
const MOCK_KEEP = 30, MOCK_XP = { full: 60, quick: 30 };
/** Save a finished interview. Full marks of XP for the first two a day. Returns the XP earned. */
export function mockSave(m) {
  if (S.mocks.some((x) => x.id === m.id)) return 0;
  S.mocks.unshift(m);
  S.mocks.length = Math.min(S.mocks.length, MOCK_KEEP);
  const xp = capPerDay(S.mx, 2) ? MOCK_XP[m.kind] || 30 : 0;
  if (xp) award(xp, "mock"); else { save(); checkBadges(); }
  emit({ type: "mock" });
  return xp;
}
export function mockUpdate(id, patch) {
  const m = S.mocks.find((x) => x.id === id);
  if (!m) return false;
  Object.assign(m, patch);
  save();
  checkBadges();
  return true;
}

// ---------- speak mode (interview answers out loud) ----------
const SPEAK_KEEP = 150; // attempts kept on the device, newest first
const SPEAK_XP = 15, SPEAK_XP_AFTER = 5, SPEAK_FULL_PER_DAY = 10;

/** Save a checked answer. Checking the same take again updates it (no extra XP). */
export function speakRecord(a) {
  const sp = S.speak;
  const att = { ...a, text: String(a.text || "").slice(0, 4000) };
  const st = (sp.q[att.q] ||= { n: 0, best: 0, last: 0, b: 0, due: 0 });
  const i = sp.att.findIndex((x) => x.id === att.id);
  if (i >= 0) {
    sp.att[i] = { ...sp.att[i], ...att };
    st.best = Math.max(st.best, att.score || 0);
    save();
    return false;
  }
  sp.att.unshift(att);
  if (sp.att.length > SPEAK_KEEP) sp.att.length = SPEAK_KEEP;
  st.n += 1;
  st.last = att.at;
  st.best = Math.max(st.best, att.score || 0);
  if (!st.due || st.due > att.at + 10 * 60000) st.due = att.at + 10 * 60000; // back soon until you rate it
  const t = today();
  t.sp = (t.sp || 0) + 1;
  award(t.sp <= SPEAK_FULL_PER_DAY ? SPEAK_XP : SPEAK_XP_AFTER, "speak");
  return true;
}

/** Your own rating of a take: 1 = needs work (tomorrow), 2 = OK (3 days), 3 = nailed it (a week, then longer). */
export function speakRate(attId, grade) {
  const a = S.speak.att.find((x) => x.id === attId);
  if (!a) return null;
  a.r = grade;
  const st = (S.speak.q[a.q] ||= { n: 1, best: a.score || 0, last: a.at, b: 0, due: 0 });
  st.b = grade === 1 ? 1 : grade === 2 ? Math.min(Math.max(st.b, 2), 3) : Math.min(5, Math.max(3, st.b + 1));
  st.due = Date.now() + INTERVALS[st.b] * DAY;
  save();
  checkBadges();
  return INTERVALS[st.b];
}

export function speakFirm(f) {
  S.speak.firm = f || "";
  save();
}

const speakNailed = (s, l) => {
  const ids = new Set(l?.speakStory || []);
  return new Set((s.speak?.att || []).filter((a) => a.r === 3 && ids.has(a.q)).map((a) => a.q)).size;
};

// ---------- settings & data ----------
export function setSetting(k, v) {
  S.settings[k] = v;
  save();
  emit({ type: "settings" });
}
export const exportData = () => JSON.stringify(S);
export function importData(text) {
  const next = revive(text); // validate before touching anything
  backup("Before import");
  S = next;
  saveNow(true);
  emit({ type: "reset" });
}
export function resetAll() {
  backup("Before reset");
  S = fresh();
  saveNow(true);
  emit({ type: "reset" });
}
