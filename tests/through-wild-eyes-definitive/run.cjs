const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
const out = process.env.SHOTS || require('node:path').resolve('..', 'shots');
const url =
  (process.env.RONIN_URL || 'http://localhost:8770') +
  '/through-wild-eyes-definitive/?q=low&autostart=1&species=flyingfox';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 400));
    });
    page.setDefaultTimeout(90000);
    await page.route('**/__definitive_embed', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body:
          '<link rel="icon" href="data:,"><iframe width=768 height=1024 src="' +
          url +
          '&fallback=1"></iframe>',
      }),
    );
    await page.goto(new URL('/__definitive_embed', url).href);
    const f = page.frameLocator('iframe');
    await f.locator('#mapFlight').click();
    await f.locator('#mfGuide').click();
    assert.equal(await f.locator('#mfGuide').innerText(), 'Take control');
    console.log('iframe ok');
    await page.goto(url);
    await page.waitForFunction(() => window.__twe?.started);
    await page.evaluate(() => {
      window.g = __twe;
      g.renderer.setAnimationLoop(null);
    });
    await require('./controls.cjs')(page);
    await page.evaluate(() => {
      g.hud.openMenu();
      let box = document.querySelector('#menu .box');
      box.scrollTop = 500;
      if (box.scrollTop < 200) throw Error('menu');
      g.hud.closeMenu();
      g.placeAtStart(g.animal);
      g.rig.pos = null;
      g.rig.zoom = 1;
      g.step(30);
      g.hud.acc = 1;
      g.frame();
    });
    await page.screenshot({ path: out + '/portrait.jpg' });
    await require('./social.cjs')(page);
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.evaluate(() => {
      g.W.resize();
      g.setMode('river');
      g.step(1);
      g.onAction('autopilot');
      g.input.keys.KeyA = true;
      g.step(1);
      g.input.keys.KeyA = false;
      if (g.dusk.assist) throw Error('steering takeover');
    });
    await require('./river.cjs')(page);
    // Last, exercise the simulation across all modes. There is no reason
    // to rasterise the intermediate sky rebuilds before the city capture.
    await require('./matrix.cjs')(page);
    assert.deepEqual(errors, []);
    console.log('game checks passed');
  } finally {
    await browser.close();
  }
})();
