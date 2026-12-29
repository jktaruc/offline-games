// Control only this game's pages. Never write into the explorer's cache.
const name = "through-wild-eyes-18-input2";
const park = "../parramatta-park-v2/";
const core = [
  "./",
  "eyes.webp",
  "flight.css",
  "../wild-parramatta-park/barlow.ttf",
  "startup.js",
  "game.js",
  "habitat.js",
  "coat.js",
  "wildlife.webp",
  "cockatoo.js",
  "flying-fox.js",
  "duck.js",
  "river.js",
  "waterways.js",
  "motion.js",
  "species.js",
  "adventures.js",
  "progression.js",
  "survival.js",
  "family.js",
  "flock.js",
  "simulation.js",
  "foraging.js",
  "ecosystem.js",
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
  "canopy",
  "roof_slates_02_nor",
  "brick_wall_005_nor",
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
        if (/^through-wild-eyes-[0-9]+(?:-(?:input[0-9]+|touch1))?$/.test(k) && k !== name)
          await caches.delete(k);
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
    // Review images and videos must open directly even after an offline install.
    r.url.startsWith(root + "docs/") ||
    (!r.url.startsWith(root) &&
      !r.url.startsWith(new URL(park, root).href) &&
      r.url !== new URL("../wild-parramatta-park/barlow.ttf", root).href)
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
