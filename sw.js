const CACHE_NAME = "thc-pwa-v1";
const STATIC_ASSETS = [
  "/thc-menu/",
  "/thc-menu/manifest.json",
  "/thc-menu/icon-192.png",
  "/thc-menu/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Always go straight to the network for Supabase, live orders, storage images, and map tiles
  if (
    url.hostname.includes("supabase.co") ||
    url.hostname.includes("openstreetmap.org") ||
    url.hostname.includes("unpkg.com") ||
    url.hostname.includes("jsdelivr.net") ||
    url.hostname.includes("tailwindcss.com")
  ) {
    return;
  }

  // Network-first for HTML so phones never get stuck on an old version
  if (req.mode === "navigate" || req.headers.get("accept")?.includes("text/html")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match("/thc-menu/")))
    );
    return;
  }

  // Cache-first with network fallback for icons and manifest
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
