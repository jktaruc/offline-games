const version='bloomwater-v1-input2'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['./','index.html','compare.html','scene.js','enhanced.jpg','original.jpg','sunset.jpg','icon.png'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
})
