// Saves the whole app on the phone at the first visit. After that it opens with no signal.
const V = "reliefsync-app-4", FILES = ["./", "./index.html", "./style.css", "./app.js", "./core.js", "./lock.js", "../test-code/engine.js", "./lib/qrcode.js", "./lib/jsQR.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("reliefsync-app-") && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => { if (e.request.method === "GET") e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))); });
