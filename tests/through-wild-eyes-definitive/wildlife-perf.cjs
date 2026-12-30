// Serial, fresh mobile contexts. Run without competing browser jobs.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const origin = process.env.WILDLIFE_ORIGIN || 'http://127.0.0.1:8771';
const folder = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-precise-memory-info'],
  });
  try {
    for (const label of ['baseline', 'wildlife']) {
      const ctx = await browser.newContext({
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
        isMobile: true,
      });
      const page = await ctx.newPage();
      const errors = [];
      page.setDefaultTimeout(120000);
      page.on('pageerror', (e) => errors.push(e.message));
      const path = '/through-wild-eyes-' + label + '/';
      const url = origin + path + '?q=low&autostart=1&species=flyingfox';
      await page.goto(origin + '/lab/?manual');
      await page.waitForFunction(() => window.lab);
      await page.evaluate(async (label) => {
        document.querySelector('#version').selectedIndex = +(label === 'baseline');
        lab.select('flyingfox', 'Fly');
        lab.view(0.8, 0.54);
        localStorage.setItem('twe-definitive-save', 'canary');
        localStorage.setItem('twe-vegetation-save', 'canary');
        await caches.open('twe-definitive-canary');
        await caches.open('twe-vegetation-canary');
      }, label);
      const bench = async (world) => {
        const cdp = await ctx.newCDPSession(page);
        await cdp.send('HeapProfiler.collectGarbage');
        const stats = await page.evaluate(async (world) => {
          const renderer = world ? __twe.renderer : lab.renderer;
          const times = [],
            bytes = [];
          for (let i = 0; i < 40; i++) {
            const t = await new Promise(requestAnimationFrame);
            if (!world) {
              lab.advance(1 / 60);
              lab.draw();
            }
            if (i >= 9) times.push(t - last);
            var last = t;
            bytes.push(performance.memory.usedJSHeapSize);
          }
          times.sort((a, b) => a - b);
          const { triangles, calls } = renderer.info.render;
          const { width, height } = renderer.domElement;
          return {
            width,
            height,
            medianMs: times[15],
            p95Ms: times[29],
            samples: times.length,
            triangles,
            calls,
            heapPeak: Math.max(...bytes),
            ...renderer.info.memory,
          };
        }, world);
        await cdp.detach();
        return stats;
      };
      const labStats = await bench(false);
      await page.goto(url);
      await page.waitForFunction(() => window.__twe?.started && navigator.serviceWorker.controller);
      const world = await bench(true);
      const data = { lab: labStats, world };
      console.log(label, data);
      if (folder) {
        fs.writeFileSync(folder + '/' + label + '.json', JSON.stringify(data, null, 2));
        await page.screenshot({ path: folder + '/' + label + '.jpg' });
      }
      const scope = await page.evaluate(async (label) => {
        __twe.save.settings.subtitles = false;
        __twe.persist();
        const keys = await caches.keys();
        return {
          scope: (await navigator.serviceWorker.ready).scope,
          untouched: ['definitive', 'vegetation'].every(
            (k) =>
              keys.includes('twe-' + k + '-canary') &&
              localStorage.getItem('twe-' + k + '-save') === 'canary',
          ),
          saved:
            !!localStorage.getItem('twe-' + label + '-save') &&
            keys.some((k) => k.startsWith('twe-' + label + '-')),
        };
      }, label);
      assert.deepEqual(scope, { scope: origin + path, untouched: true, saved: true });
      await ctx.setOffline(true);
      await page.goto(url + '&warm=1');
      await page.waitForFunction(() => window.__twe?.started);
      assert.equal(await page.evaluate(() => __twe.save.settings.subtitles), false);
      console.log(label, 'warm reopen and namespace isolation passed');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
})();
