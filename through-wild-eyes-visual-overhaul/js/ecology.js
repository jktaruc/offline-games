// Phase 5 ecosystem director. One seeded plan per game day decides the weather (storms), the afternoon heat, the day's
// human activity (picnics, dog walkers, joggers, a tree crew) and how flowering moves between trees, so a day replays
// the same way. Animals read the outcome through `threats`, `weather`, `heat`, `sheltered()` and `active`; this module
// never moves an animal itself, which keeps events emergent: a dog that wanders near the flock flushes it because the
// flock's own utility AI sees the threat.
//
// With time standing still (Free Roam), human activity follows the frozen hour, and storms roll through on a real-time
// cycle when the weather setting is "Changing".
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { damaged } from './wild-ecosystem.js?v=a417ee993f';
import { manual, memory, nodeKey } from './wild-memory.js?v=a417ee993f';
import { Humans } from './humans.js?v=a417ee993f';

export const seeded = s => { s = (Math.abs(Math.floor(s)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CROWN_R = [6, 5, 8, 3.5, 8.5], TREE_H = [27, 15, 15, 11, 21];

export class Ecology {
  constructor(g, seed) {
    this.g = g; this.env = g.env; this.seed = seed; this.t = 0; this.day = null; this.plan = null;
    this.weather = { storm: 0, rain: 0, gust: 0, phase: 'clear' };
    this.heat = 0; this.threats = []; this.active = {}; this.forced = {};
    this.closed = new Set(); g.env.branches.closed = this.closed;
    this.humans = new Humans(g, this);
    this.cycle = { phase: 'quiet', t: 0, len: 0 };
    this.light = null; this.thunder = 4;
    this.rain = this.makeRain(g.presetName === 'low' ? 500 : g.presetName === 'medium' ? 1100 : 1800);
    this.log = [];                           // what happened (for tests and the end-of-run summary)
  }
  /* ---- the plan for one game day (deterministic) */
  planFor(day) {
    const r = seeded(this.seed * 31 + day * 7919), g = this.g, lawns = g.res.nodes.filter(n => n.kind === 'lawn');
    const weekend = day % 7 === 5 || day % 7 === 6;
    const gums = this.env.trees.map((t, i) => [t, i]).filter(([t]) => t.t === 0 && t.s > 0.95 && g.W.inPark(t.x, t.z) && !this.env.overWater(t.x, t.z)).map(([, i]) => i);
    const lawn = lawns.length ? lawns[Math.floor(r() * lawns.length)] : null;
    const p = {
      day, weekend,
      storm: r() < 0.45 ? { start: 13 + r() * 4.5, len: 0.6 + r() * 0.6 } : null,
      heatMax: 0.35 + r() * 0.65,
      picnic: lawn && (weekend || r() < 0.5) ? { x: lawn.x + 3, z: lawn.z, start: 10.5 + r() * 1.5, end: 14 + r() * 1.5, size: 3 + Math.floor(r() * 4), seed: Math.floor(r() * 99) } : null,
      dogs: [{ start: 6.5, end: 9.5, route: Math.floor(r() * 9), s: r() * 400, offLead: r() < 0.55, seed: Math.floor(r() * 99) }, { start: 16.3, end: 19, route: Math.floor(r() * 9), s: r() * 400, offLead: r() < 0.55, seed: Math.floor(r() * 99) }],
      joggers: { morning: [6, 9], evening: [17, 19.5] },
      crew: !weekend && r() < 0.4 && gums.length ? { tree: gums[Math.floor(r() * gums.length)], start: 8, end: 14.5, seed: Math.floor(r() * 99) } : null,
      bloom: Math.floor(r() * 1e6),
    };
    return p;
  }
  setDay(day) {
    const first = this.day === null; this.day = day; this.plan = this.planFor(day);
    if (!first) this.shiftFlowering(this.plan.bloom, 3, 'day');
    this.log.push({ t: this.t, day, plan: { storm: !!this.plan.storm, picnic: !!this.plan.picnic, crew: !!this.plan.crew } });
  }
  // flowering moves between trees: some finish, some dormant gums come into flower (also after a storm)
  shiftFlowering(seed, n, why) {
    const r = seeded(seed), res = this.g.res, open = res.nodes.filter(x => x.kind === 'blossom' && !x.dormant && x.uses > 0), dorm = res.nodes.filter(x => x.kind === 'blossom' && x.dormant);
    const live=this.g.animal?.species.id==='flyingfox' && manual(this.g);
    const done = [], born = [];
    const park=this.g.park?.habitat;
    if(live) {
      // Storms can strip a known gum. Keep at least one patch available and
      // leave a protected tree out of the normal overnight flowering swap.
      const known=memory(this.g)?.food;
      const hit=why==='storm' && n>0 && open.length>1 && known?.length &&
        open.find(x=>known.some(e=>e.key===nodeKey(x)));
      if(hit) {open.splice(open.indexOf(hit),1);res.strip(hit);done.push(hit);}
      n=Math.min(n,done.length+Math.max(0,open.length-1));
      for(let i=dorm.length-1;i>=0;i--) if(damaged(this.g,dorm[i])) dorm.splice(i,1);
    }
    if(park && !live && this.g.mode==='free' && manual(this.g)) {
      n=Math.min(n,Math.max(0,open.length-1));
      for(let i=dorm.length-1;i>=0;i--)if(park.damaged(dorm[i]))dorm.splice(i,1);
    }
    for (let k = done.length; k < n && open.length; k++) { const x = open.splice(Math.floor(r() * open.length), 1)[0]; res.strip(x, why === 'storm' ? 30 : 48); done.push(x); }
    for (let k = 0; k < n && dorm.length; k++) { const x = dorm.splice(Math.floor(r() * dorm.length), 1)[0]; res.bloom(x); born.push(x); }
    if (done.length || born.length) this.log.push({ t: this.t, flowering: why, finished: done.map(x => x.id), started: born.map(x => x.id) });
    park?.shift(done,born,why);
    return { done, born };
  }
  /* ---- which planned activities are on now */
  isOn(kind, win) {
    if (this.forced[kind] !== undefined) return this.forced[kind];
    if (!win) return false; const h = this.g.clock.h; return h >= win.start && h < win.end;
  }
  update(dt) {
    const g = this.g, c = g.clock; this.t += dt;
    if (c.day !== this.day) this.setDay(c.day);
    const P = this.plan, S = g.save.settings;
    // full: Free Roam and Survival. quiet: stories and Life Story chapters keep their scripted steps fair (no storms,
    // no tree crew, dogs stay on the lead). off: the Flight Lab and the benchmark.
    const mode = this.mode = g.bench || g.mode === 'lab' ? 'off' : ['story', 'river', 'life', 'career', 'daily', 'journey'].includes(g.mode) ? 'quiet' : 'full';   // runs keep their targets fair too
    if (mode === 'off') { if (this.humans.picnic || this.humans.dogs.length || this.humans.joggers.length || this.humans.crew) this.humans.clear(); this.weather.storm = this.weather.rain = this.weather.gust = 0; this.weather.phase = 'clear'; this.heat = 0; this.threats.length = 0; this.active = {}; this.updateWeatherFx(dt); return; }
    // ---- storm: game-hour window when time flows; a real-time cycle when it stands still
    let storm = 0;
    if (this.forced.storm !== undefined) storm = this.stormCurve(this.forced.storm);
    else if (mode === 'full' && S.weather === 'changing') {
      if (c.scale && P.storm) { const h = c.h, s0 = P.storm.start, s1 = s0 + P.storm.len; storm = ss(s0 - 0.35, s0, h) * (1 - ss(s1, s1 + 0.35, h)); }
      else if (!c.scale) storm = this.freeCycle(dt);
    }
    // The local squall alters the active weather and flight model. Keep
    // its transitions separate so pausing never grants a rain harvest.
    const natural=storm, was=this.naturalStorm??this.weather.storm;
    this.naturalStorm=natural;
    if(g.feather) storm=g.feather.storm;
    if (mode==='full' && g.pair?.company?.rescue)
      storm=Math.max(natural,g.pair.company.rescue.strength());
    const prev = this.weather.storm; this.weather.storm = storm; this.weather.rain = ss(0.35, 0.8, storm); this.weather.gust = storm;
    this.weather.phase = storm < 0.02 ? 'clear' : storm < prev - 1e-4 ? 'clearing' : storm < 0.6 ? 'building' : 'storm';
    if (was >= 0.6 && natural < 0.6 && !this._stripped) { this._stripped = true; const r = this.shiftFlowering(P.bloom + (g.animal.species.id==='flyingfox' && manual(g)?7919:Math.floor(this.t)), 3, 'storm'); g.onWorld?.('stormEnd', r); }
    if (natural < 0.02) this._stripped = false;
    if (was < 0.02 && natural >= 0.02) g.onWorld?.('stormBuilding');
    if (was < 0.6 && natural >= 0.6) g.onWorld?.('storm');
    // ---- heat: the day's maximum shaped by the hour; a storm cools it
    this.heat = c.heat * P.heatMax * (1 - storm);
    // ---- human activity
    const H = this.humans, A = this.active;
    const pic = this.isOn('picnic', P.picnic) && storm < 0.5;
    if (pic && !H.picnic) { const pp = this.forced.picnicAt ? { size: 4, seed: 1, start: 0, end: 24, ...P.picnic, ...this.forced.picnicAt } : P.picnic; if (pp) { H.startPicnic(pp); g.park?.habitat?.resumeHuman('picnic',H.picnic); g.onWorld?.('picnic', H.picnic); } }
    if (!pic && H.picnic) H.endPicnic();
    A.picnic = !!H.picnic && H.picnic.state !== 'leaving';
    const dogsOn = P.dogs.filter(d => this.isOn('dogs', d) && storm < 0.6);
    for (const d of dogsOn) if (!H.dogs.some(x => x.plan === d)) { const n0 = H.dogs.length; H.startDog({ ...d, offLead: this.forced.offLead ?? (mode === 'full' && d.offLead) }); if (H.dogs.length > n0) { const D = H.dogs[n0]; D.plan = d; g.park?.habitat?.resumeHuman('dog',D); g.onWorld?.('dog', D); } }
    for (const D of H.dogs) {
      if (!dogsOn.includes(D.plan)) D.leaving = true;
      else if(g.park?.habitat && g.mode==='free')D.leaving=false;
    }
    A.dogs = H.dogs.length;
    const jog = (this.isOn('joggers', { start: P.joggers.morning[0], end: P.joggers.morning[1] }) || this.isOn('joggers', { start: P.joggers.evening[0], end: P.joggers.evening[1] })) && storm < 0.4;
    H.setJoggers(jog ? 2 : 0);
    const crewOn = (mode === 'full' || this.forced.crew !== undefined) && this.isOn('crew', P.crew);
    if (g.park?.habitat && g.mode==='free' && H.crew && crewOn && H.crew.tree!==P.crew?.tree) H.endCrew();
    if (crewOn && !H.crew && P.crew) { H.startCrew(P.crew); if (H.crew) g.onWorld?.('crew', H.crew); }
    if (!crewOn && H.crew) H.endCrew();
    A.crew = !!H.crew;
    // ---- what animals react to: everything that moves or makes noise near them (rebuilt every frame)
    const T = this.threats; T.length = 0;
    for (const p of g.life.people) if (p.m.visible) T.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, r: p.b ? 9 : 7, kind: 'person' });
    for (const j of H.joggers) T.push({ x: j.pos.x, y: j.pos.y, z: j.pos.z, r: 10, kind: 'person' });
    for (const D of H.dogs) { T.push({ x: D.pos.x, y: D.pos.y, z: D.pos.z, r: 7, kind: 'person' }); T.push({ x: D.dpos.x, y: D.dpos.y, z: D.dpos.z, r: D.chase ? 26 : D.offLead ? 18 : 12, kind: 'dog', chasing: !!D.chase }); }
    if (H.picnic) T.push({ x: H.picnic.x, y: g.W.H(H.picnic.x, H.picnic.z), z: H.picnic.z, r: 8, kind: 'crowd' });
    if (H.crew) T.push({ x: H.crew.x, y: g.W.H(H.crew.x, H.crew.z), z: H.crew.z, r: H.crew.R + 14, kind: 'crew' });
    H.update(dt, this.groundBirds());
    this.updateWeatherFx(dt);
  }
  // ibis (the shared park's walking birds): they work a seated picnic from a few metres out, move in on the blanket
  // spot once the people leave, and hurry away from a dog. Only their home and target points are moved. Runs after the
  // park's own bird update each frame (game.simulate), so a target the park has just picked is kept in the ring.
  updateIbis(dt) { if (this.mode === 'off' || this.g.ibises) return;   // since Phase 7 the game's own AI ibis do this (ibises.js)
    const P = this.humans.picnic;
    for (const b of this.g.life.birds) {
      b._home ||= [b.hx, b.hz]; const o = b.g.position;
      if (P && Math.hypot(P.x - b._home[0], P.z - b._home[1]) < 140) {
        const leaving = P.state === 'leaving', crowd = P.people.filter(p => p.state === 'sit').length;
        // the more people sitting, the further out the ibis wait; when they go, the ibis walk in for the crumbs
        const ring = leaving ? 0.6 : 4 + crowd * 0.6, a = ((b._home[0] * 13 + b._home[1] * 7) % 628) / 100;
        b.hx = P.x + Math.cos(a) * ring; b.hz = P.z + Math.sin(a) * ring; b.atPicnic = true;
        // keep each new target in a ring round the blanket (the park's ibis pick targets up to 9 m from home)
        const tx = b.tx - P.x, tz = b.tz - P.z, td = Math.hypot(tx, tz) || 1, lo = leaving ? 0 : ring, hi = leaving ? 2 : ring + 5, k = Math.max(lo, Math.min(hi, td)) / td;
        if (k !== 1) { b.tx = P.x + tx * k; b.tz = P.z + tz * k; }
      } else if (b.atPicnic) { b.hx = b._home[0]; b.hz = b._home[1]; b.atPicnic = false; b.tx = b.hx; b.tz = b.hz; }
      for (const D of this.humans.dogs) { const dx = o.x - D.dpos.x, dz = o.z - D.dpos.z, d = Math.hypot(dx, dz);
        if (d < (D.chase ? 10 : 6) && d > 0.01) { const v = 2.4 * dt; o.x += dx / d * v; o.z += dz / d * v; b.tx = o.x + dx / d * 6; b.tz = o.z + dz / d * 6; b.wait = 0; b.g.rotation.y = Math.atan2(dx, dz); b.fled = (b.fled || 0) + dt; } }
    }
  }
  // the things a dog can chase: AI cockatoos on the ground, ibis, and the player when walking
  groundBirds() {
    const g = this.g, out = [];
    for (const b of g.flock.birds) if (b.state === 'ground') out.push({ x: b.pos.x, z: b.pos.z, gone: () => b.state !== 'ground' });
    for (const b of g.ibises?.birds || []) if (b.state === 'ground') out.push({ x: b.pos.x, z: b.pos.z, gone: () => b.state !== 'ground' });
    if (g.animal.state === 'ground') out.push({ x: g.animal.pos.x, z: g.animal.pos.z, gone: () => g.animal.state !== 'ground', player: true });
    return out;
  }
  // nearest threat to a point within its reach (scaled), or null
  threatNear(p, scale = 1, kinds) {
    let best = null, bd = 1e9;
    for (const t of this.threats) { if (kinds && !kinds.includes(t.kind)) continue; const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < t.r * scale && d < bd) { bd = d; best = t; } }
    return best ? { ...best, d: bd } : null;
  }
  // storm cycle in real seconds (time standing still): quiet 5–8 min, building 50 s, storm 150 s, clearing 60 s
  freeCycle(dt) {
    const C = this.cycle; C.t += dt;
    if (!C.len) { const r = seeded(this.seed + (this.day || 0) * 13 + (C.n || 0)); C.len = 300 + r() * 180; }
    const next = { quiet: ['building', 50], building: ['storm', 150], storm: ['clearing', 60], clearing: ['quiet', 0] };
    if (C.t > C.len) { const [ph, len] = next[C.phase]; C.phase = ph; C.t = 0; C.len = len; if (ph === 'quiet') C.n = (C.n || 0) + 1; }
    const u = C.len ? C.t / C.len : 0;
    return C.phase === 'building' ? ss(0, 1, u) * 0.75 : C.phase === 'storm' ? 0.75 + 0.25 * ss(0, 0.15, u) : C.phase === 'clearing' ? (1 - ss(0, 1, u)) : 0;
  }
  stormCurve(v) { return typeof v === 'number' ? v : v ? 1 : 0; }
  // is this animal out of the rain: in a dense crown close to the trunk, in the camp (bats), or under a canopy
  sheltered(a) {
    const env = this.env;
    if ((a.state === 'perch' || a.state === 'hang') && a.site) {
      const t = env.trees[a.site.tree], R = CROWN_R[t.t] * t.s, Hh = TREE_H[t.t] * t.s, d = Math.hypot(a.pos.x - t.x, a.pos.z - t.z), rel = (a.pos.y - t.y) / Hh;
      return d < R * 0.72 && rel > 0.3 && rel < 0.9;
    }
    if (a.state === 'ground' || a.state === 'swim') { for (const ti of env.branches.treesNear(a.pos.x, a.pos.z, 10)) { const t = env.trees[ti]; if (Math.hypot(a.pos.x - t.x, a.pos.z - t.z) < CROWN_R[t.t] * t.s * 0.7) return true; } }
    return false;
  }
  // shade: perched low inside a crown
  shaded(a) { if (!(a.state === 'perch' || a.state === 'hang') || !a.site) return this.sheltered(a); const t = this.env.trees[a.site.tree]; return this.sheltered(a) && (a.pos.y - t.y) < TREE_H[t.t] * t.s * 0.6; }
  // open water under an overhanging crown by the bank (a duck's shelter and shade)
  shelterWater(pos, range = 140) {
    const env = this.env; let best = null, bd = 1e9;
    for (const ti of env.branches.treesNear(pos.x, pos.z, range)) { if (this.closed.has(ti)) continue; const t = env.trees[ti], R = CROWN_R[t.t] * t.s;
      for (let k = 0; k < 24; k++) { const a = (k % 8) * 0.785, f = [0.4, 0.55, 0.68][Math.floor(k / 8)], x = t.x + Math.cos(a) * R * f, z = t.z + Math.sin(a) * R * f; if (!env.swimmable(x, z)) continue; const d = Math.hypot(x - pos.x, z - pos.z); if (d < bd) { bd = d; best = { x, y: env.waterLevel, z }; } } }
    return best;
  }
  // the nearest branch that counts as sheltered (or shaded): inside a dense crown, close to the trunk
  shelterSite(pos, range = 70, shade = false, kind = 'top', minR = 0.02) {
    const B = this.env.branches; let best = null, bd = 1e9;
    for (const ti of B.treesNear(pos.x, pos.z, range)) {
      if (this.closed.has(ti)) continue; const t = this.env.trees[ti], R = CROWN_R[t.t] * t.s, Hh = TREE_H[t.t] * t.s, n = B.local[t.t].length;
      for (let si = 0; si < n; si++) { const s = B.site(ti, si); if (!s || s.r < minR) continue; const p = kind === 'top' ? s.top : s.bottom;
        const d = Math.hypot(p.x - t.x, p.z - t.z), rel = (p.y - t.y) / Hh; if (!(d < R * 0.7 && rel > 0.32 && rel < (shade ? 0.58 : 0.88))) continue;
        const dd = p.distanceTo(pos); if (dd < bd) { bd = dd; best = s; } }
    }
    return best;
  }

  /* ---- weather you can see and hear */
  makeRain(n) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 6); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb9c6d3, transparent: true, opacity: 0, depthWrite: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 2;
    this.g.scene.add(m); this.drops = Array.from({ length: n }, () => new THREE.Vector3((Math.random() - 0.5) * 44, Math.random() * 26, (Math.random() - 0.5) * 44)); return m;
  }
  // Low graphics omits the park cloud layer. Use one small vertex-coloured
  // dome behind the terrain for the squall, with no additional textures.
  stormSky(g,s,at) {
    if(!s){if(this.overcast)this.overcast.visible=false;return;}
    if(!this.overcast) {
      const geo=new THREE.SphereGeometry(1,36,15);
      const pos=geo.attributes.position, tint=new Float32Array(pos.count*3);
      for(let i=0;i<pos.count;i++) {
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        const cloud=Math.cos(x*15+Math.sin(z*10))*Math.sin(y*18+z*5);
        const l=.39-.26*ss(.01,.58,y)+.056*cloud+.037*Math.sin(z*40+x*17);
        tint.set([.65*l,.8*l,l],3*i);
      }
      geo.setAttribute('color',new THREE.BufferAttribute(tint,3));
      const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,
        transparent:true,depthWrite:false,fog:false,toneMapped:false});
      this.overcast=new THREE.Mesh(geo,mat);
      this.overcast.name='Rain front';this.overcast.renderOrder=-4;g.scene.add(this.overcast);
    }
    const sky=this.overcast;
    sky.visible=true;sky.position.copy(g.camera.position);sky.scale.setScalar(g.camera.far*.84);
    sky.rotation.y=this.t*.004;sky.material.opacity=.94*ss(.1,.78,s);
    sky.material.color.setScalar(1-.94*(at.night||0));
  }
  // light the storm: the sky's own values are captured after each relight, then dimmed every frame (cheap: no new sky)
  captureLight() { const at = this.g.W.atmo; this.light = { sun: at.sun.intensity, hemi: at.hemi.intensity, exp: at.renderer.toneMappingExposure, env: this.g.scene.environmentIntensity, fog: this.g.scene.fog.density, fogc: this.g.scene.fog.color.clone(), cover: at.clouds ? at.clouds.material.uniforms.cover.value : 0 }; }
  updateWeatherFx(dt) {
    const g = this.g, s = this.weather.storm, at = g.W.atmo, L = this.light;
    if (L) {
      at.sun.intensity = L.sun * (1 - 0.72 * s); at.hemi.intensity = L.hemi * (1 - 0.3 * s); at.renderer.toneMappingExposure = L.exp * (1 - 0.2 * s);
      g.scene.environmentIntensity = L.env * (1 - 0.35 * s); g.scene.fog.density = L.fog * (1 + 2.4 * s); g.scene.fog.color.copy(L.fogc).lerp(this._grey ||= new THREE.Color(0x7f8a94), 0.6 * s).multiplyScalar(1 - 0.25 * s);
      if (at.clouds) at.clouds.material.uniforms.cover.value = 0.46 - 0.34 * s;
    }
    this.stormSky(g,g.feather || g.pair?.company?.rescue?s:0,at);
    const R = this.rain, rain = this.weather.rain; R.visible = rain > 0.02; R.material.opacity = 0.5 * rain;
    if (R.visible) {
      const c = g.camera.position, w = g.env.wind, a = R.geometry.attributes.position, drop = 11;
      for (let i = 0; i < this.drops.length; i++) { const d = this.drops[i]; d.y -= drop * dt; d.x += w.x * 0.5 * dt; d.z += w.z * 0.5 * dt;
        if (d.y < 0) { d.y += 26; d.x = (Math.random() - 0.5) * 44; d.z = (Math.random() - 0.5) * 44; }
        const x = c.x + d.x, y = c.y - 12 + d.y, z = c.z + d.z; a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x - w.x * 0.03, y + 0.55, z - w.z * 0.03); }
      a.needsUpdate = true;
    }
    g.voices.rain?.(rain); if (g.amb.windGain) g.amb.windGain.gain.setTargetAtTime(0.05 + 0.14 * s, g.amb.ctx.currentTime, 0.5);
    if (!g.feather && s > 0.55 && (this.thunder -= dt) < 0) { this.thunder = 9 + Math.random() * 14; g.voices.thunder?.(0.5 + 0.5 * s); g.hud?.cue('thunder', '[Thunder rumbles]', 20); }   // distant rumble, no flashes
  }
  dispose() {
    this.humans.clear();
    if(this.overcast) {
      this.overcast.removeFromParent();this.overcast.geometry.dispose();this.overcast.material.dispose();
    }
  }
}
