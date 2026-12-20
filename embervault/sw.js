const home=self.registration.scope
self.oninstall=e=>e.waitUntil(caches.open('embervault-v1-input2').then(c=>c.add(home)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{if(e.request.mode==='navigate')e.respondWith(caches.open('embervault-v1-input2').then(async c=>{try{const res=await fetch(e.request);if(res.ok){await c.put(home,res.clone());return res}}catch{}return await c.match(home)||Response.error()}))}
