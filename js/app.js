// Project Strategy AI: views, router and sessions.
import * as St from "./store.js";
import { drillItem, drillTopics, guessItem, GUESS, scoreGuess } from "./gen.js";
import {
  rngFrom, pick, sample, shuffle, dayKey, addDays, fmtBig, fmtIntl, fmtBoth, fmtIN, trimNum,
  parseNum, maskTerms, firstSentence, cmpVer,
} from "./core.js";
import { initUpdates, onUpdate, updates, check, applyUpdate, apkUpdate, android } from "./update.js";

const REPO = "https://github.com/ninjapotato069/Project_Strategy_AI";
const $view = document.getElementById("view");
const TRACKS = ["ai", "consult", "pm"];
const PEN = { ai: "pen-ai", consult: "pen-consult", pm: "pen-pm" };
const TRACK_HOME = { ai: "#/ai", consult: "#/consult/toolkit", pm: "#/pm" };
const SLOT_LABELS = ["Morning drop", "Midday drop", "Evening drop", "Night drop"];

let LIB = null;
let FEED = null;
const CARDS = new Map();
const BY_TRACK = { ai: [], consult: [], pm: [] };
const BY_CAT = new Map();
const NEW_ORDER = { ai: [], consult: [], pm: [] };
let SESSION = null;
let LAST_MISTAKES = [];
let TICK = null;
const UI = { cat: { ai: "All", consult: "All", pm: "All" }, q: { ai: "", consult: "", pm: "" }, mathTopic: "", pmTopic: "" };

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
  const ctx = { ai: "an AI and agentic-AI", consult: "a strategy-consulting", pm: "a programme/project management and Lean Six Sigma" }[track] || "an AI";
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
  TRACKS.forEach((t) => (BY_TRACK[t] = []));
  const custom = St.state().custom.map((c) => ({ aka: [], lvl: 2, ...c, track: "ai", cat: "My additions" }));
  const all = [...LIB.cards, ...custom];
  for (const c of all) {
    CARDS.set(c.id, c);
    BY_TRACK[c.track].push(c.id);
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
  St.setLibrary({ cards: all });
}
const catsOf = (t) => [...LIB.tracks[t].cats, ...(t === "ai" && St.state().custom.length ? ["My additions"] : [])];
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
  const cards = [...sample(rng, BY_TRACK.ai, 3), ...sample(rng, BY_TRACK.consult, 2), ...sample(rng, BY_TRACK.pm, 2)];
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
  [/^#\/consult(?:\/(cases|guess|toolkit|math))?$/, (m) => viewConsult(m[1] || "cases")],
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
  const daily = s.daily[dayKey()];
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
      <a class="tile pen-consult ${daily ? "done" : "hot"}" href="#/daily"><span>Daily challenge</span><span class="big">${daily ? daily.score + "/10" : "10"}</span><b>${daily ? "Done today" : "10 questions, +50 XP"}</b></a>
      <a class="tile pen-ai ${dropDone ? "done" : ""}" href="#/drop"><span>${esc(drop.label)}</span><span class="big">${drop.cards.length}</span><b>${dropDone ? "Collected" : "Fresh cards, +30 XP"}</b></a>
      <a class="tile pen-pm" href="#/study/new"><span>Learn new</span><span class="big">${Math.min(newLeft, 10)}</span><b>${newLeft ? "Next new cards" : "Today's new cards done"}</b></a>
    </div>
    ${newsSection(6)}
    ${radarSection(false)}
    <h2>Quick drills</h2>
    <ul class="rows">
      <li><a class="row pen-consult" href="#/drill/math"><div class="row-t">Case maths sprint</div><div class="row-d">10 generated questions: percentages, growth, breakeven, valuation, units.</div></a></li>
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
  let list = BY_TRACK[track].map((id) => CARDS.get(id)).filter((c) => cat === "All" || c.cat === cat);
  if (q) list = list.filter((c) => `${c.term} ${c.aka.join(" ")} ${c.def}`.toLowerCase().includes(q));
  if (!list.length) return `<p class="empty">No terms match "${esc(UI.q[track])}". Try a shorter search or another category.</p>`;
  return `<ul class="rows">${list.map(cardRow).join("")}</ul>`;
}

