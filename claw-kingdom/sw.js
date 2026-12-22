const CACHE = "claw-kingdom-b58f4e3686f125-input2";
const files = ["index.html","manifest.webmanifest","assets/arcade-D6XxylFu.webp","assets/fredoka-latin-600-normal-C4zohCW5.woff2","assets/fredoka-latin-600-normal-CcrEjrB4.woff","assets/lilita-one-latin-400-normal-87r-Z-Re.woff2","assets/lilita-one-latin-400-normal-DXkechA3.woff","assets/play-C7Aj1Yb1.css","assets/play-EH02e4KU.js","art/bear.webp","art/capybara.webp","art/cat.webp","art/dog.webp","art/dragon.webp","art/fox.webp","art/frog.webp","art/icon-192.png","art/icon-512.png","art/panda.webp","art/penguin.webp","art/plush.glb","art/rabbit.webp"];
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
