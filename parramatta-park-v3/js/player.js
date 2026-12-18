// Player character, cycling, camera modes (third person, first person, aerial, photo) and collisions.
import * as THREE from './vendor/three-bundle.min.js';

export const SPEED = { walk: 1.4, jog: 3.2, bike: 5.5, bikeFast: 8.0 };   // m/s — realistic walking and cycling speeds

/* ---------------- spatial collision index ---------------- */
export class Colliders {
  constructor() { this.cell = 16; this.map = new Map(); }
  key(i, j) { return i * 100003 + j; }
  insert(c) {
    let x0, z0, x1, z1;
    if (c.poly) { x0 = Math.min(...c.poly.map(p => p[0])); x1 = Math.max(...c.poly.map(p => p[0])); z0 = Math.min(...c.poly.map(p => p[1])); z1 = Math.max(...c.poly.map(p => p[1])); }
    else if (c.seg) { [x0, z0, x1, z1] = [Math.min(c.seg[0], c.seg[2]), Math.min(c.seg[1], c.seg[3]), Math.max(c.seg[0], c.seg[2]), Math.max(c.seg[1], c.seg[3])]; }
    else { x0 = c.x - c.r; x1 = c.x + c.r; z0 = c.z - c.r; z1 = c.z + c.r; }
    for (let i = Math.floor(x0 / this.cell); i <= Math.floor(x1 / this.cell); i++) for (let j = Math.floor(z0 / this.cell); j <= Math.floor(z1 / this.cell); j++) {
      const k = this.key(i, j); if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(c);
    }
  }
  near(x, z) { return this.map.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell))) || []; }
  resolve(p, rad) {                         // push a circle (player) out of polygons, segments and circles
    for (let it = 0; it < 2; it++) for (const c of this.near(p.x, p.z)) {
      if (c.r !== undefined && !c.poly) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-5) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } continue; }
      const segs = c.seg ? [c.seg] : c.poly.map((a, i) => [...a, ...c.poly[(i + 1) % c.poly.length]]);
      const inside = c.poly ? pip(p.x, p.z, c.poly) : false;
      let best = 1e9, bx = 0, bz = 0;
      for (const [ax, az, bx2, bz2] of segs) {
        const dx = bx2 - ax, dz = bz2 - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / L));
        const qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(p.x - qx, p.z - qz); if (d < best) { best = d; bx = qx; bz = qz; }
      }
      if (inside) { const dx = bx - p.x, dz = bz - p.z, d = Math.hypot(dx, dz) || 1; p.x = bx + dx / d * rad; p.z = bz + dz / d * rad; }
      else if (best < rad) { const dx = p.x - bx, dz = p.z - bz, d = best || 1; p.x = bx + dx / d * rad; p.z = bz + dz / d * rad; }
    }
  }
}
export function pip(x, z, r) { let f = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) f = !f; } return f; }

