const home=self.registration.scope;
const version="pagawa-demo-b0c38e41ca";
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const url=new URL(home);
  url.searchParams.set("preview","b0c38e41ca");
  const res=await fetch(url,{cache:"reload"});
  if(!res.ok||!(await res.clone().text()).includes("Redesign preview f6d20b6"))throw Error("Deployment pending");
  await (await caches.open(version)).put(home,res);
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith("pagawa-demo-")&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.mode!=="navigate"||![home,home+"index.html"].includes(u.origin+u.pathname))return;
  e.respondWith((async()=>{
    const cache=await caches.open(version);
    const saved=await cache.match(home);
    try{
      const response=await fetch(e.request,{cache:"no-cache",signal:AbortSignal.timeout(4500)});
      if(response.ok&&(await response.clone().text()).includes("Redesign preview f6d20b6")){
        await cache.put(home,response.clone());
        return response;
      }
      return saved||response;
    }catch{ return saved||Response.error(); }
  })());
});