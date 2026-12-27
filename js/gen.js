// "Improvise" engine: endless, auto-generated practice with worked solutions.
// Pure functions (no DOM) so they can be unit-tested in Node.
import {
  pick, randInt, jitter, clamp, shuffle, roundSig, trimNum, fmtIN, fmtBig, fmtIntl,
  fmtPct, fmtSignedPct, rngFrom,
} from "./core.js";

// ---------- option builders ----------
function build(rng, correct, wrongs, fmt) {
  const seen = new Set();
  const out = [];
  const add = (v, ok) => {
    if (typeof v !== "number" || !isFinite(v)) return;
    const s = fmt(v);
    if (seen.has(s)) return;
    seen.add(s);
    out.push({ s, ok });
  };
  add(correct, true);
  for (const w of wrongs) { if (out.length >= 4) break; add(w, false); }
  for (let k = 1; out.length < 4 && k < 60; k++) {
    const f = 1 + (k % 2 ? 1 : -1) * 0.13 * Math.ceil(k / 2);
    add(correct === 0 ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) : correct * f, false);
  }
  const sh = shuffle(out, rng);
  return { opts: sh.map((o) => o.s), ans: sh.findIndex((o) => o.ok) };
}

function buildStr(rng, correct, wrongs) {
  const uniq = [correct, ...wrongs.filter((w) => w !== correct)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4);
  const sh = shuffle(uniq, rng);
  return { opts: sh, ans: sh.indexOf(correct) };
}

const money = (z, dp = 1) => (z < 0 ? "−" : "") + "₹" + fmtIN(Math.abs(z), dp) + " crore";
const ratio = (z) => trimNum(z, 2);

// =====================================================================
// Case maths (consulting)
// =====================================================================
const NICE = [12, 15, 16, 18, 24, 25, 32, 36, 40, 45, 48, 60, 64, 72, 75, 80, 96, 120, 125, 150, 180, 240, 250, 360, 480, 640, 750, 900];

function pctOf(rng) {
  const p = pick(rng, [5, 8, 12, 15, 18, 20, 25, 35, 40, 45, 60, 65, 75, 85]);
  const b = pick(rng, NICE) * pick(rng, [10, 100, 1000]);
  const v = (p * b) / 100;
  return {
    topic: "Percentages",
    q: `What is ${p}% of ${fmtIN(b, 0)}?`,
    ...build(rng, v, [v * 10, v / 10, ((p + 5) * b) / 100, ((p - 5) * b) / 100], (z) => fmtIN(z, 2)),
    steps: [
      `10% of ${fmtIN(b, 0)} = ${fmtIN(b / 10)}.`,
      `${p}% = ${trimNum(p / 10, 1)} × ${fmtIN(b / 10)} = ${fmtIN(v)}.`,
      "Shortcut: x% of y = y% of x, so use whichever is easier.",
    ],
  };
}

function pctChange(rng) {
  const x = randInt(rng, 8, 90) * 10;
  const p = pick(rng, [-30, -25, -20, -15, -12, -8, -5, 4, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60]);
  const y = Math.round(x * (1 + p / 100));
  const v = (y - x) / x;
  return {
    topic: "Percentages",
    q: `Revenue moves from ₹${x} crore to ₹${y} crore. What is the percentage change?`,
    ...build(rng, v, [(y - x) / y, -v, v + (v > 0 ? 0.05 : -0.05)], (z) => fmtSignedPct(z)),
    steps: [
      `Change = ${y} − ${x} = ${y - x}.`,
      `Divide by the starting value: ${y - x} ÷ ${x} = ${fmtSignedPct(v)}.`,
      `Common slip: dividing by the new value gives ${fmtSignedPct((y - x) / y)}.`,
    ],
  };
}

function margin(rng) {
  const R = randInt(rng, 20, 99) * 10;
  const m = pick(rng, [4, 6, 8, 10, 12, 15, 18, 20, 25, 30]) / 100;
  const C = Math.round(R * (1 - m));
  const v = (R - C) / R;
  return {
    topic: "Percentages",
    q: `Revenue is ₹${R} crore and total costs are ₹${C} crore. What is the profit margin?`,
    ...build(rng, v, [(R - C) / C, C / R, v + 0.05], (z) => fmtPct(z)),
    steps: [
      `Profit = ${R} − ${C} = ₹${R - C} crore.`,
      `Margin = profit ÷ revenue = ${R - C} ÷ ${R} = ${fmtPct(v)}.`,
      `Dividing by cost gives the markup (${fmtPct((R - C) / C)}), not the margin.`,
    ],
  };
}

function blend(rng) {
  const a = pick(rng, [20, 30, 40, 60, 70, 75, 80]) / 100;
  const m1 = pick(rng, [5, 8, 10, 12, 15, 20, 25, 30, 35]) / 100;
  let m2 = m1;
  while (m2 === m1) m2 = pick(rng, [2, 4, 5, 8, 10, 12, 18, 22, 40]) / 100;
  const v = a * m1 + (1 - a) * m2;
  return {
    topic: "Percentages",
    q: `Segment A is ${fmtPct(a, 0)} of revenue at a ${fmtPct(m1, 0)} margin; segment B is the rest at ${fmtPct(m2, 0)}. What is the blended margin?`,
    ...build(rng, v, [(m1 + m2) / 2, m1, m2], (z) => fmtPct(z)),
    steps: [
      `Weighted average = ${fmtPct(a, 0)} × ${fmtPct(m1, 0)} + ${fmtPct(1 - a, 0)} × ${fmtPct(m2, 0)} = ${fmtPct(v)}.`,
      `A simple average (${fmtPct((m1 + m2) / 2)}) ignores the revenue mix.`,
    ],
  };
}

function breakeven(rng) {
  const FC = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30]);
  const P = pick(rng, [200, 250, 300, 400, 500, 600, 800, 1000, 1200]);
  const VC = Math.round((P * pick(rng, [0.4, 0.5, 0.6, 0.7, 0.75])) / 10) * 10;
  const units = (FC * 1e7) / (P - VC);
  return {
    topic: "Breakeven & payback",
    q: `Fixed costs are ₹${FC} crore a year. Price is ₹${P} and variable cost ₹${VC} per unit. What is the breakeven volume?`,
    ...build(rng, units, [(FC * 1e7) / P, (FC * 1e7) / VC, units * 10], (z) => fmtBig(z) + " units"),
    steps: [
      `Contribution per unit = ${P} − ${VC} = ₹${P - VC}.`,
      `Breakeven = fixed costs ÷ contribution = ${fmtIN(FC * 1e7, 0)} ÷ ${P - VC} ≈ ${fmtBig(units)} units.`,
    ],
  };
}

function payback(rng) {
  const I = pick(rng, [10, 12, 15, 20, 24, 30, 36, 40, 45, 50, 60, 80]);
  const A = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15]);
  const v = I / A;
  return {
    topic: "Breakeven & payback",
    q: `A ₹${I} crore automation project saves ₹${A} crore a year. What is the simple payback period?`,
    ...build(rng, v, [A / I, v + 1, Math.max(0.3, v - 1), v * 2], (z) => trimNum(z, 1) + " years"),
    steps: [
      `Payback = investment ÷ annual saving = ${I} ÷ ${A} = ${trimNum(v, 1)} years.`,
      "It ignores the time value of money and savings after payback; use NPV for the full picture.",
    ],
  };
}

function cagr(rng) {
  const m = pick(rng, [1.5, 2, 2.5, 3, 4]);
  const n = pick(rng, [3, 4, 5, 6, 8, 10]);
  const S = randInt(rng, 5, 50) * 10;
  const v = Math.pow(m, 1 / n) - 1;
  return {
    topic: "Growth",
    q: `Sales grow from ₹${S} crore to ₹${trimNum(S * m, 0)} crore in ${n} years. What is the CAGR?`,
    ...build(rng, v, [(m - 1) / n, v + 0.03, Math.max(0.005, v - 0.03)], (z) => fmtPct(z)),
    steps: [
      `CAGR = (End ÷ Start)^(1/n) − 1 = ${m}^(1/${n}) − 1 ≈ ${fmtPct(v)}.`,
      m === 2
        ? `Rule of 72 check: 72 ÷ ${n} ≈ ${trimNum(72 / n, 1)}%.`
        : `Check: (1 + ${fmtPct(v)})^${n} ≈ ${trimNum(Math.pow(1 + v, n), 2)}×.`,
      `The simple average (${fmtPct((m - 1) / n)} a year) overstates growth because it ignores compounding.`,
    ],
  };
}

function rule72(rng) {
  const r = pick(rng, [3, 4, 6, 8, 9, 12, 15, 18, 24]);
  const v = 72 / r;
  return {
    topic: "Growth",
    q: `Roughly how long does money take to double at ${r}% a year?`,
    ...build(rng, v, [100 / r, v * 2, 50 / r], (z) => trimNum(z, 1) + " years"),
    steps: [
      `Rule of 72: years to double ≈ 72 ÷ ${r} = ${trimNum(v, 1)} years.`,
      `Exact: ln 2 ÷ ln(1 + ${r}%) = ${trimNum(Math.log(2) / Math.log(1 + r / 100), 1)} years.`,
    ],
  };
}

function elasticity(rng) {
  const e = pick(rng, [-0.3, -0.5, -0.8, -1.2, -1.5, -2]);
  const p = (pick(rng, [5, 10, 15, 20]) / 100) * (rng() < 0.7 ? 1 : -1);
  const dq = e * p;
  const v = (1 + p) * (1 + dq) - 1;
  return {
    topic: "Growth",
    q: `Price elasticity of demand is ${e}. If price ${p > 0 ? "rises" : "falls"} ${fmtPct(Math.abs(p), 0)}, what happens to revenue?`,
    ...build(rng, v, [p, dq, -v], (z) => fmtSignedPct(z)),
    steps: [
      `Volume change = ${e} × ${fmtSignedPct(p, 0)} = ${fmtSignedPct(dq)}.`,
      `Revenue change = (1 ${p > 0 ? "+" : "−"} ${fmtPct(Math.abs(p), 0)}) × (1 ${dq > 0 ? "+" : "−"} ${fmtPct(Math.abs(dq))}) − 1 = ${fmtSignedPct(v)}.`,
      Math.abs(e) < 1
        ? "Inelastic demand: price and revenue move in the same direction."
        : "Elastic demand: price and revenue move in opposite directions.",
    ],
  };
}

function perpetuity(rng) {
  const CF = pick(rng, [5, 8, 10, 12, 15, 20, 25]);
  const r = pick(rng, [8, 10, 12, 15]);
  const g = pick(rng, [0, 0, 2, 3, 4, 5].filter((x) => x < r - 3));
  const v = CF / ((r - g) / 100);
  const fmt = (z) => "₹" + fmtIN(roundSig(z, 3), 1) + " crore";
  return {
    topic: "Valuation",
    q: g
      ? `A business will generate ₹${CF} crore of cash next year, growing ${g}% a year forever. At a ${r}% discount rate, what is it worth today?`
      : `A business generates ₹${CF} crore of cash a year, forever. At a ${r}% discount rate, what is it worth today?`,
    ...build(rng, v, g ? [CF / ((r + g) / 100), CF / (r / 100), CF * r] : [CF * r, CF / ((r + 2) / 100), v * 1.5], fmt),
    steps: g
      ? [`Growing perpetuity = CF ÷ (r − g) = ${CF} ÷ (${r}% − ${g}%) = ${fmt(v)}.`, `Without growth: ${CF} ÷ ${r}% = ${fmt(CF / (r / 100))}.`]
      : [`Perpetuity = CF ÷ r = ${CF} ÷ ${r}% = ${fmt(v)}.`, "Shortcut: at 10%, value = 10× the annual cash flow."],
  };
}

function perUser(rng) {
  const R = pick(rng, [120, 450, 800, 1200, 2400, 4800, 9600]);
  const U = pick(rng, [0.4, 0.8, 1.2, 2, 3, 6, 12]);
  const v = R / U;
  return {
    topic: "Valuation",
    q: `A platform earns ₹${fmtIN(R, 0)} crore a year from ${trimNum(U, 1)} crore users. What is the annual revenue per user?`,
    ...build(rng, v, [v * 10, v / 10, v * 100], (z) => "₹" + fmtIN(Math.round(z), 0)),
    steps: [`Crore cancels out: ${fmtIN(R, 0)} ÷ ${trimNum(U, 1)} = ₹${fmtIN(Math.round(v), 0)} per user a year (≈ ₹${fmtIN(Math.round(v / 12), 0)} a month).`],
  };
}

function units(rng) {
  const kind = pick(rng, ["cr2m", "l2m", "m2cr", "bn2cr", "lcr2t", "usd2cr"]);
  if (kind === "cr2m") {
    const x = pick(rng, [2.5, 4, 7.5, 12, 35, 80, 150, 450]);
    return { topic: "Units & share", q: `₹${x} crore is how many million rupees?`, ...build(rng, x * 10, [x, x * 100, x / 10], (z) => trimNum(z, 2) + " million"), steps: [`1 crore = 10 million, so ${x} crore = ${trimNum(x * 10, 2)} million.`] };
  }
  if (kind === "l2m") {
    const x = pick(rng, [5, 15, 25, 45, 60, 75, 120, 350]);
    return { topic: "Units & share", q: `${x} lakh is how many million?`, ...build(rng, x / 10, [x, x / 100, x * 10], (z) => trimNum(z, 2) + " million"), steps: [`10 lakh = 1 million, so ${x} lakh = ${trimNum(x / 10, 2)} million.`] };
  }
  if (kind === "m2cr") {
    const x = pick(rng, [5, 20, 45, 120, 250, 600, 1500]);
    return { topic: "Units & share", q: `${x} million is how many crore?`, ...build(rng, x / 10, [x, x * 10, x / 100], (z) => trimNum(z, 2) + " crore"), steps: [`1 crore = 10 million, so ${x} million = ${trimNum(x / 10, 2)} crore.`] };
  }
  if (kind === "bn2cr") {
    const x = pick(rng, [0.5, 1.2, 2, 3.5, 8, 15, 40]);
    return { topic: "Units & share", q: `${x} billion is how many crore?`, ...build(rng, x * 100, [x * 10, x * 1000, x * 1e4], (z) => fmtIN(z, 1) + " crore"), steps: [`1 billion = 100 crore, so ${x} billion = ${fmtIN(x * 100, 1)} crore.`] };
  }
  if (kind === "lcr2t") {
    const x = pick(rng, [2, 5, 8.9, 31, 346]);
    return { topic: "Units & share", q: `₹${x} lakh crore is how many trillion rupees?`, ...build(rng, x, [x * 10, x / 10, x * 100], (z) => trimNum(z, 2) + " trillion"), steps: [`1 lakh crore = 10⁵ × 10⁷ = 10¹² = 1 trillion, so ₹${x} lakh crore = ₹${x} trillion.`] };
  }
  const usd = pick(rng, [0.5, 1, 2.5, 4, 10, 25]);
  const fx = pick(rng, [88, 90, 92]);
  const v = (usd * 1e9 * fx) / 1e7;
  return {
    topic: "Units & share",
    q: `At ₹${fx} per dollar, US$${usd} billion is about how many crore rupees?`,
    ...build(rng, v, [v * 10, v / 10, usd * fx], (z) => "₹" + fmtIN(Math.round(z), 0) + " crore"),
    steps: [`${usd} billion × ${fx} = ₹${fmtIN(usd * fx, 1)} billion.`, `1 billion = 100 crore, so that's ₹${fmtIN(v, 0)} crore.`],
  };
}

function share(rng) {
  const M = pick(rng, [20, 25, 40, 50, 60, 80, 120]);
  const ours = Math.round(M * pick(rng, [0.06, 0.08, 0.12, 0.15, 0.18, 0.24]) * 10) / 10;
  const leader = Math.round(M * pick(rng, [0.32, 0.36, 0.4]) * 10) / 10;
  if (rng() < 0.5) {
    const v = ours / M;
    return {
      topic: "Units & share",
      q: `The market is ${M} lakh units a year and the client sells ${ours} lakh. What is its market share?`,
      ...build(rng, v, [ours / (M - ours), ours / leader, v * 10], (z) => fmtPct(z)),
      steps: [`Share = ${ours} ÷ ${M} = ${fmtPct(v)}. Say whether share is by volume or by value.`],
    };
  }
  const v = ours / leader;
  return {
    topic: "Units & share",
    q: `In a ${M} lakh-unit market the client sells ${ours} lakh units and the leader ${leader} lakh. What is the client's relative market share?`,
    ...build(rng, v, [leader / ours, ours / M, v + 0.2], (z) => trimNum(z, 2) + "×"),
    steps: [`Relative share = your share ÷ the leader's share = ${ours} ÷ ${leader} = ${trimNum(v, 2)}×.`, "Below 1× means you're not the leader (the BCG matrix uses this axis)."],
  };
}

export const MATH = { pctOf, pctChange, margin, blend, breakeven, payback, cagr, rule72, elasticity, perpetuity, perUser, units, share };

