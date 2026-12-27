// Project Strategy AI: views, router and sessions.
import * as St from "./store.js";
import { drillItem, drillTopics, guessItem, GUESS, GUESS_ORDER, scoreGuess } from "./gen.js";
import {
  rngFrom, pick, sample, shuffle, dayKey, addDays, fmtBig, fmtIntl, fmtBoth, fmtIN, trimNum,
  parseNum, maskTerms, firstSentence, cmpVer, numberQuestion,
} from "./core.js";
import { initUpdates, onUpdate, updates, check, applyUpdate, apkUpdate, android } from "./update.js";
import * as Vault from "./vault.js";
import * as Sp from "./speak.js";
import { initMentalist, viewMentalist, viewMentalistDay, viewGym, viewRoutine, mentalistClick, mentalistInput, mentalistKey, mentalistPlan } from "./mentalist.js";

const REPO = "https://github.com/ninjapotato069/Project_Strategy_AI";
const $view = document.getElementById("view");
const REPO_SLUG = "ninjapotato069/Project_Strategy_AI";
const TRACKS = ["ai", "consult", "pm", "data", "soft", "mind", "saas", "mentalist"];
const PEN = { ai: "pen-ai", consult: "pen-consult", pm: "pen-pm", data: "pen-data", soft: "pen-soft", mind: "pen-mind", saas: "pen-saas", mentalist: "pen-mentalist" };
const TRACK_HOME = { ai: "#/ai", consult: "#/consult/toolkit", pm: "#/pm", data: "#/data", soft: "#/soft/learn", mind: "#/mind/learn", saas: "#/saas", mentalist: "#/mentalist/learn" };
const TRACK_SHORT = { ai: "AI", consult: "Consulting", pm: "PM", data: "Data & BA", soft: "Soft skills", mind: "Mental strength", saas: "B2B SaaS", mentalist: "Mentalist" };
// Mental strength and Mentalist live under the Soft skills tab, B2B SaaS under Consulting
const navTab = (track) => ({ mind: "soft", mentalist: "soft", saas: "consult" })[track] || track;
const SLOT_LABELS = ["Morning drop", "Midday drop", "Evening drop", "Night drop"];

let LIB = null;
let FEED = null;
let INBOX = null; // data/inbox.json: what the refresh did with dropped words
let THOUGHTS = null; // data/thoughts.json: sealed insights from the refresh
const QA_CATS = new Set(); // "track|category" for interview-question categories
const NAMES = new Map(); // normalised card name or alias -> card id, to spot words that are already cards
const CARDS = new Map();
const PRACTICE = new Map(); // practice id -> daily practice item
const BY_TRACK = Object.fromEntries(TRACKS.map((t) => [t, []]));
const BY_CAT = new Map();
const NEW_ORDER = Object.fromEntries(TRACKS.map((t) => [t, []]));
let SESSION = null;
let LAST_MISTAKES = [];
let TICK = null;
const UI = {
  cat: Object.fromEntries(TRACKS.map((t) => [t, "All"])),
  q: { ...Object.fromEntries(TRACKS.map((t) => [t, ""])), numbers: "" },
  topic: { math: "", pm: "", data: "", saas: "", numbers: "" }, speak: -1,
  breathe: { mode: "box", mins: 2 }, buzz: false, rec: {}, thMode: "think", thDraft: "", showKey: false, kcv: null,
};
const DRILL_META = {
  math: { title: "Case maths sprint", short: "Case maths", tab: "consult", pen: "pen-consult", track: "consult" },
  pm: { title: "Formula sprint", short: "Formula sprint", tab: "pm", pen: "pen-pm", track: "pm" },
  data: { title: "Analytics maths sprint", short: "Analytics maths", tab: "data", pen: "pen-data", track: "data" },
  saas: { title: "SaaS metrics sprint", short: "SaaS metrics", tab: "consult", pen: "pen-saas", track: "saas" },
  mentalist: { title: "Lightning maths sprint", short: "Lightning maths", tab: "soft", pen: "pen-mentalist", track: "mentalist" },
  numbers: { title: "Numbers sprint", short: "Numbers sprint", tab: "consult", pen: "pen-consult", track: "consult" },
};

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const enc = encodeURIComponent;
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "#");
const shortTerm = (t) => t.replace(/\s*\([^)]*\)\s*$/, "");
const trackName = (t) => LIB?.tracks?.[t]?.name || t;

function inline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
}
function md(text) {
  if (!text) return "";
  let html = "", list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of String(text).split("\n")) {
    const line = raw.trim();
    let m;
    if (!line) { close(); continue; }
    if ((m = line.match(/^[-•]\s+(.*)$/))) {
      if (list !== "ul") { close(); html += "<ul>"; list = "ul"; }
      html += `<li>${inline(m[1])}</li>`;
    } else if ((m = line.match(/^(\d+)[.)]\s+(.*)$/))) {
      if (list !== "ol") { close(); html += `<ol start="${m[1]}">`; list = "ol"; }
      html += `<li>${inline(m[2])}</li>`;
    } else { close(); html += `<p>${inline(line)}</p>`; }
  }
  close();
  return html;
}

