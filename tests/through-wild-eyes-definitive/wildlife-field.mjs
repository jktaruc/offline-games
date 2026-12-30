// Contact, timing and replay regressions from the field review. Thresholds
// constrain these models in metres. They are not wildlife measurements.
import assert from 'node:assert/strict';
import { Scene, Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { makeIbis } from '../../through-wild-eyes-definitive/js/models/ibis.js';
import { cockatoo } from '../../through-wild-eyes-definitive/js/models/painted-cockatoo.js';
import { flyingFox } from '../../through-wild-eyes-definitive/js/models/painted-flying-fox.js';
import { makeKookaburra } from '../../through-wild-eyes-definitive/js/models/kookaburra.js';

const dt = 1 / 60;
const point = new Vector3();
for (const detail of [1, 0.45]) {
  const ibis = makeIbis(detail);
  for (const slope of [0, -0.07, 0.07]) {
    const contact = { height: (x, z) => Math.max(-0.025, Math.min(0.025, slope * z)) };
    let min = Infinity,
      max = -Infinity;
    for (let i = 0; i < 240; i++) {
      ibis.pose({ dt, time: i * dt, mode: 'ground', feed: +(i < 180), contact });
      ibis.root.updateMatrixWorld(true);
      point.set(0, -0.054, -0.18).applyMatrix4(ibis.head.matrixWorld);
      const clearance = point.y - contact.height(point.x, point.z);
      assert(clearance > 0, 'bill below surface');
      if (i >= 60 && i < 180) {
        min = Math.min(min, clearance);
        max = Math.max(max, clearance);
      }
      if (i === 239) assert(clearance > 0.35, 'failed to lift head');
    }
    assert(min < 0.006 && max < 0.013 && max - min > 0.005, 'probe missed the ground');
    console.log(
      'ibis',
      detail,
      slope,
      'bill centre clearance (mm)',
      (1000 * min).toFixed(2),
      (1000 * max).toFixed(2),
    );
  }
}

const fox = flyingFox(new Scene());
const wings = fox.spine.children.filter((node) => node.name === 'patagium');
const capture = () => wings.map((wing) => wing.geometry.attributes.position.array.slice());
let rest,
  open,
  frame,
  peak = 0;
for (let i = -60; i <= 240; i++) {
  fox.pose({
    dt,
    time: (i + 60) * dt,
    mode: 'hang',
    groom: i > 30 && i <= 162,
    contact: { radius: 0.02, slope: 0.1, heading: 0 },
  });
  if (i < 30) continue;
  const mesh = capture();
  if (i === 30) rest = mesh;
  const travel = mesh.map((positions, side) => {
    let largest = 0;
    for (let j = 0; j < positions.length; j += 3) {
      point.fromArray(positions, j);
      const displacement = point.distanceTo(new Vector3().fromArray(rest[side], j));
      largest = Math.max(largest, displacement);
      // Row zero ends at the ankle. The last five strips are its claws.
      if (j === 12 * 3 || j >= positions.length - 5 * 13 * 6 * 3) assert(displacement < 1e-6);
    }
    return largest;
  });
  assert(Math.min(...travel) < 1e-6, 'opposite wing moved');
  if (Math.max(...travel) > peak) {
    peak = Math.max(...travel);
    frame = fox.captureBend();
    open = mesh;
  }
  if (i === 162) assert(Math.max(...travel) < 0.032, 'did not refold');
  if (i === 240) assert(Math.max(...travel) < 0.0001, 'did not settle');
}
assert(peak > 0.08 && peak < 0.11);
fox.showBend(frame);
assert.deepEqual(capture(), open);
console.log('fox peak wing travel (mm)', (peak * 1000).toFixed(2), 'ankle, toes and replay stable');

const cock = cockatoo(new Scene());
const call = (i, strength) => {
  cock.pose(dt, i * dt, true, false, 0, 0, 0, false, false, strength, {});
  return cock.captureBend();
};
const first = call(0, 1);
assert(first > 0 && first < 0.25);
for (let i = 1; i < 36; i++) call(i, 1);
const high = call(36, 1),
  release = call(37, 0);
assert(high > 0.98 && release < high && release > 0.9);
const kook = makeKookaburra();
for (let i = 0; i < 180; i++) {
  kook.pose({ mode: 'perch', watch: 1, time: i * dt, dt });
  if (i > 24) assert(Math.abs(kook.head.rotation.x + 0.55) < 0.025);
}
console.log('cockatoo crest attack and release, kookaburra gaze hold passed');
