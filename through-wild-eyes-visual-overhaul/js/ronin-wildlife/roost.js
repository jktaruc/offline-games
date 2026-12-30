import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { flyingFox } from '../models/painted-flying-fox.js?v=5d890f3392';

import { branchSampler } from './bark.js?v=5d890f3392';

// Pick a real patch of bark for each sleeping instance at camp creation.
// Leave the centre clear for the playable animal. Try the other side of
// the limb or a neighbouring perch before occupying a shared branch tip.
// No random draws here. The fly-out stream keeps its original sequence.
export function campLayout(branches, sites) {
  const used = new Map(),
    indices = new Map(sites.map((site, i) => [site, i]));
  return (point, preferred, offset) => {
    const start = indices.get(preferred);
    const separation = 0.19;
    const first = Math.sign(offset) || 1;
    for (let i = 0; i < Math.min(sites.length, 12); i++) {
      const site = sites[(start + i) % sites.length],
        { dir, type } = site;
      const prior = used.get(site.id) || [];
      const local = branches.local[type][site.id % 64];
      const scale = branches.trees[site.tree].s;
      const flat = Math.hypot(dir.x, dir.z);
      const sample = branchSampler(branches.bark?.[type], local, true, scale, 0, 1);
      if (!sample) break;
      for (const distance of [Math.max(0.24, Math.abs(offset)), 0.26, 0.47, -0.26, -0.47]) {
        const along = first * distance;
        if (prior.some((v) => Math.abs(v - along) < separation)) continue;
        const x = along * flat;
        for (const depth of [0, -0.02, 0.02, -0.04, 0.04]) {
          const height = sample(x, depth);
          if (height === null || Math.abs(height) > 0.09) continue;
          const a = sample(x - 0.02, depth),
            b = sample(x + 0.02, depth);
          if (a === null || b === null || Math.abs(a - b) > 0.035) continue;
          prior.push(along);
          used.set(site.id, prior);
          point.copy(site.bottom).addScaledVector(dir, along);
          point.x -= (depth * dir.z) / flat;
          point.z += (depth * dir.x) / flat;
          point.y += height;
          return site;
        }
      }
    }
    point.copy(preferred.bottom).addScaledVector(preferred.dir, first * Math.max(0.24, Math.abs(offset)));
    return preferred;
  };
}

// Bind the compact portrait once in the hanging pose. Local positions are
// relative to the grip. Keep the original atlas, eyelids and membrane shading.
function bindSleeper(scene) {
  const rig = flyingFox(scene, false, true);
  scene.remove(rig.root);
  rig.pose({ mode: 'hang', time: 0.9, dt: 0.03 });
  rig.root.updateMatrixWorld(true);
  const attrs = { position: [], normal: [], color: [], surface: [], uv: [] };
  const indices = [];
  rig.root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    g.applyMatrix4(o.matrixWorld);
    const start = attrs.position.length / 3;
    for (const i of g.index.array) indices.push(start + i);
    for (const key of Object.keys(attrs)) attrs[key].push(...g.attributes[key].array);
    g.dispose();
  });
  const g = new T.BufferGeometry();
  for (const key of Object.keys(attrs))
    g.setAttribute(key, new T.Float32BufferAttribute(attrs[key], key === 'uv' ? 2 : 3));
  g.setIndex(indices);
  g.computeBoundingSphere();
  return g;
}

// Two disjoint instance lists. Repartition only on meaningful movement or
// changed colony membership. Animation and spawning keep their original IDs.
export function roostDetail(scene, far, count, budget) {
  const rest = far.instanceMatrix.array.slice();
  const near = new T.InstancedMesh(bindSleeper(scene), scene.userData.coat, budget);
  near.name = 'Roost portraits';
  near.count = 0;
  near.frustumCulled = false;
  scene.add(near);
  const last = new T.Vector3(Infinity, Infinity, Infinity);
  let previous = -1;
  const distances = new Float32Array(count),
    eligible = [];
  const marked = new Uint8Array(count);
  function update(focus, active, time) {
    scene.userData.coat.uniforms.colonyTime.value = time;
    near.visible = far.visible;
    if (!far.visible || (active === previous && last.distanceToSquared(focus) < 0.16)) return;
    previous = active;
    last.copy(focus);
    eligible.length = 0;
    for (let i = 0; i < active; i++) {
      const j = i * 16;
      const d = (rest[j + 12] - focus.x) ** 2 + (rest[j + 13] - focus.y) ** 2 + (rest[j + 14] - focus.z) ** 2;
      distances[i] = d;
      if (d < (marked[i] ? 196 : 144)) eligible.push(i);
    }
    eligible.sort((a, b) => distances[a] - distances[b]);
    marked.fill(0);
    for (let k = 0; k < Math.min(eligible.length, budget); k++) marked[eligible[k]] = 1;
    far.count = near.count = 0;
    for (let i = 0; i < active; i++) {
      const mesh = marked[i] ? near : far;
      mesh.instanceMatrix.array.set(rest.subarray(i * 16, i * 16 + 16), mesh.count++ * 16);
    }
    far.instanceMatrix.needsUpdate = near.instanceMatrix.needsUpdate = true;
  }
  far.computeBoundingSphere(); // conservative union of every possible subset
  far.boundingSphere.radius += 0.1;
  return { near, update };
}
