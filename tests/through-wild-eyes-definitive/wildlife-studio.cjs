// Pass pack.py's output and, optionally, a local comparison clip. Run the
// exported document offline, even on hosts which deny file: navigations.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const [, , html, video] = process.argv;
(async () => {
  const source = fs.readFileSync(html, 'utf8');
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1024, height: 768 } });
    p.setDefaultTimeout(90000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await p.context().setOffline(true);
    await p.setContent(source);
    await p.waitForFunction(() => window.lab?.rigs[0].scene.userData.coat.uniforms.ready.value);
    assert.equal(await p.locator('#species option').count(), 17);
    await p.selectOption('#speed', '0');
    await p.selectOption('#species', 'cockatoo');
    await p.selectOption('#version', { index: 2 });
    assert.equal(await p.evaluate(()=>lab.rigs.at(-1).model.skin?.skeleton.bones.length),8);
    await p.check('#branch');
    await p.evaluate(()=>{
      lab.select('cockatoo','Climb');
      const m=lab.rigs.at(-1).model;
      const p=m.root.position.clone();
      let gap=1,step=0;
      for(let i=0;i<200;i++){
        lab.advance(1/48);
        step=Math.max(step,m.root.position.distanceTo(p));
        p.copy(m.root.position);
        const tip=m.head.localToWorld(p.clone().set(0,-.0561,-.0582));
        gap=Math.min(gap,tip.distanceTo(p.clone().set(0,.232,-.157)));
      }
      if(gap>.0001 || step>.03) throw Error('Branch discontinuity '+gap+' '+step);
      lab.select('cockatoo','Perch');
    });
    await p.check('#bones');
    await p.selectOption('#lod', { index: 1 });
    for (let i = 2; i >= 0; i--) {
      await p.selectOption('#surface', { index: i });
      await p.selectOption('#light', { index: i });
      const pair = await p.evaluate(() => lab.draw());
      assert.equal(pair.length, 2);
      assert(pair.every((x) => x.calls > 0 && (i === 2 ? x.segments > 100 : x.triangles > 0)));
      if (i === 2) assert.match(await p.locator('output').textContent(), /lines/);
    }
    const pending = p.waitForEvent('download');
    await p.click('#saveView');
    const capture = await pending;
    assert.equal(capture.suggestedFilename(), 'cockatoo-Perch.png');
    const buffer = fs.readFileSync(await capture.path());
    assert.equal(buffer.readUInt32BE(0), 0x89504e47);
    await p.setInputFiles('#photo', { name: 'comparison.png', mimeType: 'image/png', buffer });
    await p.waitForFunction(() => document.querySelector('img').naturalWidth > 0);
    if (video) {
      await p.setInputFiles('#photo', video);
      await p.waitForFunction(() => document.querySelector('video').readyState > 0);
      assert(await p.locator('img').isHidden());
      await p.click('#frame');
      await p.waitForFunction(() => document.querySelector('video').currentTime > 0);
      await p.waitForFunction(() => !document.querySelector('video').seeking);
      for (const rate of [25,30,50,60,120]) {
        await p.selectOption('#fps', String(rate));
        const times = await p.evaluate(() => {
          const video = document.querySelector('video');
          const start = video.currentTime;
          document.querySelector('#frame').click();
          return [start,video.currentTime];
        });
        assert(Math.abs(times[1]-times[0]-1/rate)<.001);
        await p.waitForFunction(() => !document.querySelector('video').seeking);
      }
      await p.click('#rewindPose');
      await p.waitForFunction(()=>document.querySelector('video').currentTime===0);
      assert.equal(await p.inputValue('#speed'),'0');
      console.log('Local reference video advances at 24, 25, 30, 50, 60 and 120 fps');
    }
    await p.click('#clearRef');
    assert(
      await p.evaluate(() =>
        Array.from(document.querySelectorAll('img,video')).every(
          (el) => el.hidden && !el.hasAttribute('src'),
        ),
      ),
    );
    await p.setViewportSize({ width: 390, height: 844 });
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth && lab.draw().length === 2));
    assert.deepEqual(errors, []);
    console.log(
      'Offline studio passed paired comparison, NPC, surfaces, lighting, skeleton, grip, PNG, local image, clear and mobile layout',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
