// Control only this game's pages. Never write into the explorer's cache.
const name = "wild-parramatta-2-touch1";
const park = "../parramatta-park-v2/";
const core = [
  "./",
  "sky.webp",
  "flight.css",
  "barlow.ttf",
  "game.js",
  "habitat.js",
  "cockatoo.js",
  "motion.js",
  "trail.js",
  ...[
    "park.json",
    "outlines.json",
    "terrain.bin",
    "relief.bin",
    "profiles.json",
    "groves.json",
    "context.bin",
    "three.min.js",
    "landscape.js",
    "vegetation.js",
    "heritage.js",
  ].map((p) => park + p),
];
const maps = [
  "grass_ground",
  "sandy_gravel",
  "asphalt_01",
  "plastered_wall_02",
  "brick_wall_005",
  "roof_slates_02",
  "bark_bluegum",
  "canopy-small",
  "canopy-lite",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll(core.map((url) => new Request(url, { cache: "reload" })));
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("wild-parramatta-") && k !== name) await caches.delete(k);
      await self.clients.claim();
      const cache = await caches.open(name);
      const ctrl = new AbortController(),
        timer = setTimeout(() => ctrl.abort(), 11000);
      await Promise.allSettled(
        maps.map((m) =>
          cache.add(new Request(park + "materials/" + m + ".webp", { signal: ctrl.signal })),
        ),
      );
      clearTimeout(timer);
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const r = e.request,
    root = self.registration.scope;
  if (
    r.method !== "GET" ||
    (!r.url.startsWith(root) && !r.url.startsWith(new URL(park, root).href))
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(name);
      const key = r.mode === "navigate" && r.url.startsWith(root) ? root : r.url;
      const hit = await c.match(key);
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok && r.url.includes("/materials/")) await c.put(key, res.clone()).catch(() => {});
      return res;
    })(),
  );
});
