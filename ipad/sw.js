const prefix = 'roninlab-ipad-'
const version = prefix + '4'
const files = ['./', 'glade.webp', 'royal.png', '../crayon-corner/icon-180.png',
  '../through-wild-eyes/eyes.webp',
  '../through-wild-eyes/docs/benchmark/duck-swim.jpg',
  '../little-doctor/icon-180.png', '../tideborn/icon-180.png',
  '../cube-quest/icon-180.png',
  '../sunny-isle/icon-180.png',
  '../detective-pip/icon-180.png',
  '../jeepney/icon-180.png',
  '../pandesal/icon-180.png',
  '../bubble-reef/icon-180.png',
  '../sari-sari/icon-180.png',
  '../skyfold/icon-180.png']
const urls = new Set(files.map(file => new URL(file, self.location).href))

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(version)
  await cache.addAll(files)
  await self.skipWaiting()
})()))

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== version) await caches.delete(key)
  }
  await self.clients.claim()
})()))

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (url.pathname.endsWith('/index.html')) url.pathname = url.pathname.slice(0, -10)
  url.search = ''
  if (event.request.method !== 'GET' || !urls.has(url.href)) return
  event.respondWith(fetch(event.request).catch(async () => (await caches.open(version)).match(url.href)))
})
