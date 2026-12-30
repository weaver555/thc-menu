const CACHE_NAME = "thc-menu-2026-12-30-03";
const BUILD_ID = "2026-12-30-anim-v3";
const SCOPE_PREFIX = "/thc-menu/";

const CORE_ASSETS = [
  "/thc-menu/",
  "/thc-menu/index.html",
  "/thc-menu/version.json",
  "/thc-menu/manifest.json",
  "/thc-menu/manifest-cashier.json",
  "/thc-menu/manifest-rider.json",
  "/thc-menu/manifest-manager.json",
  "/thc-menu/icon-192.png",
  "/thc-menu/maribank-qr.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .catch(() => Promise.resolve())
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("thc-menu-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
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
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always bypass cache for version checks and HTML navigations so updates surface fast
  if (
    url.pathname.endsWith("/version.json") ||
    request.mode === "navigate" ||
    url.pathname === SCOPE_PREFIX ||
    url.pathname.endsWith("/index.html")
  ) {
    event.respondWith(
      fetch(request, { cache: "no-store" }).catch(() =>
        caches.match("/thc-menu/index.html")
      )
    );
    return;
  }

  // Network-first for same-origin /thc-menu/ assets with cache fallback
  if (url.pathname.startsWith(SCOPE_PREFIX)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
  }
});
