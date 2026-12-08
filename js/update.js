// Version updates. The service worker installs a new version in the background and it waits until you tap
// "Update", so nothing changes mid-session. Inside the Android app, it also checks for a newer APK.
import { cmpVer } from "./core.js";
import * as St from "./store.js";

const U = { reg: null, ready: false, current: null, latest: null, checkedAt: 0, applying: false, sw: false };
const subs = new Set();
const emit = () => subs.forEach((fn) => fn(U));
export const updates = () => U;
export const onUpdate = (fn) => subs.add(fn);

/** The Android app (see android/) injects window.PSAIAndroid; null in a browser. */
export function android() {
  const b = window.PSAIAndroid;
  if (!b) return null;
  try { return { code: Number(b.versionCode()) || 0, name: String(b.versionName()), bridge: b }; } catch { return null; }
}

const swAllowed = () => "serviceWorker" in navigator && (location.protocol === "https:"
  || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem("psai.sw") === "1"));

function askVersion(worker) {
  return new Promise((resolve) => {
    if (!worker) { resolve(null); return; }
    const ch = new MessageChannel();
    const t = setTimeout(() => resolve(null), 1500);
    ch.port1.onmessage = (e) => { clearTimeout(t); resolve(e.data); };
    worker.postMessage({ type: "VERSION" }, [ch.port2]);
  });
}

async function fetchLatest() {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
    if (r.ok) U.latest = await r.json();
  } catch { /* offline: keep what we had */ }
}

function waitInstalled(reg) {
  const w = reg.installing;
  if (!w) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => { if (w.state !== "installing") resolve(); };
    w.addEventListener("statechange", done);
    setTimeout(resolve, 10000);
  });
}

function markReady() {
  if (U.reg?.waiting && navigator.serviceWorker.controller) { U.ready = true; emit(); }
}

export async function initUpdates() {
  await fetchLatest();
  if (swAllowed()) {
    try {
      const reg = await navigator.serviceWorker.register("sw.js");
      U.reg = reg;
      U.sw = true;
      markReady();
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        w?.addEventListener("statechange", () => { if (w.state === "installed") markReady(); });
      });
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (U.applying) location.reload(); });
      U.current = await askVersion(navigator.serviceWorker.controller);
      // version.json is ahead of the running build: fetch the new worker now instead of at the next launch
      if (U.latest && U.current && cmpVer(U.latest.version, U.current.version) > 0 && !reg.waiting) reg.update().catch(() => {});
    } catch { /* unsupported or blocked */ }
  }
  U.checkedAt = Date.now();
  emit();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  setInterval(() => check(), 60 * 60 * 1000);
}

/** Look for a new version now (throttled to every 10 minutes unless forced). */
export async function check(force = false) {
  if (!force && Date.now() - U.checkedAt < 10 * 60 * 1000) return U;
  U.checkedAt = Date.now();
  await fetchLatest();
  if (U.reg) {
    try { await U.reg.update(); } catch { /* offline */ }
    await waitInstalled(U.reg);
    markReady();
  }
  emit();
  return U;
}

/** Switch to the waiting version: back up and save progress first, then reload into the new build. */
export function applyUpdate() {
  St.backup(`Before update to ${U.latest?.version || "a new version"}`);
  St.flush();
  const w = U.reg?.waiting;
  if (!w) { location.reload(); return; }
  U.applying = true;
  w.postMessage({ type: "SKIP_WAITING" });
  setTimeout(() => location.reload(), 4000); // fallback if controllerchange never fires
}

/** A newer APK than the one running, when inside the Android app. */
export function apkUpdate() {
  const a = android(), l = U.latest?.android;
  return a && l && Number(l.versionCode) > a.code ? l : null;
}
