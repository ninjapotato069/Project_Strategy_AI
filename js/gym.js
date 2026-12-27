// The Mentalist gym: observation, memory, performance and calibration drills.
// Everything here is pure (no DOM, no storage): make a round, draw it, score it. The screens are in app.js.
import { shuffle, sample, pick, randInt, fmtFigure, sigOf, parseNum } from "./core.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ------------------------------------------------------------------ the drills
/** group: how the gym lists them. of: marks available at each level. secs: study time. */
export const GYM = {
  witness: {
    name: "Witness test", group: "See", card: "mentalist:the-four-pass-scan",
    blurb: "Study a scene for a few seconds, then answer questions about it. Some ask about things that weren't there.",
    tip: "Scan in four passes: the whole scene, the people, the details, what's missing. Name things in words.",
    levels: { 1: { secs: 20, of: 5, people: 2 }, 2: { secs: 15, of: 6, people: 3 }, 3: { secs: 10, of: 8, people: 3 } },
    says: (L) => `One scene, ${L.secs} seconds, ${L.of} questions.`,
  },
  spot: {
    name: "Spot the change", group: "See", card: "mentalist:change-blindness",
    blurb: "Look at a scene, then see it again with one thing different. What changed?",
    tip: "Put five details into words before the time runs out: \"clock at ten past four, three cups, red top on the left\".",
    levels: { 1: { secs: 12, of: 4, people: 2 }, 2: { secs: 8, of: 4, people: 3 }, 3: { secs: 6, of: 5, people: 3 } },
    says: (L, l) => `${L.of} scenes, ${L.secs} seconds each.${l === 3 ? " Sometimes nothing changes." : ""}`,
  },
  faces: {
    name: "Names and faces", group: "Remember", card: "mentalist:face-and-name-image",
    blurb: "Learn a group of people, then name each face when it comes back on its own.",
    tip: "Find the most noticeable thing about each face and tie the name to it. Then run through all the names once before time's up.",
    levels: { 1: { secs: 30, of: 4 }, 2: { secs: 45, of: 6 }, 3: { secs: 75, of: 9, jobs: true } },
    says: (L) => `${L.of} people, ${L.secs} seconds.${L.jobs ? " Names and jobs, but you're only asked for one of them." : ""}`,
  },
  list: {
    name: "Word list", group: "Remember", card: "mentalist:link-method",
    blurb: "Memorise a list of words in order, then write down all you can.",
    tip: "Link each word to the next with a silly picture, or put one word at each stop of your memory palace.",
    levels: { 1: { secs: 60, of: 10 }, 2: { secs: 75, of: 15 }, 3: { secs: 90, of: 20 } },
    says: (L) => `${L.of} words, ${L.secs} seconds. You can type them or dictate them.`,
  },
  digits: {
    name: "Number memory", group: "Remember", card: "mentalist:major-system",
    blurb: "Hold a long number in your head, then type it.",
    tip: "Turn each pair of digits into a word with the major system, then link the words.",
    levels: { 1: { secs: 15, of: 8 }, 2: { secs: 30, of: 12 }, 3: { secs: 60, of: 20 } },
    says: (L) => `${L.of} digits, ${L.secs} seconds.`,
  },
  square: {
    name: "Magic square", group: "Calculate", card: "mentalist:instant-magic-square",
    blurb: "Someone names a number. Fill the grid so every row, column and diagonal adds up to it.",
    tip: "The four changing cells are the number minus 21, 20, 19 and 18.",
    levels: { 1: { of: 4, hints: true }, 2: { of: 4 }, 3: { of: 16, blank: true } },
    says: (L) => (L.hints ? "Fill the four changing cells, with the formulas shown." : L.blank ? "The whole grid from memory." : "Fill the four changing cells from memory."),
  },
  choice: {
    name: "Magician's choice", group: "Perform", card: "mentalist:magician-s-choice",
    blurb: "They choose, you react. Pick the line that always leads to your target.",
    tip: "Your target must stay in play. What they touch is kept if it includes the target, and removed if it doesn't.",
    levels: { 1: { of: 8 } },
    says: (L) => `${L.of} choices by an imaginary spectator.`,
  },
  calibrate: {
    name: "90% ranges", group: "Judge", card: "mentalist:90-ranges",
    blurb: "Give a low and a high number you're 90% sure contain the real one. Over time, nine in ten should.",
    tip: "Start far too wide, then pull each end in until you'd only just bet nine to one on it.",
    levels: { 1: { of: 5 } },
    says: (L) => `${L.of} real figures from your Numbers section.`,
  },
};
export const GYM_GROUPS = ["See", "Remember", "Calculate", "Perform", "Judge"];
export const levelsOf = (id) => Object.keys(GYM[id].levels).map(Number);

// ------------------------------------------------------------------ people
const SKIN = ["#f1cdb0", "#e2ad86", "#cc9166", "#aa7148", "#855335", "#603d28"];
const HAIR = [["black", "#26201f"], ["brown", "#6d4829"], ["grey", "#a3a6ab"], ["auburn", "#9a4a24"]];
const TOPS = [["red", "#cf4338"], ["blue", "#3163c4"], ["green", "#2f8b5d"], ["yellow", "#e6b830"], ["purple", "#7f50b3"], ["white", "#f4f4ef"], ["orange", "#df7d33"], ["black", "#30343b"]];
const STYLES = { f: ["long", "bob", "bun", "curly"], m: ["short", "side", "bald", "curls"] };
export const NAMES = {
  f: ["Asha", "Priya", "Meera", "Kavya", "Fatima", "Sara", "Lakshmi", "Grace", "Mei", "Elena", "Zoya", "Divya", "Hannah", "Rosa", "Tara", "Sofia", "Anjali", "Olivia", "Ines", "Leela"],
  m: ["Arjun", "Vikram", "Rahul", "Daniel", "Imran", "Omar", "Karthik", "Sanjay", "Thomas", "Kenji", "Luis", "Aditya", "Samuel", "Farhan", "Nikhil", "Marco", "Joseph", "Harish", "Dev", "Peter"],
};
const JOBS = ["Architect", "Nurse", "Pilot", "Chef", "Teacher", "Lawyer", "Engineer", "Designer", "Farmer", "Journalist", "Dentist", "Musician", "Banker", "Vet", "Photographer"];

