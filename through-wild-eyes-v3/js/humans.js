// Phase 5 human activity for Through Wild Eyes: picnics, dog walkers, joggers and a tree crew. People come from the
// shared v3 person model (unchanged); everything else is built here. Ecology decides when each activity happens; this
// module makes it visible and moves it. Nothing here harms an animal: dogs chase and birds fly off, people sit and talk.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { makePerson, animatePerson } from '../../parramatta-park-v3/js/player.js';

const V = THREE.Vector3;
const SHIRTS = [0xb84a3c, 0x3d6b4f, 0xd9c27a, 0x5a6fa8, 0xe8e4dc, 0x7a4f7f, 0x2e8a8a, 0xc77b30], SKIN = [0xc99a76, 0x8d5e3c, 0xe0b897, 0x6b4428], HAIR = [0x3a2a1e, 0x1a1a1a, 0x8a6a3a, 0x9a9a9a];
const person = (i, shirt) => makePerson({ shirt: shirt ?? SHIRTS[i % SHIRTS.length], pants: [0x2c2f36, 0x4a4a52, 0x6b5a45, 0x2b3a55][i % 4], hair: HAIR[i % 4], skin: SKIN[(i * 3 + 1) % 4] });

// seated: thighs forward, knees bent (cross-legged-ish), arms resting; the body is lowered onto the blanket
function sit(m, k) {
  const r = m.userData.rig;
  for (const [s, key] of [[1, 'L'], [-1, 'R']]) { r[key].hip.rotation.set(-1.45, 0, s * 0.35); r[key].knee.rotation.x = 1.6 + k * 0.2; r[key].sh.rotation.x = -0.35; r[key].elbow.rotation.x = -0.9; }
}
function dog(colour) {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 4, 8), M(colour)); body.rotation.x = Math.PI / 2; body.position.y = 0.42; g.add(body);
  const head = new THREE.Group(); head.position.set(0, 0.56, -0.34); g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), M(colour)));
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.08, 3, 6), M(colour)); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.03, -0.11); head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), M(0x161616)); nose.position.set(0, -0.02, -0.17); head.add(nose);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), M(colour)); ear.position.set(s * 0.06, 0.1, 0.01); ear.rotation.z = -s * 0.3; head.add(ear); }
  const legs = [];
  for (const [x, z] of [[-0.08, -0.2], [0.08, -0.2], [-0.08, 0.22], [0.08, 0.22]]) { const p = new THREE.Group(); p.position.set(x, 0.38, z); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.36, 5), M(colour)); l.position.y = -0.18; p.add(l); g.add(p); legs.push(p); }
  const tail = new THREE.Group(); tail.position.set(0, 0.5, 0.33); const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.26, 5), M(colour)); tl.position.y = 0.12; tail.add(tl); tail.rotation.x = -0.6; g.add(tail);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { legs, tail, head };
  return g;
}
function animateDog(d, phase, speed) {
  const { legs, tail, head } = d.userData, a = Math.min(1, speed / 2) * 0.7;
  legs.forEach((l, i) => { l.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * a; });
  tail.rotation.z = Math.sin(phase * 1.7) * 0.5; head.rotation.x = speed > 2 ? -0.15 : Math.sin(phase * 0.3) * 0.1;
  d.children[0].position.y = 0.42 + Math.abs(Math.sin(phase)) * 0.03 * a;
}
function blanketTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#c9473d' : '#efe7d8'; x.fillRect(i * 8, j * 8, 8, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
function van() {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.7, 4.4), M(0xe9e9e4)); body.position.y = 1.15; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.7, 1.2), M(0x2e3a44)); cab.position.set(0, 1.75, -1.7); g.add(cab);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 4.42), M(0xe38a1c)); stripe.position.y = 1.0; g.add(stripe);
  for (const [x, z] of [[-0.95, -1.4], [0.95, -1.4], [-0.95, 1.4], [0.95, 1.4]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 12), M(0x1b1b1b)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.36, z); g.add(w); }
  // an elevating work platform folded on the roof, its boom raised towards the tree
  const boom = new THREE.Group(); boom.position.set(0, 2.05, 1.2); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 7.5), M(0xf1c232)); arm.position.z = -3.75; boom.add(arm);
  const bucket = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), M(0xf1c232)); bucket.position.set(0, 0, -7.6); boom.add(bucket); g.add(boom);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.boom = boom; return g;
}
const cone = (() => { let geo, mat; return () => { geo ||= new THREE.ConeGeometry(0.17, 0.5, 8); mat ||= new THREE.MeshStandardMaterial({ color: 0xff6a13, roughness: 0.6 }); const m = new THREE.Mesh(geo, mat); m.position.y = 0.25; return m; }; })();

