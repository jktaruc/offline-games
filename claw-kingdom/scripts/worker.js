const CACHE = "claw-kingdom-REVISION-input2";
const files = ASSET_LIST;
const scope = self.registration.scope;
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          files.map((f) => new Request(new URL(f, scope), { cache: "reload" })),
        ),
      ),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("claw-kingdom-") && key !== CACHE)
          await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(scope)) return;
  const url = new URL(req.url);
  url.search = "";
  url.hash = "";
  const path = url.href.slice(scope.length);
  const entry = path === "" || path === "index.html";
  if (!entry && !files.includes(path)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // Keep navigation and dependencies on one revision while a worker waits.
      const hit = await cache.match(
        new URL(entry ? "index.html" : path, scope),
      );
      return hit || fetch(req);
    })(),
  );
});
