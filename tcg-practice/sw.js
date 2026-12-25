// Retire the cache-first worker on returning devices. Keep saves and other games intact.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([caches.delete('op-practice-v3-input2'), caches.delete('op-practice-v5-input2')])
      .finally(() => self.registration.unregister())
  )
})
