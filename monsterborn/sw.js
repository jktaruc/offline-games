const PREFIX = 'offline-games-monsterborn-'
const VERSION = PREFIX + 'b69c2460f17231'
const HOME = self.registration.scope
const STATIC = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'].map(name => HOME + name)
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION)
    await cache.addAll([HOME, ...STATIC].map(url => new Request(url, {cache: 'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = url.hash = ''
  const game = url.href === HOME || url.href === HOME + 'index.html'
  if (!game && !STATIC.includes(url.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(VERSION)
    const key = game ? HOME : url.href
    const saved = await cache.match(key)
    if (saved) return saved
    const response = await fetch(event.request)
    if (response.ok && !response.redirected) {
      try { await cache.put(key, response.clone()) } catch {}
    }
    return response
  })())
})
