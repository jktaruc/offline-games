// Articulation and mesh checks on the actual player models. The browser
// suite exercises shader compilation, orbit controls and frozen poses.
import assert from 'node:assert/strict';
import { Scene, Matrix4, Vector3, PerspectiveCamera } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { portrait } from '../../through-wild-eyes-definitive/js/portrait.js';
import { CameraRig } from '../../through-wild-eyes-definitive/js/camera.js';
import { SPECIES } from '../../through-wild-eyes-definitive/js/species.js';

function snapshot(model, mode) {
  for (let j = 0; j < 90; j++) {
    model.pose({
      dt: 1 / 60, time: j / 60, mode, rest: mode !== 'fly',
      flapping: false, roll: 0, pitch: 0, flare: 0, first: false, walk: 0, call: 0,
    });
  }
  model.root.updateMatrixWorld(true);
  const materials = new Set();
  let draws = 0, triangles = 0;
  model.root.traverseVisible(o => {
    if (!o.isMesh) return;
    draws++;
    materials.add(o.material);
    const g = o.geometry;
    triangles += (g.index?.count || g.attributes.position.count) / 3;
    for (const a of Object.values(g.attributes))
      assert(a.array.every(Number.isFinite), 'non-finite vertex in ' + mode);
  });
  assert.equal(materials.size, 1, 'separate material introduced for detail');
  return { draws, triangles };
}

const scene = new Scene();
const bat = portrait(scene, { id: 'flyingfox' });
const bird = portrait(scene, { id: 'cockatoo' });
const flight = snapshot(bat, 'fly');
assert(flight.draws <= 5 && flight.triangles < 21000);
// In a level glide the shoulder should recede behind the middle of the
// forehead. Measure in skull space so body pitch and scale cancel out.
const mantle = bat.spine.children.find(o => o.isMesh && o.name !== 'patagium');
const xyz = mantle.geometry.attributes.position;
const local = new Matrix4().copy(bat.head.matrixWorld).invert().multiply(mantle.matrixWorld);
const p = new Vector3();
let front = Infinity;
for (let i = 0; i < xyz.count; i++) {
  p.fromBufferAttribute(xyz, i).applyMatrix4(local);
  if (Math.abs(p.x) < .018 && p.y > .01) front = Math.min(front, p.z);
}
assert(front > -.01 && front < .01, 'mantle covers the brow or leaves a gap');
const resting = snapshot(bat, 'hang');
const perch = snapshot(bird, 'perch');
const glide = snapshot(bird, 'fly');
assert.equal(resting.draws, flight.draws);
assert(perch.draws <= 11 && perch.triangles < 19000);
assert(glide.draws <= 14 && glide.triangles <= 20500);
// Wetness is deliberately local to the player. Only the atlas and
// lighting are shared with the scene, even during a species change.
const coat = model => model.head.children.find(o => o.isMesh).material.uniforms;
for (const model of [bat, bird]) assert.equal(coat(model).atlas, scene.userData.coat.uniforms.atlas);
bat.exposure.apply(.8);
assert.equal(coat(bat).rainFilm.value, .8);
assert.equal(coat(bird).rainFilm.value, 0);
console.log('Shoulder clearance, shared material and geometry budgets passed', {
  front, flight, resting, perch, glide,
});

// A narrow viewport needs a wider vertical field. The animal and the
// stored gameplay zoom stay fixed as the photographer moves the lens.
const env = {
  H: () => 0, roofAt: () => -Infinity, floor: () => 0, overWater: () => false,
  branches: { treesNear: () => [] },
};
for (const [id, model, state] of [['cockatoo', bird, 'perch'], ['flyingfox', bat, 'hang']]) {
  snapshot(model, state);
  const a = { species: SPECIES[id], model, state, pos: new Vector3(0, 8, 0), yaw: 0, speed: 0 };
  model.root.position.copy(a.pos);
  for (const reduced of [true, false]) {
    const cam = new PerspectiveCamera(a.species.camera.fov, 1.6, .01, 120);
    const rig = new CameraRig(cam, env);
    rig.reduced = reduced;
    rig.zoom = 1.25;
    const step = zoom => rig.update(1 / 60, a, { zoom, lookX: 0, lookY: 0 });
    const initial = cam.fov;
    rig.set('photo');
    step(.36);
    assert.equal(cam.fov, initial);
    step(.1);
    for (let j = 0; j < 50; j++) step(1);
    const target = model.head.getWorldPosition(new Vector3());
    assert(rig.look.distanceTo(target) < 1e-5 && cam.fov < initial / 2);
    const wide = cam.fov;
    cam.aspect = .55;
    step(1);
    assert(cam.fov > wide && cam.fov < initial);
    rig.set('third');
    assert.equal(rig.zoom, 1.25);
    assert.equal(cam.fov, initial);
  }
}
console.log('Landscape, portrait, reduced motion and saved chase zoom passed');
