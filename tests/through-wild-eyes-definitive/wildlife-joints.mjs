// No network, DOM or real park. Exercise the same skinned meshes, contacts
// and bat instance batches used by the shipping renderer.
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { makePossum } from '../../through-wild-eyes-definitive/js/models/possum.js';
import { makeIbis } from '../../through-wild-eyes-definitive/js/models/ibis.js';
import { makeKookaburra } from '../../through-wild-eyes-definitive/js/models/kookaburra.js';
import { cockatoo } from '../../through-wild-eyes-definitive/js/models/painted-cockatoo.js';
import { roostDetail } from '../../through-wild-eyes-definitive/js/ronin-wildlife/roost.js';
import { footSupport, stepCycle } from '../../through-wild-eyes-definitive/js/ronin-wildlife/contact.js';
import { observer } from '../../through-wild-eyes-definitive/js/ronin-wildlife/stance.js';
import { attention } from '../../through-wild-eyes-definitive/js/ronin-wildlife/anatomy.js';
import { makeDragon } from '../../through-wild-eyes-definitive/js/models/dragon.js';

const v = new T.Vector3();
const ground = { height: (x, z) => 0.08 * x + 0.05 * z };
const modes = [
  [makePossum, ['ground', 'branch', 'climb', 'leap', 'den'], 8],
  [makeDragon, ['ground', 'swim', 'climb', 'perch'], 9],
  [makeIbis, ['ground', 'fly', 'perch'], 3],
  [makeKookaburra, ['perch', 'ground', 'fly', 'dive'], 0],
];
for (const [make, actions, expectedBones] of modes) {
  const m = make(1);
  const skins = [];
  let vertices = 0;
  m.root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry,
      p = g.attributes.position;
    vertices += p.count;
    assert([...g.index.array].every((k) => k >= 0 && k < p.count));
    for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite));
    if (!o.isSkinnedMesh) return;
    skins.push(o);
    assert.equal(o.skeleton.bones.length, expectedBones);
    const { skinIndex, skinWeight } = g.attributes;
    assert(skinIndex.array.every((x) => x < expectedBones));
    for (let i = 0; i < p.count; i++) {
      let sum = 0;
      for (let c = 0; c < 4; c++) sum += skinWeight.getComponent(i, c);
      assert(Math.abs(sum - 1) < 1e-6);
    }
  });
  assert.equal(skins.length, +!!expectedBones);
  let time = 0;
  for (const mode of actions)
    for (let i = 0; i < 36; i++) {
      m.pose({
        mode,
        time: (time += 1 / 30),
        dt: 1 / 30,
        walk: mode === 'ground' ? 0.45 : 0,
        climbV: mode === 'climb' ? 0.35 : 0,
        flapping: mode === 'fly',
        contact: mode === 'ground' ? ground : null,
        call: 0,
        roll: 0.08,
        pitch: 0.13,
        feed: 0,
        first: false,
      });
      m.root.updateMatrixWorld(true);
      m.root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
      for (const o of skins) {
        o.skeleton.update();
        assert(o.skeleton.boneMatrices.every(Number.isFinite));
        for (let k = 0; k < o.geometry.attributes.position.count; k += 11) {
          o.getVertexPosition(k, v);
          assert(v.applyMatrix4(o.matrixWorld).length() < 1.1, make.name + ' stretch');
        }
      }
    }
  console.log(make.name, vertices, 'vertices', expectedBones, 'skin joints', actions.join(', '));
}
const animal = { state: 'ground', pos: new T.Vector3(), yaw: Math.PI / 2, env: { floor: ground.height } };
assert(Math.abs(footSupport(animal).height(0.1, 0) + 0.005) < 1e-6);
animal.env.floor = () => 3;
assert.equal(footSupport(animal).height(0, 0), 0);
animal.env.threats = [{ x: 0, z: -3 }];
assert(observer(animal) < -0.2);
animal.ai = true;
assert.equal(footSupport(animal), null);
assert.equal(observer(animal), 0);

const left = [],
  right = [],
  walk = stepCycle(0.17, 0.021);
for (let i = 0; i < 100; i++)
  walk(0.0085, 0.02, [left, right], (samples, z, lift) => samples.push([z, lift]));
for (const foot of [left, right]) {
  for (let i = 70; i < 100; i++) {
    const [z, y] = foot[i],
      [oldZ, oldY] = foot[i - 1];
    if (!y && !oldY) assert(Math.abs(z - oldZ - 0.0085) < 1e-5, 'sliding');
    assert(y >= 0 && y < 0.022);
  }
}
const bird = cockatoo(new T.Scene());
const leg = bird.root.getObjectByName('Left tarsus');
for (let i = 0; i < 18; i++)
  bird.pose(1 / 30, i / 30, true, false, 0, 0, 0, false, false, 0, {
    contact: { slope: 0.23, heading: 0.1, radius: 0.018 },
  });
assert(Math.abs(leg.position.y + 0.036 * Math.tan(0.23)) < 1e-6);
assert(leg.getObjectByName('Zygodactyl grip').scale.y < 0.6);
const a = attention(),
  b = attention();
assert.notEqual(a({ time: 2.8, dt: 0.1 }).yaw, b({ time: 2.8, dt: 0.1 }).yaw);

const scene = new T.Scene();
const far = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 24);
for (let i = 0; i < 24; i++) far.setMatrixAt(i, new T.Matrix4().makeTranslation(i, 0, 0));
const { near, update } = roostDetail(scene, far, 24, 4);
const matrix = new T.Matrix4();
for (const [x, active, expected] of [
  [0, 24, 4],
  [4, 17, 4],
  [4, 2, 2],
  [100, 24, 0],
  [4, 0, 0],
]) {
  update(v.set(x, 0, 0), active, x);
  assert.equal(near.count, expected);
  const set = new Set();
  for (const mesh of [near, far])
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      set.add(matrix.elements[12]);
    }
  assert.equal(far.count + near.count, active);
  assert.deepEqual(set, new Set(Array.from({ length: active }, (_, i) => i)));
}
console.log('Perch slope, stride, terrain, attention and disjoint colony LOD passed');
