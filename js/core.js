// Pure helpers (no DOM). Used by the app and by the Node tests.

export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (const ch of String(s)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rngFrom = (seed) => mulberry32(hashStr(seed));
export const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export const jitter = (rng, pct) => 1 + (rng() * 2 - 1) * pct;
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const sample = (rng, arr, n) => shuffle(arr, rng).slice(0, n);

// ---------- numbers ----------
export function roundSig(n, sig = 3) {
  if (!isFinite(n) || n === 0) return n;
  const p = Math.pow(10, sig - Math.ceil(Math.log10(Math.abs(n))));
  return Math.round(n * p) / p;
}

/** Trim trailing zeros: 1.50 -> "1.5", 2.00 -> "2". */
export function trimNum(x, dp = 2) {
  if (!isFinite(x)) return String(x);
  const v = Number(Number(x).toFixed(dp));
  return Object.is(v, -0) ? "0" : String(v);
}

/** Indian digit grouping: 1234567.8 -> "12,34,567.8". */
export function fmtIN(n, dp = 2) {
  if (!isFinite(n)) return String(n);
  const neg = n < 0;
  const s = trimNum(Math.abs(n), dp);
  let [int, frac] = s.split(".");
  if (int.length > 3) {
    const last3 = int.slice(-3);
    const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    int = rest + "," + last3;
  }
  return (neg ? "−" : "") + int + (frac ? "." + frac : "");
}

/** 800000 -> "8 lakh", 12000000 -> "1.2 crore", 1.6e11 -> "16,000 crore". */
export function fmtBig(n) {
  if (!isFinite(n)) return String(n);
  const a = Math.abs(n), s = n < 0 ? "−" : "";
  if (a >= 1e7) {
    const cr = a / 1e7;
    return s + (cr >= 1000 ? fmtIN(Math.round(roundSig(cr, 3)), 0) : trimNum(roundSig(cr, 3), 2)) + " crore";
  }
  if (a >= 1e5) return s + trimNum(roundSig(a / 1e5, 3), 2) + " lakh";
  if (a >= 1000) return s + fmtIN(Math.round(roundSig(a, 3)), 0);
  return s + trimNum(roundSig(a, 3), a < 10 ? 2 : 1);
}

/** 1.2e7 -> "12M", 3.4e9 -> "3.4B". */
export function fmtIntl(n) {
  if (!isFinite(n)) return String(n);
  const a = Math.abs(n), s = n < 0 ? "−" : "";
  if (a >= 1e12) return s + trimNum(roundSig(a / 1e12, 3), 2) + "T";
  if (a >= 1e9) return s + trimNum(roundSig(a / 1e9, 3), 2) + "B";
  if (a >= 1e6) return s + trimNum(roundSig(a / 1e6, 3), 2) + "M";
  if (a >= 1e3) return s + trimNum(roundSig(a / 1e3, 3), 2) + "K";
  return s + trimNum(a, 2);
}

/** Indian and international together for big numbers: "8 lakh (800K)". */
export const fmtBoth = (n) => (Math.abs(n) >= 1e5 ? `${fmtBig(n)} (${fmtIntl(n)})` : fmtBig(n));
export const fmtPct = (x, dp = 1) => trimNum(x * 100, dp) + "%";
export const fmtSignedPct = (x, dp = 1) => (x > 0 ? "+" : x < 0 ? "−" : "") + trimNum(Math.abs(x) * 100, dp) + "%";
export const fmtRs = (n) => "₹" + fmtIN(n, 0);
export const fmtCr = (n, dp = 1) => "₹" + fmtIN(Number(n.toFixed(dp)), dp) + " crore";

// ---------- fingertip numbers (Consulting > Numbers) ----------
/** Significant digits worth showing for a figure: 2 or 3. */
export function sigOf(n) {
  for (let s = 1; s <= 3; s++) if (Math.abs(roundSig(n, s) - n) <= Math.abs(n) * 1e-9) return Math.max(2, s);
  return 3;
}

function fmtUS(n, dp = 2) {
  const [int, frac] = trimNum(Math.abs(n), dp).split(".");
  return (n < 0 ? "−" : "") + int.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (frac ? "." + frac : "");
}

/** A figure the way it's usually quoted. count: lakh/crore; inr: ₹ lakh crore; usd: $ billion; intl: million/billion; pct; num. */
export function fmtFigure(n, fmt, sig = 3) {
  const v = roundSig(n, sig);
  const t = (x) => trimNum(roundSig(x, sig), 2);
  const big = (x) => (roundSig(x, sig) >= 1000 ? fmtIN(Math.round(roundSig(x, sig)), 0) : t(x));
  const indian = (x) => {
    if (x >= 1e12) return `${big(x / 1e12)} lakh crore`;
    if (x >= 1e7) { const cr = roundSig(x / 1e7, sig); return `${cr >= 1000 ? fmtIN(Math.round(cr), 0) : t(cr)} crore`; }
    if (x >= 1e5) return `${t(x / 1e5)} lakh`;
    return fmtIN(x, 2);
  };
  const western = (x) => {
    if (x >= 1e12) return `${big(x / 1e12)} trillion`;
    if (x >= 1e9) return `${t(x / 1e9)} billion`;
    if (x >= 1e6) return `${t(x / 1e6)} million`;
    return fmtUS(x, 2);
  };
  if (fmt === "count") return indian(v);
  if (fmt === "inr") return "₹" + indian(v);
  if (fmt === "usd") return "$" + western(v);
  if (fmt === "intl") return western(v);
  if (fmt === "pct") return `${t(v)}%`;
  return fmtIN(v, 2);
}

/** Up to three wrong answers for a figure that can't exceed max (a share, an age), spread apart and below the cap. */
function boundedWrong(n, max, rng, floor) {
  const cands = shuffle([0.2, 0.35, 0.5, 0.7, 1.4, 1.8, 2.5].map((f) => n * f)
    .concat(n >= 0.2 * max ? [n - 0.4 * max, n - 0.25 * max, n + 0.25 * max, n + 0.4 * max] : []), rng)
    .filter((v) => v > floor && v < max * 0.995);
  const out = [];
  for (const spread of [Math.max(0.04 * max, n * 0.3) * 0.6, 0.02 * max, 0]) {
    for (const v of cands) {
      if (out.length < 3 && !out.includes(v) && [n, ...out].every((u) => Math.abs(u - v) > Math.max(spread, 0.25 * Math.min(u, v) * (spread ? 1 : 0)))) out.push(v);
    }
  }
  return out;
}

/** Four answers to "which is closest?", smallest first: the true figure and three wrong ones 2–10x away,
 *  or spread out below a cap for shares (100%) and figures with a natural ceiling (max). */
export function figureChoices(n, fmt, rng = Math.random, max = 0) {
  const sig = sigOf(n);
  let wrong;
  if (max > n) wrong = boundedWrong(n, max, rng, n * 0.4); // an age or a count of days: stay plausible
  else if (fmt === "pct") wrong = boundedWrong(n, 100, rng, Math.max(n * 0.05, 0.5));
  else {
    const below = [pick(rng, [0.5, 0.4]), pick(rng, [0.25, 0.2]), 0.1];
    const above = [pick(rng, [2, 2.5]), pick(rng, [4, 5]), 10];
    const k = Math.floor(rng() * 4); // how many wrong answers sit below the true one
    wrong = [...below.slice(0, k), ...above.slice(0, 3 - k)].map((f) => n * f).concat([n * 20, n * 0.05]);
  }
  const vals = [n];
  const seen = new Set([fmtFigure(n, fmt, sig)]);
  for (const v of wrong) {
    const label = fmtFigure(v, fmt, sig);
    if (vals.length < 4 && !seen.has(label)) { seen.add(label); vals.push(v); }
  }
  vals.sort((a, b) => a - b);
  return { opts: vals.map((v) => fmtFigure(v, fmt, sig)), ans: vals.indexOf(n) };
}

/** A Numbers-sprint question from one item of library.json's numbers (item.field is the field it sits in). */
export function numberQuestion(item, rng = Math.random) {
  const { opts, ans } = figureChoices(item.n, item.fmt, rng, item.max || 0);
  const unit = item.unit ? ` ${item.unit}` : "";
  const where = /^India\b/.test(item.field || "") ? "India" : /world/i.test(item.field || "") ? "the world" : "";
  const exp = [item.v + ".", item.note, item.asof || item.src ? `(${[item.asof, item.src].filter(Boolean).join("; ")})` : ""].filter(Boolean).join(" ");
  return { q: `**${item.label}**${where ? ` (${where})` : ""}\nWhich is closest?`, opts: opts.map((o) => o + unit), ans, exp };
}

export const UNITS = {
  k: 1e3, thousand: 1e3, l: 1e5, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5,
  cr: 1e7, crore: 1e7, crores: 1e7, m: 1e6, mn: 1e6, mil: 1e6, million: 1e6,
  b: 1e9, bn: 1e9, billion: 1e9, t: 1e12, tn: 1e12, trillion: 1e12,
};

/** "14 lakh", "1.4M", "2,50,000", "3e6", "₹16,000 crore" -> number (or null). */
export function parseNum(text) {
  if (text == null) return null;
  let t = String(text).toLowerCase().replace(/[₹$,]/g, "").replace(/\s+/g, " ").trim();
  t = t.replace(/^(~|≈|about|around|approx\.?)\s*/, "");
  const m = t.match(/^([0-9]*\.?[0-9]+(?:e[+-]?[0-9]+)?)\s*([a-z]*)\.?$/);
  if (!m) return null;
  let v = parseFloat(m[1]);
  const u = m[2];
  if (u) {
    if (!(u in UNITS)) return null;
    v *= UNITS[u];
  }
  return isFinite(v) ? v : null;
}

// ---------- dates ----------
export function dayKey(d = new Date()) {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);
}

/** Compare dotted versions ("1.10.0" > "1.9.2"); non-numeric parts count as 0. */
export function cmpVer(a, b) {
  const pa = String(a ?? "").split(/[.\-+]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b ?? "").split(/[.\-+]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

/** Text -> masked text: hides the term (and aliases) inside a definition. */
export function maskTerms(text, names) {
  let out = text;
  const sorted = names.filter((n) => n && n.length > 2).sort((a, b) => b.length - a.length);
  for (const n of sorted) {
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`\\b${esc}\\b`, "gi"), "▢▢▢");
  }
  return out;
}

export function firstSentence(text, max = 170) {
  const t = text.replace(/\s+/g, " ").trim();
  const m = t.match(/^(.+?[.!?])(\s|$)/);
  let s = m ? m[1] : t;
  if (s.length > max) s = s.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
  return s;
}
