// Exercise a real version change on localhost. Pass two complete staged preview
// directories in chronological order. Use the current checkout's unchanged park.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
// Poll the resolved registration state, including when the observer is outside the worker scope.
async function waitForVersion(page, url, slot, build) {
  const start = Date.now();
  let state;
  while (Date.now() - start < 45000) {
    state = await page.evaluate(
      async ([url, slot]) => {
        const reg = await navigator.serviceWorker.getRegistration(url);
        const worker = reg?.[slot];
        return [worker?.scriptURL, worker?.state];
      },
      [url, slot],
    );
    if (state[0]?.endsWith('v=' + build) && state[1] === (slot === 'active' ? 'activated' : 'installed'))
      return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw Error('Worker failed to reach ' + slot + ' on ' + build + ', last state ' + state);
}

const preview = 'through-wild-eyes-visual-overhaul';
const sites = process.argv.slice(2);
assert.equal(sites.length, 2, 'Pass previous and candidate preview directories');
const builds = sites.map((dir) => JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'))).build);
assert.notEqual(...builds);
let current = 0;
const server = http.createServer((req, res) => {
  const [, name, ...parts] = new URL(req.url, 'http://localhost').pathname.split('/');
  const root = name === preview ? sites[current] : name === 'parramatta-park-v3' ? name : '';
  if (!root || !parts.every((p) => /^[A-Za-z0-9_.-]*$/.test(p) && p !== '..')) {
    res.writeHead(404).end();
    return;
  }
  const file = path.join(root, parts.join('/') || 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end();
    const type = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript',
      '.json': 'application/json',
      '.webp': 'image/webp',
    };
    res.writeHead(200, {
      'Content-Type': type[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  });
});
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const url = base + preview + '/?fallback=1';
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const ctx = await browser.newContext();
    const first = await ctx.newPage(),
      second = await ctx.newPage(),
      observer = await ctx.newPage();
    await observer.goto(base + 'parramatta-park-v3/data/manifest.json');
    await first.goto(url);
    await first.waitForFunction(() => navigator.serviceWorker.controller);
    await first.evaluate(async () => {
      const save = await import('./js/save.js?v=' + TWE.build);
      const s = save.loadSave();
      s.current = 'flyingfox';
      const fox = save.speciesRecord(s, s.current);
      fox.life.gen = 4;
      fox.distance = 9876;
      s.settings.weather = 'breezy';
      save.writeSave(s);
      await caches.open('twe-definitive-keep');
    });
    await second.goto(url);
    assert.equal(await second.evaluate(() => TWE.build), builds[0]);
    current = 1;
    await second.reload();
    assert.equal(await second.evaluate(() => TWE.build), builds[1]);
    await waitForVersion(second, url, 'waiting', builds[1]);
    // Observe the waiting registration while both pages hold the original.
    // After the second closes, the remaining tab must still use the old worker.
    await second.close();
    const held = await first.evaluate(async () => ({
      active: navigator.serviceWorker.controller.scriptURL,
      caches: await caches.keys(),
    }));
    assert(held.active.endsWith('v=' + builds[0]));
    assert(builds.every((v) => held.caches.some((k) => k.includes(v))));
    await first.close();
    await waitForVersion(observer, url, 'active', builds[1]);
    await ctx.setOffline(true);
    const warm = await ctx.newPage();
    await warm.goto(url);
    const result = await warm.evaluate(async () => {
      const save = await import('./js/save.js?v=' + TWE.build);
      const s = save.loadSave(),
        fox = s.species[s.current];
      return [
        TWE.build,
        s.current,
        fox.life.gen,
        fox.distance,
        s.settings.weather,
        (await caches.keys()).sort(),
      ];
    });
    assert.deepEqual(result, [
      builds[1],
      'flyingfox',
      4,
      9876,
      'breezy',
      ['twe-definitive-keep', 'twe-visual-overhaul-' + builds[1] + '-input2'],
    ]);
    console.log(
      'Two-tab worker hold, activation, cache isolation and offline journal passed',
      builds,
      result,
    );
  } finally {
    await browser.close();
  }
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.close());
