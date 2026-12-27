// The Mentalist screens: the 42-day programme, the gym and the pieces to perform.
// app.js passes in its helpers (init), so this file never touches the router or the other tracks.
import * as St from "./store.js";
import * as G from "./gym.js";
import { fmtFigure, sigOf } from "./core.js";

let A = null; // { show, esc, inline, md, chip, shortDate, toast, render, lib, session, setSession, every, numbers, switcher, tabs, library, quiz }
export const initMentalist = (helpers) => { A = helpers; };

const PEN = "pen-mentalist";
const WHICH = "mentalist";
const plan = () => A.lib().mentalist || { blocks: [], days: [], shows: [] };
const page = (html) => A.show(html, "soft", PEN);
const LEVEL_NAME = { 1: "Easy to start", 2: "Needs practice", 3: "Showpiece" };

// ------------------------------------------------------------------ drills as links
const MATHS = { tricks: "Quick tricks", calendar: "Day of the week", cubes: "Cube roots" };
const plainTools = {
  kims: (m) => [`#/kims/${m}`, `Kim's game${m > 1 ? `, level ${m}` : ""}`],
  maths: (m) => [`#/drill/${encodeURIComponent(m ? `mentalist:${MATHS[m]}` : "mentalist")}`, m ? `${MATHS[m]} sprint` : "Lightning maths sprint"],
  numbers: () => ["#/drill/numbers", "Numbers sprint"],
  quiz: () => [`#/quiz/${encodeURIComponent("track:mentalist")}`, "Mentalist quiz"],
  speak: () => ["#/speak", "Speak for 60 seconds"],
};
function toolLink(spec) {
  const [tool, mode] = spec.split(":");
  if (plainTools[tool]) return plainTools[tool](mode || "");
  const many = G.levelsOf(tool).length > 1;
  return [`#/gym/${tool}/${mode || 1}`, `${G.GYM[tool].name}${many ? `, level ${mode}` : ""}`];
}
function toolButtons(tools, asButtons = true) {
  return `<div class="drills">${tools.map((t) => {
    const [href, label] = toolLink(t);
    const done = asButtons && St.drilledToday(t);
    return `<a class="btn ghost pen sm${done ? " ticked" : ""}" href="${href}">${done ? `<span aria-hidden="true">✓</span><span class="sr-only">Done today: </span>` : ""}${A.esc(label)}</a>`;
  }).join("")}</div>`;
}

// ------------------------------------------------------------------ training
function dayHTML(d) {
  const P = plan(), M = St.state().mentalist, st = St.planState(P.days.length, WHICH), { esc, md } = A;
  const done = M.done[d.n];
  const action = done ? `<p class="small">Done ${esc(A.shortDate(done))}.</p>`
    : d.n === st.next && !st.doneToday ? `<div class="btnrow"><button class="btn pen" data-act="mt-day" data-n="${d.n}">Day ${d.n} done, +20 XP</button></div>`
      : d.n === st.next ? `<p class="small">This day unlocks tomorrow. The gym is open any time.</p>`
        : `<p class="small">Unlocks after day ${d.n - 1}. Reading ahead is fine.</p>`;
  return `<article class="sheet ${PEN} plan-day${done ? " done" : ""}">
    <div class="spread"><span class="kicker">Week ${d.block + 1}, ${esc(P.blocks[d.block].toLowerCase())}: day ${d.n}</span><span class="small">${esc(d.time)}</span></div>
    <h2 class="mt0">${esc(d.title)}</h2>
    <ol class="steps four">
      <li><h3>Learn</h3><div class="prose">${md(d.learn)}</div><div class="chips">${d.cards.map(A.chip).join("")}</div></li>
      <li><h3>Drill</h3><div class="prose">${md(d.drill)}</div>${toolButtons(d.tools)}</li>
      <li><h3>Use it today</h3><div class="prose">${md(d.do)}</div></li>
      <li><h3><label for="mt-note">${esc(d.reflect)}</label></h3>
        <textarea id="mt-note" class="field" rows="3" data-mtnote="${d.n}" placeholder="A line or two. Saved on this device only.">${esc(M.notes[d.n] || "")}</textarea></li>
    </ol>
    ${action}
  </article>`;
}

