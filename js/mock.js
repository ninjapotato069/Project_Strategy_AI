// Mock interview: a timed run through the parts of a real one, then a debrief with scores and what to fix first.
// The first half is pure (build, score, prompt) and tested; the second half is the screens, using helpers from app.js.
import * as St from "./store.js";
import * as Sp from "./speak.js";
import { canDictate, dictate } from "./dictate.js";
import { drillItem, guessItem, scoreGuess } from "./gen.js";
import { pick, parseNum, fmtBoth, fmtBig, fmtIN, trimNum } from "./core.js";

// ------------------------------------------------------------------ building one
export const ROLES = {
  consult: { name: "Strategy consulting", drill: "math", asks: /./, cases: /profit|entry|growth|deal|pric/i },
  pm: { name: "Operations, PM and Six Sigma", drill: "pm", asks: /dmaic|kpi|operating model|vendor|business case|without hurting/i, cases: /operation|implement|programme|cost|centre|courier/i },
  data: { name: "Data and business analysis", drill: "data", asks: /campaign|kpi/i, cases: /persistency|servicing|complain|insurer|quick commerce/i },
  ai: { name: "AI and agentic AI", drill: "math", cases: /genai|agents/i },
  saas: { name: "B2B SaaS", drill: "saas", cases: /copilot|pricing|ev revenue|quick commerce/i },
};
export const KINDS = {
  quick: { name: "Quick", mins: 10, parts: ["fit", "know", "guess", "story"] },
  full: { name: "Full", mins: 30, parts: ["fit", "story", "know", "know", "guess", "case", "maths", "maths", "reco", "ask"] },
};
export const PART_NAME = { fit: "Warm-up", story: "Your experience", know: "Role question", guess: "Guesstimate", case: "Case: structure", maths: "Case maths", reco: "Case: recommendation", ask: "Your questions" };
const WEIGHT = { fit: 12, story: 18, know: 12, guess: 18, case: 16, maths: 5, reco: 10, ask: 4 };

// categories and cards that aren't concepts you'd explain to a client
const NOT_TO_EXPLAIN = /\b(numbers|formats|fit|playbook|guesstimate|buzz|jira)\b|shortcuts|number units|certifications/i;
const plain = (t) => t.replace(/\s*\([^)]*\)\s*$/, "");
/** Prefer things that haven't come up in recent mocks. */
const fresh = (rng, list, avoid) => { const n = list.filter((x) => !avoid.has(x.id)); return pick(rng, n.length ? n : list); };

