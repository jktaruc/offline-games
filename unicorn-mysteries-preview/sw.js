const files=["./","./personalise.js","./credits.txt","./icon.png","./index.html","./manifest.webmanifest","./star.svg","./assets/index-c6930064fd01.js","./assets/index-C-VrR0Lh.css"],version="9f6d2d0f5f2c46-input2";
const prefix = 'shine:demo:production:' + self.registration.scope + ':',
  name = prefix + version
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(name)
      .then((cache) => cache.addAll(files.map((f) => new Request(f, { cache: 'reload' })))),
  ),
)
self.addEventListener('message', (e) => {
  if (e.data === 'activate') e.waitUntil(self.skipWaiting())
})
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method === 'GET' && r.url.startsWith(self.registration.scope))
    e.respondWith(
      caches
        .open(name)
        .then(async (c) => (await c.match(r, { ignoreSearch: true, ignoreVary: true })) || fetch(r)),
    )
})