function weekGrid(P, st, M) {
  return `<ol class="weeks" aria-label="Your six weeks">${P.blocks.map((b, i) => {
    const days = P.days.filter((d) => d.block === i);
    const n = days.filter((d) => M.done[d.n]).length;
    return `<li><span class="wk">${A.esc(b)}</span><span class="sr-only">${n} of ${days.length} days done</span><span class="dots" aria-hidden="true">${days.map((d) => `<i class="${M.done[d.n] ? "on" : d.n === st.next ? "now" : ""}"></i>`).join("")}</span></li>`;
  }).join("")}</ol>`;
}

function trainingHTML() {
  const P = plan(), { esc } = A;
  if (!P.days.length) return `<p class="empty">The programme arrives with the next content update.</p>`;
  const M = St.state().mentalist, st = St.planState(P.days.length, WHICH);
  const next = st.finished ? null : P.days[st.next - 1];
  const lead = st.finished
    ? `<h3>You finished all ${P.days.length} days.</h3><p class="sub">Keep your three weekly habits going, and use the gym to stay sharp. You can run the programme again; your notes and scores stay.</p>
       <div class="btnrow"><button class="btn ghost pen" data-act="mt-restart">Start again from day 1</button></div>`
    : st.doneToday ? `<p style="margin:10px 0 0">Today's training is done. Tomorrow: <b>${esc(next.title)}</b>.</p>${A.next("mentalist")}`
      : st.count ? "" : `<p class="sub" style="margin:10px 0 0">Ten to fifteen minutes a day: learn one idea, drill it, use it on a real person, write a line about it. Day 7 of each week is a small performance.</p>`;
  const list = P.blocks.map((b, i) => {
    const days = P.days.filter((d) => d.block === i);
    const open = next ? next.block === i : false;
    return `<details class="week-list"${open ? " open" : ""}><summary><b>Week ${i + 1}: ${esc(b)}</b><span class="small">${days.filter((d) => M.done[d.n]).length}/${days.length}</span></summary><ul class="rows">${days.map((d) => {
      const status = M.done[d.n] ? "Done" : d.n === st.next ? (st.doneToday ? "Tomorrow" : "Today") : "";
      return `<li><a class="row ${PEN}${M.done[d.n] ? " read" : ""}" href="#/mentalist/day/${d.n}"><div class="row-t"><span>${d.n}. ${esc(d.title)}</span>${status ? `<span class="small">${status}</span>` : ""}</div></a></li>`;
    }).join("")}</ul></details>`;
  }).join("");
  return `<section class="sheet ${PEN}">
      <div class="spread"><b>Six weeks, one skill a week</b><span class="small">${st.count} of ${P.days.length} days</span></div>
      ${weekGrid(P, st, M)}${lead}
    </section>
    ${next && !st.doneToday ? `<h2>Today's training</h2>${dayHTML(next)}` : ""}
    <h2>All ${P.days.length} days</h2>
    <p class="small">A new day unlocks each calendar day after you finish the one before. Read ahead any time.</p>${list}`;
}

export function viewMentalistDay(n) {
  const P = plan(), d = P.days.find((x) => x.n === n);
  if (!d) return page(`<p class="empty">There's no day ${n}. <a href="#/mentalist">Back to the programme</a></p>`);
  return page(`<p class="small mt0"><a href="#/mentalist/training">The programme</a></p>${dayHTML(d)}
    <div class="spread small" style="margin-top:12px">${n > 1 ? `<a href="#/mentalist/day/${n - 1}">Day ${n - 1}</a>` : "<span></span>"}${n < P.days.length ? `<a href="#/mentalist/day/${n + 1}">Day ${n + 1}</a>` : ""}</div>`);
}

