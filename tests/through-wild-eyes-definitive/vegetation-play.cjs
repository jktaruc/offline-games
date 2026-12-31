// One continuous input route in the private vegetation build. Only the spawn
// and clock are fixed. Use the real controls, camera, simulation and renderer.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const out = process.env.SHOTS || path.resolve('..', 'shots');
const url = new URL(
  '/through-wild-eyes-vegetation/?q=low&autostart=1&species=ibis&mode=free',
  process.env.RONIN_URL || 'http://localhost:8773',
);
assert(['localhost', '127.0.0.1'].includes(url.hostname));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 960, height: 600 },
      serviceWorkers: 'block',
      hasTouch: true,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300));
    });
    page.setDefaultTimeout(150000);
    await page.goto(url.href);
    await page.waitForFunction(() => window.__twe?.started);
    await page.evaluate(() => {
      const g = window.__twe;
      g.renderer.setAnimationLoop(null);
      g.W.P.dyn = false;
      g.clock.set(8.5, 0);
      g.applyLighting();
      // Relocate between two visibility updates, without a camera mode
      // change that would otherwise force the host's tree pass.
      g.step(2);
      g.frame();
      g.W.trees.update(g.camera, 0, true);
      g.W.vegetation.update(g.camera, true, 1);
      window.oldTrees = g.W.trees.impCell.version;
      g.animal.placeOnGround(111.4, 172.8, 0.34);
      g.rig.pos = null;
    });
    const record = [];
    async function shot(name, mode, steps) {
      const data = await page.evaluate((n) => {
        const g = window.__twe;
        g.step(n);
        g.frame();
        const v = g.W.vegetation.stats;
        return {
          camera: g.rig.mode,
          cameraPos: g.camera.position.toArray(),
          pos: g.animal.pos.toArray(),
          state: g.animal.state,
          trees: { ...g.W.trees.stats },
          refreshed: g.W.trees.impCell.version !== window.oldTrees,
          visible: g.animal.model.root.visible,
          ground: v.visible,
          terrain: v.terrain,
          recoveries: g.rig.fixes || 0,
          error: g.renderer.getContext().getError(),
        };
      }, steps);
      record.push({ name, ...data });
      console.log(name, data.camera, data.state, data.pos, data.ground);
      await page.screenshot({ path: path.join(out, 'ibis-' + name + '.jpg'), quality: 94 });
      assert.equal(data.camera, mode);
      assert.equal(data.ground, mode !== 'aerial');
      assert(data.terrain > 0);
      assert(data.cameraPos.concat(data.pos).every(Number.isFinite));
      assert.equal(data.recoveries, 0);
      assert.equal(data.error, 0);
      if (mode !== 'first') assert(data.visible);
      return data;
    }
    const start = await shot('start', 'third', 3);
    assert(start.refreshed, 'tree visibility still belongs to the old camera');
    assert(start.trees.lo && start.trees.imp, 'no trees in the first frame at the grove');
    await page.keyboard.down('w');
    await page.keyboard.press('c');
    const walked = await shot('walk', 'first', 36);
    assert(Math.hypot(walked.pos[0] - start.pos[0], walked.pos[2] - start.pos[2]) > 0.3);
    await page.keyboard.down('d');
    await page.keyboard.press('c');
    await shot('turn', 'cinematic', 15);
    await page.keyboard.up('d');
    await page.keyboard.up('w');
    await page.keyboard.press('c');
    await shot('overhead', 'aerial', 12);
    await page.keyboard.press('c');
    await shot('return', 'third', 26);
    await page.keyboard.down('Space');
    await page.keyboard.down('w');
    await page.keyboard.press('v');
    assert.equal((await shot('takeoff', 'first', 24)).state, 'fly');
    await page.keyboard.up('w');
    await page.keyboard.up('Space');
    await page.keyboard.press('v');
    await shot('glide', 'third', 10);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'ibis-route.json'), JSON.stringify(record, null, 2));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
