// Paired same-camera studio footage. Both models receive the same time,
// action and heading. The fixed simulation rate is independent of host FPS.
// LAB_URL may also be a file: URL for the self-contained developer studio.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const out = process.env.SHOTS;
const url = process.env.LAB_URL || 'http://127.0.0.1:8771/lab/';
const fps = 16;
const transitions = {
  flyingfox: ['Hang', 'Fly', 'Ascent', 'Bank', 'Dive', 'Glide', 'Brake', 'Hang'],
  cockatoo: ['Perch', 'Call', 'Sidle', 'Fly', 'Ascent', 'Bank', 'Dive', 'Glide', 'Brake', 'Walk', 'Groom'],
  duck: ['Swim', 'Dabble', 'Walk', 'Fly', 'Brake', 'Swim'],
  ibis: ['Ground', 'Walk', 'Feed', 'Fly', 'Perch'],
  waterdragon: ['Ground', 'Run', 'Swim', 'Climb', 'Bask'],
  possum: ['Ground', 'Walk', 'Climb', 'Branch', 'Leap', 'Feed'],
  kookaburra: ['Perch', 'Call', 'Fly', 'Dive', 'Bash'],
  dog: ['Idle', 'Walk', 'Run'],
  chicks: ['Idle', 'Beg'],
  nest: ['Idle', 'Beg'],
  duckling: ['Swim', 'Walk'],
};
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const page = await b.newPage({ viewport: { width: 960, height: 480 } });
    const errors = [];
    page.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 400));
    });
    if (url.startsWith('file:')) {
      await page.context().setOffline(true);
      page.on('request', (r) => {
        if (/^https?:/.test(r.url())) errors.push(r.url());
      });
    }
    await page.goto(url + '?manual');
    await page.waitForFunction(() => window.lab, {}, { timeout: 60000 });
    const ids = await page.evaluate(() => {
      document.querySelector('aside').hidden = true;
      document.body.style.display = 'block';
      document.querySelector('output').hidden = true;
      document.querySelector('#version').selectedIndex = 2;
      return Array.from(document.querySelector('#species').options, (o) => o.value);
    });
    const index = [];
    for (const id of ids) {
      for (let lod = 0; lod <= 1; lod++) {
        const key = id + (lod ? 'NPC' : '');
        const actions = transitions[id] || [{ colony: 'Hang', flyout: 'Fly' }[id] || 'Idle'];
        const length = (out ? fps : 2) * actions.length;
        const canSwitch = await page.evaluate(
          ({ id, lod, actions }) => {
            document.querySelector('#lod').selectedIndex = lod;
            lab.select(id);
            const choices = Array.from(document.querySelector('#action').options, (o) => o.value);
            if (actions.some((x) => !choices.includes(x))) throw Error(id + ': ' + choices.join(','));
            const dims = lab.draw();
            if (dims.length !== 2 || dims.some((s) => !s.triangles)) throw Error('missing pair');
            if (
              lab.rigs.some((r) => r.scene.userData.coat && !r.scene.userData.coat.uniforms.ready.value)
            ) {
              console.warn('Atlas still decoding');
            }
            return !document.querySelector('#lod').disabled;
          },
          { id, lod, actions },
        );
        if (out) fs.mkdirSync(path.join(out, key), { recursive: true });
        for (let frame = 0; frame < length; frame++) {
          const action = actions[Math.floor((frame * actions.length) / length)];
          const data = await page.evaluate(
            ({ frame, length, action, capture, fps }) => {
              document.querySelector('#action').value = action;
              lab.advance(1 / fps);
              // Refit the union at each change of action and leave the orbit
              // continuous. Motion footage is separate from the fixed plates.
              if (frame % fps === 0) lab.fit();
              const az = 0.62 + (frame / length) * Math.PI * 2;
              lab.view(az, 0.16 + 0.12 * Math.sin(az), 0.84);
              if (lab.renderer.getContext().getError() !== 0) throw Error('WebGL');
              for (const { model } of lab.rigs)
                model.root.traverse((o) => {
                  if (!o.matrixWorld.elements.every(Number.isFinite)) throw Error('transform');
                  if (o.skeleton && !o.skeleton.boneMatrices.every(Number.isFinite))
                    throw Error('skinning');
                });
              return capture ? document.querySelector('canvas').toDataURL().split(',')[1] : null;
            },
            { frame, length, action, capture: !!out, fps },
          );
          if (out)
            fs.writeFileSync(
              path.join(out, key, String(frame).padStart(3, '0') + '.png'),
              Buffer.from(data, 'base64'),
            );
        }
        assert.deepEqual(errors, []);
        index.push({ key, actions, length, fps });
        console.log(key, length, actions.join(','));
        if (!canSwitch) break;
      }
    }
    assert.equal(index.length, 24);
    if (out) fs.writeFileSync(path.join(out, 'clips.json'), JSON.stringify(index, null, 2));
    console.log('All paired clips passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