// ------------------------------------------------------------------ gym
const bestOf = (id, level) => St.state().gym.best[`${id}:${level}`];
function gymHTML() {
  const { esc } = A, g = St.state().gym, kims = St.state().mind.kims.best, sprint = St.state().drills.best.mentalist;
  const top = (id) => G.levelsOf(id).filter((l) => bestOf(id, l)).pop();
  const row = (href, name, blurb, status) => `<li><a class="row ${PEN}" href="${href}"><div class="row-t"><span>${esc(name)}</span>${status ? `<span class="small">${esc(status)}</span>` : ""}</div><div class="row-d">${esc(blurb)}</div></a></li>`;
  const extra = {
    See: [["#/kims/1", "Kim's game", "Study a set of objects, then pick them out of a larger set.", kims[3] ? `best ${kims[3]}/16` : kims[2] ? `best ${kims[2]}/12` : kims[1] ? `best ${kims[1]}/8` : ""]],
    Calculate: [["#/drill/mentalist", "Lightning maths", "Shortcuts, cube roots and the weekday of any date, with the working.", sprint ? `best ${sprint.score}/10` : ""]],
  };
  const cal = g.cal.n ? `<p class="small">Your 90% ranges have caught the answer ${g.cal.hits} times out of ${g.cal.n} (${Math.round((100 * g.cal.hits) / g.cal.n)}%). ${esc(G.calibrationVerdict(g.cal.hits, g.cal.n))}</p>` : "";
  return `<p class="sub">Two or three drills a day beat an hour at the weekend. Practising a drill makes you better at that skill, so choose the ones you'll use.</p>
    ${G.GYM_GROUPS.map((group) => `<h2>${group}</h2><ul class="rows">${Object.entries(G.GYM).filter(([, d]) => d.group === group).map(([id, d]) => {
      const l = top(id), b = l && bestOf(id, l);
      return row(`#/gym/${id}/${l || 1}`, d.name, d.blurb, b ? `${G.levelsOf(id).length > 1 ? `level ${l}: ` : "best "}${b.s}/${b.of}` : "");
    }).join("")}${(extra[group] || []).map((x) => row(...x)).join("")}</ul>${group === "Judge" ? cal : ""}`).join("")}`;
}

function start(id, level) {
  const R = G.newRound(id, level, Math.random, { numbers: A.numbers() });
  const S = { kind: "gym", id, level, R, part: 0, i: 0, picked: null, score: 0, xp0: St.state().xp, phase: "answer", text: "", cells: {}, ranges: {} };
  A.setSession(S);
  if (R.secs) study(S);
}
function study(S) { S.phase = "study"; S.end = Date.now() + S.R.secs * 1000; }

function studyHTML(S) {
  const { esc } = A, R = S.R, st = R.parts?.[S.part]?.study;
  if (S.id === "list") return `<ol class="words">${R.words.map((w) => `<li>${esc(w)}</li>`).join("")}</ol>`;
  if (S.id === "digits") return `<p class="bignum" aria-label="${[...R.digits].join(" ")}">${R.digits.match(/../g).map((x) => `<span>${x}</span>`).join("")}</p>`;
  if (st.group) return `<ul class="faces">${st.group.map((g) => `<li>${G.faceSVG(g.p, G.describe(g.p))}<b>${esc(g.name)}</b>${g.job ? `<span class="small">${esc(g.job)}</span>` : ""}</li>`).join("")}</ul>`;
  return G.sceneSVG(st.scene);
}

function squareHTML(S, marked) {
  const { R } = S, all = G.squareCells(R.n);
  return `<div class="sq" role="group" aria-label="Magic square for ${R.n}">${all.map((v, i) => {
    if (!R.asked.includes(i)) return `<span>${v}</span>`;
    if (marked) return `<span class="${marked.ok[i] ? "ok" : "bad"}">${marked.works ? S.cells[i] : v}</span>`;
    return `<label><span class="sr-only">Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}${R.hints ? `: ${G.squareHint(i)}` : ""}</span><input inputmode="numeric" maxlength="3" autocomplete="off" data-gymcell="${i}" value="${A.esc(S.cells[i] ?? "")}" placeholder="${R.hints ? G.squareHint(i) : ""}"></label>`;
  }).join("")}</div>`;
}

