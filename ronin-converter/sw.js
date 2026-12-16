const cacheName = 'ronin-converter-v2'
self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(['./','index.html','link.html','Link.glb','../bloomwater/icon.png'])).then(()=>self.skipWaiting())
))
self.addEventListener('activate', event => event.waitUntil(caches.delete('ronin-converter-v1').then(()=>self.clients.claim())))
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.location.origin+'/')) return
  event.respondWith(caches.open(cacheName).then(async cache => await cache.match(event.request,{ignoreSearch:true}) || fetch(event.request)))
})
