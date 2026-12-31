// Instrument only the local live-play fixture. Keep weak keys so the
// recorder cannot retain a mesh, geometry or material after disposal.
module.exports = function trackGeometry() {
  Object.defineProperty(window, '__twe', {
    configurable: true,
    set(g) {
      Object.defineProperty(window, '__twe', { value: g, writable: true, configurable: true });
      Object.defineProperty(g, 'scene', {
        configurable: true,
        set(scene) {
          Object.defineProperty(g, 'scene', {
            value: scene,
            writable: true,
            enumerable: true,
            configurable: true,
          });
          const renderer = g.W.renderer;
          const ground = g.W.vegetation.group;
          const park = new WeakSet();
          const owners = new WeakMap();
          const uploaded = new WeakSet();
          const active = {},
            freed = {};
          scene.traverse((child) => {
            if (child.geometry) park.add(child.geometry);
          });
          // Attribute by registration site, never by the time of first draw.
          // Three registers new scene roots as the park population is placed.
          scene.addEventListener('childadded', (event) => {
            const calls = new Error().stack?.split('\n') || [];
            const sites = calls
              .map((line) => line.match(/\/([^/() ]+\.js)(?:\?[^: ]+)?:(\d+):\d+/))
              .filter((match) => match && !match[1].includes('three-bundle'));
            const source =
              sites
                .slice(0, 2)
                .map((m) => m[1] + ':' + m[2])
                .join(' / ') || 'unidentified';
            owners.set(event.child, (g.started ? 'added ' : 'boot ') + source);
          });
          const render = renderer.renderBufferDirect;
          renderer.renderBufferDirect = function (camera, scene, geometry, material, mesh, group) {
            if (!uploaded.has(geometry)) {
              let key = 'unassigned';
              for (let n = mesh; n; n = n.parent) {
                if (n === ground) {
                  key = 'ground';
                  break;
                }
                if (owners.has(n)) key = owners.get(n);
              }
              if (key !== 'ground' && park.has(geometry)) key = 'park';
              uploaded.add(geometry);
              active[key] = (active[key] || 0) + 1;
              function release() {
                geometry.removeEventListener('dispose', release);
                uploaded.delete(geometry);
                active[key]--;
                freed[key] = (freed[key] || 0) + 1;
              }
              geometry.addEventListener('dispose', release);
            }
            return render.call(this, camera, scene, geometry, material, mesh, group);
          };
          window.geometryCounts = () => ({
            active: { ...active },
            freed: { ...freed },
            other: renderer.info.memory.geometries - Object.values(active).reduce((n, v) => n + v, 0),
            groundLimit: Object.keys(g.W.vegetation.batches).length + 1,
          });
        },
      });
    },
  });
};
