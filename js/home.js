// The three hubs: Today (one page of steps that fits your time), Learn (every subject and search) and Practise (by minutes).
// app.js passes in its helpers (init). What goes on today's page is decided in plan.js.
import * as St from "./store.js";
import { BUDGETS, pageFor, minutesOf, standing, weakest, week, ENOUGH } from "./plan.js";
import { dayKey, addDays } from "./core.js";

let A = null; // see initHome() in app.js for what's in here
export const initHome = (helpers) => { A = helpers; };

const days = () => ({ mind: A.lib().mind?.days || [], mentalist: A.lib().mentalist?.days || [] });
const onDay = (at) => dayKey(new Date(at)) === dayKey();

// ------------------------------------------------------------------ today's page
/** What's available right now, for the planner. */
function available() {
  const s = St.state(), P = days(), set = A.setState();
  const open = (which) => {
    const list = P[which], st = St.planState(list.length, which);
    return list.length && !st.finished && !st.doneToday ? minutesOf(list[st.next - 1].time) : 0;
  };
  const lastMock = s.mocks[0]?.at || 0, dow = new Date().getDay();
  return {
    due: St.dueIds(A.cardIds()).length,
    set: set.total && !set.waiting ? "open" : "", setLeft: set.total - set.answered,
    mentalist: open("mentalist"), mind: open("mind"),
    mock: (dow === 0 || dow === 6) && Date.now() - lastMock > 4 * 86400000,
    speak: !!A.nextQuestion(), fresh: St.newLeftToday() > 0 || !s.drops[A.drop().id], practice: A.practice().length > 0,
  };
}

function isDone(step) {
  const s = St.state(), t = s.days[dayKey()] || {}, P = days();
  switch (step.id) {
    case "review": return (t.rv || 0) >= step.n || !St.dueIds(A.cardIds()).length;
    case "set": return Object.values(s.sets.hist).some((h) => h.day === dayKey());
    case "mentalist": case "mind": { const st = St.planState(P[step.id].length, step.id); return st.doneToday || st.finished; }
    case "speak": return s.speak.att.some((a) => onDay(a.at)) || s.mocks.some((m) => onDay(m.at));
    case "mock": return s.mocks.some((m) => onDay(m.at));
    case "fresh": return (t.nw || 0) >= 8 || Object.values(s.drops).some(onDay);
    case "practice": return (s.practice.log[dayKey()] || []).length > 0;
    default: return false;
  }
}

/** Words, link and colour for a step. */
function view(step) {
  const P = days(), day = (which) => { const st = St.planState(P[which].length, which); return P[which][Math.min(st.doneToday ? st.next - 2 : st.next - 1, P[which].length - 1)] || P[which][0]; };
  switch (step.id) {
    case "review": return { title: `Review ${step.n} card${step.n > 1 ? "s" : ""}`, href: "#/study/due", pen: "pen-ink", go: `Review ${step.n} card${step.n > 1 ? "s" : ""}` };
    case "set": { const st = A.setState(); return { title: `Daily set ${st.n}`, note: st.carried ? "Carried over: finish it to unlock today's" : st.answered ? `${st.answered} of ${st.total} answered` : "10 questions and a puzzle", href: "#/daily", pen: "pen-consult", go: st.answered ? "Carry on with the daily set" : "Start the daily set" }; }
    case "mentalist": { const d = day("mentalist"); return { title: d.title, note: `Mentalist, day ${d.n}`, href: `#/mentalist/day/${d.n}`, pen: "pen-mentalist", go: `Mentalist, day ${d.n}` }; }
    case "mind": { const d = day("mind"); return { title: d.title, note: `Mental strength, day ${d.n}`, href: `#/mind/day/${d.n}`, pen: "pen-mind", go: `Mental strength, day ${d.n}` }; }
    case "speak": { const q = A.nextQuestion(); return { title: "Answer one question out loud", note: q ? A.shortQ(q.q, 60) : "", href: q ? `#/iq/${encodeURIComponent(q.id)}` : "#/interview/practise", pen: "pen-consult", go: "Answer one out loud" }; }
    case "mock": return { title: "Quick mock interview", note: "Four parts, scored at the end", href: "#/interview", pen: "pen-consult", go: "Start a mock interview" };
    case "fresh": { const d = A.drop(); return St.state().drops[d.id] ? { title: "Learn new cards", note: "", href: "#/study/new", pen: "pen-ai", go: "Learn new cards" } : { title: `${d.label}: ${d.cards.length} fresh cards`, note: "Picked from this week's news and every subject", href: "#/study/drop", pen: "pen-ai", go: `Study the ${d.label.toLowerCase()}` }; }
    default: { const p = A.practice()[0]; return { title: p?.title || "One soft-skills practice", note: "Soft skills, in real life today", href: "#/soft/practice", pen: "pen-soft", go: "See today's soft-skills practice" }; }
  }
}

