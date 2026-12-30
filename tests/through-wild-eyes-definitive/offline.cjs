const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
const out = process.env.SHOTS || require('node:path').resolve('..', 'shots');
const url = (process.env.RONIN_URL || 'http://localhost:8770') + '/through-wild-eyes-definitive/';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const ctx = await b.newContext({
      viewport: { width: 1024, height: 768 },
      isMobile: true,
      hasTouch: true,
    });
    const p = await ctx.newPage(),
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 700));
    });
    p.setDefaultTimeout(90000);
    await p.goto(url + '?q=low');
    await p.waitForSelector('#ldRiver');
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    console.log(
      'ready',
      await p.evaluate(async () => [
        TWE.build,
        await caches.keys(),
        document.getElementById('offline').innerText,
      ]),
    );
    await p.screenshot({ path: out + '/menu.jpg' });
    await p.evaluate(() => {
      for (const k of ['twe-v3-save', 'through-wild-eyes.v2', 'through-wild-eyes-beta.v2'])
        localStorage.setItem(k, 'untouched');
    });
    await p.locator('#ldRiver').tap();
    await p.waitForFunction(() => window.__twe?.dusk && __twe.animal.state === 'hang');
    await p.evaluate(() => {
      window.g = __twe;
      g.renderer.setAnimationLoop(null);
      g.step(5);
      g.hud.acc = 1;
      g.frame();
      g.save.settings.subtitles = false;
      g.persist();
    });
    await p.screenshot({ path: out + '/camp.jpg' });
    await ctx.setOffline(true);
    await p.goto(url + '?q=low&autostart=1&offline=1');
    await p.waitForFunction(() => window.__twe?.started);
    console.log('offline 3D', await p.evaluate(() => [__twe.animal.state, __twe.presetName]));
    assert(
      await p.evaluate(
        () =>
          !__twe.save.settings.subtitles &&
          __twe.animal.species.id === 'flyingfox' &&
          ['twe-v3-save', 'through-wild-eyes.v2', 'through-wild-eyes-beta.v2'].every(
            (k) => localStorage.getItem(k) === 'untouched',
          ),
      ),
    );
    await p.goto(url + '?fallback=1');
    await p.tap('#mapFlight');
    await p.tap('#mfGuide');
    await p.waitForFunction(() => document.getElementById('mfStatus').textContent.includes('Checkpoint 2'));
    console.log('offline 2D');
    await p.screenshot({ path: out + '/map.jpg' });
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