export class Humans {
  constructor(g, eco) {
    this.g = g; this.eco = eco; this.scene = g.scene; this.H = g.W.H; this.t = 0;
    const F = g.W.data.F, W = g.W;
    // footpath routes for dog walkers and joggers (the same open-data paths the park's walkers use)
    this.routes = F.paths.filter(p => /footway|path|pedestrian/.test(p.h) && W.inSlice(...p.pts[0]) && p.pts.length > 2 && !p.bridge && p.pts.filter(q => W.inPark(q[0], q[1])).length > p.pts.length * 0.8)
      .map(p => { let L = 0; const cum = [0]; for (let i = 1; i < p.pts.length; i++) { L += Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1]); cum.push(L); } return { p, L, cum }; })
      .filter(r => r.L > 120).sort((a, b) => b.L - a.L);
    this.picnic = null; this.dogs = []; this.joggers = []; this.crew = null;
  }
  at(route, s, off = 0) {
    let i = 1; while (i < route.cum.length - 1 && route.cum[i] < s) i++;
    const a = route.p.pts[i - 1], b = route.p.pts[i], t = (s - route.cum[i - 1]) / Math.max(1e-3, route.cum[i] - route.cum[i - 1]);
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return { x: a[0] + dx * t - dz / l * off, z: a[1] + dz * t + dx / l * off, dx: dx / l, dz: dz / l };
  }
  nearestRoutePoint(x, z) { let best = null, bd = 1e9; for (const r of this.routes) for (let s = 0; s < r.L; s += 6) { const p = this.at(r, s); const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = { r, s, ...p }; } } return best; }
  visible(x, z, near = 60) {                // would the player see something pop in here?
    const c = this.g.camera.position, d = Math.hypot(x - c.x, z - c.z); if (d > 220) return false; if (d < near) return true;
    const f = new V(); this.g.camera.getWorldDirection(f); const dx = x - c.x, dz = z - c.z; return (dx * f.x + dz * f.z) / d > 0.5;
  }

  /* ---- picnic: a group walks in from the nearest path, spreads a blanket and sits; food scraps appear; they leave later */
  startPicnic(plan) {
    if (this.picnic) return; const H = this.H, n = plan.size, { x, z } = plan;
    const grp = new THREE.Group(); grp.position.set(x, H(x, z), z); this.scene.add(grp);
    const bl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.0), new THREE.MeshStandardMaterial({ map: blanketTexture(), roughness: 0.95 })); bl.rotation.x = -Math.PI / 2; bl.position.y = 0.02; bl.receiveShadow = true; grp.add(bl);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: 0x9a6b3a, roughness: 0.9 })); basket.position.set(0.3, 0.16, 0.1); basket.castShadow = true; grp.add(basket);
    const from = plan.from || this.nearestRoutePoint(x, z) || { x: x + 20, z: z + 20 };     // a chapter can bring them in from close by
    const people = [];
    for (let i = 0; i < n; i++) {
      const m = person(i + plan.seed); this.scene.add(m); const a = (i / n) * Math.PI * 2 + 0.4, seat = new V(x + Math.cos(a) * 1.55, 0, z + Math.sin(a) * 1.25);
      const start = new V(from.x + (i - n / 2) * 0.8, 0, from.z + (i % 2) * 0.8);
      people.push({ m, seat, start, pos: start.clone(), face: Math.atan2(-(x - seat.x), -(z - seat.z)), phase: i, k: i, state: 'walk' });
    }
    // scraps: a cockatoo food node beside the blanket while the picnic lasts (bold birds risk it)
    const crumbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 5, 3), new THREE.MeshStandardMaterial({ color: 0xd8b77a, roughness: 0.8 }), 30);
    const mm = new THREE.Matrix4(); for (let k = 0; k < 30; k++) { const a = Math.random() * 6.28, r = 1.4 + Math.random() * 1.2; mm.makeTranslation(Math.cos(a) * r, 0.02, Math.sin(a) * r); crumbs.setMatrixAt(k, mm); } grp.add(crumbs);
    const node = { id: 'scraps:picnic', kind: 'scraps', uses: 3, max: 3, found: false, regrow: 0, x, z, y: H(x, z), r: 3.2, picnic: true };
    this.g.res.nodes.push(node);
    this.picnic = { grp, people, node, crumbs, x, z, state: 'arriving', t: 0, plan };
  }
  endPicnic() { if (this.picnic && this.picnic.state !== 'leaving') { this.picnic.state = 'leaving'; for (const p of this.picnic.people) p.state = 'leave'; } }
  removePicnic() {
    const P = this.picnic; if (!P) return; for (const p of P.people) this.scene.remove(p.m); this.scene.remove(P.grp);
    const i = this.g.res.nodes.indexOf(P.node); if (i >= 0) this.g.res.nodes.splice(i, 1); this.picnic = null;
  }
  updatePicnic(dt) {
    const P = this.picnic; if (!P) return; const H = this.H; P.t += dt; let walking = 0, gone = 0;
    for (const p of P.people) {
      const tgt = p.state === 'leave' ? p.start : p.seat;
      if (p.state === 'walk' || p.state === 'leave') {
        const dx = tgt.x - p.pos.x, dz = tgt.z - p.pos.z, d = Math.hypot(dx, dz), v = 1.2;
        if (d < 0.2) { if (p.state === 'walk') { p.state = 'sit'; sit(p.m, p.k % 3); } else { p.state = 'gone'; p.m.visible = false; } }
        else { p.pos.x += dx / d * v * dt; p.pos.z += dz / d * v * dt; p.phase += v * dt / 1.4 * Math.PI; animatePerson(p.m, p.phase, v, 'walk'); p.m.rotation.y = Math.atan2(-dx, -dz) + Math.PI; walking++; }
        p.m.position.set(p.pos.x, H(p.pos.x, p.pos.z), p.pos.z);
      } else if (p.state === 'sit') {
        p.m.position.set(p.seat.x, H(p.seat.x, p.seat.z) - 0.66, p.seat.z); p.m.rotation.y = p.face + Math.PI;
        p.m.userData.rig.R.sh.rotation.x = -0.35 - Math.max(0, Math.sin(P.t * 0.9 + p.k * 2)) * 0.7;      // reaching for food, gesturing
      }
      if (p.state === 'gone') gone++;
    }
    if (P.state === 'arriving' && !walking) P.state = 'seated';
    P.crumbs.visible = P.node.uses > 0;
    if (P.state === 'leaving' && gone === P.people.length) this.removePicnic();
  }

  /* ---- dog walkers: a person on a path with a dog; an off-lead dog roams and chases birds on the ground */
  startDog(plan) {
    if (this.dogs.some(d => d.plan === plan)) return; const r = this.routes[plan.route % Math.max(1, this.routes.length)]; if (!r) return;
    let s = plan.s % r.L; for (let k = 0; k < 8 && this.visible(this.at(r, s).x, this.at(r, s).z, 90); k++) s = (s + r.L / 8) % r.L;
    const walker = person(plan.seed, 0x4a6b8a), d = dog([0x8b5a2b, 0x1e1e1e, 0xd9c7a2, 0x6e4b2a][plan.seed % 4]); this.scene.add(walker, d);
    const lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V(), new V()]), new THREE.LineBasicMaterial({ color: 0x222222 })); lead.frustumCulled = false; this.scene.add(lead);
    const p0 = this.at(r, s);
    this.dogs.push({ plan, r, s, dir: plan.seed % 2 ? 1 : -1, walker, d, lead, pos: new V(p0.x, 0, p0.z), dpos: new V(p0.x + 1, 0, p0.z), phase: 0, dphase: 0, roam: null, chase: null, chaseT: 0, bark: 0, offLead: plan.offLead, leaving: false });
  }
  endDogs() { for (const d of this.dogs) d.leaving = true; }
  updateDogs(dt, birds) {
    const H = this.H;
    for (const D of [...this.dogs]) {
      // the walker strolls the path
      D.s += D.dir * 1.25 * dt; if (D.s > D.r.L) { D.s = D.r.L; D.dir = -1; } if (D.s < 0) { D.s = 0; D.dir = 1; }
      const w = this.at(D.r, D.s, 0.6); D.pos.set(w.x, H(w.x, w.z), w.z); D.phase += 1.25 * dt / 1.4 * Math.PI;
      const cam = this.g.camera.position, far = Math.hypot(D.pos.x - cam.x, D.pos.z - cam.z) > 230; D.walker.visible = D.d.visible = !far; D.lead.visible = !far && !D.offLead;
      D.walker.position.copy(D.pos); D.walker.rotation.y = Math.atan2(-w.dx * D.dir, -w.dz * D.dir) + Math.PI; if (!far) animatePerson(D.walker, D.phase, 1.25, 'walk');
      // the dog: on a lead it trots beside; off the lead it roams and chases birds on the ground
      let tgt, speed = 1.3; D.chaseT -= dt;
      if (D.offLead) {
        if (!D.chase && D.chaseT < -2) { const b = birds.filter(o => Math.hypot(o.x - D.dpos.x, o.z - D.dpos.z) < 22)[0]; if (b) { D.chase = b; D.chaseT = 4 + Math.random() * 2; D.bark = 0; } }
        if (D.chase && (D.chaseT <= 0 || D.chase.gone?.())) D.chase = null;
        if (D.chase) { tgt = D.chase; speed = 6; }
        else { if (!D.roam || Math.hypot(D.roam.x - D.dpos.x, D.roam.z - D.dpos.z) < 1 || Math.hypot(D.roam.x - D.pos.x, D.roam.z - D.pos.z) > 20) D.roam = { x: D.pos.x + (Math.random() - 0.5) * 24, z: D.pos.z + (Math.random() - 0.5) * 24 }; tgt = D.roam; speed = 2.2; }
      } else tgt = { x: D.pos.x + w.dz * 0.9 * D.dir - w.dx * 0.3 * D.dir, z: D.pos.z - w.dx * 0.9 * D.dir - w.dz * 0.3 * D.dir };
      const dx = tgt.x - D.dpos.x, dz = tgt.z - D.dpos.z, dd = Math.hypot(dx, dz);
      if (dd > 0.15) { const v = Math.min(speed, dd * 3); D.dpos.x += dx / dd * v * dt; D.dpos.z += dz / dd * v * dt; D.d.rotation.y = Math.atan2(-dx, -dz); D.dspeed = v; } else D.dspeed = 0;
      if (this.g.env.overWater(D.dpos.x, D.dpos.z)) { D.dpos.x -= dx / (dd || 1) * 2 * dt * speed; D.dpos.z -= dz / (dd || 1) * 2 * dt * speed; D.chase = null; }
      D.dpos.y = H(D.dpos.x, D.dpos.z); D.d.position.copy(D.dpos); D.dphase += (D.dspeed || 0) * dt * 6; if (!far) animateDog(D.d, D.dphase, D.dspeed || 0);
      if (!D.offLead && !far) { const a = D.lead.geometry.attributes.position; a.setXYZ(0, D.pos.x, D.pos.y + 0.95, D.pos.z); a.setXYZ(1, D.dpos.x, D.dpos.y + 0.45, D.dpos.z); a.needsUpdate = true; }
      if (D.chase && (D.bark -= dt) < 0) { D.bark = 0.5 + Math.random() * 0.6; const c = this.g.camera.position; const dc = Math.hypot(D.dpos.x - c.x, D.dpos.z - c.z); if (dc < 70) { this.g.voices.bark?.(1 - dc / 70); this.g.hud?.cue('bark', '[A dog barks nearby]', 10); } }
      if (D.leaving && !this.visible(D.pos.x, D.pos.z, 70)) { this.scene.remove(D.walker, D.d, D.lead); this.dogs.splice(this.dogs.indexOf(D), 1); }
    }
  }

  /* ---- joggers: faster people on the paths in the morning and evening */
  setJoggers(n) {
    while (this.joggers.length < n) { const i = this.joggers.length, r = this.routes[(i * 3 + 1) % Math.max(1, this.routes.length)]; if (!r) return; const m = person(20 + i, [0xe23b5a, 0x2fa36b][i % 2]); this.scene.add(m); this.joggers.push({ m, r, s: (i * 97) % r.L, dir: i % 2 ? -1 : 1, phase: 0, pos: new V() }); }
    while (this.joggers.length > n) { const j = this.joggers.pop(); this.scene.remove(j.m); }
  }
  updateJoggers(dt) { const H = this.H; for (const j of this.joggers) { j.s += j.dir * 2.8 * dt; if (j.s > j.r.L) { j.s = j.r.L; j.dir = -1; } if (j.s < 0) { j.s = 0; j.dir = 1; } const p = this.at(j.r, j.s, -0.6); j.pos.set(p.x, H(p.x, p.z), p.z); j.phase += 2.8 * dt / 1.4 * Math.PI; j.m.position.copy(j.pos); const c = this.g.camera.position; j.m.visible = Math.hypot(j.pos.x - c.x, j.pos.z - c.z) < 230; if (j.m.visible) { j.m.rotation.y = Math.atan2(-p.dx * j.dir, -p.dz * j.dir) + Math.PI; animatePerson(j.m, j.phase, 2.8, 'walk'); } } }

  /* ---- tree crew: a work van, two people in hi-vis and a ring of cones close one big gum for the day */
  startCrew(plan) {
    if (this.crew) return; const t = this.g.env.trees[plan.tree]; if (!t) return;
    if (this.visible(t.x, t.z, 70)) return;                              // arrive out of sight
    const H = this.H, R = [6, 5, 8, 3.5, 8.5][t.t] * t.s, grp = new THREE.Group(); this.scene.add(grp);
    const a = (plan.seed % 6) * 1.05, vx = t.x + Math.cos(a) * (R + 3.2), vz = t.z + Math.sin(a) * (R + 3.2);
    const v = van(); v.position.set(vx, H(vx, vz), vz); v.rotation.y = Math.atan2(-(t.x - vx), -(t.z - vz)) + Math.PI; grp.add(v);
    v.userData.boom.rotation.x = 0.55;
    for (let k = 0; k < 10; k++) { const b = k / 10 * Math.PI * 2, c = cone(); const cx = t.x + Math.cos(b) * (R * 0.9 + 1), cz = t.z + Math.sin(b) * (R * 0.9 + 1); c.position.set(cx, H(cx, cz) + 0.25, cz); grp.add(c); }
    const workers = [0, 1].map(i => { const m = person(30 + i, 0xff8c1a); const wx = t.x + Math.cos(a + 0.8 + i) * (R * 0.6), wz = t.z + Math.sin(a + 0.8 + i) * (R * 0.6); m.position.set(wx, H(wx, wz), wz); m.rotation.y = Math.atan2(-(t.x - wx), -(t.z - wz)) + Math.PI; grp.add(m); return m; });
    this.crew = { grp, tree: plan.tree, workers, t: 0, x: t.x, z: t.z, R };
    this.eco.closed.add(plan.tree);
  }
  endCrew() { if (this.crew && !this.visible(this.crew.x, this.crew.z, 70)) { this.scene.remove(this.crew.grp); this.eco.closed.delete(this.crew.tree); this.crew = null; } }
  updateCrew(dt) { const C = this.crew; if (!C) return; C.t += dt; C.workers.forEach((m, i) => { m.userData.rig.R.sh.rotation.x = -0.4 - Math.max(0, Math.sin(C.t * 1.3 + i * 2)) * 1.2; }); }

  update(dt, birds) { this.t += dt; this.updatePicnic(dt); this.updateDogs(dt, birds); this.updateJoggers(dt); this.updateCrew(dt); }
  clear() { this.removePicnic(); for (const d of this.dogs) this.scene.remove(d.walker, d.d, d.lead); this.dogs = []; this.setJoggers(0); if (this.crew) { this.scene.remove(this.crew.grp); this.eco.closed.delete(this.crew.tree); this.crew = null; } }
}