function rangesHTML(S) {
  const { esc } = A;
  return `<p>For each one, give a low and a high number. You should be 90% sure that the real figure is in between. Don't look anything up. You can write 45, 8 lakh, 1.2 crore or 3 million.</p>
    ${S.R.items.map((it, i) => {
      const where = /^India\b/.test(it.field || "") ? "India" : /world/i.test(it.field || "") ? "the world" : "";
      const unit = [{ inr: "₹", usd: "US dollars", pct: "%" }[it.fmt], it.unit].filter(Boolean).join(" ");
      const r = S.ranges[i] || ["", ""];
      return `<fieldset class="range"><legend>${esc(it.label)}${where ? ` <span class="small">(${where})</span>` : ""}</legend>
        <div class="two"><label><span class="small">Low</span><input class="field" data-gymlow="${i}" value="${esc(r[0])}" autocomplete="off"></label><label><span class="small">High</span><input class="field" data-gymhigh="${i}" value="${esc(r[1])}" autocomplete="off"></label></div>
        ${unit ? `<p class="small">In ${esc(unit)}</p>` : `<p class="small"></p>`}</fieldset>`;
    }).join("")}`;
}

function answerHTML(S) {
  const { esc, inline, md } = A, R = S.R;
  if (R.mode === "mcq") {
    const items = R.parts[S.part].items, it = items[S.i];
    const n = R.parts.slice(0, S.part).reduce((a, p) => a + p.items.length, 0) + S.i;
    const answered = S.picked !== null, ok = S.picked === it.ans;
    const pic = it.face ? `<div class="oneface">${G.faceSVG(it.face, G.describe(it.face))}</div>` : it.scene ? G.sceneSVG(it.scene) : "";
    return `<div class="spread small"><span>${n + 1} of ${R.of}</span><span>${S.score} right</span></div>${pic}
      <div class="q">${md(it.q)}</div>
      <div class="opts">${it.opts.map((o, i) => `<button class="opt${answered ? (i === it.ans ? " ok" : i === S.picked ? " bad" : "") : ""}" data-act="gym-pick" data-i="${i}" ${answered ? "disabled" : ""}>${inline(o)}</button>`).join("")}</div>
      ${answered ? `<div class="feedback" role="status"><b class="${ok ? "good" : "bad"}">${ok ? "Correct." : `It was: ${inline(it.opts[it.ans])}`}</b>${it.exp ? `<div class="prose">${md(it.exp)}</div>` : ""}</div>
        <div class="btnrow"><button class="btn pen" data-act="gym-next">${n + 1 < R.of ? (S.id === "spot" ? "Next scene" : "Next") : "See your score"}</button></div>
        ${it.before ? `<p class="small" style="margin:14px 0 0">Before</p>${G.sceneSVG(it.before)}` : ""}` : ""}`;
  }
  if (R.mode === "text") return `<label class="lab mt0" for="gym-text">Type or dictate every word you remember, in order if you can.</label>
    <textarea id="gym-text" class="field" rows="5" data-gymtext autocapitalize="off" autocomplete="off">${esc(S.text)}</textarea>
    <div class="btnrow"><button class="btn pen" data-act="gym-check">Check</button></div>`;
  if (R.mode === "digits") return `<label class="lab mt0" for="gym-text">Type the ${R.of} digits</label>
    <input id="gym-text" class="field bignum-in" data-gymtext inputmode="numeric" autocomplete="off" value="${esc(S.text)}">
    <div class="btnrow"><button class="btn pen" data-act="gym-check">Check</button></div>`;
  if (R.mode === "square") return `<p>Someone says <b class="hand-n">${R.n}</b>. ${R.asked.length === 16 ? "Fill the whole grid." : "Fill the four empty cells."}</p>${squareHTML(S)}
    <div class="btnrow"><button class="btn pen" data-act="gym-check">Check</button></div>`;
  return `${rangesHTML(S)}<div class="btnrow"><button class="btn pen" data-act="gym-check">Check my ranges</button></div>`;
}

