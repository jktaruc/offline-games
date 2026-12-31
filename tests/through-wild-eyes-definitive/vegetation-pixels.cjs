// Hold the final art, animation and resolution fixed. Compare the filtered
// submission to the same park's unfiltered LOD prefix, before JPEG encoding.
const fs = require('node:fs');
const assert = require('node:assert/strict');
module.exports = async function pixels({ p, out }, base, capture) {
  assert.equal(out.quality, 'low');
  const views = [
    'verge',
    'bank',
    'first',
    'third',
    'floor',
    'log',
    'shade',
    'meadow',
    'canopy',
    'sprig',
    'horizon',
    'highbank',
    'ridge',
  ];
  const results = [];
  for (const view of views) {
    await capture(p, view, 0);
    results.push(
      await p.evaluate(async (view) => {
        const { wind } = await import('../parramatta-park-v3/js/vegetation.js');
        const { W, renderer: r, camera } = window.game;
        const gl = r.getContext(),
          w = gl.drawingBufferWidth,
          h = gl.drawingBufferHeight;
        const a = new Uint8Array(w * h * 4),
          b = new Uint8Array(a.length);
        function draw(bytes) {
          r.info.reset();
          r.render(W.scene, camera);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
          return r.info.render.triangles;
        }
        // Include the tip of the supported wind range and the fallback.
        const strength = view === 'ridge' ? 4 : ['floor', 'sprig', 'bank', 'canopy'].includes(view) ? 3 : 0.6;
        wind.strength.value = strength;
        W.vegetation.update(camera, true, 1);
        const filtered = draw(a);
        W.trees.update(camera, 0, true);
        for (const levels of W.trees.meshes)
          for (const { bark, leaves, cap } of levels)
            if (cap) {
              for (const mesh of [bark, leaves]) {
                mesh.visible = mesh.count > 0;
                mesh.instanceMatrix.clearUpdateRanges();
              }
            }
        const full = draw(b);
        let changed = 0;
        for (let i = 0; i < a.length; i += 4)
          if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3])
            changed++;
        return { view, strength, pixels: w * h, filtered, full, changed, error: gl.getError() };
      }, view),
    );
  }
  fs.writeFileSync(base + '-pixels.json', JSON.stringify({ build: out.build, results }, null, 2));
  console.table(results);
  for (const row of results) {
    assert.equal(row.error, 0);
    assert(row.filtered > 0 && row.filtered <= row.full);
    if (row.strength > 3) assert.equal(row.filtered, row.full);
    assert.equal(row.changed, 0, row.view);
  }
  assert(
    results.some((row) => row.filtered < row.full),
    'filter never engaged',
  );
};