/* ---------------- character (low-poly, articulated for procedural walk / pedal cycles) ---------------- */
export function makePerson(colors = {}) {
  const c = Object.assign({ shirt: 0x2f5d8a, pants: 0x2c2f36, skin: 0xc99a76, hair: 0x3a2a1e, shoes: 0x1c1c1c }, colors);
  const M = col => new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 });
  const g = new THREE.Group(), rig = {};
  const cap = (r, l, col) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), M(col)); m.castShadow = true; return m; };
  const pivot = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); return p; };
  const torso = cap(0.17, 0.42, c.shirt); torso.position.y = 1.22; torso.scale.set(1.15, 1, 0.75); g.add(torso);
  const hips = cap(0.15, 0.12, c.pants); hips.position.y = 0.94; hips.scale.set(1.2, 1, 0.8); g.add(hips);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), M(c.skin)); head.position.y = 1.62; head.scale.set(0.92, 1.08, 1); head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M(c.hair)); hair.position.y = 1.64; hair.rotation.x = -0.25; g.add(hair);
  const neck = cap(0.05, 0.06, c.skin); neck.position.y = 1.5; g.add(neck);
  for (const s of [-1, 1]) {
    const hip = pivot(s * 0.1, 0.92, 0), thigh = cap(0.075, 0.33, c.pants); thigh.position.y = -0.22; hip.add(thigh);
    const knee = pivot(0, -0.43, 0), shin = cap(0.06, 0.34, c.pants); shin.position.y = -0.21; knee.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.24), M(c.shoes)); foot.position.set(0, -0.44, 0.05); knee.add(foot); hip.add(knee); g.add(hip);
    const sh = pivot(s * 0.24, 1.42, 0), upper = cap(0.055, 0.25, c.shirt); upper.position.y = -0.16; sh.add(upper);
    const elbow = pivot(0, -0.31, 0), fore = cap(0.045, 0.22, c.skin); fore.position.y = -0.14; elbow.add(fore); sh.add(elbow); g.add(sh);
    rig[s < 0 ? 'L' : 'R'] = { hip, knee, sh, elbow };
  }
  g.userData.rig = rig;
  return g;
}
export function animatePerson(p, phase, speed, mode = 'walk', dt = 0) {
  const r = p.userData.rig; if (!r) return;
  if (mode === 'bike') {
    for (const [s, k] of [[1, 'L'], [-1, 'R']]) { const a = phase * 1.0 + (s > 0 ? 0 : Math.PI); r[k].hip.rotation.x = -1.15 + Math.sin(a) * 0.38; r[k].knee.rotation.x = 1.25 + Math.cos(a) * 0.35; r[k].sh.rotation.x = -1.05; r[k].elbow.rotation.x = -0.25; }
    return;
  }
  const amp = Math.min(1, speed / 1.4) * (speed > 2 ? 0.85 : 0.55);
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    const a = Math.sin(phase) * s; r[k].hip.rotation.x = a * amp; r[k].knee.rotation.x = Math.max(0, -Math.cos(phase) * s) * amp * 1.3 + (speed > 2 ? 0.3 : 0);
    r[k].sh.rotation.x = -a * amp * 0.8; r[k].elbow.rotation.x = -(speed > 2 ? 1.2 : 0.25);
  }
}
export function makeBike() {
  const g = new THREE.Group(), frame = new THREE.MeshStandardMaterial({ color: 0x2f6b4f, roughness: 0.4, metalness: 0.5 }), tyre = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
  const wheels = [];
  for (const z of [-0.52, 0.52]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 28), tyre); w.rotation.y = Math.PI / 2; w.position.set(0, 0.36, z); g.add(w); wheels.push(w);
    for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.66), frame); sp.rotation.x = i * Math.PI / 8; sp.position.copy(w.position); g.add(sp); } }
  const tube = (a, b) => { const d = new THREE.Vector3().subVectors(b, a); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, d.length(), 8), frame); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(m); };
  const V = (y, z) => new THREE.Vector3(0, y, z);
  tube(V(0.36, -0.52), V(0.4, -0.05)); tube(V(0.4, -0.05), V(0.82, -0.18)); tube(V(0.82, -0.18), V(0.86, 0.38)); tube(V(0.4, -0.05), V(0.82, 0.36)); tube(V(0.86, 0.38), V(0.36, 0.52)); tube(V(0.36, -0.52), V(0.82, -0.18));
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 8), frame); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.0, 0.36); g.add(bar);
  tube(V(0.86, 0.38), V(1.0, 0.36));
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.24), tyre); seat.position.set(0, 0.86, -0.2); g.add(seat);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.wheels = wheels; return g;
}

