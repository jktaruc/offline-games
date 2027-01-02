import {foxSight} from './fox-light.js?v=962e692c3f';
import { bearingPan } from './sound.js?v=962e692c3f';
// Ambient wildlife at reduced fidelity.
//   Camp: grey-headed flying-foxes hanging from real branch undersides in the riverside camp (one instanced mesh).
//         At dusk and at night part of the colony streams out over the park (instanced flapping silhouettes).
//   Flock: a few AI sulphur-crested cockatoos. They use the same Animal controller and movement components as the
//          player (BranchMotor, FlightMotor, ApproachMotor). In the home range each bird runs its own utility AI
//          (utility.js: needs, personality, threats, weather); stories steer the whole flock with modes (forage, follow,
//          roost). They update less often when far from the camera and are hidden beyond 250 m.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Animal } from './movement.js?v=962e692c3f';
import { newBrain, choose, tickNeeds, flightDistance } from './utility.js?v=962e692c3f';
import { flockTick } from './perf.js?v=962e692c3f';

import { campLayout, roostDetail } from './ronin-wildlife/roost.js?v=962e692c3f';

export const CAMP = { x: 372, z: -472, r: 80 };       // riverside camp, north-east corner of the park (approximate centre)

export class Camp {
  constructor(env, scene, maxBats = 700) {
    this.env = env; let seed = 7; const rnd = this.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // hang the colony from branch undersides of the camp trees
    const sites = []; for (const ti of env.branches.treesNear(CAMP.x, CAMP.z, CAMP.r)) { const n = env.branches.local[env.trees[ti].t].length; for (let i = 0; i < n; i++) { const s = env.branches.site(ti, i); if (s && s.height > 3) sites.push(s); } }
    this.sites = sites;
    // Tapered, wrapped wings and a grey head beneath a rust collar. Colour
    // rings keep the entire camp in one instanced draw.
    const profile = [[0,-.32,0x302222],[.034,-.29,0x8f8076],[.04,-.26,0x938077],
      [.047,-.23,0xba6333],[.062,-.21,0x44302a],[.053,-.085,0x31272a],[.018,0,0x443534]];
    const geo = new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),8);
    const colours = [];
    for (let i=0; i<geo.attributes.position.count; i++) {
      const c = new THREE.Color(profile[i % profile.length][2]);
      colours.push(c.r,c.g,c.b);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
    const mat = new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.94});
    const N = Math.min(maxBats, sites.length * 6); this.roost = new THREE.InstancedMesh(geo, mat, Math.max(1, N)); this.roost.castShadow = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    this.taken = new Set();
    // spread the colony over the camp, denser towards its centre (2–4 bats share a busy branch, as in a real camp)
    const w = sites.map(o => Math.exp(-Math.hypot(o.bottom.x - CAMP.x, o.bottom.z - CAMP.z) / 35) * (o.height > 4 ? 1 : 0.2)), W = w.reduce((x, y) => x + y, 0);
    const pickSite = () => { let r = rnd() * W; for (let i = 0; i < sites.length; i++) { r -= w[i]; if (r <= 0) return sites[i]; } return sites[sites.length - 1]; };
    const locate=campLayout(env.branches,sites), up=new THREE.Vector3(0,1,0);
    let placed = 0;
    for (let i = 0; i < N; i++) {
      const s = locate(p, pickSite(), (rnd() - .5) * 1.2);
      // Keep the fly-out sequence stable even on a sparse tree without
      // enough space for every sleeper. Never draw an unplaced instance.
      const turn = rnd() < .5 ? 0 : Math.PI, size = .85 + rnd() * .3;
      if (!s) continue;
      q.setFromAxisAngle(up, Math.atan2(-s.dir.z, s.dir.x) + turn);
      sc.setScalar(size);
      m.compose(p,q,sc);
      this.roost.setMatrixAt(placed++, m);
    }
    this.N = this.roost.count = placed; scene.add(this.roost);
    this.detail = roostDetail(scene, this.roost, placed, maxBats <= 160 ? 4 : 10);
    // fly-out stream
    // Hand-wing outline with a distinct thumb, scalloped interdigital
    // margins and free legs. Positive Z faces along the stream.
    const P = [];
    for (const side of [-1, 1]) {
      const edge = [[0,.167],[.034,.104],[.158,.076],[.252,.14],[.264,.113],
        [.525,.014],[.442,-.009],[.399,-.066],[.322,-.049],[.233,-.114],
        [.129,-.084],[.044,-.159],[0,-.134],[0,.167]];
      for (let i = 1; i < edge.length; i++) {
        const [x,z] = edge[i-1], [u,v] = edge[i];
        P.push(side*.034,.017,.022, side*x,0,z, side*u,0,v);
      }
    }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.computeVertexNormals();
    const fm = new THREE.MeshBasicMaterial({ color: 0x15110f, side: THREE.DoubleSide }); this.uT = { value: 0 };
    // The cool edge moves with the tip of each departing wing.
    fm.onBeforeCompile = shader => {
      shader.uniforms.uT=this.uT;
      shader.uniforms.foxSight=foxSight;
      shader.vertexShader='uniform float uT; varying float tipLight;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
        float ph=instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.21;
        float span=abs(position.x), beat=uT*17.+ph, tip=smoothstep(.18,.5,span);
        tipLight=tip*(.68+.32*sin(beat));
        transformed.y+=sin(beat-tip*.54)*span*.68;
        transformed.z-=tip*.055*max(0.,cos(beat));`);
      shader.fragmentShader='uniform float foxSight; varying float tipLight;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>', 'outgoingLight+=foxSight*vec3(.056,.091,.134)*tipLight;\n#include <opaque_fragment>');
    };
    fm.customProgramCacheKey = () => 'twe-flock-rim';
    this.flyM = new THREE.InstancedMesh(fg, fm, 120); this.flyM.frustumCulled = false; this.flyM.count = 0; scene.add(this.flyM);
    this.fly = Array.from({ length: 120 }, () => ({ on: false, p: new THREE.Vector3(), d: new THREE.Vector3(), yaw: 0, sp: 7, alt: 40 }));
    this.transform={m:new THREE.Matrix4(),q:new THREE.Quaternion(),e:new THREE.Euler(),sc:new THREE.Vector3(1.6,1.6,1.6)};
    this.active = 0; this.t = 0; this.acc = 0;
  }
  // where an outgoing bat heads: most follow the scent of trees in flower (so the stream's direction moves when
  // flowering moves, for example after a storm); the rest spread out over the suburbs
  bearingTarget(b, food) {
    const rnd = this.rnd;
    if (food && food.length && rnd() < 0.65) { const n = food[Math.floor(rnd() * food.length)]; b.d.set(n.x + (rnd() - 0.5) * 30, 0, n.z + (rnd() - 0.5) * 30); b.food = true; return; }
    const brg = (90 + rnd() * 200) * Math.PI / 180; b.d.set(CAMP.x + Math.sin(brg) * (300 + rnd() * 900), 0, CAMP.z - Math.cos(brg) * (300 + rnd() * 900)); b.food = false;
  }
  // mean heading (radians, atan2(dx, -dz) from the camp) of bats flying out to food: tests read how the route moves
  heading() { let sx = 0, sz = 0, n = 0; for (const b of this.fly) if (b.on && b.food && !b.circle) { sx += b.d.x - CAMP.x; sz += b.d.z - CAMP.z; n++; } return n ? { brg: Math.atan2(sx, -sz), n } : null; }
  // night: 0 day … 1 night. At dusk and night some of the colony is out flying.
  // opts: { storm 0..1 (a storm holds most of the colony in the camp), food [{x,z}] (trees in flower),
  //         threat (something disturbing the camp in daylight), hot 0..1 and dip {x,z,y}: on a very hot day a few bats
  //         fly down to the river to belly-dip and drink in daylight, a sign of heat stress, then return }
  update(dt, night, focus, voices, opts = {}) {
    this.t += dt; this.uT.value += dt; const env = this.env, H = env.H, rnd = this.rnd, storm = opts.storm || 0;
    this.roost.visible = Math.hypot(focus.x - CAMP.x, focus.z - CAMP.z) < 420;   // Phase 9: from further away the roosting bats are below a pixel (350–700 of them, 112 triangles each)
    const want = night > 0.5 ? Math.round(110 * (1 - 0.85 * storm)) : 0;
    if (this.active - (this.circling || 0) < want && (this.acc += dt * 6) > 1) { this.acc = 0; const b = this.fly.find(f => !f.on); if (b) { b.on = true; this.active++;
      const ox = CAMP.x + (rnd() - 0.5) * 80, oz = CAMP.z + (rnd() - 0.5) * 80;
      b.p.set(ox, H(ox, oz) + 18, oz); this.bearingTarget(b, opts.food); b.sp = 6.2 + rnd() * 2; b.alt = 25 + rnd() * 50; b.circle = false;
      b.dip = null; b.yaw = Math.atan2(-(b.d.x - b.p.x), -(b.d.z - b.p.z)); } }
    // A small group flies from the exposed side of camp to a real shaded tree.
    // These use the same fly-out pool as the river dips, with no extra models.
    const shade=night<.5 && storm<.5 ? opts.refuge : null;
    if(shade && this.coolTree!==shade) {
      this.coolTree=shade;
      let moved=0;
      for(const b of this.fly) {
        if(b.on) continue;
        const theta=moved*2.4, x=CAMP.x+Math.cos(theta)*18,z=CAMP.z+Math.sin(theta)*18;
        b.on=b.dipper=true;b.circle=b.food=false;b.dip=null;
        b.p.set(x,H(x,z)+15+moved*.6,z);b.d.copy(shade);
        b.yaw=Math.atan2(x-shade.x,z-shade.z);
        b.sp=5+moved*.25;b.alt=12+(moved%4);
        this.active++;this.circling=(this.circling||0)+1;
        if(++moved>=8) break;
      }
    }
    if(!opts.refuge) this.coolTree=null;
    // heat: daytime drinking trips to the river and straight back
    this.dipCool = (this.dipCool || 0) - dt;
    if (night < 0.5 && opts.dip && (opts.hot || 0) > 0.7 && this.dipCool < 0) { this.dipCool = 14 + rnd() * 14; const b = this.fly.find(f => !f.on); if (b) { b.on = true; this.active++; this.circling = (this.circling || 0) + 1; b.dipper = true;
      const ox = CAMP.x + (rnd() - 0.5) * 60, oz = CAMP.z + (rnd() - 0.5) * 60; b.p.set(ox, H(ox, oz) + 16, oz); b.circle = false; b.food = false; b.sp = 6 + rnd(); b.alt = 20;
      b.dip = { x: opts.dip.x + (rnd() - 0.5) * 16, z: opts.dip.z + (rnd() - 0.5) * 16, y: opts.dip.y }; b.d.set((shade?.x??CAMP.x) + (rnd() - 0.5) * 30, 0, (shade?.z??CAMP.z) + (rnd() - 0.5) * 30); b.yaw = Math.atan2(-(b.dip.x - b.p.x), -(b.dip.z - b.p.z)); } }
    // daytime disturbance (a dog, a crew's saw, a crowd under the trees): part of the camp lifts, circles and resettles
    this.liftCool = (this.liftCool || 0) - dt;
    if (night < 0.5 && opts.threat && this.liftCool < 0) { this.liftCool = 90; const n = 10 + Math.floor(rnd() * 16); let k = 0;
      for (const b of this.fly) { if (k >= n) break; if (b.on) continue; b.on = true; this.active++; k++; const a = rnd() * 6.28, ox = CAMP.x + Math.cos(a) * 30, oz = CAMP.z + Math.sin(a) * 30;
        b.p.set(ox, H(ox, oz) + 16, oz); b.circle = true; b.life = 30 + rnd() * 25; b.ang = a; b.sp = 5.5 + rnd() * 1.5; b.alt = 22 + rnd() * 18; b.dip = null; b.food = false; b.d.set(CAMP.x, 0, CAMP.z); b.yaw = rnd() * 6.28; }
      this.circling = (this.circling || 0) + k; this.lifts = (this.lifts || 0) + 1; this.onEvent?.({ type: 'campLift', n: k, kind: opts.threat.kind }); }
    const {m,q,e,sc}=this.transform; let n = 0;
    for (const b of this.fly) { if (!b.on) continue;
      if (b.circle) {                                                              // circling over the camp, then back in
        b.life -= dt; b.ang += dt * b.sp / 55; b.d.set(CAMP.x + Math.cos(b.ang) * 55, 0, CAMP.z + Math.sin(b.ang) * 55);
        if (b.life < 0) { b.on = false; b.circle = false; this.active--; this.circling--; continue; }
      }
      const to = b.dip || b.d, dx = to.x - b.p.x, dz = to.z - b.p.z, d = Math.hypot(dx, dz);
      if (b.dip && d < 6) { b.dip = null; this.dips = (this.dips || 0) + 1; voices?.splash?.(); }
      else if (!b.circle && d < 20) { if (b.dipper && !b.dip) { b.on = false; b.dipper = false; this.active--; this.circling--; continue; } if (night > 0.5) { if (rnd() < 0.5 && opts.food?.length) this.bearingTarget(b, opts.food); else { const brg = rnd() * 6.28; b.d.set(CAMP.x + Math.sin(brg) * (200 + rnd() * 900), 0, CAMP.z - Math.cos(brg) * (200 + rnd() * 900)); b.food = false; } } else { b.on = false; this.active--; continue; } }
      const want2 = Math.atan2(-dx, -dz); b.yaw += Math.atan2(Math.sin(want2 - b.yaw), Math.cos(want2 - b.yaw)) * Math.min(1, dt * (b.circle ? 1.5 : 0.7));
      const alt = b.dip ? (d < 60 ? Math.max(0.4, d * 0.05) : b.alt) : b.alt, ground = b.dip && d < 60 ? b.dip.y : H(b.p.x, b.p.z);
      b.p.x += -Math.sin(b.yaw) * b.sp * dt; b.p.z += -Math.cos(b.yaw) * b.sp * dt; b.p.y += (ground + alt - b.p.y) * Math.min(1, dt * (b.dip ? 1.2 : 0.5));
      e.set(0, b.yaw + Math.PI, Math.sin(this.t + b.alt) * 0.25, 'YXZ'); q.setFromEuler(e); m.compose(b.p, q, sc); this.flyM.setMatrixAt(n++, m); }
    this.flyM.count=n;
    if(n){
      this.flyM.instanceMatrix.clearUpdateRanges();
      this.flyM.instanceMatrix.addUpdateRange(0,n*16);
      this.flyM.instanceMatrix.needsUpdate=true;
    }
    this.detail.update(focus, Math.max(0, this.N - Math.round(this.active * 2.5)), this.t);
    // camp chatter when the listener is close
    const dc = Math.hypot(focus.x - CAMP.x, focus.z - CAMP.z);
    if (voices && dc < 200 && (this.chat = (this.chat ?? 0) - dt) < 0) {
      this.chat = 9 + rnd()*7;
      voices.colony?.(bearingPan(voices.amb.g,CAMP,focus), (1-dc/200)**1.3);
    }
  }
}

export class Flock {
  // modes: 'wander' (home range: each bird decides for itself), 'forage' (a story's feeding patch), 'follow' (the player
  // has joined), 'roost' (sunset). Threats from the world (eco.threats) flush birds in every mode.
  constructor(env, scene, species, count, home, seed = 1) {
    this.env = env; this.home = home; this.birds = []; this.mode = 'wander'; this.res = null; this.roostTree = null; this.eco = null;
    this.known = new Set(); this.events = []; this.onEvent = null; this.seed = seed; this.t = 0;
    for (let i = 0; i < count; i++) {
      const a = new Animal(species, env, { ai: true, detail: 0.5 }); scene.add(a.model.root);
      const s = env.branches.nearest(new THREE.Vector3(home.x + (Math.random() - 0.5) * 40, home.y || 12, home.z + (Math.random() - 0.5) * 40), Math.random() * 6, 45, 'top', 0.02);
      if (s) a.placeOnSite(s); else a.placeOnGround(home.x + i * 2, home.z, 0);
      a.brain = { rest: 3 + Math.random() * 12, target: null, ground: null, retarget: 0, u: newBrain(i, seed), node: null }; this.birds.push(a);
    }
    this.I = { x: 0, y: 0, flap: false, ascend: false, descend: false, lookX: 0, lookY: 0, zoom: 1 }; this.frame = 0;
    // communal roost: the tallest big gum within reach of the home range (another tall gum if a crew has fenced it off)
    this.roostHome = this.tallestGum(home, null); this.roostTree = this.roostHome;
  }
  tallestGum(home, closed) { let best = -1, bh = 0; for (const ti of this.env.branches.treesNear(home.x, home.z, 320)) { if (closed && closed.has(ti)) continue; const t = this.env.trees[ti]; if (t.t === 0 && t.s > bh && this.env.branches.local[0].length) { bh = t.s; best = ti; } } return best >= 0 ? best : null; }
  roostFor() {
    const closed = this.env.branches.closed;
    if (this.roostHome !== null && !(closed && closed.has(this.roostHome))) return this.roostHome;
    const alt = this.tallestGum(this.home, closed); if (alt !== this.roostTree) this.emit('roostMoved', { from: this.roostHome, to: alt }); return alt;
  }
  emit(type, data = {}) { const e = { type, t: this.t, ...data }; this.events.push(e); if (this.events.length > 60) this.events.shift(); this.onEvent?.(e); }
  reset(home) { this.home = { ...home }; this.mode = 'wander'; this.known.clear(); this.roostTree = this.roostFor();
    for (const a of this.birds) { const s = this.env.branches.nearest(new THREE.Vector3(home.x + (Math.random() - 0.5) * 40, 14, home.z + (Math.random() - 0.5) * 40), 0, 50, 'top', 0.02); if (s) a.placeOnSite(s); a.brain.rest = 2 + Math.random() * 8; a.brain.target = null; a.brain.ground = null; a.brain.node = null; } }
  // forage: the whole flock feeds on one lawn patch (the player keeps lookout); alarm: everyone flies up into the trees
  forageAt(n) { this.mode = 'forage'; this.patch = n; this.birds.forEach((a, i) => { a.brain.rest = i * 0.8; a.brain.target = null; }); }
  alarm() { this.mode = this.joinedOnce ? 'follow' : 'wander'; this.birds.forEach(a => { if (a.state === 'ground' || a.state === 'perch') { a.brain.rest = 0; a.brain.flush = true; } }); }
  join() { this.joinedOnce = true; this.mode = 'follow'; for (const a of this.birds) a.brain.rest = Math.min(a.brain.rest, 1 + Math.random() * 3); }
  roost() { if (this.mode === 'roost') return; this.roostTree = this.roostFor(); if (this.roostTree === null) return; this.mode = 'roost'; this.birds.forEach((a, i) => { a.brain.rest = i * 1.5; a.brain.target = null; }); }
  centre(skip, list = this.birds) { const c = { x: 0, z: 0 }; let n = 0; for (const a of list) { if (a === skip) continue; c.x += a.pos.x; c.z += a.pos.z; n++; } if (!n) return { x: this.home.x, z: this.home.z }; c.x /= n; c.z /= n; return c; }
  roostPos() { if (this.roostTree === null) return null; const t = this.env.trees[this.roostTree]; return { x: t.x, z: t.z }; }
  nearPlayer(p, r) { return this.birds.filter(a => (a.state === 'perch' || a.state === 'ground') && a.pos.distanceTo(p.pos) < r).length; }
  debug() { return this.birds.map(a => ({ state: a.state, action: a.brain.u.action, needs: { ...a.brain.u.needs }, pers: { ...a.brain.u.pers }, scores: { ...a.brain.u.scores }, node: a.brain.node?.id || null, x: +a.pos.x.toFixed(1), z: +a.pos.z.toFixed(1), tree: a.site?.tree ?? null })); }
  groundAt(n, r0 = 0, r1 = 0.8) { const r = n.r * (r0 + Math.random() * (r1 - r0)), ang = Math.random() * 6.283, v = new THREE.Vector3(n.x + Math.cos(ang) * r, 0, n.z + Math.sin(ang) * r); v.y = this.env.floor(v.x, v.z); return v; }
  // food the flock knows about: lawns and gum nuts near home to begin with; exploring birds find more
  learnHome() { if (!this.res || this.known.size) return; for (const n of this.res.nodes) if ((n.kind === 'lawn' || n.kind === 'gumnut') && Math.hypot(n.x - this.home.x, n.z - this.home.z) < 170) this.known.add(n.id); }
  discover(a, range = 40) {
    if (!this.res) return; for (const n of this.res.nodes) { if (!['lawn', 'gumnut', 'scraps'].includes(n.kind) || n.uses <= 0 || this.known.has(n.id)) continue;
      if (Math.hypot(n.x - a.pos.x, n.z - a.pos.z) < range) { this.known.add(n.id); this.emit('discover', { node: n.id, kind: n.kind, x: n.x, z: n.z, bird: this.birds.indexOf(a) }); } }
  }
  knownFood(kinds) { return this.res ? this.res.nodes.filter(n => kinds.includes(n.kind) && n.uses > 0 && !this.avoidPatch?.(n) && this.known.has(n.id) && Math.hypot(n.x - this.home.x, n.z - this.home.z) < 300) : []; }
  pick(a, player) {
    const env = this.env, B = a.brain; B.ground = null;
    if (this.mode === 'forage' && this.patch) { B.ground = this.groundAt(this.patch); return null; }
    if (this.mode === 'roost') { const sib = env.branches.siblings({ tree: this.roostTree, id: -1 }).filter(s => s.height > 5 && s.r > 0.015); return sib.length ? sib[Math.floor(Math.random() * sib.length)] : null; }
    if (this.mode === 'follow' && player) {
      const p = player.pos, ahead = player.state === 'fly' ? { x: p.x - Math.sin(player.yaw) * 30, z: p.z - Math.cos(player.yaw) * 30 } : { x: p.x, z: p.z };
      if (player.state === 'ground' && this.res && Math.random() < 0.6 && this.birds.some(b => b !== a && b.state === 'perch')) { B.ground = new THREE.Vector3(p.x + (Math.random() - 0.5) * 6, 0, p.z + (Math.random() - 0.5) * 6); B.ground.y = env.floor(B.ground.x, B.ground.z); return null; }
      return env.branches.nearest(new THREE.Vector3(ahead.x + (Math.random() - 0.5) * 16, p.y + 4, ahead.z + (Math.random() - 0.5) * 16), Math.random() * 6, 30, 'top', 0.02, a.site?.id);
    }
    return env.branches.nearest(new THREE.Vector3(this.home.x + (Math.random() - 0.5) * 80, 15, this.home.z + (Math.random() - 0.5) * 80), Math.random() * 6, 40, 'top', 0.02, a.site?.id);
  }
  // the situation one bird sees (utility.js scores it)
  context(a, opts) {
    const eco = this.eco, others = this.birds.filter(b => b !== a), c = this.centre(a);
    const foragers = others.filter(b => b.state === 'ground' && b.brain.foraging), perched = others.filter(b => b.state === 'perch' && (b.site?.height || 0) > 4);
    const fc = foragers.length ? this.centre(null, foragers) : null;
    const scraps = this.knownFood(['scraps'])[0] || null;
    const dog = eco ? eco.threatNear(c, 3, ['dog']) : null;
    return {
      threat: null, storm: eco ? eco.weather.storm : 0, heat: eco ? eco.heat : 0,
      sheltered: eco ? eco.sheltered(a) : true, shaded: eco ? eco.shaded(a) : true,
      feeding: opts.feeding ?? true, lookout: perched.some(b => b.pos.distanceTo(a.pos) < 80),
      foragersUnwatched: foragers.length > 0 && !perched.some(b => fc && Math.hypot(b.pos.x - fc.x, b.pos.z - fc.z) < 50),
      picnic: !!scraps, scraps, dogNear: !!dog, distFlock: others.length ? Math.hypot(a.pos.x - c.x, a.pos.z - c.z) : 0, night: !!opts.night, foragers, fc,
    };
  }
  // carry out one utility decision: returns true if the bird takes off
  decide(a, opts) {
    const env = this.env, B = a.brain, U = B.u, ctx = this.context(a, opts), act = choose(U, ctx), R = Math.random;
    const prev = a.state === 'ground' ? B.node : null, wasDrinking = B.drinking;
    B.target = null; B.ground = null; B.node = null; B.exploring = false; B.drinking = false; let dwell = 8 + R() * 8;
    const stay = t => { B.rest = t; return false; };
    // already where this choice would take it (feeding on the same patch, still at the water): carry on
    if (prev && ((act === 'forage' && prev.kind !== 'scraps' && prev.kind !== 'water') || (act === 'scavenge' && prev.kind === 'scraps') || (act === 'drink' && prev.kind === 'water'))) { B.node = prev; B.drinking = wasDrinking; return stay(act === 'drink' ? 4 : 8 + R() * 8); }
    if (act === 'rest') return stay(8 + R() * 8);
    if (act === 'shelter' || act === 'shade') {
      if (ctx[act === 'shelter' ? 'sheltered' : 'shaded'] && a.state === 'perch') return stay(15 + R() * 15);
      B.target = this.eco?.shelterSite(a.pos, 80, act === 'shade') || env.branches.nearest(new THREE.Vector3(a.pos.x, a.pos.y + 6, a.pos.z), a.yaw, 50, 'top', 0.02, a.site?.id); dwell = 20 + R() * 15;
    } else if (act === 'drink') {
      const n = this.res?.nearest(a.pos, 'cockatoo', n => n.kind === 'water'); if (!n) return stay(5); B.ground = this.groundAt(n, 0, 0.5); B.node = n; B.drinking = true; dwell = 4 + R() * 3;
    } else if (act === 'forage') {
      const list = this.knownFood(['lawn', 'gumnut']); if (!list.length) return stay(4);
      // join flockmates already feeding somewhere; otherwise the nearest known patch (with a little variety)
      let best = null, bs = 1e9; for (const n of list) { const sc = Math.hypot(n.x - a.pos.x, n.z - a.pos.z) + R() * 30 - (this.birds.some(b => b !== a && b.brain.node === n) ? 60 : 0) + (this.eco?.threatNear(n, 1.2) ? 200 : 0); if (sc < bs) { bs = sc; best = n; } }
      B.ground = this.groundAt(best); B.node = best; dwell = 10 + R() * 12;
    } else if (act === 'scavenge') {
      const n = ctx.scraps; B.ground = this.groundAt({ x: n.x, z: n.z, r: 1 }, 2.6, 3.4); B.node = n; dwell = 6 + R() * 5;
    } else if (act === 'lookout') {
      const fc = ctx.fc; if (!fc) return stay(5);
      if (a.state === 'perch' && (a.site?.height || 0) > 5 && Math.hypot(a.pos.x - fc.x, a.pos.z - fc.z) < 50) return stay(10 + R() * 8);
      B.target = env.branches.nearest(new THREE.Vector3(fc.x, env.H(fc.x, fc.z) + 12, fc.z), R() * 6, 45, 'top', 0.02, a.site?.id); dwell = 12 + R() * 8;
    } else if (act === 'regroup') {
      const c = this.centre(a); B.target = env.branches.nearest(new THREE.Vector3(c.x, env.H(c.x, c.z) + 12, c.z), R() * 6, 40, 'top', 0.02, a.site?.id);
    } else if (act === 'explore') {
      // investigate something new (a picnic nobody has checked yet), else another tree in the home range
      const fresh = this.res?.nodes.find(n => n.kind === 'scraps' && n.uses > 0 && !this.known.has(n.id) && Math.hypot(n.x - this.home.x, n.z - this.home.z) < 220);
      const ang = R() * 6.283, r = 50 + R() * 100, p = fresh ? { x: fresh.x, z: fresh.z } : { x: this.home.x + Math.cos(ang) * r, z: this.home.z + Math.sin(ang) * r };
      B.target = env.branches.nearest(new THREE.Vector3(p.x, env.H(p.x, p.z) + 12, p.z), R() * 6, 45, 'top', 0.02, a.site?.id); B.exploring = true; dwell = 6 + R() * 6;
    }
    if (!B.target && !B.ground) return stay(4);
    B.foraging = false; B.dwell = dwell; return true;
  }
  // fly up and away from a threat; ground birds close by go too (the flock's alarm spreads)
  flee(a, th, voices, dc) {
    const env = this.env, B = a.brain, dx = a.pos.x - th.x, dz = a.pos.z - th.z, d = Math.hypot(dx, dz) || 1;
    B.target = env.branches.nearest(new THREE.Vector3(a.pos.x + dx / d * 24, a.pos.y + 10, a.pos.z + dz / d * 24), Math.atan2(-dx, -dz), 45, 'top', 0.02, a.site?.id) || env.branches.nearest(new THREE.Vector3(a.pos.x, a.pos.y + 10, a.pos.z), 0, 40, 'top', 0.02);
    B.ground = null; B.foraging = false; B.node = null; B.u.action = 'flee';
    if (!B.target) return false;
    a.act('takeoff'); B.rest = 6 + Math.random() * 6; B.dwell = 0; B.retarget = 4;
    if (voices && dc < 90) { a.call = 1; voices.screech(voices.amb ? bearingPan(voices.amb.g,a.pos) : 0, 0.6 * (1 - dc / 90),'signal'); voices.cue?.('alarm', '[Cockatoos screech an alarm]', 12); }
    for (const b of this.birds) if (b !== a && b.state === 'ground' && b.pos.distanceTo(a.pos) < 30 && !b.brain.flush) { b.brain.flush = true; b.brain.flushFrom = th; }
    if (!this._lastFlush || this.t - this._lastFlush > 5) { this._lastFlush = this.t; this.emit('flush', { kind: th.kind, x: a.pos.x, z: a.pos.z }); }
    return true;
  }
  update(dt, cam, player, opts, voices) {
    this.frame++; this.t += dt; const env = this.env, eco = this.eco; this.learnHome();
    if (this.mode === 'wander' && player && player.species.id === 'cockatoo') { const d = Math.hypot(player.pos.x - this.home.x, player.pos.z - this.home.z); if (d < 120) { this.home.x += (player.pos.x - this.home.x) * dt * 0.05; this.home.z += (player.pos.z - this.home.z) * dt * 0.05; } }
    // a picnic close enough to see is noticed; closed trees send roosting birds elsewhere
    if (this.res && (this.frame % 30) === 0) { for (const n of this.res.nodes) if (n.kind === 'scraps' && n.uses > 0 && !this.known.has(n.id) && this.birds.some(b => Math.hypot(b.pos.x - n.x, b.pos.z - n.z) < 60)) { this.known.add(n.id); this.emit('discover', { node: n.id, kind: n.kind, x: n.x, z: n.z }); }
      if (this.mode === 'roost' && env.branches.closed?.has(this.roostTree)) { this.roostTree = this.roostFor(); this.birds.forEach(b => { b.brain.rest = 0; b.brain.target = null; }); } }
    const storm = eco ? eco.weather.storm : 0;
    this.birds.forEach((a, i) => {
      if (a.parked) { a.model.root.visible = false; return; }   // Sandbox: a quiet park
      const dc = a.pos.distanceTo(cam.position);
      // Keep the whole flock responsive nearby and during guided flight.
      // Integrate the actual elapsed time across staggered distant ticks.
      const step = dc>120 ? 4 : dc>75 && this.mode==='wander' && a.state==='perch' ? 2 : 1;
      a.flockElapsed=(a.flockElapsed||0)+dt;
      if (!flockTick(a, dc, 250, step, this.frame + i, dt)) return;
      const sdt=a.flockElapsed; a.flockElapsed=0;
      const B = a.brain, U = B.u, I = this.I; I.x = I.y = 0; I.flap = false;
      a.feedAnim = a.state === 'ground' && B.foraging ? 1 : 0;
      tickNeeds(U, sdt, a.state, a.state === 'ground' && B.foraging ? (B.drinking ? 'drinking' : 'feeding') : null, eco ? eco.heat : 0);
      if (a.state === 'perch' && B.exploring) { B.exploring = false; this.discover(a); }
      if (a.state === 'perch' || a.state === 'ground') {
        B.rest -= sdt;
        const scared = player && player !== a && player.pos.distanceTo(a.pos) < (player.species.id === 'cockatoo' ? (this.mode === 'follow' ? 0.6 : 1.2) : 2.5);
        // the world's threats, judged by this bird's own flight distance (bold birds let things come closer; scavengers more so)
        let threat = null;
        if (eco) { const th = eco.threatNear(a.pos, 1.4); if (th) { let fd = flightDistance(U, th, a.state === 'perch'); if (th.kind === 'crowd' && B.node?.kind === 'scraps') fd -= 5.5; if (th.d < fd) threat = th; } }
        else if (a.state === 'ground' && opts.people && opts.people.some(p => Math.hypot(p.pos.x - a.pos.x, p.pos.z - a.pos.z) < 7)) threat = { kind: 'person', x: a.pos.x + 1, z: a.pos.z };
        if (Math.random() < sdt * 0.04 && voices && dc < 70) { a.call = 1; voices.screech(voices.amb ? bearingPan(voices.amb.g,a.pos,cam.position) : 0, 0.5 * (1 - dc / 70)); }
        const settled = this.mode === 'roost' && a.state === 'perch' && a.site?.tree === this.roostTree;
        if (this.mode === 'forage' && a.state === 'ground' && B.foraging && !B.flush && !threat) B.rest = Math.max(B.rest, 2);
        // a storm or a hot afternoon makes an exposed bird reconsider soon
        if (this.mode === 'wander' && eco && !opts.night && B.rest > 1.5 && ((storm > 0.3 && U.action !== 'shelter' && !eco.sheltered(a)) || (eco.heat > 0.6 && U.action !== 'shade' && !eco.shaded(a)))) B.rest = 0.5 + i * 0.4;
        if (B.flush || threat) { const from = threat || B.flushFrom || { x: a.pos.x, z: a.pos.z - 1, kind: 'alarm' }; B.flush = false; B.flushFrom = null; B.rest = 0; if (!this.flee(a, from, threat ? voices : null, dc)) B.rest = 2; }
        else if (((B.rest <= 0 && !opts.night) || scared || (this.mode === 'roost' && !settled && B.rest <= 0)) && !(opts.night && settled)) {
          if (this.mode === 'wander' && this.res && !scared) { if (this.decide(a, opts)) { a.act('takeoff'); B.rest = B.dwell; B.retarget = 4; } }
          else {
            B.target = this.pick(a, player); B.foraging = false; B.drinking = false; B.node = null;
            if (B.target || B.ground) { a.act('takeoff'); B.rest = (this.mode === 'follow' ? 4 : 8) + Math.random() * 14; B.retarget = 4; }
            else B.rest = 3;
          }
        }
      } else if (a.state === 'fly') {
        B.retarget -= sdt;
        if (this.mode === 'follow' && B.retarget < 0 && player && player.state === 'fly') { B.target = this.pick(a, player); B.retarget = 4; }
        if (B.target && env.branches.closed?.has(B.target.tree)) B.target = null;
        if (!B.target && !B.ground) B.target = env.branches.nearest(a.pos, a.yaw, 60, 'top', 0.02);
        const tp = B.ground || (B.target && B.target.top);
        if (tp) { const dx = tp.x - a.pos.x, dz = tp.z - a.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), dy = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
          I.x = Math.max(-1, Math.min(1, -dy * 1.8)); I.y = Math.max(-1, Math.min(1, (tp.y + Math.min(15, d * 0.25) - a.pos.y) * 0.15)); I.flap = a.pos.y < tp.y + 3 || a.speed < 8 || (this.frame % 90) < 40;
          if (d < 32) { if (B.ground) { if (a.act('landAt', { pos: B.ground })) B.foraging = true; B.ground = null; } else a.act('perchAt', { site: B.target }); } }
      }
      if (a.state === 'ground' && B.foraging && Math.random() < sdt * 0.5) { I.y = 0.4; I.x = (Math.random() - 0.5); }
      a.update(sdt, I, { assist: true, meters: false });
      a.animate(sdt, false);   // (far birds already update every fourth frame; the old extra check froze all but the first)
    });
  }
}
