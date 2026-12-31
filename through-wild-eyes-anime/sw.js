const CACHE='twe-anime-study-v5-input2';
const ITEMS=['./','./index.html','./game.js','./art.js','./cockatoo-art.js','../parramatta-park-v3/js/vendor/three-bundle.min.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ITEMS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('twe-anime-study-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url),scope=new URL(self.registration.scope);
 if(event.request.method!=='GET'||url.origin!==scope.origin)return;
 if(event.request.mode==='navigate'&&url.pathname.startsWith(scope.pathname)){
 event.respondWith(fetch(event.request).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;
 }
 if(ITEMS.some(p=>new URL(p,scope).pathname===url.pathname))event.respondWith(caches.open(CACHE).then(async c=>(await c.match(event.request,{ignoreSearch:true}))||fetch(event.request)));
});