const fmtDay = (d) => d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
const fmtClock = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
function shortDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
function timeAgo(ts) {
  const s = Date.now() / 1000 - ts;
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
  if (s < 86400) return Math.round(s / 3600) + " h ago";
  return Math.round(s / 86400) + " d ago";
}
function dueIn(ts) {
  const ms = ts - Date.now();
  if (ms <= 0) return "now";
  const h = ms / 3600000;
  if (h < 1) return Math.max(1, Math.round(ms / 60000)) + " min";
  if (h < 24) return Math.round(h) + " h";
  return Math.round(h / 24) + " days";
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function askClaude(term, track = "ai") {
  if (track === "mind") {
    const p = `Coach me on "${term}" as a mental-strength technique: what it is and the evidence behind it, how to use it in a high-pressure moment at work, the most common mistake, and a five-minute drill to practise it today.`;
    return "https://claude.ai/new?q=" + enc(p);
  }
  if (track === "mentalist") {
    const p = `Coach me on "${term}" as a mentalist and clear-thinking skill: how it works, what the evidence says (including its limits), how to practise it in ten minutes a day, and one honest way to use it at work this week.`;
    return "https://claude.ai/new?q=" + enc(p);
  }
  if (track === "soft") {
    const p = `Coach me on "${term}" as a practical soft skill: what it is and why it works, three things I could actually say at work using it, the most common mistake people make, and a five-minute exercise to practise it today.`;
    return "https://claude.ai/new?q=" + enc(p);
  }
  const ctx = { ai: "an AI and agentic-AI", consult: "a strategy-consulting", pm: "a programme/project management and Lean Six Sigma", data: "a data analyst and business analyst", saas: "a B2B SaaS (strategy, product, go-to-market or customer success)" }[track] || "an AI";
  const prompt = `Explain "${term}" for ${ctx} interview: what it is, how it works, a real business example, common misconceptions, and two likely interview questions with crisp model answers.`;
  return "https://claude.ai/new?q=" + enc(prompt);
}

function toast(msg, ms = 2600) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}
function xpPop(n) {
  const el = document.createElement("div");
  el.className = "xp-pop";
  el.textContent = `+${n} XP`;
  el.setAttribute("aria-hidden", "true");
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function tray(b) {
  const label = b < 0 ? "Not studied yet" : `Box ${b} of 5`;
  return `<span class="tray" role="img" aria-label="${label}">${[1, 2, 3, 4, 5].map((i) => `<i class="${b >= i ? "on" : ""}"></i>`).join("")}</span>`;
}
const meter = (pct) => `<div class="meter"><i style="width:${Math.max(0, Math.min(100, pct)).toFixed(1)}%"></i></div>`;

// ---------------------------------------------------------------- data
async function fetchJSON(url) {
  const r = await fetch(`${url}?v=${Math.floor(Date.now() / 600000)}`, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

function indexLibrary() {
  CARDS.clear();
  BY_CAT.clear();
  QA_CATS.clear();
  NAMES.clear();
  TRACKS.forEach((t) => (BY_TRACK[t] = []));
  const custom = St.state().custom.map((c) => ({ aka: [], lvl: 2, ...c, track: "ai", cat: "My additions" }));
  const all = [...LIB.cards, ...custom];
  for (const c of all) {
    if (!BY_TRACK[c.track]) continue; // a track this app version doesn't know
    CARDS.set(c.id, c);
    BY_TRACK[c.track].push(c.id);
    if (isQA(c)) QA_CATS.add(`${c.track}|${c.cat}`);
    else for (const n of [c.term, shortTerm(c.term), ...(c.aka || [])]) { const k = normTerm(n); if (k && !NAMES.has(k)) NAMES.set(k, c.id); }
    const k = `${c.track}|${c.cat}`;
    if (!BY_CAT.has(k)) BY_CAT.set(k, []);
    BY_CAT.get(k).push(c.id);
  }
  for (const t of TRACKS) {
    // umbrella basics (e.g. "Artificial intelligence") go last so new cards start with substance
    const groups = catsOf(t).map((c) => byLevel(BY_CAT.get(`${t}|${c}`) || []).sort((x, y) => (CARDS.get(x).nobuzz ? 1 : 0) - (CARDS.get(y).nobuzz ? 1 : 0)));
    const out = [];
    for (let i = 0; groups.some((g) => i < g.length); i++) groups.forEach((g) => { if (i < g.length) out.push(g[i]); });
    NEW_ORDER[t] = out;
  }
  PRACTICE.clear();
  for (const p of LIB.practice?.items || []) PRACTICE.set(p.id, p);
  SPQ.clear();
  for (const q of LIB.speak?.questions || []) SPQ.set(q.id, q);
  St.setLibrary({ cards: all, guides: (LIB.guides || []).length, plan: LIB.mind?.days?.length || 30, mentalist: LIB.mentalist?.days?.length || 42,
    speakStory: (LIB.speak?.questions || []).filter((q) => q.set === "story").map((q) => q.id) });
}
const isQA = (c) => c?.kind === "qa";
const catsOf = (t) => [...(LIB.tracks[t]?.cats || []).filter((c) => !QA_CATS.has(`${t}|${c}`)), ...(t === "ai" && St.state().custom.length ? ["My additions"] : [])];
const qaCatsOf = (t) => (LIB.tracks[t]?.cats || []).filter((c) => QA_CATS.has(`${t}|${c}`));
const learnIds = (t) => (BY_TRACK[t] || []).filter((id) => !isQA(CARDS.get(id)));
const qaIds = (t) => qaCatsOf(t).flatMap((c) => BY_CAT.get(`${t}|${c}`) || []);
const byLevel = (ids) => ids.slice().sort((a, b) => CARDS.get(a).lvl - CARDS.get(b).lvl);

function slotNow() {
  const h = new Date().getHours();
  return h < 11 ? 0 : h < 16 ? 1 : h < 21 ? 2 : 3;
}

function currentDrop() {
  const d = FEED?.drops?.[0];
  if (d && Array.isArray(d.cards)) {
    return { id: d.id, label: d.label || "Latest drop", at: d.at, cards: d.cards.filter((id) => CARDS.has(id)), case: d.case, guess: d.guess, why: d.why || {} };
  }
  const k = dayKey(), slot = slotNow();
  const rng = rngFrom(`drop-${k}-${slot}`);
  const cards = [...sample(rng, learnIds("ai"), 3), ...sample(rng, learnIds("consult"), 2), ...sample(rng, learnIds("pm"), 1),
    ...sample(rng, learnIds("data"), 2), ...sample(rng, learnIds("soft"), 1), ...sample(rng, learnIds(slot % 2 ? "mentalist" : "mind"), 1), ...sample(rng, learnIds("saas"), 1)];
  return { id: `${k}-${slot}-local`, label: SLOT_LABELS[slot], cards, case: pick(rng, LIB.cases).id, guess: pick(rng, LIB.guesses).id, why: {} };
}

// ---------------------------------------------------------------- shell
function applyTheme() {
  const pref = St.state().settings.theme;
  const dark = pref === "dark" || (pref === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#121820" : "#f1f5ef");
  try { window.PSAIAndroid?.setDark(dark); } catch { /* older app build */ }
}

// ---------------------------------------------------------------- updates
const LATER = new Set(); // banners dismissed for this session
const apkHref = (l) => `${l.apk}?v=${l.versionCode}`;
const fmtStamp = (at) => new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function renderUpdateBar() {
  const U = updates();
  const apk = apkUpdate();
  let html = "";
  if (U.ready && !LATER.has("web")) {
    const v = U.latest?.version && U.latest.version !== U.current?.version ? `Version ${esc(U.latest.version)} is ready.` : "A new version is ready.";
    const notes = U.latest?.notes?.length ? `<details><summary>What's new</summary><ul>${U.latest.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></details>` : "";
    html = `<div class="updbar-msg"><b>${v}</b> Your progress stays as it is.${notes}</div>
      <div class="updbar-act"><button class="btn sm ghost" data-act="update-later" data-k="web">Later</button><button class="btn sm hl" data-act="update">Update</button></div>`;
  } else if (apk && !LATER.has("apk")) {
    html = `<div class="updbar-msg"><b>Android app ${esc(apk.versionName)} is available.</b> It installs over this one and keeps your progress.</div>
      <div class="updbar-act"><button class="btn sm ghost" data-act="update-later" data-k="apk">Later</button><a class="btn sm hl" href="${esc(apkHref(apk))}">Download</a></div>`;
  }
  let bar = document.getElementById("updbar");
  document.body.classList.toggle("has-updbar", !!html);
  if (!html) { bar?.remove(); return; }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "updbar";
    bar.className = "updbar";
    bar.setAttribute("role", "status");
    document.body.appendChild(bar);
  }
  bar.innerHTML = `<div class="updbar-in">${html}</div>`;
  // keep toasts and the end of the page clear of the banner, whatever its height
  const fit = () => document.body.style.setProperty("--updbar-h", `${bar.offsetHeight}px`);
  fit();
  bar.querySelector("details")?.addEventListener("toggle", fit);
}

function updateBlock() {
  const U = updates();
  const a = android();
  const cur = U.current?.version || U.latest?.version || "–";
  const build = U.current?.build && U.current.build !== "dev" ? ` <span class="small">build ${esc(U.current.build.slice(0, 7))}</span>` : "";
  const latest = U.latest?.version;
  let status = "You're on the latest version.";
  if (U.ready) status = `${latest && latest !== U.current?.version ? `Version ${esc(latest)}` : "A new version"} is ready. Update to switch; your progress stays as it is.`;
  else if (!U.sw) status = "New versions load the next time you open the app.";
  else if (latest && U.current && cmpVer(latest, U.current.version) > 0) status = `Version ${esc(latest)} is downloading in the background.`;
  const apk = apkUpdate(), pub = U.latest?.android;
  let appLine = "";
  if (a) appLine = `<p class="small">Android app ${esc(a.name)}${apk ? `. Version ${esc(apk.versionName)} is out: <a href="${esc(apkHref(apk))}">download it</a> and install it over this one.` : "."}</p>`;
  else if (pub) appLine = `<p class="small">Prefer an app? <a href="${esc(apkHref(pub))}">Download the Android app</a> (${Math.max(1, Math.round((pub.size || 0) / 1024))} KB). Open it from your downloads and allow installs from your browser if Android asks.</p>`;
  return `<p class="mt0"><b>Version ${esc(cur)}</b>${build}</p><p class="small">${status}</p>${appLine}
    <div class="btnrow"><button class="btn ghost" data-act="check-updates">Check for updates</button>${U.ready ? `<button class="btn hl" data-act="update">Update now</button>` : ""}</div>`;
}

function backupList() {
  const list = St.backups();
  if (!list.length) return `<p class="small">No backups yet. One is made as soon as you have progress, then once a day.</p>`;
  return `<ul class="rows">${list.map((b) => `<li class="row bk-row"><div><b>${esc(b.reason)}</b><div class="row-m">${esc(fmtStamp(b.at))}, ${fmtIN(b.xp || 0, 0)} XP</div></div>
    <button class="btn sm ghost" data-act="restore" data-at="${b.at}">Restore</button></li>`).join("")}</ul>`;
}

function renderHeader() {
  const li = St.levelInfo();
  const streak = St.streakNow();
  const safe = St.streakSafeToday();
  document.getElementById("lvl").innerHTML = `<span>Level ${li.level} <b>${esc(li.title)}</b></span>
    <div class="xpbar" role="progressbar" aria-label="XP to next level" aria-valuemin="0" aria-valuemax="${li.span}" aria-valuenow="${li.into}"><i style="width:${((li.into / li.span) * 100).toFixed(1)}%"></i></div>
    <span class="xpnum">${fmtIN(li.into, 0)} / ${fmtIN(li.span, 0)}</span>`;
  const st = document.getElementById("streak");
  st.className = "streak" + (safe ? "" : " cold");
  st.querySelector("span").textContent = streak;
  st.title = safe ? `${streak}-day streak, today counted` : `${streak}-day streak: earn 20 XP today to keep it`;
}

function setNav(tab, pen) {
  document.querySelectorAll(".nav a").forEach((a) => {
    const on = a.dataset.tab === tab;
    a.toggleAttribute("aria-current", on);
    if (on) a.setAttribute("aria-current", "page");
    a.className = on ? pen : "";
  });
}

// ---------------------------------------------------------------- router
const ROUTES = [
  [/^#\/today$/, () => viewToday()],
  [/^#\/ai(?:\/(learn|quiz|buzz))?$/, (m) => viewTrack("ai", m[1] || "learn")],
  [/^#\/pm(?:\/(learn|quiz|drill))?$/, (m) => viewTrack("pm", m[1] || "learn")],
  [/^#\/consult(?:\/(cases|guess|toolkit|math|numbers))?$/, (m) => viewConsult(m[1] || "cases")],
  [/^#\/saas(?:\/(learn|interview|quiz|drill|bench))?$/, (m) => viewSaas(m[1] || "learn")],
  [/^#\/data(?:\/(learn|interview|quiz|drill))?$/, (m) => viewData(m[1] || "learn")],
  [/^#\/soft(?:\/(guides|practice|learn|quiz))?$/, (m) => viewSoft(m[1] || "guides")],
  [/^#\/mind(?:\/(training|tools|learn|quiz))?$/, (m) => viewMind(m[1] || "training")],
  [/^#\/mind\/day\/(\d+)$/, (m) => viewPlanDay(Number(m[1]))],
  [/^#\/mentalist(?:\/(training|gym|show|learn|quiz))?$/, (m) => viewMentalist(m[1] || "training")],
  [/^#\/mentalist\/day\/(\d+)$/, (m) => viewMentalistDay(Number(m[1]))],
  [/^#\/gym\/(\w+)(?:\/([123]))?$/, (m) => viewGym(m[1], Number(m[2]) || 1)],
  [/^#\/show\/(.+)$/, (m) => viewRoutine(decodeURIComponent(m[1]))],
  [/^#\/breathe(?:\/(box|sigh))?(?:\/(\d+))?$/, (m) => viewBreathe(m[1] || "box", Math.min(10, Math.max(1, Number(m[2]) || 2)))],
  [/^#\/kims(?:\/([123]))?$/, (m) => viewKims(Number(m[1]) || 1)],
  [/^#\/record(?:\/(abc|aar))?$/, (m) => viewRecord(m[1] || "abc")],
  [/^#\/thoughts$/, () => viewThoughts()],
  [/^#\/thought\/(.+)$/, (m) => viewThought(decodeURIComponent(m[1]))],
  [/^#\/guide\/(.+)$/, (m) => viewGuide(decodeURIComponent(m[1]))],
  [/^#\/speak$/, () => viewSpeak()],
  [/^#\/interview(?:\/(practise|stories|history))?$/, (m) => viewInterview(m[1] || "practise")],
  [/^#\/iq\/(.+)$/, (m) => viewSpeakQ(decodeURIComponent(m[1]))],
  [/^#\/story\/(.+)$/, (m) => viewStory(decodeURIComponent(m[1]))],
  [/^#\/inbox$/, () => viewInbox()],
  [/^#\/me$/, () => viewMe()],
  [/^#\/card\/(.+)$/, (m) => viewCard(decodeURIComponent(m[1]))],
  [/^#\/study\/(.+)$/, (m) => viewStudy(decodeURIComponent(m[1]))],
  [/^#\/quiz\/(.+)$/, (m) => viewQuiz(decodeURIComponent(m[1]))],
  [/^#\/daily$/, () => viewDaily()],
  [/^#\/drop$/, () => viewDrop()],
  [/^#\/drill\/(.+)$/, (m) => viewDrill(decodeURIComponent(m[1]))],
  [/^#\/case\/(.+)$/, (m) => viewCase(decodeURIComponent(m[1]))],
  [/^#\/guess\/(.+)$/, (m) => viewGuess(decodeURIComponent(m[1]))],
];

function render() {
  clearInterval(TICK);
  TICK = null;
  const h = location.hash || "#/today";
  if (SPX?.dictOn && !h.startsWith(`#/iq/${enc(SPX.qid)}`)) dictStop();
  for (const [re, fn] of ROUTES) {
    const m = h.match(re);
    if (m) {
      fn(m);
      return;
    }
  }
  location.replace("#/today");
}

function show(html, tab, pen = "pen-ink") {
  $view.className = pen;
  $view.innerHTML = html;
  setNav(tab, pen);
  revealTab();
}

/** On narrow screens a row of section tabs scrolls sideways: keep the current one in view. */
function revealTab() {
  const cur = $view.querySelector('.tabs a[aria-current="page"]');
  const bar = cur?.parentElement;
  if (!bar || bar.scrollWidth <= bar.clientWidth) return;
  const a = cur.getBoundingClientRect(), r = bar.getBoundingClientRect();
  if (a.right > r.right) bar.scrollLeft += a.right - r.right + 16;
  else if (a.left < r.left) bar.scrollLeft -= r.left - a.left + 16;
}

// ---------------------------------------------------------------- run chart
function runChart(n) {
  const s = St.state();
  const goal = s.settings.goal;
  const keys = Array.from({ length: n }, (_, i) => addDays(dayKey(), i - (n - 1)));
  const vals = keys.map((k) => s.days[k]?.xp || 0);
  const W = Math.round(Math.max(300, Math.min(730, ($view.clientWidth || 360) - 26))), H = 150;
  const padL = 6, padR = 92, padT = 18, padB = 22;
  const max = Math.max(goal * 1.35, ...vals, 10);
  const x = (i) => padL + (i * (W - padL - padR)) / (n - 1);
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  const pts = vals.map((v, i) => [x(i), y(v)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const sorted = [...vals].sort((a, b) => a - b);
  const med = (sorted[Math.floor((n - 1) / 2)] + sorted[Math.ceil((n - 1) / 2)]) / 2;
  const last = pts[n - 1];
  // Labels live in the right margin, past the last point, so they never cross the line.
  // Sort them by height and push apart so none overlap.
  const lx = last[0] + 11;
  const gy = y(goal), my = y(med);
  const showMed = med > 0 && Math.abs(gy - my) > 4;
  const labs = [
    { cls: "today", text: `+${vals[n - 1]} today`, y: last[1] + 5 },
    { cls: "goal", text: `goal ${goal}`, y: gy + 4 },
    ...(showMed ? [{ cls: "", text: `median ${Math.round(med)}`, y: my + 4 }] : []),
  ].sort((a, b) => a.y - b.y);
  const GAP = 15, top = 12, bottom = H - padB + 2;
  for (let i = 0; i < labs.length; i++) labs[i].y = Math.max(labs[i].y, i ? labs[i - 1].y + GAP : top);
  for (let i = labs.length - 1; i >= 0; i--) labs[i].y = Math.min(labs[i].y, i < labs.length - 1 ? labs[i + 1].y - GAP : bottom);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Daily XP over the last ${n} days. Today ${vals[n - 1]} XP; goal ${goal}.">
    <line class="chart-goal" x1="${padL}" x2="${last[0].toFixed(1)}" y1="${gy.toFixed(1)}" y2="${gy.toFixed(1)}"/>
    ${showMed ? `<line class="chart-mid" x1="${padL}" x2="${last[0].toFixed(1)}" y1="${my.toFixed(1)}" y2="${my.toFixed(1)}"/>` : ""}
    <path class="chart-line draw" style="--len:${Math.ceil(len)}" d="${d}"/>
    ${pts.slice(0, -1).map((p) => `<circle class="chart-dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5"/>`).join("")}
    <circle class="chart-today" cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="5"/>
    ${labs.map((l) => `<text class="chart-lab ${l.cls}" x="${lx.toFixed(1)}" y="${l.y.toFixed(1)}">${l.text}</text>`).join("")}
    <text class="chart-axis" x="${padL}" y="${H - 4}">${shortDate(keys[0])}</text>
    <text class="chart-axis" x="${last[0].toFixed(1)}" y="${H - 4}" text-anchor="end">today</text>
  </svg>`;
}

// ---------------------------------------------------------------- today
function newsRow(n) {
  const read = St.state().news[n.h];
  const chips = (n.terms || []).map((id) => CARDS.get(id)).filter(Boolean).slice(0, 3)
    .map((c) => `<a class="chip ${PEN[c.track]}" href="#/card/${enc(c.id)}">${esc(shortTerm(c.term))}</a>`).join("");
  return `<li class="row pen-ai${read ? " read" : ""}">
    <a class="row-t" href="${esc(safeUrl(n.u))}" target="_blank" rel="noopener" data-news="${esc(n.h)}">${esc(n.t)}</a>
    <div class="row-m">${esc(n.s)}, ${timeAgo(n.ts)}</div>
    ${chips ? `<div class="chips" style="margin-top:7px">${chips}</div>` : ""}
  </li>`;
}

function newsSection(limit) {
  const items = FEED?.news || [];
  if (!items.length) return `<h2>Headlines</h2><p class="sub">Headlines arrive with the next refresh. The feed updates four times a day.</p>`;
  return `<h2>Headlines</h2><ul class="rows news">${items.slice(0, limit).map(newsRow).join("")}</ul>
    ${limit < items.length ? `<p class="small" style="margin-top:8px"><a href="#/ai/buzz">See all ${items.length} headlines and the full buzz radar</a></p>` : ""}`;
}

function radarSection(full) {
  const b = FEED?.buzz;
  if (!b) return "";
  const hot = (b.hot || []).map((x) => ({ x, c: CARDS.get(x.id) })).filter((o) => o.c).slice(0, full ? 24 : 10)
    .map(({ x, c }) => `<a class="chip ${PEN[c.track]}" href="#/card/${enc(c.id)}">${esc(shortTerm(c.term))} <span class="n">${x.n}${x.up ? " rising" : ""}</span></a>`).join("");
  const models = (b.models || []).slice(0, full ? 18 : 8).map((m) => `<span class="chip static pen-ink">${esc(m.name)} <span class="n">${m.n}</span></span>`).join("");
  const orgs = (b.orgs || []).slice(0, full ? 18 : 8).map((m) => `<span class="chip static pen-ink">${esc(m.name)} <span class="n">${m.n}</span></span>`).join("");
  const emerging = (b.emerging || []).slice(0, full ? 14 : 4).map((e) => {
    const added = St.state().custom.some((c) => c.term === e.term);
    return `<li class="row pen-ai"><div class="row-t"><span>${esc(e.term)}</span><span class="small">${e.n} mention${e.n > 1 ? "s" : ""}</span></div>
      ${e.def ? `<div class="row-d" style="-webkit-line-clamp:4">${esc(e.def)}</div>` : ""}
      ${e.ex?.[0] ? `<div class="row-m">Seen in: <a href="${esc(safeUrl(e.ex[0].u))}" target="_blank" rel="noopener">${esc(e.ex[0].t)}</a></div>` : ""}
      <div class="btnrow"><a class="btn sm ghost pen" href="${askClaude(e.term)}" target="_blank" rel="noopener">Ask Claude to explain</a>
      ${e.def ? `<button class="btn sm ghost" data-act="addterm" data-term="${esc(e.term)}" ${added ? "disabled" : ""}>${added ? "In your deck" : "Add to my deck"}</button>` : ""}</div></li>`;
  }).join("");
  if (!hot && !models && !emerging) return "";
  return `<h2>Buzz radar</h2><div class="sheet radar pen-ai">
    ${hot ? `<h3>Concepts in this week's news</h3><div class="chips">${hot}</div>` : ""}
    ${models ? `<h3>Models in the news</h3><div class="chips">${models}</div>` : ""}
    ${full && orgs ? `<h3>Companies in the news</h3><div class="chips">${orgs}</div>` : ""}
    ${emerging ? `<h3>New terms to look up</h3><ul class="rows">${emerging}</ul>` : ""}
  </div>`;
}

function viewToday() {
  const s = St.state();
  const td = s.days[dayKey()] || { xp: 0 };
  const goal = s.settings.goal;
  const due = St.dueIds([...CARDS.keys()]).length;
  const drop = currentDrop();
  const dropDone = !!s.drops[drop.id];
  const newLeft = St.newLeftToday();
  const refreshed = FEED?.updated ? `, updated ${fmtClock(FEED.updated)}` : "";
  show(`
    <div class="dateline"><h1>${fmtDay(new Date())}</h1><span class="drop-tag">${esc(drop.label)}${refreshed}</span></div>
    <section class="sheet hero" aria-label="Your daily XP">
      ${runChart(14)}
      <div class="hero-foot"><span><span class="mark">${td.xp}</span> of ${goal} XP today</span>${meter((td.xp / goal) * 100)}</div>
    </section>
    <div class="tiles">
      <a class="tile pen-ink" href="#/study/due"><span>Due for review</span><span class="big">${due}</span><b>${due ? "Review now" : "All caught up"}</b></a>
      ${setTile()}
      <a class="tile pen-ai ${dropDone ? "done" : ""}" href="#/drop"><span>${esc(drop.label)}</span><span class="big">${drop.cards.length}</span><b>${dropDone ? "Collected" : "Fresh cards, +30 XP"}</b></a>
      <a class="tile pen-pm" href="#/study/new"><span>Learn new</span><span class="big">${Math.min(newLeft, 10)}</span><b>${newLeft ? "Next new cards" : "Today's new cards done"}</b></a>
    </div>
    ${speakSection()}
    ${practiceSection()}
    ${programmesSection()}
    ${newsSection(6)}
    ${radarSection(false)}
    ${wordsSection()}
    <h2>Quick drills</h2>
    <ul class="rows">
      <li><a class="row pen-consult" href="#/interview"><div class="row-t">Speak mode: Big 4 interview practice</div><div class="row-d">Answer out loud against the clock, get a delivery check, then a score from Claude.</div></a></li>
      <li><a class="row pen-data" href="#/study/${enc("qa:data")}"><div class="row-t">Interview questions</div><div class="row-d">Data and business analyst questions with model answers. Answer out loud, then check.</div></a></li>
      <li><a class="row pen-soft" href="#/speak"><div class="row-t">Speak for 60 seconds</div><div class="row-d">A random topic and a timer. Practise answering on the spot without freezing.</div></a></li>
      <li><a class="row pen-consult" href="#/drill/numbers"><div class="row-t">Numbers sprint</div><div class="row-d">Population, GDP, UPI, power, fuel: the figures every guesstimate starts from.</div></a></li>
      <li><a class="row pen-mind" href="#/kims/1"><div class="row-t">Kim's game</div><div class="row-d">Study a set of objects, then pick them out. The spy-school drill for attention and memory.</div></a></li>
      <li><a class="row pen-consult" href="#/drill/math"><div class="row-t">Case maths sprint</div><div class="row-d">10 generated questions: percentages, growth, breakeven, valuation, units.</div></a></li>
      <li><a class="row pen-data" href="#/drill/data"><div class="row-t">Analytics maths sprint</div><div class="row-d">Funnels, A/B tests, sample sizes, margins of error, NPS, persistency and APE.</div></a></li>
      <li><a class="row pen-saas" href="#/drill/saas"><div class="row-t">SaaS metrics sprint</div><div class="row-d">ARR bridges, NRR and GRR, CAC payback, magic number, burn multiple, Rule of 40 and pricing maths.</div></a></li>
      <li><a class="row pen-pm" href="#/drill/pm"><div class="row-t">PM and Six Sigma formulas sprint</div><div class="row-d">Earned value, PERT, critical path, takt, Little's Law, DPMO, Cpk and more.</div></a></li>
      <li><a class="row pen-consult" href="#/guess/new"><div class="row-t">Improvise a guesstimate</div><div class="row-d">A fresh market-sizing problem with a worked driver tree.</div></a></li>
    </ul>`, "today", "pen-ink");
}

// ---------------------------------------------------------------- library
function cardRow(c) {
  return `<li><a class="row ${PEN[c.track]}" href="#/card/${enc(c.id)}"><div class="row-t"><span>${esc(c.term)}</span>${tray(St.boxOf(c.id))}</div><div class="row-d">${esc(firstSentence(c.def, 150))}</div></a></li>`;
}

function libraryList(track) {
  const cat = UI.cat[track];
  const q = UI.q[track].trim().toLowerCase();
  let list = learnIds(track).map((id) => CARDS.get(id)).filter((c) => cat === "All" || c.cat === cat);
  if (q) list = list.filter((c) => `${c.term} ${c.aka.join(" ")} ${c.def}`.toLowerCase().includes(q));
  if (!list.length) return `<p class="empty">No terms match "${esc(UI.q[track])}". Try a shorter search or another category.</p>`;
  return `<ul class="rows">${list.map(cardRow).join("")}</ul>`;
}

function libraryHTML(track) {
  const cat = UI.cat[track];
  const ids = cat === "All" ? learnIds(track) : BY_CAT.get(`${track}|${cat}`) || [];
  const ms = St.mastery(ids);
  const src = cat === "All" ? `track:${track}` : `cat:${track}:${cat}`;
  const due = St.dueIds(ids).length;
  const chips = ["All", ...catsOf(track)].map((c) => {
    const n = c === "All" ? learnIds(track).length : (BY_CAT.get(`${track}|${c}`) || []).length;
    return `<button class="chip" aria-pressed="${c === cat}" data-act="cat" data-track="${track}" data-cat="${esc(c)}">${esc(c)} <span class="n">${n}</span></button>`;
  }).join("");
  return `
    <div class="stats">
      <div class="stat"><div class="v">${ms.m}</div><div class="k">mastered</div></div>
      <div class="stat"><div class="v">${ms.l}</div><div class="k">learning</div></div>
      <div class="stat"><div class="v">${ms.n}</div><div class="k">not started</div></div>
    </div>
    <div class="chips scroll" style="margin-top:14px">${chips}</div>
    <div class="btnrow">
      <a class="btn pen" href="#/study/${enc(src)}">${due ? `Review ${due} due + learn` : "Study this set"}</a>
      <a class="btn ghost pen" href="#/quiz/${enc(src)}">Quiz me</a>
    </div>
    <label class="sr-only" for="lib-search">Search terms</label>
    <input id="lib-search" class="field" style="margin-top:14px" type="search" placeholder="Search ${learnIds(track).length} terms" value="${esc(UI.q[track])}" data-search="${track}" autocomplete="off">
    <div id="lib-list" style="margin-top:12px">${libraryList(track)}</div>`;
}

function trackTabs(track, tab) {
  const tabs = track === "ai" ? [["learn", "Learn"], ["quiz", "Quiz"], ["buzz", "Buzz & news"]]
    : track === "data" ? [["learn", "Learn"], ["interview", "Interview"], ["quiz", "Quiz"], ["drill", "Drills"]]
      : track === "soft" ? [["guides", "Guides"], ["practice", "Daily practice"], ["learn", "Tips"], ["quiz", "Quiz"]]
      : track === "mind" ? [["training", "Training"], ["tools", "Tools"], ["learn", "Techniques"], ["quiz", "Quiz"]]
      : track === "mentalist" ? [["training", "Training"], ["gym", "Gym"], ["show", "Show it"], ["learn", "Skills"], ["quiz", "Quiz"]]
      : track === "saas" ? [["learn", "Learn"], ["interview", "Interview"], ["quiz", "Quiz"], ["drill", "Drills"], ["bench", "Benchmarks"]]
      : [["learn", "Learn"], ["quiz", "Quiz"], ["drill", "Formula drills"]];
  return `<nav class="tabs ${PEN[track]}" aria-label="${esc(trackName(track))} sections">${tabs.map(([k, l]) => `<a href="#/${track}/${k}" ${k === tab ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
}

function quizLauncher(track) {
  const s = St.state();
  const scen = LIB.questions.filter((q) => q.track === track).length;
  const rows = catsOf(track).map((c) => {
    const ids = BY_CAT.get(`${track}|${c}`) || [];
    const ms = St.mastery(ids);
    return `<li><a class="row ${PEN[track]}" href="#/quiz/${enc(`cat:${track}:${c}`)}"><div class="row-t"><span>${esc(c)}</span><span class="small">${ms.m}/${ms.total} mastered</span></div>${meter((ms.m / Math.max(1, ms.total)) * 100)}</a></li>`;
  }).join("");
  return `<div class="sheet pen-edge ${PEN[track]}">
      <h2 class="mt0">Mixed quiz</h2>
      <p class="sub">10 questions from the whole ${esc(trackName(track))} deck, including ${scen} ${["soft", "mind", "mentalist"].includes(track) ? "real-life" : "interview-style"} scenarios. Wrong answers go back into your review queue.</p>
      <a class="btn pen wide" href="#/quiz/${enc(`track:${track}`)}">Start a 10-question quiz</a>
      <p class="small" style="margin:10px 0 0">All-time quiz accuracy: ${s.quiz.n ? Math.round((s.quiz.ok / s.quiz.n) * 100) + "%" : "no answers yet"}</p>
    </div>
    <h2>Quiz by category</h2><ul class="rows">${rows}</ul>`;
}

function drillLauncher(set) {
  const topics = drillTopics(set);
  const sel = UI.topic[set];
  const best = St.state().drills.best[set];
  const pen = DRILL_META[set].pen;
  const chips = ["", ...Object.keys(topics)].map((t) => `<button class="chip" aria-pressed="${t === sel}" data-act="topic" data-set="${set}" data-topic="${esc(t)}">${t ? esc(t) : "All topics"}</button>`).join("");
  return `<div class="sheet pen-edge ${pen}">
      <h2 class="mt0">${DRILL_META[set].title}</h2>
      <p class="sub">10 freshly generated questions with worked solutions, so you never see the same set twice. Score 8 or more for a 20 XP bonus.</p>
      <div class="chips">${chips}</div>
      <div class="btnrow"><a class="btn pen" href="#/drill/${enc(sel ? `${set}:${sel}` : set)}">Start the sprint</a></div>
      <p class="small" style="margin:10px 0 0">${best ? `Personal best: ${best.score}/10 in ${mmss(best.secs)}` : "No sprint finished yet."}</p>
    </div>`;
}

function viewTrack(track, tab) {
  let body = "";
  if (tab === "learn") body = libraryHTML(track);
  else if (tab === "quiz") body = quizLauncher(track);
  else if (tab === "buzz") {
    const srcs = (FEED?.sources || []).filter((x) => x.ok).map((x) => x.name);
    body = `${radarSection(true) || `<p class="sub">The buzz radar fills in after the first scheduled refresh.</p>`}
      ${newsSection(60)}
      ${srcs.length ? `<p class="small" style="margin-top:12px">Sources this refresh: ${esc(srcs.join(", "))}.</p>` : ""}`;
  } else if (tab === "drill") body = drillLauncher("pm");
  show(`<h1>${esc(trackName(track))}</h1>${trackTabs(track, tab)}${body}`, track, PEN[track]);
}

/** Consulting and B2B SaaS share the Consulting tab. */
function saasSwitch(on) {
  return `<nav class="switch" aria-label="Consulting or B2B SaaS">
    <a href="#/consult" class="pen-consult" ${on === "consult" ? 'aria-current="page"' : ""}>Consulting</a>
    <a href="#/saas" class="pen-saas" ${on === "saas" ? 'aria-current="page"' : ""}>B2B SaaS</a></nav>`;
}

const SAAS_FIELD = "B2B SaaS benchmarks";

function viewSaas(tab) {
  let body;
  if (tab === "interview") body = interviewHTML("saas");
  else if (tab === "quiz") body = quizLauncher("saas");
  else if (tab === "drill") body = drillLauncher("saas");
  else if (tab === "bench") body = saasBenchHTML();
  else body = `<p class="sub">How subscription software companies grow, sell, price, keep customers and get valued: the metrics boards and investors use, go-to-market, pricing for the AI era, and selling SaaS in India.</p>${libraryHTML("saas")}`;
  show(`${saasSwitch("saas")}<h1>${esc(trackName("saas"))}</h1>${trackTabs("saas", tab)}${body}`, "consult", PEN.saas);
}

function saasBenchHTML() {
  const g = (LIB.numbers || []).find((x) => x.field === SAAS_FIELD);
  if (!g) return `<p class="empty">Benchmarks arrive with the next content update.</p>`;
  const quiz = numberPool(SAAS_FIELD).length;
  return `<p class="sub">The numbers to quote in a SaaS interview: what "good" looks like for growth, retention, payback, margins and valuation. Benchmarks move every year, so say the source and the year.</p>
    ${quiz >= 4 ? `<div class="btnrow"><a class="btn pen" href="#/drill/${enc(`numbers:${SAAS_FIELD}`)}">Quiz me on these (${quiz})</a></div>` : ""}
    <ul class="rows nums" style="margin-top:12px">${g.items.map((i) => `<li><details class="num pen-saas"><summary><span class="num-l">${esc(i.label)}</span><span class="num-v">${esc(i.v)}</span></summary>
      ${i.note ? `<p>${esc(i.note)}</p>` : ""}<p class="small">${esc([i.asof, i.src ? `Source: ${i.src}` : ""].filter(Boolean).join(". "))}</p></details></li>`).join("")}</ul>
    <p class="small" style="margin-top:12px">Checked December 2026. Tap a number for context and its source.</p>`;
}

function viewConsult(tab) {
  let body = "";
  if (tab === "cases") {
    const groups = {};
    for (const c of LIB.cases) (groups[c.cat] = groups[c.cat] || []).push(c);
    body = `<p class="sub">Work each case like the real thing: think before you reveal each step, then rate yourself honestly.</p>` +
      Object.entries(groups).map(([g, list]) => `<h2>${esc(g)}</h2><ul class="rows">${list.map((c) => {
        const r = St.state().cases[c.id];
        const status = r ? ["", "Missed it", "Partly", "Nailed it"][r.r] : `${c.time || 25} min`;
        return `<li><a class="row pen-consult" href="#/case/${enc(c.id)}"><div class="row-t"><span>${esc(c.title)}</span><span class="small">${esc(status)}</span></div><div class="row-m">${esc(c.type || "")}${c.firm ? `, ${esc(c.firm)}` : ""}</div></a></li>`;
      }).join("")}</ul>`).join("");
  } else if (tab === "guess") {
    const keys = Object.keys(GUESS);
    body = `<div class="sheet pen-edge pen-consult">
        <h2 class="mt0">Improvise a guesstimate</h2>
        <p class="sub">${keys.length} templates across cities, markets, operations and AI infrastructure, with randomised assumptions and a worked driver tree each time.</p>
        <a class="btn pen wide" href="#/guess/new">Give me a new one</a>
      </div>
      <h2>Classic guesstimates</h2>
      <ul class="rows">${LIB.guesses.map((g) => {
        const r = St.state().guesses[g.id];
        return `<li><a class="row pen-consult" href="#/guess/${enc(g.id)}"><div class="row-t"><span>${esc(g.title)}</span><span class="small">${r ? `best ${trimNum(r.best, 1)}× off` : ""}</span></div><div class="row-m">${esc(g.type || "")}</div></a></li>`;
      }).join("")}</ul>`;
  } else if (tab === "toolkit") body = libraryHTML("consult");
  else if (tab === "numbers") body = numbersHTML();
  else body = drillLauncher("math");
  show(`${saasSwitch("consult")}<h1>Consulting</h1>${consultTabs(tab)}${body}`, "consult", "pen-consult");
}

// ---------------------------------------------------------------- card detail
function viewCard(id) {
  const c = CARDS.get(id);
  if (!c) return show(`<p class="empty">That card isn't in the library any more.</p>`, "today");
  const st = St.state().cards[id];
  const b = st ? st.b : -1;
  const aka = c.aka.filter((a) => a.toLowerCase() !== shortTerm(c.term).toLowerCase());
  const rel = (c.rel || []).filter((r) => r.id && CARDS.has(r.id)).map((r) => {
    const rc = CARDS.get(r.id);
    return `<a class="chip ${PEN[rc.track]}" href="#/card/${enc(rc.id)}">${esc(shortTerm(rc.term))}</a>`;
  }).join("");
  const status = b < 0 ? "Not studied yet" : `Box ${b} of 5, ${st.d > Date.now() ? `next review in ${dueIn(st.d)}` : "due now"}`;
  const tab = navTab(c.track);
  const qa = isQA(c);
  const back = qa ? `<a href="#/${c.track}/interview">Back to interview questions</a>` : `<a href="${TRACK_HOME[c.track]}">Back to ${esc(trackName(c.track))}</a>`;
  const body = qa ? qaBody(c) : `
      ${aka.length ? `<p class="small">Also called: ${esc(aka.join(", "))}</p>` : ""}
      ${c.inbox ? `<p class="small">From your words${/^\d{4}-\d{2}-\d{2}$/.test(c.added || "") ? `, added ${esc(shortDate(c.added))}` : ""}.</p>` : ""}
      <div class="prose">${md(c.def)}</div>
      ${c.why ? `<h3>Why it matters</h3><div class="prose">${md(c.why)}</div>` : ""}
      ${c.ex ? `<h3>Example</h3><div class="prose">${md(c.ex)}</div>` : ""}
      ${c.f ? `<h3>${fLabel(c)}</h3><div class="formula">${esc(c.f)}</div>` : ""}`;
  show(`<p class="small mt0">${back}</p>
    <article class="sheet pen-edge ${PEN[c.track]}">
      <div class="kicker">${esc(qa ? c.cat.replace(/^Interview: /, "Interview question: ") : c.cat)}</div>
      <h1>${esc(c.term)}</h1>
      ${body}
      ${c.src ? `<p class="small">Source: <a href="${esc(safeUrl(c.src))}" target="_blank" rel="noopener">${esc(c.src.replace(/^https?:\/\/(www\.)?/, "").slice(0, 60))}</a></p>` : ""}
      ${rel ? `<h3>Related</h3><div class="chips">${rel}</div>` : ""}
      ${qa ? `<h3>Your answer</h3><label class="sr-only" for="note-${esc(id)}">Your answer notes</label>
        <textarea id="note-${esc(id)}" class="field" rows="5" data-cardnote="${esc(id)}" placeholder="Write your own version: the situation, what you did and the result. Saved on this device only, and included in exports.">${esc(St.state().notes[id] || "")}</textarea>` : ""}
      <hr class="rule">
      <div class="spread"><span class="small">${status}</span>${tray(b)}</div>
      <div class="rate">
        <button class="btn ghost" data-act="rate" data-card="${esc(id)}" data-g="again">Again<small>${St.nextIntervalLabel(id, "again")}</small></button>
        <button class="btn ghost" data-act="rate" data-card="${esc(id)}" data-g="hard">Hard<small>${St.nextIntervalLabel(id, "hard")}</small></button>
        <button class="btn pen" data-act="rate" data-card="${esc(id)}" data-g="good">Got it<small>${St.nextIntervalLabel(id, "good")}</small></button>
      </div>
      <div class="btnrow"><a class="btn ghost" href="${qa ? askClaudeQA(c) : askClaude(shortTerm(c.term), c.track)}" target="_blank" rel="noopener">${qa ? "Practise this answer with Claude" : "Ask Claude to go deeper"}</a></div>
    </article>`, tab, PEN[c.track]);
}

const fLabel = (c) => (c.track === "soft" ? "The structure" : c.track === "mind" ? "The steps" : "Formula");
const bullets = (text) => String(text || "").split("\n").map((l) => (/^\s*([-•]|\d+[.)])\s/.test(l) ? l : `- ${l}`)).join("\n");
function qaBody(c, notes) {
  return `${c.test ? `<h3>What they're testing</h3><div class="prose">${md(c.test)}</div>` : ""}
    <h3>How to answer</h3><div class="prose">${md(c.def)}</div>
    ${c.ex ? `<h3>Model answer</h3><div class="prose">${md(c.ex)}</div>` : ""}
    ${c.code ? `<pre class="formula code">${esc(c.code)}</pre>` : ""}
    ${c.fu ? `<h3>Likely follow-ups</h3><div class="prose">${md(bullets(c.fu))}</div>` : ""}
    ${c.story ? `<h3>Make it yours</h3><div class="prose">${md(c.story)}</div>` : ""}
    ${notes ? `<h3>Your answer</h3><div class="prose">${md(notes)}</div>` : ""}`;
}
function askClaudeQA(c) {
  const prompt = `I'm preparing for data analyst and business analyst interviews. The question is: "${c.term}". Ask me three short questions about my own experience first, then help me draft a strong answer I can say in under two minutes, and finish with the two follow-ups I'm most likely to get.`;
  return "https://claude.ai/new?q=" + enc(prompt);
}

// ---------------------------------------------------------------- data & business analysis
function viewData(tab) {
  let body = "";
  if (tab === "learn") body = libraryHTML("data");
  else if (tab === "interview") body = interviewHTML("data");
  else if (tab === "quiz") body = quizLauncher("data");
  else body = drillLauncher("data");
  show(`<h1>${esc(trackName("data"))}</h1>${trackTabs("data", tab)}${body}`, "data", PEN.data);
}

const QA_BLURB = {
  data: "questions data and business analyst interviewers ask most,",
  saas: "questions B2B SaaS interviewers ask, for strategy, product, sales and customer success roles,",
};

function interviewHTML(track) {
  const all = qaIds(track);
  const notes = St.state().notes;
  const ms = St.mastery(all);
  const written = all.filter((id) => (notes[id] || "").trim()).length;
  const cats = qaCatsOf(track).map((cat) => {
    const ids = BY_CAT.get(`${track}|${cat}`) || [];
    const rows = ids.map((id) => {
      const c = CARDS.get(id);
      return `<li><a class="row ${PEN[track]}" href="#/card/${enc(id)}"><div class="row-t"><span>${esc(c.term)}</span>${tray(St.boxOf(id))}</div>
        <div class="row-m">${notes[id] ? "Your answer is written" : esc(firstSentence(c.test || c.def, 110))}</div></a></li>`;
    }).join("");
    return `<div class="spread"><h2>${esc(cat.replace(/^Interview: /, ""))}</h2><a class="small" href="#/study/${enc(`cat:${track}:${cat}`)}">Practise these</a></div><ul class="rows">${rows}</ul>`;
  }).join("");
  if (!all.length) return `<p class="empty">Interview questions arrive with the next content update.</p>`;
  return `<div class="sheet pen-edge ${PEN[track]}">
      <h2 class="mt0">Interview practice</h2>
      <p class="sub">${all.length} ${QA_BLURB[track] || "interview questions"} each with what they're testing, how to structure the answer, a model answer and likely follow-ups. Answer out loud, then check. Write your own version in the box on each question; it stays on this device.</p>
      <a class="btn pen wide" href="#/study/${enc(`qa:${track}`)}">Practise 10 questions</a>
      <p class="small" style="margin:10px 0 0">${ms.m} of ${ms.total} answered confidently, ${written} with your own answer written.</p>
    </div>${cats}`;
}

// ---------------------------------------------------------------- your words (drop a word)
const GH_KEY = "psai.gh"; // optional GitHub token for sending from the app: this device only, never exported
const ghToken = () => { try { return localStorage.getItem(GH_KEY) || ""; } catch { return ""; } };
const normTerm = (t) => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const splitTerms = (text) => [...new Map(String(text || "").split(/[\n,;]+/).map((t) => t.replace(/^[-*•\s]+/, "").trim().slice(0, 80))
  .filter((t) => t.length > 1).map((t) => [normTerm(t), t])).values()].slice(0, 20);

/** Cards the refresh made from dropped words, newest first. */
function inboxCards() {
  return [...CARDS.values()].filter((c) => c.inbox).sort((a, b) => String(b.added || "").localeCompare(String(a.added || "")));
}

function wordsSection() {
  const ready = inboxCards().filter((c) => !St.state().cards[c.id]);
  const fresh = St.state().thoughts.list.filter((t) => t.ins && !t.read).length;
  return `<h2>Your words and thoughts</h2><ul class="rows">
    ${ready.length ? `<li><a class="row pen-data" href="#/study/inbox"><div class="row-t"><span>${ready.length} new card${ready.length > 1 ? "s" : ""} from your words</span></div><div class="row-d">${esc(ready.slice(0, 4).map((c) => shortTerm(c.term)).join(", "))}${ready.length > 4 ? " and more" : ""}</div></a></li>` : ""}
    <li><a class="row pen-data" href="#/inbox"><div class="row-t">Drop a word</div><div class="row-d">Heard a term you don't know? Save it, and the next refresh turns it into a card.</div></a></li>
    <li><a class="row pen-ink" href="#/thoughts"><div class="row-t"><span>Thoughts</span>${fresh ? `<span class="small">${fresh} new insight${fresh > 1 ? "s" : ""}</span>` : ""}</div><div class="row-d">Write down a decision, a worry or a topic, and the next refresh thinks it through with you.</div></a></li>
  </ul>`;
}

function wordStatus(item) {
  if (item.id && CARDS.has(item.id)) return `<a class="chip ${PEN[CARDS.get(item.id).track]}" href="#/card/${enc(item.id)}">Already a card</a>`;
  const hit = (INBOX?.items || []).find((x) => normTerm(x.term) === normTerm(item.term) || (x.key && x.key === normTerm(item.term)));
  const card = hit?.id && CARDS.get(hit.id);
  if (hit && card && (hit.status === "added" || hit.status === "existing")) {
    return `<a class="chip ${PEN[card.track]}" href="#/card/${enc(card.id)}">${hit.status === "added" ? "Card ready" : "Already a card"}</a>`;
  }
  if (hit?.status === "added" || hit?.status === "existing") return `<span class="chip static">Ready after the next update</span>`;
  if (hit?.status === "not_found") return `<a class="chip static" href="${askClaude(item.term, item.track === "auto" ? "ai" : item.track)}" target="_blank" rel="noopener">No definition found: ask Claude</a>`;
  if (item.via === "api") return `<span class="chip static">Sent, waiting for the refresh</span>`;
  return `<button class="chip" data-act="inbox-open" data-terms="${esc(item.term)}" data-track="${esc(item.track || "auto")}">Not sent yet? Open GitHub</button>`;
}

function viewInbox() {
  const token = ghToken();
  const mine = St.state().inbox.slice().reverse();
  const seen = new Set(mine.map((x) => normTerm(x.term)));
  const others = (INBOX?.items || []).filter((x) => !seen.has(normTerm(x.term))).slice(0, 30)
    .map((x) => ({ term: x.term, track: x.track, at: (x.at || 0) * 1000, via: "api" }));
  const rows = [...mine, ...others].slice(0, 60).map((it) => `<li class="row word-row"><div><b>${esc(it.term)}</b>
      <div class="row-m">${esc(it.track && it.track !== "auto" ? TRACK_SHORT[it.track] || it.track : "Any track")}${it.at ? `, ${esc(timeAgo(it.at))}` : ""}</div></div>${wordStatus(it)}</li>`).join("");
  const trackOpts = [["auto", "Let the refresh decide"], ["ai", "AI & Agentic"], ["data", "Data & Business Analysis"], ["consult", "Consulting"], ["pm", "PM, Lean & Six Sigma"], ["soft", "Soft Skills"], ["mind", "Mental Strength"], ["mentalist", "Mentalist"], ["saas", "B2B SaaS"]]
    .map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
  show(`<h1>Drop a word</h1>
    <p class="sub">Heard a term in a meeting, a webinar or the news? Save it here. The next refresh looks it up and turns it into a card with a definition, why it matters and a source.</p>
    <section class="sheet pen-edge pen-data">
      <label class="lab mt0" for="inbox-terms">Words or concepts</label>
      <textarea id="inbox-terms" class="field" rows="3" placeholder="One per line, or separated by commas: data mesh, Agentforce, zero-party data"></textarea>
      <label class="lab" for="inbox-track">Track</label>
      <select id="inbox-track" class="field">${trackOpts}</select>
      <label class="lab" for="inbox-note">Where did you hear it? (optional)</label>
      <input id="inbox-note" class="field" maxlength="200" placeholder="A Fabric webinar, an interview at a bank" autocomplete="off">
      <div class="btnrow"><button class="btn pen wide" data-act="inbox-send">Save for the next refresh</button></div>
      <p class="small" style="margin:10px 0 0">${token ? "Sends straight to the app's GitHub repository; cards usually arrive within a few minutes."
        : "Opens GitHub with your words filled in: tap <b>Submit new issue</b> there. To send without leaving the app, add a token at the bottom of this page."}</p>
    </section>
    <div class="spread"><h2>Your words</h2><button class="btn sm ghost" data-act="inbox-check">Check for new cards</button></div>
    ${rows ? `<ul class="rows">${rows}</ul>` : `<p class="sub">Nothing yet. Words you save appear here with their status.</p>`}
    <details class="bk"><summary>Send without leaving the app</summary>
      <p class="small">On GitHub, create a fine-grained personal access token for the Project_Strategy_AI repository only, with <b>Issues</b> set to Read and write, then paste it here. It's stored on this device only and isn't included in exports or backups.</p>
      <p class="small"><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Create a token on GitHub</a></p>
      ${token ? `<p class="small">A token is saved on this device.</p>` : `<label class="lab" for="inbox-token">Token</label><input id="inbox-token" class="field" type="password" autocomplete="off" placeholder="github_pat_…">`}
      <div class="btnrow">${token ? `<button class="btn ghost" data-act="inbox-token-clear">Remove token</button>` : `<button class="btn ghost" data-act="inbox-token-save">Save token</button>`}</div>
    </details>`, "today", "pen-data");
}

function issueText(terms, track, note) {
  const title = `Inbox: ${terms.join(", ")}`.slice(0, 120);
  const body = ["<!-- psai-inbox -->", `Track: ${track}`, ...(note ? [`Note: ${note}`] : []), "", ...terms.map((t) => `- ${t}`)].join("\n");
  return { title, body };
}

function openIssueForm(terms, track, note) {
  const { title, body } = issueText(terms, track, note);
  const url = `${REPO}/issues/new?title=${enc(title)}&body=${enc(body)}`;
  try { navigator.clipboard?.writeText(terms.join(", ")).catch(() => {}); } catch { /* clipboard unavailable */ }
  const app = android();
  if (app) app.bridge.openExternal(url);
  else window.open(url, "_blank", "noopener");
  toast("GitHub opens with your words filled in: tap Submit new issue", 5000);
}

async function sendInbox() {
  const all = splitTerms(document.getElementById("inbox-terms")?.value);
  if (!all.length) { toast("Type at least one word"); return; }
  const track = document.getElementById("inbox-track")?.value || "auto";
  const note = (document.getElementById("inbox-note")?.value || "").trim().slice(0, 200);
  const at = Date.now();
  // words that are already cards don't need a trip to GitHub
  const known = all.filter((t) => NAMES.has(normTerm(t)));
  const terms = all.filter((t) => !NAMES.has(normTerm(t)));
  if (known.length) St.addInbox(known.map((term) => ({ term, track, note, at, id: NAMES.get(normTerm(term)) })));
  if (!terms.length) {
    toast(`Already in the app: ${known.join(", ")}`, 4000);
    render();
    return;
  }
  const token = ghToken();
  if (!token) {
    St.addInbox(terms.map((term) => ({ term, track, note, at, via: "link" })));
    openIssueForm(terms, track, note);
    render();
    return;
  }
  const btn = $view.querySelector('[data-act="inbox-send"]');
  if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
  const { title, body } = issueText(terms, track, note);
  let issue = null, problem = "";
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO_SLUG}/issues`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
      body: JSON.stringify({ title, body }),
    });
    if (r.ok) issue = (await r.json()).number;
    else problem = r.status === 401 || r.status === 403 ? "GitHub didn't accept the token. Check it at the bottom of this page." : `GitHub answered ${r.status}.`;
  } catch { problem = "Couldn't reach GitHub."; }
  St.addInbox(terms.map((term) => ({ term, track, note, at, via: issue ? "api" : "link", issue })));
  render();
  if (issue) toast(`Sent ${terms.length} word${terms.length > 1 ? "s" : ""}. Cards usually arrive within a few minutes.`, 4000);
  else toast(`${problem} Your words are saved here: tap Open GitHub next to them to send them.`, 6000);
}

async function checkInbox(btn) {
  if (btn) { btn.disabled = true; btn.textContent = "Checking…"; }
  try {
    const [lib, inbox] = await Promise.all([fetchJSON("data/library.json"), fetchJSON("data/inbox.json").catch(() => INBOX)]);
    LIB = lib;
    INBOX = inbox;
    indexLibrary();
    toast(inboxCards().length ? "Up to date" : "No new cards yet");
  } catch { toast("Couldn't check right now: try again when you're online"); }
  render();
}

// ---------------------------------------------------------------- study (flashcards)
// ---------------------------------------------------------------- soft skills
const SLOT_AREAS = [["conversation"], ["listening", "speaking"], ["presence", "mindset", "relationships"]];
const REPS_TO_CLIMB = 5;
const dayNum = (day) => Math.round(Date.parse(`${day}T12:00:00Z`) / 86400000);
const areaName = (a) => LIB.practice?.areas?.[a] || a;
const cardChip = (id) => { const c = CARDS.get(id); return c ? `<a class="chip ${PEN[c.track]}" href="#/card/${enc(c.id)}">${esc(shortTerm(c.term))}</a>` : ""; };
const relChips = (rel) => (rel || []).filter((r) => r.id && CARDS.has(r.id)).map((r) => cardChip(r.id)).join("");

function viewSoft(tab) {
  let body;
  if (tab === "guides") body = guidesHTML();
  else if (tab === "practice") body = practiceHTML();
  else if (tab === "learn") body = libraryHTML("soft");
  else body = quizLauncher("soft");
  show(`${growthSwitch("soft")}<h1>${esc(trackName("soft"))}</h1>${trackTabs("soft", tab)}${body}`, "soft", PEN.soft);
}

function guidesHTML() {
  const read = St.state().guides;
  const [lead, ...rest] = LIB.guides || [];
  if (!lead) return `<p class="empty">Guides arrive with the next content update.</p>`;
  const row = (g) => `<li><a class="row pen-soft" href="#/guide/${enc(g.id)}"><div class="row-t"><span>${esc(g.title)}</span>${read[g.id] ? '<span class="small">Read</span>' : ""}</div><div class="row-d">${esc(g.blurb)}</div></a></li>`;
  return `<a class="sheet pen-edge pen-soft lead-guide" href="#/guide/${enc(lead.id)}">
      <span class="kicker">Start here${read[lead.id] ? ", read" : ""}</span>
      <span class="lead-t">${esc(lead.title)}</span>
      <span class="lead-d">${esc(lead.blurb)}</span>
      <ol class="route">${lead.steps.map((st) => `<li>${esc(st.title)}</li>`).join("")}</ol>
      <span class="btn pen">Read the guide</span>
    </a>
    <h2>More guides</h2>
    <ul class="rows">${rest.map(row).join("")}</ul>
    <p class="small" style="margin-top:12px">Every guide ends with a role-play: Claude plays the other person, then coaches you on the steps.</p>`;
}

function rolePlay(g) {
  const steps = g.steps.map((st) => st.title).join("; ");
  const p = `Let's role-play so I can practise "${g.title}". The scene: ${g.play} Stay in character and keep each reply short and realistic (one to three sentences), the way a real person talks, and don't make it too easy for me. After about ten exchanges, or as soon as I type "feedback", step out of the role and coach me against these steps: ${steps}. Tell me what I did well, the one change that would help most, and a stronger version of one of my lines. Start the scene now with your first line.`;
  return "https://claude.ai/new?q=" + enc(p);
}

function guidePart(p) {
  return `${p.goal ? `<p class="goal">${inline(p.goal)}</p>` : ""}
    ${p.do ? `<div class="prose">${md(p.do)}</div>` : ""}
    ${p.say ? `<div class="say"><div class="say-h">Try saying</div>${md(p.say)}</div>` : ""}
    ${p.avoid ? `<p class="avoid"><b>Avoid:</b> ${inline(p.avoid)}</p>` : ""}
    ${p.why ? `<p class="why"><b>Why it works:</b> ${inline(p.why)}</p>` : ""}`;
}

function viewGuide(id) {
  const g = (LIB.guides || []).find((x) => x.id === id);
  if (!g) return show(`<p class="empty">That guide isn't in the library any more. <a href="#/soft/guides">See all guides</a></p>`, "soft", PEN.soft);
  const read = !!St.state().guides[id];
  const done = new Set(St.state().practice.log[dayKey()] || []);
  const reps = (LIB.practice?.items || []).filter((p) => p.guide === id);
  const rel = relChips(g.rel);
  show(`<p class="small mt0"><a href="#/soft/guides">All guides</a></p>
    <article class="sheet pen-edge pen-soft guide">
      <div class="kicker">Guide${g.time ? `, ${esc(g.time)}` : ""}</div>
      <h1>${esc(g.title)}</h1>
      <p class="sub">${esc(g.blurb)}</p>
      <p class="small"><b>Use it for:</b> ${esc(g.for)}</p>
      <ol class="steps">${g.steps.map((st) => `<li><h3>${esc(st.title)}</h3>${guidePart(st)}</li>`).join("")}</ol>
      ${g.kits.map((k) => `<aside class="kit"><h3>${esc(k.title)}</h3>${guidePart(k)}</aside>`).join("")}
      <h2>Practise it</h2>
      <p class="small">Claude plays the other person. Type "feedback" at any point to be coached on these steps.</p>
      <div class="btnrow"><a class="btn pen" href="${rolePlay(g)}" target="_blank" rel="noopener">Role-play it with Claude</a>
        <button class="btn ghost pen" data-act="guide-read" data-guide="${esc(id)}" ${read ? "disabled" : ""}>${read ? "Read" : "Mark as read, +15 XP"}</button></div>
      ${reps.length ? `<h3>Real-world reps</h3><ul class="reps">${reps.map((p) => repHTML(p, { done: done.has(p.id), inGuide: true })).join("")}</ul>` : ""}
      ${rel ? `<h3>The tips behind it</h3><div class="chips">${rel}</div>` : ""}
    </article>`, "soft", PEN.soft);
}

/** Candidate practices for a slot: 0 = conversation at your rung, 1 = listening or speaking, 2 = presence, mindset or relationships. */
function practicePool(slot, day, all = false) {
  const P = LIB.practice;
  if (!P) return [];
  const level = St.state().practice.level;
  const cap = level <= 2 ? 1 : level <= 4 ? 2 : 3;
  const areas = all ? SLOT_AREAS[slot] : [SLOT_AREAS[slot][dayNum(day) % SLOT_AREAS[slot].length]];
  const items = P.items.filter((i) => areas.includes(i.area) && (slot === 0 ? i.lvl === level : i.lvl <= cap));
  return shuffle(items, rngFrom(`practice-${day}-${slot}-${level}`));
}

/** Today's three practices. Chosen once per day, then kept until you swap one. */
function practiceToday(day = dayKey()) {
  if (!LIB.practice) return [];
  let ids = St.state().practice.picks[day];
  if (!ids || ids.length !== 3 || !ids.every((id) => PRACTICE.has(id))) {
    ids = [0, 1, 2].map((slot) => practicePool(slot, day)[0]?.id).filter(Boolean);
    St.setPracticePicks(day, ids);
  }
  return ids.map((id) => PRACTICE.get(id));
}

function swapPractice(slot) {
  const day = dayKey();
  const ids = practiceToday(day).map((p) => p.id);
  const pool = practicePool(slot, day, true).filter((p) => p.id === ids[slot] || !ids.includes(p.id));
  const next = pool[(pool.findIndex((p) => p.id === ids[slot]) + 1) % pool.length];
  if (!next || next.id === ids[slot]) return toast("Nothing else to swap in at this level yet");
  ids[slot] = next.id;
  St.setPracticePicks(day, ids);
  render();
}

function climb(dir) {
  const P = St.state().practice;
  const lad = LIB.practice.ladder;
  const to = P.level + dir;
  if (to < 1 || to > lad.length) return;
  St.setLadder(to);
  const day = dayKey();
  const ids = (P.picks[day] || []).slice();
  if (ids.length && !(P.log[day] || []).includes(ids[0])) {
    const first = practicePool(0, day)[0];
    if (first) { ids[0] = first.id; St.setPracticePicks(day, ids); }
  }
  toast(dir > 0 ? `Rung ${to}: ${lad[to - 1].name}` : `Back to rung ${to}. Climb again when it feels easy.`);
  render();
}

function repHTML(p, { slot = -1, done = false, inGuide = false } = {}) {
  const guide = !inGuide && p.guide ? (LIB.guides || []).find((g) => g.id === p.guide) : null;
  const links = `${guide ? `<a class="chip pen-soft" href="#/guide/${enc(guide.id)}">Guide: ${esc(guide.title)}</a>` : ""}${relChips(p.rel)}`;
  return `<li class="rep${done ? " done" : ""}">
    <div class="spread"><span class="kicker">${esc(areaName(p.area))}${p.area === "conversation" ? `, rung ${p.lvl}` : ""}</span><span class="small">${esc(p.time || "")}</span></div>
    <h3>${esc(p.title)}</h3>
    <div class="prose">${md(p.do)}</div>
    ${p.tip ? `<p class="tip"><b>Try:</b> ${inline(p.tip)}</p>` : ""}
    ${p.why || links ? `<details><summary>Why it works</summary>${p.why ? `<p class="why">${inline(p.why)}</p>` : ""}${links ? `<div class="chips">${links}</div>` : ""}</details>` : ""}
    <div class="btnrow">
      ${p.kind === "speak" ? `<a class="btn ghost pen sm" href="#/speak">Get a topic and a timer</a>` : ""}
      <button class="btn ${done ? "ghost" : "pen"} sm" data-act="practice-done" data-id="${esc(p.id)}" ${done ? "disabled" : ""}>${done ? "Done today" : "Done it, +10 XP"}</button>
      ${slot >= 0 && !done ? `<button class="btn ghost sm" data-act="practice-swap" data-slot="${slot}">Swap for another</button>` : ""}
    </div>
  </li>`;
}

function practiceHTML() {
  if (!LIB.practice) return `<p class="empty">Daily practice arrives with the next content update.</p>`;
  const P = St.state().practice;
  const day = dayKey();
  const picks = practiceToday(day);
  const done = new Set(P.log[day] || []);
  const lad = LIB.practice.ladder;
  const rung = lad[P.level - 1];
  const reps = P.reps[P.level] || 0;
  const ready = reps >= REPS_TO_CLIMB && P.level < lad.length;
  const cls = (n) => (n < P.level ? "got" : n === P.level ? "now" : "");
  const week = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6)).map((d) => {
    const n = (P.log[d] || []).length;
    const wd = new Date(`${d}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short" });
    return `<li class="${d === day ? "today" : ""}" aria-label="${wd}: ${n} rep${n === 1 ? "" : "s"}"><span class="dots" aria-hidden="true">${[0, 1, 2].map((k) => `<i class="${n > k ? "on" : ""}"></i>`).join("")}</span><span aria-hidden="true">${wd.slice(0, 2)}</span></li>`;
  }).join("");
  const past = Object.keys(P.notes).filter((d) => d !== day).sort().reverse().slice(0, 14);
  return `<section class="sheet pen-edge pen-soft">
      <div class="spread"><span class="kicker">Conversation ladder</span><span class="small">Rung ${P.level} of ${lad.length}</span></div>
      <ol class="rungs" aria-hidden="true">${lad.map((r) => `<li class="${cls(r.lvl)}"></li>`).join("")}</ol>
      <h3>${esc(rung.name)}</h3>
      <p class="sub">${esc(rung.do)}</p>
      <p class="small">${Math.min(reps, REPS_TO_CLIMB)} of ${REPS_TO_CLIMB} conversation reps at this rung.${ready ? " You're ready for the next one." : ""}</p>
      <div class="btnrow">
        ${P.level < lad.length ? `<button class="btn ${ready ? "pen" : "ghost pen"} sm" data-act="ladder-up">Move up a rung</button>` : ""}
        ${P.level > 1 ? `<button class="btn ghost sm" data-act="ladder-down">Step down</button>` : ""}
      </div>
      <details class="bk"><summary>All ${lad.length} rungs</summary><ol class="ladder">${lad.map((r) => `<li class="${cls(r.lvl)}"><span>${r.lvl}. ${esc(r.name)}: ${esc(r.do)}</span></li>`).join("")}</ol></details>
    </section>
    <h2>Today's three</h2>
    <p class="sub">Small real-world reps. Do them any time today, then tick them off.</p>
    <ul class="reps">${picks.map((p, i) => repHTML(p, { slot: i, done: done.has(p.id) })).join("")}</ul>
    <h2>This week</h2>
    <ul class="week">${week}</ul>
    <ul class="rows" style="margin-top:16px"><li><a class="row pen-soft" href="#/speak"><div class="row-t">Speak for 60 seconds</div><div class="row-d">A random topic and a timer, to practise answering on the spot.</div></a></li></ul>
    <h2>Evening reflection</h2>
    <label class="lab" for="reflect">What went well? What will you try tomorrow? What did you learn about someone?</label>
    <textarea id="reflect" class="field" rows="4" data-reflect="${day}" placeholder="Three lines are enough. Saved on this device only, and included in exports.">${esc(P.notes[day] || "")}</textarea>
    ${past.length ? `<details class="bk"><summary>Past reflections (${past.length})</summary>${past.map((d) => `<div class="refl"><div class="small">${esc(shortDate(d))}</div><div class="prose">${md(P.notes[d])}</div></div>`).join("")}</details>` : ""}`;
}

function practiceSection() {
  if (!LIB.practice) return "";
  const P = St.state().practice;
  const picks = practiceToday();
  const done = new Set(P.log[dayKey()] || []);
  const n = picks.filter((p) => done.has(p.id)).length;
  const lead = LIB.guides?.[0];
  return `<h2>Soft-skills practice</h2>
    <section class="sheet pen-edge pen-soft">
      <div class="spread"><span class="kicker">Rung ${P.level}: ${esc(LIB.practice.ladder[P.level - 1].name)}</span><span class="small">${n} of ${picks.length} done today</span></div>
      <ul class="mini-reps">${picks.map((p) => {
        const d = done.has(p.id);
        return `<li class="${d ? "done" : ""}"><a href="#/soft/practice">${esc(p.title)}</a><button class="btn ${d ? "ghost" : "ghost pen"} sm" data-act="practice-done" data-id="${esc(p.id)}" aria-label="Mark ${esc(p.title)} as done" ${d ? "disabled" : ""}>${d ? "Done" : "Done it"}</button></li>`;
      }).join("")}</ul>
      <p class="small" style="margin:8px 0 0"><a href="#/soft/practice">How to do each one</a>${lead ? `, or read <a href="#/guide/${enc(lead.id)}">${esc(lead.title.toLowerCase())}</a>` : ""}.</p>
    </section>`;
}

function markPracticeDone(id) {
  const p = PRACTICE.get(id);
  if (!p) return;
  const P = St.state().practice;
  if (!St.practiceDone(p.id, p)) return toast("Already done today");
  const reps = P.reps[P.level] || 0;
  if (p.area === "conversation" && p.lvl === P.level && reps === REPS_TO_CLIMB && P.level < LIB.practice.ladder.length) {
    toast(`That's ${REPS_TO_CLIMB} reps at this rung. Move up when you're ready.`, 3600);
  }
  render();
}

function viewSpeak() {
  const prompts = LIB.practice?.prompts || [];
  if (!prompts.length) return show(`<p class="empty">Speaking topics arrive with the next content update.</p>`, "soft", PEN.soft);
  if (UI.speak < 0 || UI.speak >= prompts.length) UI.speak = Math.floor(Math.random() * prompts.length);
  show(`<p class="small mt0"><a href="#/soft/practice">Daily practice</a></p>
    <h1>Speak for 60 seconds</h1>
    <section class="sheet pen-edge pen-soft speak">
      <div class="kicker">Your topic</div>
      <p class="topic">${esc(prompts[UI.speak])}</p>
      <p class="small">Take five seconds. For an opinion, use PREP: point, reason, example, point. For a story or an update, use past, present, future.</p>
      <div class="clock" id="speak-clock" role="timer" aria-live="off">1:00</div>
      <div class="btnrow"><button class="btn pen" id="speak-go" data-act="speak-start">Start the timer</button><button class="btn ghost" data-act="speak-new">New topic</button></div>
      <p class="small" id="speak-msg" aria-live="polite">Record yourself with your phone's voice recorder, then play it back once.</p>
    </section>
    <h2>When you play it back</h2>
    <div class="prose"><ul>
      <li>Was your first sentence your point?</li>
      <li>Did you pause instead of saying "um"?</li>
      <li>Did you give one specific example?</li>
      <li>Did you finish cleanly, or trail off?</li>
    </ul></div>`, "soft", PEN.soft);
}

function startSpeak() {
  clearInterval(TICK);
  const end = Date.now() + 60000;
  const clock = document.getElementById("speak-clock");
  const go = document.getElementById("speak-go");
  if (!clock || !go) return;
  go.textContent = "Stop";
  go.dataset.act = "speak-stop";
  clock.classList.remove("over");
  document.getElementById("speak-msg").textContent = "Go. Start with your point.";
  const tick = () => {
    const left = Math.max(0, end - Date.now());
    clock.textContent = mmss(Math.ceil(left / 1000));
    if (left <= 0) stopSpeak(true);
  };
  tick();
  TICK = setInterval(tick, 250);
}

function stopSpeak(full) {
  clearInterval(TICK);
  TICK = null;
  const go = document.getElementById("speak-go");
  const msg = document.getElementById("speak-msg");
  if (!go || !msg) return;
  go.textContent = "Go again";
  go.dataset.act = "speak-start";
  if (full) { document.getElementById("speak-clock").classList.add("over"); St.markDrill("speak"); }
  const p = [...PRACTICE.values()].find((x) => x.kind === "speak");
  const logged = p && (St.state().practice.log[dayKey()] || []).includes(p.id);
  msg.innerHTML = `${full ? "Time. " : "Stopped. "}Play your recording back once and pick one thing to improve.${p && !logged ? ` <button class="btn pen sm" data-act="speak-log">Log it, +10 XP</button>` : ""}`;
}

// ---------------------------------------------------------------- speak mode (interview answers out loud)
const SPQ = new Map(); // id -> Speak mode question
const SP_SET_NAME = { fit: "Fit and motivation", story: "Behavioural (STAR)", case: "Case openers", domain: "Insurance and operations", firm: "Firm-specific" };
const SBC_KEY = "psai.sbc"; // the story bank's unlock code: this device only, never exported
const SB_KEY = "psai.sb"; // the story bank as last opened, so it works offline: this device only, never exported
const SB_URL = "data/stories.sealed.json"; // sealed in the private repository, opened here with the code
const SB_TTL = 6 * 3600000;
const SRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
let SB = null; // { at, data }
let SPX = null; // the take in progress: { qid, secs, t0, run, text, res, att, at, rated, rec, dictOn, base, fin, noDict }

const sbCode = () => { try { return localStorage.getItem(SBC_KEY) || ""; } catch { return ""; } };
function sbCached() {
  if (SB) return SB;
  try { SB = JSON.parse(localStorage.getItem(SB_KEY) || "null"); } catch { SB = null; }
  return SB;
}
const sbData = () => sbCached()?.data || null;

async function sbLoad(code = sbCode()) {
  if (!Sp.normCode(code)) throw new Error("Paste your unlock code first.");
  let sealed;
  try { sealed = await fetchJSON(SB_URL); } catch { throw new Error("Couldn't load the story bank. Check your connection and try again."); }
  let data;
  try { data = await Sp.openBank(code, sealed); } catch { throw new Error("That code doesn't open the story bank. Copy it again from your Claude chat."); }
  if (!Array.isArray(data?.stories)) throw new Error("That file isn't a story bank.");
  SB = { at: Date.now(), data };
  try { localStorage.setItem(SB_KEY, JSON.stringify(SB)); } catch { /* storage full: keep it for this session */ }
  return SB;
}
/** Refresh a stale story bank in the background; redraw list screens only, never a take in progress. */
function sbRefresh() {
  const c = sbCached();
  if (!sbCode() || (c && Date.now() - c.at < SB_TTL)) return;
  sbLoad().then(() => { if (/^#\/(interview|story\/)/.test(location.hash)) render(); }).catch(() => { /* offline: keep the copy already here */ });
}
async function sbSave() {
  const code = (document.getElementById("sb-code")?.value || "").trim() || sbCode();
  const msg = document.getElementById("sb-msg");
  if (!Sp.normCode(code)) { if (msg) msg.textContent = "Paste your unlock code first."; return; }
  if (msg) msg.textContent = "Unlocking…";
  try {
    await sbLoad(code);
    try { localStorage.setItem(SBC_KEY, code); } catch { /* storage blocked */ }
    toast(`Story bank unlocked: ${sbData().stories.length} stories`);
    render();
  } catch (err) { if (msg) msg.textContent = err.message; }
}
function sbForget() {
  try { localStorage.removeItem(SBC_KEY); localStorage.removeItem(SB_KEY); } catch { /* storage blocked */ }
  SB = null;
  toast("Story bank locked and removed from this device");
  render();
}

const spQs = () => LIB.speak?.questions || [];
const spStats = () => St.state().speak.q;
const spFirm = () => St.state().speak.firm || "";
const spNext = (skip = "") => Sp.nextQuestion(spQs(), spStats(), { firm: spFirm() }, skip);
const spDue = () => spQs().filter((q) => { const st = spStats()[q.id]; return st?.due && st.due <= Date.now() && (!q.firm || q.firm === spFirm()); }).length;
const shortQ = (t, n = 64) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t);
const mineFor = (q) => sbData()?.answers?.[q.id.replace(/^s:/, "")] || null;
function spStatus(q) {
  const st = spStats()[q.id];
  if (!st) return q.core ? "Start here" : "New";
  if (st.due && st.due <= Date.now()) return "Due";
  return `best ${st.best}`;
}

function consultTabs(tab) {
  const tabs = [["interview", "Interview", "#/interview"], ["cases", "Cases"], ["guess", "Guesstimates"], ["numbers", "Numbers"], ["toolkit", "Toolkit"], ["math", "Case maths"]];
  return `<nav class="tabs pen-consult" aria-label="Consulting sections">${tabs.map(([k, l, href]) => `<a href="${href || `#/consult/${k}`}" ${k === tab ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
}

function speakSection() {
  if (!spQs().length) return "";
  const q = spNext();
  const n = St.state().speak.att.length, due = spDue();
  return `<section class="sheet pen-edge pen-consult sp-today">
      <div class="spread"><h2 class="mt0">Speak mode</h2><span class="small">${due ? `${due} due · ` : ""}${n} answered</span></div>
      <p class="sub">Big 4 interview practice: answer out loud against the clock, get an instant delivery check, then a score from Claude.</p>
      ${q ? `<a class="btn pen wide" href="#/iq/${enc(q.id)}">Practise: ${esc(shortQ(q.q, 46))}</a>` : ""}
      <p class="small" style="margin:8px 0 0"><a href="#/interview">All questions</a> · <a href="#/interview/stories">Your stories</a></p>
    </section>`;
}

function viewInterview(tab) {
  sbRefresh();
  const views = [["practise", "Practise"], ["stories", "Your stories"], ["history", "History"]];
  const body = tab === "stories" ? storiesHTML() : tab === "history" ? historyHTML() : practiseHTML();
  show(`${saasSwitch("consult")}<h1>Consulting</h1>${consultTabs("interview")}
    <div class="chips sp-views">${views.map(([k, l]) => `<a class="chip pen-consult" href="#/interview/${k}" aria-current="${k === tab}">${l}</a>`).join("")}</div>
    ${body}`, "consult", "pen-consult");
}

function practiseHTML() {
  const qs = spQs();
  if (!qs.length) return `<p class="empty">Interview questions arrive with the next content update.</p>`;
  const s = St.state().speak;
  const q = spNext();
  const recent = s.att.slice(0, 10);
  const avg = recent.length ? Math.round(recent.reduce((a, x) => a + (x.score || 0), 0) / recent.length) : "–";
  const firm = spFirm();
  const sets = (LIB.speak.sets || []).map((set) => {
    let list = qs.filter((x) => x.set === set.id);
    if (set.id === "firm" && firm) list = list.filter((x) => x.firm === firm);
    if (!list.length) return "";
    return `<h2>${esc(set.name)}</h2><ul class="rows">${list.map((x) => {
      const st = s.q[x.id];
      return `<li><a class="row pen-consult" href="#/iq/${enc(x.id)}"><div class="row-t"><span>${esc(x.q)}</span><span class="small">${esc(spStatus(x))}</span></div>
        <div class="row-m">${x.firm ? `${Sp.FIRMS[x.firm]} · ` : ""}aim for ${Sp.mmss(x.secs)}${st ? ` · ${st.n} ${st.n === 1 ? "try" : "tries"}` : ""}</div></a></li>`;
    }).join("")}</ul>`;
  }).join("");
  return `<section class="sheet pen-edge pen-consult">
      <h2 class="mt0">Speak mode</h2>
      <p class="sub">Answer interview questions out loud against the clock. You get an instant delivery check, then one tap sends the answer to Claude to score the content and write a stronger version. Questions you struggle with come back first.</p>
      <div class="kicker">Interviewing with</div>
      <div class="chips" role="group" aria-label="Interviewing with">${[["", "Any firm"], ...Object.entries(Sp.FIRMS)].map(([k, l]) =>
        `<button class="chip pen-consult" data-act="sp-firm" data-f="${k}" aria-pressed="${firm === k}">${l}</button>`).join("")}</div>
      ${q ? `<a class="btn pen wide" style="margin-top:12px" href="#/iq/${enc(q.id)}">Practise now</a><p class="small" style="margin:8px 0 0">Next up: ${esc(shortQ(q.q, 80))}</p>` : ""}
      <div class="stats"><div class="stat"><div class="v">${s.att.length}</div><div class="k">answered</div></div>
        <div class="stat"><div class="v">${avg}</div><div class="k">delivery, last 10</div></div>
        <div class="stat"><div class="v">${spDue()}</div><div class="k">due again</div></div></div>
    </section>
    ${sbData() ? "" : `<p class="small" style="margin-top:10px"><a href="#/interview/stories">Unlock your story bank</a> to see your own stories and answer outlines next to each question.</p>`}
    ${sets}`;
}

function connectHTML(hasCode) {
  return `<section class="sheet pen-edge pen-consult">
      <h2 class="mt0">Unlock your story bank</h2>
      <p class="sub">Your stories and answer outlines are in this app, sealed: this repository is public, so only your unlock code opens them. Paste the code from your Claude chat once and they open on this device and stay here.</p>
      <label class="small" for="sb-code">Unlock code</label>
      <input class="field sp-code" id="sb-code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX">
      <div class="btnrow"><button class="btn pen" data-act="sb-save">Unlock</button></div>
      <p class="small" id="sb-msg" aria-live="polite">${hasCode ? "Your code is saved but the stories haven't opened yet. Tap Unlock to try again." : "The code is kept only on this device and is never included in exports."}</p>
    </section>`;
}

function storiesHTML() {
  const d = sbData();
  if (!sbCode() || !d) return connectHTML(!!sbCode());
  const rows = d.stories.map((s) => `<li><a class="row pen-consult" href="#/story/${enc(s.id)}"><div class="row-t"><span>${esc(s.title)}</span></div>
      <div class="row-d">${esc(s.hook || "")}</div><div class="row-m">${esc((s.tags || []).join(", "))}</div></a></li>`).join("");
  const nums = (d.numbers || []).map((n) => `<span class="chip static">${esc(n)}</span>`).join("");
  return `<p class="sub">${d.stories.length} stories from your record, told STAR-style, each with a 60-second version. They also appear next to the questions they answer.</p>
    <ul class="rows">${rows}</ul>
    ${nums ? `<h2>Numbers to know cold</h2><div class="chips">${nums}</div>` : ""}
    ${(d.notes || []).length ? `<h2>Before the interview</h2><div class="prose"><ul>${d.notes.map((n) => `<li>${inline(n)}</li>`).join("")}</ul></div>` : ""}
    <details class="bk"><summary>Story bank settings</summary>
      <p class="small">Opened ${timeAgo(sbCached().at / 1000)}${d.updated ? `, last edited ${esc(d.updated)}` : ""}. It stays on this device, refreshes when the stories change, and isn't included in exports.</p>
      <div class="btnrow"><button class="btn ghost pen sm" data-act="sb-reload">Refresh now</button><button class="btn ghost sm" data-act="sb-forget">Lock and remove</button></div>
    </details>`;
}

function historyHTML() {
  const s = St.state().speak;
  if (!s.att.length) return `<p class="empty">Nothing yet. <a href="#/interview">Answer your first question</a> and it shows up here.</p>`;
  const latest = new Map();
  for (const a of s.att) if (!latest.has(a.q)) latest.set(a.q, a);
  const weak = [...latest.values()].filter((a) => SPQ.has(a.q) && (a.r === 1 || (!a.r && a.score < 60))).slice(0, 6);
  const RATE = ["", "Needs work", "OK", "Nailed it"];
  const when = (at) => new Date(at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const rows = s.att.slice(0, 40).map((a) => {
    const q = SPQ.get(a.q);
    return `<details class="rec sp-att"><summary><span>${esc(shortQ(q?.q || "A question no longer in the app", 72))}</span> <b>${a.score}</b></summary>
      <p class="small">${when(a.at)} · ${a.est ? "about " : ""}${Sp.mmss(a.secs)} · ${a.words} words${a.r ? ` · ${RATE[a.r]}` : ""}</p>
      <p class="sp-transcript">${esc(a.text)}</p>
      ${q ? `<a class="btn ghost pen sm" href="#/iq/${enc(q.id)}">Answer it again</a>` : ""}
    </details>`;
  }).join("");
  return `${weak.length ? `<h2>Weak spots</h2><ul class="rows">${weak.map((a) => `<li><a class="row pen-consult" href="#/iq/${enc(a.q)}"><div class="row-t"><span>${esc(SPQ.get(a.q).q)}</span><span class="small">${a.score}</span></div><div class="row-m">${a.r === 1 ? "You marked it needs work" : "Low delivery score"}</div></a></li>`).join("")}</ul>` : ""}
    <h2>Your answers</h2>${rows}
    <p class="small" style="margin-top:10px">Your last ${Math.min(s.att.length, 150)} answers are kept on this device with the rest of your progress.</p>`;
}

function viewSpeakQ(id) {
  const q = SPQ.get(id);
  if (!q) return show(`<p class="empty">That question isn't in the library any more. <a href="#/interview">Back to Speak mode</a></p>`, "consult", "pen-consult");
  if (!SPX || SPX.qid !== id) { dictStop(); SPX = { qid: id, secs: 0, t0: 0, run: false, text: "", res: null, att: null, rated: false }; }
  sbRefresh();
  const mine = mineFor(q);
  const stories = Sp.storiesFor(q, sbData());
  const st = spStats()[id];
  const more = (title, html) => `<details class="sp-more"><summary>${title}</summary><div class="prose">${html}</div></details>`;
  const storyList = stories.map((s) => `<p><a href="#/story/${enc(s.id)}"><b>${esc(s.title)}</b></a><br>${inline(s.hook || "")}</p>`).join("");
  show(`<p class="small mt0"><a href="#/interview">Speak mode</a> · ${esc(SP_SET_NAME[q.set] || "")}${q.firm ? ` · ${Sp.FIRMS[q.firm]}` : ""}${st ? ` · ${st.n} ${st.n === 1 ? "try" : "tries"}, best ${st.best}` : ""}</p>
    <section class="sheet pen-edge pen-consult sp-q">
      <div class="kicker">Answer out loud · aim for ${Sp.mmss(q.secs)}</div>
      <p class="topic">${esc(q.q)}</p>
      ${more("What they're testing", md(q.test))}
      ${more("How to shape it", md(bullets(q.shape)))}
      ${mine ? more("Your outline", md(mine.text || "") + (mine.note ? `<p class="small">${inline(mine.note)}</p>` : "")) : ""}
      ${storyList ? more("Your stories for this", storyList) : q.set === "story" && !sbData() ? `<p class="small sp-hint"><a href="#/interview/stories">Unlock your story bank</a> to see your matching stories here.</p>` : ""}
      ${q.link ? `<p class="small sp-hint"><a href="${esc(q.link)}">Work a full case first</a></p>` : ""}
      <div class="clock" id="sp-clock" role="timer" aria-live="off">${Sp.mmss(SPX.secs)}</div>
      <div class="btnrow"><button class="btn pen" id="sp-go" data-act="sp-start">Start the clock</button>
        ${SRec && !SPX.noDict ? `<button class="btn ghost pen" id="sp-dict" data-act="sp-dict">${SPX.dictOn ? "Stop dictating" : "Dictate"}</button>` : ""}</div>
      <label class="small sp-label" for="sp-text">Your answer: start the clock, then tap the mic on your keyboard and speak${SRec && !SPX.noDict ? " (or use Dictate)" : ""}.</label>
      <textarea class="field sp-text" id="sp-text" data-sptext rows="8" placeholder="Answer as if you're in the room. Lead with your point.">${esc(SPX.text)}</textarea>
      <div class="btnrow"><button class="btn pen" data-act="sp-check">Check my answer</button></div>
    </section>
    <div id="sp-result">${SPX.res ? spResultHTML(q) : ""}</div>`, "consult", "pen-consult");
  spSetGo();
  if (SPX.run) { spTick(); TICK = setInterval(spTick, 250); }
}

function spResultHTML(q) {
  const r = SPX.res;
  const items = r.checks.map((c) => `<li class="${c.status}"><b>${esc(c.label)}</b> <span>${esc(c.value)}</span><div class="small">${esc(c.tip)}</div></li>`).join("");
  const pace = r.pace ? `<li class="${r.pace.status}"><b>Pace</b> <span>${r.pace.wpm} words a minute</span><div class="small">${esc(r.pace.note)}</div></li>` : "";
  const rate = SPX.rated
    ? `<div class="btnrow"><button class="btn pen" data-act="sp-next">Next question</button><a class="btn ghost" href="#/interview">All questions</a></div>`
    : `<h2>How did it go?</h2><div class="rate">
        <button class="btn ghost" data-act="sp-rate" data-g="1">Needs work<small>again tomorrow</small></button>
        <button class="btn ghost" data-act="sp-rate" data-g="2">OK<small>in 3 days</small></button>
        <button class="btn ghost" data-act="sp-rate" data-g="3">Nailed it<small>in a week or more</small></button></div>`;
  return `<section class="sheet pen-edge pen-consult sp-res" id="sp-res">
      <div class="spread"><div><div class="kicker">Delivery check</div><div class="score-big">${r.score}</div></div>
        <div class="small sp-facts">${r.est ? "about " : ""}${Sp.mmss(r.secs)} · ${r.words} words</div></div>
      <ul class="sp-checks">${items}${pace}</ul>
      <p class="small sp-open">Your opening: “${esc(r.opening.text)}” Does it answer the question?</p>
      <div class="btnrow sp-actions"><button class="btn pen" data-act="sp-claude">Score with Claude</button><button class="btn ghost" data-act="sp-again">Try again</button></div>
      <p class="small" style="margin:8px 0 0">This check covers delivery. Claude scores the content and writes a stronger version${Sp.storiesFor(q, sbData()).length ? " from your verified facts" : ""}.</p>
    </section>
    ${rate}
    ${q.ex ? `<details class="sp-more"><summary>A model answer</summary><div class="prose">${md(q.ex)}</div></details>` : ""}
    ${q.fu ? `<details class="sp-more"><summary>Likely follow-ups</summary><div class="prose">${md(bullets(q.fu))}</div></details>` : ""}
    ${q.tips ? `<details class="sp-more"><summary>Tips</summary><div class="prose">${md(q.tips)}</div></details>` : ""}`;
}

function spTick() {
  if (!SPX?.run) return;
  SPX.secs = Math.floor((Date.now() - SPX.t0) / 1000);
  const el = document.getElementById("sp-clock");
  if (!el) return;
  el.textContent = Sp.mmss(SPX.secs);
  const q = SPQ.get(SPX.qid);
  el.classList.toggle("over", !!q && SPX.secs > q.secs * 1.3);
}
function spSetGo() {
  const go = document.getElementById("sp-go");
  if (!go || !SPX) return;
  go.dataset.act = SPX.run ? "sp-stop" : "sp-start";
  go.textContent = SPX.run ? "Stop the clock" : SPX.secs ? "Resume the clock" : "Start the clock";
}
function spStart(focus = true) {
  if (!SPX || SPX.run) return;
  SPX.run = true;
  SPX.t0 = Date.now() - SPX.secs * 1000;
  clearInterval(TICK);
  spTick();
  TICK = setInterval(spTick, 250);
  spSetGo();
  if (focus) document.getElementById("sp-text")?.focus();
}
function spStop() {
  if (!SPX?.run) return;
  spTick();
  SPX.run = false;
  clearInterval(TICK);
  TICK = null;
  spSetGo();
}

function dictStart() {
  if (!SRec || !SPX || SPX.dictOn) return;
  let rec;
  try { rec = new SRec(); } catch { rec = null; }
  if (!rec) { SPX.noDict = true; toast("Dictation isn't available here. Tap the mic on your keyboard instead.", 4000); return; }
  rec.lang = "en-IN";
  rec.continuous = true;
  rec.interimResults = true;
  const ta = document.getElementById("sp-text");
  SPX.base = ta && ta.value.trim() ? ta.value.trim() + " " : "";
  SPX.fin = "";
  rec.onresult = (ev) => {
    if (!SPX || SPX.rec !== rec) return;
    let interim = "";
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const res = ev.results[i];
      if (res.isFinal) SPX.fin += res[0].transcript.trim() + " ";
      else interim += res[0].transcript;
    }
    SPX.text = (SPX.base + SPX.fin + interim).replace(/\s+/g, " ").trimStart();
    const el = document.getElementById("sp-text");
    if (el) el.value = SPX.text;
  };
  rec.onerror = (ev) => {
    if (!["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"].includes(ev.error)) return;
    if (SPX) SPX.noDict = true;
    dictStop();
    document.getElementById("sp-dict")?.remove();
    toast("Dictation isn't available here. Tap the mic on your keyboard instead.", 4000);
  };
  rec.onend = () => {
    // Chrome stops listening after a pause: keep what it heard and listen again until you stop
    if (!SPX || SPX.rec !== rec || !SPX.dictOn) return;
    SPX.base = (SPX.base + SPX.fin).replace(/\s+/g, " ");
    SPX.fin = "";
    try { rec.start(); } catch { dictStop(); }
  };
  SPX.rec = rec;
  SPX.dictOn = true;
  try { rec.start(); } catch { dictStop(); return; }
  const b = document.getElementById("sp-dict");
  if (b) b.textContent = "Stop dictating";
  spStart(false);
}
function dictStop() {
  if (!SPX) return;
  const rec = SPX.rec;
  SPX.dictOn = false;
  SPX.rec = null;
  try { rec?.stop(); } catch { /* already stopped */ }
  const b = document.getElementById("sp-dict");
  if (b) b.textContent = "Dictate";
}

function spCheck() {
  if (!SPX) return;
  spStop();
  dictStop();
  const q = SPQ.get(SPX.qid);
  const text = (document.getElementById("sp-text")?.value ?? SPX.text ?? "").trim();
  SPX.text = text;
  if (!q) return;
  if (Sp.wordCount(text) < 8) { toast("Say or type your answer first: a few sentences at least."); return; }
  SPX.res = Sp.analyse(text, SPX.secs, q);
  if (!SPX.att) { SPX.att = Vault.newId(); SPX.at = Date.now(); }
  St.speakRecord({ id: SPX.att, q: q.id, at: SPX.at, secs: SPX.res.secs, est: SPX.res.est, words: SPX.res.words, score: SPX.res.score, text });
  const box = document.getElementById("sp-result");
  if (box) {
    box.innerHTML = spResultHTML(q);
    document.getElementById("sp-res")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}
function spRate(g) {
  if (!SPX?.att || ![1, 2, 3].includes(g)) return;
  const days = St.speakRate(SPX.att, g);
  SPX.rated = true;
  toast(g === 1 ? "It comes back tomorrow" : `Back in ${days} day${days === 1 ? "" : "s"}`);
  const q = SPQ.get(SPX.qid);
  const box = document.getElementById("sp-result");
  if (box && q) box.innerHTML = spResultHTML(q);
}
function spClaude() {
  if (!SPX?.res) return;
  const q = SPQ.get(SPX.qid);
  if (!q) return;
  const prompt = Sp.claudePrompt({ q, text: SPX.text, res: SPX.res, firm: q.firm || spFirm(), stories: Sp.storiesFor(q, sbData()) });
  openExternal(Sp.claudeUrl(prompt));
}
function spAgain() {
  if (!SPX) return;
  dictStop();
  spStop();
  SPX = { qid: SPX.qid, secs: 0, t0: 0, run: false, text: "", res: null, att: null, rated: false, noDict: SPX.noDict };
  render();
  window.scrollTo(0, 0);
}
function spGoNext() {
  const q = spNext(SPX?.qid || "");
  if (q) location.hash = `#/iq/${enc(q.id)}`;
}

function viewStory(id) {
  const d = sbData();
  const s = d?.stories?.find((x) => x.id === id);
  if (!s) return show(`<p class="empty">${d ? "That story isn't in your story bank any more." : "Your story bank isn't loaded on this device."} <a href="#/interview/stories">Your stories</a></p>`, "consult", "pen-consult");
  const tags = new Set(s.tags || []);
  const best = spQs().filter((q) => (!q.firm || q.firm === spFirm()) && (q.tags || []).some((t) => tags.has(t)))
    .map((q, i) => [q, (q.tags || []).filter((t) => tags.has(t)).length, i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([q]) => q);
  const practise = best.find((q) => q.set === "story") || best[0];
  const list = (arr) => ((arr || []).length ? `<ul>${arr.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>` : "");
  show(`<p class="small mt0"><a href="#/interview/stories">Your stories</a></p>
    <h1>${esc(s.title)}</h1>
    <p class="small">${esc([s.when, s.award].filter(Boolean).join(" · "))}</p>
    <section class="sheet pen-edge pen-consult">
      <div class="kicker">In one line</div>
      <p class="topic sm">${inline(s.hook || "")}</p>
      ${s.sixty ? `<div class="kicker">The 60-second version</div><div class="prose">${md(s.sixty)}</div>` : ""}
      ${practise ? `<div class="btnrow"><a class="btn pen" href="#/iq/${enc(practise.id)}">Practise telling it</a></div>` : ""}
    </section>
    <h2>STAR</h2>
    <div class="prose sp-star">
      ${s.s ? `<p><b>Situation.</b> ${inline(s.s)}</p>` : ""}
      ${s.t ? `<p><b>Task.</b> ${inline(s.t)}</p>` : ""}
      ${(s.a || []).length ? `<p><b>Action.</b></p>${list(s.a)}` : ""}
      ${(s.r || []).length ? `<p><b>Result.</b></p>${list(s.r)}` : ""}
      ${s.learn ? `<p><b>Close with.</b> ${inline(s.learn)}</p>` : ""}
    </div>
    ${(s.numbers || []).length ? `<h2>Numbers to know</h2><div class="chips">${s.numbers.map((n) => `<span class="chip static">${esc(n)}</span>`).join("")}</div>` : ""}
    ${s.careful ? `<p class="sp-warn">${inline(s.careful)}</p>` : ""}
    ${(s.add || []).length ? `<h2>Fill in before you use it</h2><div class="prose">${list(s.add)}</div>` : ""}
    ${best.length ? `<h2>Good for</h2><ul class="rows">${best.slice(0, 6).map((q) => `<li><a class="row pen-consult" href="#/iq/${enc(q.id)}"><div class="row-t"><span>${esc(q.q)}</span></div></a></li>`).join("")}</ul>` : ""}`, "consult", "pen-consult");
}

// ---------------------------------------------------------------- mental strength
function growthSwitch(on) {
  return `<nav class="switch" aria-label="Soft skills, mental strength or mentalist">
    <a href="#/soft" class="pen-soft" ${on === "soft" ? 'aria-current="page"' : ""}>Soft skills</a>
    <a href="#/mind" class="pen-mind" ${on === "mind" ? 'aria-current="page"' : ""}>Mental strength</a>
    <a href="#/mentalist" class="pen-mentalist" ${on === "mentalist" ? 'aria-current="page"' : ""}>Mentalist</a></nav>`;
}

function viewMind(tab) {
  let body;
  if (tab === "training") body = trainingHTML();
  else if (tab === "tools") body = toolsHTML();
  else if (tab === "learn") body = `<p class="sub">Techniques from the military, Stoic philosophy, sports psychology and memory research, each with the study behind it. No technique makes anyone unbeatable; together they make you steadier under pressure and quicker to recover.</p>${libraryHTML("mind")}`;
  else body = quizLauncher("mind");
  show(`${growthSwitch("mind")}<h1>${esc(trackName("mind"))}</h1>${trackTabs("mind", tab)}${body}`, "soft", PEN.mind);
}

const PLAN = () => (LIB.mind?.days?.length ? LIB.mind : { blocks: [], days: [] });
const TOOL_LINKS = {
  breathe: (m) => [`#/breathe/${m === "sigh" ? "sigh/5" : "box/4"}`, m === "sigh" ? "Open the pacer: cyclic sighing" : "Open the pacer: box breathing"],
  kims: (m) => [`#/kims/${m || 1}`, `Play Kim's game, level ${m || 1}`],
  record: (m) => [`#/record/${m === "aar" ? "aar" : "abc"}`, m === "aar" ? "Open an after-action review" : "Open a thought record"],
  numbers: () => ["#/drill/numbers", "Start a Numbers sprint"],
};
function toolButton(spec) {
  const [tool, mode] = String(spec || "").split(":");
  if (!TOOL_LINKS[tool]) return "";
  const [href, label] = TOOL_LINKS[tool](mode);
  return `<a class="btn ghost pen" href="${href}">${esc(label)}</a>`;
}

function planDayHTML(d) {
  const P = PLAN();
  const M = St.state().mind;
  const st = St.planState(P.days.length);
  const done = M.done[d.n];
  const action = done ? `<p class="small">Done ${esc(shortDate(done))}.</p>`
    : d.n === st.next && !st.doneToday ? `<div class="btnrow"><button class="btn pen" data-act="plan-done" data-n="${d.n}">Done, +20 XP</button></div>`
      : d.n === st.next ? `<p class="small">This day unlocks tomorrow. One day at a time beats cramming.</p>`
        : `<p class="small">Unlocks after day ${d.n - 1}. Reading ahead is fine.</p>`;
  return `<article class="sheet pen-edge pen-mind plan-day${done ? " done" : ""}">
    <div class="spread"><span class="kicker">Day ${d.n}: ${esc(P.blocks[d.block] || "")}</span><span class="small">${esc(d.time || "")}</span></div>
    <h2 class="mt0">${esc(d.title)}</h2>
    <div class="prose">${md(d.do)}</div>
    ${d.why ? `<p class="why"><b>Why it works:</b> ${inline(d.why)}</p>` : ""}
    ${d.cards?.length ? `<div class="chips" style="margin-top:10px">${d.cards.map(cardChip).join("")}</div>` : ""}
    ${d.tool ? `<div class="btnrow">${toolButton(d.tool)}</div>` : ""}
    ${d.reflect ? `<label class="lab" for="plan-note">${esc(d.reflect)}</label>
      <textarea id="plan-note" class="field" rows="3" data-plannote="${d.n}" placeholder="A line or two. Saved on this device only, and included in exports.">${esc(M.notes[d.n] || "")}</textarea>` : ""}
    ${action}
  </article>`;
}

function trainingHTML() {
  const P = PLAN();
  if (!P.days.length) return `<p class="empty">The programme arrives with the next content update.</p>`;
  const M = St.state().mind;
  const st = St.planState(P.days.length);
  const next = st.finished ? null : P.days[st.next - 1];
  const dots = P.days.map((d) => `<li class="${M.done[d.n] ? "got" : d.n === st.next ? "now" : ""}"></li>`).join("");
  const lead = st.finished
    ? `<h3>You finished all ${P.days.length} days.</h3>
       <p class="sub">Keep what worked: a breathing reset before hard moments, an after-action review each week and an evening review. You can run the programme again; your reflections stay.</p>
       <div class="btnrow"><button class="btn ghost pen" data-act="plan-restart">Start again from day 1</button></div>`
    : st.doneToday ? `<h3>Today's training is done.</h3><p class="sub" style="margin:0">Tomorrow: <b>${esc(next.title)}</b>. The tools are open any time.</p>` : "";
  const blocks = P.blocks.map((b, i) => `<h3>${esc(b)}</h3><ul class="rows">${P.days.filter((d) => d.block === i).map((d) => {
    const status = M.done[d.n] ? "Done" : d.n === st.next ? (st.doneToday ? "Tomorrow" : "Today") : "";
    return `<li><a class="row pen-mind${M.done[d.n] ? " read" : ""}" href="#/mind/day/${d.n}"><div class="row-t"><span>${d.n}. ${esc(d.title)}</span>${status ? `<span class="small">${status}</span>` : ""}</div></a></li>`;
  }).join("")}</ul>`).join("");
  return `<section class="sheet pen-edge pen-mind">
      <div class="spread"><span class="kicker">${P.days.length}-day programme</span><span class="small">${st.count} of ${P.days.length} done</span></div>
      <ol class="plan-dots" aria-hidden="true">${dots}</ol>
      <p class="small" style="margin:0">One drill a day, 5 to 15 minutes, in blocks of six: ${esc(P.blocks.map((b) => b.charAt(0).toLowerCase() + b.slice(1)).join(", "))}.</p>
      ${lead}
    </section>
    ${next && !st.doneToday ? `<h2>Today's training</h2>${planDayHTML(next)}` : ""}
    <h2>All ${P.days.length} days</h2>
    <p class="small">A new day unlocks each calendar day after you finish the one before. Read ahead any time.</p>
    ${blocks}`;
}

function viewPlanDay(n) {
  const P = PLAN();
  const d = P.days.find((x) => x.n === n);
  if (!d) return show(`<p class="empty">There's no day ${n}. <a href="#/mind">Back to the programme</a></p>`, "soft", PEN.mind);
  show(`<p class="small mt0"><a href="#/mind/training">The programme</a></p>${planDayHTML(d)}
    <div class="spread small" style="margin-top:12px">${n > 1 ? `<a href="#/mind/day/${n - 1}">Day ${n - 1}</a>` : "<span></span>"}${n < P.days.length ? `<a href="#/mind/day/${n + 1}">Day ${n + 1}</a>` : ""}</div>`, "soft", PEN.mind);
}

/** Today's day of both training programmes, one row each. */
function programmesSection() {
  const row = (name, pen, days, st, route) => {
    if (!days.length) return "";
    const d = st.finished ? null : days[st.next - 1];
    const title = !d ? "All days done" : st.doneToday ? `Tomorrow: ${d.title}` : d.title;
    const cta = !d ? `<a class="btn ghost pen sm" href="#/${route}">Open</a>` : st.doneToday ? `<span class="small">Done today</span>` : `<a class="btn pen sm" href="#/${route}/day/${d.n}">Day ${d.n}</a>`;
    return `<li class="${pen}"><div><a href="#/${route}">${esc(name)}</a><b>${esc(title)}</b><span class="small">${st.count} of ${days.length} days${d?.time && !st.doneToday ? `, ${esc(d.time)}` : ""}</span></div>${cta}</li>`;
  };
  const mind = PLAN().days, ment = mentalistPlan().days;
  const rows = row("Mentalist", "pen-mentalist", ment, St.planState(ment.length, "mentalist"), "mentalist") + row("Mental strength", "pen-mind", mind, St.planState(mind.length), "mind");
  return rows ? `<h2>Training programmes</h2><ul class="progs sheet">${rows}</ul>` : "";
}

function toolsHTML() {
  const M = St.state().mind;
  const best = [3, 2, 1].find((l) => M.kims.best[l] !== undefined);
  const n = (k) => M.recs.filter((r) => r.kind === k).length;
  return `<p class="sub">Short drills for any time. The programme uses each of them.</p>
    <ul class="rows">
      <li><a class="row pen-mind" href="#/breathe/box/2"><div class="row-t"><span>Box breathing</span>${M.breaths ? `<span class="small">${M.breaths} session${M.breaths === 1 ? "" : "s"}</span>` : ""}</div><div class="row-d">In 4, hold 4, out 4, hold 4. Steadies you before a hard moment.</div></a></li>
      <li><a class="row pen-mind" href="#/breathe/sigh/2"><div class="row-t">Cyclic sighing</div><div class="row-d">A full breath in, a short top-up, a long breath out. The fastest way to calm down.</div></a></li>
      <li><a class="row pen-mind" href="#/kims/${best || 1}"><div class="row-t"><span>Kim's game</span>${best ? `<span class="small">best ${M.kims.best[best]}/${KIMS_LEVELS[best].n} at level ${best}</span>` : ""}</div><div class="row-d">Study the objects, then pick out the ones you saw. Trains attention and memory.</div></a></li>
      <li><a class="row pen-mind" href="#/record/abc"><div class="row-t"><span>Thought record</span>${n("abc") ? `<span class="small">${n("abc")} saved</span>` : ""}</div><div class="row-d">What happened, what you told yourself, what it led to. Untangles a moment that upset you.</div></a></li>
      <li><a class="row pen-mind" href="#/record/aar"><div class="row-t"><span>After-action review</span>${n("aar") ? `<span class="small">${n("aar")} saved</span>` : ""}</div><div class="row-d">The Army's four-question debrief, for any event, good or bad.</div></a></li>
      <li><a class="row pen-ink" href="#/thoughts"><div class="row-t">Thoughts</div><div class="row-d">Write down what's on your mind; the next refresh thinks it through with you.</div></a></li>
      <li><a class="row pen-consult" href="#/drill/numbers"><div class="row-t">Numbers sprint</div><div class="row-d">Retrieval practice on the figures every guesstimate needs.</div></a></li>
      <li><a class="row pen-soft" href="#/speak"><div class="row-t">Speak for 60 seconds</div><div class="row-d">Pressure practice: a random topic and a timer.</div></a></li>
    </ul>`;
}

// ---------- breathing pacer
const BREATH = {
  box: {
    name: "Box breathing", blurb: "In through your nose for 4, hold for 4, out for 4, hold for 4.", card: "mind:box-breathing",
    phases: [["in", "Breathe in", 4], ["hold", "Hold", 4], ["out", "Breathe out", 4], ["rest", "Hold", 4]],
    tips: ["Breathe low into your belly rather than your chest.", "Use it to focus: before a pitch, an exam or a difficult call.", "If four counts feel long, it's fine to breathe a little faster at first."],
  },
  sigh: {
    name: "Cyclic sighing", blurb: "A full breath in through your nose, a short top-up breath, then a long, slow breath out through your mouth.", card: "soft:physiological-sigh",
    phases: [["in", "Breathe in through your nose", 3], ["top", "Top up: one more short breath in", 1], ["out", "Long, slow breath out through your mouth", 6]],
    tips: ["Make the breath out at least twice as long as the breaths in.", "Use it to calm down: after a heated call, or when your mind races at night.", "Five minutes a day lifted mood more than box breathing or mindfulness meditation in a 2023 Stanford trial."],
  },
};
const breathLen = (B, mins) => {
  const cycle = B.phases.reduce((a, p) => a + p[2], 0);
  return { cycle, total: Math.max(1, Math.round((mins * 60) / cycle)) * cycle };
};

function viewBreathe(mode, mins) {
  const B = BREATH[mode];
  UI.breathe = { mode, mins };
  const { total } = breathLen(B, mins);
  show(`<p class="small mt0"><a href="#/mind/tools">Tools</a></p>
    <h1>${esc(B.name)}</h1>
    <div class="chips">${Object.entries(BREATH).map(([k, b]) => `<a class="chip" href="#/breathe/${k}/${mins}" ${k === mode ? 'aria-current="true"' : ""}>${esc(b.name)}</a>`).join("")}</div>
    <section class="sheet pen-edge pen-mind pacer" style="margin-top:12px">
      <div class="pacer-ring" id="pacer" data-phase="ready" aria-hidden="true"><div class="pacer-fill"></div><span class="pacer-count" id="pacer-count"></span></div>
      <p class="pacer-say" id="pacer-say" aria-live="polite">${esc(B.blurb)}</p>
      <div class="clock sm" id="pacer-left" role="timer" aria-live="off">${mmss(total)}</div>
      <div class="chips center" role="group" aria-label="Length">${[1, 2, 4, 5].map((m) => `<a class="chip" href="#/breathe/${mode}/${m}" ${m === mins ? 'aria-current="true"' : ""}>${m} min</a>`).join("")}</div>
      <div class="btnrow"><button class="btn pen" id="pacer-go" data-act="breathe-start">Start</button></div>
      ${typeof navigator.vibrate === "function" ? `<label class="small check"><input type="checkbox" data-buzz ${UI.buzz ? "checked" : ""}> Vibrate at each change, so you can close your eyes</label>` : ""}
    </section>
    <h2>Tips</h2>
    <div class="prose"><ul>${B.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>
    <div class="chips">${cardChip(B.card)}${cardChip("mind:inverted-u-of-arousal")}</div>`, "soft", PEN.mind);
}

function startBreathe() {
  clearInterval(TICK);
  const { mode, mins } = UI.breathe;
  const B = BREATH[mode];
  const { cycle, total } = breathLen(B, mins);
  const ring = document.getElementById("pacer"), say = document.getElementById("pacer-say");
  const left = document.getElementById("pacer-left"), count = document.getElementById("pacer-count"), go = document.getElementById("pacer-go");
  if (!ring || !go) return;
  go.textContent = "Stop";
  go.dataset.act = "breathe-stop";
  const t0 = Date.now();
  let last = "";
  const tick = () => {
    const el = (Date.now() - t0) / 1000;
    if (el >= total) { stopBreathe(true); return; }
    let t = el % cycle, i = 0;
    while (i < B.phases.length - 1 && t >= B.phases[i][2]) { t -= B.phases[i][2]; i++; }
    const [key, label, len] = B.phases[i];
    const id = `${Math.floor(el / cycle)}-${i}`;
    if (id !== last) {
      last = id;
      ring.style.setProperty("--dur", `${len}s`);
      ring.dataset.phase = key;
      say.textContent = label;
      if (UI.buzz) { try { navigator.vibrate(key === "in" ? 70 : 35); } catch { /* not allowed here */ } }
    }
    count.textContent = String(Math.max(1, Math.ceil(len - t)));
    left.textContent = mmss(Math.ceil(total - el));
  };
  tick();
  TICK = setInterval(tick, 100);
}

function stopBreathe(full) {
  clearInterval(TICK);
  TICK = null;
  const ring = document.getElementById("pacer"), say = document.getElementById("pacer-say");
  const count = document.getElementById("pacer-count"), go = document.getElementById("pacer-go");
  if (!ring || !go) return;
  ring.dataset.phase = "ready";
  count.textContent = "";
  go.textContent = "Go again";
  go.dataset.act = "breathe-start";
  if (full) {
    const xp = St.breathDone();
    say.textContent = `Done.${xp ? ` +${xp} XP.` : ""} Notice how you feel now compared with when you started.`;
  } else say.textContent = "Stopped. Even a minute helps. Finish a full session to log it.";
}

// ---------- Kim's game
const KIMS = [["🔑", "Key"], ["⌚", "Watch"], ["📎", "Paper clip"], ["🧭", "Compass"], ["🔦", "Torch"], ["📱", "Phone"], ["🎧", "Headphones"],
  ["🧲", "Magnet"], ["✂️", "Scissors"], ["🖊️", "Pen"], ["📕", "Book"], ["🕯️", "Candle"], ["🔋", "Battery"], ["💡", "Light bulb"],
  ["🧪", "Test tube"], ["🧵", "Thread"], ["🧩", "Puzzle piece"], ["🎲", "Dice"], ["🍋", "Lemon"], ["🌶️", "Chilli"], ["🥕", "Carrot"],
  ["🍄", "Mushroom"], ["🌵", "Cactus"], ["🐚", "Shell"], ["⚓", "Anchor"], ["🎈", "Balloon"], ["🔔", "Bell"], ["⏳", "Hourglass"],
  ["🧸", "Teddy bear"], ["🎯", "Target"], ["📌", "Pin"], ["🧤", "Gloves"], ["🎒", "Backpack"], ["👓", "Glasses"], ["🧢", "Cap"],
  ["🔧", "Spanner"], ["🔨", "Hammer"], ["💍", "Ring"], ["📷", "Camera"], ["🔭", "Telescope"], ["🥚", "Egg"], ["🍌", "Banana"],
  ["🍇", "Grapes"], ["🌻", "Sunflower"], ["☂️", "Umbrella"], ["🎸", "Guitar"], ["⚽", "Football"], ["🚲", "Bicycle"], ["✈️", "Plane"],
  ["📦", "Parcel"], ["✉️", "Envelope"], ["🧷", "Safety pin"], ["🧊", "Ice cube"], ["🪁", "Kite"], ["🧮", "Abacus"], ["🧳", "Suitcase"]];
const KIMS_LEVELS = { 1: { n: 8, secs: 40 }, 2: { n: 12, secs: 50 }, 3: { n: 16, secs: 60 } };
const kimsVerdict = (score, n) => (score >= n ? "Perfect recall."
  : score >= n * 0.75 ? "Sharp. Try the next level."
    : score >= n * 0.5 ? "Solid. Grouping the objects helps you hold more."
      : "Keep at it: name each object silently as you study, then link them into a story.");

function newKims(level) {
  const L = KIMS_LEVELS[level];
  const order = shuffle(KIMS.map((_, i) => i));
  const shown = order.slice(0, L.n);
  SESSION = { kind: "kims", level, phase: "study", shown, grid: shuffle([...shown, ...order.slice(L.n, L.n * 2)]), picked: new Set(), end: Date.now() + L.secs * 1000 };
}

function viewKims(level) {
  const L = KIMS_LEVELS[level];
  if (!SESSION || SESSION.kind !== "kims" || SESSION.level !== level) SESSION = { kind: "kims", level, phase: "ready" };
  const K = SESSION;
  const best = St.state().mind.kims.best[level];
  let body;
  if (K.phase === "ready") {
    body = `<p>You'll see <b>${L.n} objects</b> for <b>${L.secs} seconds</b>. Then pick them out from a grid of ${L.n * 2}.</p>
      <p class="small">Name each one silently, group them (tools, food, things you wear) or link them into a quick story. A wrong pick costs a point, so don't guess wildly.</p>
      <div class="btnrow"><button class="btn pen" data-act="kims-start">Start</button></div>
      <p class="small">${best !== undefined ? `Your best at this level: ${best}/${L.n}.` : "No score at this level yet."}</p>`;
  } else if (K.phase === "study") {
    body = `<div class="spread"><b>Memorise these</b><span class="clock sm" id="kims-left" role="timer" aria-live="off">${mmss(Math.ceil((K.end - Date.now()) / 1000))}</span></div>
      <ul class="kims-grid" aria-label="Objects to remember">${K.shown.map((i) => `<li><span role="img" aria-label="${esc(KIMS[i][1])}">${KIMS[i][0]}</span></li>`).join("")}</ul>
      <div class="btnrow"><button class="btn ghost pen" data-act="kims-ready">I'm ready</button></div>`;
  } else {
    const done = K.phase === "done";
    const shown = new Set(K.shown);
    body = `<div class="spread"><b>${done ? `Score: ${K.score}/${L.n}` : `Pick the ${L.n} you saw`}</b><span class="small" id="kims-n">${done ? `${K.hits} right, ${K.wrong} wrong` : `${K.picked.size} picked`}</span></div>
      <ul class="kims-grid pick">${K.grid.map((i) => {
        const on = K.picked.has(i);
        const cls = done ? (shown.has(i) ? (on ? " hit" : " miss") : on ? " bad" : "") : "";
        return `<li><button class="kims-item${cls}" data-act="kims-pick" data-i="${i}" aria-pressed="${on}" aria-label="${esc(KIMS[i][1])}" ${done ? "disabled" : ""}>${KIMS[i][0]}</button></li>`;
      }).join("")}</ul>
      ${done ? `<p class="small">Solid green: seen and picked. Dashed: seen but missed. Red: picked but not shown.</p>
        <p>${K.best ? "New personal best. " : ""}${kimsVerdict(K.score, L.n)}</p>
        <div class="btnrow"><button class="btn pen" data-act="kims-start">Play again</button>${level < 3 ? `<a class="btn ghost pen" href="#/kims/${level + 1}">Try level ${level + 1}</a>` : ""}</div>`
      : `<div class="btnrow"><button class="btn pen" data-act="kims-check">Check</button></div>`}`;
  }
  show(`<p class="small mt0"><a href="#/mind/tools">Tools</a></p><h1>Kim's game</h1>
    <div class="chips">${[1, 2, 3].map((l) => `<a class="chip" href="#/kims/${l}" ${l === level ? 'aria-current="true"' : ""}>Level ${l}: ${KIMS_LEVELS[l].n}</a>`).join("")}</div>
    <section class="sheet pen-edge pen-mind kims" style="margin-top:12px">${body}</section>
    <div class="chips" style="margin-top:12px">${cardChip("mind:kim-s-game")}${cardChip("mind:chunking-for-memory")}${cardChip("mind:memory-palace")}</div>`, "soft", PEN.mind);
  if (K.phase === "study") {
    TICK = setInterval(() => {
      const left = Math.max(0, K.end - Date.now());
      const el = document.getElementById("kims-left");
      if (el) el.textContent = mmss(Math.ceil(left / 1000));
      if (left <= 0 && SESSION === K) { K.phase = "pick"; render(); }
    }, 250);
  }
}

function checkKims() {
  const K = SESSION;
  if (K?.kind !== "kims" || K.phase !== "pick") return;
  const shown = new Set(K.shown);
  K.hits = [...K.picked].filter((i) => shown.has(i)).length;
  K.wrong = K.picked.size - K.hits;
  K.score = Math.max(0, K.hits - K.wrong);
  K.best = St.kimsDone(K.level, K.score);
  St.markDrill(`kims:${K.level}`);
  K.phase = "done";
  render();
}

// ---------- thought record and after-action review
const TRAPS = ["Jumping to conclusions", "Mind reading", "Catastrophising", "Always or never", "Everything is ruined", "Blaming myself", "Blaming others"];
const RECORDS = {
  abc: {
    name: "Thought record", card: "mind:abc-model", first: "a",
    blurb: "Untangle a moment that upset you. It follows Albert Ellis's ABC model, which the US Army teaches as ATC: the event, what you told yourself, and what it led to.",
    fields: [["a", "What happened?", "Just the facts, as a camera would have seen it."],
      ["b", "What did you tell yourself?", "The thoughts that went through your head, word for word."],
      ["c", "How did you feel, and what did you do?", "Feelings, and what you did or wanted to do."],
      ["traps", "Any thinking traps?", ""],
      ["d", "A more balanced thought", "What would you say to a friend in the same spot?"],
      ["e", "One next step", "Something small you'll actually do."]],
  },
  aar: {
    name: "After-action review", card: "mind:after-action-review", first: "plan",
    blurb: "The US Army's no-blame debrief. Use it after anything that matters, good or bad.",
    fields: [["plan", "What was supposed to happen?", ""], ["real", "What actually happened?", ""],
      ["why", "Why was there a difference?", "Causes, not blame."], ["keep", "What will you keep doing?", ""], ["change", "What will you change next time?", ""]],
  },
};

function viewRecord(kind) {
  const R = RECORDS[kind];
  UI.recKind = kind;
  const draft = (UI.rec[kind] ||= { traps: [] });
  const recs = St.state().mind.recs.filter((r) => r.kind === kind);
  const fields = R.fields.map(([k, label, hint]) => (k === "traps"
    ? `<fieldset class="traps"><legend class="lab">${esc(label)}</legend><div class="chips">${TRAPS.map((t) => `<button class="chip" type="button" data-act="rec-trap" data-trap="${esc(t)}" aria-pressed="${draft.traps.includes(t)}">${esc(t)}</button>`).join("")}</div></fieldset>`
    : `<label class="lab" for="rec-${k}">${esc(label)}</label>${hint ? `<p class="small hint">${esc(hint)}</p>` : ""}<textarea id="rec-${k}" class="field" rows="2" data-rec="${kind}" data-k="${k}">${esc(draft[k] || "")}</textarea>`)).join("");
  const past = recs.map((r) => {
    const has = ([k]) => (k === "traps" ? r.f.traps?.length : r.f[k]);
    return `<details class="rec"><summary><b>${esc(fmtStamp(r.at))}</b> <span>${esc(firstSentence(r.f[R.first] || "", 70))}</span></summary>
      <dl>${R.fields.filter(has).map(([k, label]) => `<dt>${esc(label)}</dt><dd>${esc(k === "traps" ? r.f.traps.join(", ") : r.f[k])}</dd>`).join("")}</dl>
      <button class="btn sm ghost" data-act="rec-del" data-id="${esc(r.id)}">Delete</button></details>`;
  }).join("");
  show(`<p class="small mt0"><a href="#/mind/tools">Tools</a></p>
    <h1>${esc(R.name)}</h1>
    <div class="chips">${Object.entries(RECORDS).map(([k, r]) => `<a class="chip" href="#/record/${k}" ${k === kind ? 'aria-current="true"' : ""}>${esc(r.name)}</a>`).join("")}</div>
    <p class="sub" style="margin-top:10px">${esc(R.blurb)}</p>
    <section class="sheet pen-edge pen-mind record">${fields}
      <div class="btnrow"><button class="btn pen" data-act="rec-save" data-kind="${kind}">Save it</button></div>
      <p class="small">Saved on this device only, and included in exports. The first one each day earns 10 XP.</p>
    </section>
    <div class="chips" style="margin-top:12px">${cardChip(R.card)}${kind === "abc" ? cardChip("mind:thinking-traps") : cardChip("pm:lessons-learned")}</div>
    ${past ? `<h2>Saved (${recs.length})</h2>${past}` : ""}`, "soft", PEN.mind);
}

function saveRecord(kind) {
  const R = RECORDS[kind];
  const d = UI.rec[kind] || { traps: [] };
  const f = {};
  for (const [k] of R.fields) {
    if (k === "traps") { if (d.traps?.length) f.traps = d.traps.slice(); }
    else if ((d[k] || "").trim()) f[k] = d[k].trim().slice(0, 2000);
  }
  if (!f[R.first]) { toast(kind === "abc" ? "Start with what happened" : "Start with what was supposed to happen"); return; }
  St.addRecord(kind, f);
  UI.rec[kind] = { traps: [] };
  toast("Saved");
  render();
}

// ---------------------------------------------------------------- fingertip numbers
const numberPool = (field) => (LIB.numbers || []).filter((g) => !field || g.field === field)
  .flatMap((g) => g.items.filter((i) => i.n).map((i) => ({ ...i, field: g.field })));
const numberSprint = (field) => sample(Math.random, numberPool(field), 10)
  .map((i) => ({ ...numberQuestion(i, Math.random), lvl: 2, track: "consult", drill: true }));

function numbersList() {
  const q = UI.q.numbers.trim().toLowerCase();
  const sel = UI.topic.numbers;
  const html = (LIB.numbers || []).filter((g) => !sel || g.field === sel).map((g) => {
    const items = g.items.filter((i) => !q || `${i.label} ${i.v} ${i.note || ""} ${g.field}`.toLowerCase().includes(q));
    if (!items.length) return "";
    return `<h2>${esc(g.field)}</h2><ul class="rows nums">${items.map((i) => `<li><details class="num pen-consult"><summary><span class="num-l">${esc(i.label)}</span><span class="num-v">${esc(i.v)}</span></summary>
      ${i.note ? `<p>${esc(i.note)}</p>` : ""}<p class="small">${esc([i.asof, i.src ? `Source: ${i.src}` : ""].filter(Boolean).join(". "))}</p></details></li>`).join("")}</ul>`;
  }).join("");
  return html || `<p class="empty">No numbers match "${esc(UI.q.numbers)}".</p>`;
}

function numbersHTML() {
  const fields = LIB.numbers || [];
  if (!fields.length) return `<p class="empty">Numbers arrive with the next content update.</p>`;
  const sel = UI.topic.numbers;
  const best = St.state().drills.best.numbers;
  const total = fields.reduce((a, g) => a + g.items.length, 0);
  const chips = ["", ...fields.map((g) => g.field)].map((f) => `<button class="chip" aria-pressed="${f === sel}" data-act="topic" data-set="numbers" data-topic="${esc(f)}">${f ? esc(f) : "All fields"}</button>`).join("");
  return `<p class="sub">The figures guesstimates start from: people, money, markets, transport, energy and food, the world, B2B SaaS benchmarks, and units. In an interview, say the number, the year and that it's approximate.</p>
    <div class="sheet pen-edge pen-consult">
      <h2 class="mt0">Numbers sprint</h2>
      <p class="sub">10 questions from ${numberPool(sel).length} figures: pick the closest value. Recalling beats rereading. Score 8 or more for a 20 XP bonus.</p>
      <div class="chips">${chips}</div>
      <div class="btnrow"><a class="btn pen" href="#/drill/${enc(sel ? `numbers:${sel}` : "numbers")}">Start the sprint</a></div>
      <p class="small" style="margin:10px 0 0">${best ? `Personal best: ${best.score}/10 in ${mmss(best.secs)}` : "No sprint finished yet."}</p>
    </div>
    <label class="sr-only" for="num-search">Search the numbers</label>
    <input id="num-search" class="field" style="margin-top:14px" type="search" placeholder="Search ${total} numbers" value="${esc(UI.q.numbers)}" data-numsearch autocomplete="off">
    <div id="num-list">${numbersList()}</div>
    <p class="small" style="margin-top:12px">Checked December 2026. Tap a number for context and its source.</p>`;
}

// ---------------------------------------------------------------- thoughts
const TK = "psai.tk"; // the key that seals thoughts: this device only, never exported
const tkGet = () => { try { return localStorage.getItem(TK) || ""; } catch { return ""; } };
function tkSet(v) {
  try { if (v) localStorage.setItem(TK, v); else localStorage.removeItem(TK); } catch { /* storage blocked */ }
  UI.kcv = null;
}
const MODES = [["think", "Think it through"], ["decide", "Help me decide"], ["plan", "Make a plan"], ["learn", "Explain a topic"], ["challenge", "Challenge me"]];
const MODE_ASK = {
  think: "Help me think this through: what's really going on, and what matters most?",
  decide: "Help me decide: lay out the options, the criteria and the trade-offs, and say what you'd do.",
  plan: "Help me make a plan: the goal, the constraints, the first steps and how I'll know it's working.",
  learn: "Help me understand this topic: the core ideas, how they connect, and how to learn it fast.",
  challenge: "Challenge my thinking: find the weak spots and give me the strongest counter-arguments.",
};
const modeName = (m) => (MODES.find(([k]) => k === m) || MODES[0])[1];
const MAX_THOUGHT = 1500;

function claudeThink(text, mode, ins) {
  const p = ins
    ? `I wrote this down: "${text}"\n\nA first take on it: ${ins.summary}\n\nGo deeper: challenge that take, add what it misses, and help me decide what to do this week.`
    : `${MODE_ASK[mode] || MODE_ASK.think}\n\n"${text}"\n\nSeparate facts from assumptions, look at it from a few angles, point out any thinking traps, and finish with concrete next steps for this week.`;
  return "https://claude.ai/new?q=" + enc(p);
}
function openExternal(url) {
  const app = android();
  if (app) app.bridge.openExternal(url);
  else window.open(url, "_blank", "noopener");
}

async function ensureKcv() {
  const key = tkGet();
  if (!key) return null;
  if (UI.kcv?.key === key) return UI.kcv.v;
  try {
    const v = await Vault.kcv(key);
    UI.kcv = { key, v };
    return v;
  } catch { return null; }
}

function keyStatus(key) {
  const mine = UI.kcv?.key === key ? UI.kcv.v : null;
  if (!THOUGHTS) return { ok: false, text: "Couldn't check the repository's key right now. Check again when you're online." };
  if (!THOUGHTS.kcv) return { ok: false, text: "Waiting for the THOUGHTS_KEY secret. Once it's added, the next refresh confirms it here." };
  if (!mine) return { ok: false, text: "Checking the key…" };
  if (THOUGHTS.kcv === mine) return { ok: true, text: "Connected: the repository has this device's key." };
  return { ok: false, text: "The repository's key is different from this device's. Copy this key into THOUGHTS_KEY again, or paste the key you used before." };
}

function thoughtStatus(t) {
  if (t.ins) return `<span class="chip static${t.read ? "" : " hot"}">${t.read ? "Insight" : "New insight"}</span>`;
  if (t.err === "key") return `<span class="chip static bad">Sealed with another key</span>`;
  if (t.err) return `<span class="chip static bad">Couldn't be read</span>`;
  if (t.via === "api") return `<span class="chip static">Waiting for the refresh</span>`;
  return `<button class="chip" data-act="th-open" data-id="${esc(t.id)}">Not sent yet? Open GitHub</button>`;
}

function viewThoughts() {
  const key = tkGet();
  if (key && UI.kcv?.key !== key) ensureKcv().then(() => { if (location.hash === "#/thoughts") render(); });
  const list = St.state().thoughts.list;
  const rows = list.map((t) => `<li class="row pen-ink th-row"><div><a class="row-t" href="#/thought/${enc(t.id)}">${esc(t.ins?.title || firstSentence(t.text, 80))}</a>
      <div class="row-m">${esc(modeName(t.mode))}, ${esc(timeAgo(t.at))}</div></div>${thoughtStatus(t)}</li>`).join("");
  let setup;
  if (!key) {
    setup = `<section class="sheet pen-edge pen-ink">
      <h2 class="mt0">Set up once</h2>
      <p class="sub">Each thought is sealed on this device before it leaves, so the public repository only ever stores scrambled text. Only your key opens it.</p>
      <ol class="setup">
        <li>Create a key on this device.</li>
        <li>Copy it into the repository's secrets as <b>THOUGHTS_KEY</b>.</li>
        <li>Optional: add <b>ANTHROPIC_API_KEY</b> too for full insights written by Claude. Without it you get a structured breakdown with related cards, and a one-tap way to think it through with Claude.</li>
      </ol>
      <div class="btnrow"><button class="btn pen" data-act="tk-new">Create my key</button></div>
      <details class="bk"><summary>Already have a key from another device?</summary>
        <label class="lab" for="tk-paste">Paste it here</label>
        <input id="tk-paste" class="field mono" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="43 letters, digits, - and _">
        <div class="btnrow"><button class="btn ghost" data-act="tk-paste">Use this key</button></div>
      </details>
    </section>`;
  } else {
    const ks = keyStatus(key);
    const engine = THOUGHTS?.engine === "claude" ? "Insights are written by Claude." : "Insights are structured breakdowns with related cards. Add an ANTHROPIC_API_KEY secret for full insights written by Claude.";
    setup = `<details class="bk sheet keybox"${ks.ok ? "" : " open"}><summary><b>Key and setup</b>${ks.ok ? ": connected" : ""}</summary>
      <p class="small${ks.ok ? "" : " warn"}">${esc(ks.text)}</p>
      <p class="small">${esc(engine)}</p>
      <label class="lab" for="tk-show">This device's key</label>
      <div class="keyrow"><input id="tk-show" class="field mono" type="${UI.showKey ? "text" : "password"}" readonly value="${esc(key)}"><button class="btn sm ghost" data-act="tk-toggle">${UI.showKey ? "Hide" : "Show"}</button></div>
      <div class="btnrow"><button class="btn ghost pen" data-act="tk-copy">Copy the key</button><a class="btn ghost" href="${REPO}/settings/secrets/actions/new" target="_blank" rel="noopener">Add it on GitHub</a></div>
      <p class="small">On GitHub, name the secret <b>THOUGHTS_KEY</b>, paste the key and tap Add secret. Keep the key private: anyone who has it could read your insights. It isn't included in exports, so keep a copy in a password manager to use on another device.</p>
      <div class="btnrow"><button class="btn ghost sm" data-act="th-check">Check again</button><button class="btn ghost sm danger" data-act="tk-remove">Remove the key from this device</button></div>
    </details>`;
  }
  const compose = key ? `<section class="sheet pen-edge pen-ink">
      <label class="lab mt0" for="th-text">What's on your mind?</label>
      <textarea id="th-text" class="field" rows="5" maxlength="${MAX_THOUGHT}" data-thdraft placeholder="A decision, a worry, a plan or a topic. For example: should I take the offer now or wait a year?">${esc(UI.thDraft)}</textarea>
      <div class="chips" role="group" aria-label="What kind of help" style="margin-top:10px">${MODES.map(([k, l]) => `<button class="chip" data-act="th-mode" data-mode="${k}" aria-pressed="${UI.thMode === k}">${l}</button>`).join("")}</div>
      <div class="btnrow"><button class="btn pen" data-act="th-send">Send for insights</button><button class="btn ghost" data-act="th-claude-now">Ask Claude now</button></div>
      <p class="small" style="margin:10px 0 0">${ghToken() ? "Sends straight to the repository, sealed. Insights usually arrive within a few minutes."
        : "Opens GitHub with the sealed text filled in: tap <b>Submit new issue</b> there. To send without leaving the app, add a token under Drop a word."}</p>
    </section>` : "";
  show(`<h1>Thoughts</h1>
    <p class="sub">Write down a decision, a worry, a plan or a topic. The next refresh rationalises it and sends back insights: the real question, angles, assumptions to test, risks and next steps.</p>
    ${compose}${setup}
    <div class="spread"><h2>Your thoughts</h2>${key ? `<button class="btn sm ghost" data-act="th-check">Check for insights</button>` : ""}</div>
    ${rows ? `<ul class="rows">${rows}</ul>` : `<p class="sub">Nothing yet. Thoughts you send appear here with their insights.</p>`}`, "today", "pen-ink");
}

async function sendThought() {
  const key = tkGet();
  if (!key) return toast("Create your key first");
  const text = (document.getElementById("th-text")?.value || "").trim();
  if (text.length < 3) return toast("Write a little more first");
  const mode = UI.thMode || "think";
  const id = Vault.newId();
  const at = Date.now();
  let body;
  try {
    const token = await Vault.seal(key, { text: text.slice(0, MAX_THOUGHT), mode, at });
    body = ["<!-- psai-thought -->", "Sealed in the app: only the THOUGHTS_KEY secret can open it.", `id: ${id}`, `kcv: ${await Vault.kcv(key)}`, "", token].join("\n");
  } catch { return toast("This browser can't seal thoughts. Update it, or use the Android app."); }
  const gh = ghToken();
  let issue = null, problem = "";
  if (gh) {
    const btn = $view.querySelector('[data-act="th-send"]');
    if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO_SLUG}/issues`, {
        method: "POST",
        headers: { Authorization: `Bearer ${gh}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Thought", body }),
      });
      if (r.ok) issue = (await r.json()).number;
      else problem = r.status === 401 || r.status === 403 ? "GitHub didn't accept the token." : `GitHub answered ${r.status}.`;
    } catch { problem = "Couldn't reach GitHub."; }
  }
  St.addThought({ id, text: text.slice(0, MAX_THOUGHT), mode, at, via: issue ? "api" : "link", ...(issue ? { issue } : { body }) });
  UI.thDraft = "";
  render();
  if (issue) toast("Sent, sealed. Insights usually arrive within a few minutes.", 4000);
  else {
    openExternal(`${REPO}/issues/new?title=Thought&body=${enc(body)}`);
    toast(`${problem ? `${problem} ` : ""}GitHub opens with the sealed thought filled in: tap Submit new issue`, 5000);
  }
}

/** Open insights from data/thoughts.json with this device's key. Thoughts sent from another device with the same key join the list. */
async function syncThoughts() {
  const key = tkGet();
  if (!key || !THOUGHTS?.items?.length || !Vault.supported()) return 0;
  const T = St.state().thoughts;
  let fresh = 0;
  for (const it of THOUGHTS.items) {
    if (!it?.id || T.gone.includes(it.id)) continue;
    const t = T.list.find((x) => x.id === it.id);
    if (t?.ins) continue;
    if (it.error) { if (t && t.err !== it.error) St.updateThought(it.id, { err: it.error }); continue; }
    if (!it.token) continue;
    try {
      const p = await Vault.open(key, it.token);
      if (!p?.insight) continue;
      const patch = { ins: p.insight, engine: p.engine || it.engine, got: Date.now(), err: null };
      if (t) St.updateThought(it.id, patch);
      else St.addThought({ id: it.id, text: String(p.text || ""), mode: p.mode || "think", at: p.at || (it.at || 0) * 1000, via: "api", ...patch }, false);
      fresh++;
    } catch { /* sealed with a different key */ }
  }
  return fresh;
}

async function checkThoughts(btn) {
  if (btn) { btn.disabled = true; btn.textContent = "Checking…"; }
  try {
    const r = await fetch(`data/thoughts.json?t=${Date.now()}`, { cache: "no-store" });
    if (r.ok) THOUGHTS = await r.json();
  } catch { /* offline: keep what we have */ }
  await ensureKcv();
  const n = await syncThoughts();
  toast(n ? `${n} new insight${n > 1 ? "s" : ""}` : THOUGHTS ? "Up to date" : "Couldn't check right now: try again when you're online");
  render();
}

function viewThought(id) {
  const t = St.state().thoughts.list.find((x) => x.id === id);
  if (!t) return show(`<p class="empty">That thought isn't on this device. <a href="#/thoughts">All thoughts</a></p>`, "today", "pen-ink");
  St.readThought(id);
  const I = t.ins;
  const list = (title, items) => (items?.length ? `<h3>${esc(title)}</h3><div class="prose"><ul>${items.map((x) => `<li>${inline(x)}</li>`).join("")}</ul></div>` : "");
  const status = t.err === "key" ? "This thought was sealed with a different key from the repository's THOUGHTS_KEY, so it couldn't be read. Check the key on the Thoughts screen, then send it again."
    : t.err ? "This thought couldn't be opened by the refresh. Please send it again."
      : t.via === "api" ? "Sent. The insight arrives after the next refresh, usually within a few minutes. Meanwhile you can think it through with Claude."
        : "Not confirmed yet. If you didn't tap Submit new issue on GitHub, send it again from the Thoughts screen.";
  show(`<p class="small mt0"><a href="#/thoughts">All thoughts</a></p>
    <article class="sheet pen-edge pen-ink thought">
      <div class="kicker">${esc(modeName(t.mode))}, ${esc(fmtStamp(t.at))}</div>
      <blockquote class="th-text">${md(t.text)}</blockquote>
      ${I ? `${I.title && !t.text.startsWith(I.title.replace(/…$/, "")) ? `<h1>${esc(I.title)}</h1>` : `<div class="gap"></div>`}
        ${I.question ? `<p class="th-q">${esc(I.question)}</p>` : ""}
        <div class="prose">${md(I.summary)}</div>
        ${(I.angles || []).map((a) => `<h3>${esc(a.name)}</h3><div class="prose"><ul>${(a.points || []).map((x) => `<li>${inline(x)}</li>`).join("")}</ul></div>`).join("")}
        ${list("Beliefs to test", I.believe)}
        ${list("Risks and blind spots", I.risks)}
        ${I.next?.length ? `<h3>Next steps</h3><ul class="checks">${I.next.map((x, i) => `<li><label><input type="checkbox" data-thstep="${esc(id)}" data-i="${i}" ${(t.done || []).includes(i) ? "checked" : ""}> <span>${inline(x)}</span></label></li>`).join("")}</ul>` : ""}
        ${list("Questions to ask", I.ask)}
        ${I.cards?.length ? `<h3>Cards that help</h3><div class="chips">${I.cards.map(cardChip).join("")}</div>` : ""}
        ${t.engine === "claude" ? `<p class="small">Insight written by Claude.</p>` : t.engine === "basic" ? `<p class="small">A structured breakdown. Add an ANTHROPIC_API_KEY secret for full insights from Claude, or go deeper below.</p>` : ""}`
      : `<p>${esc(status)}</p>`}
      <div class="btnrow"><a class="btn pen" href="${esc(claudeThink(t.text, t.mode, I))}" target="_blank" rel="noopener">${I ? "Go deeper with Claude" : "Think it through with Claude now"}</a>
        <button class="btn ghost danger" data-act="th-del" data-id="${esc(id)}">Delete</button></div>
    </article>`, "today", "pen-ink");
}

function newCardsMixed(limit) {
  const queues = TRACKS.map((t) => St.newIds(NEW_ORDER[t]));
  const out = [];
  for (let i = 0; out.length < limit && queues.some((q) => q.length); i++) {
    const q = queues[i % queues.length];
    if (q.length) out.push(q.shift());
  }
  return out;
}

function idsForStudy(src) {
  const newLeft = St.newLeftToday();
  if (src === "due") return St.dueIds([...CARDS.keys()]).slice(0, 50);
  if (src === "new") return newCardsMixed(Math.min(10, newLeft));
  if (src === "more") return newCardsMixed(5);
  if (src === "drop") return currentDrop().cards.slice();
  if (src === "mistakes") return LAST_MISTAKES.filter((id) => CARDS.has(id));
  if (src === "inbox") return inboxCards().map((c) => c.id).filter((id) => !St.state().cards[id] || St.state().cards[id].d <= Date.now()).slice(0, 20);
  const [kind, track, ...rest] = src.split(":");
  const cat = rest.join(":");
  if (kind === "qa") {
    const pool = qaIds(track);
    return [...St.dueIds(pool), ...shuffle(St.newIds(pool), Math.random)].slice(0, 10);
  }
  const pool = kind === "cat" ? BY_CAT.get(`${track}|${cat}`) || [] : learnIds(track);
  const due = St.dueIds(pool).slice(0, 25);
  const fresh = (kind === "cat" ? byLevel(St.newIds(pool)) : St.newIds(NEW_ORDER[track] || pool)).slice(0, kind === "cat" ? 12 : Math.max(5, Math.min(12, newLeft)));
  return [...due, ...fresh];
}

function studyTitle(src) {
  if (src === "due") return "Review due cards";
  if (src === "new" || src === "more") return "Learn new cards";
  if (src === "drop") return currentDrop().label;
  if (src === "mistakes") return "Cards you missed";
  if (src === "inbox") return "Your words";
  const [kind, track, ...rest] = src.split(":");
  if (kind === "qa") return "Interview practice";
  return kind === "cat" ? rest.join(":") : trackName(track);
}

function viewStudy(src) {
  if (!SESSION || SESSION.kind !== "study" || SESSION.src !== src) {
    SESSION = { kind: "study", src, ids: idsForStudy(src), i: 0, flipped: false, first: {}, xp0: St.state().xp };
  }
  const S = SESSION;
  const title = studyTitle(src);
  if (!S.ids.length) {
    const msg = src === "due" ? "Nothing is due. New cards become due after you study them."
      : src === "new" ? "You've hit today's new-card limit. Reviews keep your streak alive, or learn 5 more anyway."
        : src === "mistakes" ? "No missed cards from your last quiz." : "Nothing to study in this set right now.";
    return show(`<h1>${esc(title)}</h1><div class="sheet empty"><p>${msg}</p><div class="btnrow">
      ${src === "new" ? `<a class="btn" href="#/study/more">Learn 5 more</a>` : `<a class="btn" href="#/study/new">Learn new cards</a>`}
      <a class="btn ghost" href="#/today">Back to Today</a></div></div>`, "today");
  }
  if (S.i >= S.ids.length) {
    if (src === "drop" && S.dropMsg === undefined) S.dropMsg = St.recordDrop(currentDrop().id) ? "<p>Drop collected: +30 XP.</p>" : "";
    const gained = St.state().xp - S.xp0;
    const firsts = Object.values(S.first);
    const known = firsts.filter((g) => g !== "again").length;
    const missed = firsts.length - known;
    return show(`<h1>${esc(title)}</h1><div class="sheet pen-edge pen-ink">
      <div class="score-big">${known}/${firsts.length}</div>
      <p>Known on the first pass. ${missed ? `${missed} card${missed > 1 ? "s" : ""} will come back in your reviews soon.` : "Clean sweep."}</p>
      ${S.dropMsg || ""}<p class="small">XP this session: +${gained}</p>
      <div class="btnrow"><a class="btn" href="#/today">Back to Today</a><button class="btn ghost" data-act="restart">Study again</button></div></div>`, "today");
  }
  const c = CARDS.get(S.ids[S.i]);
  const tab = c.track;
  const qa = isQA(c);
  show(`<h1>${esc(title)}</h1>
    <div class="progress-line"><span>${S.i + 1} of ${S.ids.length}</span>${meter((S.i / S.ids.length) * 100)}</div>
    <section class="sheet flash pen-edge ${PEN[c.track]}" aria-live="polite">
      <div class="kicker">${esc(qa ? c.cat.replace(/^Interview: /, "Interview question: ") : `${trackName(c.track)}, ${c.cat}`)}</div>
      <div class="term${qa ? " question" : ""}">${esc(c.term)}</div>
      ${S.flipped && qa ? `<div class="answer">${qaBody(c, St.state().notes[c.id])}</div>
        <div class="rate">
          <button class="btn ghost" data-act="rate" data-g="again">Couldn't answer<small>${St.nextIntervalLabel(c.id, "again")}</small></button>
          <button class="btn ghost" data-act="rate" data-g="hard">Shaky<small>${St.nextIntervalLabel(c.id, "hard")}</small></button>
          <button class="btn pen" data-act="rate" data-g="good">Nailed it<small>${St.nextIntervalLabel(c.id, "good")}</small></button>
        </div>`
      : S.flipped ? `<div class="answer">
          <div class="prose">${md(c.def)}</div>
          ${c.why ? `<h4>Why it matters</h4><div class="prose">${md(c.why)}</div>` : ""}
          ${c.f ? `<h4>${fLabel(c)}</h4><div class="formula">${esc(c.f)}</div>` : ""}
          ${c.ex ? `<h4>Example</h4><div class="prose">${md(c.ex)}</div>` : ""}
        </div>
        <div class="rate">
          <button class="btn ghost" data-act="rate" data-g="again">Again<small>${St.nextIntervalLabel(c.id, "again")}</small></button>
          <button class="btn ghost" data-act="rate" data-g="hard">Hard<small>${St.nextIntervalLabel(c.id, "hard")}</small></button>
          <button class="btn pen" data-act="rate" data-g="good">Knew it<small>${St.nextIntervalLabel(c.id, "good")}</small></button>
        </div>`
      : `<p class="small">${qa ? "Answer out loud in under two minutes, then check." : "Say the definition out loud, then check."}</p><div class="grow"></div><button class="btn pen wide" data-act="flip">Show answer</button>`}
    </section>
    <p class="small" style="margin-top:10px">Keys: Space shows the answer; 1, 2, 3 rate it.</p>`, navTab(tab), PEN[c.track]);
}

// ---------------------------------------------------------------- quiz engine
function cardQuestion(c, rng) {
  const sameCat = (BY_CAT.get(`${c.track}|${c.cat}`) || []).filter((id) => id !== c.id).map((id) => CARDS.get(id));
  const sameTrack = learnIds(c.track).filter((id) => id !== c.id).map((id) => CARDS.get(id));
  const others = sameCat.length >= 3 ? sameCat : sameTrack;
  const names = (x) => [x.term, shortTerm(x.term), ...x.aka];
  const roll = rng();
  if (c.f && roll < 0.3) {
    const fpool = sameTrack.filter((x) => x.f && x.f !== c.f);
    if (fpool.length >= 3) {
      const opts = shuffle([c.f, ...sample(rng, fpool, 3).map((x) => x.f)], rng);
      return { q: `Which ${{ soft: "structure", mind: "sequence", mentalist: "method" }[c.track] || "formula"} belongs to **${shortTerm(c.term)}**?`, opts, ans: opts.indexOf(c.f), mono: true, exp: `${shortTerm(c.term)}: ${c.f}`, cardId: c.id, lvl: c.lvl, track: c.track };
    }
  }
  if (roll < 0.62) {
    const wrong = sample(rng, others.filter((x) => shortTerm(x.term) !== shortTerm(c.term)), 3);
    const opts = shuffle([shortTerm(c.term), ...wrong.map((x) => shortTerm(x.term))], rng);
    const clue = maskTerms(firstSentence(c.def, 230), names(c));
    return { q: `Which term fits this description?\n“${clue}”`, opts, ans: opts.indexOf(shortTerm(c.term)), exp: c.why || "", cardId: c.id, lvl: c.lvl, track: c.track };
  }
  const wrong = sample(rng, others, 3);
  const opt = (x) => maskTerms(firstSentence(x.def, 170), names(x));
  const right = opt(c);
  const opts = shuffle([right, ...wrong.map(opt)].filter((v, i, a) => a.indexOf(v) === i), rng);
  return { q: `What best describes **${shortTerm(c.term)}**?`, opts, ans: opts.indexOf(right), exp: c.why || "", cardId: c.id, lvl: c.lvl, track: c.track };
}

function scenarioItem(q, rng) {
  const opts = shuffle([q.ok, ...sample(rng, q.no, 3)], rng);
  return { q: q.q, opts, ans: opts.indexOf(q.ok), exp: q.exp, lvl: q.lvl, track: q.track, scenario: true };
}

const drillAsItem = (d, track) => ({ q: d.q, opts: d.opts, ans: d.ans, steps: d.steps, lvl: 2, track, drill: true });

function buildQuiz(src, n = 10) {
  const rng = Math.random;
  let pool, scen;
  if (src === "mistakes") {
    pool = LAST_MISTAKES.map((id) => CARDS.get(id)).filter(Boolean);
    scen = [];
  } else {
    const [kind, track, ...rest] = src.split(":");
    const cat = rest.join(":");
    pool = (kind === "cat" ? BY_CAT.get(`${track}|${cat}`) || [] : learnIds(track)).map((id) => CARDS.get(id)).filter((c) => !isQA(c));
    scen = LIB.questions.filter((q) => q.track === track && (kind !== "cat" || q.cat === cat));
  }
  const items = [];
  const nScen = Math.min(scen.length, Math.round(n * 0.35));
  sample(rng, scen, nScen).forEach((q) => items.push(scenarioItem(q, rng)));
  for (const c of sample(rng, pool, n - items.length)) items.push(cardQuestion(c, rng));
  return shuffle(items, rng);
}

// ---------------------------------------------------------------- daily sets
// A set is 10 questions you haven't had yet plus one guesstimate puzzle. The store hands out a new set each day,
// but only once the previous set is finished; an unfinished set carries over.
const SET_SCEN = 4, SET_CARDS = 3;

/** Never-seen items first (in random order), otherwise the one seen longest ago. */
function staleFirst(rng, pool, seenArr) {
  if (!pool.length) return null;
  const pos = new Map(seenArr.map((id, i) => [id, i]));
  const unseen = pool.filter((x) => !pos.has(x.id));
  if (unseen.length) return pick(rng, unseen);
  return pool.reduce((a, b) => (pos.get(a.id) <= pos.get(b.id) ? a : b));
}

function buildSet(n) {
  if (!LIB?.cards?.length) return null;
  const D = St.state().sets;
  const rng = rngFrom(`set-${n}`);
  const qs = LIB.questions || [];
  const items = [];
  const seen = { q: [], n: [], g: [] };
  // scenario questions: ones the refresh wrote recently come first, then one from each track in turn
  const scen = qs.filter((q) => q.added && !D.seenQ.includes(q.id)).sort((a, b) => b.added.localeCompare(a.added)).slice(0, SET_SCEN);
  for (let k = 0; scen.length < SET_SCEN && k < TRACKS.length * 2; k++) {
    const t = TRACKS[(n * SET_SCEN + k) % TRACKS.length];
    if (k < TRACKS.length && scen.some((q) => q.track === t)) continue;
    const q = staleFirst(rng, qs.filter((x) => x.track === t && !scen.includes(x)), D.seenQ);
    if (q) scen.push(q);
  }
  for (const q of scen) { items.push({ ...scenarioItem(q, rng), fresh: !!q.added }); seen.q.push(q.id); }
  // cards you haven't learnt yet, from three more tracks
  for (let k = 0, got = 0; got < SET_CARDS && k < TRACKS.length; k++) {
    const t = TRACKS[(n * SET_CARDS + k + 1) % TRACKS.length];
    const fresh = St.newIds(NEW_ORDER[t]).filter((id) => !id.startsWith("custom:") && !CARDS.get(id)?.inbox && !isQA(CARDS.get(id)));
    const id = fresh[0] || pick(rng, learnIds(t));
    if (!id) continue;
    items.push(cardQuestion(CARDS.get(id), rng));
    got++;
  }
  // two worked problems and a fingertip number
  items.push(drillAsItem(drillItem("math", rng), "consult"));
  const other = ["pm", "data", "saas", "mentalist"][n % 4];
  items.push(drillAsItem(drillItem(other, rng), other));
  const num = staleFirst(rng, numberPool(""), D.seenN);
  if (num) { items.push({ ...numberQuestion(num, rng), lvl: 2, track: "consult", drill: true }); seen.n.push(num.id); }
  // the puzzle: a new one the refresh wrote, a classic every third set, otherwise the next type in the rotation
  const tried = St.state().guesses;
  const curated = (LIB.guesses || []).filter((g) => !D.seenG.includes(g.id) && !tried[g.id]);
  const freshG = curated.filter((g) => g.added).sort((a, b) => b.added.localeCompare(a.added));
  let puzzle = freshG.length ? { id: freshG[0].id } : curated.length && n % 3 === 1 ? { id: pick(rng, curated).id } : null;
  for (let k = 0; !puzzle && k < GUESS_ORDER.length; k++) {
    const key = GUESS_ORDER[(n + k) % GUESS_ORDER.length];
    for (let t = 0; t < 8 && !puzzle; t++) {
      const g = guessItem(rngFrom(`set-${n}-${key}-${t}`), key);
      if (!D.seenG.includes(`gen:${g.q}`)) puzzle = { gen: g };
    }
  }
  puzzle ||= { gen: guessItem(rng) };
  seen.g.push(puzzle.id || `gen:${puzzle.gen.q}`);
  return { items: shuffle(items, rng), puzzle, seen };
}

/** The current set's puzzle as { g, gen }, or null if a curated one has left the library. */
function setPuzzle() {
  const P = St.state().sets.puzzle;
  if (!P) return null;
  if (P.gen) return { g: P.gen, gen: true };
  const g = (LIB.guesses || []).find((x) => x.id === P.id);
  return g ? { g, gen: false } : null;
}

function setTile() {
  const st = St.ensureSet(buildSet);
  if (!st.total) return `<a class="tile pen-consult" href="#/daily"><span>Daily set</span><span class="big">…</span><b>Loading</b></a>`;
  const left = st.total - st.answered + (st.puzzle && !st.guess ? 1 : 0);
  if (st.done) return `<a class="tile pen-consult done" href="#/daily"><span>Daily set ${st.n}</span><span class="big">${st.score}/${st.total}</span><b>Done. New set tomorrow</b></a>`;
  const note = st.carried ? "Carried over: finish to unlock today's" : st.answered ? "to go" : `${st.total} questions and a puzzle`;
  return `<a class="tile pen-consult hot" href="#/daily"><span>Daily set ${st.n}</span><span class="big">${left}</span><b>${note}</b></a>`;
}

function viewDaily() {
  const finishedHere = SESSION?.kind === "set" && SESSION.finished && SESSION.n === St.state().sets.n;
  const st = finishedHere ? St.setState() : St.ensureSet(buildSet);
  const D = St.state().sets;
  if (!D.items.length) return show(`<h1>Daily set</h1><p class="empty">The questions are still loading. Try again in a moment.</p>`, "today", "pen-consult");
  let S = SESSION;
  if (!S || S.kind !== "set" || S.n !== D.n) {
    S = SESSION = { kind: "set", n: D.n, items: D.items, i: 0, picked: null, score: D.score, mistakes: [], xp0: St.state().xp, input: "", approach: "", result: null };
  }
  const open = D.items.findIndex((_, i) => !Number.isInteger(D.ans[i]));
  if (S.picked === null) S.i = open === -1 ? D.items.length : open;
  S.score = D.score;
  const title = `Daily set ${D.n}`;
  const sub = st.carried ? `Carried over from ${shortDate(D.at)}. Finish it to unlock today's set.`
    : S.i === 0 && S.picked === null ? `${D.items.length} questions you haven't had yet, then a guesstimate puzzle. A new set arrives each day once this one is done.` : "";
  if (S.i < D.items.length) return sessionQuizView({ title, sub, tab: "today", pen: "pen-consult", last: "On to the puzzle", onFinish: () => {} });
  if (S.mistakes.length) LAST_MISTAKES = S.mistakes.slice();
  const P = setPuzzle();
  if (!P && !D.guess) { St.puzzleSet({ skip: true }); return viewDaily(); }
  if (D.guess && !S.result) S.result = D.guess.skip ? { you: null, score: null } : { you: D.guess.you, score: scoreGuess(D.guess.you, P ? guessMeta(P.g, P.gen).ref : 0) };
  if (!D.guess) {
    return show(`<h1>${esc(title)}</h1>
      ${sub ? `<p class="sub">${esc(sub)}</p>` : ""}
      <div class="progress-line"><span>Questions: ${D.score}/${D.items.length} right</span>${meter(100)}<span>Last step</span></div>
      <div class="kicker pen-consult">${P.gen ? "Puzzle of the day" : esc(P.g.type || "Guesstimate")}</div>
      <h2 class="mt0">${esc(guessMeta(P.g, P.gen).title)}</h2>
      ${guessFormHTML(P.g, P.gen, S)}`, "today", "pen-consult");
  }
  // the set is finished
  const now = St.setState();
  const verdict = S.result?.score ? `Puzzle: ${S.result.score.label}` : "Puzzle: answer revealed";
  const next = now.done && !now.waiting
    ? `<p>Today's set is ready.</p><div class="btnrow"><button class="btn pen" data-act="set-next">Start set ${D.n + 1}</button></div>`
    : `<p class="mt0">Set ${D.n + 1} unlocks tomorrow.</p>`;
  show(`<h1>${esc(title)}</h1>
    <section class="sheet pen-edge pen-consult">
      <div class="spread"><span class="score-big">${D.score}/${D.items.length}</span><span class="small">${esc(verdict)}</span></div>
      <p>Set complete: +50 XP.${D.score >= 8 ? " Strong set." : D.score >= 5 ? " Solid: the misses are in your review queue." : " Worth reviewing the misses."}</p>
      ${next}
      <div class="btnrow">${S.mistakes.length ? `<a class="btn ghost" href="#/study/mistakes">Study the ${S.mistakes.length} you missed</a>` : ""}<a class="btn ghost" href="#/today">Back to Today</a></div>
    </section>
    ${P ? `<h2>The puzzle</h2><p class="sub">${esc(guessMeta(P.g, P.gen).title)}</p>${guessResultHTML(P.g, P.gen, S.result, S.approach)}` : ""}
    <h2>Want more today?</h2>
    <ul class="rows">
      <li><a class="row pen-consult" href="#/guess/new"><div class="row-t">Improvise a guesstimate</div><div class="row-d">A fresh market-sizing problem with a worked driver tree.</div></a></li>
      <li><a class="row pen-ink" href="#/study/due"><div class="row-t">Review what's due</div><div class="row-d">Spaced repetition on the cards you've met.</div></a></li>
    </ul>`, "today", "pen-consult");
}

function questionHTML(it, picked) {
  const answered = picked !== null && picked !== undefined;
  const opts = it.opts.map((o, i) => {
    const cls = answered ? (i === it.ans ? " ok" : i === picked ? " bad" : "") : "";
    return `<button class="opt${cls}${it.mono ? " mono" : ""}" data-act="opt" data-i="${i}" ${answered ? "disabled" : ""}><span class="sr-only">Option ${i + 1}: </span>${inline(o)}</button>`;
  }).join("");
  let fb = "";
  if (answered) {
    const ok = picked === it.ans;
    const expl = it.steps ? `<ol class="steps">${it.steps.map((s) => `<li>${inline(s)}</li>`).join("")}</ol>` : it.exp ? `<div class="prose" style="margin-top:4px">${md(it.exp)}</div>` : "";
    const link = it.cardId ? `<p class="small" style="margin:8px 0 0"><a href="#/card/${enc(it.cardId)}">Open the card</a></p>` : "";
    fb = `<div class="feedback" role="status"><b class="${ok ? "good" : "bad"}">${ok ? "Correct." : `Not quite. Answer: ${inline(it.opts[it.ans])}`}</b>${expl}${link}</div>`;
  }
  return `<div class="q">${md(it.q)}</div><div class="opts">${opts}</div>${fb}`;
}

function sessionQuizView({ title, tab, pen, onFinish, sub = "", last = "See results" }) {
  const S = SESSION;
  if (S.i >= S.items.length) return onFinish();
  const it = S.items[S.i];
  const answered = S.picked !== null;
  const timer = S.kind === "drill" ? `<span class="timer" id="timer">${mmss((Date.now() - S.t0) / 1000)}</span>` : "";
  show(`<h1>${esc(title)}</h1>
    ${sub ? `<p class="sub">${esc(sub)}</p>` : ""}
    <div class="progress-line"><span>${S.i + 1} of ${S.items.length}</span>${meter((S.i / S.items.length) * 100)}<span>${S.score} right</span>${timer}</div>
    <section class="sheet pen-edge ${PEN[it.track] || pen}">
      ${it.fresh ? `<div class="kicker">New question</div>` : it.scenario ? `<div class="kicker">${["soft", "mind", "mentalist"].includes(it.track) ? "Scenario" : "Interview scenario"}</div>` : it.drill ? `<div class="kicker">Worked problem</div>` : ""}
      ${questionHTML(it, S.picked)}
      ${answered ? `<div class="btnrow"><button class="btn pen" data-act="next">${S.i + 1 < S.items.length ? "Next question" : esc(last)}</button></div>` : ""}
    </section>
    <p class="small" style="margin-top:10px">Keys: 1–4 to answer, Enter for next.</p>`, tab, pen);
  if (S.kind === "drill" && !answered) {
    TICK = setInterval(() => {
      const el = document.getElementById("timer");
      if (el) el.textContent = mmss((Date.now() - S.t0) / 1000);
    }, 1000);
  }
}

function finishSummary(title, extra, tab, pen) {
  const S = SESSION;
  const gained = St.state().xp - S.xp0;
  show(`<h1>${esc(title)}</h1><div class="sheet pen-edge ${pen}">
    <div class="score-big">${S.score}/${S.items.length}</div>
    ${extra}
    <p class="small">XP this round: +${gained}</p>
    <div class="btnrow">
      ${S.mistakes.length ? `<a class="btn" href="#/study/mistakes">Study the ${S.mistakes.length} you missed</a>` : ""}
      <button class="btn ghost" data-act="restart">Go again</button>
      <a class="btn ghost" href="#/today">Back to Today</a>
    </div></div>`, tab, pen);
}

function viewQuiz(src) {
  if (!SESSION || SESSION.kind !== "quiz" || SESSION.src !== src) {
    SESSION = { kind: "quiz", src, items: buildQuiz(src), i: 0, picked: null, score: 0, mistakes: [], xp0: St.state().xp };
  }
  const [kind, track, ...rest] = src.split(":");
  const title = src === "mistakes" ? "Quiz: missed cards" : kind === "cat" ? `Quiz: ${rest.join(":")}` : `Quiz: ${trackName(track)}`;
  const tab = navTab(track) || "today";
  const pen = PEN[track] || "pen-ink";
  if (!SESSION.items.length) return show(`<h1>${esc(title)}</h1><p class="empty">No questions available for this set yet.</p>`, tab, pen);
  sessionQuizView({
    title, tab, pen,
    onFinish: () => { LAST_MISTAKES = SESSION.mistakes.slice(); if (track === "mentalist") St.markDrill("quiz"); finishSummary(title, `<p>${SESSION.score >= 8 ? "Strong round." : SESSION.score >= 5 ? "Solid. The misses are now in your review queue." : "Worth another pass: study the misses, then retry."}</p>`, tab, pen); },
  });
}

function viewDrill(spec) {
  const [set, ...rest] = spec.split(":");
  const topic = rest.join(":");
  const meta = DRILL_META[set];
  if (!meta) return location.replace("#/today");
  if (!SESSION || SESSION.kind !== "drill" || SESSION.src !== spec) {
    const items = set === "numbers" ? numberSprint(topic)
      : Array.from({ length: 10 }, () => drillAsItem(drillItem(set, Math.random, topic || undefined), meta.track));
    SESSION = { kind: "drill", src: spec, set, items, i: 0, picked: null, score: 0, mistakes: [], xp0: St.state().xp, t0: Date.now() };
  }
  const title = `${meta.short}${topic ? `: ${topic}` : ""}`;
  const { tab, pen } = meta;
  sessionQuizView({
    title, tab, pen,
    onFinish: () => {
      if (!SESSION.secs) {
        SESSION.secs = Math.round((Date.now() - SESSION.t0) / 1000);
        SESSION.best = St.recordDrillSprint(set, SESSION.score, SESSION.secs);
        if (set === "numbers") St.markDrill("numbers");
        if (set === "mentalist") { St.markDrill("maths"); St.markDrill(`maths:${{ "Quick tricks": "tricks", "Day of the week": "calendar", "Cube roots": "cubes" }[topic] || ""}`); }
      }
      finishSummary(title, `<p>Time: ${mmss(SESSION.secs)}${SESSION.best ? ". New personal best." : "."}${SESSION.score >= 8 ? " Sprint bonus: +20 XP." : ""}</p>`, tab, pen);
    },
  });
}

// ---------------------------------------------------------------- drop
function viewDrop() {
  const d = currentDrop();
  const done = St.state().drops[d.id];
  const cs = LIB.cases.find((c) => c.id === d.case);
  const gs = LIB.guesses.find((g) => g.id === d.guess);
  const rows = d.cards.map((id) => {
    const c = CARDS.get(id);
    const why = d.why?.[id];
    return `<li><a class="row ${PEN[c.track]}" href="#/card/${enc(id)}"><div class="row-t"><span>${esc(c.term)}</span>${tray(St.boxOf(id))}</div><div class="row-m">${esc(trackName(c.track))}, ${esc(c.cat)}${why ? `. ${esc(why)}` : ""}</div></a></li>`;
  }).join("");
  show(`<h1>${esc(d.label)}</h1>
    <p class="sub">${d.at ? `Released ${fmtClock(d.at)}. ` : ""}A new drop arrives four times a day: fresh cards picked from this week's AI news plus a rotation through every track.</p>
    <div class="sheet pen-edge pen-ai">
      <h2 class="mt0">${d.cards.length} cards</h2>
      <p class="sub">${done ? "Collected. Study them again any time." : "Study all of them to collect this drop (+30 XP)."}</p>
      <a class="btn pen wide" href="#/study/drop">${done ? "Study again" : "Study this drop"}</a>
    </div>
    <ul class="rows" style="margin-top:12px">${rows}</ul>
    <h2>Also in this drop</h2>
    <ul class="rows">
      ${cs ? `<li><a class="row pen-consult" href="#/case/${enc(cs.id)}"><div class="row-t">Case: ${esc(cs.title)}</div><div class="row-m">${esc(cs.type || "")}, about ${cs.time || 25} minutes</div></a></li>` : ""}
      ${gs ? `<li><a class="row pen-consult" href="#/guess/${enc(gs.id)}"><div class="row-t">Guesstimate: ${esc(gs.title)}</div><div class="row-m">${esc(gs.type || "")}</div></a></li>` : ""}
    </ul>`, "today", "pen-ai");
}

// ---------------------------------------------------------------- case player
const CASE_FLOW = [
  ["prompt", "The case", null],
  ["clarify", "Clarifying questions", "What would you ask before structuring? Note two to four questions."],
  ["structure", "Structure", "Sketch your issue tree: three or four MECE branches."],
  ["data", "Data you're given", null],
  ["analysis", "Analysis", "Run the numbers. What's the so-what?"],
  ["reco", "Recommendation", "Give a 60-second answer: decision, reasons, risks, next steps."],
];

function viewCase(id) {
  const c = LIB.cases.find((x) => x.id === id);
  if (!c) return show(`<p class="empty">Case not found.</p>`, "consult", "pen-consult");
  if (!SESSION || SESSION.kind !== "case" || SESSION.src !== id) SESSION = { kind: "case", src: id, step: 0, notes: {}, t0: Date.now(), rated: false };
  const S = SESSION;
  const flow = CASE_FLOW.filter(([k]) => c[k]);
  const shown = flow.slice(0, S.step + 1).map(([k, label]) =>
    `<section class="sheet case-step pen-consult"><h3>${label}</h3><div class="prose">${md(c[k])}</div>${S.notes[k] ? `<p class="small">Your notes: ${esc(S.notes[k])}</p>` : ""}</section>`).join("");
  const next = flow[S.step + 1];
  let action = "";
  if (next) {
    action = next[2]
      ? `<div class="yourmove pen-consult"><p>Your move: ${esc(next[2])}</p>
          <label class="sr-only" for="note">Your notes</label><textarea id="note" class="field" data-note="${next[0]}" placeholder="Jot it down; it's kept for this session.">${esc(S.notes[next[0]] || "")}</textarea>
          <div class="btnrow"><button class="btn pen" data-act="reveal">Reveal ${esc(next[1].toLowerCase())}</button></div></div>`
      : `<div class="btnrow"><button class="btn pen" data-act="reveal">Show ${esc(next[1].toLowerCase())}</button></div>`;
  } else {
    const extras = [["tests", "What the interviewer is testing"], ["traps", "Common traps"], ["fingertips", "Keep at your fingertips"]]
      .filter(([k]) => c[k]).map(([k, l]) => `<section class="sheet case-step pen-consult"><h3>${l}</h3><div class="prose">${md(c[k])}</div></section>`).join("");
    const mins = Math.max(1, Math.round((Date.now() - S.t0) / 60000));
    action = `${extras}<div class="sheet" style="margin-top:12px"><h3 class="mt0">How did you do? (${mins} min)</h3>
      ${S.rated ? `<p>Saved. Try another case, or come back to this one in a week.</p><div class="btnrow"><a class="btn" href="#/consult/cases">More cases</a></div>`
        : `<div class="rate">
          <button class="btn ghost" data-act="caserate" data-r="1">Missed it<small>+10 XP</small></button>
          <button class="btn ghost" data-act="caserate" data-r="2">Partly<small>+25 XP</small></button>
          <button class="btn pen" data-act="caserate" data-r="3">Nailed it<small>+40 XP</small></button></div>`}</div>`;
  }
  show(`<p class="small mt0"><a href="#/consult/cases">Back to cases</a></p>
    <h1>${esc(c.title)}</h1>
    <div class="meta pen-consult">${[c.type, c.firm, `${c.time || 25} min`, ["", "Warm-up", "Interview level", "Stretch"][c.lvl]].filter(Boolean).map((t) => `<span class="chip static">${esc(t)}</span>`).join("")}</div>
    ${shown}${action}`, "consult", "pen-consult");
}

// ---------------------------------------------------------------- guesstimates
function ratioBar(you, ref) {
  const pos = (v) => Math.max(0, Math.min(100, ((Math.log10(v / ref) + 1) / 2) * 100));
  return `<div class="ratio pen-consult" aria-hidden="true"><div class="zone" style="left:${pos(ref / 2)}%;width:${pos(ref * 2) - pos(ref / 2)}%"></div><div class="axis"></div><div class="ref" style="left:50%"></div><div class="you" style="left:${pos(you)}%"></div></div>
    <div class="ratio-l"><span>10× low</span><span>reference</span><span>10× high</span></div>`;
}

function guessMeta(g, gen) {
  const isMoney = gen ? g.money : /₹/.test(g.answer || "");
  return {
    title: gen ? g.q : g.title, ref: gen ? g.ref : g.ans, isMoney,
    fmt: (v) => (isMoney ? `₹${fmtBig(v)} (₹${fmtIntl(v)})` : g.mw ? `${fmtIN(v, 0)} MW` : fmtBoth(v)),
  };
}

function guessFormHTML(g, gen, S) {
  const parsed = parseNum(S.input);
  return `<div class="sheet pen-edge pen-consult">
      <p class="sub mt0">Structure it first: segment, state assumptions, calculate, sanity-check. Then commit to a number.${gen ? " Assumptions are revealed after you answer." : ""}</p>
      <label class="lab" for="g-in">Your estimate${gen ? ` (${esc(g.unit)})` : ""}</label>
      <input id="g-in" class="field" inputmode="decimal" autocomplete="off" placeholder="e.g. 8 lakh, 1.2M, 3 crore, 45000" value="${esc(S.input)}" data-guess-input>
      <p class="small" id="g-parsed" style="margin:6px 0 0">${parsed ? `Reads as ${esc(fmtBoth(parsed))}` : "Use lakh, crore, k, M or B if you like."}</p>
      <label class="lab" for="g-app">Your approach (optional)</label>
      <textarea id="g-app" class="field" data-guess-approach placeholder="Population → households → share that…">${esc(S.approach)}</textarea>
      <div class="btnrow"><button class="btn pen" data-act="guess-check" ${parsed ? "" : "disabled"}>Check my estimate</button><button class="btn ghost" data-act="guess-skip">Show the answer</button></div>
    </div>`;
}

function guessResultHTML(g, gen, r, mine) {
  const m = guessMeta(g, gen);
  const approach = gen ? `<ol class="steps">${g.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : `<div class="prose">${md(g.approach)}</div>`;
  const assume = gen ? `<h3>Assumptions used</h3><table class="assume">${g.assume.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join("")}</table>` : "";
  return `<div class="sheet pen-edge pen-consult">
      ${r?.score ? `<div class="spread"><span class="score-big" style="font-size:40px">${esc(r.score.label)}</span><span class="small">+${r.score.xp} XP</span></div>
        <p>You said <b>${esc(m.isMoney ? m.fmt(r.you) : fmtBoth(r.you))}</b>; the reference is <b>${esc(m.fmt(m.ref))}</b>. ${r.score.ratio < 1.05 ? "Spot on." : `You're ${r.score.ratio >= 10 ? fmtIN(Math.round(r.score.ratio), 0) : trimNum(r.score.ratio, 1)}× ${r.you > m.ref ? "high" : "low"}.`}</p>${ratioBar(r.you, m.ref)}`
        : `<p>Reference answer: <b>${esc(m.fmt(m.ref))}</b></p>`}
      ${!gen ? `<p class="sub">${esc(g.answer)}</p>` : ""}
      <h3>A strong approach</h3>${approach}${assume}
      ${!gen && g.check ? `<h3>Sanity check</h3><div class="prose">${md(g.check)}</div>` : ""}
      <h3>Tip</h3><p>${esc(gen ? g.tip : g.tips || "")}</p>
      ${mine ? `<h3>Your approach</h3><p class="small">${esc(mine)}</p>` : ""}
    </div>`;
}

function viewGuess(id) {
  const gen = id === "new";
  if (!SESSION || SESSION.kind !== "guess" || SESSION.src !== id) {
    SESSION = { kind: "guess", src: id, item: gen ? guessItem(Math.random) : LIB.guesses.find((g) => g.id === id), input: "", approach: "", result: null };
  }
  const S = SESSION;
  const g = S.item;
  if (!g) return show(`<p class="empty">Guesstimate not found.</p>`, "consult", "pen-consult");
  const body = !S.result ? guessFormHTML(g, gen, S)
    : `${guessResultHTML(g, gen, S.result, S.approach)}
      <div class="btnrow">${gen ? `<button class="btn pen" data-act="guess-new">Another guesstimate</button>` : `<a class="btn pen" href="#/guess/new">Improvise a new one</a>`}<a class="btn ghost" href="#/consult/guess">All guesstimates</a></div>`;
  show(`<p class="small mt0"><a href="#/consult/guess">Back to guesstimates</a></p>
    <div class="kicker pen-consult">${gen ? "Improvised" : esc(g.type || "Guesstimate")}</div>
    <h1>${esc(guessMeta(g, gen).title)}</h1>${body}`, "consult", "pen-consult");
}

// ---------------------------------------------------------------- me
function viewMe() {
  const s = St.state();
  const li = St.levelInfo();
  const all = [...CARDS.keys()];
  const ms = St.mastery(all);
  const acc = s.quiz.n ? Math.round((s.quiz.ok / s.quiz.n) * 100) + "%" : "–";
  const bars = TRACKS.map((t) => {
    const m = St.mastery(BY_TRACK[t]);
    const cats = catsOf(t).map((c) => { const cm = St.mastery(BY_CAT.get(`${t}|${c}`) || []); return `<div class="bar"><div class="bar-h"><span>${esc(c)}</span><span>${cm.m}/${cm.total}</span></div>${meter((cm.m / Math.max(1, cm.total)) * 100)}</div>`; }).join("");
    return `<details class="${PEN[t]}"><summary class="bar"><div class="bar-h"><span><b>${esc(trackName(t))}</b></span><span>${m.m}/${m.total} mastered, ${m.l} learning</span></div>${meter((m.m / Math.max(1, m.total)) * 100)}</summary><div style="padding-left:12px">${cats}</div></details>`;
  }).join("");
  const badges = St.BADGES.map((b) => `<div class="badge${s.badges[b.id] ? " got" : ""} pen-ai"><b>${esc(b.name)}</b>${esc(b.desc)}</div>`).join("");
  const ladder = St.TITLES.map((t, i) => {
    const lvl = i + 1;
    const cls = lvl < li.level ? "got" : lvl === li.level ? "now" : "";
    return `<li class="${cls}"><span>Level ${lvl}: ${esc(t)}</span><span>${fmtIN(St.LEVELS[i], 0)} XP</span></li>`;
  }).join("");
  const sel = (key, opts) => `<select class="field" data-setting="${key}">${opts.map(([v, l]) => `<option value="${v}" ${String(s.settings[key]) === String(v) ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  show(`<h1>Your progress</h1>
    <section class="sheet pen-edge pen-ai">
      <div class="kicker">Level ${li.level}</div>
      <h2 class="mt0">${esc(li.title)}</h2>
      ${meter((li.into / li.span) * 100)}
      <p class="small" style="margin:6px 0 0">${fmtIN(li.span - li.into, 0)} XP to level ${li.level + 1}. Total ${fmtIN(s.xp, 0)} XP.</p>
    </section>
    <div class="stats pen-ai">
      <div class="stat"><div class="v">${St.streakNow()}</div><div class="k">day streak (best ${s.streak.best})</div></div>
      <div class="stat"><div class="v">${ms.m}</div><div class="k">cards mastered of ${all.length}</div></div>
      <div class="stat"><div class="v">${acc}</div><div class="k">quiz accuracy</div></div>
      <div class="stat"><div class="v">${Object.keys(s.cases).length}</div><div class="k">cases done of ${LIB.cases.length}</div></div>
      <div class="stat"><div class="v">${s.guessHits || 0}</div><div class="k">guesstimates within 2×</div></div>
      <div class="stat"><div class="v">${Object.keys(s.sets.hist).length}</div><div class="k">daily sets finished</div></div>
      <div class="stat"><div class="v">${s.streak.freezes}</div><div class="k">streak freezes (earn one per 7 days)</div></div>
      <div class="stat pen-soft"><div class="v">${Object.values(s.practice.log).filter((l) => l.length).length}</div><div class="k">days of soft-skills practice</div></div>
      <div class="stat pen-soft"><div class="v">${s.practice.level}/${LIB.practice?.ladder?.length || 6}</div><div class="k">conversation ladder rung</div></div>
      <div class="stat pen-soft"><div class="v">${Object.keys(s.guides).length}/${(LIB.guides || []).length}</div><div class="k">guides read</div></div>
      <div class="stat pen-mind"><div class="v">${St.planState(PLAN().days.length).count}/${PLAN().days.length}</div><div class="k">mental strength programme days</div></div>
      <div class="stat pen-mind"><div class="v">${s.mind.breaths}</div><div class="k">breathing sessions</div></div>
      <div class="stat pen-mentalist"><div class="v">${St.planState(mentalistPlan().days.length, "mentalist").count}/${mentalistPlan().days.length}</div><div class="k">mentalist programme days</div></div>
      <div class="stat pen-ink"><div class="v">${s.thoughts.list.filter((t) => t.ins).length}</div><div class="k">thoughts with insights</div></div>
    </div>
    <h2>Last 30 days</h2><section class="sheet hero">${runChart(30)}</section>
    <h2>Mastery</h2><div class="bars">${bars}</div>
    <h2>Badges</h2><div class="badges">${badges}</div>
    <h2>Promotion track</h2><ul class="ladder">${ladder}</ul>
    <h2>Settings</h2>
    <label class="lab" for="set-goal">Daily XP goal</label>${sel("goal", [[30, "30 XP (light)"], [60, "60 XP (steady)"], [100, "100 XP (serious)"], [150, "150 XP (intense)"]]).replace("<select", '<select id="set-goal"')}
    <label class="lab" for="set-new">New cards per day</label>${sel("newPerDay", [[10, "10"], [15, "15"], [25, "25"], [40, "40"]]).replace("<select", '<select id="set-new"')}
    <label class="lab" for="set-theme">Theme</label>${sel("theme", [["auto", "Match my device"], ["light", "Light (case pad)"], ["dark", "Dark (night pad)"]]).replace("<select", '<select id="set-theme"')}
    <h2>App and updates</h2>
    <section class="sheet" id="upd-block">${updateBlock()}</section>
    <h2>Your data</h2>
    <p class="sub">${android()
      ? "Progress is saved in this app and carries over to app updates. The browser version keeps its own progress: export it there and import it here to bring it across."
      : "Progress is saved on this device and carries over to new versions. Export it to keep a copy elsewhere, or to move it to another device or the Android app."}</p>
    <div class="btnrow"><button class="btn ghost" data-act="export">Export progress</button><label class="btn ghost" for="imp">Import progress</label><input id="imp" type="file" accept="application/json,.json" class="sr-only" data-import></div>
    <details class="bk"><summary>Automatic backups (${St.backups().length})</summary>
      <p class="small">A copy is kept once a day and before every update, import, reset or restore. The newest 8 stay on this device.</p>
      ${backupList()}
    </details>
    <div class="btnrow"><button class="btn ghost" data-act="reset" style="color:var(--red)">Reset all progress</button></div>
    <h2>About</h2>
    <p class="sub">${LIB.cards.length} cards, ${LIB.cases.length} cases, ${LIB.guesses.length} classic guesstimates, ${LIB.questions.length} scenario questions, ${(LIB.guides || []).length} soft-skills guides, ${PRACTICE.size} daily practices, a ${PLAN().days.length}-day mental strength programme, a ${mentalistPlan().days.length}-day mentalist programme and ${(LIB.numbers || []).reduce((a, g) => a + g.items.length, 0)} fingertip numbers, plus unlimited generated drills and a new daily set each day once you've finished the last. News, buzz radar and drops refresh four times a day (about 06:40, 12:40, 18:40 and 22:40 IST).${FEED?.updated ? ` Last refresh: ${new Date(FEED.updated).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.` : ""}</p>
    <p class="sub">Add or edit content in the <a href="${REPO}/tree/main/content" target="_blank" rel="noopener">content folder on GitHub</a>; the next refresh publishes it.</p>`, "me", "pen-ink");
}

// ---------------------------------------------------------------- events
function onClick(e) {
  const news = e.target.closest("[data-news]");
  if (news) { St.markNews(news.dataset.news); news.closest("li")?.classList.add("read"); return; }
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  const S = SESSION;
  if (mentalistClick(act, el)) return;
  switch (act) {
    case "practice-done": markPracticeDone(el.dataset.id); break;
    case "practice-swap": swapPractice(Number(el.dataset.slot)); break;
    case "ladder-up": climb(1); break;
    case "ladder-down": climb(-1); break;
    case "guide-read":
      if (St.markGuide(el.dataset.guide)) toast("Guide read. Now try the role-play.");
      render();
      break;
    case "sp-start": spStart(); break;
    case "sp-stop": spStop(); break;
    case "sp-dict": if (SPX?.dictOn) dictStop(); else dictStart(); break;
    case "sp-check": spCheck(); break;
    case "sp-claude": spClaude(); break;
    case "sp-rate": spRate(Number(el.dataset.g)); break;
    case "sp-next": spGoNext(); break;
    case "sp-again": spAgain(); break;
    case "sp-firm": St.speakFirm(el.dataset.f || ""); render(); break;
    case "sb-save": sbSave(); break;
    case "sb-reload": sbLoad().then(() => { toast("Story bank refreshed"); render(); }).catch((err) => toast(err.message, 4500)); break;
    case "sb-forget": sbForget(); break;
    case "speak-start": startSpeak(); break;
    case "speak-stop": stopSpeak(false); break;
    case "speak-new": {
      const n = LIB.practice?.prompts?.length || 1;
      UI.speak = n > 1 ? (UI.speak + 1 + Math.floor(Math.random() * (n - 1))) % n : 0;
      render();
      break;
    }
    case "speak-log": {
      const p = [...PRACTICE.values()].find((x) => x.kind === "speak");
      if (p && St.practiceDone(p.id, p)) toast("Logged. +10 XP");
      el.remove();
      break;
    }
    case "plan-done": {
      const n = Number(el.dataset.n), total = PLAN().days.length;
      if (St.planDone(n, total)) toast(n >= total ? "Programme complete." : `Day ${n} done. Day ${n + 1} unlocks tomorrow.`, 3600);
      else toast("One day at a time: this one isn't open yet");
      render();
      break;
    }
    case "plan-restart":
      if (confirm("Start the programme again from day 1? Your reflections stay.")) { St.planRestart(); render(); }
      break;
    case "breathe-start": startBreathe(); break;
    case "breathe-stop": stopBreathe(false); break;
    case "kims-start": newKims(S?.kind === "kims" ? S.level : 1); render(); window.scrollTo({ top: 0 }); break;
    case "kims-ready": if (S?.kind === "kims" && S.phase === "study") { S.phase = "pick"; render(); } break;
    case "kims-pick": {
      if (S?.kind !== "kims" || S.phase !== "pick") break;
      const i = Number(el.dataset.i);
      if (S.picked.has(i)) S.picked.delete(i); else S.picked.add(i);
      el.setAttribute("aria-pressed", String(S.picked.has(i)));
      const cnt = document.getElementById("kims-n");
      if (cnt) cnt.textContent = `${S.picked.size} picked`;
      break;
    }
    case "kims-check": checkKims(); break;
    case "rec-trap": {
      const d = (UI.rec[UI.recKind] ||= { traps: [] });
      const t = el.dataset.trap;
      d.traps = d.traps.includes(t) ? d.traps.filter((x) => x !== t) : [...d.traps, t];
      el.setAttribute("aria-pressed", String(d.traps.includes(t)));
      break;
    }
    case "rec-save": saveRecord(el.dataset.kind); break;
    case "rec-del": if (confirm("Delete this entry?")) { St.removeRecord(el.dataset.id); render(); } break;
    case "tk-new": tkSet(Vault.newKey()); UI.showKey = true; toast("Key created. Next: copy it into THOUGHTS_KEY on GitHub", 4000); render(); break;
    case "tk-paste": {
      const v = (document.getElementById("tk-paste")?.value || "").trim();
      try { Vault.parseKey(v); } catch { toast("That isn't a key: it should be 43 letters, digits, - and _"); break; }
      tkSet(v);
      toast("Key saved on this device");
      checkThoughts();
      break;
    }
    case "tk-toggle": UI.showKey = !UI.showKey; render(); break;
    case "tk-copy": {
      const key = tkGet();
      const fallback = () => {
        const inp = document.getElementById("tk-show");
        if (inp) { inp.type = "text"; inp.select(); UI.showKey = true; }
        toast("Select the key and copy it");
      };
      try { navigator.clipboard.writeText(key).then(() => toast("Key copied"), fallback); } catch { fallback(); }
      break;
    }
    case "tk-remove":
      if (confirm("Remove the key from this device? Insights you've already opened stay here. New ones can't be opened until you paste the key again.")) { tkSet(""); UI.showKey = false; render(); }
      break;
    case "th-mode":
      UI.thMode = el.dataset.mode;
      el.parentElement.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b === el)));
      break;
    case "th-send": sendThought(); break;
    case "th-check": checkThoughts(el); break;
    case "th-claude-now": {
      const text = (document.getElementById("th-text")?.value || "").trim();
      if (text.length < 3) { toast("Write your thought first"); break; }
      openExternal(claudeThink(text, UI.thMode));
      break;
    }
    case "th-open": {
      const t = St.state().thoughts.list.find((x) => x.id === el.dataset.id);
      if (t?.body) { openExternal(`${REPO}/issues/new?title=Thought&body=${enc(t.body)}`); toast("Tap Submit new issue on GitHub", 4000); }
      break;
    }
    case "th-del":
      if (confirm("Delete this thought and its insight from this device?")) { St.removeThought(el.dataset.id); location.hash = "#/thoughts"; }
      break;
    case "flip": if (S?.kind === "study") { S.flipped = true; render(); } break;
    case "rate": {
      if (el.dataset.card) {
        St.rate(el.dataset.card, el.dataset.g);
        toast(`Next review in ${dueIn(St.state().cards[el.dataset.card].d)}`);
        render();
      } else if (S?.kind === "study") {
        const id = S.ids[S.i];
        St.rate(id, el.dataset.g);
        if (!(id in S.first)) S.first[id] = el.dataset.g;
        if (el.dataset.g === "again" && S.ids.slice(S.i + 1).filter((x) => x === id).length < 2) S.ids.push(id);
        S.i++;
        S.flipped = false;
        render();
        window.scrollTo({ top: 0 });
      }
      break;
    }
    case "opt": {
      if (!S || !("items" in S) || S.picked !== null) break;
      const i = +el.dataset.i;
      const it = S.items[S.i];
      S.picked = i;
      const ok = i === it.ans;
      if (ok) S.score++;
      else if (it.cardId) S.mistakes.push(it.cardId);
      if (S.kind === "drill" || it.drill) St.recordDrill(ok);
      else St.recordAnswer(ok, { cardId: it.cardId, lvl: it.lvl });
      if (S.kind === "set") St.answerSet(S.i, i, ok);
      render();
      break;
    }
    case "next": if (S && "items" in S) { S.i++; S.picked = null; render(); window.scrollTo({ top: 0 }); } break;
    case "restart": SESSION = null; render(); break;
    case "cat": UI.cat[el.dataset.track] = el.dataset.cat; render(); break;
    case "topic": UI.topic[el.dataset.set] = el.dataset.topic; render(); break;
    case "inbox-send": sendInbox(); break;
    case "inbox-open": openIssueForm(el.dataset.terms.split("\n"), el.dataset.track || "auto", ""); break;
    case "inbox-check": checkInbox(el); break;
    case "inbox-token-save": {
      const v = (document.getElementById("inbox-token")?.value || "").trim();
      if (!/^(github_pat_|ghp_)\w{20,}$/.test(v)) { toast("That doesn't look like a GitHub token (github_pat_… or ghp_…)"); break; }
      try { localStorage.setItem(GH_KEY, v); } catch { /* storage blocked */ }
      toast("Token saved on this device");
      render();
      break;
    }
    case "inbox-token-clear": try { localStorage.removeItem(GH_KEY); } catch { /* ignore */ } toast("Token removed"); render(); break;
    case "reveal": if (S?.kind === "case") { S.step++; render(); } break;
    case "caserate": if (S?.kind === "case" && !S.rated) { S.rated = true; St.recordCase(S.src, +el.dataset.r); render(); } break;
    case "guess-check": {
      if (S?.kind !== "guess" && S?.kind !== "set") break;
      const P = S.kind === "set" ? setPuzzle() : { g: S.item, gen: S.src === "new" };
      if (!P) break;
      const you = parseNum(S.input);
      const score = scoreGuess(you, guessMeta(P.g, P.gen).ref);
      if (!score) { toast("Enter a positive number, e.g. 8 lakh or 1.2M"); break; }
      S.result = { you, score };
      St.recordGuess(P.gen ? `gen:${P.g.gen}` : P.g.id, score.ratio, score.xp);
      if (S.kind === "set") { St.puzzleSet({ ratio: score.ratio, you }); S.finished = true; }
      render();
      window.scrollTo({ top: 0 });
      break;
    }
    case "guess-skip":
      if (S?.kind === "guess" || S?.kind === "set") {
        S.result = { you: null, score: null };
        if (S.kind === "set") { St.puzzleSet({ skip: true }); S.finished = true; }
        render();
      }
      break;
    case "set-next": SESSION = null; LAST_MISTAKES = []; render(); window.scrollTo({ top: 0 }); break;
    case "guess-new": SESSION = null; render(); window.scrollTo({ top: 0 }); break;
    case "addterm": {
      const e2 = (FEED?.buzz?.emerging || []).find((x) => x.term === el.dataset.term);
      if (!e2) break;
      const id = "custom:" + e2.term.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      if (St.addCustom({ id, term: e2.term, def: e2.def, why: e2.why || "", src: e2.ex?.[0]?.u || "" })) {
        indexLibrary();
        toast(`Added "${e2.term}" to My additions in the AI deck`);
        render();
      }
      break;
    }
    case "export": {
      const name = `project-strategy-ai-progress-${dayKey()}.json`;
      const app = android();
      if (app) { app.bridge.saveFile(name, St.exportData()); break; } // the Android app asks where to save it
      const blob = new Blob([St.exportData()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      break;
    }
    case "reset":
      if (confirm("Reset all progress, XP, streaks and badges on this device? A copy is kept under Automatic backups on this tab.")) { SESSION = null; St.resetAll(); toast("Progress reset"); }
      break;
    case "restore": {
      const at = Number(el.dataset.at);
      const b = St.backups().find((x) => x.at === at);
      if (!b) { toast("That backup is no longer on this device"); break; }
      if (confirm(`Restore progress from ${fmtStamp(at)} (${fmtIN(b.xp || 0, 0)} XP)? Your current progress is backed up first.`)) {
        try { SESSION = null; St.restoreBackup(at); toast("Progress restored"); } catch (err) { toast(err.message); }
      }
      break;
    }
    case "update": applyUpdate(); break;
    case "update-later": LATER.add(el.dataset.k); renderUpdateBar(); break;
    case "check-updates": {
      if (!navigator.onLine) { toast("You're offline: connect to check for updates"); break; }
      el.disabled = true;
      el.textContent = "Checking…";
      check(true).then((U) => {
        LATER.clear(); // an explicit check brings back any banner dismissed with "Later"
        renderUpdateBar();
        if (!U.ready && !apkUpdate()) toast("You're on the latest version");
        const blk = document.getElementById("upd-block");
        if (blk) blk.innerHTML = updateBlock();
      });
      break;
    }
    default: break;
  }
}

function onInput(e) {
  const t = e.target;
  if (mentalistInput(t)) return;
  if (t.dataset.search) {
    UI.q[t.dataset.search] = t.value;
    const box = document.getElementById("lib-list");
    if (box) box.innerHTML = libraryList(t.dataset.search);
  } else if (t.dataset.cardnote) {
    St.setNote(t.dataset.cardnote, t.value);
  } else if (t.dataset.reflect) {
    if (St.setReflection(t.dataset.reflect, t.value)) toast("Reflection saved. +5 XP");
  } else if (t.dataset.plannote) {
    St.setPlanNote(Number(t.dataset.plannote), t.value);
  } else if (t.dataset.rec) {
    (UI.rec[t.dataset.rec] ||= { traps: [] })[t.dataset.k] = t.value;
  } else if (t.dataset.sptext !== undefined && SPX) {
    SPX.text = t.value;
  } else if (t.dataset.thdraft !== undefined) {
    UI.thDraft = t.value;
  } else if (t.dataset.numsearch !== undefined) {
    UI.q.numbers = t.value;
    const box = document.getElementById("num-list");
    if (box) box.innerHTML = numbersList();
  } else if (t.dataset.note !== undefined && SESSION?.kind === "case") {
    SESSION.notes[t.dataset.note] = t.value;
  } else if (t.dataset.guessInput !== undefined && (SESSION?.kind === "guess" || SESSION?.kind === "set")) {
    SESSION.input = t.value;
    const p = parseNum(t.value);
    const out = document.getElementById("g-parsed");
    if (out) out.textContent = p ? `Reads as ${fmtBoth(p)}` : t.value ? "Not a number yet: try 8 lakh, 1.2M or 45000" : "Use lakh, crore, k, M or B if you like.";
    const btn = $view.querySelector('[data-act="guess-check"]');
    if (btn) btn.disabled = !p;
  } else if (t.dataset.guessApproach !== undefined && (SESSION?.kind === "guess" || SESSION?.kind === "set")) {
    SESSION.approach = t.value;
  }
}

function onChangeEvt(e) {
  const t = e.target;
  if (t.dataset.thstep) {
    St.thoughtStep(t.dataset.thstep, Number(t.dataset.i), t.checked);
  } else if (t.dataset.buzz !== undefined) {
    UI.buzz = t.checked;
    if (t.checked) { try { navigator.vibrate(40); } catch { /* not allowed */ } }
  } else if (t.dataset.setting) {
    const v = t.dataset.setting === "theme" ? t.value : Number(t.value);
    St.setSetting(t.dataset.setting, v);
    toast("Saved");
  } else if (t.dataset.import !== undefined && t.files?.[0]) {
    t.files[0].text().then((txt) => {
      try { SESSION = null; St.importData(txt); toast("Progress imported"); } catch (err) { toast(err.message || "Couldn't read that file"); }
    });
  }
}

function onKey(e) {
  mentalistKey(e);
  if (e.target.matches("input, textarea, select")) return;
  const S = SESSION;
  if (!S) return;
  const h = location.hash;
  if (S.kind === "study" && h.startsWith("#/study/")) {
    if ((e.key === " " || e.key === "Enter") && !S.flipped) { e.preventDefault(); $view.querySelector('[data-act="flip"]')?.click(); }
    else if (S.flipped && ["1", "2", "3"].includes(e.key)) $view.querySelectorAll('[data-act="rate"]')[+e.key - 1]?.click();
  } else if ("items" in S && /^#\/(quiz|daily|drill)/.test(h)) {
    if (S.picked === null && /^[1-4]$/.test(e.key)) $view.querySelectorAll('[data-act="opt"]')[+e.key - 1]?.click();
    else if (S.picked !== null && e.key === "Enter") { e.preventDefault(); $view.querySelector('[data-act="next"]')?.click(); }
  }
}

function onStore(e) {
  if (e.type === "xp") {
    renderHeader();
    if (e.amount >= 3) xpPop(e.amount);
    if (e.levelUp) setTimeout(() => toast(`Promoted to level ${e.levelUp.level}: ${e.levelUp.title}`, 3600), 400);
  } else if (e.type === "badge") {
    renderHeader();
    setTimeout(() => toast(`Badge earned: ${e.badge.name} (+25 XP)`, 3400), 800);
  } else if (e.type === "streak") {
    renderHeader();
  } else if (e.type === "save-failed") {
    toast("Progress couldn't be saved: this device's storage is full or blocked. Export a copy from the Me tab.", 6000);
  } else if (e.type === "settings" || e.type === "reset") {
    if (e.type === "reset") indexLibrary();
    applyTheme();
    renderHeader();
    render();
  }
}

// ---------------------------------------------------------------- boot
async function boot() {
  applyTheme();
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applyTheme);
  try {
    const [lib, feed, inbox, thoughts] = await Promise.all([fetchJSON("data/library.json"), fetchJSON("data/feed.json").catch(() => null),
      fetchJSON("data/inbox.json").catch(() => null), fetchJSON("data/thoughts.json").catch(() => null)]);
    LIB = lib;
    FEED = feed;
    INBOX = inbox;
    THOUGHTS = thoughts;
  } catch (err) {
    $view.innerHTML = `<div class="sheet empty"><p>The library didn't load. Check your connection and reload the page.</p><p class="small">${esc(err.message)}</p></div>`;
    return;
  }
  indexLibrary();
  initMentalist({
    show, esc, inline, md, chip: cardChip, shortDate, toast, render, lib: () => LIB, session: () => SESSION, setSession: (s) => { SESSION = s; },
    every: (ms, fn) => { TICK = setInterval(fn, ms); }, numbers: () => numberPool(""), switcher: growthSwitch, tabs: trackTabs, library: libraryHTML, quiz: quizLauncher,
  });
  St.onChange(onStore);
  St.checkBadges();
  renderHeader();
  window.addEventListener("hashchange", render);
  document.addEventListener("click", onClick);
  document.addEventListener("input", onInput);
  document.addEventListener("change", onChangeEvt);
  document.addEventListener("keydown", onKey);
  // save straight away when the app goes to the background (Android may close it without warning)
  // back in the app on a new day (left open overnight): redraw Today so the next daily set shows up
  let shownDay = dayKey();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { St.flush(); return; }
    if (dayKey() !== shownDay) {
      shownDay = dayKey();
      if (/^(#\/today|#\/daily|)$/.test(location.hash) && SESSION?.kind !== "set") render();
    }
  });
  window.addEventListener("pagehide", () => St.flush());
  window.__psaiFlush = () => St.flush(); // called by the Android app when it is paused
  render();
  St.recover().then((ok) => { if (ok) toast("Progress restored from this device's backup copy", 4000); });
  syncThoughts().then((n) => {
    if (!n) return;
    toast(`${n} new insight${n > 1 ? "s" : ""} on your thoughts`, 4000);
    if (/^(#\/today|#\/thoughts|)$/.test(location.hash)) render();
  });
  if (St.state().xp > 0) St.persist();
  onUpdate(() => {
    renderUpdateBar();
    const blk = document.getElementById("upd-block");
    if (blk) blk.innerHTML = updateBlock();
  });
  initUpdates();
}

boot();
