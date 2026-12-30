const assert = require('node:assert/strict');
module.exports = async (p) => {
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...pts) =>
    cdp.send('Input.dispatchTouchEvent', {
      type: 'touch' + type,
      touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })),
    });
  await touch('Start', [90, 670]);
  await touch('Start', [90, 670], [960, 700]);
  await touch('Move', [120, 640], [960, 700]);
  const a = await p.evaluate(() => {
    g.step(30);
    const i = g.input.read();
    return [g.animal.state, i.x, i.y, i.flap, i.zoom];
  });
  console.log(a);
  assert(a[0] === 'fly' && a[1] > 0.3 && a[2] > 0.3 && a[3] && a[4] === 1);
  await touch('Cancel');
  await touch('Start', [540, 350], [650, 350]);
  await touch('Move', [490, 350], [700, 350]);
  const z = await p.evaluate(() => g.input.read().zoom);
  console.log('zoom', z);
  assert(z < 1);
  await touch('End');
  await touch('Start', [90, 670], [960, 700]);
  await p.setViewportSize({ width: 768, height: 1024 });
  await p.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
  assert(await p.evaluate(() => !g.input.read().flap && g.input.stick.id === null && !g.input.I.looking));
  await p.evaluate(() => {
    for (const mode of ['first', 'cinematic', 'aerial', 'third']) {
      g.rig.set(mode);
      g.step(5);
      if (g.animal.model.root.visible === (mode === 'first')) throw Error(mode);
    }
  });
  console.log('released and visible');
};