// =====================================================================
// PM, Lean & Six Sigma formulas
// =====================================================================
function evm(rng) {
  let BAC, pl, apct, AC, guard = 0;
  do {
    BAC = pick(rng, [40, 50, 80, 100, 120, 150, 200, 250, 300]);
    pl = pick(rng, [0.3, 0.4, 0.5, 0.6, 0.7]);
    apct = clamp(Math.round((pl + pick(rng, [-0.2, -0.15, -0.1, -0.05, 0.05, 0.1])) * 100) / 100, 0.15, 0.9);
    AC = Math.round(BAC * apct * pick(rng, [0.8, 0.9, 1.1, 1.2, 1.25, 1.35]) * 10) / 10;
  } while (AC >= BAC * 0.92 && ++guard < 30);
  const PV = BAC * pl, EV = BAC * apct;
  const CPI = EV / AC, SPI = EV / PV, CV = EV - AC, SV = EV - PV;
  const EAC = BAC / CPI, ETC = EAC - AC, VAC = BAC - EAC, TCPI = (BAC - EV) / (BAC - AC);
  const metric = pick(rng, ["CPI", "SPI", "CV", "SV", "EAC", "ETC", "VAC", "TCPI"]);
  const m = (z) => money(z, 1);
  const spec = {
    CPI: [CPI, [AC / EV, PV / AC, SPI], ratio],
    SPI: [SPI, [PV / EV, CPI, EV / BAC], ratio],
    CV: [CV, [AC - EV, SV, PV - AC], m],
    SV: [SV, [PV - EV, CV, AC - PV], m],
    EAC: [EAC, [BAC * CPI, AC + (BAC - EV), BAC / SPI], m],
    ETC: [ETC, [EAC - EV, BAC - AC, EAC], m],
    VAC: [VAC, [EAC - BAC, BAC - AC, CV], m],
    TCPI: [TCPI, [(BAC - AC) / (BAC - EV), CPI, 1 / CPI], ratio],
  }[metric];
  return {
    topic: "Earned value",
    q: `Budget at completion is ₹${BAC} crore. By now the plan was ${fmtPct(pl, 0)} complete; the work is actually ${fmtPct(apct, 0)} complete and ₹${fmtIN(AC, 1)} crore has been spent. What is the ${metric}?`,
    ...build(rng, spec[0], spec[1], spec[2]),
    steps: [
      `PV = ${fmtPct(pl, 0)} × ${BAC} = ₹${fmtIN(PV, 1)} crore; EV = ${fmtPct(apct, 0)} × ${BAC} = ₹${fmtIN(EV, 1)} crore; AC = ₹${fmtIN(AC, 1)} crore.`,
      `CV = EV − AC = ${m(CV)}; SV = EV − PV = ${m(SV)}.`,
      `CPI = EV ÷ AC = ${ratio(CPI)}; SPI = EV ÷ PV = ${ratio(SPI)}.`,
      `EAC = BAC ÷ CPI = ${m(EAC)}; ETC = EAC − AC = ${m(ETC)}; VAC = BAC − EAC = ${m(VAC)}.`,
      `TCPI = (BAC − EV) ÷ (BAC − AC) = ${ratio(TCPI)}.`,
      `Read: ${CPI < 1 ? "over budget" : "under budget"} and ${SPI < 1 ? "behind schedule" : "ahead of schedule"}.`,
    ],
  };
}

function pert(rng) {
  const O = randInt(rng, 2, 8), M = O + randInt(rng, 1, 6), P = M + randInt(rng, 2, 12);
  const E = (O + 4 * M + P) / 6, sd = (P - O) / 6;
  const days = (z) => trimNum(z, 2) + " days";
  const steps = [
    `E = (O + 4M + P) ÷ 6 = (${O} + ${4 * M} + ${P}) ÷ 6 = ${days(E)}.`,
    `σ ≈ (P − O) ÷ 6 = (${P} − ${O}) ÷ 6 = ${days(sd)}.`,
    `A triangular (simple) average would give ${days((O + M + P) / 3)}.`,
  ];
  if (rng() < 0.65) {
    return { topic: "Scheduling", q: `Optimistic ${O} days, most likely ${M}, pessimistic ${P}. What is the PERT (beta) estimate?`, ...build(rng, E, [(O + M + P) / 3, M, (O + P) / 2], days), steps };
  }
  return { topic: "Scheduling", q: `Optimistic ${O} days, most likely ${M}, pessimistic ${P}. What is the PERT standard deviation?`, ...build(rng, sd, [(P - O) / 3, (P - O) / 2, (P - M) / 6], days), steps };
}

function channels(rng) {
  const n = randInt(rng, 4, 12), add = randInt(rng, 2, 6);
  const c = (k) => (k * (k - 1)) / 2;
  const f = (z) => fmtIN(z, 0);
  if (rng() < 0.5) {
    return { topic: "Scheduling", q: `How many communication channels are there in a team of ${n} people?`, ...build(rng, c(n), [n * (n - 1), (n * n) / 2, c(n - 1)], f), steps: [`Channels = n(n − 1) ÷ 2 = ${n} × ${n - 1} ÷ 2 = ${c(n)}.`] };
  }
  const v = c(n + add) - c(n);
  return {
    topic: "Scheduling",
    q: `A team of ${n} grows to ${n + add}. How many communication channels are added?`,
    ...build(rng, v, [c(n + add), c(add), add * (n - 1)], f),
    steps: [`Before: ${n} × ${n - 1} ÷ 2 = ${c(n)}. After: ${n + add} × ${n + add - 1} ÷ 2 = ${c(n + add)}.`, `Added = ${c(n + add)} − ${c(n)} = ${v}.`],
  };
}

function cpm(rng) {
  const A = randInt(rng, 2, 6), B = randInt(rng, 2, 9), D = randInt(rng, 2, 6), E = randInt(rng, 1, 5);
  let C = randInt(rng, 2, 9);
  if (C === B) C += 1;
  if (rng() < 0.6) {
    const p1 = A + B + D + E, p2 = A + C + D + E, dur = Math.max(p1, p2);
    const crit = p1 > p2 ? "B" : "C", non = crit === "B" ? "C" : "B", fl = Math.abs(B - C);
    const base = `Activities in days: A ${A}; B ${B} and C ${C} both follow A; D ${D} follows both B and C; E ${E} follows D.`;
    const steps = [`Paths: A-B-D-E = ${p1} days; A-C-D-E = ${p2} days.`, `Critical path = the longer one: A-${crit}-D-E = ${dur} days.`, `${non} has ${fl} days of total float.`];
    if (rng() < 0.6) return { topic: "Scheduling", q: `${base} What is the project duration?`, ...build(rng, dur, [A + B + C + D + E, Math.min(p1, p2), dur + 1], (z) => Math.round(z) + " days"), steps };
    return { topic: "Scheduling", q: `${base} How much total float does activity ${non} have?`, ...build(rng, fl, [0, Math.max(B, C), fl + 1], (z) => Math.round(z) + " days"), steps };
  }
  // second topology: A→C, B→C, B→D, C→E, D→E
  const paths = { "A-C-E": A + C + E, "B-C-E": B + C + E, "B-D-E": B + D + E };
  const vals = Object.values(paths).sort((a, b) => b - a);
  const dur = vals[0];
  const crit = Object.keys(paths).find((k) => paths[k] === dur);
  return {
    topic: "Scheduling",
    q: `Activities in days: A ${A} and B ${B} start the project; C ${C} follows A and B; D ${D} follows B; E ${E} follows C and D. What is the project duration?`,
    ...build(rng, dur, [A + B + C + D + E, vals[1], dur + 2], (z) => Math.round(z) + " days"),
    steps: [`Paths: ${Object.entries(paths).map(([k, v]) => `${k} = ${v}`).join("; ")}.`, `The longest path (${crit}) is critical: ${dur} days.`],
  };
}

function takt(rng) {
  const hours = pick(rng, [7, 7.5, 8, 15, 22.5]);
  const demand = pick(rng, [300, 360, 450, 600, 720, 900, 1200, 1800]);
  const sec = (hours * 3600) / demand;
  return {
    topic: "Lean & flow",
    q: `Available time is ${hours} hours and customer demand is ${fmtIN(demand, 0)} units in that time. What is the takt time?`,
    ...build(rng, sec, [sec / 60, sec * 2, sec / 2], (z) => trimNum(z, 1) + " seconds"),
    steps: [`${hours} h = ${fmtIN(hours * 3600, 0)} seconds.`, `Takt = available time ÷ demand = ${fmtIN(hours * 3600, 0)} ÷ ${fmtIN(demand, 0)} = ${trimNum(sec, 1)} seconds per unit.`],
  };
}

function little(rng) {
  const th = pick(rng, [20, 25, 40, 50, 60, 80, 100, 120, 150]);
  const lt = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
  const wip = th * lt;
  const mode = pick(rng, ["lt", "wip", "th"]);
  const law = "Little's Law: WIP = throughput × lead time.";
  if (mode === "lt") return { topic: "Lean & flow", q: `A team has ${fmtIN(wip, 0)} requests in progress and closes ${th} a day. What is the average lead time?`, ...build(rng, lt, [th / wip, lt * 2, wip / 10], (z) => trimNum(z, 1) + " days"), steps: [law, `Lead time = WIP ÷ throughput = ${fmtIN(wip, 0)} ÷ ${th} = ${lt} days.`] };
  if (mode === "wip") return { topic: "Lean & flow", q: `A claims team closes ${th} claims a day, and a claim takes ${lt} days on average from receipt to closure. How many claims are open at any time, on average?`, ...build(rng, wip, [th + lt, wip * 2, th / lt], (z) => fmtIN(Math.round(z), 0) + " claims"), steps: [law, `WIP = ${th} × ${lt} = ${fmtIN(wip, 0)} claims.`] };
  return { topic: "Lean & flow", q: `${fmtIN(wip, 0)} items are in progress and the average lead time is ${lt} days. What is the throughput?`, ...build(rng, th, [wip * lt, lt / wip, th * 2], (z) => trimNum(z, 2) + " a day"), steps: [law, `Throughput = WIP ÷ lead time = ${fmtIN(wip, 0)} ÷ ${lt} = ${th} a day.`] };
}

function oee(rng) {
  const A = randInt(rng, 78, 96) / 100, P = randInt(rng, 75, 98) / 100, Q = randInt(rng, 950, 999) / 1000;
  const v = A * P * Q;
  return {
    topic: "Lean & flow",
    q: `Availability is ${fmtPct(A, 0)}, performance ${fmtPct(P, 0)} and quality ${fmtPct(Q, 1)}. What is the OEE?`,
    ...build(rng, v, [(A + P + Q) / 3, A * P, Math.min(A, P, Q)], (z) => fmtPct(z)),
    steps: [`OEE = A × P × Q = ${fmtPct(A, 0)} × ${fmtPct(P, 0)} × ${fmtPct(Q, 1)} = ${fmtPct(v)}.`, "World-class OEE is often quoted around 85%."],
  };
}

function pce(rng) {
  const va = pick(rng, [20, 30, 45, 60, 90, 120]);
  const lead = pick(rng, [1, 2, 3, 5, 6, 8]);
  const total = lead * 8 * 60;
  const v = va / total;
  return {
    topic: "Lean & flow",
    q: `A service request needs ${va} minutes of real work but takes ${lead} working day${lead > 1 ? "s" : ""} (8 hours each) end to end. What is the process cycle efficiency?`,
    ...build(rng, v, [va / (lead * 24 * 60), v * 10, 1 - v], (z) => fmtPct(z, 1)),
    steps: [`Lead time = ${lead} × 8 h × 60 = ${fmtIN(total, 0)} minutes.`, `PCE = value-added time ÷ lead time = ${va} ÷ ${fmtIN(total, 0)} = ${fmtPct(v, 1)}.`, "Most of the lead time is waiting: attack queues and handoffs first."],
  };
}

