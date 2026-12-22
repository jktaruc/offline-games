const CACHE = 'path-of-the-ronin-bb309b2-input2';
const files = ['index.html', 'css/style.css', 'js/story.js', 'js/engine.js', 'assets/images/logo.png'];
const urls = files.map(file => new URL(file, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(urls)));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const key = url.href === self.registration.scope ? urls[0] : url.href;
  if (!urls.includes(key)) return;
  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(key)) || Response.error();
  }));
});
