const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('node:assert/strict');
// Run against the staged preview, using the same origin as visual-overhaul.cjs.
// Inspect actor visibility before frustum culling. The counters are decisions
// by the flock controller, not a count of visible pixels.
const origin = process.env.RONIN_URL || 'http://127.0.0.1:8780';
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    });
    p.setDefaultTimeout(120000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      let n = 8123;
      Math.random = () => (n = (n * 16807) % 2147483647) / 2147483647;
    });
    await p.goto(origin + '/through-wild-eyes-visual-overhaul/?q=low&species=flyingfox&autostart=1');
    await p.waitForFunction(() => window.__twe?.started);
    const stats = await p.evaluate(async () => {
      const g = __twe;
      g.renderer.setAnimationLoop(null);
      g.advance = () => {};
      g.W.P.dyn = false;
      g.clock.base = new Date('2026-04-10T00:00:00Z');
      g.clock.set(8.5, 0);
      g.applyLighting();
      g.t = 6;
      const flocks = [
        ['cockatoo', g.flock.birds, 250],
        ['duck', g.ducks.birds, 220],
        ['ibis', g.ibises.birds, 230],
        ['possum', g.possums.list, 160],
        ['waterdragon', g.dragons.list, 140],
        ['kookaburra', [...g.kookas.list, g.kookas.rival], 240],
      ];
      const report = {},
        view = {},
        birds = [];
      for (const [id, list, limit] of flocks) {
        let r = (report[id] = {
          count: list.length,
          steps: 0,
          culled: 0,
          flashes: 0,
          stale: 0,
          hiddenPoses: 0,
        });
        for (const a of list) {
          const model = a.model,
            pose = model.pose;
          model.pose = function (...args) {
            if (!model.root.visible) r.hiddenPoses++;
            return pose.apply(this, args);
          };
          birds.push({ id, a, r, limit });
        }
      }

      for (const id of ['flyingfox', 'cockatoo', 'duck', 'ibis', 'possum', 'waterdragon', 'kookaburra']) {
        g.setSpecies(id, { quiet: true });
        // In the featured preview, inspect the five NPC habitats by moving
        // the camera to the flock. Never grant player control to an NPC.
        const habitat = g.animal.species.id === id ? null : flocks.find(([key]) => key === id)[1][0];
        g.placeAtStart(g.animal);
        g.rig.set('third');
        g.rig.pos = null;
        g.step(5);
        const v = (view[id] = { culled: 0, flashes: 0, peak: 0 });

        for (let i = 0; i < 48; i++) {
          if (habitat) g.camera.position.copy(habitat.pos);
          const expected = birds.map(
            ({ a, limit }) => !a.parked && a.pos.distanceTo(g.camera.position) < limit,
          );
          g.step(1);
          let shown = 0;
          for (const [k, { r, a }] of birds.entries()) {
            const root = a.model.root;
            r.steps++;
            if (!expected[k]) {
              r.culled++;
              v.culled++;
              if (root.visible) {
                r.flashes++;
                v.flashes++;
                shown++;
              }
            } else if (!root.visible || root.position.distanceTo(a.pos) > 0.002) r.stale++;
          }
          v.peak = Math.max(shown, v.peak);
        }
      }
      // Cut back to a moving flock between its staggered AI ticks. Exercise
      // the actual browser models (including the duck's canvas texture).
      const { flockTick } = await import(new URL('./js/perf.js?v=' + TWE.build, location.href).href);
      for (const [id, list, limit] of flocks) {
        if (!['cockatoo', 'ibis', 'kookaburra', 'duck'].includes(id)) continue;
        const a = list[0],
          root = a.model.root,
          step = id === 'cockatoo' ? 4 : 3;
        a.state = 'ground';
        flockTick(a, 10, limit, 1, 1, 0.03);
        a.animate(0.03, false);
        const z = a.pos.z;
        for (let phase = 1; phase <= 12; phase++) {
          if (flockTick(a, limit, limit, step, phase, 0.03)) {
            a.state = 'fly';
            a.pos.z -= 1;
            a.animate(step * 0.03, false);
          }
          if (root.visible) throw Error(id + ' reappeared outside range');
        }
        if (Math.abs(z - a.pos.z - 12 / step) > 1e-6) throw Error(id + ' changed AI cadence');
        const pose = a.model.pose;
        let calls = 0;
        a.model.pose = function (...args) {
          calls++;
          return pose.apply(this, args);
        };
        if (flockTick(a, limit - 1, limit, step, 1, 0.03)) throw Error(id + ' advanced extra simulation');
        if (!root.visible || !root.position.equals(a.pos) || calls !== 1 || a._xs)
          throw Error(id + ' stale pose');
        if (!flockTick(a, 12, limit, 1, 2, 0.03)) throw Error(id + ' missed close update');
        a.animate(0.03, false);
        root.traverse((m) => {
          if (m.isMesh && !m.castShadow) throw Error(id + ' missing shadow');
        });
      }
      return { build: TWE.build, report, view };
    });
    if (process.env.SHOTS)
      fs.writeFileSync(process.env.SHOTS + '/visibility.json', JSON.stringify(stats, null, 2));
    console.log(stats);
    for (const [id, r] of Object.entries(stats.report)) {
      assert(r.count && r.culled > 0 && r.culled < r.steps, id + ' must cross the culling threshold');
      assert.equal(r.flashes, 0, id + ' revealed by a pose update');
      assert.equal(r.hiddenPoses, 0, id + ' animated while hidden');
      assert.equal(r.stale, 0, id + ' returned at a stale position');
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