export function normInv(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const q = p - 0.5, r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
/** Long-term DPMO -> sigma level (with the 1.5σ shift). */
export const sigmaLevel = (dpmo) => normInv(1 - dpmo / 1e6) + 1.5;

function dpmo(rng) {
  const units = pick(rng, [500, 800, 1000, 1200, 1500, 2000, 2500, 4000]);
  const opp = pick(rng, [2, 3, 4, 5, 8, 10]);
  const defects = randInt(rng, 3, 60);
  const v = (defects / (units * opp)) * 1e6;
  return {
    topic: "Six Sigma",
    q: `${defects} defects are found in ${fmtIN(units, 0)} forms, each with ${opp} defect opportunities. What is the DPMO?`,
    ...build(rng, v, [(defects / units) * 1e6, v * 10, v / 10], (z) => fmtIN(Math.round(z), 0)),
    steps: [`DPMO = defects ÷ (units × opportunities) × 10⁶ = ${defects} ÷ ${fmtIN(units * opp, 0)} × 10⁶ = ${fmtIN(Math.round(v), 0)}.`, `That's roughly ${trimNum(sigmaLevel(v), 1)}σ (long-term, with the 1.5σ shift).`],
  };
}

function sigma(rng) {
  const lvl = pick(rng, [2, 3, 4, 5, 6]);
  const base = { 2: 308538, 3: 66807, 4: 6210, 5: 233, 6: 3.4 }[lvl];
  const d = lvl === 6 ? 3.4 : Math.round(base * pick(rng, [0.85, 0.95, 1.05, 1.15]));
  const others = [1, 2, 3, 4, 5, 6].filter((x) => x !== lvl).sort((a, b) => Math.abs(a - lvl) - Math.abs(b - lvl)).slice(0, 3);
  return {
    topic: "Six Sigma",
    q: `A process runs at about ${fmtIN(d, 1)} defects per million opportunities. Which long-term sigma level is closest?`,
    ...buildStr(rng, `${lvl}σ`, others.map((x) => `${x}σ`)),
    steps: ["Memorise: 308,538 ≈ 2σ; 66,807 ≈ 3σ; 6,210 ≈ 4σ; 233 ≈ 5σ; 3.4 ≈ 6σ (long-term, 1.5σ shift)."],
  };
}

function rty(rng) {
  const n = pick(rng, [3, 3, 4]);
  const ys = Array.from({ length: n }, () => randInt(rng, 85, 99) / 100);
  const v = ys.reduce((a, b) => a * b, 1);
  const avg = ys.reduce((a, b) => a + b, 0) / n;
  return {
    topic: "Six Sigma",
    q: `A process has ${n} steps with first-pass yields of ${ys.map((y) => fmtPct(y, 0)).join(", ")}. What is the rolled throughput yield?`,
    ...build(rng, v, [avg, Math.min(...ys), v - 0.05], (z) => fmtPct(z)),
    steps: [`RTY = ${ys.map((y) => fmtPct(y, 0)).join(" × ")} = ${fmtPct(v)}.`, `The average (${fmtPct(avg)}) hides the compounding "hidden factory" of rework.`],
  };
}

function cpk(rng) {
  const W = pick(rng, [20, 30, 40, 60]);
  const c = 100, LSL = c - W / 2, USL = c + W / 2;
  const sd = W / pick(rng, [4, 5, 6, 8, 9, 10, 12]);
  const off = pick(rng, [0, 0.1, 0.15, 0.2, 0.25]) * W * (rng() < 0.5 ? -1 : 1);
  const mean = c + off;
  const Cp = W / (6 * sd);
  const Cpk = Math.min(USL - mean, mean - LSL) / (3 * sd);
  const steps = [
    `Cp = (USL − LSL) ÷ 6σ = ${W} ÷ ${trimNum(6 * sd, 2)} = ${ratio(Cp)}.`,
    `Cpk = min(USL − μ, μ − LSL) ÷ 3σ = min(${trimNum(USL - mean, 1)}, ${trimNum(mean - LSL, 1)}) ÷ ${trimNum(3 * sd, 2)} = ${ratio(Cpk)}.`,
    Cpk < 1 ? "Below 1: out-of-spec output; centre the process and/or reduce variation." : Cpk < 1.33 ? "Between 1 and 1.33: marginal capability." : "1.33 or more: capable for most purposes.",
  ];
  const base = `Specification limits are ${LSL} to ${USL}. The process mean is ${trimNum(mean, 1)} and the standard deviation ${trimNum(sd, 2)}.`;
  if (rng() < 0.7) return { topic: "Six Sigma", q: `${base} What is Cpk?`, ...build(rng, Cpk, [Cp, Math.max(USL - mean, mean - LSL) / (3 * sd), Math.min(USL - mean, mean - LSL) / (6 * sd)], ratio), steps };
  return { topic: "Six Sigma", q: `${base} What is Cp?`, ...build(rng, Cp, [W / (3 * sd), (6 * sd) / W, Cp * 2], ratio), steps };
}

function rpn(rng) {
  const names = shuffle(["Wrong bank details captured", "Document not uploaded", "Duplicate payment issued", "Address not updated", "Nominee name mismatch", "Premium posted to the wrong policy"], rng).slice(0, 4);
  const rows = names.map((m) => ({ m, S: randInt(rng, 2, 10), O: randInt(rng, 2, 9), D: randInt(rng, 2, 9) }));
  rows.forEach((r) => (r.rpn = r.S * r.O * r.D));
  let best = rows.reduce((a, b) => (b.rpn > a.rpn ? b : a));
  if (rows.filter((r) => r.rpn === best.rpn).length > 1) { best.D = Math.min(10, best.D + 1); best.rpn = best.S * best.O * best.D; }
  best = rows.reduce((a, b) => (b.rpn > a.rpn ? b : a));
  return {
    topic: "Six Sigma",
    q: `By risk priority number, which failure mode should be tackled first?\n${rows.map((r) => `- ${r.m}: S ${r.S}, O ${r.O}, D ${r.D}`).join("\n")}`,
    ...buildStr(rng, best.m, rows.filter((r) => r !== best).map((r) => r.m)),
    steps: [...rows.map((r) => `${r.m}: ${r.S} × ${r.O} × ${r.D} = ${r.rpn}.`), "Also act on any mode with severity 9–10, whatever its RPN."],
  };
}

function emv(rng) {
  const p1 = pick(rng, [0.1, 0.2, 0.25, 0.3, 0.4]), i1 = pick(rng, [5, 8, 10, 12, 20, 25]);
  const p2 = pick(rng, [0.1, 0.2, 0.25, 0.3, 0.5]), i2 = pick(rng, [4, 6, 15, 30, 40]);
  const opp = rng() < 0.5 ? { p: pick(rng, [0.1, 0.2, 0.3]), i: pick(rng, [5, 10, 15]) } : null;
  const total = -(p1 * i1 + p2 * i2) + (opp ? opp.p * opp.i : 0);
  const f = (z) => (z < 0 ? "−" : "+") + "₹" + trimNum(Math.abs(z), 2) + " lakh";
  return {
    topic: "Agile & risk",
    q: `Two threats: a ${fmtPct(p1, 0)} chance of a ₹${i1} lakh cost and a ${fmtPct(p2, 0)} chance of a ₹${i2} lakh cost${opp ? `; plus an opportunity: a ${fmtPct(opp.p, 0)} chance of saving ₹${opp.i} lakh` : ""}. What is the combined expected monetary value?`,
    ...build(rng, total, [-(i1 + i2), -total, total - 2], f),
    steps: [`Threats: −(${fmtPct(p1, 0)} × ${i1}) − (${fmtPct(p2, 0)} × ${i2}) = −₹${trimNum(p1 * i1 + p2 * i2, 2)} lakh.`, opp ? `Opportunity: +${fmtPct(opp.p, 0)} × ${opp.i} = +₹${trimNum(opp.p * opp.i, 2)} lakh.` : "No opportunities to offset.", `EMV = ${f(total)}. Size the contingency reserve from the threats' EMV.`],
  };
}

function velocity(rng) {
  const v0 = randInt(rng, 18, 40);
  const vs = [v0, v0 + randInt(rng, -6, 6), v0 + randInt(rng, -6, 6)];
  const avg = (vs[0] + vs[1] + vs[2]) / 3;
  const backlog = pick(rng, [120, 160, 180, 200, 240, 300, 360]);
  const v = Math.ceil(backlog / avg);
  return {
    topic: "Agile & risk",
    q: `The last three sprints delivered ${vs.join(", ")} story points. ${backlog} points remain in the release backlog. At average velocity, how many more sprints are needed?`,
    ...build(rng, v, [Math.floor(backlog / avg), Math.ceil(backlog / Math.max(...vs)), Math.ceil(backlog / Math.min(...vs)), v + 2], (z) => Math.round(z) + " sprints"),
    steps: [`Average velocity = (${vs.join(" + ")}) ÷ 3 = ${trimNum(avg, 1)}.`, `${backlog} ÷ ${trimNum(avg, 1)} = ${trimNum(backlog / avg, 2)} → round up to ${v} sprints.`, `Give a range from best and worst sprints: ${Math.ceil(backlog / Math.max(...vs))}–${Math.ceil(backlog / Math.min(...vs))} sprints.`],
  };
}

function capacity(rng) {
  const members = randInt(rng, 4, 9), days = 10, leave = randInt(rng, 0, 6), focus = pick(rng, [0.6, 0.65, 0.7, 0.75, 0.8]);
  const v = (members * days - leave) * 8 * focus;
  return {
    topic: "Agile & risk",
    q: `A ${members}-person team has a two-week sprint (10 working days), ${leave} person-days of leave, 8-hour days and a focus factor of ${focus}. How many productive hours are available?`,
    ...build(rng, v, [members * days * 8 * focus, (members * days - leave) * 8, (members * days - leave) * focus], (z) => fmtIN(Math.round(z), 0) + " hours"),
    steps: [`Person-days = ${members} × 10 − ${leave} = ${members * days - leave}.`, `Hours = ${members * days - leave} × 8 × ${focus} = ${fmtIN(Math.round(v), 0)}.`],
  };
}

export const PMGEN = { evm, pert, cpm, channels, takt, little, oee, pce, dpmo, sigma, rty, cpk, rpn, emv, velocity, capacity };

// =====================================================================
// Data & business analysis: funnels, experiments, statistics, customer and insurance metrics
// =====================================================================
const STAGES = ["Sent", "Delivered", "Read", "Clicked", "Paid"];
const pts = (x) => trimNum(x * 100, 1);

function funnelData(rng) {
  const sent = pick(rng, [40, 50, 60, 80, 100, 120, 150, 200]) * 1000;
  const weak = randInt(rng, 0, 3);
  const rates = [0, 1, 2, 3].map((i) => (i === weak ? pick(rng, [0.15, 0.2, 0.25, 0.3, 0.35]) : pick(rng, [0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95])));
  const counts = [sent];
  for (const r of rates) counts.push(Math.round(counts[counts.length - 1] * r));
  return { counts, weak };
}
const funnelLine = (c) => STAGES.map((s, i) => `${s} ${fmtIN(c[i], 0)}`).join(", ");

function funnelOverall(rng) {
  const { counts } = funnelData(rng);
  const [s, d, r, c, p] = counts;
  const v = p / s;
  return {
    topic: "Funnels & conversion",
    q: `A payment-reminder funnel: ${funnelLine(counts)}. What is the end-to-end conversion from sent to paid?`,
    ...build(rng, v, [p / d, p / r, p / c], (z) => fmtPct(z, 1)),
    steps: [
      `End to end = last step ÷ first step = ${fmtIN(p, 0)} ÷ ${fmtIN(s, 0)} = ${fmtPct(v, 1)}.`,
      `Dividing by delivered (${fmtPct(p / d, 1)}) or read (${fmtPct(p / r, 1)}) gives a later-stage rate, not end to end.`,
    ],
  };
}

function funnelLeak(rng) {
  const { counts, weak } = funnelData(rng);
  const names = STAGES.slice(1).map((s, i) => `${STAGES[i]} to ${s}`);
  return {
    topic: "Funnels & conversion",
    q: `${funnelLine(counts)}. Which step loses the largest share of the people who reach it?`,
    ...buildStr(rng, names[weak], names.filter((_, i) => i !== weak)),
    steps: [
      ...names.map((n, i) => `${n}: ${fmtIN(counts[i + 1], 0)} ÷ ${fmtIN(counts[i], 0)} = ${fmtPct(counts[i + 1] / counts[i], 0)} carry on.`),
      `${names[weak]} has the lowest step rate, so fix that step first, whatever the absolute drop elsewhere.`,
    ],
  };
}

function ppVsPct(rng) {
  const a = pick(rng, [20, 25, 30, 40, 50, 60, 75, 80]);
  const d = pick(rng, [2, 4, 5, 6, 8, 10, 12, 15]) * (rng() < 0.75 ? 1 : -1);
  const b = a + d;
  const sign = (x) => (x > 0 ? "+" : "−");
  const label = (p, r) => `${sign(p)}${trimNum(Math.abs(p), 1)} percentage points (${fmtSignedPct(r, 1)} relative)`;
  return {
    topic: "Funnels & conversion",
    q: `The delivery rate moved from ${a}% to ${b}%. Which description is right?`,
    ...buildStr(rng, label(d, d / a), [label((d / a) * 100, d / 100), label(d, d / 100), label((d / a) * 100, d / a)]),
    steps: [
      `Percentage points: ${b} − ${a} = ${sign(d)}${Math.abs(d)} points.`,
      `Relative change: ${sign(d)}${Math.abs(d)} ÷ ${a} = ${fmtSignedPct(d / a, 1)}.`,
      "Say both when rates move: points for the absolute change, per cent for the relative one.",
    ],
  };
}

function abSig(rng) {
  const n = pick(rng, [2000, 5000, 8000, 10000, 20000, 40000]);
  const pc = pick(rng, [0.05, 0.08, 0.1, 0.12, 0.15, 0.2]);
  const lift = pick(rng, [0.005, 0.01, 0.015, 0.02, 0.03]);
  const xc = Math.round(n * pc), xv = Math.round(n * (pc + lift));
  const p1 = xc / n, p2 = xv / n, pp = (xc + xv) / (2 * n);
  const se = Math.sqrt(pp * (1 - pp) * (2 / n));
  const z = (p2 - p1) / se;
  const sig = Math.abs(z) >= 1.96;
  return {
    topic: "Experiments",
    q: `A/B test: control ${fmtIN(xc, 0)} of ${fmtIN(n, 0)} paid; variant ${fmtIN(xv, 0)} of ${fmtIN(n, 0)}. What is the pooled two-proportion z-statistic?`,
    ...build(rng, z, [z * Math.SQRT2, z / Math.SQRT2, z * 2], (v) => trimNum(v, 2)),
    steps: [
      `Rates: ${fmtPct(p1, 2)} vs ${fmtPct(p2, 2)}; pooled rate = ${fmtIN(xc + xv, 0)} ÷ ${fmtIN(2 * n, 0)} = ${fmtPct(pp, 2)}.`,
      `Standard error = √(p(1 − p) × (1/n + 1/n)) = ${trimNum(se * 100, 2)} points.`,
      `z = ${pts(p2 - p1)} ÷ ${trimNum(se * 100, 2)} = ${trimNum(z, 2)}. That's ${sig ? "at or above" : "below"} 1.96, so the difference ${sig ? "is" : "isn't"} significant at the 5% level.`,
    ],
  };
}

function sampleSize(rng) {
  const p = pick(rng, [0.05, 0.1, 0.2, 0.3, 0.4, 0.5]);
  const d = pick(rng, [0.005, 0.01, 0.02, 0.03, 0.05]);
  const k = 16 * p * (1 - p), inv = 1 / d;
  const n = k * inv * inv;
  const fmt = (z) => fmtIN(roundSig(z, 2), 0);
  return {
    topic: "Experiments",
    q: `Baseline conversion is ${fmtPct(p, 0)}. Roughly how many customers per group do you need to detect a ${pts(d)}-point lift (5% significance, 80% power)?`,
    ...build(rng, n, [n / 4, n * 4, k * inv], fmt),
    steps: [
      "Rule of thumb: n ≈ 16 × p(1 − p) ÷ Δ².",
      `16 × ${trimNum(p, 2)} × ${trimNum(1 - p, 2)} = ${trimNum(k, 2)}; Δ = ${pts(d)} points, so 1 ÷ Δ = ${trimNum(inv, 1)} and squared ≈ ${fmtIN(inv * inv, 0)}.`,
      `n ≈ ${trimNum(k, 2)} × ${fmtIN(inv * inv, 0)} ≈ ${fmt(n)} per group. Halving the lift you want to detect quadruples the sample.`,
    ],
  };
}

function holdoutLift(rng) {
  const N = pick(rng, [50, 80, 100, 150, 200, 250, 300]) * 1000;
  const h = pick(rng, [30, 35, 40, 45, 50, 55, 60]);
  const l = pick(rng, [2, 3, 4, 5, 6, 8]);
  const v = (l / 100) * N;
  return {
    topic: "Experiments",
    q: `A reminder went to ${fmtIN(N, 0)} customers and ${h + l}% paid on time, against ${h}% of a random holdout. How many extra on-time payments did the reminder cause?`,
    ...build(rng, v, [((h + l) / 100) * N, (h / 100) * N, v / 10], (z) => fmtIN(Math.round(z), 0)),
    steps: [
      `Incremental rate = ${h + l}% − ${h}% = ${l} points.`,
      `Extra payments = ${l}% × ${fmtIN(N, 0)} = ${fmtIN(v, 0)}.`,
      `Claiming all ${fmtIN(((h + l) / 100) * N, 0)} payers credits the reminder with people who'd have paid anyway.`,
    ],
  };
}

function ciProp(rng) {
  const n = pick(rng, [400, 625, 900, 1000, 1600, 2500, 10000]);
  const p = pick(rng, [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.8]);
  const x = Math.round(n * p);
  const se = Math.sqrt((p * (1 - p)) / n);
  const m = 1.96 * se;
  return {
    topic: "Statistics",
    q: `${fmtIN(x, 0)} of ${fmtIN(n, 0)} surveyed customers are satisfied (${fmtPct(p, 0)}). What is the 95% margin of error?`,
    ...build(rng, m, [se, m * 2, m / 2], (z) => `±${pts(z)} points`),
    steps: [
      `Standard error = √(p(1 − p) ÷ n) = √(${trimNum(p, 2)} × ${trimNum(1 - p, 2)} ÷ ${fmtIN(n, 0)}) = ${trimNum(se * 100, 2)} points.`,
      `Margin = 1.96 × SE = ±${pts(m)} points, so the true rate is likely between ${pts(p - m)}% and ${pts(p + m)}%.`,
      "Quadrupling the sample halves the margin.",
    ],
  };
}

function zScore(rng) {
  const mean = pick(rng, [800, 1000, 1100, 1200, 1500, 2000]);
  const sd = pick(rng, [50, 80, 100, 120, 150, 200]);
  const z = pick(rng, [-2.5, -2, -1.5, 1.5, 2, 2.5, 3, 3.5]);
  const x = mean + z * sd;
  const verdict = Math.abs(z) >= 3 ? "Beyond ±3: very unusual, so check the data load before reporting it."
    : Math.abs(z) >= 2 ? "Beyond ±2: unusual enough to investigate." : "Within ±2: ordinary day-to-day variation.";
  return {
    topic: "Statistics",
    q: `Daily service requests average ${fmtIN(mean, 0)} with a standard deviation of ${sd}. Today there were ${fmtIN(x, 0)}. What is today's z-score?`,
    ...build(rng, z, [z * 2, z / 2, -z], (v) => trimNum(v, 1)),
    steps: [`z = (x − mean) ÷ SD = (${fmtIN(x, 0)} − ${fmtIN(mean, 0)}) ÷ ${sd} = ${trimNum(z, 1)}.`, verdict],
  };
}

function meanVsMedian(rng) {
  const vals = [pick(rng, [1, 2]), pick(rng, [2, 3]), pick(rng, [3, 4]), pick(rng, [4, 5]), pick(rng, [20, 25, 30, 40, 45])];
  const sorted = vals.slice().sort((a, b) => a - b);
  const median = sorted[2], mean = vals.reduce((a, b) => a + b, 0) / 5;
  return {
    topic: "Statistics",
    q: `Five requests took ${shuffle(vals, rng).join(", ")} days to close. What is the median turnaround?`,
    ...build(rng, median, [mean, sorted[1], sorted[4]], (z) => `${trimNum(z, 1)} days`),
    steps: [
      `Sort: ${sorted.join(", ")}. The middle value is ${median} days.`,
      `The mean is ${trimNum(mean, 1)} days, pulled up by the ${sorted[4]}-day case, so the median is the better "typical" figure.`,
    ],
  };
}

function npsCalc(rng) {
  const total = pick(rng, [200, 400, 500, 800, 1000, 1200]);
  const P = Math.round(total * pick(rng, [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6]));
  const D = Math.round(total * pick(rng, [0.1, 0.15, 0.2, 0.25, 0.3]));
  const Pa = total - P - D;
  const v = ((P - D) / total) * 100;
  return {
    topic: "Customer metrics",
    q: `${fmtIN(total, 0)} survey responses: ${P} promoters (9–10), ${Pa} passives (7–8) and ${D} detractors (0–6). What is the NPS?`,
    ...build(rng, v, [((P - D) / (P + D)) * 100, (P / total) * 100, ((P - D - Pa) / total) * 100], (z) => trimNum(z, 0)),
    steps: [
      `Promoters = ${P} ÷ ${total} = ${fmtPct(P / total, 0)}; detractors = ${D} ÷ ${total} = ${fmtPct(D / total, 0)}.`,
      `NPS = ${trimNum((P / total) * 100, 0)} − ${trimNum((D / total) * 100, 0)} = ${trimNum(v, 0)}. It's a score from −100 to +100, not a percentage; passives count in the total only.`,
    ],
  };
}

function stickiness(rng) {
  const mau = pick(rng, [2, 3, 4, 5, 6, 8, 10]) * 100000;
  const r = pick(rng, [0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3]);
  const dau = Math.round(mau * r);
  return {
    topic: "Customer metrics",
    q: `An app has ${fmtIN(mau, 0)} monthly active users and ${fmtIN(dau, 0)} daily active users. What is its DAU/MAU stickiness?`,
    ...build(rng, r, [r * 2, r / 2, r * 3], (z) => fmtPct(z, 0)),
    steps: [
      `DAU ÷ MAU = ${fmtIN(dau, 0)} ÷ ${fmtIN(mau, 0)} = ${fmtPct(r, 0)}.`,
      `Roughly, the average monthly user opens the app on ${trimNum(r * 30, 1)} days a month.`,
    ],
  };
}

function clvCalc(rng) {
  const m = pick(rng, [1200, 1500, 2000, 2500, 3000, 4000]);
  const r = pick(rng, [0.7, 0.75, 0.8, 0.85, 0.9]);
  const d = pick(rng, [0.08, 0.1, 0.12]);
  const v = (m * r) / (1 + d - r);
  const fmt = (z) => "₹" + fmtIN(Math.round(z / 10) * 10, 0);
  return {
    topic: "Customer metrics",
    q: `A customer brings ₹${fmtIN(m, 0)} of margin a year, ${fmtPct(r, 0)} of customers stay each year and the discount rate is ${fmtPct(d, 0)}. Using CLV ≈ m × r ÷ (1 + d − r), what is the lifetime value?`,
    ...build(rng, v, [m / (1 - r), (m * r) / (1 - r), m * r], fmt),
    steps: [
      `Denominator: 1 + ${trimNum(d, 2)} − ${trimNum(r, 2)} = ${trimNum(1 + d - r, 2)}.`,
      `CLV = ${fmtIN(m, 0)} × ${trimNum(r, 2)} ÷ ${trimNum(1 + d - r, 2)} ≈ ${fmt(v)}.`,
      `Lifting retention by 5 points to ${fmtPct(r + 0.05, 0)} would give about ${fmt((m * (r + 0.05)) / (1 + d - r - 0.05))}: retention compounds.`,
    ],
  };
}

function persistencyCalc(rng) {
  const N = pick(rng, [8000, 12000, 16000, 20000, 25000]);
  const P = pick(rng, [40, 48, 60, 72, 90, 100]);
  const rc = pick(rng, [0.68, 0.72, 0.75, 0.78, 0.8, 0.84]);
  const rp = clamp(rc + pick(rng, [-0.06, -0.04, 0.03, 0.05, 0.07]), 0.5, 0.95);
  const n = Math.round(N * rc), p = Math.round(P * rp * 10) / 10;
  const byPrem = rng() < 0.5;
  const vc = n / N, vp = p / P, v = byPrem ? vp : vc;
  return {
    topic: "Insurance KPIs",
    q: `An issue cohort has ${fmtIN(N, 0)} policies with ₹${P} crore of annualised premium. At the 13th month, ${fmtIN(n, 0)} policies carrying ₹${trimNum(p, 1)} crore paid their renewal. What is 13th-month persistency by ${byPrem ? "premium" : "number of policies"}?`,
    ...build(rng, v, [byPrem ? vc : vp, 1 - v, v - 0.05], (z) => fmtPct(z, 1)),
    steps: [
      `By number of policies: ${fmtIN(n, 0)} ÷ ${fmtIN(N, 0)} = ${fmtPct(vc, 1)}.`,
      `By premium: ₹${trimNum(p, 1)} ÷ ₹${P} crore = ${fmtPct(vp, 1)}.`,
      `Premium persistency is ${vp > vc ? "higher, so larger policies are renewing better" : "lower, so larger policies are lapsing more"}: worth a look by ticket size.`,
    ],
  };
}

function apeCalc(rng) {
  const R = pick(rng, [120, 180, 240, 300, 450, 600]);
  const S = pick(rng, [100, 200, 250, 400, 500, 800]);
  const v = R + 0.1 * S;
  return {
    topic: "Insurance KPIs",
    q: `New business this quarter: ₹${R} crore of annualised regular premium and ₹${S} crore of single premium. What is the APE?`,
    ...build(rng, v, [R + S, R, R + 0.5 * S], (z) => money(z, 0)),
    steps: [
      "APE = annualised regular premium + 10% of single premium.",
      `= ${R} + 0.1 × ${S} = ₹${fmtIN(v, 0)} crore.`,
      `Counting single premium in full (₹${fmtIN(R + S, 0)} crore) would overstate sales.`,
    ],
  };
}

export const DATAGEN = {
  funnelOverall, funnelLeak, ppVsPct, abSig, sampleSize, holdoutLift, ciProp, zScore, meanVsMedian,
  npsCalc, stickiness, clvCalc, persistencyCalc, apeCalc,
};

// =====================================================================
// B2B SaaS metrics
// =====================================================================
/** Whole numbers with thousands commas: 18000 -> "18,000". */
const grp = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** Dollars the way SaaS people write them: $950, $8,333, $22K, $150K, $48.4M, $1.2B. */
export const usd = (z) => {
  const a = Math.abs(z), sg = z < 0 ? "−" : "";
  if (a >= 1e9) return `${sg}$${trimNum(roundSig(a / 1e9, 3), 2)}B`;
  if (a >= 1e6) return `${sg}$${trimNum(roundSig(a / 1e6, 3), 2)}M`;
  if (a >= 1e4) return `${sg}$${trimNum(roundSig(a / 1e3, 3), 1)}K`;
  if (a >= 100) return `${sg}$${grp(a)}`;
  return `${sg}$${trimNum(a, 2)}`;
};
const signed = (x) => (x < 0 ? `−${-x}` : String(x));
const grade = (bm) => (bm < 1 ? "amazing" : bm <= 1.5 ? "great" : bm <= 2 ? "good" : bm <= 3 ? "suspect" : "bad");
const mnCall = (m) => (m >= 0.75 ? "invest more in growth" : m >= 0.5 ? "keep spending, but tune efficiency" : "fix efficiency before spending more");

function arrFromMrr(rng) {
  const mrr = pick(rng, [80, 120, 150, 250, 420, 600, 750]) * 1e3;
  const one = pick(rng, [20, 30, 45, 60]) * 1e3;
  const v = mrr * 12;
  return {
    topic: "ARR & growth",
    q: `This month's recurring subscription revenue (MRR) is ${usd(mrr)}. The company also earned ${usd(one)} of one-time implementation fees. What is its ARR?`,
    ...build(rng, v, [(mrr + one) * 12, mrr + one, v + one], usd),
    steps: [
      `ARR counts recurring revenue only, so leave out the ${usd(one)} of one-time fees.`,
      `ARR = MRR × 12 = ${usd(mrr)} × 12 = ${usd(v)}.`,
    ],
  };
}

/** One year's ARR movements, as shares of opening ARR. */
function bridge(rng) {
  const open = pick(rng, [10, 20, 25, 40, 50, 80]) * 1e6;
  const f = (arr) => open * pick(rng, arr);
  return { open, nw: f([0.15, 0.2, 0.25, 0.3]), ex: f([0.08, 0.1, 0.12, 0.15]), con: f([0.02, 0.03, 0.04]), ch: f([0.05, 0.06, 0.08, 0.1]) };
}
const bridgeText = (b) => `Opening ARR was ${usd(b.open)}. New customers added ${usd(b.nw)}, expansion ${usd(b.ex)}, downgrades cost ${usd(b.con)} and churn ${usd(b.ch)}.`;

function arrBridge(rng) {
  const b = bridge(rng);
  const v = b.open + b.nw + b.ex - b.con - b.ch;
  return {
    topic: "ARR & growth",
    q: `${bridgeText(b)} What is closing ARR?`,
    ...build(rng, v, [b.open + b.nw + b.ex, b.open + b.nw + b.ex + b.con + b.ch, b.open + b.nw - b.ch], usd),
    steps: [
      "Closing ARR = opening + new + expansion − contraction − churn.",
      `= ${usd(b.open)} + ${usd(b.nw)} + ${usd(b.ex)} − ${usd(b.con)} − ${usd(b.ch)} = ${usd(v)}.`,
    ],
  };
}

function arrGrowth(rng) {
  const b = bridge(rng);
  const nn = b.nw + b.ex - b.con - b.ch;
  const v = nn / b.open;
  return {
    topic: "ARR & growth",
    q: `${bridgeText(b)} By how much did ARR grow?`,
    ...build(rng, v, [b.nw / b.open, (b.nw + b.ex) / b.open, (b.nw + b.ex + b.con + b.ch) / b.open], (z) => fmtPct(z, 1)),
    steps: [
      `Net new ARR = ${usd(b.nw)} + ${usd(b.ex)} − ${usd(b.con)} − ${usd(b.ch)} = ${usd(nn)}.`,
      `Growth = ${usd(nn)} ÷ ${usd(b.open)} = ${fmtPct(v, 1)}.`,
    ],
  };
}

/** A year of movements in last year's customers, plus new-customer ARR to ignore. */
function cohort(rng) {
  const start = pick(rng, [5, 8, 10, 12, 20, 30]) * 1e6;
  const f = (arr) => start * pick(rng, arr);
  return { start, ex: f([0.1, 0.12, 0.15, 0.2, 0.25]), con: f([0.02, 0.03, 0.04, 0.05]), ch: f([0.04, 0.05, 0.06, 0.08, 0.1]), nw: f([0.2, 0.3, 0.4]) };
}
const cohortText = (c) => `A year ago your customers paid ${usd(c.start)} of ARR. Since then those customers expanded by ${usd(c.ex)}, downgraded by ${usd(c.con)} and churned ${usd(c.ch)}, and new customers added ${usd(c.nw)}.`;

function nrrCalc(rng) {
  const c = cohort(rng);
  const v = (c.start + c.ex - c.con - c.ch) / c.start;
  return {
    topic: "Retention",
    q: `${cohortText(c)} What is net revenue retention?`,
    ...build(rng, v, [(c.start + c.ex - c.con - c.ch + c.nw) / c.start, (c.start - c.con - c.ch) / c.start, (c.start + c.ex) / c.start], (z) => fmtPct(z, 0)),
    steps: [
      "NRR follows the same customers, so new-customer ARR stays out.",
      `NRR = (${usd(c.start)} + ${usd(c.ex)} − ${usd(c.con)} − ${usd(c.ch)}) ÷ ${usd(c.start)} = ${fmtPct(v, 0)}.`,
    ],
  };
}

function grrCalc(rng) {
  const c = cohort(rng);
  const v = (c.start - c.con - c.ch) / c.start;
  return {
    topic: "Retention",
    q: `${cohortText(c)} What is gross revenue retention?`,
    ...build(rng, v, [(c.start + c.ex - c.con - c.ch) / c.start, (c.start - c.ch) / c.start, (c.start + c.ex - c.ch) / c.start], (z) => fmtPct(z, 0)),
    steps: [
      "GRR counts only losses: downgrades and churn. Expansion and new customers stay out, so it can't exceed 100%.",
      `GRR = (${usd(c.start)} − ${usd(c.con)} − ${usd(c.ch)}) ÷ ${usd(c.start)} = ${fmtPct(v, 0)}.`,
    ],
  };
}

function churnCompound(rng) {
  const m = pick(rng, [0.01, 0.015, 0.02, 0.025, 0.03, 0.04, 0.05]);
  const keep = Math.pow(1 - m, 12);
  const v = 1 - keep;
  return {
    topic: "Retention",
    q: `A self-serve product loses ${fmtPct(m, 1)} of its customers every month. Roughly what share does it lose over a year?`,
    ...build(rng, v, [m * 12, m, keep], (z) => fmtPct(z, 0)),
    steps: [
      `Customers kept for a year = (1 − ${trimNum(m, 3)})^12 = ${fmtPct(keep, 0)}.`,
      `Annual churn = 1 − ${fmtPct(keep, 0)} ≈ ${fmtPct(v, 0)}. Multiplying by 12 (${fmtPct(m * 12, 0)}) overstates it, because each month's churn applies to a smaller base.`,
    ],
  };
}

function logoVsRevenue(rng) {
  const n = pick(rng, [200, 400, 500, 800]);
  const arpa = pick(rng, [10, 12, 20, 25]) * 1e3;
  const lostShare = pick(rng, [0.1, 0.12, 0.15, 0.2]);
  const small = pick(rng, [0.25, 0.3, 0.4, 0.5]);
  const lost = Math.round(n * lostShare);
  const arr = n * arpa, lostArr = lost * arpa * small;
  const logo = lost / n, rev = lostArr / arr;
  const lbl = (a, b) => `Logo churn ${fmtPct(a, 0)}, revenue churn ${fmtPct(b, 1)}`;
  return {
    topic: "Retention",
    q: `You started the year with ${n} customers and ${usd(arr)} of ARR. During the year ${lost} customers left; together they paid ${usd(lostArr)} a year. What were logo churn and revenue churn?`,
    ...buildStr(rng, lbl(logo, rev), [lbl(rev, logo), lbl(logo, logo), lbl(logo, rev * 2)]),
    steps: [
      `Logo churn = ${lost} ÷ ${n} = ${fmtPct(logo, 0)}.`,
      `Revenue churn = ${usd(lostArr)} ÷ ${usd(arr)} = ${fmtPct(rev, 1)}.`,
      "The customers who left were smaller than average, so revenue churn is lower than logo churn. Investors weight revenue churn.",
    ],
  };
}

function cacCalc(rng) {
  const mkt = pick(rng, [200, 300, 400, 600]) * 1e3;
  const sales = pick(rng, [500, 600, 800, 1000]) * 1e3;
  const n = pick(rng, [40, 50, 60, 80, 100, 120]);
  const v = (mkt + sales) / n;
  return {
    topic: "Unit economics",
    q: `Last quarter you spent ${usd(mkt)} on marketing campaigns and ${usd(sales)} on sales salaries and commissions, and won ${n} new customers. What is blended CAC?`,
    ...build(rng, v, [mkt / n, sales / n, v / 3], usd),
    steps: [
      `Blended CAC counts all sales and marketing cost: ${usd(mkt)} + ${usd(sales)} = ${usd(mkt + sales)}.`,
      `CAC = ${usd(mkt + sales)} ÷ ${n} = ${usd(v)} per new customer.`,
    ],
  };
}

function cacPayback(rng) {
  const mrr = pick(rng, [400, 500, 750, 1000, 1200, 1500, 2000]);
  const gm = pick(rng, [0.7, 0.75, 0.8, 0.85]);
  const cac = Math.round((mrr * gm * pick(rng, [8, 10, 12, 15, 18, 20, 24])) / 100) * 100;
  const v = cac / (mrr * gm);
  const fmt = (z) => `${trimNum(z, 1)} months`;
  return {
    topic: "Unit economics",
    q: `CAC is ${usd(cac)}. A new customer pays ${usd(mrr)} a month, and gross margin is ${fmtPct(gm, 0)}. What is the CAC payback period?`,
    ...build(rng, v, [cac / mrr, v * 12 / 10, cac / (mrr * (1 - gm))], fmt),
    steps: [
      `Gross profit a month = ${usd(mrr)} × ${fmtPct(gm, 0)} = ${usd(mrr * gm)}.`,
      `Payback = ${usd(cac)} ÷ ${usd(mrr * gm)} ≈ ${fmt(v)}. Ignoring gross margin (${fmt(cac / mrr)}) flatters the business.`,
    ],
  };
}

function ltvCac(rng) {
  const arpa = pick(rng, [200, 300, 400, 500, 800, 1000]);
  const gm = pick(rng, [0.7, 0.75, 0.8]);
  const churn = pick(rng, [0.01, 0.015, 0.02, 0.025, 0.03]);
  const ltv = (arpa * gm) / churn;
  const cac = Math.max(100, Math.round(ltv / pick(rng, [1.5, 2, 2.5, 3, 4, 5]) / 100) * 100);
  const v = ltv / cac;
  const fmt = (z) => `${trimNum(z, 1)} : 1`;
  return {
    topic: "Unit economics",
    q: `ARPA is ${usd(arpa)} a month, gross margin ${fmtPct(gm, 0)}, monthly churn ${fmtPct(churn, 1)} and CAC ${usd(cac)}. What is the LTV:CAC ratio?`,
    ...build(rng, v, [arpa / churn / cac, (arpa * gm * 12) / cac, (arpa * gm) / (churn * 12) / cac], fmt),
    steps: [
      `LTV = ARPA × gross margin ÷ monthly churn = ${usd(arpa)} × ${fmtPct(gm, 0)} ÷ ${fmtPct(churn, 1)} = ${usd(ltv)}.`,
      `LTV:CAC = ${usd(ltv)} ÷ ${usd(cac)} ≈ ${fmt(v)}. About 3 : 1 is the classic target.`,
    ],
  };
}

function magicNumber(rng) {
  const sm = pick(rng, [2, 3, 4, 5, 6, 8]) * 1e6;
  const m = pick(rng, [0.3, 0.4, 0.6, 0.7, 0.8, 1, 1.2]);
  const nn = sm * m;
  const lbl = (x, call) => `${trimNum(x, 2)}: ${call}`;
  const other = pick(rng, ["invest more in growth", "keep spending, but tune efficiency", "fix efficiency before spending more"].filter((c) => c !== mnCall(m)));
  return {
    topic: "Efficiency",
    q: `Sales and marketing spend was ${usd(sm)} last quarter, and this quarter's net new ARR is ${usd(nn)}. What is the magic number, and what does it suggest?`,
    ...buildStr(rng, lbl(m, mnCall(m)), [lbl(m, other), lbl(1 / m, mnCall(1 / m)), lbl(m * 4, mnCall(m * 4)), lbl(m / 2, mnCall(m / 2))]),
    steps: [
      `Magic number = net new ARR ÷ last quarter's sales and marketing = ${usd(nn)} ÷ ${usd(sm)} = ${trimNum(m, 2)}.`,
      "Rule of thumb: above about 0.75, spend more on growth; 0.5–0.75, keep going but tune; below 0.5, fix efficiency first.",
    ],
  };
}

function burnMultiple(rng) {
  const nn = pick(rng, [4, 5, 6, 8, 10, 12, 15, 20]) * 1e6;
  const bm = pick(rng, [0.6, 0.8, 1.2, 1.4, 1.8, 2.5, 3.5, 4]);
  const burn = nn * bm;
  const lbl = (x) => `${trimNum(x, 2)}: ${grade(x)}`;
  const wrongGrade = pick(rng, ["amazing", "great", "good", "suspect", "bad"].filter((g) => g !== grade(bm)));
  return {
    topic: "Efficiency",
    q: `A start-up burned ${usd(burn)} of cash last year and added ${usd(nn)} of net new ARR. What is its burn multiple, and how does it rate on David Sacks's scale?`,
    ...buildStr(rng, lbl(bm), [lbl(1 / bm), `${trimNum(bm, 2)}: ${wrongGrade}`, lbl(bm * 2.5)]),
    steps: [
      `Burn multiple = net burn ÷ net new ARR = ${usd(burn)} ÷ ${usd(nn)} = ${trimNum(bm, 2)}.`,
      "Scale: under 1 amazing, 1–1.5 great, 1.5–2 good, 2–3 suspect, above 3 bad.",
    ],
  };
}

function ruleOf40(rng) {
  const g = pick(rng, [10, 15, 20, 25, 30, 35, 45, 60]);
  const m = pick(rng, [-25, -15, -10, -5, 0, 5, 10, 15, 20]);
  const s = g + m;
  const lbl = (x) => `${signed(x)}: ${x >= 40 ? "passes" : "falls short"}`;
  return {
    topic: "Efficiency",
    q: `A SaaS company is growing ${g}% a year with a free-cash-flow margin of ${signed(m)}%. What is its Rule of 40 score?`,
    ...buildStr(rng, lbl(s), [`${signed(s)}: ${s >= 40 ? "falls short" : "passes"}`, ...[g - m, s + 10, s - 10, g].filter((x) => x !== s).map(lbl)]),
    steps: [
      `Rule of 40 score = growth + FCF margin = ${g} + (${signed(m)}) = ${signed(s)}.`,
      s >= 40 ? "40 or more passes: growth and profit together are strong enough." : `Below 40 it falls short by ${40 - s} points: it needs faster growth or a fatter margin.`,
    ],
  };
}

function seatAcv(rng) {
  const seats = pick(rng, [25, 40, 50, 80, 120, 200]);
  const price = pick(rng, [15, 20, 30, 45, 60, 99]);
  const disc = pick(rng, [0, 0.1, 0.15, 0.2, 0.25]);
  const list = seats * price * 12, v = list * (1 - disc);
  return {
    topic: "Pricing",
    q: `A customer buys ${seats} seats at a list price of ${usd(price)} per seat per month, billed annually${disc ? `, with a ${fmtPct(disc, 0)} discount` : ""}. What is the contract's ACV?`,
    ...build(rng, v, [seats * price * (1 - disc), list * (1 + disc), list * disc, list * (1 - disc / 2)], usd),
    steps: [
      `List value a year = ${seats} × ${usd(price)} × 12 = ${usd(list)}.`,
      disc ? `After the ${fmtPct(disc, 0)} discount: ${usd(list)} × ${fmtPct(1 - disc, 0)} = ${usd(v)}.` : `No discount, so ACV = ${usd(v)}.`,
    ],
  };
}

function usageBill(rng) {
  const fee = pick(rng, [500, 1000, 2000, 5000]);
  const incl = pick(rng, [10, 20, 50, 100]) * 1000;
  const over = pick(rng, [0.02, 0.05, 0.08, 0.1]);
  const used = incl * pick(rng, [1.2, 1.5, 1.8, 2, 2.5]);
  const extra = used - incl, v = fee + extra * over;
  const n = grp;
  return {
    topic: "Pricing",
    q: `A plan costs ${usd(fee)} a month and includes ${n(incl)} API calls; extra calls cost $${trimNum(over, 2)} each. A customer made ${n(used)} calls this month. What is the bill?`,
    ...build(rng, v, [fee + used * over, extra * over, fee], usd),
    steps: [
      `Calls above the allowance = ${n(used)} − ${n(incl)} = ${n(extra)}.`,
      `Overage = ${n(extra)} × $${trimNum(over, 2)} = ${usd(extra * over)}; bill = ${usd(fee)} + ${usd(extra * over)} = ${usd(v)}.`,
    ],
  };
}

function annualDiscount(rng) {
  const m = pick(rng, [10, 15, 20, 25, 30, 49, 50, 99]);
  const months = pick(rng, [10, 11]);
  const annual = m * months, v = 1 - months / 12;
  return {
    topic: "Pricing",
    q: `A plan costs ${usd(m)} a month, or ${usd(annual)} a year paid up front. What discount does the annual plan give?`,
    ...build(rng, v, [(12 - months) / months, 0.1, 0.25], (z) => fmtPct(z, 1)),
    steps: [
      `Twelve monthly payments = ${usd(m * 12)}; the annual plan is ${usd(annual)}, i.e. ${12 - months} month${months === 11 ? "" : "s"} free.`,
      `Discount = 1 − ${usd(annual)} ÷ ${usd(m * 12)} = ${fmtPct(v, 1)}.`,
    ],
  };
}

function pipelineNeeded(rng) {
  const target = pick(rng, [1, 1.5, 2, 3, 4, 5]) * 1e6;
  const wr = pick(rng, [0.2, 0.25, 0.3, 0.4]);
  const v = target / wr;
  return {
    topic: "Go-to-market",
    q: `Your new-ARR target this quarter is ${usd(target)} and your win rate by value is ${fmtPct(wr, 0)}. How much qualified pipeline do you need, before any buffer for slipped deals?`,
    ...build(rng, v, [target * wr, target * (1 + wr), target * 2], usd),
    steps: [
      `Pipeline needed ≈ target ÷ win rate = ${usd(target)} ÷ ${fmtPct(wr, 0)} = ${usd(v)}.`,
      `That's ${trimNum(1 / wr, 1)}× coverage; teams usually add a buffer for deals that slip.`,
    ],
  };
}

function salesVelocity(rng) {
  const opps = pick(rng, [40, 60, 80, 100, 150]);
  const acv = pick(rng, [12, 20, 25, 30, 40, 50]) * 1e3;
  const wr = pick(rng, [0.2, 0.25, 0.3]);
  const days = pick(rng, [30, 45, 60, 90]);
  const v = (opps * acv * wr) / days;
  return {
    topic: "Go-to-market",
    q: `You have ${opps} open opportunities, an average deal of ${usd(acv)}, a ${fmtPct(wr, 0)} win rate and a ${days}-day sales cycle. What is your sales velocity (new ARR per day)?`,
    ...build(rng, v, [(opps * acv) / days, opps * acv * wr, (opps * acv * wr) / (days / 30)], usd),
    steps: [
      "Sales velocity = opportunities × deal size × win rate ÷ cycle length.",
      `= ${opps} × ${usd(acv)} × ${fmtPct(wr, 0)} ÷ ${days} ≈ ${usd(v)} a day.`,
    ],
  };
}

function deferredRev(rng) {
  const acv = pick(rng, [60, 120, 180, 240, 360, 480]) * 1e3;
  const k = pick(rng, [2, 3, 4, 5, 6, 8, 9]);
  const v = (acv * (12 - k)) / 12;
  return {
    topic: "Finance",
    q: `A customer pays ${usd(acv)} up front for a 12-month subscription. ${k} months later, how much of it is still deferred revenue?`,
    ...build(rng, v, [(acv * k) / 12, acv, acv / 12], usd),
    steps: [
      `Revenue is recognised evenly: ${usd(acv)} ÷ 12 = ${usd(acv / 12)} a month.`,
      `After ${k} months, ${usd((acv * k) / 12)} is revenue and ${usd(v)} is still deferred.`,
    ],
  };
}

function equityFromMultiple(rng) {
  const arr = pick(rng, [20, 50, 80, 100, 150, 200]) * 1e6;
  const mult = pick(rng, [3, 4, 4.5, 6, 8, 10, 12]);
  const cash = arr * pick(rng, [0.2, 0.3, 0.5]);
  const ev = arr * mult, v = ev + cash;
  return {
    topic: "Finance",
    q: `A SaaS company with ${usd(arr)} of ARR has an enterprise value of ${trimNum(mult, 1)}× ARR. It holds ${usd(cash)} of cash and has no debt. What is its equity value?`,
    ...build(rng, v, [ev, ev - cash, arr * mult * 1.2], usd),
    steps: [
      `Enterprise value = ${usd(arr)} × ${trimNum(mult, 1)} = ${usd(ev)}.`,
      `Equity value = EV + cash − debt = ${usd(ev)} + ${usd(cash)} = ${usd(v)}.`,
    ],
  };
}

export const SAASGEN = {
  arrFromMrr, arrBridge, arrGrowth, nrrCalc, grrCalc, churnCompound, logoVsRevenue, cacCalc, cacPayback, ltvCac,
  magicNumber, burnMultiple, ruleOf40, seatAcv, usageBill, annualDiscount, pipelineNeeded, salesVelocity, deferredRev,
  equityFromMultiple,
};

// =====================================================================
// Lightning maths (Mentalist)
// =====================================================================
const intl = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/** Conway's easy dates: in any year these all fall on the same weekday (index 0 = January). */
const easyDates = (y) => [isLeap(y) ? 4 : 3, isLeap(y) ? 29 : 28, 7, 4, 9, 6, 11, 8, 5, 10, 7, 12];
export const weekdayOf = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

function dayQuestion(rng, y, stepsForYear) {
  const m = randInt(rng, 1, 12), easy = easyDates(y)[m - 1];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let d = randInt(rng, 1, last);
  if (d === easy) d = d > 14 ? d - 3 : d + 3;
  const key = weekdayOf(y, m, easy), v = weekdayOf(y, m, d), diff = d - easy, rest = ((diff % 7) + 7) % 7;
  const wrong = shuffle([1, 6, 2, 5, 3, 4], rng).map((k) => WEEKDAYS[(v + k) % 7]);
  return {
    topic: "Day of the week",
    q: `What day of the week ${Date.UTC(y, m - 1, d) < Date.now() ? "was" : "is"} **${d} ${MONTHS[m - 1]} ${y}**?`,
    ...buildStr(rng, WEEKDAYS[v], wrong),
    steps: [
      ...stepsForYear(WEEKDAYS[key]),
      `The easy date in ${MONTHS[m - 1]} is the ${easy}${m === 2 ? "th, the last day of the month" : m === 1 ? `${easy === 3 ? "rd" : "th, because it's a leap year"}` : "th"}, so it's a ${WEEKDAYS[key]} too.`,
      `${d} ${MONTHS[m - 1]} is ${Math.abs(diff)} day${Math.abs(diff) === 1 ? "" : "s"} ${diff > 0 ? "later" : "earlier"}${rest === 0 ? ", a whole number of weeks" : `; in sevens, that's ${diff > 0 ? `${rest} on` : `${7 - rest} back`}`}: **${WEEKDAYS[v]}**.`,
    ],
  };
}
function weekdayThisYear(rng) {
  const y = new Date().getFullYear();
  return dayQuestion(rng, y, (key) => [`This year's key day is ${key}. Learn it once and it works for every date until 31 December.`]);
}
function weekdayAnyYear(rng) {
  const y = randInt(rng, 1950, 2049), yy = y % 100, base = y < 2000 ? 3 : 2;
  const sum = yy + Math.floor(yy / 4);
  return dayQuestion(rng, y, (key) => [
    `Start at ${WEEKDAYS[base]} for the ${y < 2000 ? "1900s" : "2000s"}. Add ${yy}, plus ${Math.floor(yy / 4)} (how many fours go into ${yy}): ${sum}, which leaves ${sum % 7} after taking out sevens. The key day for ${y} is ${key}.`,
  ]);
}

function cubeRoot(rng) {
  const n = randInt(rng, 11, 99), cube = n ** 3, t = Math.floor(n / 10), u = n % 10, front = Math.floor(cube / 1000);
  const swap = { 2: 8, 8: 2, 3: 7, 7: 3 }[u];
  const wrong = [t * 10 + (swap ?? (u + 4) % 10), n + (t < 9 ? 10 : -10), n + (u < 5 ? 2 : -2), n + (t > 1 ? -10 : 20)];
  return {
    topic: "Cube roots",
    q: `Someone cubes a two-digit number and gets **${intl(cube)}**. What was it?`,
    ...build(rng, n, wrong.filter((w) => w > 9 && w < 100), String),
    steps: [
      `It ends in ${cube % 10}, so the number ends in ${u}${swap ? " (2 and 8 swap, 3 and 7 swap)" : ""}.`,
      `Look at the thousands: ${front}. ${t ** 3} is ${t}³ and ${(t + 1) ** 3} is ${t + 1}³, so it starts with ${t}.`,
      `The number is **${n}**.`,
    ],
  };
}

function timesEleven(rng) {
  const n = randInt(rng, 12, 98), a = Math.floor(n / 10), b = n % 10, s = a + b, v = n * 11;
  return {
    topic: "Quick tricks", q: `What is ${n} × 11?`,
    ...build(rng, v, [v + 10, v - 10, v + 100, v - 100, v + 11], String),
    steps: [`Add the digits: ${a} + ${b} = ${s}.`, s < 10 ? `Put ${s} in the middle: **${v}**.` : `Put ${s - 10} in the middle and carry 1 to the ${a}: **${v}**.`],
  };
}
function squareFive(rng) {
  const t = randInt(rng, 1, 11), n = t * 10 + 5, v = n * n;
  return {
    topic: "Quick tricks", q: `What is ${n}²?`,
    ...build(rng, v, [t * t * 100 + 25, v + 100, v - 100, v + 200], intl),
    steps: [`Take the part before the 5 and the next number up: ${t} × ${t + 1} = ${t * (t + 1)}.`, `Write 25 after it: **${intl(v)}**.`],
  };
}
function nearHundred(rng) {
  const a = randInt(rng, 2, 12), b = randInt(rng, 2, 9), x = 100 - a, y = 100 - b, v = x * y;
  return {
    topic: "Quick tricks", q: `What is ${x} × ${y}?`,
    ...build(rng, v, [v + 100, v - 100, v + 10, v - a], intl),
    steps: [`They're ${a} and ${b} below 100.`, `Front: ${x} − ${b} = ${x - b}. Back: ${a} × ${b} = ${a * b}${a * b < 10 ? `, written 0${a * b}` : a * b > 99 ? ", so carry the 1" : ""}.`, `**${intl(v)}**.`],
  };
}
function middleSquares(rng) {
  const m = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90, 100]), d = randInt(rng, 1, 6), v = m * m - d * d;
  return {
    topic: "Quick tricks", q: `What is ${m - d} × ${m + d}?`,
    ...build(rng, v, [m * m + d * d, m * m - d, m * m - 2 * d, v - 100], intl),
    steps: [`Both are ${d} away from ${m}.`, `${m}² − ${d}² = ${intl(m * m)} − ${d * d} = **${intl(v)}**.`],
  };
}
function flipPercent(rng) {
  const y = pick(rng, [25, 50, 75, 20]), x = pick(rng, [4, 8, 12, 16, 24, 28, 32, 36, 44, 48, 64, 68, 84, 88]), v = (x * y) / 100;
  const how = { 25: "a quarter", 50: "half", 75: "three quarters", 20: "a fifth" }[y];
  return {
    topic: "Quick tricks", q: `What is ${x}% of ${y}?`,
    ...build(rng, v, [v * 2, v / 2, v + 2, v * 10], (z) => trimNum(z, 2)),
    steps: [`Flip it: ${x}% of ${y} is the same as ${y}% of ${x}.`, `That's ${how} of ${x}: **${trimNum(v, 2)}**.`],
  };
}
const digitSum = (n) => { let s = n; while (s > 9) s = [...String(s)].reduce((a, c) => a + Number(c), 0); return s; };
function castNines(rng) {
  const a = randInt(rng, 23, 97), b = randInt(rng, 23, 97), v = a * b, want = digitSum(digitSum(a) * digitSum(b));
  const wrong = shuffle([10, -10, 100, -100, 20, 110, -20, 200], rng).map((k) => v + k).filter((w) => w > 0 && digitSum(w) !== want);
  return {
    topic: "Quick tricks", q: `Without multiplying, use digit sums: which of these could be ${a} × ${b}?`,
    ...build(rng, v, wrong, intl),
    steps: [`Digit sums: ${a} → ${digitSum(a)} and ${b} → ${digitSum(b)}. ${digitSum(a)} × ${digitSum(b)} = ${digitSum(a) * digitSum(b)} → ${want}.`, `Only **${intl(v)}** has a digit sum of ${want}. The others must be wrong.`],
  };
}
export const MENTALGEN = { timesEleven, squareFive, nearHundred, middleSquares, flipPercent, castNines, weekdayThisYear, weekdayAnyYear, cubeRoot };

