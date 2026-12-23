// Speak mode: pure helpers for interview answers spoken out loud (no DOM). Used by the app and by the Node tests.
// analyse() is a delivery check (time, opening, structure, numbers, ownership, fillers, hedges); Claude scores the content.

export const FIRMS = { deloitte: "Deloitte", ey: "EY", kpmg: "KPMG", pwc: "PwC" };

const FILLERS = ["um", "umm", "uh", "uhh", "er", "erm", "basically", "actually", "literally", "you know", "i mean", "so yeah", "like i said"];
const HEDGES = ["i think", "i guess", "i feel like", "i believe", "maybe", "probably", "perhaps", "kind of", "sort of", "somewhat", "hopefully", "a little bit"];
const SIGNPOSTS = ["first", "firstly", "second", "secondly", "third", "thirdly", "finally", "lastly", "one", "two", "three",
  "to sum up", "in summary", "in short", "overall", "as a result", "the result", "which meant", "the outcome", "the impact",
  "my answer", "the short answer", "bottom line", "net net", "three reasons", "two reasons", "three things", "two things"];
const NUM_WORDS = ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "fifteen", "twenty",
  "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred", "thousand", "lakh", "lakhs", "crore", "crores",
  "million", "billion", "percent", "half", "double", "twice", "triple"];
