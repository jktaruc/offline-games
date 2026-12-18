// "Wild" mode — play as Parramatta Park's wildlife. First animal: the grey-headed flying-fox (Pteropus poliocephalus).
// Natural-history basis (see docs/WILDLIFE.md): breeding camp on the Parramatta River banks in the north-east of the park;
// feeds mainly on eucalypt blossom nectar and pollen, plus fruit (e.g. figs); a keystone pollinator; lands in the canopy to
// feed; skims water to drink; leaves camp at dusk and returns before dawn. Flight speed is realistic (cruise ~6–7 m/s).
import * as THREE from './vendor/three-bundle.min.js';
import { pip } from './player.js';
import { sydneyDate, sydneySunset, fmtSydneyTime } from './sun.js';

export const ANIMALS = [
  { id: 'ghff', name: 'Grey-headed flying-fox', sci: 'Pteropus poliocephalus', ready: true,
    blurb: 'Australia’s largest bat (wingspan about 1 m). Thousands roost in the camp by the river; at dusk they fly out to feed on eucalypt blossom.' },
  { id: 'ibis', name: 'Australian white ibis', sci: 'Threskiornis molucca', ready: false, blurb: 'Coming soon.' },
  { id: 'duck', name: 'Pacific black duck', sci: 'Anas superciliosa', ready: false, blurb: 'Coming soon.' },
];
const CAMP = { x: 372, z: -472, r: 75 };            // riverside camp, north-east corner of the park (approximate centre)
const HT = [27, 15, 15, 11, 21], RT = [6, 5, 8, 3.5, 8.5];   // tree heights and crown radii per type (see vegetation.js)
const NIGHT_SECONDS = 420;                         // dusk → dawn compressed into 7 minutes of play
const GOAL = 6;                                    // flowering trees to pollinate for a "good night"
const $ = id => document.getElementById(id);

/* ------------------------------------------------------------ models */
function makeFlyingFox() {
  const fur = new THREE.MeshStandardMaterial({ color: 0x3a332e, roughness: 0.95 });
  const head = new THREE.MeshStandardMaterial({ color: 0x8a8680, roughness: 0.95 });
  const collar = new THREE.MeshStandardMaterial({ color: 0xa4522a, roughness: 0.95 });
  const memb = new THREE.MeshStandardMaterial({ color: 0x1f1b19, roughness: 0.75, side: THREE.DoubleSide });
  const bone = new THREE.MeshStandardMaterial({ color: 0x2a2421, roughness: 0.8 });
  const g = new THREE.Group(), rig = {};
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 4, 10), fur); body.rotation.x = Math.PI / 2; g.add(body);
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.035, 8, 16), collar); col.position.z = 0.1; g.add(col);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), head); h.scale.set(0.9, 0.85, 1.25); h.position.set(0, 0.015, 0.17); g.add(h);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.07, 8), head); snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.005, 0.24); g.add(snout);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 6), head); ear.position.set(s * 0.025, 0.06, 0.16); g.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), new THREE.MeshBasicMaterial({ color: 0x110a05 })); eye.position.set(s * 0.022, 0.025, 0.215); g.add(eye);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.09, 3, 6), fur); leg.rotation.x = Math.PI / 2; leg.position.set(s * 0.03, -0.01, -0.17); g.add(leg);
    // wing: shoulder (inner membrane + arm) and wrist (outer membrane + fingers) pivots, so the wing can beat and fold
    const sh = new THREE.Group(); sh.position.set(s * 0.05, 0.02, 0.04); g.add(sh);
    const inner = new THREE.Shape([[0, 0.02], [0.22, 0.03], [0.22, -0.2], [0.12, -0.22], [0, -0.2]].map(([x, z]) => new THREE.Vector2(x, z)));
    const im = new THREE.Mesh(new THREE.ShapeGeometry(inner), memb); im.rotation.x = Math.PI / 2; im.scale.x = s; sh.add(im);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.22, 5), bone); arm.rotation.z = Math.PI / 2; arm.position.set(s * 0.11, 0, 0.025); sh.add(arm);
    const wr = new THREE.Group(); wr.position.set(s * 0.22, 0, 0.03); sh.add(wr);
    const outer = new THREE.Shape([[0, 0], [0.27, -0.06], [0.22, -0.14], [0.15, -0.2], [0.07, -0.24], [0, -0.23]].map(([x, z]) => new THREE.Vector2(x, z)));
    const om = new THREE.Mesh(new THREE.ShapeGeometry(outer), memb); om.rotation.x = Math.PI / 2; om.scale.x = s; wr.add(om);
    for (const [fx, fz] of [[0.27, -0.06], [0.22, -0.14], [0.15, -0.2], [0.07, -0.24]]) {
      const L = Math.hypot(fx, fz), f = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, L, 4), bone);
      f.position.set(s * fx / 2, 0.002, fz / 2); f.rotation.z = Math.PI / 2; f.rotation.y = s * Math.atan2(-fz, fx); wr.add(f);
    }
    rig[s < 0 ? 'L' : 'R'] = { sh, wr };
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.rig = rig; return g;
}
function poseWings(bat, phase, amp, fold) {
  const r = bat.userData.rig;
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    const beat = Math.sin(phase) * amp;
    r[k].sh.rotation.z = s * (beat - fold * 1.25);                 // up/down stroke
    r[k].sh.rotation.y = s * fold * 0.9;                            // sweep back when folding
    r[k].wr.rotation.z = s * (Math.sin(phase - 0.7) * amp * 0.55 - fold * 1.9);
  }
}
// small silhouette for the fly-out flock and roosting bats (instanced, wing flap in the vertex shader)
function flockGeometry() {
  const P = [0, 0, 0.22, -0.05, 0, -0.05, 0.05, 0, -0.05,                  // body
    0.04, 0, 0.06, 0.5, 0, -0.04, 0.04, 0, -0.12, 0.04, 0, -0.12, 0.5, 0, -0.04, 0.32, 0, -0.2,   // right wing
    -0.04, 0, 0.06, -0.04, 0, -0.12, -0.5, 0, -0.04, -0.04, 0, -0.12, -0.32, 0, -0.2, -0.5, 0, -0.04];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}

