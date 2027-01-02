const PREFIX='ronin-lg-picnic-', version="c7cf40cd49c8c6-input2", NAME=PREFIX+version;
const list=[
 "index.html",
 "manifest.webmanifest",
 "icon-180.png",
 "icon-512.png",
 "game/bird.js",
 "game/flight.js",
 "game/main.js",
 "game/meadow.js",
 "game/park.js",
 "game/props.js",
 "game/regular.woff2",
 "game/sisters.js",
 "game/title.woff2",
 "game/ui.css",
 "game/walk.js",
 "game/wish.mp3",
 "../parramatta-park-v3/js/landmarks.js",
 "../parramatta-park-v3/js/park.js",
 "../parramatta-park-v3/js/player.js",
 "../parramatta-park-v3/js/sun.js",
 "../parramatta-park-v3/js/vegetation.js",
 "../parramatta-park-v3/js/vendor/three-bundle.min.js",
 "../parramatta-park-v3/js/world.js",
 "../shared/ronin-parramatta/batch.js",
 "../shared/ronin-parramatta/cathedral-square.js",
 "../shared/ronin-parramatta/index.js",
 "../shared/ronin-parramatta/light.js",
 "../shared/ronin-parramatta/north-bank.js",
 "../shared/ronin-parramatta/north-data.js",
 "../shared/ronin-parramatta/north-edge.js",
 "../shared/ronin-parramatta/park-light.js",
 "../shared/ronin-parramatta/park-solids.js",
 "../shared/ronin-parramatta/riverfront-data.js",
 "../shared/ronin-parramatta/riverfront.js",
 "../shared/ronin-parramatta/ronin-vegetation/field.js",
 "../shared/ronin-parramatta/ronin-vegetation/foliage.js",
 "../shared/ronin-parramatta/ronin-vegetation/grass.js",
 "../shared/ronin-parramatta/ronin-vegetation/ground.js",
 "../shared/ronin-parramatta/ronin-vegetation/understorey.js",
 "../shared/ronin-parramatta/sites.js",
 "../shared/ronin-parramatta/solid-space.js",
 "../shared/ronin-parramatta/stadium.js",
 "../shared/ronin-parramatta/woodland.js",
 "../parramatta-park-v3/data/manifest.json?v=parramatta",
 "../parramatta-park-v3/data/ground_park.jpg?v=a67140162f",
 "../parramatta-park-v3/data/park_v1.json?v=a67140162f",
 "../parramatta-park-v3/data/trees.json?v=a67140162f",
 "../parramatta-park-v3/data/splat_slice.png?v=a67140162f",
 "../parramatta-park-v3/data/terrain_slice.bin?v=a67140162f",
 "../parramatta-park-v3/data/ground_park.json?v=a67140162f",
 "../parramatta-park-v3/data/features.json?v=a67140162f",
 "../parramatta-park-v3/data/terrain_park.bin?v=a67140162f",
 "../parramatta-park-v3/data/landmarks.json?v=a67140162f",
 "../parramatta-park-v3/assets/trees/gum_med_lo.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/paperbark_lo.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/paperbark.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/gum_spread.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/gum_spread_lo.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/gum_tall.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/fig_lo.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/gum_tall_lo.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/fig.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/gum_med.glb?v=a67140162f",
 "../parramatta-park-v3/assets/trees/tex/bark_fig_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/trees/tex/bark_euc_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/trees/tex/leaf_euc.png?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/grass2_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/timber_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/gravel_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/asphalt_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/brick_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/grass_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/plaster_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/riverbank_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/litter_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/roof_slate_d.jpg?v=a67140162f",
 "../parramatta-park-v3/assets/tex/512/sandstone_d.jpg?v=a67140162f"
];
const urls=new Set(list.map(item=>new URL(item,self.registration.scope).href));
// An <audio> preload can put a partial 206 in the browser cache. Cache.addAll
// rejects those responses, so request the full track under a separate URL.
const track=new URL('game/wish.mp3',self.registration.scope).href;
const cachedURL=url=>url===track?track+'?offline='+version:url;
self.addEventListener('install',event=>event.waitUntil(caches.open(NAME).then(c=>c.addAll([...urls].map(cachedURL)))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==NAME)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url),base=self.registration.scope;
 if(url.origin!==self.location.origin)return;
 const key=(url.pathname===new URL(base).pathname||url.pathname===new URL('index.html',base).pathname)?base+'index.html':url.href;
 if(!urls.has(key))return;
 event.respondWith((async()=>{
  const file=await (await caches.open(NAME)).match(cachedURL(key));
  if(!file)return fetch(req);
  const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('Range')||'');
  if(!match)return file;
  const bytes=await file.arrayBuffer(),start=Number(match[1]),end=Math.min(bytes.byteLength-1,Number(match[2]||bytes.byteLength-1));
  if(start>end)return new Response(null,{status:416});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':file.headers.get('Content-Type'),'Content-Range':'bytes '+start+'-'+end+'/'+bytes.byteLength,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
 })());
});