/** Today's page, made once a day (or again when you change the time you have). */
export function todayPage() {
  const s = St.state(), saved = s.page;
  const page = pageFor(saved, dayKey(), s.settings.minutes || 30, available(), isDone);
  if (page !== saved) St.setPage(page);
  return page;
}

const TICK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 13.2c1.9 1.4 3.3 3 4.6 5.3C11.4 12.6 14.8 8 20 4.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function stepRow(step) {
  const v = view(step), done = isDone(step), { esc } = A;
  return `<li class="${v.pen}${done ? " done" : ""}"><a href="${v.href}"><span class="box">${done ? TICK : ""}</span><span class="what"><b>${esc(v.title)}</b>${v.note ? `<span class="small">${esc(v.note)}</span>` : ""}</span><span class="min">${done ? `<span class="sr-only">Done</span>` : `${step.mins} min`}</span></a></li>`;
}

function weekStrip() {
  const s = St.state(), W = week(s.days, s.settings.goal, dayKey(), addDays), met = W.filter((d) => d.state === "met").length;
  const names = { met: "goal reached", some: "some practice", none: "no practice", future: "still to come" };
  return `<ol class="wkstrip" aria-label="This week: goal reached on ${met} day${met === 1 ? "" : "s"}">${W.map((d) => `<li class="${d.state}${d.today ? " today" : ""}"><span aria-hidden="true">${d.letter}</span><i>${d.state === "met" ? TICK : ""}</i><span class="sr-only">${A.shortDate(d.key)}: ${names[d.state]}</span></li>`).join("")}</ol>`;
}

export function viewToday() {
  const { esc } = A, s = St.state(), P = todayPage(), t = s.days[dayKey()] || { xp: 0 };
  const left = P.page.filter((x) => !isDone(x)), first = left[0], mins = left.reduce((a, x) => a + x.mins, 0);
  const extra = P.extra.filter((x) => !isDone(x));
  const budget = s.settings.minutes || 30;
  const go = first ? `<a class="btn pen wide ${view(first).pen}" href="${view(first).href}">${esc(view(first).go)}</a>`
    : `<p class="page-done">Page done.</p><p class="small" style="margin:0">+${t.xp} XP today.${St.streakNow() > 1 ? ` ${St.streakNow()} days in a row.` : ""} Come back tomorrow for a new page${extra.length ? ", or keep going below" : ""}.</p>`;
  const drop = A.drop(), dropDone = !!s.drops[drop.id];
  A.show(`<h1>${A.fmtDay(new Date())}</h1>
    ${weekStrip()}
    <section class="pad" aria-label="Today's page">
      <div class="pad-top"><h2>Today's page</h2><span class="hand">${left.length ? `${mins} min` : "done"}</span></div>
      <div class="have" role="group" aria-label="Minutes you have today"><span>I have</span>${BUDGETS.map((m) => `<button data-act="budget" data-m="${m}" aria-pressed="${m === budget}">${m}</button>`).join("")}<span>minutes</span></div>
      <ol class="todo">${P.page.map(stepRow).join("")}</ol>
      ${go}
      ${extra.length ? `<details class="more-steps"><summary>If you have more time (${extra.length})</summary><ol class="todo">${extra.map(stepRow).join("")}</ol></details>` : ""}
    </section>
    ${weakRow()}
    <h2>Fresh today</h2>
    <ul class="rows"><li><a class="row pen-ai${dropDone ? " read" : ""}" href="#/drop"><div class="row-t"><span>${esc(drop.label)}: ${drop.cards.length} cards</span><span class="small">${dropDone ? "Collected" : "+30 XP"}</span></div><div class="row-d">${esc(drop.cards.slice(0, 4).map((id) => A.shortTerm(A.card(id).term)).join(", "))} and more</div></a></li></ul>
    ${lanes(3)}
    ${A.words()}`, "today", "pen-ink");
}

