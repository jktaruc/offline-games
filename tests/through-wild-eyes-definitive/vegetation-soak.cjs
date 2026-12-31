// Real elapsed time, live input and adaptive resolution. Run only against
// the isolated preview. The paired render driver measures frame cost separately.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const dir = process.env.SHOTS || path.resolve('..', 'shots');
const url = new URL(
  '/through-wild-eyes-vegetation/?q=low&species=ibis&mode=free&autostart=1',
  process.env.RONIN_URL || 'http://localhost:8773',
);
assert(['localhost', '127.0.0.1'].includes(url.hostname));
const sites = [
  [277, 87, 1.2],
  [111.4, 172.8, 0.34],
  [287, 85, 1.18],
  [275, 84, 0.57],
];
const legMs = 30000;
const legs = 20;
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-angle=swiftshader',
      '--enable-precise-memory-info',
    ],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 768, height: 480 },
      serviceWorkers: 'block',
      hasTouch: true,
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 320));
    });
    p.setDefaultTimeout(150000);
    await p.addInitScript(require('./vegetation-trace.cjs'));
    await p.goto(url.href);
    await p.waitForFunction(() => window.__twe?.started && __twe.t > 0);
    const cdp = await p.context().newCDPSession(p);
    const memory = async (collect = false) => {
      if (collect) await cdp.send('HeapProfiler.collectGarbage');
      const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage');
      return { heap: usedSize, external: backingStorageSize };
    };
    const report = { sites, legMs, legs, frames: 0, samples: [], errors };
    report.build = await p.evaluate(() => {
      const g = __twe;
      if (g.presetName !== 'low' || !g.W.P.dyn) throw Error('Expected adaptive Low');
      g.clock.set(8.5, 0);
      g.applyLighting();
      const frame = g.frame.bind(g);
      g.frame = () => {
        frame();
        const a = window.monitor;
        if (!a) return;
        const v = g.W.vegetation,
          s = v.stats;
        const grass = s.blade + s.tussock + s.sedge + s.distant;
        const now = performance.now();
        if (a.last) a.times.push(now - a.last);
        a.last = now;
        a.frames++;
        a.distance = Math.max(a.distance, Math.hypot(g.animal.pos.x - a.x, g.animal.pos.z - a.z));
        a.maxTiles = Math.max(a.maxTiles, s.tiles);
        a.minGrass = Math.min(a.minGrass, grass);
        if (!v.group.visible || !grass || !s.terrain || !g.W.trees.imp.count) a.empty++;
        if (!g.camera.matrixWorld.elements.every(Number.isFinite) || g.lost) a.bad++;
        a.modes[g.rig.mode] = (a.modes[g.rig.mode] || 0) + 1;
      };
      return TWE.build;
    });
    const place = async (site) =>
      p.evaluate(([x, z, yaw]) => {
        const g = __twe;
        g.animal.placeOnGround(x, z, yaw);
        g.rig.set('third');
        g.rig.pos = null;
        window.monitor = {
          x,
          z,
          times: [],
          frames: 0,
          empty: 0,
          bad: 0,
          distance: 0,
          modes: {},
          maxTiles: 0,
          minGrass: Infinity,
        };
      }, site);
    await place(sites[0]);
    await p.waitForFunction(() => monitor.frames >= 3);
    report.start = await memory(true);
    const initial = performance.now();
    for (let i = 0; i < legs; i++) {
      await place(sites[i % sites.length]);
      const start = performance.now();
      // A timed leg always lasts at least 30 real seconds even when
      // competing software renderers slow the simulation clock.
      const until = (ms) =>
        new Promise((resolve) => setTimeout(resolve, Math.max(0, start + ms - performance.now())));
      await p.keyboard.down('w');
      await until(10000);
      await p.keyboard.down(i % 2 ? 'a' : 'd');
      await until(14000);
      await p.keyboard.up(i % 2 ? 'a' : 'd');
      await p.keyboard.press('v');
      await until(23000);
      await p.keyboard.up('w');
      await p.keyboard.press('v');
      await until(legMs);
      const sample = await p.evaluate(() => {
        const g = __twe,
          a = window.monitor;
        window.monitor = null;
        const { times, last, ...row } = a;
        times.sort((a, b) => a - b);
        const q = (f) => +times[Math.max(0, Math.ceil(times.length * f) - 1)]?.toFixed(1);
        const median = q(0.5);
        return {
          ...row,
          median,
          p95: q(0.95),
          max: q(1),
          spikes: times.filter((t) => t > 2 * median).length,
          simulation: g.t,
          ratio: g.pr,
          fixes: g.rig.fixes || 0,
          gl: g.renderer.getContext().getError(),
          ...g.renderer.info.memory,
          ownership: window.geometryCounts(),
        };
      });
      sample.live = await memory();
      report.samples.push(sample);
      report.frames += sample.frames;
      report.elapsedMs = Math.round(performance.now() - initial);
      console.log(i + 1, sample.frames, sample.empty, sample.p95, sample.live.heap, sample.geometries);
      fs.writeFileSync(path.join(dir, 'soak.json'), JSON.stringify(report, null, 2));
    }
    await place(sites[0]);
    await p.waitForFunction(() => monitor.frames >= 3);
    report.end = await memory(true);
    fs.writeFileSync(path.join(dir, 'soak.json'), JSON.stringify(report, null, 2));
    assert(report.elapsedMs >= legs * legMs - 50);
    assert.equal(report.samples.length, legs);
    assert.deepEqual(errors, []);
    for (const s of report.samples) {
      const { active, groundLimit } = s.ownership;
      assert(active.ground > 0 && active.ground <= groundLimit, 'ground geometry retention');
      assert(s.frames > 2 && s.modes.first && s.modes.third && s.distance > 0.1, JSON.stringify(s));
      assert(s.gl === 0 && s.bad === 0 && s.empty === 0 && s.maxTiles <= 25, JSON.stringify(s));
    }
    // A long-lived free-roam world also warms up its animals and shaders.
    // Large retained growth merits review, even with no reported GL errors.
    assert(report.end.heap < report.start.heap + 8 * 1024 * 1024, 'retained heap growth');
    assert(report.end.external < report.start.external + 4 * 1024 * 1024, 'backing storage growth');
    console.log('Ten-minute vegetation playtest passed', report.frames, report.elapsedMs);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
