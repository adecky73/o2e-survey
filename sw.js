/* Power & Oxygen Supply Survey – offline cache.
   Pages are fetched from the network when there is a connection (so a new version is used at once)
   and from the cache when there is none. The files for reading data plates (folder "ocr") are large:
   they are kept after their first use and then always taken from the cache. */
const CACHE = "o2e-v3";
const CORE = ["./", "index.html", "o2e-config.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.map(u => c.add(new Request(u, {cache:"reload"})).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith("o2e-")).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const timeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("timeout")), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== self.location.origin) return;   // GitHub API and others: never cached
  const put = res => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); } return res; };
  if (url.pathname.includes("/ocr/")) { e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(put))); return; }
  e.respondWith(timeout(fetch(req), 6000).then(put).catch(() => caches.match(req, {ignoreSearch:true}).then(hit => hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error()))));
});
