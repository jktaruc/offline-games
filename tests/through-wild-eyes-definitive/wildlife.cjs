// Run with tools/twe/wildlife/serve.py. Set SHOTS to retain model plates and clip frames.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const url = process.env.LAB_URL || 'http://127.0.0.1:8771/lab/';
const out = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--enable-precise-memory-info'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text());
    });
    await page.addInitScript(() => {
      let seed = 73;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    await page.goto(url + '?manual');
    await page.waitForFunction(() => window.lab);
    await page.evaluate(() => {
      document.querySelector('#speed').value = '0';
      document.querySelector('aside').hidden = true;
      document.body.style.display = 'block';
      document.querySelector('output').hidden = true;
    });
    const report = {};
    await page.evaluate((baseline) => {
      document.querySelector('#version').selectedIndex = baseline ? 1 : 0;
    }, !!process.env.BASELINE);
    async function shot(path) {
      if (!out) return;
      const data = await page.evaluate(() => {
        lab.draw();
        return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
      });
      fs.writeFileSync(out + '/' + path + '.png', Buffer.from(data, 'base64'));
    }
    const ids = await page.locator('#species option').evaluateAll((opts) => opts.map((o) => o.value));
    for (const id of ids) {
      if (process.env.ONLY && id !== process.env.ONLY) continue;
      for (const detail of [0, 1]) {
        const result = await page.evaluate(
          ({ id, detail }) => {
            document.getElementById('lod').selectedIndex = detail;
            lab.select(id);
            const m = lab.rigs[0].model;
            const actions = Array.from(document.querySelector('#action').options, (o) => o.value);
            const stats = lab.draw()[0];
            if (!stats.triangles) throw Error(id + ' empty');
            for (const a of actions) {
              document.getElementById('action').value = a;
              for (let i = 0; i < 28; i++) {
                lab.advance(1 / 30);
                m.root.updateMatrixWorld();
                m.root.traverse((o) => {
                  if (o.isSkinnedMesh) {
                    o.skeleton.update();
                    if (!o.skeleton.boneMatrices.every(Number.isFinite))
                      throw Error(id + ' ' + a + ' weights');
                  }
                  if (!o.matrixWorld.elements.every(Number.isFinite))
                    throw Error(id + ' ' + a + ' transform');
                  if (o.geometry && !o.geometry.attributes.position.array.every(Number.isFinite))
                    throw Error(id + ' ' + a + ' vertices');
                });
              }
            }
            lab.select(id);
            return { stats, actions };
          },
          { id, detail },
        );
        report[id + (detail ? 'NPC' : '')] = result;
        console.log(id, detail, JSON.stringify(result.stats));
        for (const [angle, yaw, tilt] of [
          ['oblique', 0.7, 0.14],
          ['side', 1.57, 0],
          ['front', 0, 0],
          ['rear', Math.PI, 0],
          ['top', 0, 1.57],
        ]) {
          await page.evaluate(([a, b]) => lab.view(a, b), [yaw, tilt]);
          await shot(id + (detail ? 'NPC' : '') + '-' + angle);
        }
        if (!detail && (await page.evaluate(() => !!lab.rigs[0].model.head))) {
          await page.evaluate(() => {
            lab.fit(true);
            lab.view(1.02, 0.18, 0.82);
          });
          await shot(id + '-portrait');
          await page.evaluate(() => {
            document.querySelector('#light').selectedIndex = 1;
          });
          await shot(id + '-dusk');
          await page.evaluate(() => {
            document.querySelector('#light').selectedIndex = 0;
          });
        }
        if (!detail && ['cockatoo', 'ibis', 'kookaburra'].includes(id)) {
          await page.evaluate((id) => {
            document.querySelector('#branch').checked = true;
            document.querySelector('#slope').value = '12';
            lab.select(id, 'Perch');
            lab.view(0.96, 0.02, 0.94);
          }, id);
          await shot(id + '-grip');
          await page.evaluate(() => {
            document.querySelector('#branch').checked = false;
            document.querySelector('#slope').value = '0';
          });
        }
        if (await page.locator('#lod').isDisabled()) break;
      }
    }
    await page.evaluate(() => {
      document.querySelector('#lod').selectedIndex = 0;
      lab.select('flyingfox', 'Fly');
      lab.view(0.6, 0.6);
    });
    report.flight = await page.evaluate(async () => {
      const frames = [];
      let last;
      for (let i = 0; i < 48; i++) {
        const start = await new Promise(requestAnimationFrame);
        lab.advance(1 / 60);
        lab.draw();
        if (i > 6) frames.push(start - last);
        last = start;
      }
      frames.sort((a, b) => a - b);
      return {
        medianMs: frames[20],
        p95Ms: frames[38],
        heap: performance.memory?.usedJSHeapSize,
        ...lab.renderer.info.memory,
      };
    });
    console.log(report.flight);
    for (const a of ['Fly', 'Glide', 'Bank', 'Brake', 'Crawl', 'Climb', 'Feed', 'Groom']) {
      await page.evaluate((a) => {
        lab.select('flyingfox', a);
        lab.view(0.78, 0.43);
      }, a);
      await shot('fox-' + a);
    }
    await page.evaluate(() => {
      document.querySelector('#branch').checked = true;
      document.querySelector('#slope').value = '14';
      lab.select('flyingfox', 'Hang');
      lab.view(2.72, 0.23);
    });
    await shot('grip');
    await page.evaluate(() => {
      document.querySelector('#branch').checked = false;
      lab.select('flyingfox', 'Glide');
      lab.fit(true);
      lab.view(1.06, 0.21, 0.81);
    });
    await shot('face');
    if (out) {
      fs.writeFileSync(out + '/stats.json', JSON.stringify(report, null, 2));
      await page.evaluate(() => lab.select('flyingfox', 'Hang'));
      fs.mkdirSync(out + '/frames', { recursive: true });
      for (let i = 0; i < 120; i++) {
        await page.evaluate((i) => {
          document.querySelector('#action').value =
            i < 20 ? 'Hang' : i < 59 ? 'Fly' : i < 77 ? 'Bank' : i < 93 ? 'Glide' : 'Hang';
          lab.advance(1 / 24);
          lab.fit();
          lab.view(2.28 + i * 0.049, 0.27 + 0.24 * Math.sin(i * 0.067), i > 22 && i < 101 ? 0.86 : 1);
        }, i);
        await shot('frames/' + String(i).padStart(3, '0'));
      }
    }
    await page.evaluate(() => {
      document.querySelector('#version').selectedIndex = 2;
      document.querySelector('#bones').checked = true;
      lab.reset();
      for (let i = 0; i < 3; i++) {
        document.querySelector('#surface').selectedIndex = i;
        document.querySelector('#light').selectedIndex = i;
        if (lab.draw().length !== 2) throw Error('missing comparison');
      }
    });
    await page.screenshot({ path: (out || '/tmp') + '/joints.png' });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
