// Run without a browser. Distances are in rig metres and time is in seconds.
import assert from 'node:assert/strict';
import { Scene, Box3, Vector3, Group } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { makePossum } from '../../through-wild-eyes-definitive/js/models/possum.js';
import { makeDragon } from '../../through-wild-eyes-definitive/js/models/dragon.js';
import { makeDuckling } from '../../through-wild-eyes-definitive/js/models/duck.js';
import { cockatoo } from '../../through-wild-eyes-definitive/js/models/painted-cockatoo.js';
import { flyingFox } from '../../through-wild-eyes-definitive/js/models/painted-flying-fox.js';
import { makeIbis } from '../../through-wild-eyes-definitive/js/models/ibis.js';
import { makeKookaburra } from '../../through-wild-eyes-definitive/js/models/kookaburra.js';
import {
  attention,
  foldHand,
  coverts,
} from '../../through-wild-eyes-definitive/js/ronin-wildlife/anatomy.js';
import { footSupport } from '../../through-wild-eyes-definitive/js/ronin-wildlife/contact.js';

const dt = 1 / 60;
const p = new Vector3();
const contact = footSupport({
  state: 'climb',
  climb: { ti: 0, h: 3 },
  env: { trees: [{ radius: 0.25 }], branches: { trunkR: (t, h) => t.radius - h * 0.01 } },
});
assert.equal(contact.trunk, 0.22);
for (const make of [makePossum, makeDragon]) {
  const model = make();
  const pads = [];
  let tail;
  model.root.traverse((o) => {
    if (o.name.endsWith(' pad')) pads.push(o);
    if (o.isSkinnedMesh) tail = o;
  });
  assert.equal(pads.length, 4);
  for (const climbV of [0.32, -0.32]) {
    let near = 4,
      maxGap = 0,
      worst = Infinity;
    for (let i = 0; i < 210; i++) {
      model.pose({ mode: 'climb', time: i * dt, dt, contact, climbV });
      if (i < 70) continue;
      model.root.updateMatrixWorld();
      const gap = (v) => Math.hypot(v.x, v.z + contact.trunk + 0.05) - contact.trunk;
      const distances = pads.map((o) => gap(o.getWorldPosition(p)));
      near = Math.min(near, distances.filter((x) => Math.abs(x) < 0.001).length);
      maxGap = Math.max(maxGap, ...distances);
      assert(Math.min(...distances) > -0.001, 'pad inside bark');
      if (i % 10 === 0) {
        tail.skeleton.update();
        for (let j = 0; j < tail.geometry.attributes.position.count; j++) {
          tail.getVertexPosition(j, p).applyMatrix4(tail.matrixWorld);
          worst = Math.min(worst, gap(p));
        }
      }
    }
    console.log(
      make.name,
      climbV,
      near,
      'planted, peak lift / minimum tail gap mm',
      (1000 * maxGap).toFixed(2),
      (1000 * worst).toFixed(2),
    );
    assert(near >= 2 && maxGap > 0.005 && maxGap < 0.023 && worst > 0);
  }
  if (make === makePossum)
    for (const radius of [0.02, 0.045, 0.085]) {
      for (let i = 0; i < 100; i++) model.pose({ mode: 'branch', time: i * dt, dt, contact: { radius } });
      for (const pad of pads) {
        pad.getWorldPosition(p);
        assert(Math.abs(Math.hypot(p.x, p.y + radius) - radius) < 0.001);
      }
    }
}

const duckling = makeDuckling(),
  sibling = makeDuckling(0.6, duckling);
assert.equal(duckling.head.geometry, sibling.head.geometry);
for (const d of [duckling, sibling])
  for (let i = 0; i < 48; i++)
    d.pose({ dt, time: i * dt, mode: 'swim', look: d === duckling ? 0.61 : -0.61 });
