const RELEASE = "v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446-input2", EDITION = "free", HASHES = {"index.html": "dc82befdd5b6a3c84bceeaff9a76c42fd5dd929f06307578236a314c2d4f6da2", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/THIRD_PARTY.txt": "99545206aafa9a65f8ae012c9d0b88adb179391f83e58a54ee0a712c3d66244b", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/assets/jeepney.glb.js": "ea11e38cd0914640644a9c540a4cda5abb878aef40b663778df9c94c33380f93", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/assets/props.glb.js": "8e74a065cab30ce61f00aa40e8b484655e8c2caa944d2b6632892f319a4316fc", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/assets/tex.js": "95a998343dea614f60195e4300d6861d7eaf4e7f98f481d634b500e6e56f4fc8", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/career.js": "f24a72e7ac28ed71ffba51d7c3bdd18d45bff85edb56f2dc613638302d9d0772", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/days.js": "89b6f9bf5397f6c469fd136503e7ecee734020ded1f44dca7c81874c5530a318", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/details.js": "1f17a1d38afd6b507ae34c7a7a3d3c29c83304ef33bd8224e646645564d84396", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/edition.js": "5da7b5ce9cf9ba2037360aca5eeb75f26ac9696303b62292b28728bc6c87d07e", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/game.js": "dd5fe746c44c77e25696fde74d6efbb19e562bfedb3142bae48569f0edb7481f", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/icon.png": "82f259e0baf9cb3405af477a4a383a75fd99ddc643c70ecefeb8e847030b0c19", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/lang.js": "1ea02ed5f3b271414f1128d3f4d208031251b449493e01a505639286f78d591a", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/lib/GLTFLoader.js": "d00d4cfadaaba7a1cd1c0066bb75ecd77cf8b3c22a72760683d3936d7f79b7a4", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/lib/three.min.js": "7b1c5d75b28d9de15042e2b374f83566d8c7146697af8fdeb4558b0fb528a585", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/manifest.webmanifest": "5a03c62d831fc925a559548237e63341789ffc89f9c9292fed1ec3220afcb8bb", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/npc.js": "cc24223f7393a7641518a9dea37fc1f5a45f7820362d3cb797f3062c1c31dd43", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/passengers.js": "6c150e383147b694cbfbb874261ae664845f92d15fb1286bb55401577310f807", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/storage.js": "b7ac402c87e8dad87269675362926213129d2aa5208ee28f2eb59c8a0f58c347", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/style.css": "dd00954e7f13ce6f1497dacea2c5cc2e0dab2d8ae2792e604755f57cdac124e6", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/traffic.js": "78879e36ec005804f2128e4350a2cec8ae89545d901017dd07e6b2c778e186fd", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/updates.js": "16aa4932801f233a131d13100aaadc625e595a47ff793e0fee3d858e93232234", "releases/v2-free-rc-a9af8bbc7a5090b3a6ef6caccffeb03011d14446/world.js": "cf4c5a3417f6a384b335eec45ad2977c63f2ac63c5b76177274563e80eeb0cd7"};
// The builder supplies RELEASE, EDITION and hashes of the complete, immutable shell.
'use strict';
const scope = self.registration.scope;
const prefix = 'jc-preview/living-city/' + encodeURIComponent(scope) + '/' + EDITION + '/';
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
