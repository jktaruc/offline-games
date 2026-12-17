const PREFIX = 'offline-games-monsterborn-'
const VERSION = PREFIX + 'phase12a-01'
const HOME = self.registration.scope
const STATIC = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'].map(name => HOME + name)

// Game code, art and sound are all in the document. A staggered Pages
// deployment must never populate a build cache with a different document.
async function fetchGame() {
  const response = await fetch(HOME, {cache: 'no-store'})
  if (!response.ok || response.redirected) throw Error('Missing game')
  const html = await response.clone().text()
  if (!html.includes('<meta name="monsterborn-build" content="' + VERSION.slice(PREFIX.length) + '">') ||
      !html.trimEnd().endsWith('</html>')) throw Error('Incomplete or mismatched build')
  return response
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetchGame()
    const names = await caches.keys()
    const cache = await caches.open(VERSION)
    await cache.addAll(STATIC.map(url => new Request(url, {cache: 'reload'})))
    await cache.put(HOME, response)
    // Old cache-first documents cannot signal acceptance. Retire only
    // those workers without navigating or touching a running campaign.
    const previous = names.filter(n => n.startsWith(PREFIX))
    if (previous.length && previous.every(n => /^(phase([1-9]|10|11)-|b69c2460f17231$)/.test(n.slice(PREFIX.length)))) {
      await self.skipWaiting()
    }
  })())
})
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting())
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
    if (!game) return await cache.match(url.href) || fetch(event.request)
    try {
      // Immutable within a version. Installation already cached this build.
      return await fetchGame()
    } catch {
      return await cache.match(HOME) || Response.error()
    }
  })())
})