function reviewHTML(S) {
  const { esc } = A, R = S.R, M = S.mark;
  if (R.mode === "text") return `<ol class="words marked">${R.words.map((w, i) => `<li class="${M.got[i] ? "ok" : "bad"}">${esc(w)}${M.got[i] ? "" : `<span class="sr-only"> (missed)</span>`}</li>`).join("")}</ol>
    <p class="small">${M.inOrder} in the right order.${M.extra ? ` ${M.extra} of your words ${M.extra > 1 ? "weren't" : "wasn't"} on the list.` : ""} Crossed-out words are the ones you missed.</p>`;
  if (R.mode === "digits") return `<p class="bignum marked">${[...R.digits].map((x, i) => `<span class="${M.ok[i] ? "ok" : "bad"}">${x}</span>`).join("")}</p>
    <p class="small">You typed ${esc(M.typed || "nothing")}.${M.slip ? ` The first slip was at digit ${M.slip}.` : ""}</p>`;
  if (R.mode === "square") return `${squareHTML(S, M)}<p class="small">Every row, column and diagonal adds up to ${R.n}. So do the four corners, the four in the middle and each quarter.</p>`;
  if (R.mode === "ranges") return `<ul class="rows">${R.items.map((it, i) => {
    const r = M[i];
    const real = `${fmtFigure(it.n, it.fmt, sigOf(it.n))}${it.unit ? ` ${it.unit}` : ""}`;
    return `<li class="row ${r?.hit ? "pen-consult" : "pen-pm"}"><div class="row-t"><span>${esc(it.label)}</span><span class="small">${r?.hit ? "inside" : "missed"}</span></div>
      <div class="row-d all">You said ${r ? `${esc(fmtFigure(r.lo, it.fmt, 3))} to ${esc(G.rangeText(it, r.hi))}` : "nothing"}. It's <b>${esc(real)}</b>.</div><div class="row-m">${esc([it.asof, it.src].filter(Boolean).join(". "))}</div></li>`;
  }).join("")}</ul>`;
  if (S.id === "witness") return `<p class="small">Here's the scene again.</p>${G.sceneSVG(R.parts[0].study.scene)}`;
  if (S.id === "faces") return `<ul class="faces small-faces">${R.parts[0].study.group.map((g) => `<li>${G.faceSVG(g.p, G.describe(g.p))}<b>${esc(g.name)}</b>${g.job ? `<span class="small">${esc(g.job)}</span>` : ""}</li>`).join("")}</ul>`;
  return "";
}

function doneHTML(S) {
  const { esc } = A, key = `${S.id}:${S.level}`, first = St.state().gym.first[key], best = bestOf(S.id, S.level), cal = St.state().gym.cal;
  const more = G.levelsOf(S.id).includes(S.level + 1);
  const verdict = S.id === "calibrate" ? G.calibrationVerdict(cal.hits, cal.n) : G.gymVerdict(S.id, S.score, S.R.of, S.level);
  return `<div class="spread"><span class="score-big">${S.score}/${S.R.of}</span><span class="small">${St.state().gym.n[key] === 1 ? "Your first try, saved to compare later" : `${S.isBest ? "New best" : `Best ${best.s}/${best.of}`}. First try ${first.s}/${first.of}`}</span></div>
    <p>${esc(verdict)}</p>${reviewHTML(S)}
    <div class="btnrow"><button class="btn pen" data-act="gym-start">Go again</button>${more ? `<a class="btn ghost pen" href="#/gym/${S.id}/${S.level + 1}">Level ${S.level + 1}</a>` : ""}<a class="btn ghost" href="#/mentalist/training">Training</a></div>`;
}