export function buildMock(kind, role, lib, rng = Math.random, avoid = new Set()) {
  const R = ROLES[role] || ROLES.consult, speak = lib.speak?.questions || [];
  const used = new Set(avoid);
  const spoken = (k, sets) => {
    const q = fresh(rng, speak.filter((x) => sets.includes(x.set) && !(k === "fit" && x.id === "s:questions-for-us")), used);
    used.add(q.id);
    return { k, way: "say", id: q.id, q: q.q, secs: q.secs, set: q.set, test: q.test || "", shape: q.shape || "", model: q.ex || "" };
  };
  const know = () => {
    const mine = lib.cards.filter((c) => c.track === role);
    // questions interviewers really ask, where the subject has them; otherwise explain a concept to a client
    const asked = [...mine.filter((c) => c.kind === "qa"), ...speak.filter((q) => q.set === "domain" && R.asks?.test(q.q))];
    if (asked.length && rng() < 0.75) {
      const c = fresh(rng, asked, used);
      used.add(c.id);
      if (c.q) return { k: "know", way: "say", id: c.id, q: c.q, secs: c.secs, set: c.set, test: c.test || "", shape: c.shape || "", model: c.ex || "" };
      return { k: "know", way: "say", id: c.id, card: c.id, q: c.term, secs: 90, set: "domain", test: c.test || "", shape: c.def, model: c.ex || "", code: c.code || "" };
    }
    const c = fresh(rng, mine.filter((x) => !x.kind && !x.nobuzz && !x.inbox && (x.why || x.ex) && !NOT_TO_EXPLAIN.test(`${x.cat} ${x.term}`)), used);
    used.add(c.id);
    const vs = / vs /.test(c.term);
    return { k: "know", way: "say", id: c.id, card: c.id, secs: 75, set: "domain",
      q: vs ? `**${plain(c.term)}**: what's the difference, and when does it matter?` : `Explain **${plain(c.term)}** to a client who's new to the topic. Why should they care?`,
      test: "Whether you can make a technical idea simple, correct and relevant.", shape: vs ? "One plain sentence on each. The difference that decides it. One concrete example." : "What it is in one plain sentence. Why it matters to them. One concrete example.", model: [c.def, c.why, c.ex && `Example: ${c.ex}`].filter(Boolean).join("\n") };
  };
  const C = fresh(rng, lib.cases.filter((c) => R.cases.test(`${c.cat} ${c.title}`)).length ? lib.cases.filter((c) => R.cases.test(`${c.cat} ${c.title}`)) : lib.cases, used);
  const make = {
    fit: () => spoken("fit", ["fit"]),
    story: () => spoken("story", ["story"]),
    know,
    guess: () => {
      const g = guessItem(rng);
      return { k: "guess", way: "guess", id: `gen:${g.gen}`, q: g.q, secs: 300, unit: g.unit || "", ref: g.ref, money: !!g.money, mw: !!g.mw, steps: g.steps, assume: g.assume, model: "" };
    },
    case: () => ({ k: "case", way: "write", id: C.id, q: C.prompt, title: C.title, secs: 300, test: C.tests || "", shape: "A sentence on the objective, then three or four branches that don't overlap, and which one you'd look at first and why.", model: C.structure }),
    maths: () => { const d = drillItem(R.drill, rng); return { k: "maths", way: "mcq", id: `drill:${d.gen}`, q: d.q, opts: d.opts, ans: d.ans, steps: d.steps, secs: 120, model: "" }; },
    reco: () => ({ k: "reco", way: "say", id: `${C.id}#reco`, q: "The CEO has one minute. What do you recommend, and why?", title: C.title, give: [C.data, C.analysis].filter(Boolean).join("\n\n"), secs: 75, set: "case",
      test: "Answer first, two or three reasons with numbers, a risk, and what happens next week.", shape: "Recommendation. Because one, two, three. The main risk is… Next step: …", model: C.reco }),
    ask: () => ({ k: "ask", way: "write", id: "ask", q: "What would you like to ask us? Write two questions.", secs: 120, test: "Whether you've thought about the work, not only the job.",
      shape: "One about the work, one about how success is judged.", model: "- \"What does a strong first six months look like for this role?\"\n- \"Which client problem is the team spending most time on, and what makes it hard?\"\n- \"What separates people who grow quickly here from those who don't?\"" }),
  };
  return KINDS[kind].parts.map((k) => ({ ...make[k](), w: WEIGHT[k] }));
}

// ------------------------------------------------------------------ marking it
const CONTENT = { 1: 35, 2: 65, 3: 95 }; // your own rating against the model answer
/** Marks out of 100 for one part, or null while it still needs your rating. ans: { text, secs, you, pick, r, skip } */
export function scorePart(p, a = {}) {
  if (a.skip) return 0;
  if (p.way === "mcq") return a.pick === p.ans ? 100 : 0;
  if (p.way === "guess") {
    const s = scoreGuess(a.you, p.ref);
    return !s ? 0 : s.ratio <= 1.25 ? 100 : s.ratio <= 2 ? 85 : s.ratio <= 4 ? 60 : s.ratio <= 10 ? 30 : 10;
  }
  if (!a.r) return null;
  const d = p.way === "say" ? delivery(p, a) : null;
  return Math.round(d ? 0.4 * d.score + 0.6 * CONTENT[a.r] : CONTENT[a.r]);
}
/** The delivery check, when there's a transcript long enough to judge. */
export const delivery = (p, a) => (Sp.wordCount(a?.text) >= 25 ? Sp.analyse(a.text, a.secs || 0, { set: p.set, secs: p.secs }) : null);

export function scoreMock(parts, answers) {
  const marks = parts.map((p, i) => scorePart(p, answers[i]));
  const done = parts.map((p, i) => [p.w, marks[i]]).filter(([, m]) => m !== null);
  const w = done.reduce((a, [x]) => a + x, 0);
  return { marks, open: marks.filter((m) => m === null).length, total: w ? Math.round(done.reduce((a, [x, m]) => a + x * m, 0) / w) : 0 };
}
export const verdict = (t) => (t >= 80 ? "Strong. On this showing you'd go through." : t >= 65 ? "Close. One weak part would decide it." : t >= 50 ? "Not there yet. Fix the lowest part first, then run it again." : "A first benchmark. Work on one part at a time.");

