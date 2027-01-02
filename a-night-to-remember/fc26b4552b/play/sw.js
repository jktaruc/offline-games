// The frozen worker removes other caches in its original family on activation.
// Scope its local cache operations to this release before loading it verbatim.
const caches = (() => {
  const prefix = 'night-fc26b4552b/';
  return Object.freeze({
    open(name) { return self.caches.open(prefix + name); },
    delete(name) { return self.caches.delete(prefix + name); },
    async keys() {
      return (await self.caches.keys()).filter(key => key.startsWith(prefix))
        .map(key => key.slice(prefix.length));
    }
  });
})();
importScripts('./frozen/sw.js');
