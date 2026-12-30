const { chromium } = require('playwright');
const fs = require('fs');
const out = process.env.SHOTS || require('node:path').resolve('..', 'shots');
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    for (const name of process.argv.slice(2)) {
      const page = await browser.newPage({
        viewport: { width: 1024, height: 768 },
        hasTouch: true,
        isMobile: true,
        serviceWorkers: 'block',
      });
      page.on('pageerror', (e) => console.error(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') console.error(m.text().slice(0, 500));
      });
      const old = ['public', 'beta'].includes(name);
      await page.goto(
        'http://localhost:8770/through-wild-eyes' +
          (name === 'public' ? '' : '-' + name) +
          '/?q=low&autostart=1&species=flyingfox',
      );
      if (old) {
        await page.locator('#quality').evaluate((e) => {
          e.value = '0';
          e.dispatchEvent(new Event('input'));
        });
        await page.click('#roam');
        await page.click('#fox');
        await page.waitForSelector('#stick', { state: 'visible' });
      } else
        await page.waitForFunction(
          () => window.__twe?.started && __twe.animal.species.id === 'flyingfox',
          null,
          { timeout: 60000 },
        );
      const result = await page.evaluate(async () => {
        const c = document.querySelector('#world,#c');
        const times = [];
        for (let i = 0; i < 22; i++) times.push(await new Promise(requestAnimationFrame));
        const ms = times
          .slice(7)
          .map((t, i) => t - times[i + 6])
          .sort((a, b) => a - b);
        const g = window.__twe;
        return {
          buffer: [c.width, c.height],
          medianMs: Math.round(ms[7]),
          time: g?.clockText,
          camera: g?.rig.mode,
          calls: g?.renderer.info.render.calls,
          triangles: g?.renderer.info.render.triangles,
        };
      });
      console.log(name, result);
      await page.screenshot({ path: out + '/' + name + '.jpg', quality: 90 });
      fs.writeFileSync(out + '/' + name + '.json', JSON.stringify(result));
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
