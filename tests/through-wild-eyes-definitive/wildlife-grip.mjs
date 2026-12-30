// Exercise both sets of actual tree assets without launching the world.
// Bake quantised attributes exactly as the shared park loader does.
import assert from 'node:assert/strict';
import { Camp, CAMP } from '../../through-wild-eyes-definitive/js/ambient.js';
import { HeightField, makeHeight } from '../../parramatta-park-v3/js/world.js';
import { branchSampler } from '../../through-wild-eyes-definitive/js/ronin-wildlife/bark.js';
import { barkSupport, branchStep } from '../../through-wild-eyes-definitive/js/ronin-wildlife/contact.js';
import { campLayout } from '../../through-wild-eyes-definitive/js/ronin-wildlife/roost.js';
import { CameraRig } from '../../through-wild-eyes-definitive/js/camera.js';
import { Animal } from '../../through-wild-eyes-definitive/js/movement.js';
import { SPECIES } from '../../through-wild-eyes-definitive/js/species.js';
import { portrait } from '../../through-wild-eyes-definitive/js/portrait.js';
import { makeIbis } from '../../through-wild-eyes-definitive/js/models/ibis.js';
import { makeKookaburra } from '../../through-wild-eyes-definitive/js/models/kookaburra.js';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { attachDens, denAnchor } from '../../through-wild-eyes-definitive/js/ronin-wildlife/den.js';
import { BranchIndex, makeHollows } from '../../through-wild-eyes-definitive/js/sites.js';
import { TREE_TYPES } from '../../parramatta-park-v3/js/park.js';
import fs from 'node:fs';
const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
async function trees(lo = true) {
  const gltfs = {},
    list = [];
  for (const name of TREE_TYPES) {
    let id = name + (lo ? '_lo' : '');
    const data = fs.readFileSync(
      new URL('../../parramatta-park-v3/assets/trees/' + id + '.glb', import.meta.url),
    );
    gltfs[id] = await loader.parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      '',
    );
    gltfs[id].scene.updateMatrixWorld(true);
    gltfs[id].scene.traverse((o) => {
      if (!o.isMesh) return;
      const geo = new T.BufferGeometry();
      for (const key of ['position', 'normal']) {
        const at = o.geometry.attributes[key],
          out = new Float32Array(at.count * 3);
        for (let i = 0; i < at.count; i++) for (let j = 0; j < 3; j++) out[i * 3 + j] = at.getComponent(i, j);
        geo.setAttribute(key, new T.BufferAttribute(out, 3));
      }
      geo.setIndex(Array.from(o.geometry.index.array));
      geo.applyMatrix4(o.matrixWorld);
      o.geometry = geo;
      o.name = o.material.name;
    });
    list.push({ x: 0, y: 0, z: 0, r: 0, s: 1, t: list.length });
  }
  return new BranchIndex({ P: { treeHi: lo ? 0 : 20 }, gltfs, trees: { list } });
}
// Two overlapping limbs. The near but unconnected face must be ignored.
const mesh = new T.BufferGeometry();
mesh.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [0, 0, 0, 0.1, 0.04, 0.1, 0.1, 0.04, -0.1, 0, 0.001, 0, 0.1, 0.001, 0.1, 0.1, 0.001, -0.1],
    3,
  ),
);
mesh.setIndex([0, 1, 2, 3, 4, 5]);
const local = { top: new T.Vector3(), dir: new T.Vector3(1, 0, 0), topIndex: 0 };
const connected = branchSampler(mesh, local, false, 2, 0, 1);
assert(Math.abs(connected(0.05, 0.02) - 0.02) < 1e-6);
assert.equal(connected(-0.05, 0), null);
assert(Math.abs(branchSampler(mesh, local, false, 1, 0.08, -1)(0.03, 0) - 0.02) < 1e-6);

const scene = new T.Scene();
const cases = [
  ['cockatoo', null, 0.036],
  ['ibis', makeIbis, 0.035],
  ['kookaburra', makeKookaburra, 0.024],
  ['flyingfox', null, 0.024],
];
const counters = cases.map(() => ({ direct: 0, located: 0, within: 0, trials: 0 }));
let sites = 0,
  toes = 0,
  padsChecked = 0;
