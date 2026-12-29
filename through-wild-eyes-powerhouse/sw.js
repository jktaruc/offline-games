// Offline cache for Through Wild Eyes. It covers this game's files and the shared Parramatta Park v3 world it loads
// from ../parramatta-park-v3/. The cache name follows the build id, which hashes this game's files together with v3's
// build id, so a change to either gives a fresh cache.
const BUILD = new URL(location.href).searchParams.get('v') || 'dev';
const CACHE = 'twe-river-preview-' + BUILD + '-input2';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(fetch('manifest.json?v=' + BUILD, { cache: 'reload' }).then(r => r.json()).then(m => caches.open(CACHE).then(async c => {
    // this game's modules import each other with ?v=<build> (tools/twe/finalize.py), so they are cached under those URLs
    const urls = ['./', 'index.html', 'manifest.json?v=' + BUILD, ...m.engineFiles.map(p => '../through-wild-eyes-v3/' + p + '?v=' + m.engineBuild), '../parramatta-park-v3/data/manifest.json?v=' + BUILD, ...m.files.map(p => p.endsWith('.js') ? p + '?v=' + BUILD : p), ...m.shared.code, ...m.shared.assets.map(p => p + '?v=' + m.shared.build)];
    for (let i = 0; i < urls.length; i += 8) await Promise.all(urls.slice(i, i + 8).map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {})));
  })).catch(() => {}));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('twe-river-preview-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // the page itself: network first, so a new build is picked up at once; the cached copy is for offline play
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); } return r; })
      .catch(() => caches.open(CACHE).then(c => c.match('index.html').then(hit => hit || c.match('./')))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => Response.error()))));
});
