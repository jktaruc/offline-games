// The film link should work without going through the animal picker.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url =
  (process.env.RONIN_URL || 'http://localhost:8770') +
  '/through-wild-eyes-definitive/?mode=tour&autostart=1&species=flyingfox&q=low';
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(90000);
    await p.goto(url);
    await p.waitForFunction(
      () => window.__twe?.autopilot?.on && document.getElementById('tNote').textContent,
    );
    await p.waitForFunction(() => document.body.classList.contains('film'));
    await p.evaluate(() => {
      window.g = __twe;
      g.renderer.setAnimationLoop(null);
    });
    const picture = async (name) => {
      if (!process.env.SHOTS) return;
      await p.screenshot({ path: process.env.SHOTS + '/' + name + '.jpg', quality: 90 });
    };
    await p.waitForFunction(() =>
      ['tDeck', 'tourBar', 'topR'].every(
        (id) => getComputedStyle(document.getElementById(id)).opacity === '0',
      ),
    );
    await picture('watch');
    const tapView = () => p.touchscreen.tap(400, 340);
    await tapView();
    await p.waitForSelector('body.watching:not(.film)');
    assert(await p.evaluate(() => g.autopilot.on && g.animal.species.id === 'flyingfox'));
    await p.tap('#tNotes');
    assert(await p.locator('#tCaption').isHidden());
    await tapView();
    await p.waitForSelector('body.film');
    await tapView();
    await p.tap('#tNotes');
    await p.tap('#tPause');
    await picture('controls');
    assert(await p.evaluate(() => g.tour.hold && g.autopilot.on));
    for (const [width, height] of [
      [1024, 768],
      [768, 1024],
      [390, 844],
      [844, 390],
      [320, 568],
      [568, 320],
    ]) {
      await p.setViewportSize({ width, height });
      const bounds = await p.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        const rect = (id) => document.getElementById(id).getBoundingClientRect();
        const note = document.getElementById('tNote');
        const original = note.textContent;
        const root = document.documentElement;
        root.style.setProperty('--ts', '1.3');
        let minTop = innerHeight;
        for (const line of g.tour.facts.day) {
          note.textContent = line;
          minTop = Math.min(minTop, rect('tNote').top);
        }
        note.textContent = original;
        const r = [
          minTop,
          rect('tNote').bottom,
          rect('tPause').left,
          rect('tNotes').right,
          rect('tDeck').bottom,
          rect('tNote').top,
        ];
        root.style.removeProperty('--ts');
        return r;
      });
      console.log(width, height, bounds.map(Math.round));
      assert(
        bounds[0] > height * 0.62 &&
          bounds[1] <= height &&
          bounds[2] >= 0 &&
          bounds[3] <= width &&
          bounds[4] < bounds[5],
      );
    }
    await p.tap('#tNotes');
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForFunction(() => window.__twe?.tour && __twe.autopilot.on);
    assert(await p.locator('#tCaption').isHidden());
    assert.equal(await p.locator('#tNotes').getAttribute('aria-pressed'), 'false');
    assert.deepEqual(errors, []);
    console.log('Film link, tap, notes, safe layout and offline preference passed');
  } finally {
    await b.close();
  }
})();
