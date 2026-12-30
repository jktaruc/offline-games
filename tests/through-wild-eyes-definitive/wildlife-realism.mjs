// Model-space tests, no WebGL or remote media required.
import assert from 'node:assert/strict';
import {
  Scene,
  Vector3,
  PlaneGeometry,
  MeshStandardMaterial,
} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { portrait } from '../../through-wild-eyes-definitive/js/portrait.js';
import { makePossum } from '../../through-wild-eyes-definitive/js/models/possum.js';
import { makeDragon } from '../../through-wild-eyes-definitive/js/models/dragon.js';
import { makeDuckling } from '../../through-wild-eyes-definitive/js/models/duck.js';
import { makeIbis } from '../../through-wild-eyes-definitive/js/models/ibis.js';
import { makeKookaburra } from '../../through-wild-eyes-definitive/js/models/kookaburra.js';
import { barkProfile, barkSupport } from '../../through-wild-eyes-definitive/js/ronin-wildlife/contact.js';
import { observer } from '../../through-wild-eyes-definitive/js/ronin-wildlife/stance.js';

const geom = new PlaneGeometry(2, 0.1, 8, 1).rotateX(-Math.PI / 2);
const pos = geom.attributes.position;
for (let j = 0; j < pos.count; j++) pos.setY(j, 0.005 + 0.125 * pos.getX(j) ** 2);
const site = {
  dir: new Vector3(1, 0, 0),
  top: new Vector3(),
  bottom: new Vector3(),
  r: 0.05,
  id: 0,
  tree: 0,
  type: 0,
};
const upper = barkProfile(geom, site, false);
assert.equal(barkProfile(geom, site, false), upper);
assert(Math.abs(upper[64] - 0.005) < 1e-6);
assert(barkProfile(geom, site, true).every((x) => x === 0));
const bird = {
  state: 'perch',
  species: { id: 'ibis' },
  site,
  yaw: 0,
  env: { branches: { trees: [{ s: 1 }], local: [[site]], bark: [geom] } },
};
const frame = barkSupport(bird);
assert(Math.abs(frame.bark(0) - 0.005) < 1e-6);
assert(frame.bark(0.12) > 0.005 && frame.bark(0.12) <= 0.012);
assert.equal(frame.bark(0.74), 0);
assert.equal(barkSupport({ ...bird, ai: true }).bark, undefined);

const listener = { pos: new Vector3(), yaw: 0, peers: [{ call: 1, pos: new Vector3(-2, 0, -1) }], env: {} };
assert(observer(listener) > 0.4);
listener.env.threats = [{ x: 2, z: -1 }];
assert(observer(listener) < -0.4);
listener.env.threats = [];
listener.peers[0].call = 0;
assert.equal(observer(listener), 0);

const step = {
  dt: 1 / 60,
  time: 0,
  mode: 'fly',
  flapping: true,
  walk: 0,
  first: false,
  roll: 0,
  pitch: 0,
  look: 0,
  call: 0,
  feed: 0,
  chew: 0,
  flare: 0,
  wind: 2,
  crawl: 0,
  climb: 0,
  flip: 0,
};
const scene = new Scene();
// Browser tests paint the shared atlas. Only transforms are checked here.
scene.userData.duckMaterial = new MeshStandardMaterial();
for (const [id, make, mode, foodKind] of [
  ['flyingfox', null, 'hang', 'fig'],
  ['cockatoo', null, 'perch', 'gumnut'],
  ['duck', null, 'swim', 'weed'],
  ['ibis', makeIbis, 'ground', 'grubs'],
  ['kookaburra', makeKookaburra, 'perch', 'grubs'],
  ['possum', makePossum, 'branch', 'leaves'],
  ['waterdragon', makeDragon, 'ground', 'insects'],
]) {
  const m = portrait(scene, { id, make });
  m.exposure.step(4, 0, true, 0);
  assert(Math.abs(m.exposure.read() - (id === 'duck' ? 0.4 : 1)) < 0.001);
  m.exposure.step(9, 0, false, 4);
  assert(m.exposure.read() < 0.5);
  m.exposure.apply(0);
  m.exposure.step(1, 0.8, false, 3);
  assert(m.exposure.read() > 0.15 && m.exposure.read() < 0.8);
  if (scene.userData.coat) assert.equal(scene.userData.coat.uniforms.rainFilm.value, 0);
  const s = { ...step };
  if (['cockatoo', 'duck', 'ibis', 'kookaburra'].includes(id)) {
    m.pose(s);
    const fans = [];
    m.root.traverse((o) => {
      if (o.morphTargetDictionary?.['Tip load'] !== undefined) fans.push(o);
    });
    assert(fans.length >= 2, id);
    let lo = 1,
      hi = -1;
    for (let i = 0; i < 60; i++) {
      s.time += s.dt;
      m.pose(s);
      for (const o of fans) {
        const [tip, overlap] = o.morphTargetInfluences;
        assert(Math.abs(tip) <= 1 && overlap >= 0 && overlap <= 1, id);
        lo = Math.min(lo, tip);
        hi = Math.max(hi, tip);
      }
    }
    assert(hi - lo > 0.4, id);
    for (const o of fans) {
      const delta = o.geometry.morphAttributes.position[0];
      assert(
        delta.array.some((x) => Math.abs(x) > 0.001),
        id,
      );
    }
  }
  Object.assign(s, { mode, foodKind, flapping: false, rest: true });
  if (id === 'flyingfox') {
    for (let i = 0; i < 126; i++) {
      s.time += s.dt;
      m.pose({ ...s, resting: true });
    }
    const bend = m.captureBend();
    assert.equal(bend.length, 18);
    assert(bend[11] < -0.92);
    assert(bend[13] < 0.1);
    m.showBend(bend);
  }
  const jaw = m.head.getObjectByName('Mandible');
  let maxGape = 0;
  const food = m.head.getObjectByName('Food · ' + foodKind);
  assert(food && !food.visible, id);
  for (let i = 0; i < 115; i++) {
    s.time += s.dt;
    m.pose({ ...s, feed: 1, chew: 1 });
    if (id === 'waterdragon') {
      assert(jaw.parent === m.head && jaw.rotation.x <= 0);
      maxGape = Math.max(maxGape, -jaw.rotation.x);
    }
    if (i === 30 && ['duck', 'ibis'].includes(id)) assert(!food.visible);
  }
  if (id === 'waterdragon') assert(maxGape > 0.17 && maxGape < 0.19);
  assert(food.visible && food.scale.x > 0, id);
  if (id === 'flyingfox') assert(m.captureBend()[11] > -0.01);
  m.pose({ ...s, first: true, feed: 1, chew: 1 });
  assert(!food.visible);
  m.pose({ ...s, foodKind: 'water', feed: 1, chew: 1 });
  assert(!food.visible);
  m.root.updateMatrixWorld(true);
  m.root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite), id + ' ' + o.name));
  console.log(id, mode, foodKind, 'ok');
}
const a = makeDuckling(),
  b = makeDuckling(0.6, a);
const one = a.body.children[0],
  two = b.body.children[0];
assert.equal(one.geometry, two.geometry);
assert.notEqual(one.morphTargetInfluences, two.morphTargetInfluences);
a.pose({ ...step, mode: 'swim', walk: 0.3 });
b.pose({ ...step, mode: 'ground', walk: 0.3 });
assert.equal(one.morphTargetInfluences[3], 1);
assert.equal(two.morphTargetInfluences[3], 0);
console.log(
  'Bark intersections, response priority, food, flight, rest, weather and independent duckling feet passed.',
);