function libraryHTML(track) {
  const cat = UI.cat[track];
  const ids = cat === "All" ? BY_TRACK[track] : BY_CAT.get(`${track}|${cat}`) || [];
  const ms = St.mastery(ids);
  const src = cat === "All" ? `track:${track}` : `cat:${track}:${cat}`;
  const due = St.dueIds(ids).length;
  const chips = ["All", ...catsOf(track)].map((c) => {
    const n = c === "All" ? BY_TRACK[track].length : (BY_CAT.get(`${track}|${c}`) || []).length;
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
    <input id="lib-search" class="field" style="margin-top:14px" type="search" placeholder="Search ${BY_TRACK[track].length} terms" value="${esc(UI.q[track])}" data-search="${track}" autocomplete="off">
    <div id="lib-list" style="margin-top:12px">${libraryList(track)}</div>`;
}

function trackTabs(track, tab) {
  const tabs = track === "ai"
    ? [["learn", "Learn"], ["quiz", "Quiz"], ["buzz", "Buzz & news"]]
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
      <p class="sub">10 questions from the whole ${esc(trackName(track))} deck, including ${scen} interview-style scenarios. Wrong answers go back into your review queue.</p>
      <a class="btn pen wide" href="#/quiz/${enc(`track:${track}`)}">Start a 10-question quiz</a>
      <p class="small" style="margin:10px 0 0">All-time quiz accuracy: ${s.quiz.n ? Math.round((s.quiz.ok / s.quiz.n) * 100) + "%" : "no answers yet"}</p>
    </div>
    <h2>Quiz by category</h2><ul class="rows">${rows}</ul>`;
}

function drillLauncher(set) {
  const topics = drillTopics(set);
  const sel = set === "math" ? UI.mathTopic : UI.pmTopic;
  const best = St.state().drills.best[set];
  const pen = set === "math" ? "pen-consult" : "pen-pm";
  const chips = ["", ...Object.keys(topics)].map((t) => `<button class="chip" aria-pressed="${t === sel}" data-act="topic" data-set="${set}" data-topic="${esc(t)}">${t ? esc(t) : "All topics"}</button>`).join("");
  return `<div class="sheet pen-edge ${pen}">
      <h2 class="mt0">${set === "math" ? "Case maths sprint" : "Formula sprint"}</h2>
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

function viewConsult(tab) {
  const tabs = [["cases", "Cases"], ["guess", "Guesstimates"], ["toolkit", "Toolkit"], ["math", "Case maths"]];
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
  else body = drillLauncher("math");
  show(`<h1>Consulting</h1><nav class="tabs pen-consult" aria-label="Consulting sections">${tabs.map(([k, l]) => `<a href="#/consult/${k}" ${k === tab ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>${body}`, "consult", "pen-consult");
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
  const tab = c.track === "consult" ? "consult" : c.track;
  show(`<p class="small mt0"><a href="${TRACK_HOME[c.track]}">Back to ${esc(trackName(c.track))}</a></p>
    <article class="sheet pen-edge ${PEN[c.track]}">
      <div class="kicker">${esc(c.cat)}</div>
      <h1>${esc(c.term)}</h1>
      ${aka.length ? `<p class="small">Also called: ${esc(aka.join(", "))}</p>` : ""}
      <div class="prose">${md(c.def)}</div>
      ${c.why ? `<h3>Why it matters</h3><div class="prose">${md(c.why)}</div>` : ""}
      ${c.ex ? `<h3>Example</h3><div class="prose">${md(c.ex)}</div>` : ""}
      ${c.f ? `<h3>Formula</h3><div class="formula">${esc(c.f)}</div>` : ""}
      ${c.src ? `<p class="small">Source: <a href="${esc(safeUrl(c.src))}" target="_blank" rel="noopener">${esc(c.src)}</a></p>` : ""}
      ${rel ? `<h3>Related</h3><div class="chips">${rel}</div>` : ""}
      <hr class="rule">
      <div class="spread"><span class="small">${status}</span>${tray(b)}</div>
      <div class="rate">
        <button class="btn ghost" data-act="rate" data-card="${esc(id)}" data-g="again">Again<small>${St.nextIntervalLabel(id, "again")}</small></button>
        <button class="btn ghost" data-act="rate" data-card="${esc(id)}" data-g="hard">Hard<small>${St.nextIntervalLabel(id, "hard")}</small></button>
        <button class="btn pen" data-act="rate" data-card="${esc(id)}" data-g="good">Got it<small>${St.nextIntervalLabel(id, "good")}</small></button>
      </div>
      <div class="btnrow"><a class="btn ghost" href="${askClaude(shortTerm(c.term), c.track)}" target="_blank" rel="noopener">Ask Claude to go deeper</a></div>
    </article>`, tab, PEN[c.track]);
}

// ---------------------------------------------------------------- study (flashcards)
function newCardsMixed(limit) {
  const queues = TRACKS.map((t) => St.newIds(NEW_ORDER[t]));
  const out = [];
  for (let i = 0; out.length < limit && queues.some((q) => q.length); i++) {
    const q = queues[i % 3];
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
  const [kind, track, ...rest] = src.split(":");
  const cat = rest.join(":");
  const pool = kind === "cat" ? BY_CAT.get(`${track}|${cat}`) || [] : BY_TRACK[track] || [];
  const due = St.dueIds(pool).slice(0, 25);
  const fresh = (kind === "cat" ? byLevel(St.newIds(pool)) : St.newIds(NEW_ORDER[track] || pool)).slice(0, kind === "cat" ? 12 : Math.max(5, Math.min(12, newLeft)));
  return [...due, ...fresh];
}

function studyTitle(src) {
  if (src === "due") return "Review due cards";
  if (src === "new" || src === "more") return "Learn new cards";
  if (src === "drop") return currentDrop().label;
  if (src === "mistakes") return "Cards you missed";
  const [kind, track, ...rest] = src.split(":");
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
  show(`<h1>${esc(title)}</h1>
    <div class="progress-line"><span>${S.i + 1} of ${S.ids.length}</span>${meter((S.i / S.ids.length) * 100)}</div>
    <section class="sheet flash pen-edge ${PEN[c.track]}" aria-live="polite">
      <div class="kicker">${esc(trackName(c.track))}, ${esc(c.cat)}</div>
      <div class="term">${esc(c.term)}</div>
      ${S.flipped ? `<div class="answer">
          <div class="prose">${md(c.def)}</div>
          ${c.why ? `<h4>Why it matters</h4><div class="prose">${md(c.why)}</div>` : ""}
          ${c.f ? `<h4>Formula</h4><div class="formula">${esc(c.f)}</div>` : ""}
          ${c.ex ? `<h4>Example</h4><div class="prose">${md(c.ex)}</div>` : ""}
        </div>
        <div class="rate">
          <button class="btn ghost" data-act="rate" data-g="again">Again<small>${St.nextIntervalLabel(c.id, "again")}</small></button>
          <button class="btn ghost" data-act="rate" data-g="hard">Hard<small>${St.nextIntervalLabel(c.id, "hard")}</small></button>
          <button class="btn pen" data-act="rate" data-g="good">Knew it<small>${St.nextIntervalLabel(c.id, "good")}</small></button>
        </div>`
      : `<p class="small">Say the definition out loud, then check.</p><div class="grow"></div><button class="btn pen wide" data-act="flip">Show answer</button>`}
    </section>
    <p class="small" style="margin-top:10px">Keys: Space shows the answer; 1, 2, 3 rate it.</p>`, tab === "consult" ? "consult" : tab, PEN[c.track]);
}

// ---------------------------------------------------------------- quiz engine
function cardQuestion(c, rng) {
  const sameCat = (BY_CAT.get(`${c.track}|${c.cat}`) || []).filter((id) => id !== c.id).map((id) => CARDS.get(id));
  const sameTrack = BY_TRACK[c.track].filter((id) => id !== c.id).map((id) => CARDS.get(id));
  const others = sameCat.length >= 3 ? sameCat : sameTrack;
  const names = (x) => [x.term, shortTerm(x.term), ...x.aka];
  const roll = rng();
  if (c.f && roll < 0.3) {
    const fpool = sameTrack.filter((x) => x.f && x.f !== c.f);
    if (fpool.length >= 3) {
      const opts = shuffle([c.f, ...sample(rng, fpool, 3).map((x) => x.f)], rng);
      return { q: `Which formula belongs to **${shortTerm(c.term)}**?`, opts, ans: opts.indexOf(c.f), mono: true, exp: `${shortTerm(c.term)}: ${c.f}`, cardId: c.id, lvl: c.lvl, track: c.track };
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
    pool = (kind === "cat" ? BY_CAT.get(`${track}|${cat}`) || [] : BY_TRACK[track] || []).map((id) => CARDS.get(id));
    scen = LIB.questions.filter((q) => q.track === track && (kind !== "cat" || q.cat === cat));
  }
  const items = [];
  const nScen = Math.min(scen.length, Math.round(n * 0.35));
  sample(rng, scen, nScen).forEach((q) => items.push(scenarioItem(q, rng)));
  for (const c of sample(rng, pool, n - items.length)) items.push(cardQuestion(c, rng));
  return shuffle(items, rng);
}

function buildDaily() {
  const rng = rngFrom(`daily-${dayKey()}`);
  const qs = (t) => LIB.questions.filter((q) => q.track === t);
  const cards = (t, k) => sample(rng, BY_TRACK[t].filter((id) => !id.startsWith("custom:")), k).map((id) => cardQuestion(CARDS.get(id), rng));
  const items = [
    ...cards("ai", 3), scenarioItem(pick(rng, qs("ai")), rng),
    ...cards("consult", 1), scenarioItem(pick(rng, qs("consult")), rng), drillAsItem(drillItem("math", rng), "consult"),
    ...cards("pm", 1), scenarioItem(pick(rng, qs("pm")), rng), drillAsItem(drillItem("pm", rng), "pm"),
  ];
  return shuffle(items, rng);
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

function sessionQuizView({ title, tab, pen, onFinish }) {
  const S = SESSION;
  if (S.i >= S.items.length) return onFinish();
  const it = S.items[S.i];
  const answered = S.picked !== null;
  const timer = S.kind === "drill" ? `<span class="timer" id="timer">${mmss((Date.now() - S.t0) / 1000)}</span>` : "";
  show(`<h1>${esc(title)}</h1>
    <div class="progress-line"><span>${S.i + 1} of ${S.items.length}</span>${meter((S.i / S.items.length) * 100)}<span>${S.score} right</span>${timer}</div>
    <section class="sheet pen-edge ${PEN[it.track] || pen}">
      ${it.scenario ? `<div class="kicker">Interview scenario</div>` : it.drill ? `<div class="kicker">Worked problem</div>` : ""}
      ${questionHTML(it, S.picked)}
      ${answered ? `<div class="btnrow"><button class="btn pen" data-act="next">${S.i + 1 < S.items.length ? "Next question" : "See results"}</button></div>` : ""}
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
  const tab = track === "consult" ? "consult" : track || "today";
  const pen = PEN[track] || "pen-ink";
  if (!SESSION.items.length) return show(`<h1>${esc(title)}</h1><p class="empty">No questions available for this set yet.</p>`, tab, pen);
  sessionQuizView({
    title, tab, pen,
    onFinish: () => { LAST_MISTAKES = SESSION.mistakes.slice(); finishSummary(title, `<p>${SESSION.score >= 8 ? "Strong round." : SESSION.score >= 5 ? "Solid. The misses are now in your review queue." : "Worth another pass: study the misses, then retry."}</p>`, tab, pen); },
  });
}

function viewDaily() {
  const key = `daily-${dayKey()}`;
  if (!SESSION || SESSION.kind !== "quiz" || SESSION.src !== key) {
    SESSION = { kind: "quiz", src: key, items: buildDaily(), i: 0, picked: null, score: 0, mistakes: [], xp0: St.state().xp, daily: true };
  }
  const done = St.state().daily[dayKey()];
  sessionQuizView({
    title: "Daily challenge", tab: "today", pen: "pen-consult",
    onFinish: () => {
      LAST_MISTAKES = SESSION.mistakes.slice();
      const first = St.recordDaily(SESSION.score);
      finishSummary("Daily challenge", `<p>${first ? "Daily bonus: +50 XP. A new challenge unlocks tomorrow." : `Practice round. Your scored attempt today was ${done ? done.score : SESSION.score}/10.`}</p>`, "today", "pen-consult");
    },
  });
}

function viewDrill(spec) {
  const [set, ...rest] = spec.split(":");
  const topic = rest.join(":");
  if (!(set in { math: 1, pm: 1 })) return location.replace("#/today");
  if (!SESSION || SESSION.kind !== "drill" || SESSION.src !== spec) {
    const items = Array.from({ length: 10 }, () => drillAsItem(drillItem(set, Math.random, topic || undefined), set === "math" ? "consult" : "pm"));
    SESSION = { kind: "drill", src: spec, set, items, i: 0, picked: null, score: 0, mistakes: [], xp0: St.state().xp, t0: Date.now() };
  }
  const title = set === "math" ? `Case maths${topic ? `: ${topic}` : ""}` : `Formula sprint${topic ? `: ${topic}` : ""}`;
  const tab = set === "math" ? "consult" : "pm";
  const pen = set === "math" ? "pen-consult" : "pen-pm";
  sessionQuizView({
    title, tab, pen,
    onFinish: () => {
      if (!SESSION.secs) {
        SESSION.secs = Math.round((Date.now() - SESSION.t0) / 1000);
        SESSION.best = St.recordDrillSprint(set, SESSION.score, SESSION.secs);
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
    <p class="sub">${d.at ? `Released ${fmtClock(d.at)}. ` : ""}A new drop arrives four times a day: fresh cards picked from this week's AI news plus a rotation through all three tracks.</p>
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

function viewGuess(id) {
  const gen = id === "new";
  if (!SESSION || SESSION.kind !== "guess" || SESSION.src !== id) {
    SESSION = { kind: "guess", src: id, item: gen ? guessItem(Math.random) : LIB.guesses.find((g) => g.id === id), input: "", approach: "", result: null };
  }
  const S = SESSION;
  const g = S.item;
  if (!g) return show(`<p class="empty">Guesstimate not found.</p>`, "consult", "pen-consult");
  const title = gen ? g.q : g.title;
  const refVal = gen ? g.ref : g.ans;
  const isMoney = gen ? g.money : /₹/.test(g.answer || "");
  const fmtRef = (v) => (isMoney ? `₹${fmtBig(v)} (₹${fmtIntl(v)})` : g.mw ? `${fmtIN(v, 0)} MW` : fmtBoth(v));
  const parsed = parseNum(S.input);
  let body = "";
  if (!S.result) {
    body = `<div class="sheet pen-edge pen-consult">
        <p class="sub mt0">Structure it first: segment, state assumptions, calculate, sanity-check. Then commit to a number.${gen ? " Assumptions are revealed after you answer." : ""}</p>
        <label class="lab" for="g-in">Your estimate${gen ? ` (${esc(g.unit)})` : ""}</label>
        <input id="g-in" class="field" inputmode="decimal" autocomplete="off" placeholder="e.g. 8 lakh, 1.2M, 3 crore, 45000" value="${esc(S.input)}" data-guess-input>
        <p class="small" id="g-parsed" style="margin:6px 0 0">${parsed ? `Reads as ${esc(fmtBoth(parsed))}` : "Use lakh, crore, k, M or B if you like."}</p>
        <label class="lab" for="g-app">Your approach (optional)</label>
        <textarea id="g-app" class="field" data-guess-approach placeholder="Population → households → share that…">${esc(S.approach)}</textarea>
        <div class="btnrow"><button class="btn pen" data-act="guess-check" ${parsed ? "" : "disabled"}>Check my estimate</button><button class="btn ghost" data-act="guess-skip">Show the answer</button></div>
      </div>`;
  } else {
    const r = S.result;
    const approach = gen ? `<ol class="steps">${g.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : `<div class="prose">${md(g.approach)}</div>`;
    const assume = gen ? `<h3>Assumptions used</h3><table class="assume">${g.assume.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join("")}</table>` : "";
    body = `<div class="sheet pen-edge pen-consult">
        ${r.score ? `<div class="spread"><span class="score-big" style="font-size:40px">${esc(r.score.label)}</span><span class="small">+${r.score.xp} XP</span></div>
          <p>You said <b>${esc(isMoney ? fmtRef(r.you) : fmtBoth(r.you))}</b>; the reference is <b>${esc(fmtRef(refVal))}</b>. ${r.score.ratio < 1.05 ? "Spot on." : `You're ${trimNum(r.score.ratio, r.score.ratio >= 10 ? 0 : 1)}× ${r.you > refVal ? "high" : "low"}.`}</p>${ratioBar(r.you, refVal)}`
          : `<p>Reference answer: <b>${esc(fmtRef(refVal))}</b></p>`}
        ${!gen ? `<p class="sub">${esc(g.answer)}</p>` : ""}
        <h3>A strong approach</h3>${approach}${assume}
        ${!gen && g.check ? `<h3>Sanity check</h3><div class="prose">${md(g.check)}</div>` : ""}
        <h3>Tip</h3><p>${esc(gen ? g.tip : g.tips || "")}</p>
        ${S.approach ? `<h3>Your approach</h3><p class="small">${esc(S.approach)}</p>` : ""}
      </div>
      <div class="btnrow">${gen ? `<button class="btn pen" data-act="guess-new">Another guesstimate</button>` : `<a class="btn pen" href="#/guess/new">Improvise a new one</a>`}<a class="btn ghost" href="#/consult/guess">All guesstimates</a></div>`;
  }
  show(`<p class="small mt0"><a href="#/consult/guess">Back to guesstimates</a></p>
    <div class="kicker pen-consult">${gen ? "Improvised" : esc(g.type || "Guesstimate")}</div>
    <h1>${esc(title)}</h1>${body}`, "consult", "pen-consult");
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
      <div class="stat"><div class="v">${s.streak.freezes}</div><div class="k">streak freezes (earn one per 7 days)</div></div>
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
    <p class="sub">${LIB.cards.length} cards, ${LIB.cases.length} cases, ${LIB.guesses.length} classic guesstimates, ${LIB.questions.length} interview scenarios, plus unlimited generated drills. News, buzz radar and drops refresh four times a day (about 06:40, 12:40, 18:40 and 22:40 IST).${FEED?.updated ? ` Last refresh: ${new Date(FEED.updated).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.` : ""}</p>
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
  switch (act) {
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
      render();
      break;
    }
    case "next": if (S && "items" in S) { S.i++; S.picked = null; render(); window.scrollTo({ top: 0 }); } break;
    case "restart": SESSION = null; render(); break;
    case "cat": UI.cat[el.dataset.track] = el.dataset.cat; render(); break;
    case "topic": if (el.dataset.set === "math") UI.mathTopic = el.dataset.topic; else UI.pmTopic = el.dataset.topic; render(); break;
    case "reveal": if (S?.kind === "case") { S.step++; render(); } break;
    case "caserate": if (S?.kind === "case" && !S.rated) { S.rated = true; St.recordCase(S.src, +el.dataset.r); render(); } break;
    case "guess-check": {
      if (S?.kind !== "guess") break;
      const you = parseNum(S.input);
      const ref = S.src === "new" ? S.item.ref : S.item.ans;
      const score = scoreGuess(you, ref);
      if (!score) { toast("Enter a positive number, e.g. 8 lakh or 1.2M"); break; }
      S.result = { you, score };
      St.recordGuess(S.src === "new" ? `gen:${S.item.gen}` : S.src, score.ratio, score.xp);
      render();
      break;
    }
    case "guess-skip": if (S?.kind === "guess") { S.result = { you: null, score: null }; render(); } break;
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
  if (t.dataset.search) {
    UI.q[t.dataset.search] = t.value;
    const box = document.getElementById("lib-list");
    if (box) box.innerHTML = libraryList(t.dataset.search);
  } else if (t.dataset.note !== undefined && SESSION?.kind === "case") {
    SESSION.notes[t.dataset.note] = t.value;
  } else if (t.dataset.guessInput !== undefined && SESSION?.kind === "guess") {
    SESSION.input = t.value;
    const p = parseNum(t.value);
    const out = document.getElementById("g-parsed");
    if (out) out.textContent = p ? `Reads as ${fmtBoth(p)}` : t.value ? "Not a number yet: try 8 lakh, 1.2M or 45000" : "Use lakh, crore, k, M or B if you like.";
    const btn = $view.querySelector('[data-act="guess-check"]');
    if (btn) btn.disabled = !p;
  } else if (t.dataset.guessApproach !== undefined && SESSION?.kind === "guess") {
    SESSION.approach = t.value;
  }
}

function onChangeEvt(e) {
  const t = e.target;
  if (t.dataset.setting) {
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
    const [lib, feed] = await Promise.all([fetchJSON("data/library.json"), fetchJSON("data/feed.json").catch(() => null)]);
    LIB = lib;
    FEED = feed;
  } catch (err) {
    $view.innerHTML = `<div class="sheet empty"><p>The library didn't load. Check your connection and reload the page.</p><p class="small">${esc(err.message)}</p></div>`;
    return;
  }
  indexLibrary();
  St.onChange(onStore);
  St.checkBadges();
  renderHeader();
  window.addEventListener("hashchange", render);
  document.addEventListener("click", onClick);
  document.addEventListener("input", onInput);
  document.addEventListener("change", onChangeEvt);
  document.addEventListener("keydown", onKey);
  // save straight away when the app goes to the background (Android may close it without warning)
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") St.flush(); });
  window.addEventListener("pagehide", () => St.flush());
  window.__psaiFlush = () => St.flush(); // called by the Android app when it is paused
  render();
  St.recover().then((ok) => { if (ok) toast("Progress restored from this device's backup copy", 4000); });
  if (St.state().xp > 0) St.persist();
  onUpdate(() => {
    renderUpdateBar();
    const blk = document.getElementById("upd-block");
    if (blk) blk.innerHTML = updateBlock();
  });
  initUpdates();
}

boot();