const SELF = new Set(["i", "i'm", "i've", "i'd", "i'll", "my", "me", "myself"]);
const TEAM = new Set(["we", "we're", "we've", "we'd", "we'll", "our", "us", "ourselves"]);
const WARMUP = /^(so|okay|ok|um+|uh+|er+|well|basically|actually|right|that's a (great|good) question|great question|good question)\b/i;
const RESULT = /\b(results?|outcomes?|impact|reduced|reduce|increased|increase|cut|saved|savings?|grew|growth|improved|improve|rose|fell|dropped|delivered|launched|approved|awards?|won|live|so that|which meant|led to)\b/i;
const NUMERIC = /(?:₹\s?)?\d[\d,.]*\s?(?:%|percent|x\b|cr\b|crore|lakh|k\b|bn\b|million|billion)?/gi;

export const PACE = { slow: 110, fast: 175, typed: 60 }; // words a minute; below "typed" it was typed, not spoken

const norm = (text) => " " + String(text || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'%₹\s]+/g, " ").replace(/\s+/g, " ").trim() + " ";
const countPhrase = (n, p) => n.split(` ${p} `).length - 1;
const countAll = (n, list) => list.reduce((a, p) => a + countPhrase(n, p), 0);
export const wordCount = (text) => (String(text || "").trim().match(/\S+/g) || []).length;
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The opening an interviewer hears: up to the first full stop, or the first 25 words when there is no punctuation. */
export function opening(text) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  const m = t.match(/^(.+?[.!?])(\s|$)/);
  const words = t.split(" ");
  if (m && wordCount(m[1]) <= 45) return { text: m[1], full: true, n: wordCount(m[1]) };
  return { text: words.slice(0, 25).join(" ") + (words.length > 25 ? "…" : ""), full: false, n: Math.min(25, words.length) };
}

const tokens = (n) => n.trim().split(" ").filter(Boolean);
function numberCount(text, n) {
  const digits = (String(text || "").match(NUMERIC) || []).filter((x) => /\d/.test(x)).length;
  return digits + tokens(n).filter((w) => NUM_WORDS.includes(w)).length;
}

const STATUS_PTS = { ok: 1, warn: 0.5, bad: 0 };

/**
 * Delivery check for one spoken answer.
 * q: {set, secs}; secs: seconds on the clock (0 = not timed, so time is estimated from the words).
 */
export function analyse(text, secs, q) {
  const kind = q?.set || "fit";
  const target = q?.secs || 90;
  const n = norm(text);
  const words = wordCount(text);
  const est = !(secs >= 10);
  const s = est ? Math.round((words / 140) * 60) : Math.round(secs);
  const wpm = !est && words >= 25 ? Math.round(words / (s / 60)) : 0;
  const checks = [];
  const add = (k, label, status, value, tip, weight) => checks.push({ k, label, status, value, tip, weight });

  // time against the target
  const ratio = s / target;
  add("time", "Length", ratio < 0.55 ? "bad" : ratio < 0.75 ? "warn" : ratio <= 1.3 ? "ok" : ratio <= 1.6 ? "warn" : "bad",
    `${est ? "about " : ""}${mmss(s)} against ${mmss(target)}`,
    ratio < 0.75 ? "Too short: add one piece of proof, then stop." : ratio > 1.3 ? "Too long: lead with the point and cut the background." : "Right length.", 20);

  // opening line
  const op = opening(text);
  const warm = WARMUP.test(op.text.trim());
  const longOpen = op.full && op.n > 30;
  add("open", "Opening", warm || longOpen ? "warn" : "ok", warm ? "starts with a warm-up" : longOpen ? `${op.n}-word first sentence` : "gets going",
    warm ? "Drop the warm-up (\"so\", \"basically\", \"great question\"). Start with your answer." : longOpen ? "Say your answer in one short sentence first, then explain." : "Check it actually answers the question.", 15);

  // structure: the result for stories, signposts for everything else
  if (kind === "story") {
    const tail = tokens(n).slice(Math.floor(tokens(n).length * 0.6)).join(" ");
    const tailNums = numberCount(tail, ` ${tail} `);
    const hasResult = RESULT.test(tail) || tailNums > 0;
    add("result", "Result", hasResult ? (tailNums > 0 ? "ok" : "warn") : "bad", hasResult ? (tailNums > 0 ? "ends on a result with a number" : "ends on a result, no number") : "no clear result",
      hasResult && tailNums > 0 ? "Good: the ending is what they remember." : "Finish with the result, and put a number on it.", 15);
  } else {
    const sp = countAll(n, SIGNPOSTS);
    add("structure", "Signposting", sp >= 3 ? "ok" : sp >= 1 ? "warn" : "bad", `${sp} signpost${sp === 1 ? "" : "s"}`,
      sp >= 3 ? "Easy to follow." : "Number your points (\"three reasons: first…\") so they can follow you.", 15);
  }

  // evidence
  const nums = numberCount(text, n);
  const needNums = kind === "story" ? 2 : kind === "case" ? 1 : 1;
  add("numbers", "Numbers", nums >= needNums ? "ok" : nums > 0 ? "warn" : "bad", `${nums} number${nums === 1 ? "" : "s"}`,
    nums >= needNums ? "Specific." : kind === "case" ? "Put a number on the size of the problem or your first hypothesis." : "Add a number: scale, a result or a percentage.", kind === "domain" ? 10 : 20);

  // ownership: I vs we (stories and fit questions)
  if (kind === "story" || kind === "fit" || kind === "firm") {
    const tk = tokens(n);
    const me = tk.filter((w) => SELF.has(w)).length, us = tk.filter((w) => TEAM.has(w)).length;
    const share = me + us ? me / (me + us) : 1;
    add("own", "Ownership", me + us < 3 || share >= 0.55 ? "ok" : share >= 0.35 ? "warn" : "bad", `${me} "I" / ${us} "we"`,
      share >= 0.55 || me + us < 3 ? "Clear what you did." : "Say \"I\" for what you did; keep \"we\" for the team's result.", 10);
  }

  // fillers and hedges, per 100 words
  const fill = countAll(n, FILLERS), hedge = countAll(n, HEDGES);
  const per = (x) => (words ? (x / words) * 100 : 0);
  add("fillers", "Fillers", per(fill) <= 1.5 ? "ok" : per(fill) <= 4 ? "warn" : "bad", `${fill}`,
    fill ? "Pause instead of \"basically\", \"actually\" or \"um\"." : "Clean.", 10);
  add("hedges", "Confidence", hedge <= 1 ? "ok" : hedge <= 3 ? "warn" : "bad", `${hedge} hedge${hedge === 1 ? "" : "s"}`,
    hedge > 1 ? "Cut \"I think\", \"maybe\" and \"kind of\": say it as a fact or give the number." : "Sounds sure.", 10);

  const total = checks.reduce((a, c) => a + c.weight, 0);
  const score = Math.round((checks.reduce((a, c) => a + STATUS_PTS[c.status] * c.weight, 0) / total) * 100);
  const pace = !wpm ? null : wpm < PACE.typed ? { wpm, status: "info", note: "looks typed, so pace isn't judged" }
    : { wpm, status: wpm < PACE.slow || wpm > PACE.fast ? "warn" : "ok", note: wpm < PACE.slow ? "slow: tighten the pauses" : wpm > PACE.fast ? "fast: slow down on the numbers" : "good pace" };
  return { words, secs: s, est, wpm, pace, opening: op, checks, score };
}

const clip = (t, n) => { const s = String(t || "").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const firstLine = (t) => clip(String(t || "").split("\n")[0], 220);

/** The prompt sent to Claude: an interviewer scores the content and writes a stronger version. */
export function claudePrompt({ q, text, res, firm = "", stories = [] }) {
  const who = FIRMS[firm] ? `a ${FIRMS[firm]} consulting interviewer in India` : "a Big 4 consulting interviewer in India";
  const facts = stories.map((s) => `- ${s.title}: ${clip(s.sixty || s.hook || "", 520)}`).join("\n");
  const parts = [
    `Act as ${who}, hiring for an Associate / Senior Associate Consultant role. Score my spoken answer like a strict but fair interviewer.`,
    "",
    `Question: "${q.q}"`,
    q.test ? `What it tests: ${firstLine(q.test)}` : null,
    "",
    `My answer (${res.est ? "about " : ""}${mmss(res.secs)}, ${res.words} words; it was dictated, so ignore punctuation and spelling):`,
    `"""${clip(text, 2600)}"""`,
    facts ? `\nVerified facts from my CV that you may use (don't invent others):\n${clip(facts, 1300)}` : null,
    "",
    "Reply in this order:",
    "1. Scores out of 5, one line each: answer-first opening, structure, evidence and numbers, ownership (I vs we), relevance to the question, length.",
    "2. The two changes that would improve it most.",
    `3. A stronger version I could say in about ${mmss(q.secs || 90)}, using only facts from my answer${facts ? " and the facts above" : ""}. Mark anything I should check with [check].`,
    "4. The follow-up question you would ask next.",
  ];
  return parts.filter((p) => p !== null).join("\n");
}

export const claudeUrl = (prompt) => "https://claude.ai/new?q=" + encodeURIComponent(prompt);

const SET_ORDER = { fit: 0, story: 1, domain: 2, case: 3, firm: 4 };

/**
 * Questions in practice order: due again first (oldest due first), then new core questions, then new ones by set,
 * then the rest by when they come due. Firm questions only for the chosen firm (all of them when set is "firm").
 */
export function queue(questions, stats = {}, { now = Date.now(), firm = "", set = "" } = {}) {
  const pool = questions.filter((q) => (!set || q.set === set) && (!q.firm || q.firm === firm || (set === "firm" && !firm)));
  const rank = (q) => {
    const st = stats[q.id];
    if (st && st.due && st.due <= now) return [0, st.due];
    if (!st) return [q.core ? 1 : 2, (SET_ORDER[q.set] ?? 9) * 1000 + questions.indexOf(q)];
    return [3, st.due || Infinity];
  };
  return pool.map((q) => [q, rank(q)]).sort((a, b) => a[1][0] - b[1][0] || a[1][1] - b[1][1]).map(([q]) => q);
}

/** Next question to practise, skipping the one just answered. */
export function nextQuestion(questions, stats, opts = {}, skip = "") {
  const list = queue(questions, stats, opts);
  return list.find((q) => q.id !== skip) || list[0] || null;
}

/** Stories from the private story bank whose tags overlap the question's, best match first. */
export function storiesFor(q, bank, n = 2) {
  const want = new Set(q?.tags || []);
  if (!bank?.stories || !want.size) return [];
  return bank.stories.map((s, i) => [s, (s.tags || []).filter((t) => want.has(t)).length, i])
    .filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, n).map(([s]) => s);
}

// ---------- the story bank: sealed in this public repository, opened on the device with the owner's unlock code ----------
const SB_AAD = "psai-sb1"; // must match interview/build_story_bank.py in the private repository
/** "abcde-fghjk …" -> "ABCDEFGHJK…": spaces, dashes and case don't matter. */
export const normCode = (code) => String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
function unb64u(text) {
  const s = String(text || "").replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
/** Open the sealed story bank (PBKDF2-SHA256, then AES-256-GCM). Throws on a wrong code or a damaged file. */
export async function openBank(code, sealed) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error("This browser can't unlock the story bank.");
  if (!sealed || sealed.kdf !== "PBKDF2-SHA256" || !sealed.ct) throw new Error("That file isn't a sealed story bank.");
  const te = new TextEncoder();
  const base = await subtle.importKey("raw", te.encode(normCode(code)), "PBKDF2", false, ["deriveKey"]);
  const key = await subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: unb64u(sealed.salt), iterations: sealed.iter },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const plain = await subtle.decrypt({ name: "AES-GCM", iv: unb64u(sealed.iv), additionalData: te.encode(SB_AAD) }, key, unb64u(sealed.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}
