// Inspect the player geometry in metres. No WebGL or wall-clock timing.
import assert from 'node:assert/strict';
import { Scene, Box3, Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { portrait } from '../../through-wild-eyes-definitive/js/portrait.js';

function rig(id, hz = 60) {
  const model = portrait(new Scene(), { id });
  let frame = 0;
  function pose(mode, n, input = {}) {
    for (let i = 0; i < n; i++) {
      model.pose({
        time: ++frame / hz,
        dt: 1 / hz,
        mode,
        rest: mode !== 'fly',
        flapping: false,
        roll: 0,
        pitch: 0,
        flare: 0,
        walk: 0,
        call: 0,
        first: false,
        ...input,
      });
    }
    model.root.updateMatrixWorld(true);
    return model.captureBend();
  }
  return { model, pose };
}
const box = (obj) => new Box3().setFromObject(obj, true);
const size = (obj) => box(obj).getSize(new Vector3());
const bird = rig('cockatoo'),
  root = bird.model.root;
const tail = root.getObjectByName('Rectrices');
const foot = root.getObjectByName('Zygodactyl grip');
const support = foot.children[0].perchDigits;
bird.pose('ground', 60);
const flat = support.state.slice();
const flatGeometry = foot.children[0].geometry.attributes.position.array.slice();
const pads = box(foot);
assert(pads.min.y >= -1e-5 && pads.min.y < 0.001 && pads.max.y > 0.01, 'grounded toes retain depth');
assert(size(foot).z > 0.09 && size(foot).z < 0.12);
let clearance = Infinity;
for (let i = 0; i < 140; i++) {
  bird.pose('ground', 1, { walk: i > 20 && i < 110 ? 0.44 : 0 });
  clearance = Math.min(clearance, box(tail).min.y);
}
assert(clearance > 0.002, 'tail dragged during ground transitions');
const perch = { contact: { radius: 0.036, slope: 0.08, heading: 0 } };
bird.pose('perch', 45, perch);
assert(box(foot).min.y < -0.02);
const bent = support.state.slice();
support.apply(flat);
assert.deepEqual(foot.children[0].geometry.attributes.position.array, flatGeometry);
support.apply(bent);
assert(box(foot).min.y < -0.02);
const watch = bird.pose('perch', 38, { ...perch, look: 0.68 });
assert(watch > 0.45 && watch < 0.9);
assert(bird.pose('perch', 40, { ...perch, call: 1 }) > 0.95);
assert(bird.pose('ground', 90, { feed: 1 }) < 0.01);
bird.pose('fly', 60);
const narrow = size(tail).x;
assert(narrow > 0.12 && narrow < 0.17);
const chest = root.getObjectByName('Pip chest');
const grip = root.getObjectByName('Pip grip');
let draws = 0,
  tris = 0;
root.traverseVisible((o) => {
  if (o.isMesh) {
    draws++;
    tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  }
});
assert(draws <= 14 && tris <= 20500);
for (let i = 0; i < 90; i++) {
  bird.pose('fly', 1, {
    flapping: true,
    roll: 0.97 * Math.sin(i * 0.1),
    pitch: 0.59 * Math.cos(i * 0.13),
    speed: 6 + i / 8,
  });
  const relative = (o) => chest.worldToLocal(o.getWorldPosition(new Vector3()));
  assert(relative(bird.model.head).distanceTo(new Vector3(0, 0.039, -0.144)) < 0.0001);
  assert(relative(grip).distanceTo(new Vector3(0, -0.061, 0.09)) < 0.0001);
}
bird.pose('fly', 60, { flare: 1 });
const broad = size(tail).x;
assert(broad > 1.7 * narrow && broad < 0.3, 'rectrices spread for braking');
console.log('Cockatoo', { draws, tris, clearance, narrow, broad });

for (const hz of [30, 60]) {
  const { model, pose } = rig('flyingfox', hz);
  const wings = model.spine.children.filter((o) => o.name === 'patagium');
  assert.equal(wings.length, 2);
  const wing = () => wings[0].geometry.attributes.position.array.slice();
  const sleep = pose('hang', hz * 2, { resting: true });
  assert(sleep[11] < -0.98 && sleep[13] < 0.06);
  const awake = pose('hang', hz / 2, { call: 1, resting: true });
  assert(awake[13] > 0.45 && awake[15] > 0.35 && awake[11] > -0.03);
  pose('hang', hz);
  const first = pose('fly', 1, { flapping: true, speed: 7 });
  assert.equal(first[4], 1, 'release first');
  let previous = first[4],
    peak = 0,
    low = 0,
    recorded;
  for (let i = 0; i < 2 * hz; i++) {
    const state = pose('fly', 1, { flapping: true, speed: 7 });
    assert(state[4] <= previous && state.every(Number.isFinite));
    previous = state[4];
    if (i === hz) recorded = { state, mesh: wing() };
    peak = Math.max(peak, state[0]);
    low = Math.min(low, state[0]);
  }
  assert(previous === 0 && peak > 0.95 && low < -0.95);
  const glide = pose('fly', 2 * hz);
  assert(glide[2] < 0.0001);
  assert.equal(recorded.state.length, 18);
  assert.notDeepEqual(wing(), recorded.mesh);
  model.showBend(recorded.state);
  assert.deepEqual(wing(), recorded.mesh);
  console.log('Flying fox', hz, 'Hz, alert, release, stroke, glide and membrane replay passed');
}
