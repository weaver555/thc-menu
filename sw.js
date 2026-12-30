const SW_VERSION = "2026-12-30-03";
const CACHE_NAME = `thc-menu-${SW_VERSION}`;
const SCOPE_PREFIX = "/thc-menu/";

const PRECACHE_URLS = [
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
      .then((cache) => cache.addAll(PRECACHE_URLS))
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

function isHtmlOrVersionRequest(request, url) {
  const accept = request.headers.get("accept") || "";
  return (
    request.mode === "navigate" ||
    accept.includes("text/html") ||
    url.pathname === "/thc-menu/version.json" ||
    url.pathname === "/thc-menu/sw.js"
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PREFIX)) return;

  // Network-first for HTML, version.json, and sw.js so updates are detected reliably
  if (isHtmlOrVersionRequest(request, url)) {
    event.respondWith(
      fetch(new Request(request, { cache: "no-store" }))
        .then((response) => {
          if (response && response.ok && url.pathname !== "/thc-menu/sw.js") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("/thc-menu/index.html")))
    );
    return;
  }

  // Stale-while-revalidate for manifests, icons, and QR assets
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
