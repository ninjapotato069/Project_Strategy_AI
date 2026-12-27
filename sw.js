// Offline support and version updates.
// Shell: precached per version and served from that version's cache, so a running app never mixes old and new files.
// A new version installs in the background and waits until the app asks it to take over (the "Update" button).
// Data (library, feed, version.json): network first, cached copy when offline. Progress (localStorage) is never touched.
const VERSION = "1.5.0"; // stamped from version.json at deploy (scripts/stamp_sw.py)
const BUILD = "dev"; // stamped with a hash of the shell files at deploy
const PREFIX = "psai-";
const SHELL_CACHE = `${PREFIX}shell-${VERSION}-${BUILD}`;
const DATA_CACHE = `${PREFIX}data`;
const SHELL = [
  "./", "index.html", "css/app.css", "js/app.js", "js/core.js", "js/gen.js", "js/store.js", "js/update.js", "js/vault.js", "js/speak.js",
  "js/gym.js", "js/mentalist.js", "js/plan.js", "js/home.js", "js/mock.js", "js/dictate.js",
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "fonts/ibm-plex-sans-latin-400-normal.woff2", "fonts/ibm-plex-sans-latin-500-normal.woff2",
  "fonts/ibm-plex-sans-latin-600-normal.woff2", "fonts/ibm-plex-sans-latin-700-normal.woff2",
  "fonts/ibm-plex-sans-latin-ext-400-normal.woff2", "fonts/ibm-plex-sans-latin-ext-600-normal.woff2",
  "fonts/ibm-plex-sans-greek-400-normal.woff2", "fonts/ibm-plex-mono-latin-400-normal.woff2",
  "fonts/kalam-latin-700-normal.woff2",
];
const SHELL_URLS = new Set(SHELL.map((u) => new URL(u, self.location).href));

self.addEventListener("install", (e) => {
  // cache: "reload" skips the HTTP cache, so a new version never precaches stale files
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      // delete only our own old caches: other apps share this github.io origin
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== SHELL_CACHE && k !== DATA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (e) => {
  const type = e.data && e.data.type;
  if (type === "SKIP_WAITING") self.skipWaiting();
  else if (type === "VERSION" && e.ports[0]) e.ports[0].postMessage({ version: VERSION, build: BUILD });
});

const isData = (url) => url.pathname.includes("/data/") || url.pathname.endsWith("/version.json");

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const bare = url.origin + url.pathname;

  if (isData(url)) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(DATA_CACHE).then((c) => c.put(bare, copy)); }
          return res;
        })
        .catch(() => caches.open(DATA_CACHE).then((c) => c.match(bare, { ignoreVary: true })).then((hit) => hit || Response.error())),
    );
    return;
  }
  if (SHELL_URLS.has(bare)) {
    e.respondWith(caches.open(SHELL_CACHE).then((c) => c.match(bare, { ignoreVary: true })).then((hit) => hit || fetch(req)));
  }
  // anything else (README images, the APK download) goes straight to the network
});
