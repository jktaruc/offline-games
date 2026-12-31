// Matched 3D captures. Serve the repository on RONIN_URL. GPU readback is included in the samples.
const { chromium } = require('playwright'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
const dir = process.env.SHOTS || '../veg',
  quality = process.env.QUALITY || 'medium',
  name = process.argv[2] || 'after';
const url =
  (process.env.RONIN_URL || 'http://localhost:8770') +
  '/through-wild-eyes-vegetation/?q=' +
  quality +
  '&species=ibis&autostart=1';
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader',
      '--enable-precise-memory-info',
    ],
  });
  try {
    const errors = [];
    const reseed = process.env.RESEED_RESIDENTS === '1';
    async function setup(url) {
      const p = await b.newPage({ viewport: { width: 960, height: 600 }, serviceWorkers: 'block' });
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('console', (m) => {
        if (m.type() === 'error') {
          errors.push(m.text().slice(0, 450));
          console.log(errors.at(-1));
        }
      });
      p.setDefaultTimeout(120000);
      await p.addInitScript((reseed) => {
        // The original driver could advance the simulation a different number of
        // times before Playwright stopped the loop on each page. Hold the first
        // frame until the camera, sun and resident animals are initialised.
        Object.defineProperty(window, '__twe', {
          configurable: true,
          set(g) {
            Object.defineProperty(window, '__twe', { value: g, writable: true, configurable: true });
            g.frame = () => {};
            // Three object IDs consume Math.random. In an optional second
            // trial give park life its own stream after woodland setup,
            // regardless of the number of vegetation buffers allocated.
            if (reseed)
              Object.defineProperty(g, 'scene', {
                configurable: true,
                set(scene) {
                  Object.defineProperty(g, 'scene', {
                    value: scene,
                    enumerable: true,
                    configurable: true,
                    writable: true,
                  });
                  if (!g.W?.vegetation) throw Error('Unexpected host scene setup order');
                  s = 41087;
                  window.residentsReset = true;
                },
              });
          },
        });
        let s = 8935;
        Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
      }, reseed);
      // Wildlife uses the UTC date during boot, before the scene clock is set.
      // Pin that seed across runs without freezing frame timers or performance.now().
      if (reseed) await p.clock.setFixedTime(new Date('2026-04-10T00:00:00Z'));
      await p.goto(url);
      await p.waitForFunction(() => window.__twe?.started);
      if (reseed) assert(await p.evaluate(() => window.residentsReset));
      const out = await p.evaluate(
        (hour) => {
          const game = (window.game = __twe),
            w = game.W,
            a = game.animal;
          game.renderer.setAnimationLoop(null);
          delete game.frame;
          game.advance(1 / 60);
          game.clock.base = new Date('2026-04-10T00:00:00Z');
          game.clock.set(hour, 0);
          game.applyLighting();
          game.t = 6;
          game.advance = () => {};
          w.P.dyn = false;
          game.renderer.setPixelRatio((w.pr = game.pr = game.presetName === 'low' ? 0.64 : 1));
          w.resize();
          a.placeOnGround(111.4, 172.8, 0.34);
          const r = game.renderer;
          r.info.autoReset = false;
          return {
            hour,
            residentDay: Math.floor(Date.now() / 86400000),
            quality: game.presetName,
            build: TWE.build,
            bootMs: Math.round(performance.now()),
            views: {},
            gl: r.getContext().getParameter(r.getContext().VERSION),
            masks: [w.splat(111.4, 172.8), w.splat(109.4, 168)],
            terrain: [a.pos.y, w.waterLevel],
          };
        },
        Number(process.env.SOLAR_HOUR || 8.5),
      );
      console.log(out);
      assert.equal(out.quality, quality);
      if (reseed) assert.equal(out.residentDay, Date.UTC(2026, 3, 10) / 86400000);
      return { p, out };
    }
    // Playwright's fixed date can hide Chromium's performance.memory.
    // Collect a live JS reading outside the timed draws in that case.
    async function fillMemory(page, result) {
      if (Number.isFinite(result.heapMiB)) return;
      const cdp = await page.context().newCDPSession(page);
      try {
        const { usedSize } = await cdp.send('Runtime.getHeapUsage');
        result.heapMiB = +(usedSize / 1048576).toFixed(2);
      } finally {
        await cdp.detach();
      }
    }
    const capture = (p, view, count) =>
      p.evaluate(
        ({ view, count, stills }) => {
          const g = window.game,
            w = g.W,
            r = g.renderer,
            cam = g.camera,
            a = g.animal,
            gl = r.getContext(),
            pix = new Uint8Array(4);
          const sites = {
            // At branch height, through the outer sprays and down into the crown.
            sprig: [104.2, 171.6, 110.2, 165.2, 6.4, 6.1, 50],
            fork: [109.2, 170.2, 106, 166, 4.95, 6.4, 55],
            highbank: [275, 243, 180, 176, 34, 8, 45],
            sun: [102, 173, 112, 167, 1.26, 4.7, 65],
            floor: [112.6, 169.4, 109, 167.9, 0.32, 0.25, 59],
            ridge: [309, 269, 172, 177, 4, 6, 32],
            horizon: [268, 266, 257, 88, 9, 9, 23],
            meadow: [244, 259, 122, 204, 1.1, 1.65, 53],
            verge: [277, 87, 263, 81, 0.52, 0.4, 54],
            shade: [287, 85, 258, 75, 0.69, 1.1, 51],
            grove: [449.8, 180.8, 425, 177, 0.95],
            river: [443.8, 166.1, 459.1, 156.7, 0.78],
            path: [418.36, 219.17, 420.87, 237.56, 1.27],
            bank: [275, 84, 267.6, 70.5, 0.85],
            log: [109.56, 168.84, 109.79, 169.68, 0.46, 0.13, 52],
            bracket: [110.4, 170.41, 110.15, 169.53, 0.42, 0.15, 48],
            roots: [108.04, 169.82, 109.6, 168.26, 0.34],
          };
          const site = sites[view];
          if (site) a.placeOnGround(site[0], site[1], 0);
          else a.placeOnGround(111.4, 172.8, 0.34);
          const mode = ['first', 'aerial'].includes(view) ? view : 'third';
          g.rig.pos = null;
          g.rig.set(mode);
          g.rig.pitch = 0.16;
          g.rig.update(0.016, a, g.input.I);
          a.animate(0, mode === 'first');
          cam.fov = mode === 'first' ? 68 : 56;
          if (view === 'ground' || view === 'canopy') {
            a.model.root.visible = false;
            const x = 110.35,
              z = 170.5,
              y = w.H(x, z);
            cam.position.set(x, y + (view === 'ground' ? 0.38 : 1.15), z);
            if (view === 'ground') cam.lookAt(109.1, y + 0.45, 167.3);
            else cam.lookAt(108.9, y + 8, 166);
          }
          if (site) {
            const [x, z, tx, tz, eye] = site,
              y = Math.max(w.waterLevel, w.H(x, z));
            a.model.root.visible = false;
            cam.position.set(x, y + eye, z);
            cam.lookAt(tx, y + (site[5] ?? (view === 'roots' ? 0.06 : eye + 0.2)), tz);
            cam.fov = site[6] ?? 56;
          }
          cam.updateProjectionMatrix();
          cam.updateMatrixWorld();
          w.trees.update(cam, 0, true);
          const render = () => {
            r.info.reset();
            g.frame();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix);
          };
          render();
          // Keep the exact draw function for interleaved before/after trials.
          if (!count) window.renderSample = render;
          const times = [];
          for (let j = 0; j < count; j++) {
            const t = performance.now();
            render();
            times.push(+(performance.now() - t).toFixed(1));
          }
          const ms = times.reduce((x, y) => x + y, 0) / (times.length || 1);
          return {
            camera: cam.position.toArray(),
            fov: cam.fov,
            heading: cam.quaternion.toArray(),
            treeLevels: { ...w.trees.stats },
            times,
            ms: Math.round(ms),
            fps: +(1000 / ms).toFixed(2),
            calls: r.info.render.calls,
            triangles: r.info.render.triangles,
            ...r.info.memory,
            heapMiB: +(performance.memory?.usedJSHeapSize / 1048576).toFixed(2),
            plants: w.vegetation?.stats,
            image: (count || stills) && r.domElement.toDataURL('image/jpeg', 0.94),
          };
        },
        { view, count, stills: process.env.PAIRED_STILLS === '1' },
      );
    fs.mkdirSync(dir, { recursive: true });
    const views = (process.env.VIEWS || 'ground third first canopy aerial').split(' ');
    const base = dir + '/' + name + '-' + quality;
    const referenceURL = process.env.BASELINE_URL
      ? new URL(new URL(url).pathname + new URL(url).search, process.env.BASELINE_URL).href
      : null;
    // The first tab pays for Chromium's initial WebGL setup. Use a fresh
    // process in the opposite order for a separate startup comparison.
    if (process.env.REVERSE_BOOT === '1') {
      assert(referenceURL, 'REVERSE_BOOT requires BASELINE_URL');
      const before = await setup(referenceURL);
      const after = await setup(url);
      fs.writeFileSync(base + '.json', JSON.stringify({ first: before.out, second: after.out }, null, 2));
      assert.deepEqual(errors, []);
      return;
    }
    const current = await setup(url);
    const { p, out } = current;
    const ref = referenceURL ? await setup(referenceURL) : null;
    if (process.env.SHADOW_PIXELS === '1') {
      await require('./vegetation-shadows.cjs')(current, base, capture);
      assert.deepEqual(errors, []);
      return;
    }
    if (process.env.STAND_PIXELS === '1') {
      await require('./vegetation-pixels.cjs')(current, base, capture);
      assert.deepEqual(errors, []);
      return;
    }
    if (process.env.VEGETATION_MEMORY === '1') {
      await require('./vegetation-memory.cjs')(current, base, capture);
      assert.deepEqual(errors, []);
      return;
    }
    if (process.env.WALK === '1') {
      await require('./vegetation-walk.cjs')(current, base, ref);
      assert.deepEqual(errors, []);
      return;
    }
    // A low flight above the river flat. Use the same held game, resident
    // animals and light as the stills. The view crosses the tree LOD rings.
    if (process.env.FLIGHT === '1') {
      assert(ref, 'FLIGHT requires BASELINE_URL');
      const laps = Number(process.env.FLIGHT_LAPS || 1);
      assert(Number.isInteger(laps) && laps >= 1 && laps <= 5);
      const trial = {
        quality,
        before: ref.out.build,
        after: out.build,
        residentDay: out.residentDay,
        reseed,
        laps,
        frames: [],
      };
      for (const tab of [ref.p, p]) {
        await tab.evaluate(async () => {
          const { wind } = await import('../parramatta-park-v3/js/vegetation.js');
          window.flightFade = wind.fade.value;
        });
      }
      for (let frame = -1; frame < 12 * laps; frame++) {
        const draw = async (page, label) => {
          const { image, ...sample } = await page.evaluate(
            (i) => {
              const g = window.game,
                w = g.W,
                cam = g.camera,
                r = g.renderer;
              const gl = r.getContext(),
                pixel = new Uint8Array(4);
              g.animal.model.root.visible = false;
              const x = 276 - i * 2.3,
                z = 271 - i * 5.6;
              cam.position.set(x, 38 + i * 0.45, z);
              // Match camera.js when moving an animal-eye lens manually.
              window.flightFade.set(cam.position.x, cam.position.y, cam.position.z, 2.2);
              cam.lookAt(x + 6, 16, z - 98);
              cam.fov = 61;
              cam.updateProjectionMatrix();
              cam.updateMatrixWorld();
              g.t = 6 + i * 0.21;
              r.info.reset();
              const t = performance.now();
              w.trees.update(cam, 0, true);
              g.frame();
              gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
              const ms = +(performance.now() - t).toFixed(1);
              return {
                camera: cam.position.toArray(),
                heading: cam.quaternion.toArray(),
                ms,
                calls: r.info.render.calls,
                triangles: r.info.render.triangles,
                trees: { ...w.trees.stats },
                ...r.info.memory,
                image: [0, 6, 11].includes(i) ? r.domElement.toDataURL('image/jpeg', 0.94) : null,
              };
            },
            Math.max(0, frame % 12),
          );
          if (image && frame >= 0)
            fs.writeFileSync(
              base + '-flight-' + label + '-' + frame + '.jpg',
              Buffer.from(image.split(',')[1], 'base64'),
            );
          return sample;
        };
        const pair = {};
        for (const side of (frame + Math.floor(frame / 12)) % 2 ? ['before', 'after'] : ['after', 'before'])
          pair[side] = await draw(side === 'before' ? ref.p : p, side);
        for (const key of ['camera', 'heading', 'trees'])
          assert.deepEqual(pair.before[key], pair.after[key], key);
        assert(pair.after.trees.imp > 0 && pair.after.triangles > 0);
        if (frame >= 0) trial.frames.push(pair);
      }
      fs.writeFileSync(base + '-flight.json', JSON.stringify(trial, null, 2));
      assert.deepEqual(errors, []);
      return;
    }
    // Optional A/B timing. Warm both pages at the same site, then alternate
    // which build draws first. Never overlap the two GPU readbacks.
    if (ref) {
      const trial = {
        quality,
        before: ref.out.build,
        after: out.build,
        residentDay: out.residentDay,
        views: {},
      };
      const pages = [ref.p, p];
      for (const view of views) {
        const a = await capture(ref.p, view, 0);
        const b = await capture(p, view, 0);
        for (const k of ['camera', 'heading', 'fov', 'treeLevels']) assert.deepEqual(a[k], b[k], k);
        const samples = { before: [], after: [] };
        for (let j = 0; j < +(process.env.SAMPLES || 4); j++)
          for (const side of [j % 2, 1 - (j % 2)]) {
            const ms = await pages[side].evaluate(() => {
              const t = performance.now();
              window.renderSample();
              return +(performance.now() - t).toFixed(1);
            });
            samples[side ? 'after' : 'before'].push(ms);
          }
        if (process.env.PAIRED_STILLS === '1') {
          // Use the same held frame for each image and its timed renders.
          // JPEG encoding and file I/O are outside the timed sections.
          for (const [label, page, shot] of [
            ['before', ref, a],
            ['after', current, b],
          ]) {
            const { image, ...stats } = shot;
            await fillMemory(page.p, stats);
            const times = samples[label];
            const mean = times.reduce((sum, t) => sum + t, 0) / times.length;
            page.out.views[view] = { ...stats, times, ms: +mean.toFixed(1), fps: +(1000 / mean).toFixed(2) };
            const prefix = base + '-' + label;
            fs.writeFileSync(prefix + '-' + view + '.jpg', Buffer.from(image.split(',')[1], 'base64'));
            fs.writeFileSync(prefix + '.json', JSON.stringify(page.out, null, 2));
          }
        }
        trial.views[view] = samples;
        console.log(view, samples);
        fs.writeFileSync(base + '.json', JSON.stringify(trial, null, 2));
      }
      assert.deepEqual(errors, []);
      return;
    }
    for (const view of views) {
      const { image, ...result } = await capture(p, view, +(process.env.SAMPLES || 3));
      await fillMemory(p, result);
      fs.writeFileSync(base + '-' + view + '.jpg', Buffer.from(image.split(',')[1], 'base64'));
      out.views[view] = result;
      fs.writeFileSync(base + '.json', JSON.stringify(out, null, 2));
      console.log(view, result);
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