/** The part that costs the most marks, and where to practise it. */
export function fixFirst(parts, marks, role) {
  let worst = -1, cost = 0;
  parts.forEach((p, i) => { const c = marks[i] === null ? 0 : p.w * (100 - marks[i]); if (c > cost) { cost = c; worst = i; } });
  if (worst < 0) return null;
  const drill = (ROLES[role] || ROLES.consult).drill;
  const go = {
    fit: ["#/interview/practise", "Practise fit questions"], story: ["#/interview/practise", "Practise your stories"],
    know: [`#/quiz/${encodeURIComponent(`track:${role}`)}`, "Take a quiz on this subject"], guess: ["#/guess/new", "Do another guesstimate"],
    case: ["#/consult/cases", "Work through a full case"], maths: [`#/drill/${drill}`, "Run a maths sprint"], reco: ["#/consult/cases", "Work through a full case"], ask: ["#/interview", ""],
  }[parts[worst].k];
  return { i: worst, k: parts[worst].k, href: go[0], label: go[1] };
}

const clip = (t, n) => { const s = String(t || "").trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
/** Everything Claude needs to act as the interviewer afterwards, short enough to travel in a link. */
export function debriefPrompt(m) {
  const parts = m.parts.map((p, i) => {
    const said = p.way === "guess" ? `Estimate: ${p.you ? fmtBoth(p.you) : "none"} (reference ${fmtBoth(p.ref)}). Approach: ${clip(p.text, 300) || "not written"}`
      : p.way === "mcq" ? `Answered ${p.s ? "correctly" : "wrongly"}` : p.text ? `"""${clip(p.text, 700)}"""` : "(answered out loud, no transcript)";
    return `${i + 1}. ${PART_NAME[p.k]}: ${clip(p.q.replace(/\*\*/g, ""), 260)}\n${said}`;
  });
  return ["Act as a strict but fair interviewer hiring in India. I've just done a mock interview for this kind of role: "
    + `${(ROLES[m.role] || ROLES.consult).name}. Spoken answers were dictated, so ignore punctuation and spelling.`, "", clip(parts.join("\n\n"), 4800), "",
  "Reply in this order:", "1. Hire, borderline or no hire, with the main reason.", "2. A score out of 5 for each part, one line each.",
  "3. The three changes that would raise my chances most.", "4. A rewrite of my weakest answer, using only facts I gave. Mark anything I should check with [check].", "5. One follow-up question for me to answer now."].join("\n");
}

// ------------------------------------------------------------------ the screens
let A = null; // { show, esc, inline, md, meter, toast, render, lib, session, setSession, every, claude, next }
export const initMock = (helpers) => { A = helpers; };
const UI = { kind: "quick", role: "consult" };
let mic = null;
const stopMic = () => { mic?.stop(); mic = null; };
const page = (html) => A.show(html, "interview", "pen-consult");
const mmss = Sp.mmss;
const when = (at) => new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function mockSetupHTML() {
  const { esc } = A, mocks = St.state().mocks, last = mocks[0];
  const K = KINDS[UI.kind];
  const chips = (key, map, label) => `<div class="kicker">${label}</div><div class="chips" role="group" aria-label="${label}">${Object.entries(map).map(([k, v]) => `<button class="chip" data-act="mk-set" data-k="${key}" data-v="${k}" aria-pressed="${UI[key] === k}">${esc(v.name)}${v.mins ? `, ${v.mins} min` : ""}</button>`).join("")}</div>`;
  const names = K.parts.map((k) => PART_NAME[k].toLowerCase()).filter((n, i, a) => a.indexOf(n) === i);
  const live = A.session()?.kind === "mock" && !A.session().over;
  return `<section class="sheet">
      <h2 class="mt0">Mock interview</h2>
      <p class="sub">A timed run from the warm-up to your questions for them. No feedback until the end, like the real thing. Then you see model answers, rate yourself and get a score with the one thing to fix first.</p>
      ${chips("role", ROLES, "Role")}<div style="height:12px"></div>${chips("kind", KINDS, "Length")}
      <p class="small" style="margin:12px 0 0">${K.parts.length} parts: ${esc(names.join(", "))}.</p>
      <div class="btnrow">${live ? `<a class="btn pen" href="#/mock">Carry on with your interview</a><button class="btn ghost" data-act="mk-start">Start a new one</button>` : `<button class="btn pen" data-act="mk-start">Start the interview</button>`}</div>
    </section>
    ${mocks.length ? `<h2>Your mock interviews</h2>${trendHTML(mocks)}<ul class="rows">${mocks.slice(0, 12).map((m) => `<li><a class="row pen-consult" href="#/mock/${esc(m.id)}"><div class="row-t"><span>${esc(ROLES[m.role]?.name || "Interview")}</span><span class="small">${m.open ? `${m.open} to rate` : `${m.total}/100`}</span></div><div class="row-m">${KINDS[m.kind]?.name || ""}, ${when(m.at)}</div></a></li>`).join("")}</ul>` : ""}
    ${last ? "" : `<p class="small" style="margin-top:12px">Find a quiet spot and answer out loud. Use Dictate, or the mic on your keyboard, and your delivery gets checked too.</p>`}`;
}

/** Scores over time, oldest first: enough to see whether you're improving. */
function trendHTML(mocks) {
  const list = mocks.filter((m) => !m.open).slice(0, 12).reverse();
  if (list.length < 2) return "";
  const W = 340, H = 84, x = (i) => 14 + (i * (W - 60)) / (list.length - 1), y = (v) => 8 + (H - 22) * (1 - v / 100);
  const last = list.at(-1);
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mock interview scores, oldest to newest: ${list.map((m) => m.total).join(", ")}">
    <line x1="14" x2="${W - 46}" y1="${y(80)}" y2="${y(80)}" class="chart-goal"/><path class="chart-line" d="${list.map((m, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(m.total).toFixed(1)}`).join(" ")}"/>
    ${list.map((m, i) => `<circle class="${i === list.length - 1 ? "chart-today" : "chart-dot"}" cx="${x(i).toFixed(1)}" cy="${y(m.total).toFixed(1)}" r="${i === list.length - 1 ? 5 : 3}"/>`).join("")}
    <text class="chart-lab today" x="${x(list.length - 1) + 10}" y="${y(last.total) + 5}">${last.total}</text><text class="chart-lab goal" x="${W - 42}" y="${y(80) + (Math.abs(last.total - 80) < 14 ? (last.total > 80 ? 16 : -6) : 4)}">80</text></svg>`;
}

const cur = () => { const S = A.session(); return S?.kind === "mock" ? S : null; };

function startMock() {
  stopMic();
  const recent = new Set(St.state().mocks.slice(0, 6).flatMap((m) => m.parts.map((p) => p.id)));
  const parts = buildMock(UI.kind, UI.role, A.lib(), Math.random, recent);
  A.setSession({ kind: "mock", id: `m${Date.now().toString(36)}`, type: UI.kind, role: UI.role, parts, ans: parts.map(() => ({ text: "", secs: 0 })), i: 0, t0: Date.now(), at: Date.now(), over: false });
  if (location.hash === "#/mock") A.render(); else location.hash = "#/mock";
  window.scrollTo({ top: 0 });
}

function partHTML(S) {
  const { esc, inline, md } = A, p = S.parts[S.i], a = S.ans[S.i];
  const box = (label, rows, ph) => `<label class="lab" for="mk-text">${label}</label><textarea id="mk-text" class="field" data-mktext rows="${rows}" placeholder="${ph}">${esc(a.text)}</textarea>`;
  let input = "";
  if (p.way === "say") input = `<p class="small">Answer out loud. Dictate it, or tap the mic on your keyboard, to have your delivery checked. No transcript? Speak anyway and rate yourself at the end.</p>
      ${canDictate() ? `<button class="btn ghost pen sm" data-act="mk-dict" id="mk-dict">Dictate</button>` : ""}${box("What you said", 5, "Your answer appears here")}`;
  else if (p.way === "write") input = box(p.k === "ask" ? "Your two questions" : "Your structure", 7, p.k === "ask" ? "One about the work, one about how success is judged" : "Objective, then three or four branches, then where you'd start");
  else if (p.way === "guess") input = `<label class="lab" for="mk-num">Your estimate${p.unit ? ` (${esc(p.unit)})` : ""}</label><input id="mk-num" class="field" data-mknum inputmode="text" autocomplete="off" placeholder="8 lakh, 1.2 crore, 45000" value="${esc(a.num || "")}">
      <p class="small" id="mk-parsed" style="margin:6px 0 0">${a.you ? `Reads as ${esc(fmtBoth(a.you))}` : "Say your steps out loud, then commit to a number."}</p>${box("Your steps (optional)", 3, "Population, share, frequency…")}`;
  else input = `<div class="opts">${p.opts.map((o, k) => `<button class="opt${a.pick === k ? " on" : ""}" data-act="mk-pick" data-i="${k}" aria-pressed="${a.pick === k}">${inline(o)}</button>`).join("")}</div>`;
  const last = S.i + 1 === S.parts.length;
  return `<div class="progress-line"><span>Part ${S.i + 1} of ${S.parts.length}</span>${A.meter((S.i / S.parts.length) * 100)}<span class="timer" id="mk-clock" role="timer" aria-live="off">${mmss(p.secs)}</span></div>
    <section class="sheet">
      <div class="kicker">${PART_NAME[p.k]}</div>
      ${p.title && p.k === "case" ? `<h2 class="mt0">${esc(p.title)}</h2>` : ""}
      ${p.give ? `<p class="small">${esc(p.title)}. Here's what the analysis found:</p><div class="prose given">${md(p.give)}</div>` : ""}
      <div class="q">${md(p.q)}</div>${input}
      <div class="btnrow"><button class="btn pen" data-act="mk-next">${last ? "Finish and see your debrief" : "Next part"}</button><button class="btn ghost" data-act="mk-skip">Skip</button></div>
    </section>
    <p class="small" style="margin-top:12px"><button class="linkish" data-act="mk-quit">Stop this interview</button></p>`;
}

function record(S) {
  const sc = scoreMock(S.parts, S.ans);
  return { id: S.id, at: S.at, kind: S.type, role: S.role, secs: S.secs, total: sc.total, open: sc.open,
    parts: S.parts.map((p, i) => {
      const a = S.ans[i], keep = { k: p.k, way: p.way, id: p.id, card: p.card, title: p.title, q: clip(p.q, 900), secs: p.secs, set: p.set, test: p.test, shape: p.shape, model: clip(p.model, 2200), code: p.code, w: p.w, ref: p.ref, unit: p.unit, money: p.money, mw: p.mw,
        steps: p.steps, opts: p.opts, ans: p.ans, s: sc.marks[i], text: clip(a.text, 2500), took: a.secs, you: a.you, pick: a.pick, r: a.r, skip: a.skip };
      return Object.fromEntries(Object.entries(keep).filter(([, v]) => v !== undefined && v !== "" && v !== false));
    }) };
}

/** The debrief for a saved interview (or the one just finished). Rating a part updates the score straight away. */
function debriefHTML(m) {
  const { esc, inline, md } = A;
  const marks = m.parts.map((p) => p.s ?? null), fix = m.open ? null : fixFirst(m.parts, marks, m.role);
  const fmt = (p, v) => (p.money ? `₹${fmtBig(v)}` : p.mw ? `${fmtIN(v, 0)} MW` : fmtBoth(v));
  const firstOpen = m.parts.findIndex((p) => p.s == null);
  const part = (p, i) => {
    const d = p.way === "say" ? delivery(p, { text: p.text, secs: p.took }) : null;
    const you = p.skip ? `<p class="small">Skipped.</p>` : p.way === "guess" ? `<p>You said <b>${p.you ? esc(fmt(p, p.you)) : "nothing"}</b>. The reference is <b>${esc(fmt(p, p.ref))}</b>${p.you ? `, so you're ${trimNum(Math.max(p.you / p.ref, p.ref / p.you), 1)}× off` : ""}.</p>${p.text ? `<p class="small">Your steps: ${esc(p.text)}</p>` : ""}`
      : p.way === "mcq" ? `<p>${p.pick === p.ans ? "Right" : `You chose ${p.pick === undefined ? "nothing" : inline(p.opts[p.pick])}. The answer is <b>${inline(p.opts[p.ans])}</b>`}.</p>`
        : p.text ? `<blockquote class="mine">${esc(p.text)}</blockquote>` : `<p class="small">No transcript.</p>`;
    const check = d ? `<ul class="sp-checks">${d.checks.filter((c) => c.status !== "ok").slice(0, 3).map((c) => `<li class="${c.status}"><b>${esc(c.label)}</b> <span>${esc(c.value)}</span><div class="small">${esc(c.tip)}</div></li>`).join("") || `<li class="ok"><b>Delivery</b> <span>clean</span></li>`}</ul>` : "";
    const model = p.steps ? `<h4>How to get there</h4><ol class="steps">${p.steps.map((s) => `<li>${inline(s)}</li>`).join("")}</ol>`
      : p.model ? `<h4>A strong answer</h4><div class="prose">${md(p.model)}</div>${p.code ? `<pre class="code"><code>${esc(p.code)}</code></pre>` : ""}` : p.shape ? `<h4>How to shape it</h4><div class="prose">${md(p.shape)}</div>` : "";
    const rate = ["say", "write"].includes(p.way) && !p.skip ? `<div class="rate"><span class="lab">Your content, against that</span>${[[1, "Missed it"], [2, "Partly"], [3, "Nailed it"]].map(([g, l]) => `<button class="btn ghost${p.r === g ? " chosen" : ""}" data-act="mk-rate" data-id="${esc(m.id)}" data-i="${i}" data-g="${g}" aria-pressed="${p.r === g}">${l}</button>`).join("")}</div>` : "";
    return `<details class="mk-part"${i === firstOpen ? " open" : ""} data-part="${i}"><summary><span><b>${PART_NAME[p.k]}</b><span class="small">${esc(clip(p.title && p.k !== "maths" ? p.title : p.q.replace(/\*\*/g, ""), 72))}</span></span><span class="mk-s">${p.s ?? "rate"}</span></summary>
      ${p.k === "case" || p.k === "reco" ? "" : `<div class="prose">${md(p.q)}</div>`}${you}${check}
      ${p.test ? `<h4>What they look for</h4><div class="prose">${md(p.test)}</div>` : ""}${model}${rate}</details>`;
  };
  return `<section class="sheet">
      <div class="spread">${m.open ? `<b>Almost there</b>` : `<span class="score-big">${m.total}<span class="of">/100</span></span>`}<span class="small">${esc(ROLES[m.role]?.name || "")}, ${mmss(m.secs || 0)}</span></div>
      <p>${m.open ? `${m.open === 1 ? "One part still needs" : `${m.open} parts still need`} your rating. Compare your answer with the strong one, be honest, and your score appears here.` : verdict(m.total)}</p>
      ${fix && marks[fix.i] < 90 ? `<p class="fix"><b>Fix first:</b> ${PART_NAME[fix.k].toLowerCase()} (${marks[fix.i]}).${fix.label ? ` <a href="${fix.href}">${fix.label}</a>` : ""}</p>` : ""}
      <div class="btnrow"><button class="btn pen" data-act="mk-claude" data-id="${esc(m.id)}">Debrief with Claude</button><a class="btn ghost" href="#/interview">New interview</a></div>
      <p class="small" style="margin:8px 0 0">Your score uses your own ratings for content and the delivery check for spoken parts. Claude can judge the content more strictly.</p>
    </section>${A.next("mock")}
    <h2>Part by part</h2>${m.parts.map(part).join("")}`;
}

export function viewMock(id) {
  if (id) {
    const m = St.state().mocks.find((x) => x.id === id);
    if (!m) return page(`<p class="empty">That interview isn't on this device. <a href="#/interview">Back to interviews</a></p>`);
    return page(`<p class="small mt0"><a href="#/interview">Interview</a></p><h1>Debrief</h1>${debriefHTML(m)}`);
  }
  const S = cur();
  if (!S) return void location.replace("#/interview");
  if (S.over) return void location.replace(`#/mock/${S.id}`);
  page(`<h1>Mock interview</h1>${partHTML(S)}`);
  const p = S.parts[S.i], a = S.ans[S.i];
  a.t0 ||= Date.now();
  const tick = () => {
    const el = document.getElementById("mk-clock"), left = p.secs - Math.floor((Date.now() - a.t0) / 1000);
    if (el) { el.textContent = left >= 0 ? mmss(left) : `${mmss(-left)} over`; el.classList.toggle("over", left < 0); }
  };
  tick();
  A.every(500, tick);
}

