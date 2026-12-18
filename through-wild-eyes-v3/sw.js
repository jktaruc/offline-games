// Offline cache for Through Wild Eyes. It covers this game's files and the shared Parramatta Park v3 world it loads
// from ../parramatta-park-v3/. The cache name follows the build id, which hashes this game's files together with v3's
// build id, so a change to either gives a fresh cache.
const BUILD = new URL(location.href).searchParams.get('v') || 'dev';
const CACHE = 'twe-v3-' + BUILD;
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(fetch('manifest.json?v=' + BUILD, { cache: 'reload' }).then(r => r.json()).then(m => caches.open(CACHE).then(async c => {
    const urls = ['./', 'index.html', 'js/game.js?v=' + BUILD, '../parramatta-park-v3/data/manifest.json?v=' + BUILD, ...m.files.filter(p => p !== 'js/game.js'), ...m.shared.code, ...m.shared.assets.map(p => p + '?v=' + m.shared.build)];
    for (let i = 0; i < urls.length; i += 8) await Promise.all(urls.slice(i, i + 8).map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {})));
  })).catch(() => {}));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('twe-v3-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => c.match('index.html')))));
});
