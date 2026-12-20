const RELEASE = "ubelt-preview-12-input2", EDITION = "free", HASHES = {"THIRD_PARTY.txt": "f53fc0a3482bfbb6c1f8965276827ca293c2646fab9914fa955b774b2f0b3d86", "assets/jeepney-cabin.mp3": "8e4f82f7e9da86a4831ad9f5fe0386b97c9051c0798aeb0ad8ff3fc323c8a2bb", "assets/jeepney.glb.js": "ea11e38cd0914640644a9c540a4cda5abb878aef40b663778df9c94c33380f93", "assets/manila-street.mp3": "18791bd6eca6df381aecaab87c74028fb3e455b114b93733e46a3c61be83fae3", "assets/props.glb.js": "8e74a065cab30ce61f00aa40e8b484655e8c2caa944d2b6632892f319a4316fc", "assets/tex.js": "95a998343dea614f60195e4300d6861d7eaf4e7f98f481d634b500e6e56f4fc8", "career.js": "fb4f095912459b5becfc9f1c8dca3d284c9c8a661dea4bbfe27c226147430e59", "days.js": "b34376aad985fd1871a50a9c893771c9ae9f111432b020cc26bf12c5d69e9b31", "details.js": "1f17a1d38afd6b507ae34c7a7a3d3c29c83304ef33bd8224e646645564d84396", "edition.js": "5da7b5ce9cf9ba2037360aca5eeb75f26ac9696303b62292b28728bc6c87d07e", "game.js": "23ffaa12f2448b04b5f873ee95995cf289cf55f3d0d1aa80b33233d91546f600", "geo-core.js": "5193dccf7ccd6c1d5ba2f5fd9233539b233677e799ce89862a57e5a02e04baa7", "icon.png": "82f259e0baf9cb3405af477a4a383a75fd99ddc643c70ecefeb8e847030b0c19", "index.html": "1b48d4de492b2b1887ebae4c2046a6f82911487bbbdb26d014d9db6768fc23cb", "lang.js": "1ea02ed5f3b271414f1128d3f4d208031251b449493e01a505639286f78d591a", "lib/GLTFLoader.js": "d00d4cfadaaba7a1cd1c0066bb75ecd77cf8b3c22a72760683d3936d7f79b7a4", "lib/three.min.js": "7b1c5d75b28d9de15042e2b374f83566d8c7146697af8fdeb4558b0fb528a585", "manifest.webmanifest": "2d185120a07a6eacc79b5ec74044683105746fa9c8dbad0d1e3d35f4accf51c6", "npc.js": "cc24223f7393a7641518a9dea37fc1f5a45f7820362d3cb797f3062c1c31dd43", "passengers.js": "6beac3d55f5b36b687ddec818c67bc52f8dfc054fbd73672ee4197a183b769eb", "storage.js": "26bda3cae0e51c46dc0f23b819dccce8b4fc331a1df03cf30d0ad76117f4ae65", "style.css": "98b15b21e1b7ff232390dff9eab1d9e064df6467c715e8478ca6e3ea9cc0578c", "traffic.js": "f337923d10932c2cb5d66aceb505f68b8c479020ab6003428149fb8eb3c30ef8", "ubelt-audio.js": "63b953e7faf5fcc43ad59271cb3a78d84fd8a1149476e3a64b216d86ed7c26d3", "ubelt-fallback.js": "1df18f34027c612c742ba5dc9b61f62046564c91e6b8209ba70fc6155333136a", "ubelt-life.js": "a32e527e90cb972d7f5a949661761fd769bac8171246840af27a83a3011b1fc8", "ubelt-map.js": "dff2b89ddb8e02fd094fb6637d8ccf512a8b5f835eca65cdb5c5d02f0c787bef", "ubelt-map.json": "443e097cfa4620d75a658eaf692715d6df86906e6f1cde9e389f0d1191a974f7", "ubelt-npc.js": "f1c996ba5642caf655e96eb1bc42faa56de57d2ffbaef256028d08fba743f34e", "ubelt-scene.js": "396045d857007372f17f5733d13b2cb5ddec032193295cebd393e423a084e769", "ubelt-turns.js": "35e49f33fa53d4c891e9586269325376f9bfd2589e73d2d40df23685f6bad183", "ubelt-world.js": "020d1e97a349ff2049d5d33c3a42808a7e3abdda71c5d187fd313a398e65adab", "updates.js": "16aa4932801f233a131d13100aaadc625e595a47ff793e0fee3d858e93232234", "world.js": "cf4c5a3417f6a384b335eec45ad2977c63f2ac63c5b76177274563e80eeb0cd7"};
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
