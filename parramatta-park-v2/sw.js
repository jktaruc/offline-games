const prefix = "parramatta-v2-",
  cacheName = prefix + "3-touch1";
const core = [
  "./",
  "walk.css",
  "start.js",
  "three.min.js",
  "explorer.js",
  "heritage.js",
  "landscape.js",
  "park.json",
  "outlines.json",
  "terrain.bin",
  "relief.bin",
  "groves.json",
  "profiles.json",
  "context.bin",
  "vegetation.js",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(core.map((path) => new Request(path, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
      await self.clients.claim();
      const c = await caches.open(cacheName);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const warm = (url) => c.add(new Request(url, { signal: ctrl.signal }));
      await Promise.allSettled([
        warm("cover.jpg"),
        ...[
          "asphalt_01",
          "canopy-lite",
          "canopy-small",
          "plastered_wall_02",
          "bark_bluegum",
          "brick_wall_005",
          "grass_ground",
          "roof_slates_02",
          "sandy_gravel",
        ].map((id) => warm("materials/" + id + ".webp")),
      ]);
      clearTimeout(timer);
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  const key = req.mode === "navigate" ? self.registration.scope : req.url;
  e.respondWith(
    (async () => {
      const c = await caches.open(cacheName),
        hit = await c.match(key);
      if (hit) return hit;
      if (key.endsWith("/materials/canopy.webp") && !self.navigator.onLine) {
        const lite = await c.match("materials/canopy-lite.webp");
        if (lite) return lite;
      }
      const res = await fetch(req);
      if (res.ok) await c.put(key, res.clone()).catch(() => {});
      return res;
    })(),
  );
});