const fox = portrait(scene, SPECIES.flyingfox);
const possumRig = portrait(scene, SPECIES.possum);
const wings = fox.spine.children.filter((o) => o.name === 'patagium');
const paws = [];
possumRig.root.traverse((o) => {
  if (o.name.endsWith(' pad')) paws.push(o);
});
assert.equal(wings.length, 2);
assert.equal(paws.length, 4);
const v = new T.Vector3(),
  up = new T.Vector3(0, 1, 0);
for (const lo of [true, false]) {
  const branches = await trees(lo);
  const bat = new Animal(SPECIES.flyingfox, { branches }, { model: fox });
  const climber = new Animal(SPECIES.possum, { branches }, { model: possumRig });
  const birds = cases.slice(0, 3).map(([id]) => {
    const m = portrait(scene, SPECIES[id]),
      feet = [];
    m.root.traverse((o) => {
      if (o.perchDigits) feet.push(o);
    });
    return { a: new Animal(SPECIES[id], { branches }, { model: m }), feet };
  });
  for (const [type, group] of branches.local.entries()) {
    for (const [i, point] of group.entries()) {
      const site = branches.site(type, i);
      sites++;
      const side = Math.sign(Math.cos(site.yaw) * site.dir.x - Math.sin(site.yaw) * site.dir.z) || 1;
      if (site.r >= 0.015 && site.r <= 0.11) {
        // Read all 780 transformed vertices, independently of the stance
        // offsets. Ring 3 is the pad. Check every other ring for clipping.
        const sample = branchSampler(branches.bark[type], point, true, 1, 0, side);
        bat.placeOnSite(site);
        for (let tick = 0; tick < 10; tick++) {
          bat.t += 0.125;
          bat.animatePose(0.125, false);
        }
        fox.root.updateMatrixWorld(true);
        const tangent = (side * point.dir.y) / Math.hypot(point.dir.x, point.dir.z);
        for (const wing of wings) {
          const pos = wing.geometry.attributes.position;
          for (let d = 0; d < 5; d++) {
            let closest = -Infinity;
            for (let k = 0; k < 78; k++) {
              v.fromBufferAttribute(pos, pos.count - (5 - d) * 78 + k)
                .applyMatrix4(wing.matrixWorld)
                .sub(site.bottom)
                .applyAxisAngle(up, -site.yaw);
              const h = sample(v.x, v.z);
              if (h === null) continue;
              const gap = v.y - v.x * tangent - h;
              assert(gap < 0.003, 'Claw through bark ' + [lo, type, i, d, k, gap]);
              if (k >= 18 && k < 24) closest = Math.max(closest, gap);
            }
            assert(Math.abs(closest) < 0.003, 'Missed pad ' + [lo, type, i, d, closest]);
            toes++;
          }
        }
        if (!lo && type === 1 && i === 3) {
          const bend = fox.captureBend(),
            claws = fox.captureClaws();
          const p = wings[0].geometry.attributes.position,
            shape = p.array.slice();
          assert(claws && claws.every(Number.isFinite));
          const version = p.version;
          bat.animatePose(0.1, false);
          assert.equal(p.version, version);
          assert.equal(fox.captureClaws(), claws);
          bat.enter('fly');
          bat.animatePose(0.12, false);
          assert.notDeepEqual(p.array, shape);
          fox.showBend(bend, claws);
          assert.deepEqual(p.array, shape);
        }
      }
      if (site.r >= 0.03 && site.r <= 0.11)
        for (const sign of [-1, 1]) {
          const sample = branchSampler(branches.bark[type], point, false, 1, 0, sign);
          climber.placeOnSite(site);
          climber.bdir = sign;
          climber.yaw = Math.atan2(-sign * site.dir.x, -sign * site.dir.z);
          climber.slope = Math.asin(sign * site.dir.y);
          for (let tick = 0; tick < 10; tick++) {
            climber.t += 0.1;
            climber.animatePose(0.1, false);
          }
          possumRig.root.updateMatrixWorld(true);
          assert(climber.pos.equals(site.top));
          assert(possumRig.root.position.distanceTo(site.top) < 0.13);
          for (const paw of paws) {
            paw.getWorldPosition(v).sub(site.top).applyAxisAngle(up, -climber.yaw);
            const h = sample(-v.z, v.x);
            assert(
              h !== null && Math.abs(v.y + v.z * Math.tan(climber.slope) - h) < 0.003,
              'Paw off bark ' + [lo, type, i, sign],
            );
            padsChecked++;
          }
        }
      for (const [row, [id, , width]] of cases.entries()) {
        const bottom = id === 'flyingfox';
        const animal = {
          yaw: site.yaw,
          species: { id },
          env: { branches },
          site,
          state: bottom ? 'hang' : 'perch',
        };
        const before = JSON.stringify(site);
        const frame = barkSupport(animal);
        assert.equal(frame, barkSupport(animal));
        const read = branchSampler(branches.bark[type], point, bottom, 1, 0, side);
        assert(Math.abs(frame.seat) < 0.05);
        const seated = branchSampler(branches.bark[type], point, bottom, 1, frame.seat, side);
        // Check the actual ankle transforms separately from the lookup rays.
        if (!bottom) {
          const { a } = birds[row];
          a.placeOnSite(site);
          for (let k = 0; k < 4; k++) a.animatePose(0.1, false);
          a.model.root.updateMatrixWorld(true);
          assert(a.pos.equals(site.top));
          assert(a.model.root.position.distanceTo(a.pos) < 0.065);
        }
        const direct = [],
          fitted = [],
          errors = [];
        for (const sign of [-1, 1]) {
          const x = (frame.width ?? width) * sign;
          direct.push(read(x, 0));
          const pad = frame.pad(x);
          const height = seated(x, pad?.depth ?? frame.depth ?? 0);
          fitted.push(height);
          if (pad) {
            assert(Number.isFinite(pad.front + pad.rear + pad.roll + pad.pitch + pad.height));
            assert(Math.abs(pad.depth) <= 0.02 && Math.abs(pad.height) <= 0.023);
            assert(height !== null);
            if (bottom) {
              const angle = Math.max(-0.74, Math.min(0.74, frame.slope));
              const applied =
                frame.centre +
                x * (Math.tan(angle) - (side * point.dir.y) / Math.hypot(point.dir.x, point.dir.z));
              errors.push(Math.abs(height - applied));
            } else {
              const foot = birds[row].feet[sign < 0 ? 0 : 1];
              const ankle = new T.Vector3(id === 'cockatoo' ? x : 0, 0, 0)
                .applyMatrix4(foot.matrixWorld)
                .sub(site.top);
              const u = ankle.x * Math.cos(site.yaw) - ankle.z * Math.sin(site.yaw);
              const z = ankle.x * Math.sin(site.yaw) + ankle.z * Math.cos(site.yaw);
              const actual = read(u, z);
              if (actual !== null) errors.push(Math.abs(ankle.y - u * Math.tan(frame.slope) - actual));
            }
          }
        }
        if (site.r >= 0.015 && site.r <= 0.11) {
          const c = counters[row];
          c.trials++;
          if (direct.every((v) => v !== null)) c.direct++;
          if (fitted.every((v) => v !== null)) c.located++;
          if (errors.length === 2 && Math.max(...errors) < 0.003) c.within++;
        }
        animal.along = 0.032;
        assert.notEqual(barkSupport(animal), frame);
        assert.equal(JSON.stringify(site), before);
        assert.equal(barkSupport({ ...animal, ai: true }).pad, undefined);
        assert.equal(barkSupport({ ...animal, hop: {} }).pad, undefined);
      }
    }
  }
}
assert(toes > 1800 && padsChecked >= 700);
console.log({ toes, padsChecked });
for (const [id] of cases)
  for (const direction of [-1, 1]) {
    const a = {
      site: { dir: new T.Vector3(direction * 0.8, 0.6, 0) },
      yaw: 0,
      along: 0,
      species: { id },
      state: id === 'flyingfox' ? 'hang' : 'perch',
    };
    const dt = 1 / 60;
    assert.equal(branchStep(a, dt), null);
    let previous,
      locked = 0,
      lifts = [false, false];
    for (let i = 0; i < 120; i++) {
      a.along += i < 60 ? 0.003 : -0.003;
      const pose = branchStep(a, dt);
      for (const [j, key] of ['left', 'right'].entries()) {
        const foot = pose[key];
        if (foot.lift > 0.005) lifts[j] = true;
        if (i > 6 && foot.lift === 0 && previous[key].lift === 0) {
          const slip = foot.x - previous[key].x + direction * (i < 60 ? 0.003 : -0.003) * 0.8;
          assert(Math.abs(slip) < 1e-7);
          locked++;
        }
      }
      previous = pose;
    }
    assert(locked > 80 && lifts.every(Boolean));
    for (let i = 0; i < 10; i++) branchStep(a, dt);
    assert.equal(branchStep(a, dt), null);
    a.hop = {};
    assert.equal(branchStep(a, dt), null);
  }