export const DRILLS = {
  math: { name: "Case maths", track: "consult", gens: MATH },
  pm: { name: "PM & Six Sigma formulas", track: "pm", gens: PMGEN },
  data: { name: "Data & analytics maths", track: "data", gens: DATAGEN },
  saas: { name: "SaaS metrics", track: "saas", gens: SAASGEN },
  mentalist: { name: "Lightning maths", track: "mentalist", gens: MENTALGEN },
};

export function drillTopics(set) {
  const gens = DRILLS[set].gens;
  const probe = () => 0.42;
  const topics = {};
  for (const [k, g] of Object.entries(gens)) {
    const t = g(probe).topic;
    (topics[t] = topics[t] || []).push(k);
  }
  return topics;
}

/** One generated question: { gen, topic, q, opts, ans, steps }. */
export function drillItem(set, rng, topic) {
  const gens = DRILLS[set].gens;
  let keys = Object.keys(gens);
  if (topic) {
    const t = drillTopics(set)[topic];
    if (t && t.length) keys = t;
  }
  const key = pick(rng, keys);
  return { gen: key, ...gens[key](rng) };
}

// =====================================================================
// Guesstimate generator. City and airport figures are rough practice
// assumptions, not official statistics: the method is what's being tested.
// =====================================================================
const CITIES = [
  { n: "Mumbai", pop: 210, hh: 4.2, car: 0.16, tw: 0.45, ride: 0.18 },
  { n: "Delhi NCR", pop: 330, hh: 4.4, car: 0.3, tw: 0.7, ride: 0.16 },
  { n: "Bengaluru", pop: 140, hh: 3.8, car: 0.28, tw: 0.9, ride: 0.2 },
  { n: "Hyderabad", pop: 110, hh: 4.0, car: 0.24, tw: 0.9, ride: 0.17 },
  { n: "Chennai", pop: 120, hh: 3.8, car: 0.22, tw: 0.9, ride: 0.15 },
  { n: "Kolkata", pop: 155, hh: 4.0, car: 0.1, tw: 0.4, ride: 0.1 },
  { n: "Pune", pop: 75, hh: 4.0, car: 0.3, tw: 1.0, ride: 0.15 },
  { n: "Ahmedabad", pop: 90, hh: 4.2, car: 0.22, tw: 0.9, ride: 0.1 },
  { n: "Jaipur", pop: 42, hh: 4.6, car: 0.18, tw: 0.8, ride: 0.07 },
  { n: "Lucknow", pop: 40, hh: 4.8, car: 0.15, tw: 0.8, ride: 0.06 },
  { n: "Indore", pop: 33, hh: 4.6, car: 0.17, tw: 0.9, ride: 0.06 },
  { n: "Kochi", pop: 22, hh: 3.9, car: 0.3, tw: 0.8, ride: 0.08 },
];
const AIRPORTS = [
  { n: "Delhi", pax: 7.9, intl: 0.25 }, { n: "Mumbai", pax: 5.5, intl: 0.27 },
  { n: "Bengaluru", pax: 4.1, intl: 0.12 }, { n: "Hyderabad", pax: 2.9, intl: 0.17 },
  { n: "Chennai", pax: 2.2, intl: 0.2 }, { n: "Kolkata", pax: 2.1, intl: 0.1 },
  { n: "Ahmedabad", pax: 1.3, intl: 0.15 }, { n: "Kochi", pax: 1.1, intl: 0.45 }, { n: "Pune", pax: 1.0, intl: 0.03 },
];
const OUTLETS = [
  { n: "a premium coffee café", type: "counter", hours: 14, peakH: 4, peak: 30, off: 10, ticket: 350 },
  { n: "a burger fast-food outlet", type: "counter", hours: 14, peakH: 5, peak: 55, off: 18, ticket: 300 },
  { n: "an 8-chair unisex salon", type: "salon", seats: 8, hours: 11, mins: 40, util: 0.5, ticket: 550 },
  { n: "one multiplex screen", type: "screen", shows: 5, seats: 180, occ: 0.32, ticket: 250, fnb: 170 },
  { n: "a neighbourhood gym", type: "gym", members: 700, fee: 2000 },
  { n: "a highway fuel station", type: "fuel", litres: 12000, price: 100 },
];