assert(duckling.head.rotation.y > 0.45 && sibling.head.rotation.y < -0.45);
const glance = attention();
let cue;
for (let i = 0; i < 30; i++) cue = glance({ dt, time: i * dt, mode: 'perch', resting: 1 });
assert(cue.resting > 0.97 && cue.open < 0.1);
for (let i = 30; i < 54; i++) cue = glance({ dt, time: i * dt, mode: 'perch', look: 0.4, resting: 1 });
assert(cue.resting < 0.003 && cue.open > 0.9);
for (const make of [makeKookaburra, makeIbis]) {
  const bird = make();
  for (const [mode, stretch] of [
    ['perch', 0],
    ['perch', 1],
    ['fly', 0],
    ['ground', 0],
  ]) {
    for (let i = 0; i < 65; i++) bird.pose({ mode, time: i * dt, dt, stretch, flapping: mode === 'fly' });
    const { arm, wrist } = bird.wings[0];
    assert.equal(arm.visible, !!stretch || mode === 'fly');
    if (stretch) assert(wrist.scale.z < 0.85 && wrist.scale.z > 0.3);
    if (mode === 'fly') assert.equal(wrist.scale.z, 1);
  }
}
const shell = new Group(),
  arm = new Group(),
  hand = new Group();
let previous = 0;
for (let i = 0; i <= 60; i++) {
  const spread = i / 60;
  hand.rotation.set(0, 0, 0);
  coverts(shell, spread, 0);
  foldHand(arm, hand, spread, -1);
  assert(shell.visible || arm.visible);
  assert(Math.abs(previous - arm.scale.x) < 0.021);
  previous = arm.scale.x;
}

const parrot = cockatoo(new Scene()),
  bounds = new Box3();
let low = Infinity,
  high = -Infinity;
for (let i = 0; i < 160; i++) {
  const t = i * dt;
  parrot.pose(dt, t, true, false, 0, 0, 0, false, true, 0, { feed: 1, mode: 'ground' });
  // The portrait adapter adds this bill pitch after the authored motion.
  parrot.head.rotation.x -= 0.32 + 0.12 * Math.sin(t * 14);
  parrot.root.updateMatrixWorld();
  if (i < 60) continue;
  const h = bounds.setFromObject(parrot.head, true).min.y;
  low = Math.min(low, h);
  high = Math.max(high, h);
}
assert(low > 0 && low < 0.004 && high > 0.018 && high < 0.04);
console.log('Cockatoo foraging range mm', (low * 1000).toFixed(2), (high * 1000).toFixed(2));
const fox = flyingFox(new Scene());
const wings = fox.spine.children.filter((o) => o.name === 'patagium');
const capture = () => wings.map((o) => o.geometry.attributes.position.array.slice());
function pose(chew, num) {
  for (let i = 0; i < num; i++)
    fox.pose({
      dt,
      time: i * dt,
      mode: 'hang',
      chew,
      contact: { radius: 0.02, slope: 0.12, heading: 0 },
    });
}
pose(0, 80);
const before = capture(),
  version = wings[1].geometry.attributes.position.version;
for (let i = 0; i < 75; i++)
  fox.pose({
    dt,
    time: i * dt,
    mode: 'hang',
    groom: 1,
    contact: { radius: 0.02, slope: 0.12, heading: 0 },
  });
assert.equal(wings[1].geometry.attributes.position.version, version);
pose(1, 85);
const eating = capture(),
  bend = fox.captureBend();
assert.equal(bend.length, 18);
for (let i = 0; i < 2; i++) {
  const a = before[i],
    b = eating[i];
  // Match the contact tolerance used for grooming. The slope damper is still converging.
  for (let j = a.length - 5 * 13 * 6 * 3; j < a.length; j++) assert(Math.abs(a[j] - b[j]) < 1e-6);
  for (let j = 36; j < 39; j++) assert(Math.abs(a[j] - b[j]) < 1e-6);
  assert(Math.abs(a[24 * 13 * 3 + 2] - b[24 * 13 * 3 + 2]) > 0.035);
}
pose(0, 80);
fox.showBend(bend);
assert.deepEqual(capture(), eating);
console.log(
  'Feeding replay, anchored grip, quiet wing, folded hands, alert interruption and brood passed',
);
