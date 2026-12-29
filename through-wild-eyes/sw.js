// Atomic beta snapshots. tests/release.py refreshes the content fingerprints.
// No production worker, save or Explorer cache belongs to this namespace.
const name = "e4c69b6cdb85b524-input2";
const hashes = {"adventures.js":"CuRSoM9ntyxYz3MYe1MpvzbjyVlZV16Ea7fzVTaudrA=","coat.js":"+KM8s+OLD4iTPREqEpjKvljocjeYhMFjg1oz2kfGA3Y=","cockatoo.js":"TjNebqoW/pxSqR8+Isfa8lBxEpxRANq8iLzgKF6iVc0=","duck.js":"O5BDGnAGc3DTRHsAs3NNSfjvdPiDxaAPCATBzCyyGvA=","ecosystem.js":"uxWKzyvTq0rHiIriOzTfv7nysiJZqqnnfWvb6sZL0Fw=","eyes.webp":"396LJdJJwxxbVcxISqrG+U9VwkiDf5HhIt/PvffYF6A=","family.js":"GXD9vO4zwI7MmdwffPa0YzxAB19SwnxLrbe2IJ5VRo0=","flight.css":"RXG6fYKLKArsDMoWzHeuIj4ZoJJMT79ORUSo6bbVEOs=","flock.js":"lB5q6GUcI/CLUjwvZb6+i2r4r2r2CAp6oqizbXteKag=","flying-fox.js":"SK9DJC2rjcaTp0v9v7aQqpLLh3jt6wGxByPkcPabbU8=","foraging.js":"QlpnWhf6NZBbMd624+WLq2ymgiAwlwfKkTWlCJQ8gOU=","game.js":"r/rq1ZRyH6IRut95KnXMTmSArINdqZfB28tZ2F+hvdc=","habitat.js":"mxSiHLRlpnLlunkcjV8DXe1b8SZD3RDIKrfMfEqlpz4=","./":"PHUs8eYYEm0FU7mZoMv+mTEM87RC5Te20OLqImxyUZc=","motion.js":"MB/rkjhToDtD7HMs/NMX+9EN8IGgOHVJaE3yQ83ijJU=","progression.js":"EonuKR1bYCCBtAurwplaIXtEySyQuBujuDSdpPWE2ik=","river.js":"7mMDLAd5Rn2nmQSqwphito9eoB6xbE183d/fpwTCI2M=","simulation.js":"0yIw9n1BYKitMo4h63O/0+/aCUmJ2QMw73is3lvgQII=","species.js":"QBjN4yPSwVFCJE1THQUNJwd+lDMiRMo6G//yzevmufI=","startup.js":"wEvfsb2PNERcAUnsvqCLIr2cZRhcGFSP+kpKalqTUBo=","survival.js":"cvvTNqsxZxHdY56iO2S5aTY6/SWMYHC7zd7xVEOy/CI=","waterways.js":"su+LHsS4d+WOI9mf5ARCX2yJy9TLknYRtvTyXfNxU4Q=","wildlife.webp":"TIQlRi4IbtypqrbNDPyGislXXFbZVT0F4JJmKKjNsVQ=","../wild-parramatta-park/barlow.ttf":"c7yeFyMekHN4DTyBV0xyU87NVkXJNUTfGpNQVLOaNk8=","../parramatta-park-v2/park.json":"JkODQy0IVaZvlXXJ6ztaUXM+jY/Rly3hO92Xd8aWJrg=","../parramatta-park-v2/outlines.json":"+0OltjAKqmyR1sDE9tY92e0mAvte3VuXjS48A9yrShU=","../parramatta-park-v2/terrain.bin":"qNyYPkYbLMx1pc+DQQVgc9gQrgfyePzqCRPHtXjN0HM=","../parramatta-park-v2/relief.bin":"0x0MCiPRv2HrDpZub0n17zsJsa6h/EoLy8n6e4yFF0w=","../parramatta-park-v2/profiles.json":"4OU1CwXPQTEr+UW5WsVf538Ah3e4Ulr6XDXtw/YUdgA=","../parramatta-park-v2/groves.json":"7fBW1JVfTMP8Zhu7UfjxWhBk3TI5I64A9PHK/Zhegac=","../parramatta-park-v2/context.bin":"CSpbanUikTf6lo+w45IbxVYPS77HTj3vHLu9ndbZRaA=","../parramatta-park-v2/three.min.js":"eOIo/nLK9Tt54cibeMvfrQrn5ObB3KBc7mDCGeevf8M=","../parramatta-park-v2/landscape.js":"ndmSOWVZOG9Cl/mCB/2TmpDCKdjP6utvJVWRgn7L29Q=","../parramatta-park-v2/vegetation.js":"tuWLLNzBrtvudDlmmSR5OoT4h80NGMajRHMuqxD/LCw=","../parramatta-park-v2/heritage.js":"TIeY2koit5yiNdyRT0K9jYHu41kXnzS9Xfux+9oUECE=","../parramatta-park-v2/materials/asphalt_01.webp":"nX6Emr8K+DwdWATKJ4v+3Mjmx8kbt6ys1VaA/9o6Z7w=","../parramatta-park-v2/materials/bark_bluegum.webp":"d3MoK9zqJGzQa2wCLd5TW8gGxG5ro6vGmhiI5Erz8r0=","../parramatta-park-v2/materials/brick_wall_005.webp":"zPukq1CZRtKpoM4sauHg8Jso+hYD0K3hArX6sLg7R/E=","../parramatta-park-v2/materials/brick_wall_005_nor.webp":"4dMb/GdCxQHthH6eB6SuLGiXU/he5cR848ngZHET8xU=","../parramatta-park-v2/materials/canopy-lite.webp":"sOaQ/TVdhVU9BhbyHHM6oz1icasqNAAMH2wVp5iF1v0=","../parramatta-park-v2/materials/canopy-small.webp":"3U6wSOFf+Dylc0cuRHDQKvnfr7k9XCvPp+XyLT3vIXY=","../parramatta-park-v2/materials/canopy.webp":"bHMaadS88txGAFiRWI7mlKDwCbrtNHYUh8bDQva2zaw=","../parramatta-park-v2/materials/grass_ground.webp":"u9mzZIReFxLOukJFfvPFv3mTo1CZoilv47f1iUJ3KXA=","../parramatta-park-v2/materials/plastered_wall_02.webp":"VmmpyL44XB9JDTbxGZKeG4gj1jjnubWyp81LO8/zMtA=","../parramatta-park-v2/materials/roof_slates_02.webp":"al4IZTkzXCWUQqOGD3x81raDFJrSC7S8bfrCbj+snns=","../parramatta-park-v2/materials/roof_slates_02_nor.webp":"TUH46ZexMuIeQhCB2OLohK4DseF0Ie7IRtEcXA8ADLg=","../parramatta-park-v2/materials/sandy_gravel.webp":"e3GnbHIJTqK50jWCezvRO+lbMZl3T7tmt80HS2aKaNw="};
const root = self.registration.scope;
const prefix = "twe.preview:" + new URL(root).pathname + ":";
const cacheName = prefix + name;
const url = path => new URL(path,root).href;
const entries = Object.entries(hashes);
const textures = entries.filter(([p]) => p.includes("/materials/"));
const required = entries.filter(([p]) => !p.includes("/materials/"));
const expected = new Map(entries.map(([p,hash]) => [url(p),hash]));

