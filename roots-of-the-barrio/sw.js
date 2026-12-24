const CACHE='roots-barrio-v1-001-input2';
const FILES=['./','./index.html','./style.css','./game.js','./manifest.webmanifest','./icon.png'];
const scope=new URL(self.registration.scope);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('roots-barrio-v1-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  const nav=e.request.mode==='navigate';
  e.respondWith(fetch(e.request).then(r=>{
    if(r.ok){const copy=r.clone();const write=caches.open(CACHE).then(c=>c.put(e.request,copy));e.waitUntil(write.catch(()=>{}))}
    return r
  }).catch(async()=>{
    const c=await caches.open(CACHE);
    return await c.match(e.request)|| (nav?await c.match('./index.html'):undefined) || Response.error();
  }));
});
