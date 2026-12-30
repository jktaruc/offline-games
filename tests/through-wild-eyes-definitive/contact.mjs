// Exercise the shipped rig without a DOM, world, renderer or wildlife atlas.
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { flyingFox } from '../../through-wild-eyes-definitive/js/models/painted-flying-fox.js';
import {
  contactFrame,
  solveKnee,
  stride,
} from '../../through-wild-eyes-definitive/js/ronin-wildlife/contact.js';

const V = T.Vector3;
for (const side of [-1, 1]) {
  const hip = new V(),
    knee = new V();
  for (const reach of [0.02, 0.065, 0.15, 0.25]) {
    const foot = new V(0, 0, reach);
    solveKnee(hip, knee, foot, side, 0.077);
    assert.ok(knee.x * side >= 0);
    for (const point of [hip, foot]) assert.ok(Math.abs(point.distanceTo(knee) - 0.077) < 1e-6);
  }
}
assert.equal(contactFrame(null, 0), null);
assert.ok(Math.abs(stride(0.2) - stride(0.1) - 0.1) < 1e-6);
assert.ok(Math.abs(stride(-0.07) - stride(0.93)) < 1e-6);

const m = flyingFox(new T.Scene());
const wings = m.spine.children.filter((o) => o.name === 'patagium');
assert.equal(wings.length, 2);
let time = 0;
function pose(mode, options = {}, frames = 1) {
  for (let i = 0; i < frames; i++) {
    m.pose({
      mode,
      dt: 1 / 60,
      time: (time += 1 / 60),
      first: false,
      flapping: mode === 'fly',
      speed: 7,
      ...options,
    });
    m.root.updateMatrixWorld(true);
  }
}
function vertices() {
  const arrays = [];
  m.root.traverse((o) => {
    if (o.isMesh) arrays.push(o.geometry.attributes.position.array.slice());
  });
  return arrays;
}
for (const slope of [-0.45, 0, 0.45]) {
  const contact = contactFrame({ dir: new V(Math.cos(slope), Math.sin(slope), 0), r: 0.02 }, 0);
  pose('hang', { contact }, 90);
  for (const wing of wings) {
    const { position } = wing.geometry.attributes;
    // Wing row zero terminates on the actual ankle centre, never a free point.
    const ankle = new V().fromBufferAttribute(position, 12).applyMatrix4(wing.matrixWorld);
    const joints = [];
    m.jointLines(joints);
    assert.ok(
      joints.some((p) => p.distanceTo(ankle) < 1e-5),
      'detached membrane',
    );
    // Each toe needs at least one vertex on the reference cylinder.
    const stride = 13 * 6;
    for (let i = 0; i < 5; i++) {
      let gap = Infinity;
      for (let j = 0; j < stride; j++) {
        const point = new V()
          .fromBufferAttribute(position, position.count - (5 - i) * stride + j)
          .applyMatrix4(wing.matrixWorld);
        const distance = Math.hypot(
          (point.y - contact.radius) * Math.cos(slope) - point.x * Math.sin(slope),
          point.z,
        );
        gap = Math.min(gap, Math.abs(distance - contact.radius));
      }
      assert.ok(gap < 0.003, 'toe gap ' + gap);
    }
  }
}
pose('hang', {}, 65);
const version = wings[0].geometry.attributes.position.version;
pose('hang', {}, 5);
assert.equal(wings[0].geometry.attributes.position.version, version, 'idle reupload');
pose('fly', { roll: 0.32 }, 45);
const bend = m.captureBend(),
  flight = vertices();
assert.equal(bend[4], 0);
pose('hang', { chew: 1 }, 40);
assert.equal(m.captureBend()[4], 1);
m.showBend(bend);
assert.deepEqual(vertices(), flight, 'replay deformation');
pose('fly', { first: true });
assert.ok(!m.root.visible);
pose('fly', { flapping: false }, 100);
assert.ok(m.root.visible);
const box = new T.Box3().setFromObject(m.root, true),
  span = box.max.x - box.min.x;
assert.ok(span > 0.98 && span < 1.17);
console.log('Contact, stride, replay, settled uploads, visibility and glide span passed', span);