async function checked(href, hash, signal) {
  const res = await fetch(href, {cache:"reload", signal});
  if (!res.ok) throw Error("Download failed");
  const bytes = await res.clone().arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
  if (btoa(String.fromCharCode(...digest)) !== hash) throw Error("Build mismatch");
  return res;
}
async function store(files, timeout, optional) {
  const cache = await caches.open(cacheName);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const results = await Promise.allSettled(files.map(async ([path, hash]) => {
      const href = url(path);
      await cache.put(href, await checked(href,hash,ctrl.signal));
    }));
    if (!optional && results.some(r => r.status !== "fulfilled")) throw Error("Incomplete build");
  } finally {
    clearTimeout(timer);
  }
}
self.addEventListener("install", event => {
  // The waiting worker cannot take over an in-progress session automatically.
  event.waitUntil(store(required, 45000, false).catch(async error => {
    await caches.delete(cacheName);
    throw error;
  }));
});
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const old of await caches.keys())
    if (old.startsWith(prefix) && old !== cacheName) await caches.delete(old);
  await self.clients.claim();
  await store(textures,12000,true).catch(()=>{});
})()));
self.addEventListener("message", event => {
  if (event.data?.type === "apply") {
    event.waitUntil((async () => {
      const windows = await clients.matchAll({type:"window", includeUncontrolled:true});
      if (windows.some(w => w.id !== event.source.id && w.url.startsWith(root))) {
        event.source.postMessage({type:"other-tabs"});
        return;
      }
      await self.skipWaiting();
    })());
  }
  if (event.data?.type === "status") {
    event.waitUntil((async () => {
      const cache = await caches.open(cacheName);
      const present = new Set((await cache.keys()).map(k => k.url));
      const missing = group => group.filter(([p]) => !present.has(url(p))).length;
      event.source.postMessage({type:"status", build:name,
        required:missing(required), textures:missing(textures)});
    })());
  }
  if (event.data?.type === "repair") {
    event.waitUntil((async () => {
      try {
        await store(required,45000,false);
        await store(textures,12000,true);
      } catch {}
      event.source.postMessage({type:"recheck"});
    })());
  }
});
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const path = new URL(req.url);
  path.search = "";
  const href = path.href === url("index.html") ? root : path.href;
  if (!expected.has(href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const hit = await cache.match(href);
    if (hit) return hit;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(),16000);
    try {
      const response = await checked(href,expected.get(href),ctrl.signal);
      await cache.put(href,response.clone()).catch(()=>{});
      return response;
    } catch {
      return new Response("Reconnect and update the game.",{status:503});
    } finally {
      clearTimeout(timer);
    }
  })());
});
