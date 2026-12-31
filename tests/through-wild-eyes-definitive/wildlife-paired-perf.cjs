// Serve the previous and candidate Pages trees on separate loopback ports.
// Measurements include a synchronising readPixels. Use one browser at a time.
const { chromium } = require('playwright');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
const [, , published, candidate, folder] = process.argv;
assert(published && candidate && folder, 'Pass previous origin, candidate origin and output folder');
fs.mkdirSync(folder, { recursive: true });
// The combined preview currently exposes only these two player rigs.
const airborne = process.argv.includes('--flight');
const quality = process.argv.includes('--high') ? 'high' : 'low';
const ids = airborne || process.argv.includes('--featured')
  ? ['flyingfox', 'cockatoo']
  : ['flyingfox', 'cockatoo', 'duck', 'ibis', 'possum', 'waterdragon', 'kookaburra'];
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-precise-memory-info', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  const session = await browser.newBrowserCDPSession();
  const processStats = async () =>
    (await session.send('SystemInfo.getProcessInfo')).processInfo.find((p) => p.type === 'GPU');
  const cameras = {};
  try {
    for (const [label, origin] of [
      ['before', published],
      ['after', candidate],
    ]) {
      const ctx = await browser.newContext({
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
        isMobile: true,
        serviceWorkers: 'block',
      });
      const page = await ctx.newPage(),
        errors = [];
      page.setDefaultTimeout(150000);
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(() => {
        let seed = 8123;
        Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      });
      await page.goto(
        origin + '/through-wild-eyes-visual-overhaul/?q=' + quality + '&autostart=1&species=flyingfox',
        { waitUntil: 'domcontentloaded' },
      );
      await page.waitForFunction(() => window.__twe?.started);
      const run = await page.evaluate(() => {
        window.g = __twe;
        g.renderer.setAnimationLoop(null);
        g.W.P.dyn = false;
        // step() owns simulation time. The real-time advance in frame() would
        // otherwise move the camera again after it was pinned, especially on water.
        g.advance = () => {};
        g.clock.base = new Date('2026-04-10T00:00:00Z');
        g.clock.set(8.5, 0);
        g.applyLighting();
        g.t = 6;
        const gl = g.renderer.getContext(),
          dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const pixel = new Uint8Array(4);
        window.read = () => gl.readPixels(20, 20, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        return {
          build: TWE.build,
          bootMs: performance.now(),
          renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unavailable',
          size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          runs: [],
        };
      });
      console.log(label, run.build, run.bootMs);
      const cdp = await ctx.newCDPSession(page);
      for (const id of ids) {
        const { camera, image } = await page.evaluate(
          ({ id, match, airborne }) => {
            g.setSpecies(id, { quiet: true });
            if (g.animal.species.id !== id) throw Error('Unavailable player rig: ' + id);
            g.placeAtStart(g.animal);
            g.rig.set('third');
            g.rig.pos = null;
            if (airborne) {
              const a = g.animal;
              if (!a.act('takeoff')) throw Error('Cannot launch ' + id);
              a.pos.y += 28;
              const anchor = a.pos.clone();
              a.boost = a.vy = a.pitch = 0;
              a.speed = a.F.cruise;
              // Hold translation fixed for comparable camera and vegetation
              // coverage. Run the actual flight step and wing poses each frame.
              window.advanceSample = () => {
                g.input.held.primary = true;
                g.step(1);
                if (a.state !== 'fly' || !a.flapping || !a.model.root.visible)
                  throw Error('Lost powered flight ' + id);
                a.model.root.position.copy(anchor);
                a.pos.copy(anchor);
              };
              for (let j = 0; j < 20; j++) window.advanceSample();
            } else {
              window.advanceSample = () => g.step(1);
              g.step(5);
            }
            g.rig.update(0.04, g.animal, g.input.read());
            g.hud.update(0.12);
            const cam = g.camera;
            const target = match || {
              position: cam.position.toArray(),
              rotation: cam.quaternion.toArray(),
              fov: cam.fov,
            };
            window.pinView = () => {
              cam.position.fromArray(target.position);
              cam.quaternion.fromArray(target.rotation);
              cam.fov = target.fov;
              cam.updateProjectionMatrix();
            };
            window.pinView();
            g.frame();
            window.read();
            return {
              camera: {
                position: cam.position.toArray(),
                rotation: cam.quaternion.toArray(),
                fov: cam.fov,
              },
              image: g.renderer.domElement.toDataURL('image/png').split(',')[1],
            };
          },
          { id, match: cameras[id], airborne },
        );
        if (label === 'before') cameras[id] = camera;
        else assert.deepEqual(camera, cameras[id]);
        fs.writeFileSync(folder + '/' + label + '-' + id + '.png', Buffer.from(image, 'base64'));
        await cdp.send('HeapProfiler.collectGarbage');
        const start = await processStats(),
          wall = performance.now();
        const sample = await page.evaluate(async () => {
          const r = g.renderer,
            gl = r.getContext(),
            times = [];
          // Include the world, shadows and post-processing. With automatic
          // resets the final full-screen pass alone reports a single draw.
          const autoReset = r.info.autoReset;
          r.info.autoReset = false;
          const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
          const query = timer && gl.createQuery();
          let heap = 0,
            glMs = null;
          for (let i = 0; i < 15; i++) {
            await new Promise(requestAnimationFrame);
            if (i === 3 && query) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
            const t = performance.now();
            window.advanceSample();
            window.pinView();
            r.info.reset();
            g.frame();
            window.read();
            if (i >= 3) times.push(performance.now() - t);
            heap = Math.max(heap, performance.memory.usedJSHeapSize);
          }
          if (query) {
            gl.endQuery(timer.TIME_ELAPSED_EXT);
            for (let j = 0; j < 25 && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE); j++)
              await new Promise((resolve) => setTimeout(resolve, 5));
            if (
              gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) &&
              !gl.getParameter(timer.GPU_DISJOINT_EXT)
            )
              glMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / (times.length * 1e6);
            gl.deleteQuery(query);
          }
          if (g.animal.flapping) g.input.held.primary = false;
          times.sort((a, b) => a - b);
          const { calls, triangles } = r.info.render;
          r.info.autoReset = autoReset;
          return {
            calls,
            triangles,
            medianMs: +((times[5] + times[6]) / 2).toFixed(2),
            maxMs: +times[11].toFixed(2),
            heapMiB: +(heap / 1048576).toFixed(1),
            ...r.info.memory,
            glMs,
            error: gl.getError(),
            times,
          };
        });
        const end = await processStats();
        const cores =
          start && end && start.id === end.id
            ? ((end.cpuTime - start.cpuTime) * 1000) / (performance.now() - wall)
            : null;
        assert(sample.calls > 0 && !sample.error);
        run.runs.push({ id, airborne, camera, cores, ...sample });
        fs.writeFileSync(folder + '/' + label + '.json', JSON.stringify(run, null, 2));
        console.log(id, sample.calls, sample.triangles, sample.medianMs, sample.heapMiB);
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