const tplCars = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5 * jitter(rng, 0.04), hh = pop / c.hh, own = c.car * jitter(rng, 0.1), per = 1.25;
  const priv = hh * own * per, cabs = (pop * 4) / 1000, ref = priv + cabs;
  return {
    q: `How many cars are there in ${c.n}?`, unit: "cars", ref,
    assume: [["Metro population", fmtBig(pop)], ["People per household", c.hh], ["Households with a car", fmtPct(own, 0)], ["Cars per car-owning household", per], ["Cabs and fleet cars", "4 per 1,000 people"]],
    steps: [`Households = ${fmtBig(pop)} ÷ ${c.hh} ≈ ${fmtBig(hh)}.`, `Private cars = ${fmtBig(hh)} × ${fmtPct(own, 0)} × ${per} ≈ ${fmtBig(priv)}.`, `Cabs and fleets ≈ ${fmtBig(cabs)}.`, `Total ≈ ${fmtBig(ref)} cars.`],
    tip: "Segment by income for extra credit: car ownership in the top income band is several times the average.",
  };
};

const tplChai = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, buy = 0.3 * jitter(rng, 0.2), cups = 1.6 * jitter(rng, 0.15), price = pick(rng, [10, 12, 15]);
  const adults = pop * 0.72, ref = adults * buy * cups;
  return {
    q: `How many cups of tea do street stalls in ${c.n} sell each day?`, unit: "cups a day", ref,
    assume: [["Population", fmtBig(pop)], ["Adults (15+)", "72%"], ["Adults buying tea outside on a given day", fmtPct(buy, 0)], ["Cups per buyer", trimNum(cups, 1)], ["Price per cup", "₹" + price]],
    steps: [`Adults = ${fmtBig(pop)} × 72% ≈ ${fmtBig(adults)}.`, `Buyers today = × ${fmtPct(buy, 0)} ≈ ${fmtBig(adults * buy)}.`, `Cups = × ${trimNum(cups, 1)} ≈ ${fmtBig(ref)} a day.`, `At ₹${price} a cup, that's ≈ ₹${fmtBig(ref * price)} of sales a day.`],
    tip: "Ask first: consumption, or stall sales only? Home tea is a different market.",
  };
};