console.log('Checked sites in 10 tree meshes', sites);
for (const [i, c] of counters.entries()) {
  console.log(cases[i][0], c);
  // A site passes only if both feet are supported at the same time.
  assert(c.trials > 150 && c.located > c.direct);
  assert.equal(c.located, c.trials);
  assert.equal(c.within, c.trials);
}

for (const [id, make] of cases.slice(0, 3)) {
  const model = portrait(scene, { id, make }),
    feet = [];
  model.root.traverse((o) => {
    if (o.perchDigits) feet.push(o);
  });
  assert.equal(feet.length, 2);
  const flat = feet.map((m) => m.geometry.attributes.position.array.slice());
  const s = {
    mode: 'perch',
    time: 0,
    rest: true,
    dt: 1 / 60,
    roll: 0,
    pitch: 0,
    flare: 0,
    walk: 0,
    call: 0,
    look: 0,
    contact: null,
  };
  function advance(count) {
    for (let i = 0; i < count; i++) {
      s.time += s.dt;
      model.pose(s);
    }
    model.root.updateMatrixWorld(true);
  }
  for (const slope of [-0.5, 0, 0.5])
    for (const radius of [0.012, 0.024, 0.045, 0.12]) {
      s.contact = { slope, radius, heading: 0.2 };
      advance(24);
      for (const [i, m] of feet.entries()) {
        const grip = m.perchDigits,
          p = m.geometry.attributes.position;
        assert.equal(grip.state[5], 1);
        assert(p.array.every(Number.isFinite));
        assert.notDeepEqual(p.array, flat[i]);
        const version = p.version,
          pose = grip.state.slice(),
          shape = p.array.slice();
        advance(2);
        assert.equal(p.version, version, 'Idle grip rewrote vertices');
        grip.apply(new Float32Array(6));
        assert.deepEqual(p.array, flat[i]);
        grip.apply(pose);
        assert.deepEqual(p.array, shape);
      }
    }
  s.mode = 'fly';
  s.rest = false;
  s.contact = null;
  advance(1);
  assert(feet.every((m) => m.perchDigits.state[5] > 0 && m.perchDigits.state[5] < 1));
  advance(15);
  for (const [i, m] of feet.entries()) assert.deepEqual(m.geometry.attributes.position.array, flat[i]);
  console.log(id, 'inclination, radius, release, no stationary uploads, replay round trip passed');
}
// A tilted, rough branch also feeds the possum's two-link wrist/ankle solve.
// Rotate and scale the instance, reverse travel, then switch to a hollow.
const branches = await trees(true);
const tree = branches.trees[2];
tree.r = 1.39;
tree.s = 0.86;
const perch = branches.site(2, 4);
const possum = new Animal(SPECIES.possum, { branches }, { model: portrait(scene, SPECIES.possum) });
possum.placeOnSite(perch);
let count = 0;
for (const sign of [1, -1]) {
  possum.bdir = sign;
  possum.slope = Math.asin(sign * perch.dir.y);
  possum.yaw = Math.atan2(-sign * perch.dir.x, -sign * perch.dir.z);
  const support = barkSupport(possum);
  for (let i = 0; i < 30; i++) {
    const z = (i - 15) * 0.01,
      y = support.paw(0.008, z, 0);
    if (Math.abs(y) > 0.00001) count++;
    assert(Math.abs(y) <= 0.016);
    possum.along = z;
    possum.animate(1 / 30, false);
    possum.model.root.updateMatrixWorld(true);
    possum.model.root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)));
  }
}
assert(count > 0);
assert.equal(barkSupport({ ...possum, site: { ...perch, hollow: true } }).paw, undefined);
console.log('Scaled tree, reversed travel, bounded paw correction and hollow fallback passed');

