// Keep the previous complete version active until every new resource is local
// and all tabs using the old set of modules have closed.
const BUILD = new URL(location.href).searchParams.get('v') || 'dev';
const CACHE = 'twe-visual-overhaul-' + BUILD + '-input2';
const root = new URL('./', location.href);
async function install() {
  const response = await fetch('manifest.json?v=' + BUILD, { cache: 'reload' });
  const m = await response.json();
  if (m.build !== BUILD) throw Error('The game is updating. Reload to retry.');
  const files = [
    'index.html',
    '../parramatta-park-v3/data/manifest.json?v=' + BUILD,
    '../parramatta-park-v3/data/park_v1.json',
    ...m.files.map((p) => (p.endsWith('.js') ? p + '?v=' + BUILD : p)),
    ...m.shared.code,
    ...m.shared.assets.map((p) => p + '?v=' + m.shared.build),
  ];
  const cache = await caches.open(CACHE);
  for (let i = 0; i < files.length; i += 5) {
    await cache.addAll(files.slice(i, i + 5).map((p) => new Request(p, { cache: 'reload', priority: 'low' })));
  }
  const page = await cache.match('index.html');
  if (!(await page.text()).includes("var BUILD='" + BUILD + "'")) throw Error('Mixed update');
}
self.addEventListener('install', (e) => e.waitUntil(install()));
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith('twe-visual-overhaul-') && k !== CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== root.origin) return;
  const page =
    e.request.mode === 'navigate' && [root.pathname, root.pathname + 'index.html'].includes(url.pathname);
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (page) {
        try {
          const r = await fetch(e.request);
          if (r.ok) return r;
        } catch {}
        return cache.match('index.html');
      }
      // Only serve a cached recording to the matching edition. A new page
      // can run under the previous worker until its remaining tabs close.
      if (url.pathname.startsWith(root.pathname+'audio/') && url.searchParams.get('v')===BUILD) {
        url.search='';
        return (await cache.match(url.href)) || fetch(e.request);
      }
      return (await cache.match(e.request)) || fetch(e.request);
    })(),
  );
});
