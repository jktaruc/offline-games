// Ambient wildlife at reduced fidelity.
//   Camp: grey-headed flying-foxes hanging from real branch undersides in the riverside camp (one instanced mesh).
//         At dusk and at night part of the colony streams out over the park (instanced flapping silhouettes).
//   Flock: a few AI sulphur-crested cockatoos. They use the same Animal controller and movement components as the
//          player (BranchMotor, FlightMotor, ApproachMotor), driven by a small state machine: rest → pick a branch → fly → land.
//          They update less often when far from the camera and are hidden beyond 250 m.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Animal } from './movement.js';

export const CAMP = { x: 372, z: -472, r: 80 };       // riverside camp, north-east corner of the park (approximate centre)

export class Camp {
  constructor(env, scene) {
    this.env = env; let seed = 7; const rnd = this.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // hang the colony from branch undersides of the camp trees
    const sites = []; for (const ti of env.branches.treesNear(CAMP.x, CAMP.z, CAMP.r)) { const n = env.branches.local[env.trees[ti].t].length; for (let i = 0; i < n; i++) { const s = env.branches.site(ti, i); if (s && s.height > 3) sites.push(s); } }
    this.sites = sites;
    const geo = new THREE.CapsuleGeometry(0.06, 0.15, 3, 8); geo.translate(0, -0.14, 0);       // origin at the feet, body hangs below
    const mat = new THREE.MeshStandardMaterial({ color: 0x2f2723, roughness: 0.95 });
    const N = Math.min(700, sites.length * 6); this.roost = new THREE.InstancedMesh(geo, mat, Math.max(1, N)); this.roost.castShadow = false;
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
  constructor(env, scene, species, count, home) {
    this.env = env; this.home = home; this.birds = [];
    for (let i = 0; i < count; i++) {
      const a = new Animal(species, env, { ai: true, detail: 0.5 }); scene.add(a.model.root);
      const s = env.branches.nearest(new THREE.Vector3(home.x + (Math.random() - 0.5) * 40, home.y || 12, home.z + (Math.random() - 0.5) * 40), Math.random() * 6, 45, 'top', 0.02);
      if (s) a.placeOnSite(s); else a.placeOnGround(home.x + i * 2, home.z, 0);
      a.brain = { rest: 3 + Math.random() * 12, target: null, cool: 0 }; this.birds.push(a);
    }
    this.I = { x: 0, y: 0, flap: false, ascend: false, descend: false, lookX: 0, lookY: 0, zoom: 1 }; this.frame = 0;
  }
  update(dt, cam, player, opts, voices) {
    this.frame++; const env = this.env;
    // the flock's home range drifts towards a cockatoo player who stays nearby ("joining" a flock comes in a later phase)
    if (player && player.species.id === 'cockatoo') { const d = Math.hypot(player.pos.x - this.home.x, player.pos.z - this.home.z); if (d < 120) { this.home.x += (player.pos.x - this.home.x) * dt * 0.05; this.home.z += (player.pos.z - this.home.z) * dt * 0.05; } }
    this.birds.forEach((a, i) => {
      const dc = a.pos.distanceTo(cam.position), far = dc > 120; a.model.root.visible = dc < 250;
      const step = far ? 4 : 1; if ((this.frame + i) % step) return; const sdt = dt * step;
      const B = a.brain, I = this.I; I.x = I.y = 0; I.flap = false;
      if (a.state === 'perch' || a.state === 'ground') {
        B.rest -= sdt;
        const scared = player && player.pos.distanceTo(a.pos) < (player.species.id === 'cockatoo' ? 1.2 : 2.5);
        if (Math.random() < sdt * 0.04 && voices && dc < 70) { a.call = 1; voices.screech(0, 0.5 * (1 - dc / 70)); }
        if ((B.rest <= 0 && !opts.night) || scared) {
          const p = new THREE.Vector3(this.home.x + (Math.random() - 0.5) * 120, 15, this.home.z + (Math.random() - 0.5) * 120);
          B.target = env.branches.nearest(p, Math.random() * 6, 40, 'top', 0.02, a.site?.id) || null;
          if (B.target) { a.act('takeoff'); B.rest = 6 + Math.random() * 18; }
          else B.rest = 3;
        }
      } else if (a.state === 'fly') {
        const t = B.target; if (!t) { B.target = env.branches.nearest(a.pos, a.yaw, 60, 'top', 0.02); }
        if (t) { const dx = t.top.x - a.pos.x, dz = t.top.z - a.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), dy = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
          I.x = Math.max(-1, Math.min(1, -dy * 1.8)); I.y = Math.max(-1, Math.min(1, (t.top.y + Math.min(15, d * 0.25) - a.pos.y) * 0.15)); I.flap = a.pos.y < t.top.y + 3 || a.speed < 8 || (this.frame % 90) < 40;
          if (d < 32) a.act('perchAt', { site: t }); }
      }
      a.update(sdt, I, { assist: true, meters: false });
      if (!far || this.frame % 4 === 0) a.animate(sdt, false);
    });
  }
}
