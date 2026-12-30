// Verify the default independently of any saved preference or query override.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PW_MODULE || 'playwright');
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200));
    });
    p.setDefaultTimeout(150000);
    await p.goto((process.env.RONIN_URL || 'http://localhost:8770') + '/through-wild-eyes-powerhouse/');
    await p.locator('#riverDemo').tap();
    await p.waitForFunction(() => window.__twe?.journey);
    const details = await p.evaluate(() => {
      const g = __twe;
      g.renderer.setAnimationLoop(null);
      g.step(200);
      g.frame();
      return [
        g.presetName,
        g.W.P.shadows,
        g.W.P.treeHi,
        g.W.P.grass,
        !!g.W.composer,
        g.journey.auto,
        g.animal.state,
        g.W.P.dyn,
      ];
    });
    console.log(details);
    assert.deepEqual(details, ['ultra', 4096, 110, 2800, true, true, 'fly', false]);
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/ultra.jpg' });
    assert.deepEqual(errors, []);
    console.log('Ultra route passed');
  } finally {
    await b.close();
  }
})();
