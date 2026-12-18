const prefix = "parramatta-v2-",
  cacheName = prefix + "2";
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
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(core))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
      const c = await caches.open(cacheName);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const warm = (url) => c.add(new Request(url, { signal: ctrl.signal }));
      await Promise.allSettled([
        warm("cover.jpg"),
        ...[
          "asphalt_02",
          "bark_bluegum",
          "bark_bluegum_nor",
          "brick_wall_005",
          "brick_wall_005_nor",
          "grass_ground",
          "roof_slates_02",
          "roof_slates_02_nor",
          "sandy_gravel",
        ].map((id) => warm("materials/" + id + ".jpg")),
      ]);
      clearTimeout(timer);
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  const key = req.mode === "navigate" ? self.registration.scope : req.url;
  e.respondWith(
    (async () => {
      const c = await caches.open(cacheName),
        hit = await c.match(key);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) await c.put(key, res.clone()).catch(() => {});
      return res;
    })(),
  );
});