/* ---------------- controller ---------------- */
export class Player {
  constructor(scene, H, colliders, opts) {
    this.H = H; this.col = colliders; this.opts = opts;
    this.pos = new THREE.Vector3(opts.start[0], 0, opts.start[1]); this.pos.y = H(this.pos.x, this.pos.z);
    this.yaw = opts.yaw; this.heading = opts.yaw; this.vel = 0; this.phase = 0; this.distance = 0;
    this.mode = 'walk';                    // walk | bike
    this.view = 'third';                   // third | first | aerial
    this.camYaw = opts.yaw; this.camPitch = 0.28; this.camDist = 5.5;
    this.aerial = { focus: this.pos.clone(), dist: 260, yaw: opts.yaw, pitch: 0.9 };
    this.person = makePerson(); scene.add(this.person);
    this.bike = makeBike(); this.bike.visible = false; scene.add(this.bike);
    this.ray = new THREE.Raycaster(); this.blockers = [];
    this.camPos = new THREE.Vector3(); this.camTarget = new THREE.Vector3(); this.first = true;
  }
  setMode(m) { this.mode = m; this.bike.visible = m === 'bike'; }
  ground(x, z) {
    let y = this.H(x, z);
    for (const d of this.opts.decks) {            // bridge decks
      const dx = d.bx - d.ax, dz = d.bz - d.az, L = dx * dx + dz * dz, t = ((x - d.ax) * dx + (z - d.az) * dz) / L;
      if (t < 0 || t > 1) continue; const qx = d.ax + dx * t, qz = d.az + dz * t;
      if (Math.hypot(x - qx, z - qz) < d.w / 2 + 0.1) y = Math.max(y, d.yA + (d.yB - d.yA) * t + 0.13);
    }
    return y;
  }
  walkable(x, z) {
    const [x0, z0, x1, z1] = this.opts.bounds; if (x < x0 || z < z0 || x > x1 || z > z1) return false;
    return this.ground(x, z) > this.opts.water + 0.05;            // the river is not walkable
  }
  update(dt, input, camera) {
    if (this.view === 'aerial') return this.updateAerial(dt, input, camera);
    const bike = this.mode === 'bike', fast = input.sprint;
    const target = (bike ? (fast ? SPEED.bikeFast : SPEED.bike) : (fast ? SPEED.jog : SPEED.walk)) * Math.min(1, Math.hypot(input.x, input.y));
    const acc = bike ? 2.2 : 6;
    this.vel += Math.max(-acc * dt * 2.5, Math.min(acc * dt, target - this.vel));
    if (Math.hypot(input.x, input.y) > 0.05) {
      const want = this.camYaw + Math.atan2(-input.x, input.y);
      let d = ((want - this.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      this.heading += d * Math.min(1, dt * (bike ? 3 : 9));
    }
    if (this.vel > 0.01) {
      const nx = this.pos.x - Math.sin(this.heading) * this.vel * dt, nz = this.pos.z - Math.cos(this.heading) * this.vel * dt;
      const slope = (this.ground(nx, nz) - this.ground(this.pos.x, this.pos.z)) / Math.max(1e-3, this.vel * dt);
      const sf = slope > 0 ? Math.max(0.45, 1 - slope * 2.2) : 1;
      const p = { x: this.pos.x + (nx - this.pos.x) * sf, z: this.pos.z + (nz - this.pos.z) * sf };
      this.col.resolve(p, bike ? 0.45 : 0.3);
      if (this.walkable(p.x, p.z)) { this.distance += Math.hypot(p.x - this.pos.x, p.z - this.pos.z); this.pos.x = p.x; this.pos.z = p.z; }
      else this.vel *= 0.5;
    }
    const gy = this.ground(this.pos.x, this.pos.z);
    this.pos.y += (gy - this.pos.y) * Math.min(1, dt * 14);
    const stepLen = bike ? 2.1 : (this.vel > 2 ? 1.6 : 1.4);
    const prev = this.phase; this.phase += this.vel * dt / stepLen * Math.PI * (bike ? 1 : 2) / (bike ? 1 : 2) * (bike ? 3 : 1);
    this.stepped = !bike && Math.floor(prev / Math.PI) !== Math.floor(this.phase / Math.PI) && this.vel > 0.3;
    // body
    const bob = bike ? 0 : Math.abs(Math.sin(this.phase)) * 0.035 * Math.min(1, this.vel);
    this.person.position.set(this.pos.x, this.pos.y + bob + (bike ? 0.12 : 0), this.pos.z); this.person.rotation.y = this.heading + Math.PI;
    if (bike) { this.person.rotation.x = 0; this.person.position.y += 0.0; }
    animatePerson(this.person, this.phase, this.vel, bike ? 'bike' : 'walk');
    if (bike) { this.bike.position.set(this.pos.x, this.pos.y, this.pos.z); this.bike.rotation.y = this.heading + Math.PI; for (const w of this.bike.userData.wheels) w.rotation.x -= this.vel * dt / 0.34; }
    this.person.visible = this.view !== 'first';
    this.updateCamera(dt, input, camera);
  }
  updateCamera(dt, input, camera) {
    this.camYaw -= input.lookX; this.camPitch = Math.max(-0.5, Math.min(1.25, this.camPitch + input.lookY));
    this.camDist = Math.max(2.2, Math.min(18, this.camDist * input.zoom));
    if (this.view === 'first') {
      const eye = this.pos.clone(); eye.y += (this.mode === 'bike' ? 1.75 : 1.62) + (this.mode === 'bike' ? 0 : Math.sin(this.phase * 2) * 0.02 * Math.min(1, this.vel));
      camera.position.copy(eye);
      camera.rotation.set(-this.camPitch * 0.8, this.camYaw, 0, 'YXZ');
      if (this.vel < 0.05 || true) this.heading += 0;   // body follows movement only
      return;
    }
    const tgt = this.camTarget.set(this.pos.x, this.pos.y + 1.55, this.pos.z);
    const dir = new THREE.Vector3(Math.sin(this.camYaw) * Math.cos(this.camPitch), Math.sin(this.camPitch), Math.cos(this.camYaw) * Math.cos(this.camPitch));
    let dist = this.camDist;
    // camera collision: buildings via raycast, terrain via sampling
    if (this.blockers.length) { this.ray.set(tgt, dir); this.ray.far = dist; const hit = this.ray.intersectObjects(this.blockers, true)[0]; if (hit) dist = Math.max(1.2, hit.distance - 0.3); }
    const want = tgt.clone().addScaledVector(dir, dist);
    const gy = this.H(want.x, want.z) + 0.4; if (want.y < gy) want.y = gy;
    if (this.first) { this.camPos.copy(want); this.first = false; } else this.camPos.lerp(want, Math.min(1, dt * 10));
    camera.position.copy(this.camPos); camera.lookAt(tgt);
  }
  updateAerial(dt, input, camera) {
    const a = this.aerial;
    a.yaw -= input.lookX; a.pitch = Math.max(0.25, Math.min(1.45, a.pitch + input.lookY)); a.dist = Math.max(25, Math.min(900, a.dist * input.zoom));
    const sp = a.dist * 0.9 * dt * (input.sprint ? 2.5 : 1);
    a.focus.x += (-Math.sin(a.yaw) * input.y + Math.cos(a.yaw) * input.x) * sp + input.panX * a.dist * 0.002;
    a.focus.z += (-Math.cos(a.yaw) * input.y - Math.sin(a.yaw) * input.x) * sp + input.panZ * a.dist * 0.002;
    a.focus.x = Math.max(-640, Math.min(900, a.focus.x)); a.focus.z = Math.max(-960, Math.min(1090, a.focus.z)); a.focus.y = this.H(a.focus.x, a.focus.z);
    const dir = new THREE.Vector3(Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), Math.cos(a.yaw) * Math.cos(a.pitch));
    const want = a.focus.clone().addScaledVector(dir, a.dist); want.y = Math.max(want.y, this.H(want.x, want.z) + 5);
    this.camPos.lerp(want, Math.min(1, dt * 6)); camera.position.copy(this.camPos); camera.lookAt(a.focus);
    this.person.visible = true;
  }
  teleport(x, z, yaw) { this.pos.set(x, this.ground(x, z), z); if (yaw !== undefined) { this.heading = yaw; this.camYaw = yaw; } this.first = true; this.vel = 0; }
}
