const CACHE = 'ronin-crossroads-v4-input2';
const files = [
  'index.html',
  'game.js',
  'progression.js',
  'valley.js',
  'village.js',
  'valley.css',
  'paint.js',
  'audio.js',
  'style.css',
  'brush.svg',
  'crest.svg',
  'icon-192.png',
  'icon-512.png',
  'manifest.webmanifest',
  'vendor/phaser.js',
  'vendor/cinzel.woff2',
  'vendor/inter.woff2',
  ...[
    'road',
    'hero',
    'forest',
    'moon',
    'hana',
    'ink',
    'samurai',
    'mirror',
    'stride',
    'relics',
    'town',
    'bridge',
    'people',
    'map',
  ].map((name) => 'art/' + name + '.webp'),
];
const urls = files.map((file) => new URL(file, self.registration.scope).href);
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith('ronin-crossroads-v') && n !== CACHE)
            .map((n) => caches.delete(n)),
        ),
      )
      .then(() => clients.claim()),
  );
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const key = url.href === self.registration.scope ? urls[0] : url.href;
  if (urls.includes(key))
    event.respondWith(
      caches.open(CACHE).then(async (cache) => (await cache.match(key)) || fetch(event.request)),
    );
});
