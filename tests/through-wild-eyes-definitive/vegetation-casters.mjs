// Independent of the viewer, a trunk just behind the camera can still
// cover the entire foreground with its shadow. Exercise stale predictions.
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { casterPrefix } from '../../through-wild-eyes-definitive/js/ronin-vegetation/visibility.js';
import { linearTile, tintGutters } from '../../through-wild-eyes-definitive/js/ronin-vegetation/surface.js';

const geometry = new T.BoxGeometry(2, 5, 1);
const material = new T.MeshBasicMaterial();
const mesh = new T.InstancedMesh(geometry, material, 65);
assert.equal(casterPrefix(T, mesh), null);
mesh.castShadow = true;
mesh.customDepthMaterial = material;
assert.equal(casterPrefix(T, mesh), null);
mesh.customDepthMaterial = undefined;
mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(195), 3);
assert.equal(casterPrefix(T, mesh), null);
mesh.instanceColor = null;
geometry.setAttribute('extra', new T.InstancedBufferAttribute(new Float32Array(65), 1));
assert.equal(casterPrefix(T, mesh), null);
geometry.deleteAttribute('extra');
const light = new T.OrthographicCamera(-13, 13, 11, -11, 0.5, 120);
const eye = new T.PerspectiveCamera(47, 1, 0.1, 90);
eye.lookAt(0, 0, -1);
eye.updateMatrixWorld();
const matrix = new T.Matrix4(),
  f = new T.Frustum(),
  world = new T.Vector3(),
  pos = geometry.attributes.position;
const ids = new Map();
let before = 0,
  after = 0,
  tested = 0,
  behind = 0,
  skipped = 0;
const prior = () => before++,
  post = () => after++;
mesh.onBeforeShadow = prior;
mesh.onAfterShadow = post;
function sun(x, yaw) {
  light.position.set(x, 20, 33);
  light.lookAt(x + Math.sin(yaw) * 15, 0, 0);
  light.updateMatrixWorld();
  return f.setFromProjectionMatrix(matrix.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse));
}
function fill(count, step) {
  mesh.count = count;
  ids.clear();
  for (let i = 0; i < count; i++) {
    matrix
      .makeRotationY(0.37 * i)
      .scale(new T.Vector3(1, 1.2, 0.9))
      .setPosition(i * 1.5 - 42 + step, 0, Math.cos(i * 17) * 17);
    mesh.setMatrixAt(i, matrix);
    ids.set(matrix.elements[12], i);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
for (const n of [0, 1, 6, 65, 20]) {
  const strip = casterPrefix(T, mesh);
  fill(n, 0);
  const original = mesh.instanceMatrix.array.slice();
  strip.refresh(sun(0, 0));
  const prefix = mesh.instanceMatrix.array;
  assert.equal(new Set(Array.from({ length: n }, (_, i) => prefix[16 * i + 12])).size, n);
  for (let phase = -12; phase < 13; phase++) {
    const lit = sun(phase * 4, phase * 0.5);
    mesh.onBeforeShadow(null, mesh, eye, light, geometry, { isMeshDepthMaterial: true });
    const keys = new Set(Array.from({ length: mesh.count }, (_, i) => prefix[16 * i + 12]));
    skipped += n - mesh.count;
    for (const [key, i] of ids) {
      matrix.fromArray(original, 16 * i);
      for (let v = 0; v < pos.count; v++) {
        world.fromBufferAttribute(pos, v).applyMatrix4(matrix);
        if (!lit.containsPoint(world)) continue;
        assert(keys.has(key), 'removed a possible caster');
        if (world.z > 0) behind++;
        tested++;
      }
    }
    mesh.onAfterShadow();
    assert.equal(mesh.count, n);
  }
  mesh.onBeforeShadow(null, mesh, eye, eye, geometry, { isMeshDepthMaterial: true });
  assert.equal(mesh.count, n, 'unexpected camera must be a no-op');
  mesh.onAfterShadow();
  strip.dispose(true);
  assert.equal(mesh.onBeforeShadow, prior);
  assert.equal(mesh.onAfterShadow, post);
  assert.deepEqual(prefix, original);
}
assert.equal(before, after);
assert(behind > 0 && skipped > 0);
// New host upload between frames takes precedence over earlier ordering.
const filter = casterPrefix(T, mesh);
fill(65, 0);
filter.refresh(sun(0, 0));
fill(13, 12);
const replacement = mesh.instanceMatrix.array.slice();
filter.dispose(false);
assert.deepEqual(mesh.instanceMatrix.array, replacement);
geometry.dispose();
material.dispose();
mesh.dispose();
console.log('Shadow sweeps', { tested, behind, skipped, callbacks: before });

// Cover all byte values, a translucent neighbour, a blank motif and
// differently coloured cells. Tint must never change a coverage byte.
const data = new Uint8Array(4 * 256);
for (let i = 0; i < 256; i++) data.set([i, 255 - i, 0, i], 4 * i);
const tex = { image: { data, width: 16, height: 16 } };
linearTile(T, tex);
const on = data.slice();
tintGutters(tex.image);
for (let i = 0; i < 256; i++) {
  assert.equal(data[4 * i + 3], i);
  if (i) assert.deepEqual(data.slice(4 * i, 4 * i + 4), on.slice(4 * i, 4 * i + 4));
}
const two = { width: 4, height: 2, data: new Uint8Array(32) };
two.data.set([125, 0, 0, 255], 0);
two.data.set([0, 200, 0, 255], 12);
two.data.set([12, 14, 9, 67], 16);
tintGutters(two);
assert.deepEqual([...two.data.slice(4, 12)], [78, 0, 0, 0, 0, 124, 0, 0]);
assert.deepEqual([...two.data.slice(16, 20)], [12, 14, 9, 67]);
const empty = new Uint8Array(16);
tintGutters({ width: 2, height: 2, data: empty });
assert.equal(empty.some(Boolean), false);
console.log('Cutout colour, motif isolation and alpha preservation passed');
