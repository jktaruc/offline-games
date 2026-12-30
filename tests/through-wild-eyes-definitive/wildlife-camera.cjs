// Run against the separate combined preview. Drives the actual animal cards,
// keyboard actions and photo download, without modifying a player's storage.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = process.env.RONIN_URL || 'http://127.0.0.1:8780';
const folder = process.env.SHOTS;
const ids = process.argv.includes('--featured')
  ? ['cockatoo', 'flyingfox']
  : ['cockatoo', 'duck', 'ibis', 'possum', 'waterdragon', 'kookaburra', 'flyingfox'];
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    if (folder) fs.mkdirSync(folder, { recursive: true });
    const page = await browser.newPage({
      viewport: { width: 1024, height: 768 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
      acceptDownloads: true,
    });
    page.setDefaultTimeout(120000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      let seed = 8123;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    await page.goto(origin + '/through-wild-eyes-visual-overhaul/?q=low&autostart=1&species=flyingfox');
    await page.waitForFunction(() => window.__twe?.started);
    const report = await page.evaluate(() => {
      const g = (window.g = __twe);
      g.renderer.setAnimationLoop(null);
      g.timer.getDelta = () => 1 / 30;
      g.W.P.dyn = false;
      g.clock.base = new Date('2026-04-10T00:00:00Z');
      g.clock.set(8.5, 0);
      g.applyLighting();
      g.t = 6;
      g.rig.set('third');
      g.advance(1 / 30);
      document.activeElement.blur();
      window.subject = () => {
        const a = g.animal;
        let meshes = 0;
        a.model.root.traverseVisible((o) => {
          if (o.isMesh) meshes++;
        });
        return {
          id: a.species.id,
          meshes,
          head: a.model.head.visible,
          mode: g.rig.mode,
          photo: g.photo,
          distance: g.camera.position.distanceTo(a.pos),
          time: [a.t, g.t],
          state: a.state,
          location: a.pos.toArray(),
        };
      };
      return { build: TWE.build, start: g.save.photos, runs: [] };
    });
    for (const id of ids) {
      await page.keyboard.press('m');
      await page.locator('#animals [data-id="' + id + '"]').tap();
      const cut = await page.evaluate(() => {
        const attached = Object.values(g.animals).filter((a) => a.model.root.parent === g.scene);
        if (attached.length !== 1 || attached[0] !== g.animal) throw Error('Inactive rig in scene');
        let farthest = 0;
        for (let i = 0; i < 15; i++) {
          g.advance(1 / 30);
          farthest = Math.max(farthest, subject().distance);
        }
        return { farthest, ...subject() };
      });
      assert.equal(cut.id, id);
      assert(cut.farthest < 6, id + ' camera flew across the map');
      assert(cut.meshes > 0 && cut.head);
      await page.keyboard.press('v');
      const eye = await page.evaluate(() => {
        for (let i = 0; i < 6; i++) g.advance(1 / 30);
        return subject();
      });
      assert(eye.mode === 'first' && (!eye.meshes || !eye.head));
      await page.keyboard.press('p');
      const photo = await page.evaluate(() => {
        for (let i = 0; i < 15; i++) g.advance(1 / 30);
        g.frame();
        return { ...subject(), camera: g.camera.position.toArray(), gl: g.renderer.getContext().getError() };
      });
      assert(
        photo.photo && photo.mode === 'photo' && photo.head && photo.meshes > 0,
        id + ' missing in photo',
      );
      assert.deepEqual(photo.time, eye.time);
      assert.deepEqual(photo.location, eye.location);
      assert.equal(photo.gl, 0);
      // Camera hotkeys must not silently switch the frozen view back to first person.
      await page.keyboard.press('v');
      await page.keyboard.press('c');
      assert.equal(await page.evaluate(() => g.rig.mode), 'photo');
      const download = page.waitForEvent('download');
      await page.locator('#pCapture').tap();
      const file = await download;
      assert(file.suggestedFilename().includes('-' + id + '-'));
      const bytes = fs.readFileSync(await file.path());
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert(bytes.length > 5000);
      if (folder) fs.writeFileSync(path.join(folder, 'photo-' + id + '.png'), bytes);
      await page.locator('#pExit').tap();
      const exit = await page.evaluate(() => {
        g.advance(1 / 30);
        return subject();
      });
      assert(
        !exit.photo && exit.mode === 'third' && exit.head && exit.meshes > 0 && exit.time[0] > eye.time[0],
      );
      report.runs.push({ cut, eye, photo, exit, bytes: bytes.length });
      console.log(id, cut.farthest.toFixed(2), 'm', photo.meshes, 'visible meshes', bytes.length, 'bytes');
    }
    assert.equal(await page.evaluate(() => g.save.photos), report.start + ids.length);
    // Reuse a cached actor from a paused photo and test both orientations.
    await page.keyboard.press('p');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.keyboard.press('m');
    await page.locator('#animals [data-id="cockatoo"]').tap();
    assert(
      await page.evaluate(() => {
        g.advance(1 / 30);
        return (
          !g.paused &&
          !g.photo &&
          !document.body.classList.contains('photo') &&
          g.animal === g.animals.cockatoo &&
          g.animal.model.root.parent === g.scene &&
          g.camera.position.distanceTo(g.animal.pos) < 6
        );
      }),
    );
    if (folder) fs.writeFileSync(path.join(folder, 'camera.json'), JSON.stringify(report, null, 2));
    assert.deepEqual(errors, []);
    console.log(
      ids.length,
      'species, menu cuts, frozen photos, downloads, rotation and cached return passed',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
