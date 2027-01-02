import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { flyingFox } from '../models/painted-flying-fox.js?v=b5270038ba';

import { branchSampler } from './bark.js?v=b5270038ba';

// Use an index per camp, never shared between quality levels. Two nearby
// perch indices can describe the same wood, even on different branches.
export function campLayout(branches, sites) {
  const indices = new Map(sites.map((site, i) => [site, i]));
  const columns = new Map(), samples = new Map();
  const offsets = [0.25, -0.25, 0.48, -0.48, 0.71, -0.71];
  const depths = [0, -0.02, 0.02, -0.04, 0.04];
  const key = (x, z) => x * 65536 + z;
  // A sleeping bat hangs vertically below its grip. Reserve the original
  // contact points too, so a player can still land in the colony.
  function reserve(p) {
    const k = key(Math.floor(p.x), Math.floor(p.z));
    if (!columns.has(k)) columns.set(k, []);
    columns.get(k).push(p);
  }
  function clear(p) {
    for (let i = Math.floor(p.x - 0.2); i <= Math.floor(p.x + 0.2); i++) {
      for (let j = Math.floor(p.z - 0.2); j <= Math.floor(p.z + 0.2); j++) {
        const occupants = columns.get(key(i, j));
        if (!occupants) continue;
        for (const q of occupants) {
          if (Math.abs(q.y - p.y) < 0.38 && (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 0.04)
            return false;
        }
      }
    }
    return true;
  }
  for (const site of sites) reserve(site.bottom);
  function tryAt(point, site, along, sample) {
    const dir = site.dir, flat = Math.hypot(dir.x, dir.z), x = along * flat;
    for (const depth of depths) {
      const height = sample(x, depth);
      if (height === null || Math.abs(height) > 0.09) continue;
      point.copy(site.bottom).addScaledVector(dir, along);
      point.x -= depth * dir.z / flat;
      point.z += depth * dir.x / flat;
      point.y += height;
      if (!clear(point)) continue;
      const a = sample(x - 0.02, depth), b = sample(x + 0.02, depth);
      if (a === null || b === null || Math.abs(a - b) > 0.035) continue;
      reserve(point.clone());
      return true;
    }
    return false;
  }
  return (point, preferred, offset) => {
    const first = Math.sign(offset) || 1;
    if (!branches.bark?.[preferred.type]) {
      // The single-instance Lab stand has no bark mesh.
      point.copy(preferred.bottom).addScaledVector(preferred.dir, first * Math.max(0.24, Math.abs(offset)));
      return preferred;
    }
    const start = indices.get(preferred);
    for (let i = 0; i < sites.length; i++) {
      const site = sites[(start + i) % sites.length];
      let entry = samples.get(site);
      if (!entry) {
        const local = branches.local[site.type][site.id % 64];
        const sample = branchSampler(branches.bark[site.type], local, true, branches.trees[site.tree].s, 0, 1);
        entry = { sample, next: 0 };
        samples.set(site, entry);
      }
      if (!entry.sample) continue;
      if (!i && tryAt(point, site, first * Math.max(0.24, Math.abs(offset)), entry.sample)) return site;
      // Once rejected, a fixed location cannot become free while building
      // the same camp. Resume at the next location on subsequent visits.
      while (entry.next < offsets.length) {
        if (tryAt(point, site, offsets[entry.next++], entry.sample)) return site;
      }
    }
    return null;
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
  // Temporary story actors occupy real places in the colony. Exclude their
  // neighbours and the sleepers that have taken wing from both draw lists.
  // The unmodified rest matrices and ambient simulation remain authoritative.
  let reserved, cached = false;
  function sleeper(i, point) {
    return point.fromArray(rest, i * 16 + 12);
  }
  // Keep nearby sleeping bodies independent of camera culling and LOD.
  // Cache a metre beyond the requested radius so a sidestep only needs
  // to check the local group. Membership changes invalidate the shortlist.
  const origin = new T.Vector3(), local = [], point = new T.Vector3(), none = [];
  let extent = -1, members = -1;
  function nearbySleepers(pos, radius) {
    // Ordinary flight and candidate landings query this even across the
    // river. The roost bound includes every sleeper, before view culling.
    if (!count || far.boundingSphere.center.distanceToSquared(pos) >
        (far.boundingSphere.radius + radius + 1) ** 2) return none;
    const active = previous < 0 ? count : previous;
    if (members !== active || extent !== radius || origin.distanceToSquared(pos) > 1) {
      members = active;
      extent = radius;
      origin.copy(pos);
      const limit = (radius + 1) ** 2;
      let n = 0;
      for (let i = 0; i < active; i++) {
        if (reserved?.[i] || sleeper(i, point).distanceToSquared(pos) > limit) continue;
        (local[n++] ??= new T.Vector3()).copy(point);
      }
      local.length = n;
    }
    return local;
  }
  function reserve(grips, departing) {
    members = -1;
    cached = false;
    reserved = null;
    if (grips || departing) {
      reserved = new Uint8Array(count);
      const point = new T.Vector3();
      for (let i = 0; i < count; i++) {
        sleeper(i, point);
        if (departing?.has(i) || grips?.some(p => Math.abs(p.y-point.y) < .5 &&
            Math.hypot(p.x-point.x, p.z-point.z) < .38)) reserved[i] = 1;
      }
    }
    last.set(Infinity, Infinity, Infinity);
    if (previous >= 0) pack();
  }
  function update(focus, active, time) {
    scene.userData.coat.uniforms.colonyTime.value = time;
    near.visible = far.visible;
    if (!far.visible || (active === previous && last.distanceToSquared(focus) < 0.16)) return;
    cached = false;
    previous = active;
    last.copy(focus);
    eligible.length = 0;
    for (let i = 0; i < active; i++) {
      const j = i * 16;
      const d = (rest[j + 12] - focus.x) ** 2 + (rest[j + 13] - focus.y) ** 2 + (rest[j + 14] - focus.z) ** 2;
      distances[i] = d;
      if (!reserved?.[i] && d < (marked[i] ? 196 : 144)) eligible.push(i);
    }
    eligible.sort((a, b) => distances[a] - distances[b]);
    marked.fill(0);
    for (let k = 0; k < Math.min(eligible.length, budget); k++) marked[eligible[k]] = 1;
    if (!frustum) pack();
  }

  // The near batch can straddle the camera. A single bounding sphere
  // would still send every detailed sleeper behind the lens to the GPU.
  // Keep the full membership and grip order for simulation and LOD.
  let frustum, clip, bounds;
  const shown = new Uint8Array(count);
  let lastCount = -1;
  const selected = new Uint8Array(count), blocked = new Uint8Array(count);
  const eye = new T.Vector3(), lastFocus = new T.Vector3();
  const view = new T.Matrix4(), projection = new T.Matrix4();
  const inShot = new Uint8Array(count);
  let portrait = false;
  // Keep ambient sleepers out of the immediate foreground on departure
  // from camp. Hysteresis avoids flicker when the chase camera sways.
  // Only skip their draw. The branch and live actors stay in the shot.
  function visible(i) {
    bounds.center.fromArray(rest, i * 16 + 12);
    bounds.center.y -= .2;
    const d = bounds.center.distanceToSquared(eye);
    blocked[i] = d < (blocked[i] ? .76 ** 2 : .65 ** 2);
    return !blocked[i] && frustum.intersectsSphere(bounds);
  }
  function cull(camera,shotFocus) {
    if (!far.visible || previous < 0) return;
    if (!frustum) {
      frustum = new T.Frustum();
      clip = new T.Matrix4();
      // Centred at the toes, with room for 1.15x scale and swaying.
      bounds = new T.Sphere(new T.Vector3(), .8);
    }
    // The shader still animates every sleeper. Their padded bounds and
    // LOD selection remain valid until a cut, focus or membership change.
    if (cached && portrait === !!shotFocus && (!shotFocus || lastFocus.equals(shotFocus)) &&
        view.equals(camera.matrixWorldInverse) && projection.equals(camera.projectionMatrix)) return;
    cached = true;
    portrait = !!shotFocus;
    if (portrait) lastFocus.copy(shotFocus);
    view.copy(camera.matrixWorldInverse);
    projection.copy(camera.projectionMatrix);
    eye.setFromMatrixPosition(camera.matrixWorld);
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if(!shotFocus)return pack();
    // A distant close-up may be several trees from the player. Spend
    // the same portrait budget on sleepers in this shot instead.
    eligible.length=0;
    selected.fill(0);
    for(let i=0;i<previous;i++){
      inShot[i] = !reserved?.[i] && visible(i);
      if (!inShot[i]) continue;
      distances[i]=bounds.center.distanceToSquared(shotFocus);
      if(distances[i]<144)eligible.push(i);
    }
    eligible.sort((a,b)=>distances[a]-distances[b]);
    for(let i=0;i<Math.min(budget,eligible.length);i++)selected[eligible[i]]=1;
    pack(selected,inShot);
  }
  function pack(detail=marked,visibility) {
    let changed = lastCount !== previous;
    for (let i = 0; i < previous; i++) {
      const keep = visibility ? visibility[i] : !reserved?.[i] && (!frustum || visible(i));
      const batch = keep ? detail[i] + 1 : 0;
      if (batch !== shown[i]) { shown[i] = batch; changed = true; }
    }
    if (!changed) return;
    lastCount = previous;
    far.count = near.count = 0;
    for (let i = 0; i < previous; i++) {
      if (!shown[i]) continue;
      const mesh = detail[i] ? near : far;
      const dest = mesh.count++ * 16;
      for (let k = 0; k < 16; k++) mesh.instanceMatrix.array[dest + k] = rest[i * 16 + k];
    }
    for (const mesh of [far,near]) {
      mesh.instanceMatrix.clearUpdateRanges();
      if(mesh.count)mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  far.computeBoundingSphere(); // conservative union of every possible subset
  far.boundingSphere.radius += 0.1;
  return { near, update, cull, sleeper, reserve, nearbySleepers };
}
