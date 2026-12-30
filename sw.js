// build: 2026-12-30-01  <-- bump on every small release
const APP_VERSION = "thc-menu-2026-12-30-01";
const CACHE_NAME = `thc-portals-${APP_VERSION}`;

const CORE_ASSETS = [
  "/thc-menu/",
  "/thc-menu/index.html",
  "/thc-menu/version.json",
  "/thc-menu/icon-192.png",
  "/thc-menu/manifest.json",
  "/thc-menu/manifest-cashier.json",
  "/thc-menu/manifest-manager.json",
  "/thc-menu/manifest-rider.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith("thc-portals-") && k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith("/version.json")) {
    event.respondWith(
      fetch(event.request, { cache: "no-store" }).catch(() => caches.match(event.request))
    );
    return;
  }

  if (event.request.mode === "navigate" || url.pathname.endsWith(".html")) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match("/thc-menu/index.html"))
    );
  }
});
