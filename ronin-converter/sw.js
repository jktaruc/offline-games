const cacheName = 'ronin-converter-v3-input2'
self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(["./","index.html","skill.html","link.html","Link-Skill.glb","Link.glb","../bloomwater/icon.png"])).then(()=>self.skipWaiting())
))
self.addEventListener('activate', event => event.waitUntil(caches.delete('ronin-converter-v2').then(()=>self.clients.claim())))
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.location.origin+'/')) return
  event.respondWith(caches.open(cacheName).then(async cache => await cache.match(event.request,{ignoreSearch:true}) || fetch(event.request)))
})
