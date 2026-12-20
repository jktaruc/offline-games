const version="e0d0598581a095-input2",files=["../ipad/compat.js","./assets/fredoka-latin-wght-normal-DM6njrJ3.woff2","./assets/index-DeoEd6lf.css","./assets/index-GeGJNImk.js","./assets/nunito-latin-wght-normal-BzFMHfZw.woff2","./assets/puzzle-Bff-EBJP.js","./assets/three-CNr1tAUx.js","./buddy.svg","./icon-180.png","./icon-192.png","./icon-512.png","./index.html","./islands.svg","./licenses/MPL-2.0.txt","./licenses/cubing.txt","./licenses/dependencies.md","./licenses/fredoka.txt","./licenses/nunito.txt","./manifest.webmanifest"];
// Let a new worker wait until all old clients close. Never delete another game's cache.
const prefix = 'ronin-cube-quest-' + self.registration.scope + '-'
const cacheName = prefix + version
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(files.map((url) => new Request(url, { cache: 'reload' })))),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || (!req.url.startsWith(self.registration.scope) && req.url !== new URL('../ipad/compat.js', self.location).href)) return
  const key = req.mode === 'navigate' ? './index.html' : req
  event.respondWith(
    caches
      .open(cacheName)
      .then(
        async (cache) =>
          (await cache.match(key, { ignoreSearch: true, ignoreVary: true })) || fetch(req),
      ),
  )
})
