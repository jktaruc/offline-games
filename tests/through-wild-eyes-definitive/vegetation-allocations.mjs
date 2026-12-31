// Synthetic boundary crossings to distinguish allocation churn from retained
// memory. Pass a checkout path to measure an earlier vegetation implementation.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const root = pathToFileURL(
  path.resolve(process.argv[2] || '.', 'through-wild-eyes-definitive/js/ronin-vegetation') + '/',
);
const { roots } = await import(new URL('understorey.js', root));
const { PRESETS } = await import(new URL('field.js', root));
const { canopyLight } = await import(new URL('skylight.js', root));
const map = {
  width: 192,
  height: 192,
  x0: -96,
  z0: -96,
  zones: new Uint8Array(192 ** 2).fill(1),
  shade: new Uint8Array(192 ** 2).fill(184),
};
const field = { map, height: (x, z) => 10 + 0.025 * x - 0.017 * z, water: 0 };
const trees = Array.from({ length: 30 }, (_, i) => {
  const x = ((i % 6) - 2.5) * 4,
    z = (Math.floor(i / 6) - 2) * 5;
  return { x, z, y: field.height(x, z), s: 1, t: i % 5 };
});
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera();
const detail = roots(T, scene, trees, field, PRESETS.ultra, null, canopyLight(T, null));
const visit = (x) => {
  cam.position.set(x, 11, 1);
  detail.update(cam);
  return detail.mesh.geometry;
};
const buffers = (g) => [g.index, ...Object.values(g.attributes)].map((a) => a.array);
const fingerprint = (g) => {
  const hash = createHash('sha256');
  for (const data of buffers(g)) hash.update(data);
  return hash.digest('hex');
};
const result = [];
for (const [name, steps] of [
  ['same stand', [-0.1, 0.1]],
  ['changing stands', [-20, 0, 20, 0]],
]) {
  for (let n = 0; n < 4; n++) visit(steps[n % steps.length]);
  const signatures = steps.map((x) => fingerprint(visit(x)));
  let bytes = 0,
    rebuilt = 0;
  const frames = 32;
  for (let i = 0; i < frames; i++) {
    const prev = detail.mesh.geometry;
    const index = i % steps.length;
    const g = visit(steps[index]);
    if (g !== prev) {
      rebuilt++;
      for (const a of buffers(g)) bytes += a.byteLength;
    }
    assert.equal(fingerprint(g), signatures[index]);
  }
  if (!process.argv[2]) {
    if (name === 'same stand') assert.equal(rebuilt, 0);
    else assert.equal(rebuilt, frames);
  }
  result.push({ name, frames, rebuilt, bytes, signatures });
}
detail.dispose();
assert.equal(scene.children.length, 0);
console.log(JSON.stringify(result, null, 2));
