const CACHE_NAME = "onlinepark-calculator-v2-final-01";

const HOME = new URL(
  "./index.html",
  self.registration.scope
).href;

const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache =>
        cache.addAll(
          FILES.map(file =>
            new Request(file, {
              cache: "reload"
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith("onlinepark-calculator-") &&
              key !== CACHE_NAME
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  if (
    new URL(request.url).origin !==
    self.location.origin
  ) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(request, {
          cache: "no-store"
        });

        if (response.ok) {
          await cache.put(
            request,
            response.clone()
          );

          if (request.mode === "navigate") {
            await cache.put(
              HOME,
              response.clone()
            );
          }
        }

        return response;

      } catch (error) {
        const cached = await cache.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          const home = await cache.match(HOME);

          if (home) return home;
        }

        return new Response("Offline", {
          status: 503
        });
      }
    })()
  );
});
