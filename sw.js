// Offline support. App shell: cache first, refreshed in the background.
// Data (library, feed): network first so new drops show up immediately.
const VERSION = "psai-v1";
const SHELL = [
  "./", "index.html", "css/app.css", "js/app.js", "js/core.js", "js/gen.js", "js/store.js",
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "fonts/ibm-plex-sans-latin-400-normal.woff2", "fonts/ibm-plex-sans-latin-500-normal.woff2",
  "fonts/ibm-plex-sans-latin-600-normal.woff2", "fonts/ibm-plex-sans-latin-700-normal.woff2",
  "fonts/ibm-plex-sans-latin-ext-400-normal.woff2", "fonts/ibm-plex-sans-latin-ext-600-normal.woff2",
  "fonts/ibm-plex-sans-greek-400-normal.woff2", "fonts/ibm-plex-mono-latin-400-normal.woff2",
  "fonts/kalam-latin-700-normal.woff2",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const bare = new Request(url.origin + url.pathname);

  if (url.pathname.includes("/data/")) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(bare, copy)); }
          return res;
        })
        .catch(() => caches.match(bare)),
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(bare, copy)); }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
