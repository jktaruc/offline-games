// Use the same frozen game and camera as the paired screenshots. Track V8
// objects and external backing storage separately. Neither is GPU memory.
const assert = require('node:assert/strict');
const fs = require('node:fs');
module.exports = async function memory({ p, out }, base, capture) {
  const client = await p.context().newCDPSession(p);
  const samples = [];
  async function measure(label) {
    const read = async () => {
      const { usedSize, backingStorageSize } = await client.send('Runtime.getHeapUsage');
      assert(usedSize > 0 && backingStorageSize > 0);
      return { heap: usedSize, external: backingStorageSize };
    };
    const live = await read();
    await client.send('HeapProfiler.collectGarbage');
    const retained = await read();
    const draw = await p.evaluate(() => {
      const { W, renderer } = window.game;
      const v = W.vegetation;
      const layers = {};
      for (const [name, m] of Object.entries(v.batches)) {
        const attrs = [
          m.instanceMatrix,
          m.instanceColor,
          m.geometry.attributes.rvRange,
          m.geometry.attributes.rvRush,
        ].filter(Boolean);
        if (attrs.some((a) => a.count < m.count)) throw Error('Short attribute in ' + name);
        layers[name] = [m.count, m.instanceMatrix.count, attrs.reduce((n, a) => n + a.array.byteLength, 0)];
      }
      return {
        ...renderer.info.memory,
        tiles: v.stats.tiles,
        layers,
        error: renderer.getContext().getError(),
      };
    });
    assert.equal(draw.error, 0);
    samples.push({ label, live, retained, ...draw });
    console.log(label, live, retained, draw.tiles, draw.textures, draw.geometries);
  }
  // Low can first upload a texture and a mesh when returning from the
  // outer park. Record that cold start, then warm the entire route before
  // checking all five snapshots. Keep the original Ultra trial unchanged.
  const warmup = out.quality !== 'ultra';
  const laps = [];
  await capture(p, 'verge', 0);
  await measure(warmup ? 'cold' : 'verge');
  let cold;
  if (warmup) cold = samples.pop();
  for (let lap = warmup ? -1 : 0; lap < 4; lap++) {
    // Walk the cache through sharp turns and distant cuts without rendering
    // intermediate frames. Only the end pose is drawn and read back.
    const route = await p.evaluate(() => {
      const { camera: cam, W } = game,
        v = W.vegetation;
      const rows = [];
      const path = [
        [277, 87],
        [279, 86],
        [279, 86],
        [285, 85],
        [290, 86],
        [112.6, 169.4],
        [111, 173],
        [128, 181],
        [244, 259],
        [372, -472],
        [357, -457],
        [-133, 140],
        [277, 87],
      ];
      for (let index = 0; index < path.length; index++) {
        const [x, z] = path[index];
        cam.position.set(x, v.field.height(x, z) + 0.65, z);
        cam.lookAt(x + (index === 2 ? 6 : -6), cam.position.y - 0.05, z - 2);
        cam.updateMatrixWorld();
        v.update(cam, true, 1, true);
        const counts = Object.values(v.batches).map((m) => m.count);
        const { tiles, rebuildMs } = v.stats;
        rows.push({ tiles, rebuildMs, counts });
      }
      return rows;
    });
    if (lap > 0)
      assert.deepEqual(
        route.map((r) => r.counts),
        laps[0].map((r) => r.counts),
      );
    if (lap >= 0) laps.push(route);
    await capture(p, 'verge', 0);
    await measure(lap < 0 ? 'verge' : 'lap ' + (lap + 1));
  }
  assert.equal(new Set(samples.map((r) => r.textures)).size, 1);
  assert.equal(new Set(samples.map((r) => r.geometries)).size, 1);
  assert(samples.at(-1).retained.heap < samples[1].retained.heap + 2 * 1024 * 1024);
  assert(samples.at(-1).retained.external < samples[1].retained.external + 1024 * 1024);
  assert.deepEqual(samples.at(-1).layers, samples[1].layers);
  fs.writeFileSync(
    base + '-memory.json',
    JSON.stringify(
      {
        build: out.build,
        quality: out.quality,
        residentDay: out.residentDay,
        cold,
        samples,
        laps,
      },
      null,
      2,
    ),
  );
};
