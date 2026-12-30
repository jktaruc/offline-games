// Exercise the terrain index compactor without requiring a WebGL context.
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { terrainVisibility } from '../../through-wild-eyes-definitive/js/ronin-vegetation/visibility.js';
import { lattice } from '../../through-wild-eyes-definitive/js/ronin-vegetation/surface.js';

const noise = lattice(385);
for (let i = -40; i <= 40; i++) {
  const u = i / 93,
    v = (i + 7) / 81;
  assert.ok(Math.abs(noise(u, v, 13, 6) - noise(u + 1, v - 1, 13, 6)) < 1e-12);
}
const width = 82,
  height = 67,
  points = [],
  indices = [],
  boxes = [];
for (let z = 0; z < height; z++)
  for (let x = 0; x < width; x++) {
    const y = x === 18 && z === 41 ? 31 : noise(x / width, z / height, 7, 4) * 4;
    points.push(x, y, z);
    // An opening in the coarse park grid and partial blocks along both edges.
    if (x === width - 1 || z === height - 1 || (x >= 26 && x < 51 && z >= 25 && z < 35)) continue;
    const a = x + width * z,
      d = a + width;
    indices.push(a, d, a + 1, a + 1, d, d + 1);
  }
const g = new T.BufferGeometry();
g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
g.setIndex(indices);
const corner = new T.Vector3();
for (let i = 0; i < indices.length; i += 6) {
  const box = new T.Box3();
  for (const j of [0, 1, 2, 5])
    box.expandByPoint(corner.fromBufferAttribute(g.attributes.position, indices[i + j]));
  boxes.push(box);
}
const original = g.index.array.slice(),
  usage = g.index.usage;
const terrain = terrainVisibility(T, [g]),
  cam = new T.PerspectiveCamera(55, 1.6, 0.05, 63),
  frustum = new T.Frustum();
const clip = new T.Matrix4();
let required = 0;
for (let i = 0; i < 120; i++) {
  const a = (i * Math.PI) / 60;
  cam.position.set(36 + 31 * Math.cos(a), 5 + (i % 11), 31 + 24 * Math.sin(a));
  cam.lookAt(35, 2, 37);
  cam.aspect = i % 2 ? 1.6 : 0.625;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const count = terrain.update(cam),
    version = g.index.version;
  assert.equal(terrain.update(cam), count);
  assert.equal(g.index.version, version, 'stationary camera triggered an upload');
  assert.equal(g.drawRange.count, count * 3);
  const submitted = new Set();
  for (let k = 0; k < g.drawRange.count; k += 6) submitted.add(g.index.array[k]);
  assert.equal(submitted.size * 2, count);
  for (let k = 0; k < boxes.length; k++)
    if (frustum.intersectsBox(boxes[k])) {
      assert.ok(submitted.has(original[k * 6]), 'terrain gap while turning');
      required++;
    }
}
terrain.dispose();
assert.deepEqual(g.index.array, original);
assert.equal(g.index.usage, usage);
assert.equal(g.drawRange.count, Infinity);
g.setIndex([2, 3, 5, 4, 3, 2]);
assert.equal(terrainVisibility(T, [g]).full, 0);
assert.deepEqual([...g.index.array], [2, 3, 5, 4, 3, 2]);
console.log(
  '120 alternating camera aspects,',
  required,
  'visible quad checks, restoration and texture wrap passed',
);
