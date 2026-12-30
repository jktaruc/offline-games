// Serve an isolated site staged by tools/twe/visual-overhaul.py.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const origin = process.env.RONIN_URL || 'http://127.0.0.1:8776';
const path = '/through-wild-eyes-visual-overhaul/';
const url = origin + path + '?q=low&species=flyingfox&autostart=1';
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1024, height: 768 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    await p.route('**/favicon.ico', (route) => route.fulfill({ status: 204 }));
    p.setDefaultTimeout(120000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 800));
    });
    // Seed once on a different path. Reopening must preserve these exact values.
    await p.goto(origin + path + 'manifest.json');
    await p.evaluate(async () => {
      for (const edition of ['definitive', 'vegetation', 'vegetation-lab', 'wildlife']) {
        const key = 'twe-' + edition + '-';
        localStorage.setItem(key + 'save', 'keep');
        localStorage.setItem('ronin-mobile-input/v1/through-wild-eyes-' + edition, 'keep');
        await caches.open(key + 'keep');
      }
      await caches.open('twe-visual-overhaul-expired');
    });
    await p.goto(url);
    await p.waitForFunction(() => window.__twe?.started && navigator.serviceWorker.controller);
    await p.evaluate(() => {
      window.g = __twe;
      g.renderer.setAnimationLoop(null);
    });
    assert.equal(await p.evaluate(async () => (await navigator.serviceWorker.ready).scope), origin + path);
    await require('./controls.cjs')(p);
    const report = await p.evaluate(async () => {
      const { W, camera: cam, renderer, scene } = g,
        v = W.vegetation,
        { flow } = v;
      const { wind } = await import('../parramatta-park-v3/js/vegetation.js');
      const ensure = (ok, why) => {
        if (!ok) throw Error(why);
      };
      g.advance = () => {};
      W.P.dyn = false;
      g.rig.set('third');
      g.t = 9;
      g.eco.weather.gust = 0.8;
      g.updateWind();
      ensure(flow.time === wind.time && flow.strength === wind.strength, 'disconnected gust');
      ensure(
        flow.strength.value > 1 &&
          Math.abs(g.env.wind.x * flow.direction.value.y - g.env.wind.z * flow.direction.value.x) < 0.0001,
        'mismatched wind axis',
      );
      const fox = g.animal;
      g.placeAtStart(fox);
      const site = fox.site;
      ensure(fox.state === 'hang' && site && site.r > 0, 'no measured bark');
      const anchor = site.bottom.clone();
      g.rig.pos = null;
      g.rig.update(0.016, fox, g.input.I);
      for (let i = 0; i < 30; i++) fox.animate(1 / 30, false);
      g.frame();
      const coat = scene.userData.coat.uniforms;
      ensure(coat.sunDirection.value.distanceTo(W.atmo.dir) < 1e-6, 'coat light');
      ensure(fox.pos.equals(anchor) && flow.contact.value.y === anchor.y, 'roost mismatch');
      ensure(flow.shadow.value.w === 0 && fox.model.captureBend()[7] > 0.01, 'grip or altitude');
      const oldSun = coat.sunDirection.value.clone();
      g.clock.set(12, 0);
      g.applyLighting();
      g.setSpecies('cockatoo', { quiet: true });
      const bird = g.animal;
      bird.placeOnSite(site);
      bird.animate(0.03, false);
      g.clock.set(12, 0);
      g.applyLighting();
      g.frame();
      ensure(oldSun.distanceTo(coat.sunDirection.value) > 0.05, 'stale sun');
      ensure(bird.state === 'perch' && bird.pos.equals(site.top) && site.bottom.equals(anchor), 'bird perch');
      g.setSpecies('duck', { quiet: true });
      const duck = g.animal;
      g.placeAtStart(duck);
      duck.speed = 1;
      duck._fxT = 0;
      g.fx.trail(duck, 0.04);
      g.fx.update(0.04);
      g.frame();
      ensure(duck.state === 'swim' && flow.shadow.value.w === 0 && g.fx.rings.count, 'swimmer/wake');
      g.setSpecies('ibis', { quiet: true });
      const ibis = g.animal;
      ibis.placeOnGround(111.4, 172.8, 0.34);
      ibis.animate(0.03, false);
      g.rig.pos = null;
      g.rig.update(0.016, ibis, g.input.I);
      g.frame();
      ensure(flow.shadow.value.w > 0.4 && !W.P.shadows, 'Low contact shade');
      ensure(flow.time.value === g.t && W.water.userData.uniforms.time.value === g.t, 'time drift');
      // Compare actual pixels with the exact same light and simulation time.
      const turf = scene.getObjectByName('terrain-slice');
      const pixels = () => {
        renderer.render(scene, cam);
        return renderer.domElement.toDataURL();
      };
      for (const o of scene.children) if (!o.isLight) o.visible = o === turf;
      const shadow = pixels();
      flow.shadow.value.w = 0;
      ensure(shadow !== pixels(), 'terrain has no visible shadow');
      turf.visible = false;
      v.group.visible = true;
      const { blade, tussock } = v.batches;
      const mat = blade.instanceMatrix;
      const version = mat.version;
      const uniform = flow.contact.value;
      const point = ibis.pos.clone(),
        testPoint = point.clone();
      let nearest = Infinity;
      for (const m of [blade, tussock])
        for (let i = 0; i < m.count; i++) {
          testPoint.fromArray(m.instanceMatrix.array, i * 16 + 12);
          const d = testPoint.distanceTo(ibis.pos);
          if (d < nearest) {
            nearest = d;
            point.copy(testPoint);
          }
        }
      ensure(nearest < 3, 'test grass unavailable');
      uniform.set(point.x + 0.08, point.y, point.z, 0.48);
      const bent = pixels();
      uniform.y += 10;
      ensure(pixels() !== bent, 'blade tips not displaced');
      uniform.y = point.y;
      ensure(pixels() === bent && mat.version === version, 'contact required a rebuild or leaked state');
      ensure(renderer.getContext().getError() === 0, 'WebGL error');
      g.input.prefs.set({ sensitivity: 1.25 });
      g.save.settings.subtitles = false;
      g.persist();
      return {
        build: TWE.build,
        branch: site.id,
        radius: site.r,
        rings: g.fx.rings.count,
        blades: blade.count,
        calls: renderer.info.render.calls,
        caches: await caches.keys(),
      };
    });
    console.log(report);
    await p.context().setOffline(true);
    await p.goto(origin + path + '?q=low&autostart=1&warm=1');
    await p.waitForFunction(() => window.__twe?.started);
    const ok = await p.evaluate(async () => {
      const keys = await caches.keys();
      const preview = keys.filter((k) => k.startsWith('twe-visual-overhaul-'));
      return (
        preview.length === 1 &&
        preview[0].includes(TWE.build) &&
        __twe.W.vegetation &&
        !__twe.save.settings.subtitles &&
        __twe.animal.species.id === 'ibis' &&
        __twe.input.prefs.get().sensitivity === 1.25 &&
        ['definitive', 'vegetation', 'vegetation-lab', 'wildlife'].every(
          (edition) =>
            localStorage.getItem('twe-' + edition + '-save') === 'keep' &&
            localStorage.getItem('ronin-mobile-input/v1/through-wild-eyes-' + edition) === 'keep' &&
            keys.includes('twe-' + edition + '-keep'),
        )
      );
    });
    assert.equal(ok, true);
    assert.deepEqual(errors, []);
    console.log(
      'Combined rendering, contacts, mobile input, worker isolation and warm offline restore passed',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
