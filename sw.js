// Keeps a copy of the app's own files so it opens quickly, even with a weak connection.
// The offline copy of the books is not kept here: see src/store.ts.
const VERSION = "1798635149479";
const CACHE = "desk-" + VERSION;
const FILES = ["./", "styles.css?v=" + VERSION, "config.js?v=" + VERSION, "main.js?v=" + VERSION,
  "manifest.webmanifest", "icon-180.png?3", "icon-192.png?3", "icon-512.png?3"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("desk-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// The saved files are used at once, so a weak connection never delays opening.
// A new version is fetched in the background and used the next time the app is opened.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const page = request.mode === "navigate";
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(page ? "./" : request))
    .then((saved) => saved || fetch(request)));
});