// The measured radius placed the starting den in the space between two
// limbs of tree 803. Verify real triangle contact in both park mesh sets.
for (const low of [true, false]) {
  const branches = await trees(low);
  const tree = { x: 94.5, z: 126.2, t: 1, s: 0.94, r: 0.3, y: 9.688 };
  branches.trees[1] = tree;
  const entrance = new T.Vector3(93.71107532667544, 16.775320400436065, 125.47885077354049);
  const yaw = -2.311342385558413,
    bark = branches.bark[1];
  const at = denAnchor(bark, tree, entrance, yaw);
  assert(at && at.point.length() > 0.3 && at.point.length() < 1);
  const disk = new T.Mesh(),
    rim = new T.Mesh(new T.RingGeometry(0.1, 0.13, 16));
  const group = new T.Group();
  group.add(disk, rim);
  rim.rotation.y = yaw;
  const dens = {
    group,
    list: [{ type: 1, tree: 1, yaw, entrance }],
    dispose() {
      this.closed = true;
    },
  };
  const before = JSON.stringify(dens.list);
  attachDens(dens, branches);
  assert.equal(JSON.stringify(dens.list), before);
  assert.equal(group.children.length, 2);
  assert(rim.position.equals(entrance));
  const geometry = rim.geometry;
  for (const attr of Object.values(geometry.attributes)) assert(attr.array.every(Number.isFinite));
  const wood = bark
    .clone()
    .scale(tree.s, tree.s, tree.s)
    .rotateY(tree.r)
    .translate(tree.x - entrance.x, tree.y - entrance.y, tree.z - entrance.z)
    .rotateY(-yaw);
  const indices = wood.index.array,
    collar = geometry.index.array,
    p = geometry.attributes.position;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    hit = new T.Vector3(),
    ray = new T.Ray();
  let touches = false;
  for (let i = 0; i < indices.length && !touches; i += 3) {
    const face = new T.Triangle().setFromAttributeAndIndices(
      wood.attributes.position,
      indices[i],
      indices[i + 1],
      indices[i + 2],
    );
    for (let k = 0; k < collar.length; k++) {
      a.fromBufferAttribute(p, collar[k]);
      b.fromBufferAttribute(p, collar[k % 3 === 2 ? k - 2 : k + 1]);
      ray.origin.copy(a);
      ray.direction.subVectors(b, a).normalize();
      if (
        ray.intersectTriangle(face.a, face.b, face.c, false, hit) &&
        a.distanceToSquared(hit) <= a.distanceToSquared(b) + 1e-9
      ) {
        touches = true;
        break;
      }
    }
  }
  assert(touches, 'Den wall must intersect real bark');
  let freed = false;
  geometry.addEventListener('dispose', () => {
    freed = true;
  });
  dens.dispose();
  assert(freed && dens.closed);
  console.log(low ? 'Low' : 'High', 'den contact, unchanged site, mesh count and disposal passed');
}

