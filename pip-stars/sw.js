const version='pip-stars-v1-touch1'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['./','index.html','../bloomwater/icon.png'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET')e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
})
