// Offline cache for Parramatta Park v3. Cache name follows the build id, so each deploy gets a fresh cache.
const BUILD = new URL(location.href).searchParams.get('v') || 'dev';
const CACHE = 'ppark-v3-' + BUILD + '-input2';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(fetch('data/manifest.json?v=' + BUILD).then(r => r.json()).then(m =>
  caches.open(CACHE).then(c => c.addAll(['./', 'index.html', ...Object.keys(m.files).map(p => p + '?v=' + BUILD)]))).catch(() => {})); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ppark-v3-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => c.match('index.html')))));
});
