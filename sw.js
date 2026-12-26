const CACHE = "iphysic-shell-v24";
const FILES = [
  "./",
  "./index.html",
  "./circuit.html",
  "./electrostatics.html",
  "./magnetism.html?v=4",
  "./optics.html",
  "./mechanics.html",
  "./springs.html",
  "./waves.html",
  "./eclipse.html",
  "./thermodynamics.html",
  "./solar.html",
  "./magnet-lab.html",
  "./404.html",
  "./physics-labs.js?v=2",
  "./labs-new.js?v=1",
  "./optics-lab.js?v=1",
  "./teacher-mode.js?v=1",
  "./reveal.js?v=1",
  "./app.css?v=16",
  "./labs.css?v=1",
  "./app.js?v=14",
  "./manifest.webmanifest",
  "./assets/images/atom.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith("/sw.js")) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: "no-store" });
      if (response?.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === "navigate") return caches.match("./index.html");
      throw error;
    }
  })());
});
