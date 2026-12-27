const prefix='ronin-bush-guardians-v3-'+self.registration.scope+'-',version=prefix+'3.0.0-preview9-handover-input4';
const list=['./index.html','atlas.js','guardians.js','fauna.js','daylight.js','combat.js','living.css','grove.webp','range.webp','marsh.webp','vale.webp','scenery.js','season.css','rivals.css','rivals.js','rivalart.js','living.js','recruit.js','recruit.css','legacy.js','legacy.css','fusion.js','transfer.js','game.css','rise.css','missions.css','crossroads.js','crossroads.css','tiger.js','pathart.js','talents.js','talents.css','missions.js','trails.js','village.css','forms.js','land.js','fx.js','shadows.js','wild.js','controls.js','chronicle.js','village.js','pixel.js','relics.js','flora.js','arenas.js','critters.js','beasts.js','data.js','run.js','draw.js','treasure.js','ui.js','app.js','title.webp','camp.webp','portraits.webp','mark.svg','branch.svg','nunito.woff','icon.png','app.webmanifest','battle.mp3','boss.mp3'];
self.addEventListener('message',evt=>{if(evt.data==='activate')evt.waitUntil(self.skipWaiting())});
self.addEventListener('install',evt=>evt.waitUntil((async()=>{
 const c=await caches.open(version);
 await Promise.all(list.map(async path=>{
  const url=new URL(path,self.registration.scope),html=path.endsWith('index.html');
  const req=new Request(url,{cache:'reload',credentials:'same-origin'});
  // Serve a directory URL even on hosts that canonicalise /index.html to /.
  const res=await fetch(html?new Request(self.registration.scope,{cache:'reload',credentials:'same-origin'}):req);
  if(!res.ok||res.redirected||!path.endsWith('index.html')&&(res.headers.get('content-type')||'').includes('text/html'))throw Error('Unavailable game asset');
  if(html&&!(await res.clone().text()).includes('id="heroBar"'))throw Error('Game page unavailable');
  await c.put(req,res)
 }))
})()));
self.addEventListener('activate',evt=>evt.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',evt=>{
 const req=evt.request;if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 const url=new URL(req.url);url.search='';
 if(url.href===self.registration.scope)url.pathname+='index.html';
 if(!list.some(path=>new URL(path,self.registration.scope).href===url.href))return;
 evt.respondWith((async()=>{
  let c=await caches.open(version),asset=await c.match(url.href);
  if(!asset)return fetch(req);
  const range=req.headers.get('range');
  if(range&&url.pathname.endsWith('.mp3')){
   const m=/^bytes=(\d+)-(\d*)$/.exec(range);if(!m)return fetch(req);
   let buf=await asset.arrayBuffer(),start=+m[1],end=m[2]?Math.min(buf.byteLength-1,+m[2]):buf.byteLength-1;
   if(start>end)return new Response('',{status:416});
   return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Content-Type':'audio/mpeg','Content-Length':end-start+1,'Accept-Ranges':'bytes'}})
  }
  return asset
 })())
})
