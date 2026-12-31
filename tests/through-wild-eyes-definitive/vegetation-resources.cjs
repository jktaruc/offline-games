// Attribute the renderer's geometry count to the park, its ground batches,
// geometry already present at boot, or later additions. This standalone
// diagnostic deliberately advances simulation between renders. Do not use
// it to time gameplay. Only the private fixture is supported.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const url = new URL(
  '/through-wild-eyes-vegetation/?q=low&species=ibis&mode=free&autostart=1',
  process.env.RONIN_URL || 'http://localhost:8773',
);
assert(['localhost', '127.0.0.1'].includes(url.hostname));
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await b.newPage({ viewport: { width: 768, height: 480 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(120000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-04-10T00:00:00Z'));
    await page.addInitScript(() => {
      let seed = 8935;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      window.parkGeometry = new WeakSet();
      Object.defineProperty(window, '__twe', {
        configurable: true,
        set(g) {
          Object.defineProperty(window, '__twe', { value: g, configurable: true, writable: true });
          g.frame = () => {};
          Object.defineProperty(g, 'scene', {
            configurable: true,
            set(scene) {
              Object.defineProperty(g, 'scene', { value: scene, writable: true, configurable: true });
              if (!g.W?.vegetation) throw Error('Missing vegetation');
              // This is before the host places resident characters.
              scene.traverse((m) => {
                if (m.geometry) parkGeometry.add(m.geometry);
              });
              seed = 41087;
            },
          });
        },
      });
    });
    await page.goto(url.href);
    await page.waitForFunction(() => window.__twe?.started);
    const data = await page.evaluate(() => {
      const g = __twe,
        r = g.renderer,
        v = g.W.vegetation;
      r.setAnimationLoop(null);
      delete g.frame;
      g.clock.set(8.5, 0);
      g.applyLighting();
      g.timer.getDelta = () => 0.05;
      const present = new WeakSet(),
        uploaded = new WeakSet();
      g.scene.traverse((m) => {
        if (m.geometry) present.add(m.geometry);
      });
      const render = r.renderBufferDirect;
      const counts = { ground: 0, park: 0, atBoot: 0, later: 0 };
      let disposed = 0;
      r.renderBufferDirect = function (camera, scene, geometry, material, mesh, group) {
        if (!uploaded.has(geometry)) {
          let parent = mesh;
          while (parent && parent !== v.group) parent = parent.parent;
          const key = parent
            ? 'ground'
            : parkGeometry.has(geometry)
              ? 'park'
              : present.has(geometry)
                ? 'atBoot'
                : 'later';
          counts[key]++;
          uploaded.add(geometry);
          function release() {
            geometry.removeEventListener('dispose', release);
            uploaded.delete(geometry);
            counts[key]--;
            if (key === 'ground') disposed++;
          }
          geometry.addEventListener('dispose', release);
        }
        return render.call(this, camera, scene, geometry, material, mesh, group);
      };
      const sites = [
        [277, 87, 1.2],
        [111.4, 172.8, 0.34],
        [287, 85, 1.18],
        [275, 84, 0.57],
      ];
      const rows = [];
      for (let lap = 0; lap < 6; lap++) {
        for (const [x, z, yaw] of sites) {
          g.animal.placeOnGround(x, z, yaw);
          g.rig.pos = null;
          for (const mode of ['third', 'first']) {
            g.rig.set(mode);
            for (let step = 0; step < 39; step++) g.advance(0.05);
            g.frame();
            const { geometries, textures } = r.info.memory;
            const other = geometries - Object.values(counts).reduce((n, m) => n + m, 0);
            rows.push({
              lap: lap + 1,
              x,
              z,
              mode,
              seconds: +g.t.toFixed(1),
              geometries,
              textures,
              ...counts,
              other,
              disposed,
              gl: r.getContext().getError(),
            });
          }
        }
      }
      r.renderBufferDirect = render;
      return { build: TWE.build, layers: Object.keys(v.batches), rows };
    });
    const dir = process.env.SHOTS || path.resolve('..', 'shots');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'resources-' + data.build + '.json'), JSON.stringify(data, null, 2));
    console.table(data.rows.filter((r, i) => i % 8 === 7));
    assert.deepEqual(errors, []);
    assert(data.rows.every((r) => r.gl === 0 && r.ground > 0 && r.park > 0));
    // Low has a single root mesh in addition to the instanced batches.
    assert(data.rows.every((r) => r.ground <= data.layers.length + 1));
    assert(data.rows.at(-1).disposed > 0);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
