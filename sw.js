const CACHE_NAME = "clipnova-monitor-v6-3";
const SHELL_ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // Jamás cachear llamadas a la API de GitHub ni a raw.githubusercontent.com
  if (url.hostname === "api.github.com" || url.hostname === "raw.githubusercontent.com") {
    return;
  }
  // data.json local siempre network-first con fallback offline
  if (url.pathname.endsWith("data.json") || url.pathname.endsWith("/api/mobile/dashboard")) {
    event.respondWith(
      fetch(event.request, { cache: "no-store" })
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put("./data.json", clone));
          return res;
        })
        .catch(() => caches.match("./data.json"))
    );
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