/* ------------------------------------------------------------ mode */
export class FlyingFoxMode {
  constructor(app) { this.app = app; this.active = false; this.built = false; }
  build() {
    const A = this.app, S = A.scene, H = A.H;
    this.bat = makeFlyingFox(); this.bat.visible = false; S.add(this.bat);
    // --- flowering eucalypts and fruiting figs (food), chosen fresh each night from the mapped/placed trees in the park
    const park = A.data.V1.park, inPark = (x, z) => park.some(r => pip(x, z, r));
    let seed = (Date.now() / 86400000) | 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const list = A.trees.list.filter(o => inPark(o.x, o.z) && Math.hypot(o.x - CAMP.x, o.z - CAMP.z) > 140);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const gums = shuffle(list.filter(o => o.t === 0 || o.t === 1 || o.t === 4)), figs = shuffle(list.filter(o => o.t === 2));
    const pick = [], far = (o, d) => pick.every(p => Math.hypot(p.x - o.x, p.z - o.z) > d);
    for (const o of gums) { if (pick.length >= 8) break; if (A.inSlice(o.x, o.z) && far(o, 70)) pick.push(o); }       // some near the detailed area
    for (const o of gums) { if (pick.length >= 20) break; if (!A.inSlice(o.x, o.z) && far(o, 90)) pick.push(o); }
    for (const o of figs) { if (pick.length >= 23) break; if (far(o, 60)) pick.push(o); }
    this.food = pick.map(o => ({ o, kind: o.t === 2 ? 'fig' : 'gum', c: new THREE.Vector3(o.x, o.y + HT[o.t] * o.s * 0.74, o.z), R: RT[o.t] * o.s, visited: false, cooldown: 0 }));
    // blossom: clusters of small cream flowers (gums) or purple-brown fruit (figs) around the outside of the crown
    const blossomGeo = new THREE.IcosahedronGeometry(0.07, 1), per = 96, CL = 8;
    this.blossomMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0x3a3018 });
    this.blossom = new THREE.InstancedMesh(blossomGeo, this.blossomMat, this.food.length * per); this.blossom.frustumCulled = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    this.food.forEach((f, i) => {
      for (let c = 0; c < per / CL; c++) {
        const a = rnd() * 6.283, e = 0.1 + rnd() * 0.95, r = f.R * (0.75 + rnd() * 0.3);
        const cx = f.c.x + Math.cos(a) * Math.cos(e) * r, cy = f.c.y + Math.sin(e) * r * 0.55 - f.R * 0.08, cz = f.c.z + Math.sin(a) * Math.cos(e) * r;
        for (let k = 0; k < CL; k++) {
          const n = i * per + c * CL + k;
          v.set(cx + (rnd() - 0.5) * 0.45, cy + (rnd() - 0.5) * 0.3, cz + (rnd() - 0.5) * 0.45);
          sc.setScalar(f.kind === 'fig' ? 0.9 + rnd() * 0.5 : 0.7 + rnd() * 0.7); m.compose(v, q.identity(), sc); this.blossom.setMatrixAt(n, m);
          this.blossom.setColorAt(n, col.set(f.kind === 'fig' ? (rnd() < .5 ? 0x9a4a2c : 0x5e2a44) : (rnd() < .7 ? 0xf5efd2 : 0xe6d79c)));
        }
      }
    });
    // scent glow: a soft light above each tree that still has food, so blossom can be found from a distance
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d');
    const gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.35, 'rgba(255,225,150,.45)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
    gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(this.food.flatMap(f => [f.c.x, f.c.y + f.R * 0.35, f.c.z]), 3));
    gp.setAttribute('color', new THREE.Float32BufferAttribute(this.food.flatMap(f => f.kind === 'fig' ? [1, 0.6, 0.45] : [1, 0.95, 0.75]), 3));
    this.glow = new THREE.Points(gp, new THREE.PointsMaterial({ size: 9, map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false }));
    this.glow.frustumCulled = false; this.glow.visible = false; S.add(this.glow);
    this.per = per; S.add(this.blossom); this.blossom.visible = false;
    // --- the camp: roosting flying-foxes hanging in riverside trees
    const fg = flockGeometry();
    this.campTrees = A.trees.list.filter(o => Math.hypot(o.x - CAMP.x, o.z - CAMP.z) < CAMP.r + 25);
    const nRoost = 900; this.roost = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.06, 0.16, 3, 6), new THREE.MeshStandardMaterial({ color: 0x2d2622, roughness: 0.95 }), nRoost);
    for (let i = 0; i < nRoost; i++) {
      const o = this.campTrees[i % Math.max(1, this.campTrees.length)] || { x: CAMP.x, z: CAMP.z, y: H(CAMP.x, CAMP.z), t: 0, s: 1 };
      const a = rnd() * 6.283, r = RT[o.t] * o.s * (0.3 + rnd() * 0.75), y = o.y + HT[o.t] * o.s * (0.5 + rnd() * 0.35);
      m.compose(v.set(o.x + Math.cos(a) * r, y, o.z + Math.sin(a) * r), q.identity(), sc.setScalar(1)); this.roost.setMatrixAt(i, m);
    }
    this.roost.visible = false; S.add(this.roost);
    // --- fly-out flock (dusk) and return (pre-dawn)
    const nF = 170; this.flock = [];
    const fm = new THREE.MeshBasicMaterial({ color: 0x15110f, side: THREE.DoubleSide });
    this.uT = { value: 0 };
    fm.onBeforeCompile = sh => {
      sh.uniforms.uT = this.uT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph = instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.21; float ax = abs(position.x);\n transformed.y += sin(uT * 18.0 + ph) * ax * 0.7;');
    };
    fm.customProgramCacheKey = () => 'flock';
    this.flockMesh = new THREE.InstancedMesh(fg, fm, nF); this.flockMesh.frustumCulled = false; this.flockMesh.count = 0; this.flockMesh.visible = false; S.add(this.flockMesh);
    for (let i = 0; i < nF; i++) this.flock.push({ on: false, p: new THREE.Vector3(), yaw: 0, sp: 7, alt: 40, wob: rnd() * 6, dest: new THREE.Vector3() });
    // --- air colliders: building prisms in the detailed slice (OSM footprints + heights) and the two landmarks
    this.air = A.airColliders || [];
    // spatial grid of tree crowns for canopy drag
    this.grid = new Map(); for (const o of A.trees.list) { const k = Math.floor(o.x / 25) + ',' + Math.floor(o.z / 25); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(o); }
    this.rnd = rnd; this.built = true;
  }
  start() {
    const A = this.app; if (!this.built) this.build();
    if (A.player.view === 'aerial') A.toggleAerial();
    this.active = true; document.body.classList.add('wild'); A.atmo.nightVision = 1;
    A.player.person.visible = false; A.player.bike.visible = false;
    this.bat.visible = this.blossom.visible = this.roost.visible = this.flockMesh.visible = this.glow.visible = true;
    // start hanging in a roost tree at dusk
    const o = this.campTrees.sort((a, b) => Math.hypot(a.x - CAMP.x, a.z - CAMP.z) - Math.hypot(b.x - CAMP.x, b.z - CAMP.z))[0] || { x: CAMP.x, z: CAMP.z, y: A.H(CAMP.x, CAMP.z), t: 0, s: 1 };
    this.pos = new THREE.Vector3(o.x + 2, o.y + HT[o.t] * o.s * 0.62, o.z + 2);
    this.yaw = Math.atan2(-(240 - o.x), -(260 - o.z)); this.pitch = 0; this.roll = 0; this.speed = 0; this.phase = 0;
    this.state = 'roost'; this.energy = 100; this.nectar = 0; this.drinks = 0; this.dist = 0; this.pollinated = new Set(); this.pollen = null;
    this.feedT = 0; this.feeding = null; this.camDist = 3.4; this.camYawOff = 0; this.t = 0; this.launched = 0; this.warned = false; this.over = false;
    for (const f of this.food) { f.visited = false; f.cooldown = 0; }
    this.paintBlossom();
    this.flock.forEach(b => { b.on = false; }); this.flockMesh.count = 0;
    const base = new Date(); this.dusk = sydneyDate(base, sydneySunset(base) + 0.25); this.dawnH = 24 + 5.6 - (sydneySunset(base) + 0.25);
    this.setClock(0); this.camPos = null;
    A.hud.mapView = { x0: -440, z0: -820, x1: 700, z1: 960 }; A.hud.bg = null;
    $('wildMsg').textContent = 'Dusk at the camp. Hold FLAP (or Space) to take off, then follow your nose to flowering gums.';
    A.hud.toast('You are a grey-headed flying-fox');
    this.updateHud();
  }
  stop(toPark = true) {
    const A = this.app; this.active = false; document.body.classList.remove('wild'); A.atmo.nightVision = 0;
    this.bat.visible = this.blossom.visible = this.roost.visible = this.flockMesh.visible = this.glow.visible = false;
    A.player.person.visible = true; A.player.bike.visible = A.player.mode === 'bike';
    A.hud.mapView = { x0: 20, z0: -80, x1: 700, z1: 480 }; A.hud.bg = null; A.player.first = true;
    if (toPark) A.setTime(A.timeName, true);
    $('wildEnd').classList.remove('on');
  }
  setClock(t) {
    const h = sydneySunset(new Date()) + 0.25 + (t / NIGHT_SECONDS) * this.dawnH;
    this.app.date = sydneyDate(new Date(), h); this.app.applySun();
    const night = this.app.atmo.night; this.blossomMat.emissiveIntensity = 0.4 + night * 1.6; this.glow.material.opacity = 0.25 + night * 0.55;
  }
  paintBlossom() {
    const col = new THREE.Color();
    this.food.forEach((f, i) => { for (let k = 0; k < this.per; k++) {
      const n = i * this.per + k; if (!this.baseCol) this.baseCol = this.blossom.instanceColor.array.slice();
      col.fromArray(this.baseCol, n * 3); if (f.visited) col.multiplyScalar(0.3); this.blossom.setColorAt(n, col); } });
    this.blossom.instanceColor.needsUpdate = true;
    const ga = this.glow.geometry.attributes.color; this.food.forEach((f, i) => { if (f.visited) ga.setXYZ(i, 0, 0, 0); else if (f.kind === 'fig') ga.setXYZ(i, 1, 0.6, 0.45); else ga.setXYZ(i, 1, 0.95, 0.75); }); ga.needsUpdate = true;
  }
  nearestFood() { let best = null, bd = 1e9; for (const f of this.food) { if (f.visited) continue; const d = Math.hypot(f.c.x - this.pos.x, f.c.z - this.pos.z); if (d < bd) { bd = d; best = f; } } return best; }

  /* ---------------------------------------------- per-frame */
  update(dt, input) {
    const A = this.app, H = A.H; if (this.over) return this.updateCamera(dt, input);
    this.t += dt; this.uT.value += dt;
    if ((this.clockAcc = (this.clockAcc || 0) + dt) > 12) { this.clockAcc = 0; this.setClock(this.t); }
    const flap = input.flap || input.sprint;
    const g = Math.max(H(this.pos.x, this.pos.z), this.overWater(this.pos.x, this.pos.z) ? A.data.F.terrain.water : -1e9);
    if (this.state === 'roost') {
      this.phase += dt * 1.5; poseWings(this.bat, this.phase, 0.02, 1);
      if (flap) { this.state = 'fly'; this.speed = 4.5; this.pitch = 0.25; $('wildMsg').textContent = 'Steer with the joystick (up = climb). Glide to save energy; flap to climb.'; }
    } else if (this.state === 'feed') {
      const f = this.feeding; this.feedT += dt; this.energy = Math.min(100, this.energy + dt * (f.kind === 'fig' ? 7 : 10));
      poseWings(this.bat, 0, 0, 1); this.bat.rotation.set(Math.PI * 0.95, this.yaw, 0, 'YXZ');
      $('wildMsg').textContent = f.kind === 'fig' ? 'Eating figs…' : 'Lapping nectar and pollen from the blossom…';
      if (this.feedT > 2.6) {
        f.visited = true; this.nectar += f.kind === 'fig' ? 2 : 3; this.paintBlossom();
        if (f.kind === 'gum') {
          if (this.pollen && this.pollen !== f) { this.pollinated.add(f); this.pollinated.add(this.pollen); A.hud.toast(this.pollinated.size <= 2 ? 'Pollinated! You carried pollen from one gum to another.' : `Pollinated another gum (${this.pollinated.size} trees)`); }
          this.pollen = f;
        } else A.hud.toast('Figs eaten — you will spread their seeds');
        this.state = 'fly'; this.speed = 4; this.pitch = 0.35; this.feeding = null; $('wildMsg').textContent = '';
      }
    } else if (this.state === 'fly') {
      // --- steering and flight dynamics
      const turn = input.x, climb = input.y;
      this.yaw -= turn * 1.25 * dt * (0.55 + Math.min(1, this.speed / 8) * 0.45);
      this.roll += ((turn * 0.75) - this.roll) * Math.min(1, dt * 4);
      const pTarget = climb >= 0 ? climb * 0.5 : climb * 0.75;
      this.pitch += (pTarget - this.pitch) * Math.min(1, dt * 2.5);
      if (this.speed < 3.2) this.pitch -= dt * 1.2;                          // stall: nose drops
      this.pitch = Math.max(-0.9, Math.min(flap ? 0.55 : 0.3, this.pitch));
      // along-path model: lift carries part of the weight, flapping adds thrust, drag ~ v². Level flapping settles near 8 m/s
      // (29 km/h); real grey-headed flying-foxes cruise at roughly 21–24 km/h and go faster with a tail wind.
      const thrust = flap && this.energy > 0 ? 4.5 : 0;
      const acc = -6 * Math.sin(this.pitch) + thrust - 0.07 * this.speed * this.speed;
      this.speed = Math.max(2.5, Math.min(15, this.speed + acc * dt));
      const sink = flap ? 0.15 : 0.85;
      const fwd = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
      const prev = this.pos.clone();
      this.pos.addScaledVector(fwd, this.speed * dt); this.pos.y -= sink * dt;
      this.dist += this.speed * dt;
      // energy: gliding is cheap, flapping costs
      this.energy = Math.max(0, this.energy - dt * (0.12 + (flap ? 0.5 : 0)));
      this.phase += dt * (flap ? 2 * Math.PI * 3.1 : 2 * Math.PI * 0.4); poseWings(this.bat, this.phase, flap ? 1.0 : 0.08, 0);
      if (flap && Math.floor(this.phase / (2 * Math.PI)) !== Math.floor((this.phase - dt * 2 * Math.PI * 3.1) / (2 * Math.PI))) A.audio.step('deck', 0.6);
      // ground / water
      const gy = Math.max(H(this.pos.x, this.pos.z), this.overWater(this.pos.x, this.pos.z) ? A.data.F.terrain.water : -1e9);
      if (this.overWater(this.pos.x, this.pos.z) && this.pos.y < gy + 1.0 && this.speed > 3.5) {   // skim the river to drink
        this.drinkT = (this.drinkT || 0) + dt; this.energy = Math.min(100, this.energy + dt * 6);
        if (this.drinkT > 0.6) { this.drinks++; this.drinkT = -1.5; A.hud.toast('Skimmed the river for a drink'); }
      }
      if (this.pos.y < gy + 0.5) {
        const hard = -fwd.y * this.speed > 2.5; this.pos.y = gy + 0.5; this.pitch = Math.max(this.pitch, 0.15);
        if (hard) { this.speed *= 0.5; this.energy = Math.max(0, this.energy - 4); A.hud.toast('Oof — too low!'); }
      }
      if (this.pos.y > gy + 160) { this.pos.y = gy + 160; this.pitch = Math.min(this.pitch, 0); }
      // buildings (detailed slice): bounce off walls below roof height
      for (const b of this.air) {
        if (this.pos.y > b.top || this.pos.x < b.x0 || this.pos.x > b.x1 || this.pos.z < b.z0 || this.pos.z > b.z1) continue;
        if (pip(this.pos.x, this.pos.z, b.poly)) { this.pos.copy(prev); this.yaw += Math.PI * 0.7; this.speed *= 0.4; this.energy = Math.max(0, this.energy - 6); A.hud.toast('Bumped into a building!'); break; }
      }
      // canopy: brushing through crowns slows you; flowering crowns let you land and feed
      const k0 = Math.floor(this.pos.x / 25), k1 = Math.floor(this.pos.z / 25);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of this.grid.get((k0 + i) + ',' + (k1 + j)) || []) {
        const cy = o.y + HT[o.t] * o.s * 0.74, R = RT[o.t] * o.s;
        if (Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < R * 0.8 && Math.abs(cy - this.pos.y) < R * 0.6) { this.speed *= (1 - dt * 1.2); }
      }
      for (const f of this.food) {
        if (f.visited) continue;
        if (this.pos.distanceTo(f.c) < f.R + 2.5) { this.state = 'feed'; this.feeding = f; this.feedT = 0; this.speed = 0;
          const d = this.pos.clone().sub(f.c).setY(0).normalize(); this.pos.set(f.c.x + d.x * f.R * 0.7, f.c.y - f.R * 0.15, f.c.z + d.z * f.R * 0.7); break; }
      }
      // stay over the park area
      const cx = 130, cz = 80; if (Math.hypot(this.pos.x - cx, this.pos.z - cz) > 1150) { const want = Math.atan2(-(cx - this.pos.x), -(cz - this.pos.z)); this.yaw += (((want - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * dt; }
      if (this.energy <= 0 && this.pos.y < gy + 1.2) return this.finish('tired');
      // dawn
      if (this.t > NIGHT_SECONDS * 0.82 && !this.warned) { this.warned = true; A.hud.toast('First light is coming — fly back to the camp!'); $('wildMsg').textContent = 'Return to the camp by the river (follow the arrow) and land in the trees.'; }
      if (this.t > NIGHT_SECONDS * 0.82 && Math.hypot(this.pos.x - CAMP.x, this.pos.z - CAMP.z) < CAMP.r && this.pos.y < gy + 30) return this.finish('home');
      if (this.t > NIGHT_SECONDS * 1.12) return this.finish('late');
    }
    if (this.state === 'roost') this.bat.rotation.set(Math.PI * 0.95, this.yaw, 0, 'YXZ');
    else if (this.state !== 'feed') this.bat.rotation.set(-this.pitch, this.yaw + Math.PI, -this.roll, 'YXZ');
    this.bat.position.copy(this.pos);
    this.updateFlock(dt);
    this.roost.count = Math.max(150, 900 - Math.round(this.launched * 4.3));
    if (this.campTalkT === undefined || (this.campTalkT -= dt) < 0) { this.campTalkT = 0.4 + Math.random() * 1.2; this.chatter(); }
    this.updateCamera(dt, input);
    this.updateHud();
  }
  overWater(x, z) { return this.app.data.F.river.some(r => pip(x, z, r)); }
  updateFlock(dt) {
    const H = this.app.H, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1.6, 1.6, 1.6);
    const out = this.t < NIGHT_SECONDS * 0.75;
    // emergence: bats leave in a stream from dusk; they come back before dawn
    if (out && this.t < 150 && this.launched < this.flock.length * 2) { this.spawnAcc = (this.spawnAcc || 0) + dt * 3; while (this.spawnAcc > 1) { this.spawnAcc--; this.spawn(true); } }
    if (!out && this.t < NIGHT_SECONDS * 1.1) { this.spawnAcc = (this.spawnAcc || 0) + dt * 1.6; while (this.spawnAcc > 1) { this.spawnAcc--; this.spawn(false); } }
    let n = 0;
    for (const b of this.flock) {
      if (!b.on) continue;
      const dx = b.dest.x - b.p.x, dz = b.dest.z - b.p.z, d = Math.hypot(dx, dz);
      const want = Math.atan2(-dx, -dz); b.yaw += (((want - b.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 0.8) + Math.sin(this.t * 0.7 + b.wob) * dt * 0.3;
      b.p.x += -Math.sin(b.yaw) * b.sp * dt; b.p.z += -Math.cos(b.yaw) * b.sp * dt;
      const ty = H(b.p.x, b.p.z) + (d < 60 && !b.out ? 14 : b.alt); b.p.y += (ty - b.p.y) * Math.min(1, dt * 0.6);
      if (d < 12) { b.on = false; continue; }
      e.set(0, b.yaw + Math.PI, Math.sin(this.t + b.wob) * 0.25, 'YXZ'); q.setFromEuler(e); m.compose(b.p, q, sc); this.flockMesh.setMatrixAt(n++, m);
    }
    this.flockMesh.count = n; this.flockMesh.instanceMatrix.needsUpdate = true;
  }
  spawn(out) {
    const b = this.flock.find(x => !x.on); if (!b) return; const r = this.rnd;
    b.on = true; b.out = out; b.sp = 6.5 + r() * 2.5; b.alt = 35 + r() * 45; b.wob = r() * 6;
    const brg = (100 + r() * 160) * Math.PI / 180, far = 1300;                 // towards feeding grounds to the S/SE/SW
    const ox = CAMP.x + (r() - 0.5) * 80, oz = CAMP.z + (r() - 0.5) * 80;
    if (out) { b.p.set(ox, this.app.H(ox, oz) + 15, oz); b.dest.set(CAMP.x + Math.sin(brg) * far, 0, CAMP.z - Math.cos(brg) * far); this.launched++; }
    else { b.p.set(CAMP.x + Math.sin(brg) * far, 60, CAMP.z - Math.cos(brg) * far); b.dest.set(ox, 0, oz); }
    b.yaw = Math.atan2(-(b.dest.x - b.p.x), -(b.dest.z - b.p.z));
  }
  chatter() {                     // squabbling chatter heard near the camp
    const A = this.app; if (!A.audio.ctx) return; const d = Math.hypot(this.pos.x - CAMP.x, this.pos.z - CAMP.z); if (d > 220) return;
    const v = 0.03 * (1 - d / 220), t = A.audio.ctx.currentTime + 0.02; A.audio.pan = Math.random() * 1.6 - 0.8;
    for (let i = 0; i < 2 + Math.random() * 4; i++) { const f = 2200 + Math.random() * 2600; A.audio.tone(f, f * (0.7 + Math.random() * 0.6), 0.05 + Math.random() * 0.08, t + i * 0.07, v, 'sawtooth'); }
  }
  updateCamera(dt, input) {
    const A = this.app, cam = A.camera;
    this.camYawOff = (this.camYawOff - input.lookX * 1.0) * (1 - Math.min(1, dt * 0.8)); this.camDist = Math.max(1.6, Math.min(14, this.camDist * input.zoom));
    const yaw = this.yaw + this.camYawOff; let back = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), dist = this.camDist;
    if (this.state === 'feed' && this.feeding) { back = this.pos.clone().sub(this.feeding.c).setY(0).normalize(); dist = Math.max(4.5, this.camDist); }   // view from outside the crown
    const want = this.pos.clone().addScaledVector(back, dist).add(new THREE.Vector3(0, dist * 0.32 + 0.25, 0));
    const gy = A.H(want.x, want.z) + 0.5; if (want.y < gy) want.y = gy;
    if (!this.camPos) this.camPos = want.clone(); else this.camPos.lerp(want, Math.min(1, dt * 5));
    cam.position.copy(this.camPos); const look = this.pos.clone().addScaledVector(back, this.state === 'feed' ? 0 : -2.5); look.y += 0.2; cam.lookAt(look);
  }
  updateHud() {
    $('wEnergy').style.width = this.energy.toFixed(0) + '%'; $('wEnergy').style.background = this.energy < 25 ? '#e2603c' : '';
    $('wNectar').textContent = this.nectar; $('wPoll').textContent = `${this.pollinated.size}/${GOAL}`;
    const left = Math.max(0, NIGHT_SECONDS * 0.82 - this.t);
    $('wClock').textContent = `${fmtSydneyTime(this.app.date)} · ${left > 0 ? Math.ceil(left / 60) + ' min to first light' : 'go home!'}`;
    const homeward = this.t > NIGHT_SECONDS * 0.82 || this.energy < 15;
    const tgt = homeward ? { x: CAMP.x, z: CAMP.z, label: 'Camp' } : (() => { const f = this.nearestFood(); return f ? { x: f.c.x, z: f.c.z, label: f.kind === 'fig' ? 'Figs' : 'Blossom' } : { x: CAMP.x, z: CAMP.z, label: 'Camp' }; })();
    const dx = tgt.x - this.pos.x, dz = tgt.z - this.pos.z, brg = Math.atan2(-dx, -dz) - this.yaw;
    $('wArrow').style.transform = `rotate(${-brg}rad)`; $('wTarget').textContent = `${tgt.label} ${Math.round(Math.hypot(dx, dz))} m`;
    const gy = this.app.H(this.pos.x, this.pos.z);
    $('wAlt').textContent = `${Math.max(0, Math.round(this.pos.y - gy))} m up · ${Math.round(this.speed * 3.6)} km/h`;
  }
  drawMap(g, P, dpr) {
    for (const f of this.food) { const [x, z] = P(f.c.x, f.c.z); g.beginPath(); g.arc(x, z, 3 * dpr, 0, 6.283); g.fillStyle = f.visited ? 'rgba(120,110,80,.7)' : (f.kind === 'fig' ? '#c9643a' : '#fff3b0'); g.fill(); }
    const [cx, cz] = P(CAMP.x, CAMP.z); g.beginPath(); g.arc(cx, cz, 6 * dpr, 0, 6.283); g.strokeStyle = '#2a1d18'; g.lineWidth = 2 * dpr; g.stroke();
  }
  finish(reason) {
    this.over = true; this.state = 'done'; const km = (this.dist / 1000).toFixed(2), p = this.pollinated.size;
    const title = reason === 'home' ? (p >= GOAL ? 'A great night’s foraging!' : 'Home safe at the camp') : reason === 'late' ? 'Caught out by the daylight' : 'Too tired to keep flying';
    let best = {}; try { best = JSON.parse(localStorage.getItem('ppark-v3-wild') || '{}'); } catch { }
    const score = p * 100 + this.nectar * 10 + this.drinks * 5 + (reason === 'home' ? 200 : 0);
    const isBest = !best.score || score > best.score; if (isBest) try { localStorage.setItem('ppark-v3-wild', JSON.stringify({ score, p, km, when: Date.now() })); } catch { }
    $('wildEndBody').innerHTML = `<h2>${title}</h2><div class="wstats"><div><b>${p}</b>gums pollinated</div><div><b>${this.nectar}</b>feeds</div><div><b>${km} km</b>flown</div><div><b>${this.drinks}</b>river drinks</div></div>
      <p class="wscore">Score ${score}${isBest ? ' · new best!' : ` · best ${best.score}`}</p>
      <p>Real grey-headed flying-foxes can fly tens of kilometres in a night to reach flowering trees. Carrying pollen between gums the way you just did makes them keystone pollinators for Australia’s eucalypt forests. The Parramatta Park camp is protected because the species is listed as vulnerable.</p>`;
    $('wildEnd').classList.add('on');
  }
}