function person(rng, want = {}) {
  const f = want.f ?? rng() < 0.5;
  const hair = want.hair || pick(rng, STYLES[f ? "f" : "m"]);
  const tone = randInt(rng, 0, SKIN.length - 1);
  const [black, brown, grey] = HAIR;
  const hc = pick(rng, tone < 2 ? HAIR : tone < 4 ? [black, black, brown, grey] : [black, black, black, grey]);
  return {
    f, hair, hc, skin: SKIN[tone], top: want.top || pick(rng, TOPS), hat: want.hat || null,
    glasses: want.glasses ?? rng() < 0.4,
    beard: f ? "" : pick(rng, ["", "", "beard", "moustache"]),
    ear: f && rng() < 0.6, rx: pick(rng, [18, 19.5, 21]), ry: pick(rng, [23, 25, 27]), brow: pick(rng, [1.6, 2.4, 3.4]),
    mouth: pick(rng, ["smile", "flat", "wide"]),
  };
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, "0")).join("");

/** One person, head and shoulders, in a 100 × 110 box. */
export function personG(p) {
  const cx = 50, cy = 42, { rx, ry } = p, top = cy - ry, H = p.hc[1], S = p.skin, D = shade(S, 0.84);
  const cap0 = `M${cx - rx - 1.5} ${cy + 1} C${cx - rx - 4} ${top - 9} ${cx + rx + 4} ${top - 9} ${cx + rx + 1.5} ${cy + 1}`;
  let back = "", front = "";
  if (p.hair === "long") {
    back = `<path d="M${cx - rx - 5} ${cy} C${cx - rx - 8} ${top - 13} ${cx + rx + 8} ${top - 13} ${cx + rx + 5} ${cy} L${cx + rx + 8} 84 Q${cx} 92 ${cx - rx - 8} 84 Z" fill="${H}"/>`;
    front = `<path d="${cap0} C${cx + rx - 3} ${top + 11} ${cx + 8} ${top + 7} ${cx} ${top + 4} C${cx - 8} ${top + 7} ${cx - rx + 3} ${top + 11} ${cx - rx - 1.5} ${cy + 1} Z" fill="${H}"/>`;
  } else if (p.hair === "bob") {
    back = `<path d="M${cx - rx - 5} ${cy} C${cx - rx - 8} ${top - 13} ${cx + rx + 8} ${top - 13} ${cx + rx + 5} ${cy} L${cx + rx + 5} 64 Q${cx} 70 ${cx - rx - 5} 64 Z" fill="${H}"/>`;
    front = `<path d="${cap0} L${cx + rx - 2} ${cy - 7} Q${cx} ${cy - 13} ${cx - rx + 2} ${cy - 7} Z" fill="${H}"/>`;
  } else if (p.hair === "bun") {
    back = `<circle cx="${cx}" cy="${top - 8}" r="9" fill="${H}"/>`;
    front = `<path d="${cap0} C${cx + rx - 4} ${top + 8} ${cx - rx + 4} ${top + 8} ${cx - rx - 1.5} ${cy + 1} Z" fill="${H}"/>`;
  } else if (p.hair === "curly" || p.hair === "curls") {
    const long = p.hair === "curly";
    const pts = long ? [[-22, 12], [-25, 2], [-23, -9], [-16, -20], [-6, -26], [6, -26], [16, -20], [23, -9], [25, 2], [22, 12]] : [[-19, -10], [-14, -19], [-5, -24], [5, -24], [14, -19], [19, -10]];
    back = long ? pts.map(([x, y]) => `<circle cx="${cx + x}" cy="${cy + y}" r="8.5" fill="${H}"/>`).join("") : "";
    front = (long ? pts.slice(2, 8) : pts).map(([x, y]) => `<circle cx="${cx + x * 0.92}" cy="${cy + y}" r="${long ? 7 : 7.5}" fill="${H}"/>`).join("");
  } else if (p.hair === "short") {
    front = `<path d="${cap0} L${cx + rx - 2} ${cy - 8} Q${cx + rx - 5} ${top + 7} ${cx} ${top + 7} Q${cx - rx + 5} ${top + 7} ${cx - rx + 2} ${cy - 8} Z" fill="${H}"/>`;
  } else if (p.hair === "side") {
    front = `<path d="${cap0} L${cx + rx - 1} ${cy - 9} Q${cx + 10} ${top + 9} ${cx - 9} ${top + 5} Q${cx - rx + 2} ${top + 8} ${cx - rx + 1} ${cy - 6} Z" fill="${H}"/>`;
  } else front = `<path d="M${cx - 9} ${top + 5} Q${cx - 3} ${top + 2} ${cx + 3} ${top + 3}" stroke="#fff" stroke-opacity=".45" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const hairLow = p.hc[1];
  const beard = p.beard === "beard" ? `<path d="M${cx - rx + 0.5} ${cy + 4} Q${cx - rx + 2} ${cy + ry + 3} ${cx} ${cy + ry + 3} Q${cx + rx - 2} ${cy + ry + 3} ${cx + rx - 0.5} ${cy + 4} Q${cx + 9} ${cy + 11} ${cx} ${cy + 10} Q${cx - 9} ${cy + 11} ${cx - rx + 0.5} ${cy + 4} Z" fill="${hairLow}"/>`
    : p.beard === "moustache" ? `<path d="M${cx - 8} ${cy + 12.5} Q${cx - 4} ${cy + 8} ${cx} ${cy + 10} Q${cx + 4} ${cy + 8} ${cx + 8} ${cy + 12.5} Q${cx} ${cy + 13} ${cx - 8} ${cy + 12.5} Z" fill="${hairLow}"/>` : "";
  const m = cy + 14, lip = p.beard === "beard" ? "#f2d6cf" : "#8e3b34";
  const mouth = p.mouth === "flat" ? `M${cx - 5} ${m + 0.5} L${cx + 5} ${m + 0.5}` : p.mouth === "wide" ? `M${cx - 7.5} ${m - 0.5} Q${cx} ${m + 5.5} ${cx + 7.5} ${m - 0.5}` : `M${cx - 5} ${m} Q${cx} ${m + 3} ${cx + 5} ${m}`;
  const hat = p.hat ? `<path d="M${cx - rx - 2} ${cy - 9} C${cx - rx} ${top - 13} ${cx + rx} ${top - 13} ${cx + rx + 2} ${cy - 9} Z" fill="${p.hat[1]}"/><rect x="${cx - rx - 4}" y="${cy - 13}" width="${2 * rx + 8}" height="6" rx="3" fill="${shade(p.hat[1], 0.78)}"/>` : "";
  return `${back}<path d="M41 58 h18 v18 q-9 8 -18 0 Z" fill="${D}"/>
    <path d="M8 110 C8 88 26 80 40 77 Q50 86 60 77 C74 80 92 88 92 110 Z" fill="${p.top[1]}" stroke="${shade(p.top[1], 0.82)}" stroke-width="1"/>
    <circle cx="${cx - rx}" cy="${cy + 2}" r="4" fill="${D}"/><circle cx="${cx + rx}" cy="${cy + 2}" r="4" fill="${D}"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${S}"/>
    ${beard}${p.hat && p.hair !== "long" && p.hair !== "bob" ? "" : front}${hat}
    <path d="M${cx - 12} ${cy - 6} q4 -2.4 8 0 M${cx + 4} ${cy - 6} q4 -2.4 8 0" stroke="${shade(p.hc[1], 0.8)}" stroke-width="${p.brow}" fill="none" stroke-linecap="round"/>
    <circle cx="${cx - 8}" cy="${cy}" r="2.1" fill="#22252b"/><circle cx="${cx + 8}" cy="${cy}" r="2.1" fill="#22252b"/>
    <path d="M${cx} ${cy + 1} q2.6 5 -1 6.4" stroke="${shade(S, 0.68)}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="${mouth}" stroke="${lip}" stroke-width="1.9" fill="none" stroke-linecap="round"/>
    ${p.glasses ? `<g fill="none" stroke="#1f2329" stroke-width="1.9"><circle cx="${cx - 8}" cy="${cy}" r="6.4"/><circle cx="${cx + 8}" cy="${cy}" r="6.4"/><path d="M${cx - 1.6} ${cy} h3.2 M${cx - 14.4} ${cy - 1} L${cx - rx} ${cy - 2} M${cx + 14.4} ${cy - 1} L${cx + rx} ${cy - 2}"/></g>` : ""}
    ${p.ear ? `<circle cx="${cx - rx}" cy="${cy + 8}" r="2.2" fill="#e6b830"/><circle cx="${cx + rx}" cy="${cy + 8}" r="2.2" fill="#e6b830"/>` : ""}`;
}
export const faceSVG = (p, label) => `<svg viewBox="0 -9 100 119" role="img" aria-label="${esc(label)}">${personG(p)}</svg>`;

/** What a screen reader hears for a face: enough to tell people apart, without the name. */
export function describe(p) {
  const hair = { long: "long hair", bob: "a bob", bun: "a bun", curly: "big curly hair", short: "short hair", side: "side-parted hair", bald: "no hair", curls: "short curls" }[p.hair];
  return [`${p.f ? "Woman" : "Man"} with ${p.hair === "bald" ? hair : hair.replace(/^(a |)/, `$1${p.hc[0]} `)}`, p.glasses && "glasses", p.beard && `a ${p.beard}`, p.ear && "gold earrings", `a ${p.top[0]} top`].filter(Boolean).join(", ");
}

/** People who are easy to tell apart: no two share a hairstyle and hair colour. */
function crowd(rng, n) {
  const out = [], used = new Set();
  const plan = shuffle([...Array(n).keys()].map((i) => i % 2 === 0), rng);
  const styles = { true: shuffle(STYLES.f, rng), false: shuffle(STYLES.m, rng) };
  const tops = shuffle(TOPS, rng);
  const count = { true: 0, false: 0 };
  for (let i = 0; i < n; i++) {
    const f = plan[i];
    let p;
    for (let t = 0; t < 30; t++) {
      p = person(rng, { f, hair: styles[f][count[f] % 4], top: tops[i % tops.length] });
      if (!used.has(p.hair + p.hc[0])) break;
    }
    used.add(p.hair + p.hc[0]);
    count[f]++;
    out.push(p);
  }
  return out;
}

// ------------------------------------------------------------------ scenes
const WEATHER = ["sunny", "raining", "night with a moon", "cloudy"];
const POSTERS = ["a mountain", "a sailing boat", "a fish", "a tree", "a star", "a bicycle"];
const TABLE = ["cup", "book", "laptop", "plant", "bottle", "phone", "apple", "lamp"];
const HATS = [["red", "#c43c33"], ["blue", "#2d58ad"], ["green", "#2c7d54"], ["yellow", "#dcae2b"]];
const pad = (n) => String(n).padStart(2, "0");
const timeText = ({ h, m }) => `${h}:${pad(m)}`;
const posName = (i, n) => (n === 2 ? ["on the left", "on the right"] : ["on the left", "in the middle", "on the right"])[i];
const whose = (i, n) => `The top of the person ${posName(i, n)}`;

export function makeScene(rng, people = 2) {
  const tops = shuffle(TOPS, rng);
  const crew = crowd(rng, people).map((p, i) => ({ ...p, top: tops[i], glasses: false, hat: null, ear: false }));
  crew[randInt(rng, 0, people - 1)].glasses = true;
  if (rng() < 0.6) crew[randInt(rng, 0, people - 1)].hat = pick(rng, HATS);
  const kinds = sample(rng, TABLE.filter((k) => k !== "cup"), people + 1);
  return {
    wall: pick(rng, ["#dfe8ec", "#ece5d8", "#e2ebdd", "#e9e0ea"]), weather: pick(rng, WEATHER),
    clock: { h: randInt(rng, 1, 12), m: 5 * randInt(rng, 0, 11) }, poster: pick(rng, POSTERS), door: 100 * randInt(rng, 1, 5) + randInt(rng, 1, 19),
    people: crew, cups: randInt(rng, 1, 4), items: kinds, umbrella: rng() < 0.5 ? pick(rng, HATS) : null,
  };
}

function posterArt(kind) {
  const s = `fill="none" stroke="#33414f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"`;
  return {
    "a mountain": `<path d="M6 40 L20 14 L28 28 L34 20 L46 40 Z" fill="#7c93a3"/><path d="M20 14 L15.5 22 L20 25 L24 21 Z" fill="#fff"/>`,
    "a sailing boat": `<path d="M8 34 H44 L38 42 H14 Z" fill="#a3552b"/><path d="M26 8 V32 H11 Z" fill="#e8ecef" stroke="#33414f"/><path d="M29 14 V32 H41 Z" fill="#cf4338"/>`,
    "a fish": `<ellipse cx="23" cy="26" rx="15" ry="9" fill="#df7d33"/><path d="M36 26 L47 17 V35 Z" fill="#df7d33"/><circle cx="15" cy="24" r="1.8" fill="#222"/>`,
    "a tree": `<rect x="23" y="30" width="6" height="13" fill="#7a4d2a"/><circle cx="26" cy="20" r="13" fill="#2f8b5d"/>`,
    "a star": `<path d="M26 7 L31 20 L45 20.6 L34 29 L38 43 L26 35 L14 43 L18 29 L7 20.6 L21 20 Z" fill="#e6b830"/>`,
    "a bicycle": `<g ${s}><circle cx="14" cy="33" r="8"/><circle cx="38" cy="33" r="8"/><path d="M14 33 L21 19 H33 L38 33 M21 19 L27 33 H14 M27 33 L33 19 M31 15 H36 M18 16 H23"/></g>`,
  }[kind];
}
function itemArt(kind) {
  return {
    cup: `<path d="M3 -12 H15 V-3 Q15 0 12 0 H6 Q3 0 3 -3 Z" fill="#fbfbf8" stroke="#7a838d"/><path d="M15 -10 q6 0 5 4 q-1 3 -5 3" fill="none" stroke="#7a838d" stroke-width="1.6"/>`,
    book: `<rect x="0" y="-6" width="26" height="6" rx="1" fill="#7f50b3"/><rect x="2" y="-11" width="22" height="5" rx="1" fill="#df7d33"/>`,
    laptop: `<rect x="3" y="-21" width="28" height="18" rx="2" fill="#39424d"/><rect x="5.5" y="-18.5" width="23" height="13" fill="#a9d3ea"/><rect x="0" y="-3" width="34" height="3" rx="1.5" fill="#8d97a1"/>`,
    plant: `<path d="M7 -9 H19 L17 0 H9 Z" fill="#b85f35"/><path d="M13 -9 C3 -16 5 -26 8 -28 C12 -22 13 -18 13 -9 C13 -18 15 -24 20 -27 C23 -20 20 -13 13 -9" fill="#2f8b5d"/>`,
    bottle: `<path d="M6 -27 H12 V-20 Q16 -18 16 -14 V-1 Q16 0 15 0 H3 Q2 0 2 -1 V-14 Q2 -18 6 -20 Z" fill="#3f9a76" stroke="#2c6f55"/><rect x="2" y="-12" width="14" height="6" fill="#f4f4ef"/>`,
    phone: `<rect x="2" y="-20" width="11" height="20" rx="2" fill="#23272e"/><rect x="3.6" y="-17.5" width="7.8" height="14" fill="#8fc1e6"/>`,
    apple: `<path d="M9 -11 C2 -16 -1 -4 5 -0.5 C7 0.6 8 -0.4 9 -0.4 C10 -0.4 11 0.6 13 -0.5 C19 -4 16 -16 9 -11 Z" fill="#cf4338"/><path d="M9 -11 q0 -4 3 -5" stroke="#5a3b22" stroke-width="1.6" fill="none"/>`,
    lamp: `<path d="M4 -28 H18 L23 -16 H-1 Z" fill="#e6b830"/><rect x="9.5" y="-16" width="3" height="13" fill="#5b6570"/><rect x="4" y="-3" width="14" height="3" rx="1.5" fill="#5b6570"/>`,
  }[kind];
}

/** The scene as an SVG picture. The label describes it, so it can be heard as well as seen. */
export function sceneSVG(s) {
  const W = 360, H = 250, n = s.people.length;
  const xs = n === 2 ? [52, 156] : [8, 92, 176];
  const sky = s.weather === "night with a moon" ? "#1d2a4a" : s.weather === "sunny" ? "#9fd3f2" : "#b9c4cd";
  const out = s.weather === "sunny" ? `<circle cx="28" cy="16" r="8" fill="#f7cf3d"/>`
    : s.weather === "night with a moon" ? `<path d="M34 8 a10 10 0 1 0 6 16 a8 8 0 1 1 -6 -16 Z" fill="#f4ecc4"/><circle cx="12" cy="12" r="1.2" fill="#fff"/><circle cx="48" cy="34" r="1.2" fill="#fff"/><circle cx="18" cy="36" r="1.2" fill="#fff"/>`
      : `<ellipse cx="22" cy="18" rx="13" ry="7" fill="#8e9ba6"/><ellipse cx="38" cy="15" rx="12" ry="7" fill="#9caab4"/>${s.weather === "raining" ? `<path d="M14 28 l-3 9 M24 28 l-3 9 M34 28 l-3 9 M44 26 l-3 9 M19 40 l-2 7 M39 40 l-2 7" stroke="#3b6ea8" stroke-width="2" stroke-linecap="round"/>` : ""}`;
  const a = (deg, r) => [182 + r * Math.sin((deg * Math.PI) / 180), 38 - r * Math.cos((deg * Math.PI) / 180)].map((v) => v.toFixed(1)).join(" ");
  const ha = (s.clock.h % 12) * 30 + s.clock.m / 2, ma = s.clock.m * 6;
  const cupsW = 24;
  let x = 14;
  let table = "";
  for (let i = 0; i < s.cups; i++) { table += `<g transform="translate(${x} 208)">${itemArt("cup")}</g>`; x += cupsW; }
  x += 6;
  const gap = Math.min(44, (266 - x) / s.items.length);
  for (const k of s.items) { table += `<g transform="translate(${Math.round(x)} 208)">${itemArt(k)}</g>`; x += gap; }
  return `<svg class="scene" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(sceneText(s))}">
    <rect width="${W}" height="${H}" fill="${s.wall}"/><rect y="206" width="${W}" height="44" fill="#c9b79c"/><path d="M0 206 H${W}" stroke="#a8977c"/>
    <g transform="translate(14 14)"><rect width="58" height="52" fill="${sky}"/>${out}<path d="M29 0 V52 M0 26 H58" stroke="#fff" stroke-width="2.5"/><rect width="58" height="52" fill="none" stroke="#fff" stroke-width="5"/><rect x="-2.5" y="-2.5" width="63" height="57" fill="none" stroke="#a9b1b8"/></g>
    <g transform="translate(92 14)"><rect width="52" height="50" fill="#fbfaf5" stroke="#5b6570" stroke-width="3"/>${posterArt(s.poster)}</g>
    <circle cx="182" cy="38" r="23" fill="#fff" stroke="#39424d" stroke-width="3.5"/><path d="${[0, 90, 180, 270].map((d) => `M${a(d, 19)} L${a(d, 15)}`).join(" ")}" stroke="#39424d" stroke-width="2.4"/><path d="${[30, 60, 120, 150, 210, 240, 300, 330].map((d) => `M${a(d, 19)} L${a(d, 17)}`).join(" ")}" stroke="#8d97a1" stroke-width="1.4"/>
    <path d="M182 38 L${a(ha, 10)}" stroke="#1d2430" stroke-width="3.6" stroke-linecap="round"/><path d="M182 38 L${a(ma, 16)}" stroke="#1d2430" stroke-width="2.2" stroke-linecap="round"/><circle cx="182" cy="38" r="2.2" fill="#1d2430"/>
    <g transform="translate(296 40)"><rect width="54" height="166" fill="#9b7350" stroke="#74532f" stroke-width="3"/><rect x="8" y="46" width="38" height="46" fill="none" stroke="#74532f" stroke-width="2"/><rect x="8" y="102" width="38" height="52" fill="none" stroke="#74532f" stroke-width="2"/><circle cx="46" cy="97" r="3" fill="#e6b830"/><rect x="10" y="13" width="34" height="19" rx="2" fill="#fbfaf5" stroke="#39424d"/><text x="27" y="27.5" text-anchor="middle" font-size="14" font-weight="700" fill="#1d2430" font-family="Plex, system-ui, sans-serif">${s.door}</text></g>
    ${s.umbrella ? `<g transform="translate(276 152)"><path d="M8 0 L3 36 Q8 40 13 36 Z" fill="${s.umbrella[1]}"/><path d="M8 38 V55 M8 0 V-7 q0 -5 5 -5 q4 0 4 4" stroke="#39424d" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>` : ""}
    ${s.people.map((p, i) => `<g transform="translate(${xs[i]} 88) scale(0.94)">${personG(p)}</g>`).join("")}
    <rect x="4" y="190" width="270" height="22" rx="3" fill="#8a623e"/><rect x="4" y="190" width="270" height="6" rx="3" fill="#a77a50"/><path d="M18 212 V246 M260 212 V246" stroke="#6c4a2c" stroke-width="7"/>
    <g transform="translate(0 -15)">${table}</g></svg>`;
}

function sceneText(s) {
  const n = s.people.length;
  return [`Outside the window: ${s.weather}`, `picture of ${s.poster}`, `clock at ${timeText(s.clock)}`, `door ${s.door}`,
    ...s.people.map((p, i) => `person ${posName(i, n)}: ${describe(p).toLowerCase()}${p.hat ? `, ${p.hat[0]} hat` : ""}`),
    `on the table: ${s.cups} cup${s.cups > 1 ? "s" : ""}, ${s.items.join(", ")}`, s.umbrella && `a ${s.umbrella[0]} umbrella by the door`].filter(Boolean).join("; ") + ".";
}

/** A question with its options in random order. */
function mcq(rng, q, right, wrong, exp = "") {
  const opts = shuffle([right, ...wrong.filter((w) => w !== right).slice(0, 3)], rng);
  return { q, opts, ans: opts.indexOf(right), exp };
}
const others = (rng, all, right, n = 3) => sample(rng, all.filter((x) => x !== right), n);

export function sceneQuestions(s, rng, n) {
  const P = s.people, N = P.length;
  const wrongTimes = () => {
    const { h, m } = s.clock;
    const set = new Set([timeText({ h: (h % 12) + 1, m }), timeText({ h, m: (m + 30) % 60 }), timeText({ h: ((h + 9) % 12) + 1, m: (m + 15) % 60 }), timeText({ h: ((h + 5) % 12) + 1, m })]);
    set.delete(timeText(s.clock));
    return shuffle([...set], rng);
  };
  const who = (test, none) => {
    const i = P.findIndex(test);
    const all = [...P.map((_, k) => `The person ${posName(k, N)}`), none, ...(N === 2 ? ["Both of them"] : [])];
    return [i < 0 ? none : all[i], all];
  };
  const [g, gs] = who((p) => p.glasses, "Nobody");
  const [h, hs] = who((p) => p.hat, "Nobody");
  const missing = pick(rng, TABLE.filter((k) => k !== "cup" && !s.items.includes(k)));
  const seen = pick(rng, s.items);
  const thing = (k) => `${/^[aeiou]/.test(k) ? "An" : "A"} ${k}`;
  const absent = TABLE.filter((k) => k !== "cup" && !s.items.includes(k));
  const colours = TOPS.map((t) => t[0]);
  const top = (i) => () => mcq(rng, `What colour was the top of the person ${posName(i, N)}?`, cap(P[i].top[0]),
    [...P.filter((_, k) => k !== i).map((p) => cap(p.top[0])), ...others(rng, colours, P[i].top[0], 6).map(cap)].filter((v, k, arr) => arr.indexOf(v) === k));
  const bank = [
    () => mcq(rng, "What time did the clock show?", timeText(s.clock), wrongTimes()),
    top(0), top(N - 1), ...(N > 2 ? [top(1)] : []),
    () => mcq(rng, "Who was wearing glasses?", g, others(rng, gs, g)),
    () => mcq(rng, "Who was wearing a hat?", h, others(rng, hs, h)),
    () => mcq(rng, "How many cups were on the table?", String(s.cups), others(rng, ["1", "2", "3", "4", "5"], String(s.cups))),
    () => mcq(rng, "What was in the picture on the wall?", cap(s.poster), others(rng, POSTERS, s.poster).map(cap)),
    () => mcq(rng, "What number was on the door?", String(s.door), shuffle([s.door + 1, s.door + 100, s.door - 1, s.door + 10], rng).map(String)),
    () => mcq(rng, "What was it like outside?", cap(s.weather), others(rng, WEATHER, s.weather).map(cap)),
    () => mcq(rng, "What colour was the umbrella by the door?", s.umbrella ? cap(s.umbrella[0]) : "There was no umbrella",
      s.umbrella ? ["There was no umbrella", ...others(rng, HATS.map((c) => c[0]), s.umbrella[0], 2).map(cap)] : others(rng, HATS.map((c) => c[0]), "", 3).map(cap),
      s.umbrella ? "" : "The question assumed something that wasn't there. Leading questions do this to real witnesses too."),
    () => (rng() < 0.5 && absent.length >= 3 ? mcq(rng, "Which of these was on the table?", thing(seen), others(rng, absent, "").map(thing))
      : mcq(rng, "Which of these was not on the table?", thing(missing), others(rng, s.items, "").map(thing))),
  ];
  return shuffle(bank, rng).slice(0, n).map((f) => f());
}

/** The same scene with one thing changed: { scene, what }. */
export function changeScene(s, rng) {
  const N = s.people.length;
  const c = { ...s, people: s.people.map((p) => ({ ...p })), items: s.items.slice() };
  const i = randInt(rng, 0, N - 1);
  const free = TOPS.filter((t) => !s.people.some((p) => p.top[0] === t[0]));
  const moves = [
    () => { c.clock = { h: ((s.clock.h + randInt(rng, 1, 5) - 1) % 12) + 1, m: (s.clock.m + 5 * randInt(rng, 2, 9)) % 60 }; return "The time on the clock"; },
    () => { c.people[i].top = pick(rng, free); return whose(i, N); },
    () => { c.people[i].glasses = !s.people[i].glasses; return `The glasses of the person ${posName(i, N)}`; },
    () => { c.people[i].hat = s.people[i].hat ? null : pick(rng, HATS); return `The hat of the person ${posName(i, N)}`; },
    () => { c.cups = s.cups === 1 ? 3 : s.cups === 4 ? 2 : s.cups + pick(rng, [-1, 1]); return "The number of cups"; },
    () => { c.poster = pick(rng, POSTERS.filter((x) => x !== s.poster)); return "The picture on the wall"; },
    () => { c.door = s.door + pick(rng, [100, 10, -100].filter((d) => s.door + d > 100)); return "The number on the door"; },
    () => { c.weather = pick(rng, WEATHER.filter((x) => x !== s.weather)); return "The weather outside"; },
    () => { c.umbrella = s.umbrella ? null : pick(rng, HATS); return "The umbrella by the door"; },
    () => { const k = randInt(rng, 0, s.items.length - 1); c.items[k] = pick(rng, TABLE.filter((x) => x !== "cup" && !s.items.includes(x))); return "Something on the table"; },
  ];
  return { what: pick(rng, moves)(), scene: c };
}
const CHANGES = (N) => ["The time on the clock", "The number of cups", "The picture on the wall", "The number on the door", "The weather outside", "The umbrella by the door", "Something on the table",
  ...[...Array(N).keys()].flatMap((i) => [whose(i, N), `The glasses of the person ${posName(i, N)}`, `The hat of the person ${posName(i, N)}`])];

// ------------------------------------------------------------------ words and digits
export const WORDS = ("anchor apple arrow axe baby balloon banana barrel basket bear bell bench bicycle blanket boat bone book bottle bowl bread bridge broom bucket butter button cactus cake camel camera candle carpet carrot castle cat chain chair "
  + "cheese chimney clock cloud coat coin comb compass cow crab crown cup curtain desk diamond dog doll door dragon drum duck eagle egg elephant engine envelope fan feather fence fire fish flag flower flute fork fountain fox frog "
  + "garden gate ghost giraffe glove goat grapes guitar hammer hat helmet honey horse hospital ice iron island jacket jug kettle key king kite knife ladder lamp leaf lemon letter lion lizard magnet map mask medal milk mirror monkey moon mountain "
  + "nail needle nest net nurse onion orange oven owl paint pan parrot pearl pencil penguin pepper piano pillow pirate pizza plane plate pocket policeman potato pumpkin queen rabbit radio rain ribbon ring river robot rocket roof rope ruler "
  + "saddle salt sandwich saw scarf school scissors shark sheep shell ship shoe shovel snake soap sock sofa spider spoon stamp star statue stove suitcase sword table teapot tent throne tiger toothbrush torch towel tower train tree trumpet tunnel turtle "
  + "umbrella van vase violin volcano wallet watch waterfall well whale whistle window wizard wolf zebra").split(" ");

function near(a, b) { // same word, allowing one typing slip in longer words
  if (a === b || a === b + "s" || b === a + "s" || a === b + "es") return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** Score a recalled list: which words came back, how many in the right order, and extra words that weren't there. */
export function scoreList(words, text) {
  const typed = String(text || "").toLowerCase().split(/[^a-z]+/).filter((w) => w && !["and", "then", "a", "an", "the"].includes(w));
  const got = new Array(words.length).fill(false);
  const order = [];
  let extra = 0;
  for (const t of typed) {
    let i = words.findIndex((w, k) => !got[k] && w === t);
    if (i < 0) i = words.findIndex((w, k) => !got[k] && near(w, t));
    if (i < 0) { extra++; continue; }
    got[i] = true;
    order.push(i);
  }
  const run = []; // longest increasing run of positions = words in the right order
  for (const v of order) { const k = run.findIndex((x) => x >= v); if (k < 0) run.push(v); else run[k] = v; }
  return { score: got.filter(Boolean).length, got, inOrder: run.length, extra };
}
export function scoreDigits(digits, text) {
  const t = String(text || "").replace(/\D/g, "");
  const ok = [...digits].map((d, i) => t[i] === d);
  const slip = ok.indexOf(false);
  return { score: ok.filter(Boolean).length, ok, typed: t, slip: slip < 0 ? 0 : slip + 1 };
}
export const MAJOR = [["0", "s, z"], ["1", "t, d"], ["2", "n"], ["3", "m"], ["4", "r"], ["5", "l"], ["6", "j, sh, ch"], ["7", "k, g"], ["8", "f, v"], ["9", "p, b"]];

// ------------------------------------------------------------------ magic square
const SQUARE = [[8, 11, "20", 1], ["21", 2, 7, 12], [3, "18", 9, 6], [10, 5, 4, "19"]]; // strings: N minus this
export const squareCells = (n) => SQUARE.flat().map((v) => (typeof v === "string" ? n - Number(v) : v));
export const squareHoles = SQUARE.flat().map((v, i) => (typeof v === "string" ? i : -1)).filter((i) => i >= 0);
export const squareHint = (i) => { const v = SQUARE.flat()[i]; return typeof v === "string" ? `N − ${v}` : String(v); };
/** Every line that has to add up: rows, columns and both diagonals. */
export const squareLines = [...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c)), ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c)), [0, 5, 10, 15], [3, 6, 9, 12]];
/** Marks for a filled grid. A different square that still works gets full marks. */
export function scoreSquare(n, cells, asked) {
  const want = squareCells(n);
  const works = cells.every((v) => Number.isInteger(v)) && squareLines.every((l) => l.reduce((a, i) => a + cells[i], 0) === n) && new Set(cells).size === 16;
  const ok = asked.map((i) => works || cells[i] === want[i]);
  return { score: ok.filter(Boolean).length, ok, works };
}

// ------------------------------------------------------------------ magician's choice
const PROPS = [["a key", "a coin", "a ring"], ["a pen", "a watch", "a phone"], ["the red card", "the blue card", "the green card"], ["the cup", "the book", "the spoon"], ["a leaf", "a stone", "a shell"]];
const LINES = {
  keep: "\"Good, we'll use those two.\" Take the other one away",
  drop: "\"Good, we'll take those two away.\" Leave the last one",
  redo: "\"Are you sure? You can change your mind if you like.\"",
  one: "\"Now touch just one of them, whichever you prefer.\"",
  chosen: "\"So that's the one you've chosen.\" Reveal it",
  aside: "\"Put that one aside. You've kept this one.\" Reveal it",
  back: "\"Put it back, and hand me a different one this time.\"",
};
function choiceItem(rng, stage) {
  const props = shuffle(pick(rng, PROPS), rng);
  const t = randInt(rng, 0, 2);
  const target = props[t], rest = props.filter((_, i) => i !== t);
  if (stage === 1) {
    const hit = rng() < 0.6;
    const two = shuffle(hit ? [target, pick(rng, rest)] : rest, rng);
    return {
      ...mcq(rng, `On the table: ${props.join(", ")}. Your target is **${target}**. You say "Touch any two." They touch **${two[0]}** and **${two[1]}**. What do you say?`,
        hit ? LINES.keep : LINES.drop, [hit ? LINES.drop : LINES.keep, LINES.redo, LINES.one],
        hit ? `${cap(target)} is one of the two they touched, so those two have to stay in play. Next you ask them to hand you one.` : `They touched both of the others, so those go and ${target} is left. You're finished in one step.`),
    };
  }
  const hit = rng() < 0.5;
  const other = pick(rng, rest);
  return mcq(rng, `Two are left: ${shuffle([target, other], rng).join(" and ")}. Your target is **${target}**. You say "Hand me one of them." They hand you **${hit ? target : other}**. What do you say?`,
    hit ? LINES.chosen : LINES.aside, [hit ? LINES.aside : LINES.chosen, LINES.back, LINES.redo],
    hit ? "They handed you the target, so the choice was theirs. Say it as a fact, without a pause." : `They handed you the other one, so handing over means "remove" and ${target} is the one they kept.`);
}

