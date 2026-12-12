const prefix='party-trial-', key=prefix+'da4c3745608f'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html'].map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match('./'))))}
