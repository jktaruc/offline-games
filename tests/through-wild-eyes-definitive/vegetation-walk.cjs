// Same frozen world and fixed buffers as the stationary captures. Translate
// the camera across a tree tile boundary, then probe subpixel stability.
const fs = require('node:fs');
const assert = require('node:assert/strict');
async function* steps(page, base, out) {
  const poses = 18;
  const frames = [];
  for (let step = -1; step < poses; step++) {
    const { image, ...sample } = await page.evaluate((i) => {
      const g = window.game,
        w = g.W,
        cam = g.camera,
        r = g.renderer,
        gl = r.getContext();
      if (i === -1) {
        g.rig.set('first');
        g.animal.model.root.visible = false;
        g.timer.getDelta = () => 1 / 30;
        cam.fov = 64;
        cam.updateProjectionMatrix();
        window.track = new Map();
        window.ended = new Set();
      }
      const k = Math.max(0, i),
        x = 114.4 - k * 0.35,
        z = 174.6 - k * 0.112;
      const eye = w.H(x, z) + 0.85;
      cam.position.set(x, eye, z);
      cam.lookAt(x - 1.3, eye - 0.55, z - 5);
      cam.updateMatrixWorld();
      g.t = 6 + k * 0.18;
      const pixel = new Uint8Array(4);
      const start = performance.now();
      w.trees.update(cam, 0, true);
      r.info.reset();
      g.frame();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      const ms = performance.now() - start;
      const next = new Map();
      let switches = 0,
        returns = 0,
        shifts = 0;
      for (const name of ['tussock', 'sedge', 'distant', 'fern']) {
        const m = w.vegetation.batches[name],
          a = m.instanceMatrix.array;
        for (let j = 0; j < m.count; j++) {
          const off = j * 16,
            id = a[off + 12] + ',' + a[off + 14],
            y = a[off + 13];
          if (next.has(id)) throw Error('duplicate ' + id);
          const prev = window.track.get(id);
          if (prev && prev.name !== name) switches++;
          if (prev && y !== prev.y) shifts++;
          if (!prev && window.ended.has(id)) returns++;
          next.set(id, { name, y });
        }
      }
      for (const id of window.track.keys()) if (!next.has(id)) window.ended.add(id);
      window.track = next;
      return {
        camera: cam.position.toArray(),
        ms: +ms.toFixed(1),
        calls: r.info.render.calls,
        triangles: r.info.render.triangles,
        plants: next.size,
        switches,
        returns,
        shifts,
        ...r.info.memory,
        // Encode after the timed readback so each step can be compared offline.
        image: i >= 0 ? r.domElement.toDataURL('image/jpeg', 0.94) : null,
      };
    }, step);
    if (image) fs.writeFileSync(base + '-walk-' + step + '.jpg', Buffer.from(image.split(',')[1], 'base64'));
    if (step >= 0) frames.push(sample);
    yield sample;
  }
  // Two stationary renders with a 1/4-pixel shift. Uncompensated differences
  // include ordinary edges. Compare identical builds and settings, never FPS.
  const probe = await page.evaluate(() => {
    const g = game,
      cam = g.camera,
      gl = g.renderer.getContext(),
      w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight;
    const count = w * Math.floor(0.55 * h);
    function render(offset) {
      cam.setViewOffset(w, h, offset, 0, w, h);
      g.frame();
      const bytes = new Uint8Array(count * 4);
      gl.readPixels(0, 0, w, count / w, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      return bytes;
    }
    const a = render(0),
      b = render(0.25);
    let diff = 0,
      edges = 0;
    for (let j = 0; j < a.length; j += 4) {
      const delta = Math.abs(
        (a[j] - b[j]) * 0.21 + (a[j + 1] - b[j + 1]) * 0.72 + (a[j + 2] - b[j + 2]) * 0.07,
      );
      diff += delta;
      if (delta > 24) edges++;
    }
    cam.clearViewOffset();
    return {
      pixels: count,
      meanDelta: +(diff / count).toFixed(3),
      over24Percent: +((100 * edges) / count).toFixed(3),
    };
  });
  const sorted = frames.map((f) => f.ms).sort((a, b) => a - b);
  const stats = {
    meanMs: +(sorted.reduce((a, b) => a + b, 0) / poses).toFixed(1),
    medianMs: (sorted[8] + sorted[9]) / 2,
    maxMs: sorted[poses - 1],
    switches: frames.reduce((n, f) => n + f.switches, 0),
    returns: frames.reduce((n, f) => n + f.returns, 0),
    shifts: frames.reduce((n, f) => n + f.shifts, 0),
    probe,
  };
  assert.ok(frames.every((f) => f.ms > 0 && f.triangles > 0 && f.camera.every(Number.isFinite)));
  assert.ok(stats.switches > 0, 'the route missed the grass transition');
  assert.equal(stats.shifts, 0, 'plant base moved during a detail change');
  assert.equal(stats.returns, 0, 'plant vanished and returned on the one-way route');
  for (const field of ['geometries', 'textures'])
    assert.equal(new Set(frames.map((f) => f[field])).size, 1, 'unexpected change in ' + field);
  console.log(stats);
  fs.writeFileSync(
    base + '-walk.json',
    JSON.stringify({ quality: out.quality, build: out.build, stats, frames }, null, 2),
  );
}

// Alternate which build goes first at each pose. Both must finish the
// current step before either one can move on. The two contexts never
// submit work at the same time.
module.exports = async function walk(current, base, ref) {
  const route = steps(current.p, base, current.out);
  if (!ref) {
    for await (const frame of route) assert.ok(frame.ms > 0);
    return;
  }
  const other = steps(ref.p, base + '-reference', ref.out);
  for (let i = 0; ; i++) {
    const [a, b] = i % 2 ? [other, route] : [route, other];
    const first = await a.next();
    const second = await b.next();
    assert.equal(first.done, second.done);
    if (first.done) break;
    assert.deepEqual(first.value.camera, second.value.camera);
    assert.equal(first.value.plants, second.value.plants);
  }
};
