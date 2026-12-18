// Ambient wildlife at reduced fidelity.
//   Camp: grey-headed flying-foxes hanging from real branch undersides in the riverside camp (one instanced mesh).
//         At dusk and at night part of the colony streams out over the park (instanced flapping silhouettes).
//   Flock: a few AI sulphur-crested cockatoos. They use the same Animal controller and movement components as the
//          player (BranchMotor, FlightMotor, ApproachMotor), driven by a small state machine: rest → pick a branch → fly → land.
//          They update less often when far from the camera and are hidden beyond 250 m.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Animal } from './movement.js?v=abf68b99c5';

export const CAMP = { x: 372, z: -472, r: 80 };       // riverside camp, north-east corner of the park (approximate centre)

export class Camp {
  constructor(env, scene, maxBats = 700) {
    this.env = env; let seed = 7; const rnd = this.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // hang the colony from branch undersides of the camp trees
    const sites = []; for (const ti of env.branches.treesNear(CAMP.x, CAMP.z, CAMP.r)) { const n = env.branches.local[env.trees[ti].t].length; for (let i = 0; i < n; i++) { const s = env.branches.site(ti, i); if (s && s.height > 3) sites.push(s); } }
    this.sites = sites;
    const geo = new THREE.CapsuleGeometry(0.06, 0.15, 3, 8); geo.translate(0, -0.14, 0);       // origin at the feet, body hangs below
    const mat = new THREE.MeshStandardMaterial({ color: 0x2f2723, roughness: 0.95 });
    const N = Math.min(maxBats, sites.length * 6); this.roost = new THREE.InstancedMesh(geo, mat, Math.max(1, N)); this.roost.castShadow = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    this.taken = new Set();
    // spread the colony over the camp, denser towards its centre (2–4 bats share a busy branch, as in a real camp)
    const w = sites.map(o => Math.exp(-Math.hypot(o.bottom.x - CAMP.x, o.bottom.z - CAMP.z) / 35) * (o.height > 4 ? 1 : 0.2)), W = w.reduce((x, y) => x + y, 0);
    const pickSite = () => { let r = rnd() * W; for (let i = 0; i < sites.length; i++) { r -= w[i]; if (r <= 0) return sites[i]; } return sites[sites.length - 1]; };
    for (let i = 0; i < N; i++) { const s = pickSite(), a = (rnd() - 0.5) * 1.2; p.copy(s.bottom).addScaledVector(s.dir, a); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28); sc.setScalar(0.85 + rnd() * 0.3); m.compose(p, q, sc); this.roost.setMatrixAt(i, m); }
    this.N = N; scene.add(this.roost);
    // fly-out stream
    const P = [0, 0, 0.22, -0.05, 0, -0.05, 0.05, 0, -0.05, 0.04, 0, 0.06, 0.5, 0, -0.04, 0.04, 0, -0.12, 0.04, 0, -0.12, 0.5, 0, -0.04, 0.32, 0, -0.2,
      -0.04, 0, 0.06, -0.04, 0, -0.12, -0.5, 0, -0.04, -0.04, 0, -0.12, -0.32, 0, -0.2, -0.5, 0, -0.04];
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.computeVertexNormals();
    const fm = new THREE.MeshBasicMaterial({ color: 0x15110f, side: THREE.DoubleSide }); this.uT = { value: 0 };
    fm.onBeforeCompile = sh => { sh.uniforms.uT = this.uT; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph = instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.21; transformed.y += sin(uT * 17.0 + ph) * abs(position.x) * 0.7;'); };
    fm.customProgramCacheKey = () => 'twe-flock';
    this.flyM = new THREE.InstancedMesh(fg, fm, 120); this.flyM.frustumCulled = false; this.flyM.count = 0; scene.add(this.flyM);
    this.fly = Array.from({ length: 120 }, () => ({ on: false, p: new THREE.Vector3(), d: new THREE.Vector3(), yaw: 0, sp: 7, alt: 40 }));
    this.active = 0; this.t = 0; this.acc = 0;
  }
  // night: 0 day … 1 night. At dusk and night some of the colony is out flying.
  update(dt, night, focus, voices) {
    this.t += dt; this.uT.value += dt; const env = this.env, H = env.H, rnd = this.rnd;
    const want = night > 0.5 ? 110 : 0;
    if (this.active < want && (this.acc += dt * 6) > 1) { this.acc = 0; const b = this.fly.find(f => !f.on); if (b) { b.on = true; this.active++;
      const ox = CAMP.x + (rnd() - 0.5) * 80, oz = CAMP.z + (rnd() - 0.5) * 80, brg = (90 + rnd() * 200) * Math.PI / 180;
      b.p.set(ox, H(ox, oz) + 18, oz); b.d.set(CAMP.x + Math.sin(brg) * (300 + rnd() * 900), 0, CAMP.z - Math.cos(brg) * (300 + rnd() * 900)); b.sp = 6.2 + rnd() * 2; b.alt = 25 + rnd() * 50; b.yaw = Math.atan2(-(b.d.x - b.p.x), -(b.d.z - b.p.z)); } }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1.6, 1.6, 1.6); let n = 0;
    for (const b of this.fly) { if (!b.on) continue;
      const dx = b.d.x - b.p.x, dz = b.d.z - b.p.z, d = Math.hypot(dx, dz);
      if (d < 20) { if (night > 0.5) { const brg = rnd() * 6.28; b.d.set(CAMP.x + Math.sin(brg) * (200 + rnd() * 900), 0, CAMP.z - Math.cos(brg) * (200 + rnd() * 900)); } else { b.on = false; this.active--; continue; } }
      const want2 = Math.atan2(-dx, -dz); b.yaw += Math.atan2(Math.sin(want2 - b.yaw), Math.cos(want2 - b.yaw)) * Math.min(1, dt * 0.7);
      b.p.x += -Math.sin(b.yaw) * b.sp * dt; b.p.z += -Math.cos(b.yaw) * b.sp * dt; b.p.y += (H(b.p.x, b.p.z) + b.alt - b.p.y) * Math.min(1, dt * 0.5);
      e.set(0, b.yaw + Math.PI, Math.sin(this.t + b.alt) * 0.25, 'YXZ'); q.setFromEuler(e); m.compose(b.p, q, sc); this.flyM.setMatrixAt(n++, m); }
    this.flyM.count = n; this.flyM.instanceMatrix.needsUpdate = true;
    this.roost.count = Math.max(1, this.N - Math.round(this.active * 2.5));
    // camp chatter when the listener is close
    const dc = Math.hypot(focus.x - CAMP.x, focus.z - CAMP.z);
    if (voices && dc < 200 && (this.chat = (this.chat ?? 0) - dt) < 0) { this.chat = 0.3 + Math.random() * (night > 0.5 ? 2.5 : 1.0); voices.chatter(Math.random() * 1.6 - 0.8, (1 - dc / 200) * (night > 0.5 ? 0.6 : 1)); }
  }
}

