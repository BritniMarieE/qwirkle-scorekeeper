const CACHE_NAME = "qwirkle-scorekeeper-v2";

function getBasePath() {
  try {
    return new URL(self.registration.scope).pathname.replace(/\/$/, "");
  } catch {
    return "";
  }
}

self.addEventListener("install", (event) => {
  const base = getBasePath();
  const precache = [
    `${base}/`,
    `${base}/stats/`,
    `${base}/manifest.webmanifest`,
    `${base}/icons/icon-192.png`,
    `${base}/icons/icon-512.png`,
  ];
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(precache).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const base = getBasePath();

  // Navigation requests: network first, fall back to cached page or home
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match(`${base}/`);
        })
    );
    return;
  }

  // Static assets: cache first with background refresh
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
