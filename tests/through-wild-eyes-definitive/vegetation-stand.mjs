// View changes faster than the park's tree LOD refresh. A crown skipped
// today must be drawable again without rebuilding or changing the park.
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { lowStand } from '../../through-wild-eyes-definitive/js/ronin-vegetation/visibility.js';

const geometry = new T.BoxGeometry(1, 3, 1).translate(0, 7, 0);
const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(), 30);
const camera = new T.PerspectiveCamera(42, 1, 0.01, 120);
const clip = new T.Matrix4(),
  frustum = new T.Frustum();
const buffer = mesh.instanceMatrix;
const aim = (yaw, angle = 0) => {
  camera.rotation.set(angle, yaw, 0, 'YXZ');
  camera.updateMatrixWorld();
  return frustum.setFromProjectionMatrix(
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
};
function populate(trees) {
  mesh.count = trees.length;
  trees.forEach(([x, y, z], i) =>
    mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(i * 0.27).setPosition(x, y, z)),
  );
  buffer.needsUpdate = true;
  return buffer.array.slice(0, trees.length * 16);
}
function retained() {
  return Array.from({ length: mesh.count }, (_, i) => buffer.array[16 * i + 14]);
}
mesh.castShadow = true;
assert.equal(lowStand(T, mesh, true), null);
mesh.castShadow = false;
assert.equal(lowStand(T, { geometry: geometry.toNonIndexed() }, true), null);
const cull = lowStand(T, mesh, true);
populate([]);
cull.update(aim(0), true);
assert.equal(mesh.count, 0);
const prefix = populate([
  [0, 0, 20],
  [0, 0, -20],
  [0, 0, -4],
  [0, 0, 26],
]);
cull.update(aim(0), true);
assert.equal(mesh.count, 4, 'only the first nonempty upload is exempt');
cull.update(aim(0), false);
assert.deepEqual(retained(), [-20]);
const version = buffer.version;
cull.update(aim(0), false);
assert.equal(buffer.version, version);
cull.update(aim(Math.PI), false);
assert.deepEqual(retained(), [20, 26]);
assert.equal(buffer.version, version + 1);
assert.equal(buffer.updateRanges[0].count, 32);
cull.update(aim(0, -1), false);
assert.equal(mesh.count, 0);
cull.update(aim(0, 1.08), false);
assert.deepEqual(retained(), [-4]);
cull.update(null, false);
assert.deepEqual(buffer.array.slice(0, prefix.length), prefix);
assert.equal(mesh.count, 4);
// A fresh write can have the same count and a different visible subset.
populate([
  [0, 0, -32],
  [0, 0, 14],
  [0, 0, -6],
  [0, 0, 22],
]);
cull.update(aim(0), true);
assert.deepEqual(retained(), [-32]);
cull.update(aim(Math.PI), false);
assert.deepEqual(retained(), [14, 22]);

const positions = Array.from({ length: 30 }, (_, i) => [
  13 * Math.cos(i),
  Math.sin(i * 0.3),
  17 * Math.sin(i),
]);
const full = populate(positions),
  point = new T.Vector3(),
  matrix = new T.Matrix4();
let views = 0,
  tests = 0;
for (const aspect of [0.75, 1.5]) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  for (const pitch of [-0.15, 0, 0.42, 0.9])
    for (let j = 0; j < 36; j++) {
      cull.update(aim((Math.PI * j) / 18, pitch), views++ === 0);
      // Check original, scaled and wind-deflected vertices against the
      // actual camera planes, independent of the band calculation.
      const visible = retained();
      for (let i = 0; i < positions.length; i++) {
        matrix.fromArray(full, i * 16);
        const z = full[16 * i + 14];
        const pos = geometry.attributes.position;
        for (let v = 0; v < pos.count; v++)
          for (const direction of [-1, 0, 1]) {
            point.fromBufferAttribute(pos, v);
            point.x = point.x * (1 + 0.052 * direction) + (0.67 + 0.004 * point.y * point.y) * direction;
            point.z += 0.45 * direction;
            point.y -= 0.25 * direction;
            if (frustum.containsPoint(point.applyMatrix4(matrix))) {
              assert(visible.includes(z), 'an on-screen vertex lost its tree');
              tests++;
            }
          }
      }
    }
}
assert(tests > 1000);
cull.restore();
assert.equal(mesh.count, positions.length);
assert.deepEqual(buffer.array.slice(0, full.length), full);
assert.equal(buffer.updateRanges.length, 0);
geometry.dispose();
mesh.material.dispose();
mesh.dispose();
console.log('Tree filter passed', views, 'views and', tests, 'visible vertex checks');
