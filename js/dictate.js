// Speech to text in the browser, for answers given out loud. The Android app and some browsers don't offer it:
// there, the keyboard's own microphone does the job.

const Recogniser = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition || null;
export const canDictate = () => !!Recogniser();
const DENIED = ["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"];

/**
 * Listen until stop() is called. before: text already in the box. onText(all) gets that text plus everything heard so far.
 * onEnd(failed) is called once, when it stops or can't run. Returns { stop } or null if dictation isn't available.
 */
export function dictate({ before = "", lang = "en-IN", onText, onEnd }) {
  const R = Recogniser();
  let rec = null;
  try { rec = R ? new R() : null; } catch { rec = null; }
  if (!rec) return null;
  let base = before.trim() ? before.trim() + " " : "", fin = "", on = true;
  const end = (failed) => {
    if (!on) return;
    on = false;
    try { rec.stop(); } catch { /* already stopped */ }
    onEnd?.(failed);
  };
  rec.lang = lang;
  rec.continuous = true;
  rec.interimResults = true;
  rec.onresult = (ev) => {
    if (!on) return;
    let interim = "";
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      if (r.isFinal) fin += r[0].transcript.trim() + " ";
      else interim += r[0].transcript;
    }
    onText((base + fin + interim).replace(/\s+/g, " ").trimStart());
  };
  rec.onerror = (ev) => { if (DENIED.includes(ev.error)) end(true); };
  rec.onend = () => { // Chrome stops listening after a pause: keep what it heard and listen again until you stop
    if (!on) return;
    base = (base + fin).replace(/\s+/g, " ");
    fin = "";
    try { rec.start(); } catch { end(false); }
  };
  try { rec.start(); } catch { on = false; return null; }
  return { stop: () => end(false) };
}
