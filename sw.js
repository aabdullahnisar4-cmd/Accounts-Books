// Keeps a copy of the app's own files so it opens quickly, even with a weak connection.
// Your accounts are never stored here: they always come from the database.
const VERSION = "1798331987402";
const CACHE = "desk-" + VERSION;
const FILES = ["./", "styles.css?v=" + VERSION, "config.js?v=" + VERSION, "main.js?v=" + VERSION,
  "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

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

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const page = request.mode === "navigate";
  const saved = async () => (await caches.open(CACHE)).match(page ? "./" : request);
  // Newest version from the internet first; the saved copy if that fails or takes too long
  const fresh = fetch(request.url, { cache: "no-cache" }).then((response) => {
    if (!response.ok) throw new Error(response.status);
    return response;
  });
  const slow = new Promise((done) => setTimeout(done, 4000)).then(saved);
  event.respondWith(Promise.race([fresh, slow.then((copy) => copy || fresh)])
    .catch(async () => (await saved()) || Response.error()));
});