export class Flock {
  // modes: 'wander' (home range, ground foraging with a lookout), 'follow' (the player has joined), 'roost' (sunset)
  constructor(env, scene, species, count, home) {
    this.env = env; this.home = home; this.birds = []; this.mode = 'wander'; this.res = null; this.roostTree = null;
    for (let i = 0; i < count; i++) {
      const a = new Animal(species, env, { ai: true, detail: 0.5 }); scene.add(a.model.root);
      const s = env.branches.nearest(new THREE.Vector3(home.x + (Math.random() - 0.5) * 40, home.y || 12, home.z + (Math.random() - 0.5) * 40), Math.random() * 6, 45, 'top', 0.02);
      if (s) a.placeOnSite(s); else a.placeOnGround(home.x + i * 2, home.z, 0);
      a.brain = { rest: 3 + Math.random() * 12, target: null, ground: null, retarget: 0 }; this.birds.push(a);
    }
    this.I = { x: 0, y: 0, flap: false, ascend: false, descend: false, lookX: 0, lookY: 0, zoom: 1 }; this.frame = 0;
    // communal roost: the tallest big gum within reach of the home range
    let best = -1, bh = 0; for (const ti of env.branches.treesNear(home.x, home.z, 320)) { const t = env.trees[ti]; if (t.t === 0 && t.s > bh && env.branches.local[0].length) { bh = t.s; best = ti; } }
    this.roostTree = best >= 0 ? best : null;
  }
  reset(home) { this.home = { ...home }; this.mode = 'wander'; for (const a of this.birds) { const s = this.env.branches.nearest(new THREE.Vector3(home.x + (Math.random() - 0.5) * 40, 14, home.z + (Math.random() - 0.5) * 40), 0, 50, 'top', 0.02); if (s) a.placeOnSite(s); a.brain.rest = 2 + Math.random() * 8; a.brain.target = null; a.brain.ground = null; } }
  // forage: the whole flock feeds on one lawn patch (the player keeps lookout); alarm: everyone flies up into the trees
  forageAt(n) { this.mode = 'forage'; this.patch = n; this.birds.forEach((a, i) => { a.brain.rest = i * 0.8; a.brain.target = null; }); }
  alarm() { this.mode = this.joinedOnce ? 'follow' : 'wander'; this.birds.forEach(a => { if (a.state === 'ground' || a.state === 'perch') { a.brain.rest = 0; a.brain.flush = true; } }); }
  join() { this.joinedOnce = true; this.mode = 'follow'; for (const a of this.birds) a.brain.rest = Math.min(a.brain.rest, 1 + Math.random() * 3); }
  roost() { if (this.mode === 'roost' || this.roostTree === null) return; this.mode = 'roost'; this.birds.forEach((a, i) => { a.brain.rest = i * 1.5; a.brain.target = null; }); }
  centre() { const c = { x: 0, z: 0 }; for (const a of this.birds) { c.x += a.pos.x; c.z += a.pos.z; } c.x /= this.birds.length; c.z /= this.birds.length; return c; }
  roostPos() { if (this.roostTree === null) return null; const t = this.env.trees[this.roostTree]; return { x: t.x, z: t.z }; }
  nearPlayer(p, r) { return this.birds.filter(a => (a.state === 'perch' || a.state === 'ground') && a.pos.distanceTo(p.pos) < r).length; }
  pick(a, player) {
    const env = this.env, B = a.brain; B.ground = null;
    if (this.mode === 'forage' && this.patch) { const n = this.patch, r = Math.random() * n.r * 0.8, ang = Math.random() * 6.283; B.ground = new THREE.Vector3(n.x + Math.cos(ang) * r, 0, n.z + Math.sin(ang) * r); B.ground.y = env.floor(B.ground.x, B.ground.z); return null; }
    if (this.mode === 'roost') { const sib = env.branches.siblings({ tree: this.roostTree, id: -1 }).filter(s => s.height > 5 && s.r > 0.015); return sib.length ? sib[Math.floor(Math.random() * sib.length)] : null; }
    if (this.mode === 'follow' && player) {
      const p = player.pos, ahead = player.state === 'fly' ? { x: p.x - Math.sin(player.yaw) * 30, z: p.z - Math.cos(player.yaw) * 30 } : { x: p.x, z: p.z };
      if (player.state === 'ground' && this.res && Math.random() < 0.6 && this.birds.some(b => b !== a && b.state === 'perch')) { B.ground = new THREE.Vector3(p.x + (Math.random() - 0.5) * 6, 0, p.z + (Math.random() - 0.5) * 6); B.ground.y = env.floor(B.ground.x, B.ground.z); return null; }
      return env.branches.nearest(new THREE.Vector3(ahead.x + (Math.random() - 0.5) * 16, p.y + 4, ahead.z + (Math.random() - 0.5) * 16), Math.random() * 6, 30, 'top', 0.02, a.site?.id);
    }
    // wander: sometimes forage on a nearby lawn patch, as long as another bird stays up in a tree as lookout
    if (this.res && Math.random() < 0.35 && this.birds.some(b => b !== a && b.state === 'perch')) {
      const n = this.res.nearest(new THREE.Vector3(this.home.x, 0, this.home.z), 'cockatoo', n => n.kind === 'lawn' && Math.hypot(n.x - this.home.x, n.z - this.home.z) < 180);
      if (n) { const r = Math.random() * n.r * 0.8, ang = Math.random() * 6.283; B.ground = new THREE.Vector3(n.x + Math.cos(ang) * r, 0, n.z + Math.sin(ang) * r); B.ground.y = env.floor(B.ground.x, B.ground.z); return null; }
    }
    return env.branches.nearest(new THREE.Vector3(this.home.x + (Math.random() - 0.5) * 80, 15, this.home.z + (Math.random() - 0.5) * 80), Math.random() * 6, 40, 'top', 0.02, a.site?.id);
  }
  update(dt, cam, player, opts, voices) {
    this.frame++; const env = this.env;
    if (this.mode === 'wander' && player && player.species.id === 'cockatoo') { const d = Math.hypot(player.pos.x - this.home.x, player.pos.z - this.home.z); if (d < 120) { this.home.x += (player.pos.x - this.home.x) * dt * 0.05; this.home.z += (player.pos.z - this.home.z) * dt * 0.05; } }
    this.birds.forEach((a, i) => {
      const dc = a.pos.distanceTo(cam.position), far = dc > 120; a.model.root.visible = dc < 250;
      const step = far ? 4 : 1; if ((this.frame + i) % step) return; const sdt = dt * step;
      const B = a.brain, I = this.I; I.x = I.y = 0; I.flap = false;
      a.feedAnim = a.state === 'ground' && B.foraging ? 1 : 0;
      if (a.state === 'perch' || a.state === 'ground') {
        B.rest -= sdt;
        const scared = player && player !== a && player.pos.distanceTo(a.pos) < (player.species.id === 'cockatoo' ? (this.mode === 'follow' ? 0.6 : 1.2) : 2.5);
        const people = a.state === 'ground' && opts.people && opts.people.some(p => Math.hypot(p.pos.x - a.pos.x, p.pos.z - a.pos.z) < 7);
        if (Math.random() < sdt * 0.04 && voices && dc < 70) { a.call = 1; voices.screech(0, 0.5 * (1 - dc / 70)); }
        const settled = this.mode === 'roost' && a.state === 'perch' && a.site?.tree === this.roostTree;
        if (this.mode === 'forage' && a.state === 'ground' && B.foraging && !B.flush && !people) B.rest = Math.max(B.rest, 2);
        if (B.flush) { B.flush = false; B.rest = 0; B.target = env.branches.nearest(new THREE.Vector3(a.pos.x, a.pos.y + 10, a.pos.z), Math.random() * 6, 35, 'top', 0.02); B.ground = null; B.foraging = false; if (B.target) { a.act('takeoff'); B.rest = 6 + Math.random() * 6; } }
        else if (((B.rest <= 0 && !opts.night) || scared || people || (this.mode === 'roost' && !settled && B.rest <= 0)) && !(opts.night && settled)) {
          if (people && voices && dc < 80) { a.call = 1; voices.screech(0, 0.6); }          // alarm call as it flushes
          B.target = this.pick(a, player); B.foraging = false;
          if (B.target || B.ground) { a.act('takeoff'); B.rest = (this.mode === 'follow' ? 4 : 8) + Math.random() * 14; B.retarget = 4; }
          else B.rest = 3;
        }
      } else if (a.state === 'fly') {
        B.retarget -= sdt;
        if (this.mode === 'follow' && B.retarget < 0 && player && player.state === 'fly') { B.target = this.pick(a, player); B.retarget = 4; }
        if (!B.target && !B.ground) B.target = env.branches.nearest(a.pos, a.yaw, 60, 'top', 0.02);
        const tp = B.ground || (B.target && B.target.top);
        if (tp) { const dx = tp.x - a.pos.x, dz = tp.z - a.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), dy = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
          I.x = Math.max(-1, Math.min(1, -dy * 1.8)); I.y = Math.max(-1, Math.min(1, (tp.y + Math.min(15, d * 0.25) - a.pos.y) * 0.15)); I.flap = a.pos.y < tp.y + 3 || a.speed < 8 || (this.frame % 90) < 40;
          if (d < 32) { if (B.ground) { if (a.act('landAt', { pos: B.ground })) B.foraging = true; B.ground = null; } else a.act('perchAt', { site: B.target }); } }
      }
      if (a.state === 'ground' && B.foraging && Math.random() < sdt * 0.5) { I.y = 0.4; I.x = (Math.random() - 0.5); }
      a.update(sdt, I, { assist: true, meters: false });
      if (!far || this.frame % 4 === 0) a.animate(sdt, false);
    });
  }
}