export function viewGym(id, level) {
  const D = G.GYM[id], L = D?.levels[level];
  if (!L) return void location.replace("#/mentalist/gym");
  const { esc } = A;
  let S = A.session();
  if (!S || S.kind !== "gym" || S.id !== id || S.level !== level) S = null;
  const best = bestOf(id, level), first = St.state().gym.first[`${id}:${level}`];
  let body;
  if (!S) {
    const major = id === "digits" ? `<details class="bk"><summary>The ten sounds</summary><table class="major"><tbody>${G.MAJOR.map(([d, s]) => `<tr><th scope="row">${d}</th><td>${s}</td></tr>`).join("")}</tbody></table><p class="small">Vowels, w, h and y are free. 32 is "moon", 14 is "tyre".</p></details>` : "";
    body = `<p class="mt0">${esc(D.blurb)}</p><p><b>${esc(D.says(L, level))}</b></p><p class="tip"><b>Tip:</b> ${esc(D.tip)}</p>${major}
      <div class="btnrow"><button class="btn pen" data-act="gym-start">Start</button></div>
      <p class="small">${best ? `First try ${first.s}/${first.of}, best ${best.s}/${best.of}.` : "No score at this level yet. Your first try is saved, so you can see how far you've come."}</p>`;
  } else if (S.phase === "study") {
    const left = Math.max(0, S.end - Date.now());
    body = `<div class="spread"><b>${S.R.parts?.length > 1 ? `Scene ${S.part + 1} of ${S.R.parts.length}` : "Memorise this"}</b><span class="clock sm" id="gym-left" role="timer" aria-live="off">${Math.ceil(left / 1000)}</span></div>${studyHTML(S)}
      <div class="btnrow"><button class="btn ghost pen" data-act="gym-ready">I'm ready</button></div>`;
  } else if (S.phase === "blank") body = `<div class="blank" aria-hidden="true"></div>`;
  else if (S.phase === "answer") body = answerHTML(S);
  else body = doneHTML(S);
  const levels = G.levelsOf(id);
  A.show(`<p class="small mt0"><a href="#/mentalist/gym">Gym</a></p><h1>${esc(D.name)}</h1>
    ${levels.length > 1 ? `<div class="chips">${levels.map((l) => `<a class="chip" href="#/gym/${id}/${l}" ${l === level ? 'aria-current="true"' : ""}>Level ${l}</a>`).join("")}</div>` : ""}
    <section class="sheet ${PEN} gym" style="margin-top:12px">${body}</section>
    ${!S || S.phase === "done" ? `<div class="chips" style="margin-top:12px">${A.chip(D.card)}</div>` : ""}`, "practise", PEN);
  if (S?.phase === "study") {
    A.every(200, () => {
      const left = Math.max(0, S.end - Date.now()), el = document.getElementById("gym-left");
      if (el) el.textContent = Math.ceil(left / 1000);
      if (left <= 0 && A.session() === S) ready(S);
    });
  } else if (S?.phase === "blank") A.every(700, () => { if (A.session() === S) { S.phase = "answer"; A.render(); } });
  else if (S?.phase === "answer" && ["text", "digits"].includes(S.R.mode)) document.getElementById("gym-text")?.focus();
}

/** Study time is over. A short blank before "Spot the change" hides the flicker that would give it away. */
function ready(S) { S.phase = S.id === "spot" ? "blank" : "answer"; A.render(); }

function finish(S, score) {
  S.score = score;
  S.phase = "done";
  const r = St.gymDone(S.id, S.level, score, S.R.of);
  S.isBest = r.best;
  A.render();
  window.scrollTo({ top: 0 });
}