/** Headlines in two lanes: AI, and business with India. */
function lanes(n) {
  const news = A.feed()?.news || [];
  if (!news.length) return `<p class="sub" style="margin-top:12px">Headlines arrive with the next refresh, four times a day.</p>`;
  const lane = (title, list) => (list.length ? `<h3 class="lane">${title}</h3><ul class="rows news">${list.slice(0, n).map(A.newsRow).join("")}</ul>` : "");
  return `${lane("AI", news.filter((x) => (x.l || "ai") === "ai"))}${lane("Business and India", news.filter((x) => x.l === "biz"))}
    <p class="small" style="margin-top:8px"><a href="#/ai/buzz">All ${news.length} headlines and what's trending</a></p>`;
}

function weakRow() {
  const w = weakest(St.state().skill, A.tracks);
  if (!w) return "";
  const { esc } = A;
  return `<h2>Weakest right now</h2><a class="weak ${A.pen[w.track]}" href="#/quiz/${encodeURIComponent(`track:${w.track}`)}"><span><b>${esc(A.trackName(w.track))}</b><span class="small">${w.ok} of your last ${w.n} right</span></span><span class="btn ghost pen sm" aria-hidden="true">10 questions</span></a>`;
}

/** At the end of a session: the next step on today's page, so one tap carries on. */
export function nextUp(just = "") {
  const P = St.state().page;
  if (!P || P.day !== dayKey()) return "";
  const left = P.page.filter((s) => s.id !== just && !isDone(s)), done = P.page.length - P.page.filter((s) => !isDone(s)).length;
  if (!left.length) return done >= P.page.length ? `<p class="nextup-done"><b>Today's page is done.</b> <a href="#/today">See your week</a></p>` : "";
  const v = view(left[0]);
  return `<a class="nextup ${v.pen}" href="${v.href}"><span class="small">Next on today's page, ${done} of ${P.page.length} done</span><b>${A.esc(v.title)}</b><span class="hand">${left[0].mins} min</span></a>`;
}
/** How many cards a "review" sitting should hold today. */
export const reviewCap = () => { const P = St.state().page; return (P?.day === dayKey() && [...P.page, ...P.extra].find((s) => s.id === "review")?.n) || 50; };

// ------------------------------------------------------------------ learn
export function searchHTML(q) {
  const { esc } = A, s = q.trim().toLowerCase();
  if (!s) return "";
  const hits = [];
  for (const id of A.cardIds()) {
    const c = A.card(id), term = c.term.toLowerCase(), aka = c.aka.find((x) => x.toLowerCase() === s) || c.aka.find((x) => x.toLowerCase().startsWith(s)) || c.aka.find((x) => x.toLowerCase().includes(s));
    const r = term === s || aka?.toLowerCase() === s ? 0 : term.startsWith(s) ? 1 : term.includes(s) ? 2 : aka ? (aka.toLowerCase().startsWith(s) ? 3 : 4) : c.def.toLowerCase().includes(s) ? 5 : 9;
    if (r < 9) hits.push([r, c, r === 5 || term.includes(s) ? "" : aka]);
  }
  hits.sort((a, b) => a[0] - b[0] || a[1].term.length - b[1].term.length);
  if (!hits.length) return `<p class="empty">Nothing matches "${esc(q)}". <a href="#/inbox">Drop it as a word</a> and the next refresh makes a card.</p>`;
  return `<p class="small">${hits.length} card${hits.length > 1 ? "s" : ""}${hits.length > 30 ? ", the closest 30 shown" : ""}</p><ul class="rows">${hits.slice(0, 30).map(([, c, also]) => `<li><a class="row ${A.pen[c.track]}" href="#/card/${encodeURIComponent(c.id)}"><div class="row-t"><span>${esc(c.term)}${also ? ` <span class="also">also ${esc(also)}</span>` : ""}</span><span class="small">${esc(A.trackShort[c.track])}</span></div><div class="row-d">${esc(A.firstSentence(c.def, 130))}</div></a></li>`).join("")}</ul>`;
}

