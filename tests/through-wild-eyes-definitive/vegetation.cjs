// Matched 3D captures. Serve the repository on RONIN_URL. GPU readback is included in the samples.
const { chromium } = require('playwright'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
const dir = process.env.SHOTS || '../veg',
  quality = process.env.QUALITY || 'medium',
  name = process.argv[2] || 'after';
// The wildlife camera moved the ibis eye forward. For a matched rendering
// comparison, optionally replay the earlier eye position and retain the native one.
const reference = process.env.MATCH_FIRST ? JSON.parse(fs.readFileSync(process.env.MATCH_FIRST, 'utf8')) : null;
if (reference) {
  assert.equal(reference.quality, quality);
  assert.equal(reference.views.first.camera.length, 3);
  assert(reference.views.first.camera.every(Number.isFinite));
}
const url =
  (process.env.RONIN_URL || 'http://localhost:8770') +
  '/' +
  (process.env.GAME_PATH || 'through-wild-eyes-definitive') +
  '/?q=' +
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
    const session = await b.newBrowserCDPSession();
    const gpu = async () =>
      (await session.send('SystemInfo.getProcessInfo')).processInfo.find((p) => p.type === 'GPU');
    const p = await b.newPage({ viewport: { width: 960, height: 600 }, serviceWorkers: 'block' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(0, 450));
        console.log(errors.at(-1));
      }
    });
    p.setDefaultTimeout(120000);
    await p.addInitScript(() => {
      let s = 8935;
      Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    await p.goto(url);
    await p.waitForFunction(() => window.__twe?.started);
    const out = await p.evaluate(() => {
      const game = (window.game = __twe),
        w = game.W,
        a = game.animal;
      game.renderer.setAnimationLoop(null);
      game.clock.base = new Date('2026-04-10T00:00:00Z');
      game.clock.set(8.5, 0);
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
        quality: game.presetName,
        build: TWE.build,
        bootMs: Math.round(performance.now()),
        views: {},
        resources: performance.getEntriesByType('resource').length,
        transferMiB: +(
          performance.getEntriesByType('resource').reduce((n, r) => n + r.transferSize, 0) / 1048576
        ).toFixed(2),
        renderer:
          r.getContext().getExtension('WEBGL_debug_renderer_info') &&
          r
            .getContext()
            .getParameter(r.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        gl: r.getContext().getParameter(r.getContext().VERSION),
        masks: [w.splat(111.4, 172.8), w.splat(109.4, 168)],
        terrain: [a.pos.y, w.waterLevel],
      };
    });
    console.log(out);
    assert.equal(out.quality, quality);
    fs.mkdirSync(dir, { recursive: true });
    for (const view of (process.env.VIEWS || 'ground third first canopy aerial').split(' ')) {
      const start = await gpu(),
        wall = performance.now();
      const { image, ...result } = await p.evaluate(
        async ({ view, count, eye }) => {
          const g = window.game,
            w = g.W,
            r = g.renderer,
            cam = g.camera,
            gl = r.getContext(),
            pix = new Uint8Array(4);
          const mode = ['first', 'aerial'].includes(view) ? view : 'third';
          if (view === 'fox' || view === 'roost') {
            g.setSpecies('flyingfox', { quiet: true });
            g.placeAtStart(g.animal);
            if (view === 'roost') {
              g.clock.set(10, 0);
              for (let j = 0; j < 20; j++) g.animal.animate(0.04, false);
            }
            g.applyLighting();
          } else if (g.animal.species.id !== 'ibis') g.setSpecies('ibis', { quiet: true });
          const subject = g.animal;
          subject.model.root.visible = true;
          Object.assign(g.rig, { pos: null, yawOff: 0, zoom: 1, wk: 0 });
          g.rig.set(mode);
          g.rig.pitch = 0.16;
          g.rig.update(0.016, subject, g.input.I);
          subject.animate(0, mode === 'first');
          cam.fov = mode === 'first' ? 68 : 56;
          if (view === 'fox') {
            const { x, y, z } = subject.pos,
              angle = subject.yaw + 0.68;
            cam.position.set(x - Math.sin(angle) * 0.56, y - 0.24, z - Math.cos(angle) * 0.56);
            cam.lookAt(x, y - 0.164, z);
            cam.fov = 46;
          }
          if (view === 'roost') {
            const { x, y, z } = subject.pos,
              angle = subject.yaw - 0.32;
            cam.position.set(x + Math.sin(angle) * 0.76, y - 0.33, z + Math.cos(angle) * 0.76);
            cam.lookAt(x, y - 0.2, z);
            cam.fov = 42;
          }
          if (view === 'ground' || view === 'canopy') {
            subject.model.root.visible = false;
            const x = 110.35,
              z = 170.5,
              y = w.H(x, z);
            cam.position.set(x, y + (view === 'ground' ? 0.38 : 1.15), z);
            if (view === 'ground') cam.lookAt(109.1, y + 0.45, 167.3);
            else cam.lookAt(108.9, y + 8, 166);
          }
          const nativeEye = eye ? cam.position.toArray() : null;
          if (eye) cam.position.fromArray(eye);
          cam.updateProjectionMatrix();
          cam.updateMatrixWorld();
          w.trees.update(cam, 0, true);
          const render = () => {
            r.info.reset();
            g.frame();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix);
          };
          render();
          // Use asynchronous WebGL2 timer queries where supported. Disjoint or
          // unavailable results are never substituted with wall-clock times.
          const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
          const query = timer && gl.createQuery();
          const times = [];
          if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
          for (let j = 0; j < count; j++) {
            const t = performance.now();
            render();
            times.push(+(performance.now() - t).toFixed(1));
          }
          if (query) gl.endQuery(timer.TIME_ELAPSED_EXT);
          const image = r.domElement.toDataURL('image/jpeg', 0.94);
          let gpuMs = null;
          if (query) {
            for (let i = 0; i < 20 && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE); i++)
              await new Promise((resolve) => setTimeout(resolve, 5));
            if (
              gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) &&
              !gl.getParameter(timer.GPU_DISJOINT_EXT)
            )
              gpuMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / (count * 1e6);
            gl.deleteQuery(query);
          }
          const ms = times.reduce((x, y) => x + y) / times.length;
          return {
            camera: cam.position.toArray(),
            ...(nativeEye ? { nativeEye } : {}),
            quaternion: cam.quaternion.toArray(),
            fov: cam.fov,
            gpuMs,
            timerAvailable: !!timer,
            times,
            ms: Math.round(ms),
            fps: +(1000 / ms).toFixed(2),
            calls: r.info.render.calls,
            triangles: r.info.render.triangles,
            ...r.info.memory,
            heapMiB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(2),
            plants: w.vegetation?.stats,
            image,
          };
        },
        {
          view,
          count: +(process.env.SAMPLES || 3),
          eye: view === 'first' && reference ? reference.views.first.camera : null,
        },
      );
      const end = await gpu();
      if (start && end && start.id === end.id) {
        // CPU seconds used by the Chromium GPU process per second of wall
        // time, including the warm-up and capture. This is not hardware GPU %.
        result.gpuProcessCpuCores = +(
          ((end.cpuTime - start.cpuTime) * 1000) /
          (performance.now() - wall)
        ).toFixed(2);
      }
      const base = dir + '/' + name + '-' + quality;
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
