// Exercise both sets of actual tree assets without launching the world.
// Bake quantised attributes exactly as the shared park loader does.
import assert from 'node:assert/strict';
import { branchSampler } from '../../through-wild-eyes-definitive/js/ronin-wildlife/bark.js';
import { barkSupport } from '../../through-wild-eyes-definitive/js/ronin-wildlife/contact.js';
import { Animal } from '../../through-wild-eyes-definitive/js/movement.js';
import { SPECIES } from '../../through-wild-eyes-definitive/js/species.js';
import { portrait } from '../../through-wild-eyes-definitive/js/portrait.js';
import { makeIbis } from '../../through-wild-eyes-definitive/js/models/ibis.js';
import { makeKookaburra } from '../../through-wild-eyes-definitive/js/models/kookaburra.js';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { attachDens, denAnchor } from '../../through-wild-eyes-definitive/js/ronin-wildlife/den.js';
import { BranchIndex } from '../../through-wild-eyes-definitive/js/sites.js';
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
let sites = 0;
for (const lo of [true, false]) {
  const branches = await trees(lo);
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
          const x = width * sign;
          direct.push(read(x, 0));
          const pad = frame.pad(x);
          const height = seated(x, pad?.depth || frame.depth || 0);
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
console.log('Checked sites in 10 tree meshes', sites);
for (const [i, c] of counters.entries()) {
  console.log(cases[i][0], c);
  // A site passes only if both feet are supported at the same time.
  // The fox has one shared support plane and a smaller adjustment range.
  const hanging = cases[i][0] === 'flyingfox';
  assert(c.trials > 150 && c.located > c.direct);
  assert(c.located >= c.trials * (hanging ? 0.98 : 0.99));
  assert(c.within >= c.trials * (hanging ? 0.94 : 0.98));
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
