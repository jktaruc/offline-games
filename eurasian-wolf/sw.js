const name="eurasian-wolf-v1-input2";
self.addEventListener("install",e=>e.waitUntil(caches.open(name).then(c=>c.addAll(["./","index.html","Wolf.glb","source.jpg"])).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
 if(e.request.method==="GET" && e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(name).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
});