export function viewLearn() {
  const { esc } = A, s = St.state(), stand = Object.fromEntries(standing(s.skill, A.tracks).map((x) => [x.track, x])), P = days();
  const subject = (t) => {
    const ids = A.learnIds(t), m = St.mastery(ids), due = St.dueIds(ids).length, st = stand[t];
    const seen = m.m + m.l;
    return `<li><a class="subj ${A.pen[t]}" href="${A.subjectHome[t]}"><span class="subj-n"><b>${esc(A.trackName(t))}</b><span class="small">${seen ? `${seen} of ${m.total} cards met` : `${m.total} cards`}${st.enough ? `, ${st.pct}% right lately` : ""}</span></span>${due ? `<span class="due">${due} due</span>` : ""}<span class="bar2" aria-hidden="true"><i style="width:${((m.m / m.total) * 100).toFixed(1)}%"></i><i class="l" style="width:${((m.l / m.total) * 100).toFixed(1)}%"></i></span></a></li>`;
  };
  const prog = (which, name, pen, href) => {
    const list = P[which]; if (!list.length) return "";
    const st = St.planState(list.length, which);
    return `<li><a class="row ${pen}" href="${href}"><div class="row-t"><span>${name}</span><span class="small">${st.finished ? "finished" : `day ${Math.min(st.next, list.length)} of ${list.length}`}</span></div><div class="row-d">${st.finished ? "Run it again any time." : `${st.doneToday ? "Tomorrow" : "Today"}: ${esc(list[st.next - 1].title)}`}</div></a></li>`;
  };
  const total = A.cardIds().length, nums = (A.lib().numbers || []).reduce((a, g) => a + g.items.length, 0);
  A.show(`<h1>Learn</h1>
    <label class="sr-only" for="find">Search every card</label>
    <input id="find" class="field" type="search" placeholder="Search ${total.toLocaleString("en-IN")} cards" autocomplete="off" data-find value="${esc(A.ui.find || "")}">
    <div id="find-list">${searchHTML(A.ui.find || "")}</div>
    <div id="find-rest"${A.ui.find ? " hidden" : ""}>
      <h2>Subjects</h2><ul class="subjs">${A.tracks.map(subject).join("")}</ul>
      <p class="small">Solid: mastered. Light: learning.</p>
      <h2>Programmes</h2><ul class="rows">${prog("mentalist", "Mentalist, six weeks", "pen-mentalist", "#/mentalist/training")}${prog("mind", "Mental strength, 30 days", "pen-mind", "#/mind/training")}</ul>
      <h2>Reference</h2><ul class="rows">
        <li><a class="row pen-consult" href="#/consult/numbers"><div class="row-t"><span>Fingertip numbers</span><span class="small">${nums}</span></div><div class="row-d">Population, GDP, UPI, power, fuel, SaaS benchmarks: figures to know by heart, with sources.</div></a></li>
        <li><a class="row pen-soft" href="#/soft/guides"><div class="row-t"><span>Soft-skills guides</span><span class="small">${(A.lib().guides || []).length}</span></div><div class="row-d">Step-by-step plays with lines to try, from small talk to hard conversations.</div></a></li>
        <li><a class="row pen-ai" href="#/ai/buzz"><div class="row-t">Headlines and what's trending</div><div class="row-d">Refreshed four times a day.</div></a></li>
        <li><a class="row pen-data" href="#/inbox"><div class="row-t">Drop a word</div><div class="row-d">Heard a term you don't know? Save it and it becomes a card.</div></a></li>
      </ul></div>`, "learn", "pen-ink");
}

