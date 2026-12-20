const RELEASE = "ubelt-preview-09-input2", EDITION = "free", HASHES = {"index.html": "a839b29e78fd2274b60f37adf6db4d4aa7e84802ad1943ce7ed017a8dc8dbc85", "style.css": "98b15b21e1b7ff232390dff9eab1d9e064df6467c715e8478ca6e3ea9cc0578c", "icon.png": "82f259e0baf9cb3405af477a4a383a75fd99ddc643c70ecefeb8e847030b0c19", "manifest.webmanifest": "2d185120a07a6eacc79b5ec74044683105746fa9c8dbad0d1e3d35f4accf51c6", "THIRD_PARTY.txt": "99545206aafa9a65f8ae012c9d0b88adb179391f83e58a54ee0a712c3d66244b", "ubelt-map.json": "443e097cfa4620d75a658eaf692715d6df86906e6f1cde9e389f0d1191a974f7", "assets/jeepney.glb.js": "ea11e38cd0914640644a9c540a4cda5abb878aef40b663778df9c94c33380f93", "assets/props.glb.js": "8e74a065cab30ce61f00aa40e8b484655e8c2caa944d2b6632892f319a4316fc", "assets/tex.js": "95a998343dea614f60195e4300d6861d7eaf4e7f98f481d634b500e6e56f4fc8", "career.js": "fb4f095912459b5becfc9f1c8dca3d284c9c8a661dea4bbfe27c226147430e59", "days.js": "b34376aad985fd1871a50a9c893771c9ae9f111432b020cc26bf12c5d69e9b31", "details.js": "1f17a1d38afd6b507ae34c7a7a3d3c29c83304ef33bd8224e646645564d84396", "edition.js": "5da7b5ce9cf9ba2037360aca5eeb75f26ac9696303b62292b28728bc6c87d07e", "game.js": "8638c18262aa8e7101d83be145ffb39e50ce211a31fbe7a120b62063b33a5105", "geo-core.js": "5193dccf7ccd6c1d5ba2f5fd9233539b233677e799ce89862a57e5a02e04baa7", "lang.js": "1ea02ed5f3b271414f1128d3f4d208031251b449493e01a505639286f78d591a", "lib/GLTFLoader.js": "d00d4cfadaaba7a1cd1c0066bb75ecd77cf8b3c22a72760683d3936d7f79b7a4", "lib/three.min.js": "7b1c5d75b28d9de15042e2b374f83566d8c7146697af8fdeb4558b0fb528a585", "npc.js": "cc24223f7393a7641518a9dea37fc1f5a45f7820362d3cb797f3062c1c31dd43", "passengers.js": "6beac3d55f5b36b687ddec818c67bc52f8dfc054fbd73672ee4197a183b769eb", "storage.js": "26bda3cae0e51c46dc0f23b819dccce8b4fc331a1df03cf30d0ad76117f4ae65", "traffic.js": "f337923d10932c2cb5d66aceb505f68b8c479020ab6003428149fb8eb3c30ef8", "ubelt-fallback.js": "43e53e765acf10beb1cef850824d1052c3f620f4fc0bb2882826482434f4b15d", "ubelt-life.js": "2cba51299fc7cf0dba3e9d913bdf19cfd765c258ced38c26f4ff75f32d285c8a", "ubelt-map.js": "dff2b89ddb8e02fd094fb6637d8ccf512a8b5f835eca65cdb5c5d02f0c787bef", "ubelt-npc.js": "f1c996ba5642caf655e96eb1bc42faa56de57d2ffbaef256028d08fba743f34e", "ubelt-scene.js": "5bec47f0aa6ba0d14c02618d85159a61563e406526454de616372d4fea49ffa2", "ubelt-turns.js": "35e49f33fa53d4c891e9586269325376f9bfd2589e73d2d40df23685f6bad183", "ubelt-world.js": "832e9b9d1ca54e87f69ba1f76838a1325858971525da3bdd307f6138bf6edc75", "updates.js": "16aa4932801f233a131d13100aaadc625e595a47ff793e0fee3d858e93232234", "world.js": "cf4c5a3417f6a384b335eec45ad2977c63f2ac63c5b76177274563e80eeb0cd7"};
// The builder supplies RELEASE, EDITION and hashes of the complete, immutable shell.
'use strict';
const scope = self.registration.scope;
const prefix = 'jc-preview/university-belt/' + encodeURIComponent(scope) + '/' + EDITION + '/';
const name = prefix + RELEASE;
const url = file => new URL(file, scope).href;
const shell = url('index.html');
const resources = new Map(Object.entries(HASHES).map(([file,hash]) => [url(file),hash]));
async function verified(path) {
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 8000);
  try { return await fetchVerified(path,controller.signal); }
  finally { clearTimeout(deadline); }
}
async function fetchVerified(path, signal) {
  const response = await fetch(path, {cache: 'no-store', redirect: 'error', signal});
  if (!response.ok || response.type === 'opaque') throw Error('Asset unavailable');
  const hash = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
  const digest = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,'0')).join('');
  if (digest !== resources.get(path)) throw Error('Inconsistent build');
  return response;
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // Never disturb the active generation on a failed install. Publish only complete sets.
    const files = await Promise.all([...resources.keys()].map(async path => [path, await verified(path)]));
    const cache = await caches.open(name);
    try {
      for (const [path,response] of files) await cache.put(path,response);
    } catch (e) { await caches.delete(name); throw e; }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Automatic activation happens only after the incumbent loses every client.
    // Explicit activation is restricted to a single consenting garage window.
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'activate-at-garage' || !event.source?.url.startsWith(scope)) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const other = windows.some(c => c.url.startsWith(scope) && c.id !== event.source.id);
    if (other) { event.ports[0]?.postMessage('other-tabs'); return; }
    await self.skipWaiting();
  })());
});
async function serve(path, navigation) {
  const cache = await caches.open(name);
  if (navigation) {
    try {
      // Refuse a new index until its entire matching asset set is installed and approved.
      return await verified(shell);
    } catch {
      return await cache.match(shell) || Response.error();
    }
  }
  const cached = await cache.match(path);
  if (cached) return cached;
  const response = await verified(path);
  await cache.put(path, response.clone());
  return response;
}
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  const target = new URL(req.url);
  if (req.mode === 'navigate') {
    target.search = '';
    if (target.href === scope || target.href === shell) event.respondWith(serve(shell, true));
  } else if (resources.has(req.url)) event.respondWith(serve(req.url, false));
});
