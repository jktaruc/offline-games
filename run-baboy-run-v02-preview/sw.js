const CACHE='ronin-preview-baboy-v02-62d1f8b7b90d610e-input2';
const files=["index.html","style.css","fiesta.js","manifest.webmanifest","assets/biik.glb","assets/body.woff2","assets/cheer.mp3","assets/icon.svg","assets/runner0.glb","assets/runner0low.glb","assets/runner1.glb","assets/runner1low.glb","assets/runner2.glb","assets/runner2low.glb","assets/runner3.glb","assets/runner3low.glb","assets/splat.mp3","assets/title.woff2"];
// The active worker keeps HTML and all model/engine files at one revision.
// Let the next worker take over after the last client closes.
self.addEventListener('install', (event) =>
  // GitHub Pages can still have the old bundle in the browser HTTP cache
  // when this worker arrives. Populate the new revision from the network.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          files.map((path) => new Request(path, { cache: 'reload' })),
        ),
      ),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('ronin-preview-baboy-') && k !== CACHE)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url),
    base = self.registration.scope
  if (event.request.method !== 'GET' || !url.href.startsWith(base)) return
  url.search = ''
  const path = url.href.slice(base.length) || 'index.html'
  if (!files.includes(path)) return
  event.respondWith(
    caches
      .open(CACHE)
      .then((c) => c.match(path))
      .then((r) => r || fetch(event.request)),
  )
})
