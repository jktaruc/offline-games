// Run from an isolated vegetation fixture with no production save data.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
// Keep the actual frame loop and automatic resolution enabled. The deterministic
// companion route in vegetation-play.cjs checks individual fixed-step cuts.
const root = process.env.SHOTS || require('node:path').resolve('..', 'shots');
fs.mkdirSync(root, { recursive: true });
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 300));
    });
    p.setDefaultTimeout(140000);
    const url = new URL(
      '/through-wild-eyes-vegetation/?q=low&autostart=1&species=ibis&mode=free',
      process.env.RONIN_URL || 'http://localhost:8773',
    );
    assert(['localhost', '127.0.0.1'].includes(url.hostname));
    await p.goto(url.href);
    await p.waitForFunction(() => window.__twe?.started && __twe.t > 0);
    const data = [];
    const start = await p.evaluate(() => {
      const g = window.__twe;
      g.clock.set(8.5, 0);
      g.applyLighting();
      g.animal.placeOnGround(277, 87, 1.2);
      g.rig.pos = null;
      return g.t;
    });
    async function shot(name, mode, after) {
      await p.waitForFunction(({ after, mode }) => __twe.t > after && __twe.rig.mode === mode, {
        after,
        mode,
      });
      const info = await p.evaluate(() => {
        const g = __twe,
          v = g.W.vegetation;
        const canvas = g.renderer.domElement;
        return {
          build: TWE.build,
          clock: g.t,
          pos: g.animal.pos.toArray(),
          mode: g.rig.mode,
          gl: g.renderer.getContext().getError(),
          visible: v.group.visible,
          state: g.animal.state,
          recoveries: g.rig.fixes || 0,
          aspect: g.camera.aspect,
          viewport: [innerWidth, innerHeight],
          pixels: [canvas.width, canvas.height],
          geometry: g.renderer.info.memory.geometries,
          textures: g.renderer.info.memory.textures,
          grass: v.stats.blade + v.stats.sedge + v.stats.tussock + v.stats.distant,
          animal: g.animal.model.root.visible,
          preset: g.presetName,
          ratio: g.pr,
        };
      });
      data.push({ name, ...info });
      fs.writeFileSync(root + '/live.json', JSON.stringify(data, null, 2));
      console.log(name, info.mode, info.clock, info.pos, info.grass, info.ratio);
      await p.screenshot({ path: root + '/live-' + name + '.jpg', quality: 94 });
      assert.equal(info.gl, 0);
      assert.equal(info.preset, 'low');
      assert.equal(info.visible, true);
      assert(info.grass > 0);
      assert.equal(info.recoveries, 0);
      assert(Math.abs(info.aspect - info.viewport[0] / info.viewport[1]) < 0.01);
      assert.equal(info.animal, mode !== 'first');
      return info;
    }
    const a = await shot('meadow', 'third', start + 0.12);
    await p.keyboard.press('v');
    await p.keyboard.down('w');
    // Screenshot readback can take longer than a walking step on SwiftShader.
    // Wait for travel, not elapsed time while the previous frame was saved.
    await p.waitForFunction(
      ([x, , z]) => Math.hypot(__twe.animal.pos.x - x, __twe.animal.pos.z - z) > 1.25,
      a.pos,
    );
    const walked = await shot('eye', 'first', a.clock + 0.45);
    await p.keyboard.up('w');
    assert(Math.hypot(a.pos[0] - walked.pos[0], a.pos[2] - walked.pos[2]) > 1.25);
    await p.setViewportSize({ width: 768, height: 1024 });
    await p.keyboard.press('v');
    const portrait = await shot('portrait', 'third', walked.clock + 0.3);
    await p.setViewportSize({ width: 1024, height: 768 });
    await p.keyboard.down('Space');
    await p.waitForFunction(
      (y) => __twe.animal.state === 'fly' && __twe.animal.pos.y > y + 0.4,
      portrait.pos[1],
    );
    const air = await shot('flight', 'third', portrait.clock + 0.45);
    await p.keyboard.up('Space');
    assert.equal(air.state, 'fly');
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