// ------------------------------------------------------------------ 90% ranges
/** Mark one range. low and high are text such as "8 lakh"; swapped ends are fine. */
export function scoreRange(item, low, high) {
  const num = (t) => parseNum(String(t || "").replace(/%\s*$/, "").replace(/\blakh crore\b/i, "e12").replace(/\s+(?=e\d)/, ""));
  const a = num(low), b = num(high);
  if (a === null || b === null) return null;
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
  return { lo, hi, hit: item.n >= lo * 0.999999 && item.n <= hi * 1.000001 };
}
export const rangeText = (item, v) => `${fmtFigure(v, item.fmt, Math.max(3, sigOf(v)))}${item.unit ? ` ${item.unit}` : ""}`;
/** What someone's hit rate says about them, once there's enough of it. */
export function calibrationVerdict(hits, n) {
  if (n < 10) return `${hits} of ${n} so far. After about 20 ranges the pattern means something.`;
  const r = hits / n;
  if (r < 0.6) return "Far too narrow: you know less about these than you feel you do. Double the width of your next ranges.";
  if (r < 0.8) return "Too narrow, like most people's. Widen each range until it feels a little silly.";
  if (r <= 0.97) return "Well calibrated. When you say 90%, you mean it.";
  return "Every range catches the answer, so they may be too wide to be useful. Pull the ends in.";
}