// Leaving a perch must not accumulate sideways displacement, even during
// the joint crossfade. Enter water at the surface on the first frame.
for (const [id] of cases) {
  const a = new Animal(SPECIES[id], { branches }, { model: portrait(scene, SPECIES[id]) });
  a.placeOnSite(perch);
  for (let i = 0; i < 45; i++) {
    if (i < 20) a.along += 0.002;
    if (i === 20) a.enter('fly');
    a.animate(1 / 60, false);
    a.model.root.updateMatrixWorld(true);
    a.model.root.traverse((o) => {
      assert(o.matrixWorld.elements.every(Number.isFinite), id + ' takeoff');
      if (i > 39 && o.userData.restX !== undefined) assert.equal(o.position.x, o.userData.restX);
    });
  }
}
const swimmer = new Animal(SPECIES.duck, { waterLevel: 1.45 }, { model: { root: new T.Group() } });
swimmer.state = 'fly';
swimmer.yaw = 1.3;
swimmer.pos.y = 1.58;
swimmer.enter('swim');
assert.equal(swimmer.pos.y, 1.45);
assert.equal(swimmer.faceYaw, 1.3);
const roster = branches.local.flatMap((list, t) => list.map((_, i) => branches.site(t, i)));
const seat = campLayout(branches, roster);
let shifted = 0;
for (const site of roster) {
  const position = new T.Vector3();
  const used = seat(position, site, 0.02);
  assert(position.distanceTo(used.bottom) > 0.19, 'Blocked roost centre');
  if (!position.equals(used.bottom.clone().addScaledVector(used.dir, 0.24))) shifted++;
}
assert(shifted > roster.length * 0.5);
console.log('Camp spacing, takeoff and immediate water entry passed');