const tplPumps = (rng) => {
  const c = pick(rng, CITIES);
  const hh = (c.pop * 1e5) / c.hh, cars = hh * c.car * 1.25, tws = hh * c.tw;
  const carL = 2.2 * jitter(rng, 0.1), twL = 0.35 * jitter(rng, 0.1), pumpL = pick(rng, [6000, 8000, 10000]);
  const fuel = cars * carL + tws * twL, ref = fuel / pumpL;
  return {
    q: `How many fuel stations does ${c.n} need?`, unit: "fuel stations", ref,
    assume: [["Households", fmtBig(hh)], ["Cars", fmtBig(cars)], ["Two-wheelers", fmtBig(tws)], ["Fuel per car per day", trimNum(carL, 1) + " L"], ["Fuel per two-wheeler per day", trimNum(twL, 2) + " L"], ["Sales per station per day", fmtIN(pumpL, 0) + " L"]],
    steps: [`Fuel demand = ${fmtBig(cars)} × ${trimNum(carL, 1)} L + ${fmtBig(tws)} × ${trimNum(twL, 2)} L ≈ ${fmtBig(fuel)} litres a day.`, `Stations = ${fmtBig(fuel)} ÷ ${fmtIN(pumpL, 0)} ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Demand ÷ capacity per outlet. Add trucks, buses and CNG for a fuller answer.",
  };
};

const tplChargers = (rng) => {
  const c = pick(rng, CITIES);
  const hh = (c.pop * 1e5) / c.hh, cars = hh * c.car * 1.25;
  const ev = pick(rng, [0.03, 0.05, 0.08, 0.1]), pub = pick(rng, [0.25, 0.3, 0.4]), util = pick(rng, [0.12, 0.15, 0.2]);
  const demand = cars * ev * 40 * 0.15 * pub, per = 30 * 24 * util, ref = demand / per;
  return {
    q: `If ${fmtPct(ev, 0)} of cars in ${c.n} were electric, how many public fast chargers would the city need?`, unit: "chargers", ref,
    assume: [["Cars in the city", fmtBig(cars)], ["Electric share of cars", fmtPct(ev, 0)], ["Driving per car per day", "40 km"], ["Energy use", "0.15 kWh per km"], ["Share charged publicly", fmtPct(pub, 0)], ["Charger", `30 kW at ${fmtPct(util, 0)} utilisation`]],
    steps: [`Electric cars = ${fmtBig(cars)} × ${fmtPct(ev, 0)} ≈ ${fmtBig(cars * ev)}.`, `Public energy = cars × 40 km × 0.15 kWh × ${fmtPct(pub, 0)} ≈ ${fmtBig(demand)} kWh a day.`, `One charger delivers 30 kW × 24 h × ${fmtPct(util, 0)} ≈ ${trimNum(per, 0)} kWh a day.`, `Chargers ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Utilisation drives both the charger count and the business case.",
  };
};

const tplFlights = (rng) => {
  const a = pick(rng, AIRPORTS);
  const pax = a.pax * 1e7 * jitter(rng, 0.05), dep = pax / 365 / 2;
  const dom = dep * (1 - a.intl), intl = dep * a.intl, domLoad = 186 * 0.86, intlLoad = 240 * 0.82;
  const ref = dom / domLoad + intl / intlLoad;
  return {
    q: `How many flights depart ${a.n} airport each day?`, unit: "departures a day", ref,
    assume: [["Passengers a year", fmtBig(pax)], ["International share", fmtPct(a.intl, 0)], ["Domestic flight", "186 seats, 86% full"], ["International flight", "240 seats, 82% full"]],
    steps: [`Departing passengers a day = ${fmtBig(pax)} ÷ 365 ÷ 2 ≈ ${fmtIN(Math.round(dep), 0)}.`, `Domestic: ${fmtIN(Math.round(dom), 0)} ÷ ${Math.round(domLoad)} ≈ ${Math.round(dom / domLoad)} flights.`, `International: ${fmtIN(Math.round(intl), 0)} ÷ ${Math.round(intlLoad)} ≈ ${Math.round(intl / intlLoad)} flights.`, `Total ≈ ${Math.round(ref)} departures (about ${Math.round(ref * 2)} movements with arrivals).`],
    tip: "Halve annual passengers: each passenger is counted once departing and once arriving.",
  };
};

const tplOutlet = (rng) => {
  const tier = pick(rng, [{ n: "a metro", m: 1 }, { n: "a tier-2 city", m: 0.72 }]);
  const o = pick(rng, OUTLETS);
  let ref, assume, steps;
  if (o.type === "counter") {
    const peak = Math.round(o.peak * jitter(rng, 0.15)), off = Math.round(o.off * jitter(rng, 0.15)), ticket = Math.round((o.ticket * tier.m) / 10) * 10;
    const orders = o.peakH * peak + (o.hours - o.peakH) * off;
    ref = orders * ticket;
    assume = [["Open", o.hours + " hours"], ["Peak hours", `${o.peakH} at ${peak} orders an hour`], ["Other hours", `${off} orders an hour`], ["Average ticket", "₹" + ticket]];
    steps = [`Orders = ${o.peakH} × ${peak} + ${o.hours - o.peakH} × ${off} = ${orders}.`, `Revenue = ${orders} × ₹${ticket} ≈ ₹${fmtIN(ref, 0)} a day.`];
  } else if (o.type === "salon") {
    const ticket = Math.round((o.ticket * tier.m) / 10) * 10, util = o.util * jitter(rng, 0.15);
    const cust = o.seats * ((o.hours * 60) / o.mins) * util;
    ref = cust * ticket;
    assume = [["Chairs", o.seats], ["Open", o.hours + " hours"], ["Service time", o.mins + " minutes"], ["Chair utilisation", fmtPct(util, 0)], ["Average ticket", "₹" + ticket]];
    steps = [`Max services = ${o.seats} × (${o.hours * 60} ÷ ${o.mins}) = ${Math.round((o.seats * o.hours * 60) / o.mins)}.`, `At ${fmtPct(util, 0)} utilisation ≈ ${Math.round(cust)} customers × ₹${ticket} ≈ ₹${fmtIN(Math.round(ref), 0)} a day.`];
  } else if (o.type === "screen") {
    const occ = o.occ * jitter(rng, 0.2), ticket = Math.round((o.ticket * tier.m) / 10) * 10, fnb = Math.round((o.fnb * tier.m) / 10) * 10;
    const heads = o.shows * o.seats * occ;
    ref = heads * (ticket + fnb);
    assume = [["Shows a day", o.shows], ["Seats", o.seats], ["Occupancy", fmtPct(occ, 0)], ["Ticket", "₹" + ticket], ["Food & drink per head", "₹" + fnb]];
    steps = [`Viewers = ${o.shows} × ${o.seats} × ${fmtPct(occ, 0)} ≈ ${Math.round(heads)}.`, `Revenue = ${Math.round(heads)} × (₹${ticket} + ₹${fnb}) ≈ ₹${fmtIN(Math.round(ref), 0)} a day.`];
  } else if (o.type === "gym") {
    const members = Math.round(o.members * jitter(rng, 0.2)), fee = Math.round((o.fee * tier.m) / 100) * 100;
    ref = (members * fee) / 30;
    assume = [["Paying members", members], ["Monthly fee", "₹" + fmtIN(fee, 0)]];
    steps = [`Monthly revenue = ${members} × ₹${fmtIN(fee, 0)} = ₹${fmtIN(members * fee, 0)}.`, `Per day ≈ ÷ 30 = ₹${fmtIN(Math.round(ref), 0)}.`];
  } else {
    const litres = Math.round((o.litres * jitter(rng, 0.2) * (tier.m + 0.28)) / 100) * 100;
    ref = litres * o.price;
    assume = [["Fuel sold a day", fmtIN(litres, 0) + " litres"], ["Average pump price", "₹" + o.price + " a litre"]];
    steps = [`Revenue = ${fmtIN(litres, 0)} × ₹${o.price} ≈ ₹${fmtIN(ref, 0)} a day.`, "The dealer keeps only a small margin per litre, so revenue overstates profit."];
  }
  return { q: `What is the daily revenue of ${o.n} in ${tier.n}?`, unit: "a day", money: true, ref, assume, steps, tip: "Supply side: capacity × utilisation × price. Check capacity is physically possible." };
};

const tplLpg = (rng) => {
  const conns = 33e7 * jitter(rng, 0.03), regular = pick(rng, [0.65, 0.7, 0.75]), daysPer = pick(rng, [40, 45, 50]), low = pick(rng, [3, 4, 5]);
  const perYear = conns * regular * (365 / daysPer) + conns * (1 - regular) * low;
  const ref = perYear / 365;
  return {
    q: "How many domestic LPG cylinders are refilled in India each day?", unit: "cylinders a day", ref,
    assume: [["Active domestic LPG connections", fmtBig(conns)], ["Regular users", fmtPct(regular, 0)], ["A 14.2 kg cylinder lasts a regular home", daysPer + " days"], ["Refills a year for light users", low]],
    steps: [`Regular homes: ${fmtBig(conns * regular)} × (365 ÷ ${daysPer}) ≈ ${fmtBig((conns * regular * 365) / daysPer)} refills a year.`, `Light users: ${fmtBig(conns * (1 - regular))} × ${low} ≈ ${fmtBig(conns * (1 - regular) * low)} a year.`, `Per day ≈ ${fmtBig(perYear)} ÷ 365 ≈ ${fmtBig(ref)}.`],
    tip: "Cross-check: India uses roughly 30 million tonnes of LPG a year; ÷ 14.2 kg ≈ 58 lakh cylinder-equivalents a day, some of it commercial.",
  };
};

const tplDiapers = (rng) => {
  const babies = 2.3e7 * 2.5, urb = 0.35, uUse = pick(rng, [0.6, 0.7, 0.8]), rUse = pick(rng, [0.15, 0.25, 0.35]), price = pick(rng, [9, 10, 12]);
  const perDay = babies * urb * uUse * 2.5 + babies * (1 - urb) * rUse * 1;
  const ref = perDay * 365 * price;
  return {
    q: "What is the annual market size of baby diapers in India?", unit: "a year", money: true, ref,
    assume: [["Babies in diaper age (2.3 crore births × 2.5 years)", fmtBig(babies)], ["Urban share", "35%"], ["Urban users", fmtPct(uUse, 0) + ", 2.5 a day"], ["Rural users", fmtPct(rUse, 0) + ", 1 a day"], ["Average price", "₹" + price]],
    steps: [`Diapers a day ≈ ${fmtBig(babies * urb * uUse * 2.5)} urban + ${fmtBig(babies * (1 - urb) * rUse)} rural ≈ ${fmtBig(perDay)}.`, `A year ≈ ${fmtBig(perDay * 365)} diapers × ₹${price} ≈ ₹${fmtBig(ref)}.`],
    tip: "Volume × price, split urban and rural. Rural penetration is the growth story.",
  };
};

const tplHelmets = (rng) => {
  const sales = 2.17e7, perNew = pick(rng, [1.3, 1.5, 1.8]), riders = 20e7 * jitter(rng, 0.1), life = pick(rng, [3, 4, 5]), comp = pick(rng, [0.5, 0.6, 0.7]);
  const fresh = sales * perNew, repl = (riders * comp) / life, ref = fresh + repl;
  return {
    q: "How many two-wheeler helmets are sold in India each year?", unit: "helmets a year", ref,
    assume: [["New two-wheelers sold a year", fmtBig(sales)], ["Helmets bought with each new vehicle", perNew], ["Active riders", fmtBig(riders)], ["Riders who replace helmets", fmtPct(comp, 0)], ["Helmet life", life + " years"]],
    steps: [`With new vehicles: ${fmtBig(sales)} × ${perNew} ≈ ${fmtBig(fresh)}.`, `Replacements: ${fmtBig(riders)} × ${fmtPct(comp, 0)} ÷ ${life} ≈ ${fmtBig(repl)}.`, `Total ≈ ${fmtBig(ref)} helmets.`],
    tip: "New-purchase plus replacement is the standard structure for durables and accessories.",
  };
};

const tplPhones = (rng) => {
  const users = pick(rng, [60, 65, 70]) * 1e7, cycle = pick(rng, [3.5, 4, 4.5, 5]), fresh = pick(rng, [1.5, 2, 2.5]) * 1e7, used = pick(rng, [0.08, 0.1, 0.15]);
  const ref = (users / cycle + fresh) * (1 - used);
  return {
    q: "How many new smartphones are sold in India each year?", unit: "phones a year", ref,
    assume: [["Unique smartphone users", fmtBig(users)], ["Replacement cycle", cycle + " years"], ["First-time buyers a year", fmtBig(fresh)], ["Purchases that are used/refurbished", fmtPct(used, 0)]],
    steps: [`Replacements = ${fmtBig(users)} ÷ ${cycle} ≈ ${fmtBig(users / cycle)}.`, `+ first-time buyers ${fmtBig(fresh)}, − ${fmtPct(used, 0)} second-hand → ≈ ${fmtBig(ref)} new phones.`],
    tip: "Industry trackers put annual shipments near 15 crore; compare your answer with that.",
  };
};

const tplGpus = (rng) => {
  const dau = pick(rng, [1, 2, 5, 10, 25]) * 1e7, qpd = pick(rng, [4, 6, 8, 12]), tok = pick(rng, [300, 500, 800]), per = pick(rng, [1500, 2000, 3000]);
  const tps = (dau * qpd * tok) / 86400, ref = (tps * 2) / per / 0.6;
  return {
    q: `How many GPUs does a chatbot with ${fmtBig(dau)} daily users need?`, unit: "GPUs", ref,
    assume: [["Daily users", fmtBig(dau)], ["Questions per user per day", qpd], ["Output tokens per answer", tok], ["Peak vs average load", "2×"], ["Output tokens per second per GPU", fmtIN(per, 0)], ["Target utilisation", "60%"]],
    steps: [`Tokens a second (average) = ${fmtBig(dau)} × ${qpd} × ${tok} ÷ 86,400 ≈ ${fmtBig(tps)}.`, `Peak ≈ ${fmtBig(tps * 2)} tokens a second ÷ ${fmtIN(per, 0)} per GPU ≈ ${fmtIN(Math.round((tps * 2) / per), 0)} GPUs.`, `At 60% utilisation ≈ ${fmtIN(Math.round(ref), 0)} GPUs.`],
    tip: "Model size, context length and reasoning tokens can move this several-fold; say so.",
  };
};

const tplPower = (rng) => {
  const n = pick(rng, [10000, 25000, 50000, 100000, 200000]), kw = pick(rng, [1.2, 1.4, 1.8]), pue = pick(rng, [1.2, 1.3, 1.5]);
  const ref = (n * kw * pue) / 1000;
  return {
    q: `How much power does an AI data centre with ${fmtIN(n, 0)} GPUs draw?`, unit: "MW", mw: true, ref,
    assume: [["GPUs", fmtIN(n, 0)], ["Power per GPU incl. server share", kw + " kW"], ["PUE (cooling and overheads)", pue]],
    steps: [`IT load = ${fmtIN(n, 0)} × ${kw} kW = ${fmtIN((n * kw) / 1000, 1)} MW.`, `× PUE ${pue} ≈ ${fmtIN(ref, 0)} MW.`, `Running all year: ${fmtIN(ref, 0)} MW × 8,760 h ≈ ${fmtIN(ref * 8.76, 0)} GWh.`],
    tip: "1 MW for a year at ₹7 a kWh costs about ₹6 crore in electricity.",
  };
};

const tplRides = (rng) => {
  const c = pick(rng, CITIES), pop = c.pop * 1e5, users = c.ride * jitter(rng, 0.15), trips = pick(rng, [1.5, 2, 2.5, 3]);
  const ref = (pop * users * trips) / 7;
  return {
    q: `How many ride-hailing trips (cabs and autos) happen in ${c.n} each day?`, unit: "trips a day", ref,
    assume: [["Population", fmtBig(pop)], ["Regular ride-hailing users", fmtPct(users, 0)], ["Trips per user per week", trips]],
    steps: [`Users = ${fmtBig(pop)} × ${fmtPct(users, 0)} ≈ ${fmtBig(pop * users)}.`, `Trips = users × ${trips} ÷ 7 ≈ ${fmtBig(ref)} a day.`],
    tip: "Segment users by income or by commute vs occasional use for a stronger answer.",
  };
};

const tplRiders = (rng) => {
  const c = pick(rng, CITIES.filter((x) => x.pop >= 40));
  const hh = (c.pop * 1e5) / c.hh, qc = pick(rng, [0.15, 0.2, 0.25, 0.3]), ow = pick(rng, [1.5, 2, 3]), share = pick(rng, [0.3, 0.4, 0.5]), per = pick(rng, [16, 20, 24]);
  const orders = ((hh * qc * ow) / 7) * share, ref = (orders / per) * 1.4;
  return {
    q: `How many delivery riders does a quick-commerce company need in ${c.n}?`, unit: "riders", ref,
    assume: [["Households", fmtBig(hh)], ["Households using quick commerce", fmtPct(qc, 0)], ["Orders per household per week", ow], ["Company's share", fmtPct(share, 0)], ["Orders per rider per day", per], ["Peak and absence buffer", "1.4×"]],
    steps: [`Company orders a day = ${fmtBig(hh)} × ${fmtPct(qc, 0)} × ${ow} ÷ 7 × ${fmtPct(share, 0)} ≈ ${fmtBig(orders)}.`, `Riders = ${fmtBig(orders)} ÷ ${per} × 1.4 ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Plan for peaks, not averages; evening peaks can be twice the average hourly rate.",
  };
};

const tplApiBill = (rng) => {
  const chats = pick(rng, [2, 5, 10, 20, 50]) * 1e5, calls = pick(rng, [2, 3, 4]), inTok = pick(rng, [1500, 3000, 6000]), outTok = pick(rng, [300, 500, 800]);
  const inPrice = pick(rng, [0.25, 1, 3]), outPrice = inPrice * pick(rng, [4, 5]), cache = pick(rng, [0, 0.5]), fx = 92;
  const inCost = ((chats * calls * inTok * (1 - cache * 0.9)) / 1e6) * inPrice, outCost = ((chats * calls * outTok) / 1e6) * outPrice;
  const ref = (inCost + outCost) * fx;
  return {
    q: `A support bot handles ${fmtBig(chats)} chats a month with ${calls} model calls per chat (~${fmtIN(inTok, 0)} input and ${outTok} output tokens per call). Prices are $${inPrice} and $${outPrice} per million input and output tokens${cache ? ", and half the input is served from cache at 90% off" : ""}. What is the monthly model bill in rupees at ₹92/$?`,
    unit: "a month", money: true, ref,
    assume: [["Calls a month", fmtBig(chats * calls)], ["Input tokens a month", fmtIntl(chats * calls * inTok)], ["Output tokens a month", fmtIntl(chats * calls * outTok)], ["Cached input", cache ? "50% at 10% of price" : "none"]],
    steps: [`Input: ${fmtIntl(chats * calls * inTok)} tokens${cache ? " (effective 55% after caching)" : ""} × $${inPrice}/M ≈ $${fmtIN(inCost, 0)}.`, `Output: ${fmtIntl(chats * calls * outTok)} tokens × $${outPrice}/M ≈ $${fmtIN(outCost, 0)}.`, `Total ≈ $${fmtIN(inCost + outCost, 0)} × 92 ≈ ₹${fmtBig(ref)} a month.`],
    tip: "Then divide by resolved chats: cost per resolution is the number executives care about.",
  };
};


// ---------- more puzzles (1.5): one new guesstimate in every daily set ----------
const tplWeddingsCity = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, life = pick(rng, [68, 70, 72]), bump = pick(rng, [1.1, 1.2, 1.3]), marry = pick(rng, [0.85, 0.9]);
  const cohort = (pop / life) * bump, ref = (cohort * marry) / 2;
  return {
    q: `How many weddings happen in ${c.n} each year?`, unit: "weddings a year", ref,
    assume: [["Population", fmtBig(pop)], ["Lifespan used to size one year's age group", life + " years"], ["Extra people in their twenties (cities draw them in)", trimNum(bump, 1) + "×"], ["Share who marry", fmtPct(marry, 0)]],
    steps: [`One year's age group ≈ ${fmtBig(pop)} ÷ ${life} × ${trimNum(bump, 1)} ≈ ${fmtBig(cohort)}.`, `Marrying this year ≈ × ${fmtPct(marry, 0)} ≈ ${fmtBig(cohort * marry)} people.`, `Two people per wedding → ≈ ${fmtBig(ref)} weddings.`],
    tip: "Population ÷ lifespan sizes any one-year age group. Many weddings happen in the home town, so a city full of migrants may host fewer than this.",
  };
};

const tplAtms = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, cash = pick(rng, [0.4, 0.5, 0.6]), per = pick(rng, [1, 1.5, 2]), cap = pick(rng, [80, 100, 120]);
  const users = pop * 0.72 * cash, perDay = (users * per) / 30, ref = perDay / cap;
  return {
    q: `How many ATMs does ${c.n} need?`, unit: "ATMs", ref,
    assume: [["Adults (72% of people)", fmtBig(pop * 0.72)], ["Adults who still take cash from ATMs", fmtPct(cash, 0)], ["Withdrawals per user a month", per], ["Withdrawals one ATM handles a day", cap]],
    steps: [`ATM users ≈ ${fmtBig(pop * 0.72)} × ${fmtPct(cash, 0)} ≈ ${fmtBig(users)}.`, `Withdrawals a day ≈ ${fmtBig(users)} × ${per} ÷ 30 ≈ ${fmtBig(perDay)}.`, `ATMs ≈ ${fmtBig(perDay)} ÷ ${cap} ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "UPI has cut cash use, so say how you'd adjust. India has roughly 2.5 lakh ATMs, about one for every 6,000 people.",
  };
};

const tplBeds = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, adm = pick(rng, [0.03, 0.04, 0.05]), inflow = pick(rng, [1.2, 1.3, 1.5]), stay = pick(rng, [4, 5, 6]), occ = pick(rng, [0.75, 0.8, 0.85]);
  const admissions = pop * adm * inflow, inUse = (admissions * stay) / 365, ref = inUse / occ;
  return {
    q: `How many hospital beds does ${c.n} need?`, unit: "beds", ref,
    assume: [["Population", fmtBig(pop)], ["People admitted to hospital in a year", fmtPct(adm, 0)], ["Patients coming in from outside the city", trimNum(inflow, 1) + "×"], ["Average stay", stay + " days"], ["Target occupancy", fmtPct(occ, 0)]],
    steps: [`Admissions a year ≈ ${fmtBig(pop)} × ${fmtPct(adm, 0)} × ${trimNum(inflow, 1)} ≈ ${fmtBig(admissions)}.`, `Beds in use on a given day ≈ admissions × ${stay} days ÷ 365 ≈ ${fmtBig(inUse)}.`, `At ${fmtPct(occ, 0)} occupancy ≈ ${fmtIN(Math.round(ref), 0)} beds.`],
    tip: "Demand at today's usage comes out well below the often-quoted target of 3 beds per 1,000 people. Say which one you're sizing.",
  };
};

const tplTeachers = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, kids = pick(rng, [0.18, 0.2, 0.22]), enrol = pick(rng, [0.9, 0.95]), ptr = pick(rng, [22, 25, 30]);
  const pupils = pop * kids * enrol, ref = (pupils / ptr) * 1.1;
  return {
    q: `How many school teachers are there in ${c.n}?`, unit: "teachers", ref,
    assume: [["Population", fmtBig(pop)], ["Children aged 6–17", fmtPct(kids, 0)], ["Enrolled in school", fmtPct(enrol, 0)], ["Pupils per teacher", ptr], ["Subject and support teachers on top", "10%"]],
    steps: [`Pupils ≈ ${fmtBig(pop)} × ${fmtPct(kids, 0)} × ${fmtPct(enrol, 0)} ≈ ${fmtBig(pupils)}.`, `Class teachers ≈ ${fmtBig(pupils)} ÷ ${ptr} ≈ ${fmtBig(pupils / ptr)}.`, `+ 10% for subjects and support ≈ ${fmtBig(ref)} teachers.`],
    tip: "India's Right to Education norms are 30 pupils per teacher in primary and 35 in upper primary; urban private schools often run lower.",
  };
};

const tplSalons = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, men = pick(rng, [0.8, 0.9]), women = pick(rng, [0.4, 0.5, 0.6]);
  const chairs = pick(rng, [3, 4, 5]), perChair = pick(rng, [10, 12]), util = pick(rng, [0.45, 0.55]);
  const menV = pop * 0.5 * men, womenV = pop * 0.5 * women * 0.5, visits = menV + womenV;
  const cap = chairs * perChair * 26 * util, ref = visits / cap;
  return {
    q: `How many hair salons and barber shops are there in ${c.n}?`, unit: "salons", ref,
    assume: [["Population (about half men, half women)", fmtBig(pop)], ["Men who use a salon, once a month", fmtPct(men, 0)], ["Women who use a salon, every two months", fmtPct(women, 0)], ["Chairs per salon", chairs], ["Services per chair per day", perChair], ["Open days a month", 26], ["Chair utilisation", fmtPct(util, 0)]],
    steps: [`Visits a month ≈ ${fmtBig(menV)} by men + ${fmtBig(womenV)} by women ≈ ${fmtBig(visits)}.`, `One salon handles ${chairs} × ${perChair} × 26 × ${fmtPct(util, 0)} ≈ ${fmtIN(Math.round(cap), 0)} visits a month.`, `Salons ≈ ${fmtBig(visits)} ÷ ${fmtIN(Math.round(cap), 0)} ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Demand ÷ capacity per outlet. Children's haircuts and at-home salon apps are worth a mention.",
  };
};

const DISHES = [{ n: "pizzas", share: 0.12 }, { n: "biryanis", share: 0.14 }, { n: "plates of momos", share: 0.05 }, { n: "burgers", share: 0.08 }];
const tplFood = (rng) => {
  const c = pick(rng, CITIES), d = pick(rng, DISHES);
  const hh = (c.pop * 1e5) / c.hh, use = pick(rng, [0.25, 0.3, 0.35]), per = pick(rng, [3, 4, 6]), share = d.share * jitter(rng, 0.2);
  const orders = (hh * use * per) / 30, ref = orders * share * 1.3;
  const cap = d.n[0].toUpperCase() + d.n.slice(1);
  return {
    q: `How many ${d.n} are ordered through food-delivery apps in ${c.n} each day?`, unit: `${d.n} a day`, ref,
    assume: [["Households", fmtBig(hh)], ["Households that order food online", fmtPct(use, 0)], ["Orders per ordering household a month", per], [`Orders that include ${d.n}`, fmtPct(share, 0)], [`${cap} per such order`, 1.3]],
    steps: [`App orders a day ≈ ${fmtBig(hh)} × ${fmtPct(use, 0)} × ${per} ÷ 30 ≈ ${fmtBig(orders)}.`, `With ${d.n}: × ${fmtPct(share, 0)} ≈ ${fmtBig(orders * share)} orders, × 1.3 each ≈ ${fmtBig(ref)}.`],
    tip: "Households, not people, place most delivery orders. Offices and hostels add a separate lunchtime segment.",
  };
};

const tplOil = (rng) => {
  const hh = 3.35e8, perHh = pick(rng, [1, 1.2, 1.4]), out = pick(rng, [0.15, 0.2, 0.25]);
  const homeL = hh * perHh * 52, ref = (homeL * (1 + out) * 0.91) / 1000;
  return {
    q: "How much edible oil does India consume in a year?", unit: "tonnes a year", ref,
    assume: [["Households", fmtBig(hh)], ["Cooking oil per household a week", trimNum(perHh, 1) + " litres"], ["Restaurants, street food and packaged food on top", fmtPct(out, 0)], ["Weight of a litre of oil", "0.91 kg"]],
    steps: [`Home use ≈ ${fmtBig(hh)} × ${trimNum(perHh, 1)} L × 52 ≈ ${fmtBig(homeL)} litres a year.`, `+ ${fmtPct(out, 0)} outside the home ≈ ${fmtBig(homeL * (1 + out))} litres.`, `× 0.91 kg a litre ≈ ${fmtBig(ref * 1000)} kg ≈ ${fmtBig(ref)} tonnes.`],
    tip: "Check per person: divide by 148 crore people; about 18 kg a person a year is a sensible reference. India imports more than half its edible oil.",
  };
};

const tplBats = (rng) => {
  const young = pick(rng, [50, 55]) * 1e7, playM = pick(rng, [0.25, 0.3, 0.35]), playF = pick(rng, [0.03, 0.05]), life = pick(rng, [2, 3]), inst = pick(rng, [1.1, 1.2]);
  const players = young * (0.52 * playM + 0.48 * playF), ref = (players / life) * inst;
  return {
    q: "How many cricket bats are sold in India each year?", unit: "bats a year", ref,
    assume: [["People aged 8–30", fmtBig(young)], ["Boys and men who play at least sometimes", fmtPct(playM, 0)], ["Girls and women who play", fmtPct(playF, 0)], ["A bat lasts", life + " years"], ["Schools, clubs and academies on top", trimNum(inst, 1) + "×"]],
    steps: [`Players ≈ ${fmtBig(young)} × (52% × ${fmtPct(playM, 0)} + 48% × ${fmtPct(playF, 0)}) ≈ ${fmtBig(players)}.`, `Bats a year ≈ ${fmtBig(players)} ÷ ${life} ≈ ${fmtBig(players / life)}.`, `× ${trimNum(inst, 1)} for schools and clubs ≈ ${fmtBig(ref)}.`],
    tip: "For market value, split cheap tennis-ball bats (most of the volume) from leather-ball bats (fewer, far pricier).",
  };
};

const tplAcs = (rng) => {
  const hh = 3.35e8, pen = pick(rng, [0.1, 0.12]), per = pick(rng, [1.3, 1.5]), life = pick(rng, [9, 10, 12]), grow = pick(rng, [0.01, 0.015, 0.02]), biz = pick(rng, [0.15, 0.2]);
  const base = hh * pen * per, repl = base / life, fresh = hh * grow * 1.2, ref = (repl + fresh) * (1 + biz);
  return {
    q: "How many room air conditioners are sold in India each year?", unit: "ACs a year", ref,
    assume: [["Households", fmtBig(hh)], ["Households with an AC", fmtPct(pen, 0)], ["ACs per AC-owning home", per], ["AC life", life + " years"], ["Households buying their first AC this year", fmtPct(grow, 1) + " of all"], ["Offices and shops on top", fmtPct(biz, 0)]],
    steps: [`ACs in homes ≈ ${fmtBig(hh)} × ${fmtPct(pen, 0)} × ${per} ≈ ${fmtBig(base)}; replacements ≈ ÷ ${life} ≈ ${fmtBig(repl)}.`, `First-time buyers ≈ ${fmtBig(hh)} × ${fmtPct(grow, 1)} × 1.2 ACs ≈ ${fmtBig(fresh)}.`, `+ ${fmtPct(biz, 0)} for businesses ≈ ${fmtBig(ref)} a year.`],
    tip: "Durables = replacements + new adopters. A hot summer can swing a year's AC sales by a quarter or more.",
  };
};

const tplWater = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, lpcd = pick(rng, [135, 150]), biz = pick(rng, [0.15, 0.2, 0.25]), loss = pick(rng, [0.2, 0.3, 0.35]);
  const need = pop * lpcd * (1 + biz), ref = need / (1 - loss);
  return {
    q: `How much water does ${c.n}'s municipal supply pump each day?`, unit: "litres a day", ref,
    assume: [["Population", fmtBig(pop)], ["Domestic use per person (urban norm)", lpcd + " litres a day"], ["Offices, shops, hotels and hospitals on top", fmtPct(biz, 0)], ["Lost to leaks and theft", fmtPct(loss, 0)]],
    steps: [`Demand ≈ ${fmtBig(pop)} × ${lpcd} L × ${trimNum(1 + biz, 2)} ≈ ${fmtBig(need)} litres a day.`, `Pumped ≈ demand ÷ (1 − ${fmtPct(loss, 0)}) ≈ ${fmtBig(ref)} litres: about ${fmtIN(Math.round(ref / 1e6), 0)} million litres a day (MLD).`],
    tip: "Indian utilities talk in MLD (million litres a day). Losses of 30% or more are common, so what's pumped isn't what's used.",
  };
};

const tplLaptops = (rng) => {
  const base = pick(rng, [5, 6, 7]) * 1e7, life = pick(rng, [4, 5, 6]), fresh = pick(rng, [20, 30, 40]) * 1e5, used = pick(rng, [0.05, 0.1]);
  const ref = (base / life + fresh) * (1 - used);
  return {
    q: "How many new laptops are sold in India each year?", unit: "laptops a year", ref,
    assume: [["Laptops in use (work, college, home)", fmtBig(base)], ["Replacement cycle", life + " years"], ["First-time buyers a year", fmtBig(fresh)], ["Purchases that are second-hand", fmtPct(used, 0)]],
    steps: [`Replacements ≈ ${fmtBig(base)} ÷ ${life} ≈ ${fmtBig(base / life)}.`, `+ ${fmtBig(fresh)} first-time buyers, − ${fmtPct(used, 0)} second-hand ≈ ${fmtBig(ref)} new laptops.`],
    tip: "If pushed, build the installed base bottom-up: IT and services staff, college students, government and schools, home users.",
  };
};

const tplStalls = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, buy = pick(rng, [0.2, 0.25, 0.3]), spend = pick(rng, [40, 50, 60]), stall = pick(rng, [3000, 4000, 5000]);
  const sales = pop * buy * spend, ref = sales / stall;
  return {
    q: `How many street-food stalls and carts are there in ${c.n}?`, unit: "stalls", ref,
    assume: [["Population", fmtBig(pop)], ["People eating street food on a given day", fmtPct(buy, 0)], ["Spend per person", "₹" + spend], ["Sales per stall a day", "₹" + fmtIN(stall, 0)]],
    steps: [`Street-food spend a day ≈ ${fmtBig(pop)} × ${fmtPct(buy, 0)} × ₹${spend} ≈ ₹${fmtBig(sales)}.`, `Stalls ≈ ₹${fmtBig(sales)} ÷ ₹${fmtIN(stall, 0)} ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Cross-check from the supply side: count stalls along one typical kilometre of road, then multiply by the city's road length.",
  };
};

const tplBottled = (rng) => {
  const urban = 5.5e8, rural = 9.3e8, u = pick(rng, [0.06, 0.08, 0.1]), r = pick(rng, [0.01, 0.02]), price = pick(rng, [18, 20]);
  const bottles = urban * u + rural * r, ref = bottles * 365 * price;
  return {
    q: "What is the yearly market for one-litre bottles of packaged drinking water in India?", unit: "a year", money: true, ref,
    assume: [["Urban population", fmtBig(urban)], ["Urban people buying a bottle on a given day", fmtPct(u, 0)], ["Rural population", fmtBig(rural)], ["Rural people buying one on a given day", fmtPct(r, 0)], ["Price of a one-litre bottle", "₹" + price]],
    steps: [`Bottles a day ≈ ${fmtBig(urban * u)} urban + ${fmtBig(rural * r)} rural ≈ ${fmtBig(bottles)}.`, `A year ≈ ${fmtBig(bottles * 365)} bottles × ₹${price} ≈ ₹${fmtBig(ref)}.`],
    tip: "Name what you left out: 20-litre jars for homes and offices are a big separate market, and trains and buses drive a lot of bottle sales.",
  };
};

const MALLS = [{ n: "a large city mall", cars: 2500 }, { n: "a mid-sized mall", cars: 1200 }, { n: "a neighbourhood mall", cars: 500 }];
const tplMall = (rng) => {
  const m = pick(rng, MALLS), turns = pick(rng, [2.5, 3, 3.5]), people = pick(rng, [2, 2.3, 2.6]), carShare = pick(rng, [0.3, 0.4, 0.5]);
  const byCar = m.cars * turns * people, ref = byCar / carShare;
  return {
    q: `About how many people visit ${m.n} in India on a weekend day?`, unit: "visitors a day", ref,
    assume: [["Car parking spaces", fmtIN(m.cars, 0)], ["Times each space is used in a day", turns], ["People per car", people], ["Visitors who come by car", fmtPct(carShare, 0)]],
    steps: [`Visitors by car ≈ ${fmtIN(m.cars, 0)} × ${turns} × ${people} ≈ ${fmtIN(Math.round(byCar), 0)}.`, `Only ${fmtPct(carShare, 0)} come by car, so all visitors ≈ ${fmtIN(Math.round(byCar), 0)} ÷ ${fmtPct(carShare, 0)} ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Supply side: start from something you can count (parking spaces, entrances, seats). Weekday footfall is often about half the weekend's.",
  };
};

const tplDentists = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, visits = pick(rng, [0.3, 0.4, 0.5]), perDay = pick(rng, [8, 10, 12]), util = pick(rng, [0.6, 0.7]);
  const demand = pop * visits, cap = perDay * 290 * util, ref = demand / cap;
  return {
    q: `How many dentists does ${c.n} need?`, unit: "dentists", ref,
    assume: [["Population", fmtBig(pop)], ["Dental visits per person a year", visits], ["Patients a dentist can see in a day", perDay], ["Working days a year", 290], ["How full their diaries are", fmtPct(util, 0)]],
    steps: [`Visits a year ≈ ${fmtBig(pop)} × ${visits} ≈ ${fmtBig(demand)}.`, `One dentist handles ${perDay} × 290 × ${fmtPct(util, 0)} ≈ ${fmtIN(Math.round(cap), 0)} visits a year.`, `Dentists ≈ ${fmtBig(demand)} ÷ ${fmtIN(Math.round(cap), 0)} ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Need (what people should get) and demand (what they actually use) differ a lot in dental care. Say which you're sizing.",
  };
};

const tplCardSpend = (rng) => {
  const cards = pick(rng, [11, 12, 13]) * 1e7, active = pick(rng, [0.6, 0.7]), per = pick(rng, [6, 8, 10]), ticket = pick(rng, [3000, 3500, 4000]);
  const txns = (cards * active * per) / 30, ref = txns * ticket;
  return {
    q: "How much is spent on credit cards in India on an average day?", unit: "a day", money: true, ref,
    assume: [["Credit cards issued", fmtBig(cards)], ["Cards used in a given month", fmtPct(active, 0)], ["Transactions per active card a month", per], ["Average transaction", "₹" + fmtIN(ticket, 0)]],
    steps: [`Transactions a day ≈ ${fmtBig(cards)} × ${fmtPct(active, 0)} × ${per} ÷ 30 ≈ ${fmtBig(txns)}.`, `Spend ≈ ${fmtBig(txns)} × ₹${fmtIN(ticket, 0)} ≈ ₹${fmtBig(ref)} a day.`],
    tip: "Many people hold several cards, so cards aren't cardholders. Card spending in India runs at roughly ₹2 lakh crore a month.",
  };
};

const tplBuses = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, bus = pick(rng, [0.15, 0.2, 0.25]), seats = pick(rng, [35, 40, 50]), runs = pick(rng, [1.5, 2]);
  const riders = pop * 0.2 * 0.92 * bus, ref = riders / seats / runs;
  return {
    q: `How many school buses and vans run in ${c.n}?`, unit: "buses and vans", ref,
    assume: [["Population", fmtBig(pop)], ["School-age children", "20%"], ["Enrolled", "92%"], ["Pupils who take a school bus or van", fmtPct(bus, 0)], ["Seats per vehicle (buses and vans averaged)", seats], ["Runs per vehicle each morning", runs]],
    steps: [`Riders ≈ ${fmtBig(pop)} × 20% × 92% × ${fmtPct(bus, 0)} ≈ ${fmtBig(riders)}.`, `Vehicles ≈ ${fmtBig(riders)} ÷ ${seats} seats ÷ ${runs} runs ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Staggered school timings let one vehicle make two runs; vans and autos carry a big share in Indian cities.",
  };
};

const tplGyms = (rng) => {
  const c = pick(rng, CITIES);
  const pop = c.pop * 1e5, join = pick(rng, [0.03, 0.04, 0.05]), per = pick(rng, [500, 700, 900]);
  const members = pop * 0.55 * join, ref = members / per;
  return {
    q: `How many gyms are there in ${c.n}?`, unit: "gyms", ref,
    assume: [["Population", fmtBig(pop)], ["Aged 18–50", "55%"], ["Of them, paying gym members", fmtPct(join, 0)], ["Members per gym", per]],
    steps: [`Members ≈ ${fmtBig(pop)} × 55% × ${fmtPct(join, 0)} ≈ ${fmtBig(members)}.`, `Gyms ≈ ${fmtBig(members)} ÷ ${per} ≈ ${fmtIN(Math.round(ref), 0)}.`],
    tip: "Check capacity too: the 6–9 am and 6–9 pm peaks decide how many members one gym can really hold.",
  };
};

const tplHomePower = (rng) => {
  const c = pick(rng, CITIES);
  const hh = (c.pop * 1e5) / c.hh, kwh = pick(rng, [120, 150, 180, 220]), peak = pick(rng, [1.3, 1.5]);
  const daily = (hh * kwh) / 30, ref = daily * peak;
  return {
    q: `How many units (kWh) of electricity do homes in ${c.n} use on a summer day?`, unit: "kWh a day", ref,
    assume: [["Households", fmtBig(hh)], ["Average home bill", kwh + " units a month"], ["Summer bump (fans, coolers, ACs)", trimNum(peak, 1) + "×"]],
    steps: [`An average day ≈ ${fmtBig(hh)} × ${kwh} ÷ 30 ≈ ${fmtBig(daily)} units.`, `Summer ≈ × ${trimNum(peak, 1)} ≈ ${fmtBig(ref)} units a day, or ${fmtIN(Math.round(ref / 1000), 0)} MWh.`],
    tip: `Spread over 24 hours that's an average load of about ${fmtIN(Math.round(ref / 24 / 1000), 0)} MW; the evening peak is much higher.`,
  };
};

const tplToll = (rng) => {
  const cars = pick(rng, [15, 20, 30]) * 1000, trucks = Math.round(cars * pick(rng, [0.3, 0.4])), buses = Math.round(cars * 0.05);
  const tc = pick(rng, [100, 120, 150]), tt = Math.round(tc * pick(rng, [3, 3.5])), tb = tc * 3;
  const ref = cars * tc + trucks * tt + buses * tb;
  return {
    q: "How much does a busy national-highway toll plaza collect in a day?", unit: "a day", money: true, ref,
    assume: [["Cars and jeeps a day (both directions)", fmtIN(cars, 0)], ["Trucks", fmtIN(trucks, 0)], ["Buses", fmtIN(buses, 0)], ["Car toll", "₹" + tc], ["Truck toll", "₹" + tt], ["Bus toll", "₹" + tb]],
    steps: [`Cars ≈ ${fmtIN(cars, 0)} × ₹${tc} = ₹${fmtBig(cars * tc)}.`, `Trucks ≈ ${fmtIN(trucks, 0)} × ₹${tt} = ₹${fmtBig(trucks * tt)}; buses ≈ ${fmtIN(buses, 0)} × ₹${tb} = ₹${fmtBig(buses * tb)}.`, `Total ≈ ₹${fmtBig(ref)} a day.`],
    tip: "Trucks are fewer but pay several times the car toll, so they often bring in the most. Return-trip discounts and monthly passes lower the average.",
  };
};

// ---------- B2B SaaS puzzles (1.7) ----------
const SAAS_MARKETS = [
  { n: "payroll and HR software", base: "firms with 10–500 employees", firms: [8, 10, 12], adopt: [0.25, 0.3, 0.4],
    price: (rng) => { const emp = pick(rng, [20, 30, 40]), pepm = pick(rng, [50, 75, 100]); return { acv: emp * pepm * 12, how: `${emp} employees × ₹${pepm} per employee a month × 12` }; } },
  { n: "accounting and GST billing software", base: "small businesses that file GST returns", firms: [60, 80, 100], adopt: [0.15, 0.2, 0.25],
    price: (rng) => { const p = pick(rng, [4800, 6000, 9000, 12000]); return { acv: p, how: `₹${fmtIN(p / 12, 0)} a month, billed yearly` }; } },
  { n: "CRM software", base: "firms with a sales team", firms: [5, 8, 10], adopt: [0.1, 0.15, 0.2],
    price: (rng) => { const seats = pick(rng, [4, 6, 10]), pp = pick(rng, [600, 1000, 1500]); return { acv: seats * pp * 12, how: `${seats} seats × ₹${fmtIN(pp, 0)} a month × 12` }; } },
];

const tplSaasMarket = (rng) => {
  const m = pick(rng, SAAS_MARKETS);
  const firms = pick(rng, m.firms) * 1e5, adopt = pick(rng, m.adopt), { acv, how } = m.price(rng);
  const buyers = firms * adopt, ref = buyers * acv;
  return {
    q: `What is the yearly market for ${m.n} subscriptions among India's ${m.base}?`, unit: "a year", money: true, ref,
    assume: [[`Target firms (${m.base})`, fmtBig(firms)], ["Share that buy this kind of software", fmtPct(adopt, 0)], ["Price per firm", `₹${fmtIN(acv, 0)} a year (${how})`]],
    steps: [`Buying firms ≈ ${fmtBig(firms)} × ${fmtPct(adopt, 0)} ≈ ${fmtBig(buyers)}.`, `Price per firm ≈ ${how} ≈ ₹${fmtIN(acv, 0)} a year.`, `Market ≈ ${fmtBig(buyers)} × ₹${fmtIN(acv, 0)} ≈ ₹${fmtBig(ref)} a year.`],
    tip: "Size SaaS markets bottom-up: accounts × price per account. Then separate TAM (everyone who could use it), SAM (who you can reach) and SOM (what you can win in 3–5 years), and check against the market leaders' revenue.",
  };
};

const tplSaasReps = (rng) => {
  const quota = pick(rng, [500, 600, 750, 900]) * 1e3, att = pick(rng, [0.65, 0.7, 0.75, 0.8]);
  const have = pick(rng, [3, 4, 5, 6]), ramp = pick(rng, [0.5, 0.6]);
  const fromHave = have * quota * att;
  const target = Math.round((fromHave * pick(rng, [1.6, 2, 2.5, 3])) / 5e5) * 5e5;
  const gap = target - fromHave, perNew = quota * att * ramp, ref = gap / perNew;
  return {
    q: `A SaaS company wants ${usd(target)} of new ARR next year and has ${have} fully ramped account executives. How many new account executives should it hire?`, unit: "new account executives", ref,
    assume: [["Quota per ramped AE", usd(quota)], ["Average attainment", fmtPct(att, 0)], ["A new hire's output in year one (ramp)", fmtPct(ramp, 0)], ["Ramped AEs today", have]],
    steps: [`Today's team delivers ≈ ${have} × ${usd(quota)} × ${fmtPct(att, 0)} ≈ ${usd(fromHave)}.`, `Gap ≈ ${usd(target)} − ${usd(fromHave)} ≈ ${usd(gap)}.`, `Each new hire delivers ≈ ${usd(quota)} × ${fmtPct(att, 0)} × ${fmtPct(ramp, 0)} ≈ ${usd(perNew)} in year one.`, `New AEs ≈ ${usd(gap)} ÷ ${usd(perNew)} ≈ ${trimNum(ref, 1)}, so hire about ${Math.ceil(ref)}.`],
    tip: "Hire ahead of need: ramp takes months and some reps leave during the year. Check there's enough pipeline for the new reps, and add SDRs and solutions engineers in proportion.",
  };
};

export const GUESS = {
  cars: tplCars, chai: tplChai, pumps: tplPumps, chargers: tplChargers, flights: tplFlights, outlet: tplOutlet,
  lpg: tplLpg, diapers: tplDiapers, helmets: tplHelmets, phones: tplPhones, gpus: tplGpus, power: tplPower,
  rides: tplRides, riders: tplRiders, apibill: tplApiBill,
  weddings: tplWeddingsCity, atms: tplAtms, beds: tplBeds, teachers: tplTeachers, salons: tplSalons, food: tplFood,
  oil: tplOil, bats: tplBats, acs: tplAcs, water: tplWater, laptops: tplLaptops, stalls: tplStalls, bottled: tplBottled,
  mall: tplMall, dentists: tplDentists, cardspend: tplCardSpend, buses: tplBuses, gyms: tplGyms, homepower: tplHomePower,
  toll: tplToll, saasmarket: tplSaasMarket, saasreps: tplSaasReps,
};

/** The order daily sets walk through the puzzle types: fixed, so consecutive sets never repeat a type. */
export const GUESS_ORDER = shuffle(Object.keys(GUESS), rngFrom("puzzle-order-v1"));

export function guessItem(rng, key) {
  const k = key && GUESS[key] ? key : pick(rng, Object.keys(GUESS));
  return { gen: k, ...GUESS[k](rng) };
}

/** Score an estimate against a reference by how many times off it is. */
export function scoreGuess(you, ref) {
  if (!(you > 0) || !(ref > 0)) return null;
  const r = Math.max(you / ref, ref / you);
  if (r <= 1.25) return { ratio: r, label: "Bullseye", xp: 30 };
  if (r <= 2) return { ratio: r, label: "Close", xp: 20 };
  if (r <= 4) return { ratio: r, label: "Ballpark", xp: 10 };
  return { ratio: r, label: "Rethink the drivers", xp: 5 };
}
