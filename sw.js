/* Break-a-Fast app: lets the site be installed on phones and still open when the signal is weak.
   Always tries the network first (so prices and pages are never out of date) and only falls
   back to the last saved copy when offline. Orders and payments always go to the live server. */
const CACHE = "baf-app-v1";
const START = ["/", "/index.html", "/menu.html", "/track.html", "/assets/img/app/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(START)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;   // order server, WhatsApp, fonts: untouched
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok && res.type === "basic") { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === "navigate" }).then((hit) => hit ||
      (req.mode === "navigate" ? caches.match("/index.html") : Response.error())))
  );
});
