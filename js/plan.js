// Today's page: which steps to do now, in order, so they fit the time you have. Also where you're weakest.
// Pure: the app passes in what's available and gets back ids and minutes.

export const BUDGETS = [15, 30, 45, 60]; // minutes a day you can choose
const SLACK = 5; // a step may run this far over the budget
const REVIEW_CAP = { 15: 10, 30: 20, 45: 30, 60: 40 }; // cards to review in one sitting

/** "12 min", "5 min, then all day" -> 12, 5 */
export const minutesOf = (text, fallback = 10) => Number((String(text || "").match(/\d+/) || [fallback])[0]);

/**
 * What could go on today's page, most useful first.
 * has: { due, set: "open" | "done" | "", setLeft, mentalist, mind (minutes, 0 = nothing to do), speak, mock, fresh, practice }
 */
export function candidates(has, budget) {
  const review = Math.min(has.due || 0, REVIEW_CAP[budget] || 20);
  return [
    review && { id: "review", mins: Math.max(2, Math.round(review * 0.4)), n: review },
    has.set === "open" && { id: "set", mins: has.setLeft && has.setLeft < 6 ? 6 : 12 },
    has.mentalist && { id: "mentalist", mins: has.mentalist },
    has.mock ? { id: "mock", mins: 10 } : has.speak && { id: "speak", mins: 4 },
    has.mind && { id: "mind", mins: has.mind },
    has.fresh && { id: "fresh", mins: 6 },
    has.practice && { id: "practice", mins: 3 },
  ].filter(Boolean);
}

/** Choose the steps for today: in order of usefulness, skipping any that no longer fit. The rest are extras. */
export function choose(list, budget) {
  const page = [], extra = [];
  let used = 0;
  for (const s of list) {
    if (!page.length || used + s.mins <= budget + SLACK) { page.push(s); used += s.mins; } else extra.push(s);
  }
  return { page, extra };
}

/**
 * Today's page, fixed for the day so it doesn't reshuffle as you work. A new day, or a new time budget, makes a new one;
 * steps already on the page and finished stay on it.
 */
export function pageFor(saved, day, budget, has, isDone) {
  if (saved?.day === day && saved.budget === budget) return saved;
  const kept = saved?.day === day ? saved.page.filter((s) => isDone(s)) : [];
  const used = kept.reduce((a, s) => a + s.mins, 0);
  const rest = candidates(has, budget).filter((s) => !kept.some((k) => k.id === s.id));
  const { page, extra } = choose(rest, Math.max(5, budget - used));
  return { day, budget, page: [...kept, ...(kept.length && used >= budget ? [] : page)], extra: kept.length && used >= budget ? [...page, ...extra] : extra };
}

// ------------------------------------------------------------------ where you stand
export const ENOUGH = 10; // answers needed before a subject's score means anything

/** log: { track: "1101…" }, the last answers, newest last. */
export function standing(log, tracks) {
  return tracks.map((track) => {
    const h = log?.[track] || "";
    const ok = [...h].filter((c) => c === "1").length;
    return { track, n: h.length, ok, pct: h.length ? Math.round((100 * ok) / h.length) : null, enough: h.length >= ENOUGH };
  });
}
/** The subject to work on next: the lowest score with enough answers behind it, if it isn't already strong. */
export function weakest(log, tracks, strong = 80) {
  const list = standing(log, tracks).filter((s) => s.enough && s.pct < strong).sort((a, b) => a.pct - b.pct || b.n - a.n);
  return list[0] || null;
}

// ------------------------------------------------------------------ the week
/** This week, Monday to Sunday: { key, letter, state: "met" | "some" | "none" | "future", today } */
export function week(days, goal, todayKey, addDays) {
  const [y, m, d] = todayKey.split("-").map(Number);
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7; // Monday = 0
  return [...Array(7).keys()].map((i) => {
    const key = addDays(todayKey, i - dow), xp = days[key]?.xp || 0;
    return { key, letter: "MTWTFSS"[i], today: i === dow, xp, state: i > dow ? "future" : xp >= goal ? "met" : xp > 0 ? "some" : "none" };
  });
}