// Mirror a real park batch changing from detailed to simplified bark.
// Trace edges of the displayed collar independently against both trees,
// including the smaller and larger openings used for kookaburra nests.
const [lowTrees, highTrees] = await Promise.all([trees(true), trees(false)]);
highTrees.W.trees.meshes = highTrees.bark.map((geometry, t) => [
  { bark: { geometry, instanceMatrix: { array: new Float32Array(16), version: 0 }, count: 0 } },
  {
    bark: {
      geometry: lowTrees.bark[t],
      instanceMatrix: { array: new Float32Array(16), version: 0 },
      count: 0,
    },
  },
]);
function intersects(rim, bark) {
  const pos = bark.attributes.position,
    ix = bark.index.array;
  const wood = new T.Triangle(),
    ray = new T.Ray(),
    hit = new T.Vector3();
  const geo = rim.geometry;
  rim.updateMatrixWorld();
  let vertices = Array.from({ length: geo.attributes.position.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(geo.attributes.position, i).applyMatrix4(rim.matrixWorld),
  );
  const box = new T.Box3().setFromPoints(vertices);
  const strip = geo.index.array;
  for (let i = 0; i < ix.length; i += 3) {
    wood.setFromAttributeAndIndices(pos, ix[i], ix[i + 1], ix[i + 2]);
    if (!box.intersectsTriangle(wood)) continue;
    for (let j = 0; j < strip.length; j++) {
      const from = vertices[strip[j]],
        to = vertices[strip[j % 3 === 2 ? j - 2 : j + 1]];
      ray.origin.copy(from);
      ray.direction.subVectors(to, from).normalize();
      if (
        ray.intersectTriangle(wood.a, wood.b, wood.c, false, hit) &&
        from.distanceToSquared(hit) <= from.distanceToSquared(to) + 1e-9
      )
        return true;
    }
  }
  return false;
}
let counts = [0, 0],
  n = 0,
  miss = [];
for (let t of [0, 1, 4])
  for (let k = 0; k < 40; k++) {
    let group = makeHollows(highTrees, new T.Scene(), { x: 0, z: 0 }, 60, 1234 + k * 1292312, 1, {
      first: [t],
      types: [t],
      gap: 0,
      h: [4, 10],
    });
    const size = t === 1 ? 1 : [0.55, 1, 1.5, 1.1][k % 4];
    for (const item of group.group.children) item.scale.multiplyScalar(size);
    const before = JSON.stringify(group.list);
    group.group.updateMatrixWorld(true);
    const original = group.group.children[0].matrixWorld.clone();
    attachDens(group, highTrees);
    const rim = group.group.children[1];
    assert.equal(size, rim.scale.z);
    group.group.updateMatrixWorld(true);
    assert(group.group.children[0].matrixWorld.equals(original));
    assert.equal(before, JSON.stringify(group.list));
    n++;
    const near = rim.geometry;
    const detailed = highTrees.W.trees.meshes[t][0].bark;
    const chicks = new T.Group();
    for (let [index, b] of [highTrees, lowTrees].entries()) {
      const layer = highTrees.W.trees.meshes[t][1].bark;
      detailed.count = 1 - index;
      detailed.instanceMatrix.version++;
      layer.count = index;
      layer.instanceMatrix.version++;
      group.updateBark(group.list[0], chicks);
      assert(group.group.children.every((o) => o.visible) && chicks.visible);
      if (intersects(rim, b.bark[t])) counts[index]++;
      else miss.push([t, k, size, index]);
    }
    assert.notEqual(near, rim.geometry);
    let frees = 0;
    for (const geo of [near, rim.geometry]) geo.addEventListener('dispose', () => frees++);
    const layer = highTrees.W.trees.meshes[t][1].bark;
    layer.count = 0;
    layer.instanceMatrix.version++;
    group.updateBark(group.list[0], chicks);
    assert(group.group.children.every((o) => !o.visible) && !chicks.visible);
    // A new chick group can be created after the last tree upload.
    const hatch = new T.Group();
    group.updateBark(group.list[0], hatch);
    assert(!hatch.visible);
    detailed.count = 1;
    detailed.instanceMatrix.version++;
    group.updateBark(group.list[0], hatch);
    assert(group.group.children.every((o) => o.visible) && hatch.visible);
    assert.equal(before, JSON.stringify(group.list));
    assert.equal(rim.geometry, near);
    group.dispose();
    assert.equal(frees, 2);
  }

assert.deepEqual(miss, []);
assert.deepEqual(counts, [n, n]);
console.log('Hollows on both tree detail levels', counts);
// A termite nest uses its original burrow geometry, even when tree batches
// are repopulated with a different instance of the same tree type.
{
  const h = makeHollows(highTrees, new T.Scene(), { x: 0, z: 0 }, 60, 317, 1, { first: [0] });
  const site = h.list[0],
    chicks = new T.Group();
  site.kind = 'termite';
  const parts = h.group.children,
    original = parts.map((o) => o.geometry);
  attachDens(h, highTrees);
  const [high, low] = highTrees.W.trees.meshes[site.type].map((m) => m.bark);
  high.count = 0;
  high.instanceMatrix.version++;
  low.count = 1;
  for (const x of [25, 0, -10, 0]) {
    low.instanceMatrix.array[12] = x;
    low.instanceMatrix.version++;
    h.updateBark(site, chicks);
    assert.equal(chicks.visible, x === 0);
    assert(parts.every((o, i) => o.visible === chicks.visible && o.geometry === original[i]));
  }
  h.dispose();
  console.log('Termite nest, replacement tree and stationary hatch visibility passed');
}

// On tree 765 the watch camera used to look through a second limb after
// landing. Verify all three rays against Three's independent mesh raycaster.
{
  const tr = { x: 382.5, z: -480.6, t: 4, s: 0.87, r: 4.73, y: 5.8136 };
  lowTrees.trees[4] = tr;
  const site = lowTrees.site(4, 13);
  const animal = {
    site,
    pos: site.top.clone(),
    state: 'perch',
    yaw: site.yaw,
    watch: 1,
    species: SPECIES.kookaburra,
  };
  const env = {
    branches: lowTrees,
    trees: lowTrees.trees,
    roofAt: () => -Infinity,
    H: () => 0,
    floor: () => 0,
    overWater: () => false,
  };
  const cam = new T.PerspectiveCamera(),
    rig = new CameraRig(cam, env);
  rig.pitch = 0.16;
  const input = { lookX: 0, lookY: 0, zoom: 1, looking: false };
  const bark = new T.Mesh(lowTrees.bark[4], new T.MeshBasicMaterial({ side: T.DoubleSide }));
  bark.position.set(tr.x, tr.y, tr.z);
  bark.rotation.y = tr.r;
  bark.scale.setScalar(tr.s);
  bark.updateMatrixWorld(true);
  for (let k = 0; k < 160; k++) rig.update(1 / 30, animal, input);
  assert.equal(rig.zoom, 1);
  assert(cam.position.distanceTo(animal.pos) > 0.6);
  for (const h of [0.12, 0.2, 0.28]) {
    const pt = site.top.clone();
    pt.y += h;
    const ray = (eye) =>
      new T.Raycaster(pt, eye.clone().sub(pt).normalize(), 0.03, pt.distanceTo(eye)).intersectObject(bark);
    assert(ray(new T.Vector3(379.0465, 17.8732, -477.05134)).length);
    assert.equal(ray(cam.position).length, 0);
  }
  assert(animal.pos.equals(site.top));
  rig.set('photo');
  for (let k = 0; k < 45; k++) rig.update(1 / 30, animal, input);
  assert.equal(rig.perchView.site, null);
  bark.material.dispose();
  console.log('Tree 765 landing, watch camera and photo release passed');
}
// Rebuild the actual camp in terrain coordinates, including transforms that
// cross tree or branch boundaries. Use an independent triangle query on the
// final float32 instance positions, rather than repeating the seat search.
const readData = (file) => fs.readFileSync(new URL('../../parramatta-park-v3/data/' + file, import.meta.url));
const { terrain } = JSON.parse(readData('features.json'));
function heightField(kind) {
  const file = readData('terrain_' + kind + '.bin');
  return new HeightField(terrain[kind], file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
}
const groundHeight = makeHeight(heightField('slice'), heightField('park'));
const parkTrees = JSON.parse(readData('trees.json')).trees.map(([x, z, t, s, r]) => ({
  x,
  z,
  t,
  s,
  r,
  y: groundHeight(x, z) - 0.15,
}));
for (const [meshSet, count] of [
  [lowTrees, 160],
  [highTrees, 700],
  [lowTrees, 700],
]) {
  const index = new BranchIndex({ ...meshSet.W, trees: { list: parkTrees } });
  const camp = new Camp({ branches: index, trees: parkTrees }, new T.Scene(), count);
  assert.equal(camp.N, count);
  const group = new T.Group();
  const wood = new T.MeshBasicMaterial({ side: T.DoubleSide });
  for (const i of index.treesNear(CAMP.x, CAMP.z, CAMP.r)) {
    const tree = parkTrees[i],
      mesh = new T.Mesh(index.bark[tree.t], wood);
    mesh.position.set(tree.x, tree.y, tree.z);
    mesh.scale.setScalar(tree.s);
    mesh.rotation.y = tree.r;
    group.add(mesh);
  }
  group.updateMatrixWorld(true);
  // Roundoff at a triangle edge can put a stored grip a few microns
  // outside a vertical ray. Use Euclidean distance to the nearest face.
  const grips = [],
    triangle = new T.Triangle(),
    nearest = new T.Vector3();
  const hasBark = (world) =>
    group.children.some((mesh) => {
      const geometry = mesh.geometry,
        vertices = geometry.attributes.position,
        ix = geometry.index.array;
      const local = mesh.worldToLocal(world.clone());
      const tolerance = 0.0001 / mesh.scale.x;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      if (geometry.boundingBox.distanceToPoint(local) > tolerance) return false;
      for (let j = 0; j < ix.length; j += 3) {
        triangle.setFromAttributeAndIndices(vertices, ix[j], ix[j + 1], ix[j + 2]);
        if (triangle.closestPointToPoint(local, nearest).distanceTo(local) <= tolerance) return true;
      }
      return false;
    });
  for (let i = 0; i < count; i++) {
    const mat = new T.Matrix4();
    camp.roost.getMatrixAt(i, mat);
    const point = new T.Vector3().setFromMatrixPosition(mat);
    assert(hasBark(point), 'Missing support at roost instance ' + i);
    const clear = (p) =>
      Math.abs(p.y - point.y) >= 0.3799 || Math.hypot(p.x - point.x, p.z - point.z) >= 0.1999;
    assert(grips.every(clear), 'Overlapping colony instances');
    assert(
      camp.sites.every((s) => clear(s.bottom)),
      'Obstructed player hang point',
    );
    grips.push(point);
  }
  let seed = 7;
  for (let i = 0; i < 4 * count + 1; i++) seed = (seed * 16807) % 2147483647;
  assert.equal(camp.rnd(), seed / 2147483647, 'Flight random stream changed');
  camp.detail.update(grips[0], count, 1);
  assert.equal(camp.roost.count + camp.detail.near.count, count);
  assert(camp.detail.near.count > 0);
  wood.dispose();
  console.log(
    count,
    'resting bats on',
    camp.sites.length,
    'perches checked for bark, spacing and LOD handoff',
  );
}

// A short branch can support only one bat on either side of its reserved
// centre. Exhaust the available space and verify the other four slots are
// never drawn, even after the camera moves out of portrait range and back.
{
  const bark = new T.BufferGeometry();
  bark.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.34, 0, -0.06, 0.34, 0, -0.06, 0.34, 0, 0.06, -0.34, 0, 0.06],
      3,
    ),
  );
  bark.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]);
  const dir = new T.Vector3(1, 0, 0),
    bottom = new T.Vector3(CAMP.x, 8, CAMP.z);
  const trees = [{ t: 0, s: 1 }];
  const branches = {
    local: [[{ dir, bottom: new T.Vector3(), bottomIndex: 0 }]],
    trees,
    bark: [bark],
    treesNear: () => [0],
    site: () => ({ id: 0, type: 0, tree: 0, dir, bottom, height: 8 }),
  };
  const camp = new Camp({ branches, trees }, new T.Scene(), 6);
  assert.equal(camp.N, 2);
  assert.equal(camp.roost.count, 2);
  for (const focus of [bottom, new T.Vector3(), bottom]) {
    camp.detail.update(focus, camp.N, 1);
    assert.equal(camp.roost.count + camp.detail.near.count, 2);
    assert.equal(camp.detail.near.count, focus === bottom ? 2 : 0);
  }
  let seed = 7;
  for (let i = 0; i < 4 * 6 + 1; i++) seed = (seed * 16807) % 2147483647;
  assert.equal(camp.rnd(), seed / 2147483647);
  bark.dispose();
  console.log('Sparse branch drops unplaced slots and preserves the flight seed');
}
