// Offline shell. Same-origin GETs: pages try the network first (fresh deploys), assets are cache-first and refreshed in the background.
// Requests to other origins (the Apps Script server) are never touched.
const CACHE = "piano-trainer-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./manifest.json", "./icon.png", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).then((res) => store(req, res)).catch(() => caches.match(req).then((r) => r || caches.match("./"))));
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => store(req, res)).catch(() => cached);
      return cached || network;
    }),
  );
});

function store(req, res) {
  if (res && res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
}
