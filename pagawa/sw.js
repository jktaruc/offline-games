const home = self.registration.scope;
const cacheName = 'pagawa-demo-6a30809b';
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(home, {cache: 'reload'}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.mode !== 'navigate' || ![home, home+'index.html'].includes(url.origin+url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const saved = await cache.match(home);
    if (!saved) return fetch(event.request);
    try {
      const response = await fetch(event.request, {signal: AbortSignal.timeout(4000)});
      if (!response.ok) return saved;
      await cache.put(home, response.clone());
      return response;
    } catch { return saved; }
  })());
});