function nextPart(S, skip) {
  stopMic();
  const a = S.ans[S.i], p = S.parts[S.i];
  a.secs = Math.round((Date.now() - a.t0) / 1000);
  if (skip) a.skip = true;
  else if (p.way === "guess" && !a.you) { A.toast("Commit to a number first, even a rough one"); return; }
  else if (p.way === "mcq" && a.pick === undefined) { A.toast("Pick an answer first"); return; }
  if (S.i + 1 < S.parts.length) { S.i++; A.render(); window.scrollTo({ top: 0 }); return; }
  S.over = true;
  S.secs = Math.round((Date.now() - S.t0) / 1000);
  const m = record(S);
  const xp = St.mockSave(m);
  A.toast(xp ? `Interview done. +${xp} XP` : "Interview done");
  location.replace(`#/mock/${m.id}`);
  window.scrollTo({ top: 0 });
}

export function mockClick(act, el) {
  const S = cur();
  switch (act) {
    case "mk-set": UI[el.dataset.k] = el.dataset.v; A.render(); return true;
    case "mk-start": startMock(); return true;
    case "mk-next": if (S) nextPart(S, false); return true;
    case "mk-skip": if (S) nextPart(S, true); return true;
    case "mk-quit": if (confirm("Stop this interview? It won't be saved.")) { stopMic(); A.setSession(null); location.hash = "#/interview"; } return true;
    case "mk-pick": {
      if (!S) return true;
      S.ans[S.i].pick = Number(el.dataset.i);
      el.parentElement.querySelectorAll(".opt").forEach((b) => { const on = b === el; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
      return true;
    }
    case "mk-dict": {
      if (!S) return true;
      if (mic) { stopMic(); return true; }
      const a = S.ans[S.i];
      mic = dictate({ before: a.text, onText: (t) => { a.text = t; const box = document.getElementById("mk-text"); if (box) box.value = t; },
        onEnd: (failed) => { mic = null; const b = document.getElementById("mk-dict"); if (b) b.textContent = "Dictate"; if (failed) { b?.remove(); A.toast("Dictation isn't available here. Tap the mic on your keyboard instead.", 4000); } } });
      if (mic) el.textContent = "Stop dictating"; else { el.remove(); A.toast("Dictation isn't available here. Tap the mic on your keyboard instead.", 4000); }
      return true;
    }
    case "mk-rate": {
      const m = St.state().mocks.find((x) => x.id === el.dataset.id), i = Number(el.dataset.i), p = m?.parts[i];
      if (!p) return true;
      const y = window.scrollY, first = !p.r;
      p.r = Number(el.dataset.g);
      p.s = scorePart(p, { text: p.text, secs: p.took, r: p.r });
      const sc = scoreMock(m.parts, m.parts.map((x) => ({ text: x.text, secs: x.took, you: x.you, pick: x.pick, r: x.r, skip: x.skip })));
      St.mockUpdate(m.id, { total: sc.total, open: sc.open });
      if (p.card && first) St.rate(p.card, ["", "again", "hard", "good"][p.r]);
      A.render();
      // the next part to rate opens by itself; after the last one, the score is at the top
      const next = document.querySelector(".mk-part[open]");
      if (sc.open && next) next.scrollIntoView({ block: "start" }); else window.scrollTo({ top: sc.open ? y : 0 });
      return true;
    }
    case "mk-claude": { const m = St.state().mocks.find((x) => x.id === el.dataset.id); if (m) A.claude(debriefPrompt(m)); return true; }
    default: return false;
  }
}
export function mockInput(t) {
  const S = cur();
  if (!S || S.over) return false;
  const a = S.ans[S.i];
  if (t.dataset.mktext !== undefined) { a.text = t.value; return true; }
  if (t.dataset.mknum !== undefined) {
    a.num = t.value;
    a.you = parseNum(t.value) || undefined;
    const out = document.getElementById("mk-parsed");
    if (out) out.textContent = a.you ? `Reads as ${fmtBoth(a.you)}` : t.value ? "Not a number yet: try 8 lakh, 1.2M or 45000" : "Say your steps out loud, then commit to a number.";
    return true;
  }
  return false;
}
/** Leaving the page mid-answer: stop listening, keep the interview. */
export const mockLeave = () => stopMic();
