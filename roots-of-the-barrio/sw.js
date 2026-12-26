const CACHE='roots-barrio-v1-028-homecoming-input2';
const FILES=['./','./index.html','./style.css','./game.js','./manifest.webmanifest','./icon.png','./art/barrio.png','./art/barrio.js','./art/lane.png','./art/ground.png','./art/frames.js','./lane.js','./garden.js','./river.js','./fisherman.js','./parol.js','./sightings.js','./diwata.js','./environment.js','./fieldbook.js','./seedporch.js','./tindahan.js','./lugaw.js','./workshop.js','./residents.js','./kitchen.js','./bayanihan.js','./livelihood.js','./village.js'];
const scope=new URL(self.registration.scope);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(new URL(f,scope),{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('roots-barrio-v1-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  // Keep documents, code and sprites from the same install while a new worker waits.
  // Query strings (including Pages commit links) use the same offline files.
  if(!FILES.some(file=>new URL(file,scope).pathname===url.pathname))return;
  e.respondWith(caches.open(CACHE).then(async cache=>
    (await cache.match(e.request,{ignoreSearch:true}))||fetch(e.request)
  ));
});

// Only the player's explicit, saved menu action activates a waiting build.
// Other open game tabs and embeds keep using their own installed files.
self.addEventListener('message',event=>{
 if(event.data!=='barrio-install'||!event.source?.url?.startsWith(scope.href))return;
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  if(windows.some(c=>c.id!==event.source.id&&c.url.startsWith(scope.href))){
   event.source.postMessage('barrio-busy');return;
  }
  await self.skipWaiting();
 })());
});
