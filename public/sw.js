const CACHE_NAME = "royal-treats-static-v1";
const PRECACHE_URLS = [
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API calls, authenticated pages, or public token document routes.
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/quotation/") ||
    url.pathname.startsWith("/invoice/") ||
    url.pathname.startsWith("/receipt/")
  ) {
    return;
  }

  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest";

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
    return;
  }

  // Network-first for page navigations with a clean offline fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Royal Treats · Offline</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#FAF1DF;color:#2A181B;font-family:system-ui,-apple-system,sans-serif;padding:24px;}
    .card{max-width:380px;background:#FFFDF9;border:1px solid #DFC388;border-radius:14px;padding:24px;text-align:center;box-shadow:0 12px 30px rgba(42,24,27,.1);}
    h1{margin:0 0 8px;color:#550F1E;font-size:20px;}
    p{margin:0 0 16px;color:#6B5549;font-size:14px;line-height:1.5;}
    button{background:#550F1E;color:#FAF1DF;border:0;border-radius:8px;padding:10px 18px;font-size:14px;font-weight:600;cursor:pointer;}
  </style>
</head>
<body>
  <div class="card">
    <h1>Royal Treats</h1>
    <p>You appear to be offline. Reconnect to the internet to load live quotations, invoices, and billing records.</p>
    <button onclick="location.reload()">Try again</button>
  </div>
</body>
</html>`,
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
          ),
      ),
    );
  }
});
