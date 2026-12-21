/*
 * Nuts & Bolts service worker: a cache for product images only.
 *
 * Catalogue thumbnails are mirrored onto this site at build time (`/img/…`); full-size images still
 * come from the image CDN, which is slow and answers with `Cache-Control: no-store`. This worker
 * serves both from Cache Storage first, stores new ones on the first download, refreshes entries
 * older than 30 days in the background and keeps at most MAX_ENTRIES images. Pages, scripts and API
 * calls are not touched. The CDN allows CORS, so responses are readable (not opaque).
 */
const CACHE = "nb-images-v1";
const MAX_ENTRIES = 600;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const STAMP = "x-nb-cached-at";
const TRIM_EVERY = 25;
let putsSinceTrim = 0;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith("nb-images-") && name !== CACHE)
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

// Product images on the CDN, and their copies mirrored onto this site (`/img/product-images/…`).
const isProductImage = (url) =>
  (url.hostname === "cdn.dummyjson.com" && url.pathname.startsWith("/product-images/")) ||
  (url.origin === self.location.origin && url.pathname.includes("/img/product-images/"));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !isProductImage(new URL(request.url))) return;
  event.respondWith(cacheFirst(request, event));
});

async function cacheFirst(request, event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request.url);
  if (cached) {
    const age = Date.now() - Number(cached.headers.get(STAMP) || 0);
    if (age > MAX_AGE_MS) event.waitUntil(download(cache, request.url, event).catch(() => {}));
    return cached;
  }
  try {
    return await download(cache, request.url, event);
  } catch {
    // Offline or CORS failure: let the browser try the original request.
    return fetch(request);
  }
}

async function download(cache, url, event) {
  const response = await fetch(url, { mode: "cors", credentials: "omit" });
  // Store images only: a static host may answer a missing mirrored file with the HTML app shell.
  const isImage = (response.headers.get("content-type") || "").startsWith("image/");
  if (response.ok && isImage) {
    const headers = new Headers(response.headers);
    headers.set(STAMP, String(Date.now()));
    const body = await response.clone().blob();
    event.waitUntil(
      cache
        .put(url, new Response(body, { status: response.status, headers }))
        .then(() => trim(cache))
        .catch(() => {})
    );
  }
  return response;
}

async function trim(cache) {
  putsSinceTrim += 1;
  if (putsSinceTrim < TRIM_EVERY) return;
  putsSinceTrim = 0;
  const keys = await cache.keys();
  // Cache Storage keeps insertion order, so the first keys are the oldest entries.
  await Promise.all(keys.slice(0, Math.max(keys.length - MAX_ENTRIES, 0)).map((key) => cache.delete(key)));
}
