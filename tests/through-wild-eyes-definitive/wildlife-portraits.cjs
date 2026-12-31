// Combined preview, real camera and input handlers. Capture the rendered
// pixels before the WebGL drawing buffer clears, without saving a user photo.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const origin = process.env.RONIN_URL || 'http://127.0.0.1:8776';
const out = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    if (out) fs.mkdirSync(out, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true });
    page.setDefaultTimeout(120000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text().slice(0, 300));
    });
    await page.addInitScript(() => {
      let seed = 8123;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    await page.goto(origin + '/through-wild-eyes-visual-overhaul/?q=low&autostart=1&species=flyingfox');
    await page.waitForFunction(() => window.__twe?.started);
    await page.evaluate(() => {
      window.g = __twe;
      g.renderer.setAnimationLoop(null);
      g.timer.getDelta = () => 1 / 30;
      g.W.P.dyn = false;
      g.t = 6;
      window.orbit = (zoom, angle = 0) => {
        const canvas = g.renderer.domElement;
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: Math.log(zoom) * 1000 }));
        g.input.I.lookX = angle;
        for (let i = 0; i < 48; i++) g.advance(1 / 30);
      };
    });
    for (const id of ['flyingfox', 'cockatoo']) {
      for (const airborne of [false, true]) {
        const result = await page.evaluate(({ id, airborne }) => {
          g.setSpecies(id, {quiet: true});
          g.placeAtStart(g.animal);
          const a = g.animal, rig = g.rig, camera = g.camera;
          rig.set('third');
          rig.pos = null;
          rig.zoom = 1;
          rig.pitch = id === 'cockatoo' ? 0.08 : -0.36;
          g.clock.set(10, 0);
          g.applyLighting();
          if (airborne) {
            if (!a.act('takeoff')) throw Error('takeoff');
            a.pos.y += 28;
            g.input.held.primary = true;
          }
          g.step(34);
          g.input.held.primary = false;
          const start = [g.t, a.t, ...a.pos.toArray()];
          const fov = camera.fov;
          g.setPhoto(true);
          orbit(.45);
          const wide = camera.fov;
          orbit(.18, (id === 'cockatoo' || airborne ? 2.2 : 0.86) / .0065);
          g.frame();
          const centre = a.model.head.getWorldPosition(a.pos.clone());
          const distance = centre.distanceTo(camera.position);
          const head = centre.project(camera).toArray();
          const image = g.renderer.domElement.toDataURL('image/png').split(',')[1];
          const close = camera.fov;
          const error = g.renderer.getContext().getError();
          const end = [g.t, a.t, ...a.pos.toArray()];
          g.setPhoto(false);
          const reset = camera.fov;
          return { id, airborne, build: TWE.build, image, start, end, head, wide, close,
            distance, error, fov, reset, zoom: rig.zoom, mode: rig.mode };
        }, {id, airborne});
        const { image, head, wide, close, distance } = result;
        console.log(id, airborne ? 'air' : 'rest', result.build,
          'FOV', wide.toFixed(1), close.toFixed(1), 'distance', distance.toFixed(2), head);
        if (out) fs.writeFileSync(path.join(out, id + (airborne ? '-air' : '-rest') + '.png'),
          Buffer.from(image, 'base64'));
        assert.equal(result.error, 0);
        assert.deepEqual(result.start, result.end);
        assert(close > 4 && close < wide * .55 && distance > .25);
        assert(Math.hypot(head[0], head[1]) < .005 && Math.abs(head[2]) < 1);
        assert.equal(result.mode, 'third');
        assert.equal(result.zoom, 1);
        assert.equal(result.reset, result.fov);
        assert(image.length > 20000);
      }
    }
    assert.deepEqual(errors, []);
    console.log('Head framing, optical zoom, pose freeze and camera restoration passed.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
