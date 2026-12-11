const CACHE_NAME = "iphysic-shell-v10";
const APP_SHELL = ["./", "./index.html", "./assets/css/style.css?v=8", "./assets/css/mobile.css?v=2", "./assets/js/app.js?v=3", "./assets/js/pwa-update.js?v=1", "./assets/images/atom.svg", "./manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      // One-time migration: the previous app had no update UI to activate this release.
      .then(() => CACHE_NAME === "iphysic-shell-v4" ? self.skipWaiting() : undefined)
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith("iphysic-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(request).then((cached) => {
    if (cached) return cached;
    return fetch(request).then((response) => {
      if (response.ok && response.type === "basic") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(() => caches.match("./index.html"));
  }));
});
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
