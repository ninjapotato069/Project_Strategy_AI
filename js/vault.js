// Sealing thoughts on this device before they leave it (AES-256-GCM via WebCrypto).
// The key is made here and is only ever copied into the repository's THOUGHTS_KEY secret; the public repository
// and the published site only see sealed text. Must match scripts/thoughts.py.
const PREFIX = "psai1"; // token version, also the AES-GCM associated data
const te = new TextEncoder();
const td = new TextDecoder();
const subtle = () => globalThis.crypto?.subtle;

export const supported = () => !!subtle() && typeof globalThis.crypto.getRandomValues === "function";

export function b64u(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unb64u(text) {
  const t = String(text ?? "").trim();
  if (!/^[A-Za-z0-9_-]*$/.test(t)) throw new Error("not base64url");
  const s = t.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(s + "===".slice((s.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** The 32-byte key from its 43-character text form; throws if it isn't one. */
export function parseKey(text) {
  let raw;
  try { raw = unb64u(text); } catch { raw = null; }
  if (!raw || raw.length !== 32) throw new Error("A key is 43 letters, digits, - and _");
  return raw;
}

export const newKey = () => b64u(globalThis.crypto.getRandomValues(new Uint8Array(32)));
export const newId = () => b64u(globalThis.crypto.getRandomValues(new Uint8Array(9)));

async function sha256(label, raw) {
  const l = te.encode(label);
  const buf = new Uint8Array(l.length + raw.length);
  buf.set(l, 0);
  buf.set(raw, l.length);
  return new Uint8Array(await subtle().digest("SHA-256", buf));
}

/** A 16-hex-digit fingerprint of the key: the refresh publishes it so the app can check the repo has the same key. */
export async function kcv(keyText) {
  const h = await sha256("psai-thoughts-check:", parseKey(keyText));
  return [...h.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function aesKey(keyText) {
  const k = await sha256("psai-thoughts-enc:", parseKey(keyText));
  return subtle().importKey("raw", k, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export async function seal(keyText, obj) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle().encrypt({ name: "AES-GCM", iv, additionalData: te.encode(PREFIX) }, await aesKey(keyText), te.encode(JSON.stringify(obj)));
  return `${PREFIX}.${b64u(iv)}.${b64u(new Uint8Array(ct))}`;
}

/** Open a sealed token; throws on a wrong key or damaged text. */
export async function open(keyText, token) {
  const parts = String(token ?? "").trim().split(".");
  if (parts.length !== 3 || parts[0] !== PREFIX) throw new Error("not a sealed thought");
  const iv = unb64u(parts[1]);
  if (iv.length !== 12) throw new Error("bad nonce");
  const pt = await subtle().decrypt({ name: "AES-GCM", iv, additionalData: te.encode(PREFIX) }, await aesKey(keyText), unb64u(parts[2]));
  return JSON.parse(td.decode(pt));
}