// ------------------------------------------------------------------ practise
export function viewPractise() {
  const { esc } = A, s = St.state(), best = s.drills.best, g = s.gym.best, kims = s.mind.kims.best;
  const drill = (k) => (best[k] ? `best ${best[k].score}/10` : "");
  const gym = (id) => { const l = [3, 2, 1].find((x) => g[`${id}:${x}`]); return l ? `level ${l}: ${g[`${id}:${l}`].s}/${g[`${id}:${l}`].of}` : ""; };
  const row = (pen, href, t, d, status = "") => `<li><a class="row ${pen}" href="${href}"><div class="row-t"><span>${t}</span>${status ? `<span class="small">${esc(status)}</span>` : ""}</div><div class="row-d">${d}</div></a></li>`;
  const cases = Object.keys(s.cases).length, nCases = A.lib().cases.length;
  A.show(`<h1>Practise</h1>${weakRow()}
    <h2>Got two minutes</h2><ul class="rows">
      ${row("pen-consult", "#/drill/numbers", "Numbers sprint", "Ten fingertip figures, four choices each.", drill("numbers"))}
      ${row("pen-mentalist", "#/gym/witness/1", "Witness test", "Study a scene, then answer questions about it.", gym("witness"))}
      ${row("pen-mentalist", "#/gym/faces/1", "Names and faces", "Learn a group of people, then name each one.", gym("faces"))}
      ${row("pen-mind", "#/kims/1", "Kim's game", "Study a set of objects, then pick them out.", kims[3] ? `level 3: ${kims[3]}/16` : kims[2] ? `level 2: ${kims[2]}/12` : kims[1] ? `level 1: ${kims[1]}/8` : "")}
      ${row("pen-soft", "#/speak", "Speak for 60 seconds", "A random topic and a timer.")}
      ${row("pen-mind", "#/breathe/box/2", "Box breathing", "Settle down before something hard.")}
    </ul>
    <h2>Got five to ten</h2><ul class="rows">
      ${row("pen-consult", "#/drill/math", "Case maths sprint", "Percentages, growth, breakeven, valuation, units.", drill("math"))}
      ${row("pen-mentalist", "#/drill/mentalist", "Lightning maths sprint", "Shortcuts, cube roots and the weekday of any date.", drill("mentalist"))}
      ${row("pen-pm", "#/drill/pm", "PM and Six Sigma formulas", "Earned value, PERT, takt, DPMO, Cpk and more.", drill("pm"))}
      ${row("pen-data", "#/drill/data", "Analytics maths sprint", "Funnels, A/B tests, sample sizes, NPS.", drill("data"))}
      ${row("pen-saas", "#/drill/saas", "SaaS metrics sprint", "ARR bridges, NRR, CAC payback, Rule of 40.", drill("saas"))}
      ${row("pen-consult", "#/guess/new", "Improvise a guesstimate", "A fresh market-sizing problem with a worked answer.", s.guessHits ? `${s.guessHits} within 2×` : "")}
    </ul>
    <h2>Quiz a subject</h2><div class="chips">${A.tracks.map((t) => `<a class="chip ${A.pen[t]}" href="#/quiz/${encodeURIComponent(`track:${t}`)}">${esc(A.trackShort[t])}</a>`).join("")}</div>
    <h2>Got twenty or more</h2><ul class="rows">
      ${row("pen-consult", "#/consult/cases", "Work a case", "Clarify, structure, analyse, recommend, then compare.", `${cases} of ${nCases} done`)}
      ${row("pen-consult", "#/interview", "Mock interview", "Ten or thirty minutes, scored at the end.", s.mocks.find((m) => !m.open) ? `last ${s.mocks.find((m) => !m.open).total}/100` : "")}
      ${row("pen-mentalist", "#/mentalist/gym", "The mentalist gym", "Observation, memory, maths, performance and judgement drills.")}
    </ul>`, "practise", "pen-ink");
}

/** Accuracy by subject, for the Me page. */
export function standingHTML() {
  const { esc } = A, list = standing(St.state().skill, A.tracks);
  if (!list.some((x) => x.n)) return `<p class="sub">Answer ten questions in a subject and your score for it shows up here.</p>`;
  return `<ul class="stand">${[...list].sort((a, b) => (b.enough - a.enough) || ((a.pct ?? 101) - (b.pct ?? 101))).map((x) => `<li class="${A.pen[x.track]}"><a href="#/quiz/${encodeURIComponent(`track:${x.track}`)}"><span>${esc(A.trackName(x.track))}</span>${x.enough ? `<span class="bar3" aria-hidden="true"><i style="width:${x.pct}%"></i></span><b>${x.pct}%</b>` : `<span class="small">${ENOUGH - x.n} more answer${ENOUGH - x.n === 1 ? "" : "s"} to score it</span>`}</a></li>`).join("")}</ul>
    <p class="small">Share right in your last 30 answers, lowest first. Tap one for ten questions.</p>`;
}

export function homeClick(act, el) {
  if (act !== "budget") return false;
  St.setSetting("minutes", Number(el.dataset.m), true);
  A.render();
  return true;
}
export function homeInput(t) {
  if (t.dataset.find === undefined) return false;
  A.ui.find = t.value;
  const box = document.getElementById("find-list"), rest = document.getElementById("find-rest");
  if (box) box.innerHTML = searchHTML(t.value);
  if (rest) rest.hidden = !!t.value.trim();
  return true;
}
