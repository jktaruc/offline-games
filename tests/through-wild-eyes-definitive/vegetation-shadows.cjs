// Toggle only the instance-count restriction. Preserve camera, light,
// upload order, wind, postprocessing and the final colour transform.
const assert = require('node:assert/strict');
const fs = require('node:fs');
module.exports = async function shadows({ p, out }, base, capture) {
  assert(['high', 'ultra'].includes(out.quality));
  const results = [];
  for (const view of ['verge', 'floor', 'highbank']) {
    await capture(p, view, 0);
    const result = await p.evaluate(() => {
      const { W, renderer: r } = window.game;
      const gl = r.getContext(),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      const meshList = W.trees.meshes
        .flat()
        .flatMap((level) => [level.bark, level.leaves])
        .filter((mesh) => mesh.castShadow && mesh.count);
      const counts = meshList.map((m) => m.count);
      const hooks = meshList.map((m) => m.onBeforeShadow);
      let restore = false;
      let omitted = 0;
      for (const [index, m] of meshList.entries()) {
        m.onBeforeShadow = function (...args) {
          const count = this.count;
          hooks[index].apply(this, args);
          if (restore) this.count = count;
          else omitted += count - this.count;
        };
      }
      function read(pixels) {
        r.info.reset();
        W.render(0);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        if (meshList.some((m, i) => m.count !== counts[i]))
          throw Error('Shadow count persisted after rendering');
        return r.info.render.triangles;
      }
      try {
        const a = new Uint8Array(4 * w * h),
          b = new Uint8Array(a.length);
        const filtered = read(a);
        restore = true;
        const full = read(b);
        let changed = 0;
        for (let j = 0; j < a.length; j += 4)
          if (a[j] !== b[j] || a[j + 1] !== b[j + 1] || a[j + 2] !== b[j + 2] || a[j + 3] !== b[j + 3])
            changed++;
        return { filtered, full, omitted, pixels: w * h, changed, gl: gl.getError() };
      } finally {
        meshList.forEach((m, i) => (m.onBeforeShadow = hooks[i]));
      }
    });
    console.log(view, result);
    results.push({ view, ...result });
    fs.writeFileSync(
      base + '-shadows.json',
      JSON.stringify({ build: out.build, quality: out.quality, results }, null, 2),
    );
    assert.equal(result.gl, 0);
    assert(result.filtered > 0 && result.filtered <= result.full);
    assert.equal(result.changed, 0, view);
  }
  assert(
    results.some((s) => s.omitted > 0 && s.filtered < s.full),
    'Shadow restriction not exercised',
  );
};
