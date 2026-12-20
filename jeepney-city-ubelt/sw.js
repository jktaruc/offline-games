const RELEASE = "ubelt-preview-05", EDITION = "free", HASHES = {"index.html": "5b6a7e98afca06e05b736998b5cf0fa4b2c4e330887431a24af7e943972a4e50", "style.css": "ef2a7d72b95908d3b5931feca6192ecd5a732d0f288aa6d062a0d6d9c212be90", "icon.png": "82f259e0baf9cb3405af477a4a383a75fd99ddc643c70ecefeb8e847030b0c19", "manifest.webmanifest": "2d185120a07a6eacc79b5ec74044683105746fa9c8dbad0d1e3d35f4accf51c6", "THIRD_PARTY.txt": "99545206aafa9a65f8ae012c9d0b88adb179391f83e58a54ee0a712c3d66244b", "ubelt-map.json": "bcfc30488f63ddd816d6543b3ec7343b3e92a109afb776480c9c5a215fb40b1b", "assets/jeepney.glb.js": "ea11e38cd0914640644a9c540a4cda5abb878aef40b663778df9c94c33380f93", "assets/props.glb.js": "8e74a065cab30ce61f00aa40e8b484655e8c2caa944d2b6632892f319a4316fc", "assets/tex.js": "95a998343dea614f60195e4300d6861d7eaf4e7f98f481d634b500e6e56f4fc8", "career.js": "fb4f095912459b5becfc9f1c8dca3d284c9c8a661dea4bbfe27c226147430e59", "days.js": "b34376aad985fd1871a50a9c893771c9ae9f111432b020cc26bf12c5d69e9b31", "details.js": "1f17a1d38afd6b507ae34c7a7a3d3c29c83304ef33bd8224e646645564d84396", "edition.js": "5da7b5ce9cf9ba2037360aca5eeb75f26ac9696303b62292b28728bc6c87d07e", "game.js": "a5c82a87dc5c18f99ee869dda4fd21d503c112c86ddada19a4e6f51d46e59c52", "geo-core.js": "21424c385850e3c3372290f0ba82c7d3d51d4206fa27edb95b7ee0cca4c4f797", "lang.js": "1ea02ed5f3b271414f1128d3f4d208031251b449493e01a505639286f78d591a", "lib/GLTFLoader.js": "d00d4cfadaaba7a1cd1c0066bb75ecd77cf8b3c22a72760683d3936d7f79b7a4", "lib/three.min.js": "7b1c5d75b28d9de15042e2b374f83566d8c7146697af8fdeb4558b0fb528a585", "npc.js": "cc24223f7393a7641518a9dea37fc1f5a45f7820362d3cb797f3062c1c31dd43", "passengers.js": "5b35be01bd8ef80fb2d40bc0253a86566e20f60d021a0ffa26568d19cd004e59", "storage.js": "26bda3cae0e51c46dc0f23b819dccce8b4fc331a1df03cf30d0ad76117f4ae65", "traffic.js": "590f63fe248130921c2d19c462d8c18fde345752e1f5517facf43ebb74d4a606", "ubelt-fallback.js": "7416e7018495dc90188144f3ff93da7a6f7ea7fd484fb70e2a5378f4c5d180df", "ubelt-map.js": "19e1b3bfbe76e278003b79cd0c07bed72fe861018dce05a66f276257a6c29426", "ubelt-npc.js": "90d4461468ac714256f7a3bfab86955a9cfa2acc1fac0b92425a523f3fee1377", "ubelt-scene.js": "b26983ea3fd7ad050ab726a9122157d69a0f839f63f64f8dc304e57b937d0bcc", "ubelt-world.js": "0f3f8de5cf991131170bd1b13230c6431feb082f3a66dacc526838c56abaee78", "updates.js": "16aa4932801f233a131d13100aaadc625e595a47ff793e0fee3d858e93232234", "world.js": "cf4c5a3417f6a384b335eec45ad2977c63f2ac63c5b76177274563e80eeb0cd7"};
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
