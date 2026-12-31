const CACHE = 'twe-riverflight-v1-input2';
const files = ['index.html','flight.css','flight.js','scene.js','gum.js','sound.js','river.webp','fox.webp',
  'cockatoo-art0.webp','cockatoo-art1.webp','cockatoo-art2.webp','cockatoo-art3.webp'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>
  cache.addAll(files.map(path=>new Request(path,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(key=>key.startsWith('twe-riverflight-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const c=await caches.open(CACHE);
    if(event.request.mode==='navigate'){
      try{const r=await fetch(event.request);if(r.ok)return r;}catch{}
      return c.match('index.html');
    }
    return (await c.match(event.request))||fetch(event.request);
  })());
});
