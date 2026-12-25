const CACHE = 'op-practice-v5-input2'
const files = [
  './',
  'index.html',
  'app.mjs',
  'artwork.mjs',
  'icons.mjs',
  'cards.mjs',
  'decks.mjs',
  'builder.mjs',
  'engine.mjs',
  'policy.mjs',
  'style.css',
  'mat.webp',
  'tide.webp',
  'ember.webp',
  'leaders.webp'
]
const urls = files.map((file) => new URL(file, self.registration.scope).href)
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(urls.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  )
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('op-practice-') && k !== CACHE).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
)
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  u.search = ''
  if (e.request.method === 'GET' && urls.includes(u.href))
    e.respondWith(
      caches
        .open(CACHE)
        .then((c) => c.match(u.href))
        .then((hit) => hit || fetch(e.request))
    )
})