function check(S) {
  const R = S.R;
  if (R.mode === "text") { S.mark = G.scoreList(R.words, S.text); finish(S, S.mark.score); }
  else if (R.mode === "digits") { S.mark = G.scoreDigits(R.digits, S.text); finish(S, S.mark.score); }
  else if (R.mode === "square") {
    const num = (i) => (/^\d+$/.test(String(S.cells[i] ?? "").trim()) ? Number(S.cells[i]) : NaN);
    const cells = G.squareCells(R.n).map((v, i) => (R.asked.includes(i) ? num(i) : v));
    const m = G.scoreSquare(R.n, cells, R.asked);
    S.mark = { works: m.works, ok: Object.fromEntries(R.asked.map((i, k) => [i, m.ok[k]])) };
    finish(S, m.score);
  } else if (R.mode === "ranges") {
    const marks = R.items.map((it, i) => G.scoreRange(it, ...(S.ranges[i] || [])));
    const blank = marks.findIndex((m) => !m);
    if (blank >= 0) {
      A.toast(`Give both ends for number ${blank + 1}, such as 8 lakh and 20 lakh`);
      document.querySelector(`[data-gymlow="${blank}"]`)?.focus();
      return;
    }
    S.mark = marks;
    const hits = marks.filter((m) => m.hit).length;
    St.calAdd(hits, marks.length);
    finish(S, hits);
  }
}

// ------------------------------------------------------------------ show it
function showHTML() {
  const { esc } = A, done = St.state().mentalist.shows;
  return `<p class="sub">Ten short pieces for real people, easiest first. Each one says how it works, what to do and what to say. Practise until you can do it while talking, then perform it once this week.</p>
    <ul class="rows">${plan().shows.map((r) => `<li><a class="row ${PEN}" href="#/show/${encodeURIComponent(r.id.slice(5))}"><div class="row-t"><span>${esc(r.title)}</span><span class="small">${done[r.id] ? `done ${done[r.id].n}×` : esc(r.time || "")}</span></div><div class="row-d all">${esc(r.blurb)}</div><div class="row-m">${LEVEL_NAME[r.lvl]}</div></a></li>`).join("")}</ul>
    <p class="small" style="margin-top:12px">The rule that goes with all of them: never claim it's a power, and never use it to steer a real decision. ${A.chip("mentalist:the-mentalist-s-code")}</p>`;
}

export function viewRoutine(slug) {
  const r = plan().shows.find((x) => x.id === `show:${slug}`), { esc, md } = A;
  if (!r) return page(`<p class="empty">That piece isn't in this version. <a href="#/mentalist/show">See them all</a></p>`);
  const log = St.state().mentalist.shows[r.id];
  const steps = r.do.split("\n").map((l) => l.replace(/^\d+\.\s*/, ""));
  return page(`<p class="small mt0"><a href="#/mentalist/show">Show it</a></p><h1>${esc(r.title)}</h1>
    <p class="sub">${esc(r.blurb)}</p>
    <section class="sheet ${PEN}"><dl class="facts"><dt>How it works</dt><dd>${esc(r.secret)}</dd><dt>You need</dt><dd>${esc(r.need)}</dd><dt>Takes</dt><dd>${esc(r.time || "A minute")}. ${LEVEL_NAME[r.lvl]}.</dd></dl>
      ${toolButtons(r.tools, false)}</section>
    <h2>What to do</h2><ol class="steps">${steps.map((s) => `<li><div class="prose">${md(s)}</div></li>`).join("")}</ol>
    <div class="say"><div class="say-h">What to say</div>${md(r.say)}</div>
    <h2>If it goes wrong</h2><p>${esc(r.fix)}</p>
    <div class="chips">${r.cards.map(A.chip).join("")}</div>
    <h2>Performed it?</h2>
    <section class="sheet ${PEN}">
      <label class="lab mt0" for="show-note">Who for, and how did it go?</label>
      <textarea id="show-note" class="field" rows="2" placeholder="Saved on this device only.">${esc(log?.note || "")}</textarea>
      <div class="btnrow"><button class="btn pen" data-act="mt-show" data-id="${esc(r.id)}">${log ? "Log another performance" : "Log my first performance, +25 XP"}</button></div>
      ${log ? `<p class="small">Performed ${log.n}×, last on ${esc(A.shortDate(log.day))}.</p>` : ""}
    </section>`);
}

