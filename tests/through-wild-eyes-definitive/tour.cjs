const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const out = process.env.SHOTS || require('node:path').resolve('..', 'shots');
const url = (process.env.RONIN_URL || 'http://localhost:8770') + '/through-wild-eyes-definitive/?q=low';
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1024, height: 768 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('autopilot ')) errors.push(m.text().slice(0, 400));
    });
    p.setDefaultTimeout(90000);
    await p.goto(url);
    await p.tap('#ldTour');
    await p.screenshot({ path: out + '/choose.jpg' });
    await p.tap('#ldBat');
    await p.waitForFunction(() => window.__twe?.tour);
    const start = await p.evaluate(() => {
      const g = (window.g = __twe),
        t = g.tour;
      g.renderer.setAnimationLoop(null);
      const run = (window.run = (n) => {
        for (let i = 0; i < n; i++) g.advance(0.05);
      });
      run(240);
      g.frame();
      return [t.time, t.track.frames.length, g.animal.state, g.mode, g.autopilot.on];
    });
    console.log(start);
    assert(start[0] >= 12 && start[1] <= 252 && start[3] === 'tour' && start[4]);
    await p.screenshot({ path: out + '/tour.jpg' });
    await p.tap('#tPause');
    const paused = await p.evaluate(() => {
      const t = g.tour;
      window.before = JSON.stringify([
        g.save,
        g.animal.pos,
        g.camera.position,
        g.animal.model.root.position,
        t.time,
        g.clock.h,
        g.t,
      ]);
      run(10);
      return t.time;
    });
    assert.equal(paused, start[0]);
    await p.tap('#tReplay');
    await p.tap('#tSpeed button[value="0.5"]');
    assert(
      await p.evaluate(() => {
        const t = g.tour;
        run(40);
        g.frame();
        return t.replay && Math.abs(t.time - t.replay.at - 9) < 0.1 && t.rate === 0.5;
      }),
    );
    await p.screenshot({ path: out + '/replay.jpg' });
    await p.tap('#tSpeed button[value="2"]');
    assert(
      await p.evaluate(() => {
        run(91);
        return (
          !g.tour.replay &&
          g.tour.hold &&
          before ===
            JSON.stringify([
              g.save,
              g.animal.pos,
              g.camera.position,
              g.animal.model.root.position,
              g.tour.time,
              g.clock.h,
              g.t,
            ])
        );
      }),
    );
    await p.tap('#tPause');
    const fast = await p.evaluate(() => {
      run(10);
      return g.tour.time;
    });
    assert(Math.abs(fast - start[0] - 1) < 0.001);
    await p.tap('#tPilot');
    assert(
      await p.evaluate(() => {
        run(10);
        return !g.autopilot.on && !g.clock.scale;
      }),
    );
    await p.tap('#tPilot');
    await p.tap('#tSpeed button[value="1"]');
    await p.setViewportSize({ width: 768, height: 1024 });
    await p.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      run(15);
      g.frame();
      await new Promise(requestAnimationFrame);
      g.frame();
      if (g.renderer.getContext().isContextLost()) throw Error('context lost during rotation');
    });
    await p.screenshot({ path: out + '/tour-portrait.jpg' });
    console.log('playback ok');
    await p.tap('#tExit');
    await p.evaluate(() => g.hud.openMenu());
    await p.tap('#mTour');
    assert(await p.evaluate(() => g.mode === 'tour' && g.autopilot.on));
    // Keep real physics and AI. Omit GPU sky regeneration in these accelerated
    // full-length simulation runs to avoid a queue of hundreds of light probes.
    await p.evaluate(() => {
      g.applyLighting = () => {};
    });
    for (const id of ['flyingfox', 'cockatoo', 'duck', 'ibis', 'possum', 'waterdragon', 'kookaburra']) {
      const result = await p.evaluate((id) => {
        g.setMode('free');
        g.setSpecies(id);
        g.setMode('tour');
        const t = g.tour;
        const a = g.animal,
          origin = a.pos.clone(),
          states = new Set(),
          notes = new Set();
        let furthest = 0;
        for (let i = 0; i < 305 && !t.ended; i++) {
          run(10);
          states.add(a.state);
          notes.add(t.note);
          furthest = Math.max(furthest, a.pos.distanceTo(origin));
        }
        return {
          id,
          states: [...states],
          notes: notes.size,
          chapter: t.chapter,
          ended: t.ended,
          furthest: Math.round(furthest),
          frames: t.track.frames.length,
        };
      }, id);
      console.log(result);
      assert(
        result.ended &&
          result.notes >= 5 &&
          result.furthest >= 1 &&
          result.chapter === 4 &&
          result.frames <= 252,
      );
    }
    await p.evaluate(() => {
      document.getElementById('sumAgain').click();
      if (!g.autopilot.on || g.tour.ended) throw Error('restart');
      g.setSpecies('duck');
      if (g.tour || g.mode !== 'free' || g.autopilot.on) throw Error('exit');
    });
    assert.deepEqual(errors, []);
    console.log('all tours passed');
  } finally {
    await b.close();
  }
})();