// ------------------------------------------------------------------ rounds
/**
 * A round to play. parts: one or more { study, items }; study is the picture or list to memorise (null when there's none).
 * items: questions with opts and ans. text/digits/square/ranges rounds hold what's needed to mark them instead.
 */
export function newRound(id, level, rng = Math.random, ctx = {}) {
  const L = GYM[id].levels[level];
  if (id === "witness") {
    const s = makeScene(rng, L.people);
    return { mode: "mcq", of: L.of, secs: L.secs, parts: [{ study: { scene: s }, items: sceneQuestions(s, rng, L.of) }] };
  }
  if (id === "spot") {
    const parts = [];
    for (let k = 0; k < L.of; k++) {
      const s = makeScene(rng, L.people);
      const same = level === 3 && rng() < 0.2;
      const { scene, what } = same ? { scene: s, what: "Nothing changed" } : changeScene(s, rng);
      const pool = CHANGES(L.people).filter((x) => x !== what);
      const wrong = sample(rng, pool, 3);
      if (level === 3 && !same) wrong[0] = "Nothing changed";
      parts.push({ study: { scene: s }, items: [{ ...mcq(rng, "What changed?", what, wrong), scene, before: s }] });
    }
    return { mode: "mcq", of: L.of, secs: L.secs, parts };
  }
  if (id === "faces") {
    const people = crowd(rng, L.of);
    const names = { true: shuffle(NAMES.f, rng), false: shuffle(NAMES.m, rng) };
    const used = { true: 0, false: 0 };
    const jobs = shuffle(JOBS, rng);
    const group = people.map((p, i) => ({ p, name: names[p.f][used[p.f]++], job: L.jobs ? jobs[i] : "" }));
    const items = shuffle(group, rng).map((g, i) => {
      const askJob = L.jobs && i % 3 === 2;
      const pool = askJob ? group.map((x) => x.job).filter((j) => j !== g.job)
        : [...group.filter((x) => x.p.f === g.p.f && x !== g).map((x) => x.name), ...names[g.p.f].slice(used[g.p.f], used[g.p.f] + 3)];
      const near3 = askJob ? sample(rng, pool, 3) : [...shuffle(pool.slice(0, -3), rng), ...pool.slice(-3)].slice(0, 3);
      return { ...mcq(rng, askJob ? "What does this person do?" : "Who is this?", askJob ? g.job : g.name, near3, askJob ? `This is ${g.name}.` : ""), face: g.p };
    });
    return { mode: "mcq", of: L.of, secs: L.secs, parts: [{ study: { group }, items }] };
  }
  if (id === "list") return { mode: "text", of: L.of, secs: L.secs, words: sample(rng, WORDS, L.of) };
  if (id === "digits") return { mode: "digits", of: L.of, secs: L.secs, digits: Array.from({ length: L.of }, () => randInt(rng, 0, 9)).join("") };
  if (id === "square") return { mode: "square", of: L.of, n: randInt(rng, 30, 60), hints: !!L.hints, asked: L.blank ? [...Array(16).keys()] : squareHoles };
  if (id === "choice") return { mode: "mcq", of: L.of, parts: [{ study: null, items: Array.from({ length: L.of }, (_, k) => choiceItem(rng, k % 2 ? 2 : 1)) }] };
  if (id === "calibrate") return { mode: "ranges", of: L.of, items: sample(rng, ctx.numbers || [], L.of) };
  throw new Error(`unknown drill ${id}`);
}

/** One line after a round, depending on how it went. */
export function gymVerdict(id, score, of, level) {
  const r = score / of;
  const more = levelsOf(id).includes(level + 1);
  if (r >= 1) return more ? "Full marks. Move up a level." : "Full marks at the top level.";
  if (r >= 0.8) return more ? "Sharp. Try the next level, or go for full marks." : "Sharp. Go for full marks.";
  if (r >= 0.5) return "Good base. One more round while it's fresh.";
  return "A hard one. Read the tip and take it again slowly.";
}
