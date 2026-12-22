self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(files.map(name=>new Request(name,{cache:'reload'}))))))
self.addEventListener('message',e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting())})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k.startsWith('ronin-scent-preview-')&&k!==CACHE).map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const req=event.request
  const url=new URL(req.url)
  if(req.method!=='GET'||!url.href.startsWith(self.registration.scope))return
  const name=url.pathname.slice(new URL(self.registration.scope).pathname.length)
  if(!name||name==='index.html'){
    event.respondWith((async()=>{
      try{
        const live=await fetch(req,{cache:'no-cache'})
        if(live.ok)return live
      }catch{}
      const cache=await caches.open(CACHE)
      return await cache.match('index.html')||Response.error()
    })())
  }else if(files.includes(name)){
    event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(req,{ignoreSearch:true}))||fetch(req)))
  }
})