// ------------------------------------------------------------------ the page and its events
export function viewMentalist(tab) {
  const body = tab === "gym" ? gymHTML() : tab === "show" ? showHTML() : tab === "learn"
    ? `<p class="sub">The skills behind mentalism and clear thinking, each with what the research says, including what doesn't work.</p>${A.library("mentalist")}`
    : tab === "quiz" ? A.quiz("mentalist") : trainingHTML();
  page(`${A.switcher("mentalist")}<h1>Mentalist</h1>${A.tabs("mentalist", tab)}${body}`);
}

/** Clicks. Returns true if the action was one of ours. */
export function mentalistClick(act, el) {
  const S = A.session(), mine = S?.kind === "gym";
  switch (act) {
    case "mt-day": {
      const n = Number(el.dataset.n), total = plan().days.length;
      if (St.planDone(n, total, WHICH)) A.toast(n >= total ? "Programme complete." : `Day ${n} done. Day ${n + 1} unlocks tomorrow.`, 3600);
      else A.toast("One day at a time: this one isn't open yet");
      A.render();
      return true;
    }
    case "mt-restart":
      if (confirm("Start the programme again from day 1? Your notes and scores stay.")) { St.planRestart(WHICH); A.render(); }
      return true;
    case "mt-show": {
      const xp = St.performed(el.dataset.id, document.getElementById("show-note")?.value || "");
      A.toast(xp ? `Logged. +${xp} XP` : "Logged");
      A.render();
      return true;
    }
    case "gym-start": {
      const m = location.hash.match(/^#\/gym\/(\w+)(?:\/(\d))?/);
      if (m) { start(m[1], Number(m[2]) || 1); A.render(); window.scrollTo({ top: 0 }); }
      return true;
    }
    case "gym-ready": if (mine && S.phase === "study") ready(S); return true;
    case "gym-pick": {
      if (!mine || S.phase !== "answer" || S.picked !== null) return true;
      S.picked = Number(el.dataset.i);
      if (S.picked === S.R.parts[S.part].items[S.i].ans) S.score++;
      A.render();
      return true;
    }
    case "gym-next": {
      if (!mine || S.phase !== "answer" || S.picked === null) return true;
      S.picked = null;
      if (S.i + 1 < S.R.parts[S.part].items.length) S.i++;
      else if (S.part + 1 < S.R.parts.length) { S.part++; S.i = 0; if (S.R.secs) study(S); } else { finish(S, S.score); return true; }
      A.render();
      window.scrollTo({ top: 0 });
      return true;
    }
    case "gym-check": if (mine && S.phase === "answer") check(S); return true;
    default: return false;
  }
}

/** Typing. Returns true if the field was one of ours. */
export function mentalistInput(t) {
  const S = A.session();
  if (t.dataset.mtnote) { St.setPlanNote(Number(t.dataset.mtnote), t.value, WHICH); return true; }
  if (S?.kind !== "gym") return false;
  if (t.dataset.gymtext !== undefined) { S.text = t.value; return true; }
  if (t.dataset.gymcell !== undefined) { S.cells[t.dataset.gymcell] = t.value; return true; }
  const lo = t.dataset.gymlow, hi = t.dataset.gymhigh;
  if (lo !== undefined || hi !== undefined) { (S.ranges[lo ?? hi] ||= ["", ""])[lo !== undefined ? 0 : 1] = t.value; return true; }
  return false;
}

/** Keys 1 to 4 answer, Enter moves on or checks. */
export function mentalistKey(e) {
  const S = A.session();
  if (S?.kind !== "gym" || !location.hash.startsWith("#/gym/")) return;
  const typing = e.target.matches("input, textarea");
  if (typing) { if (e.key === "Enter" && e.target.matches("#gym-text.bignum-in, [data-gymcell]")) { e.preventDefault(); check(S); } return; }
  if (S.R.mode !== "mcq" || S.phase !== "answer") return;
  if (S.picked === null && /^[1-4]$/.test(e.key)) document.querySelectorAll('[data-act="gym-pick"]')[+e.key - 1]?.click();
  else if (S.picked !== null && e.key === "Enter") { e.preventDefault(); document.querySelector('[data-act="gym-next"]')?.click(); }
}

export const mentalistPlan = plan;
