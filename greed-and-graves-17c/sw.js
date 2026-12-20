// Cache only the single-file game. Never intercept other Offline Games titles.
const cacheName = 'ronin-greed-and-graves-17c-v1-touch1'
const root = new URL('./', self.location.href)
const game = new URL('index.html', root).href
async function refresh(request) {
  const response = await fetch(request, { cache: 'no-cache' })
  if (response.ok && !response.redirected && response.headers.get('content-type')?.includes('text/html')) {
    try {
      const cache = await caches.open(cacheName)
      await cache.put(game, response.clone())
    } catch { /* Play online if storage is full. */ }
  }
  return response
}
self.addEventListener('install', event => {
  event.waitUntil(refresh(game).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.mode !== 'navigate' || url.origin !== root.origin ||
      ![root.pathname, root.pathname + 'index.html'].includes(url.pathname)) return
  event.respondWith(refresh(event.request).catch(async () =>
    (await caches.open(cacheName)).match(game)))
})
