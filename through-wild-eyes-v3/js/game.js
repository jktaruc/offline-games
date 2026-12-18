// Through Wild Eyes — main game. The world is the shared Parramatta Park v3 build (../parramatta-park-v3/js/park.js);
// everything here is wildlife gameplay.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { loadPark, ParkLife, autoPreset, GRAPHICS } from '../../parramatta-park-v3/js/park.js';
import { wind } from '../../parramatta-park-v3/js/vegetation.js';
import { Ambience } from '../../parramatta-park-v3/js/audio.js';
import { presetDate, fmtSydneyTime } from '../../parramatta-park-v3/js/sun.js';
import { SPECIES, PLAYABLE } from './species.js';
import { Animal } from './movement.js';
import { BranchIndex } from './sites.js';
import { CameraRig, VIEWS } from './camera.js';
import { Input } from './input.js';
import { loadSave, writeSave, speciesRecord, exportSave, importSave, resetSave } from './save.js';
import { Voices } from './sound.js';
import { Camp, Flock, CAMP } from './ambient.js';
import { FlightLab } from './lab.js';
import { HUD } from './hud.js';

const $ = id => document.getElementById(id), UI = window.TWE;
const START = { cockatoo: { x: 300, z: 244, h: 12, yaw: 1.3 }, flyingfox: { x: CAMP.x, z: CAMP.z, h: 12, yaw: 2.4 } };
const WEATHER = { calm: { s: 0.6, w: 0.4 }, breezy: { s: 1.3, w: 2.2 }, windy: { s: 2.3, w: 4.5 } };   // tree sway strength, wind m/s (from the WSW)
const FLOCK_N = { low: 2, medium: 3, high: 5, ultra: 6 };

export async function boot(opts = {}) {
  const g = new Game(opts); window.__twe = g;
  try { await g.init(); } catch (e) { console.error(e); UI.fail(e.message || String(e)); throw e; }
  return g;
}

class Game {
  constructor(opts) {
    this.opts = opts; this.save = loadSave(); const S = this.save.settings;
    this.presetName = GRAPHICS[opts.preset] ? opts.preset : GRAPHICS[S.preset] ? S.preset : autoPreset();
    this.t = 0; this.paused = false; this.photo = false; this.mode = 'free'; this.animals = {}; this.target = null; this.frames = 0; this.fpsAcc = 0; this.fps = 0;
    this.landmarks = [];
  }
  async init() {
    const W = this.W = await loadPark({ base: '../parramatta-park-v3/', build: this.opts.build, preset: this.presetName, canvas: $('c'), ui: UI,
      onContextLost: () => { this.lost = true; $('glLost').classList.add('on'); this.persist(); } });
    this.scene = W.scene; this.camera = W.camera; this.renderer = W.renderer; this.pr = W.pr;
    UI.status('Placing wildlife…');
    const branches = this.branches = new BranchIndex(W);
    this.env = { H: W.H, roofAt: W.roofAt, floor: (x, z) => Math.max(W.H(x, z), W.roofAt(x, z)), overWater: W.overWater, waterLevel: W.waterLevel,
      branches, trees: W.trees.list, col: W.col, center: { x: 130, z: 80 }, radius: 1100, wind: new THREE.Vector3() };
    this.life = new ParkLife(W, this.scene);
    this.camp = new Camp(this.env, this.scene);
    this.flock = new Flock(this.env, this.scene, SPECIES.cockatoo, FLOCK_N[this.presetName] || 3, { x: 290, z: 236 });
    this.lab = new FlightLab(this.env, this.scene);
    this.landmarks = W.data.landmarks;
    this.amb = new Ambience({ master: this.save.settings.audio.master }); this.voices = new Voices(this.amb);
    this.rig = new CameraRig(this.camera, this.env); this.rig.reduced = !!this.save.settings.reduced;
    this.input = new Input($('c'), (a, d) => this.onAction(a, d)); this.input.sens = this.save.settings.sens;
    document.body.classList.toggle('lefty', !!this.save.settings.lefty); document.body.classList.toggle('updown', !!this.save.settings.updown);
    this.hud = new HUD(this);
    addEventListener('resize', () => { W.resize(); this.hud.bg = null; });
    this.setSpecies(PLAYABLE.includes(this.save.current) ? this.save.current : 'cockatoo', { quiet: true });
    this.applyWeather();
    W.resize();
    // warm up: compile shaders, then hand over to the loading screen's Start button
    W.trees.update(this.camera, 0, true); this.rig.update(0.016, this.animal, this.input.I); this.animal.animate(0.016, false);
    try { this.renderer.compile(this.scene, this.camera); } catch { }
    addEventListener('visibilitychange', () => { if (document.hidden) this.persist(); }); addEventListener('pagehide', () => this.persist());
    $('pCapture').onclick = () => this.capture(); $('pExit').onclick = () => this.setPhoto(false);
    UI.ready(pick => this.start(pick));
  }
  start(pick) {
    if (pick && PLAYABLE.includes(pick) && pick !== this.animal.species.id) this.setSpecies(pick, { quiet: true });
    this.started = true; UI.started = true; this.amb.start(); this.applyAudio();
    this.clock = new THREE.Timer(); this.clock.connect?.(document); this.renderer.setAnimationLoop(() => this.frame());
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register(`sw.js?v=${UI.build}`).catch(() => { });
    const q = new URLSearchParams(location.search);
    if (q.get('species') && PLAYABLE.includes(q.get('species'))) this.setSpecies(q.get('species'));
    if (q.get('mode') === 'lab') this.setMode('lab');
    if (q.has('bench')) this.startBench();
    this.hud.toast(`${this.animal.species.name} · Free Roam`);
  }

  /* ------------------------------------------------ species, modes, time, weather */
  makeAnimal(id) {
    const a = new Animal(SPECIES[id], this.env); this.scene.add(a.model.root);
    const rec = speciesRecord(this.save, id), st = START[id], k = a.contact;
    let placed = false;
    if (rec.pos && rec.state) {                         // resume where this animal was left
      const p = new THREE.Vector3(...rec.pos);
      if (rec.state === 'perch' || rec.state === 'hang') { const s = this.env.branches.nearest(p, rec.yaw || 0, 1.5, k, 0.005); if (s) { a.placeOnSite(s); placed = true; } }
      if (!placed && rec.state === 'ground') { a.placeOnGround(p.x, p.z, rec.yaw || 0); placed = true; }
    }
    if (!placed) {
      const pick = new THREE.Vector3(st.x, this.env.H(st.x, st.z) + st.h, st.z);
      const pool = id === 'flyingfox' ? this.camp.sites : this.env.branches.treesNear(st.x, st.z, 45).flatMap(ti => this.env.branches.siblings({ tree: ti, id: -1 }));
      const s = pool.filter(o => o.height > 6 && o.r > 0.025).sort((u, v) => u.top.distanceTo(pick) - v.top.distanceTo(pick))[0];
      if (s) a.placeOnSite(s); else a.placeOnGround(st.x, st.z, st.yaw);
    }
    return a;
  }
  setSpecies(id, o = {}) {
    if (!PLAYABLE.includes(id)) return;
    if (this.animal) { this.storeAnimal(); this.animal.model.root.visible = false; }
    this.animal = this.animals[id] ||= this.makeAnimal(id); this.animal.model.root.visible = true;
    this.save.current = id; document.body.dataset.species = id;
    this.rig.set(this.rig.mode === 'photo' ? 'third' : this.rig.mode); this.camera.fov = this.animal.species.camera.fov;
    if (this.mode === 'lab') this.lab.start(this.animal);
    this.applyTime(); this.persist();
    if (!o.quiet) this.hud.toast(`You are a ${this.animal.species.name.toLowerCase()}`);
  }
  setMode(m) {
    this.mode = m;
    if (m === 'lab') { this.lab.start(this.animal); this.hud.toast('Flight Lab: fly through the six rings, then land on the beacon tree'); }
    else { this.lab.stop(); this.hud.toast('Free Roam'); }
  }
  timeName() { const s = this.save.settings.time; return !s || s === 'auto' ? this.animal.species.startTime : s; }
  applyTime() {
    this.date = presetDate(this.timeName()); const s = this.W.atmo.set(this.date); this.day = s.day;
    this.W.atmo.nightVision = this.animal.species.nightVision ? 1 : 0.35; this.W.atmo.set(this.date);
    this.W.trees.setDaylight(s.day, this.W.atmo.night); this.clockText = fmtSydneyTime(this.date);
  }
  applyWeather() { const w = WEATHER[this.save.settings.weather] || WEATHER.calm; wind.strength.value = w.s; this.windBase = w.w; }
  applyAudio() { const A = this.save.settings.audio; this.amb.set('master', A.master); for (const k of ['wind', 'river', 'city', 'birds', 'steps']) this.amb.set(k, A.ambience); this.voices.set('effects', A.effects); this.voices.set('calls', A.calls); }

  /* ------------------------------------------------ input actions */
  onAction(a, d) {
    if (!this.started) return;
    const an = this.animal;
    if (a === 'menu' || (a === 'escape' && !this.photo)) { $('menu').classList.contains('on') ? this.hud.closeMenu() : this.hud.openMenu(); return; }
    if (a === 'escape' && this.photo) return this.setPhoto(false);
    if (a === 'photo') return this.setPhoto(!this.photo);
    if (a === 'hideui') { document.body.classList.toggle('noui'); return; }
    if (a === 'camera') { const i = VIEWS.indexOf(this.rig.mode); this.rig.set(VIEWS[(i + 1) % VIEWS.length]); this.hud.toast({ third: 'Third-person camera', first: 'Animal-eye camera', cinematic: 'Cinematic camera', aerial: 'Aerial camera' }[this.rig.mode], 1400); return; }
    if (a === 'first') { this.rig.set(this.rig.mode === 'first' ? 'third' : 'first'); return; }
    if (a === 'time') { const order = ['auto', 'morning', 'midday', 'golden', 'dusk', 'night'], s = this.save.settings; s.time = order[(order.indexOf(s.time || 'auto') + 1) % order.length]; this.applyTime(); $('qTime').value = s.time; this.hud.toast(`Time: ${s.time === 'auto' ? 'species default' : s.time} · ${this.clockText}`); return; }
    if (this.paused || this.photo) return;
    if (a === 'primary-down') { if (['perch', 'hang', 'climb'].includes(an.state) || (an.state === 'ground' && !an.species.flight.groundTakeoff)) an.act('takeoff'); else if (an.state === 'approach') an.act('abort'); }
    if (a === 'land') { if (an.state === 'fly') { if (!an.act('perchAt', { site: this.target })) this.hud.toast(an.contact === 'top' ? 'No branch close enough to perch on' : 'No branch close enough to hang from', 1500); } else if (an.state === 'climb') an.act('hangnear'); }
    if (a === 'ground' || a === 'alt') {
      if (an.state === 'fly') { if (!an.act('ground')) this.hud.toast('Nowhere clear to land here', 1500); }
      else if (an.state === 'perch' || an.state === 'hang') { if (!an.act('clamber')) this.hud.toast('No branch within reach that way', 1400); }
      else if (an.state === 'ground') { if (!an.act('climb')) this.hud.toast(an.climbM ? 'Face a tree trunk to climb it' : 'Take off to fly to a branch', 1500); }
    }
    if (a === 'call') this.call();
    if (a === 'tap' && an.state === 'fly' && this.target) an.act('perchAt', { site: this.target });
  }
  call() {
    const a = this.animal; a.call = 1;
    if (a.species.calls === 'screech') { this.voices.screech(0, 1); if (this.save.settings.subtitles) this.hud.toast('[Cockatoo screech]', 1200);
      // nearby AI cockatoos answer (a social hook for later phases)
      setTimeout(() => { for (const b of this.flock.birds) if (b.pos.distanceTo(a.pos) < 80 && Math.random() < 0.6) { b.call = 1; this.voices.screech(Math.random() - 0.5, 0.45); } }, 500 + Math.random() * 500);
    } else { this.voices.chatter(0, 1); if (this.save.settings.subtitles) this.hud.toast('[Flying-fox chatter]', 1200); }
  }
  setPhoto(v) { this.photo = v; document.body.classList.toggle('photo', v); this.rig.set(v ? 'photo' : 'third'); if (v) this.hud.toast('Photo mode: drag to orbit, pinch or wheel to zoom', 2200); }
  capture() {
    this.W.render(0); const g = this; this.renderer.domElement.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b);
      a.download = `through-wild-eyes-${g.animal.species.id}-${Date.now()}.png`; a.click(); g.save.photos++; g.persist(); g.hud.toast('Photo saved to your downloads'); }, 'image/png');
  }

  /* ------------------------------------------------ prompts (first-time tutorial, then context) */
  promptText() {
    const a = this.animal, sp = a.species, T = this.save.tutorials, k = sp.id, st = a.state, touch = matchMedia('(pointer: coarse)').matches;
    const key = (desk, tch) => touch ? tch : desk;
    if (this.photo || this.paused) return '';
    if (!T[k + ':takeoff']) return st === 'hang' ? key('Press Space to let go and drop into flight', 'Tap LET GO to drop into flight') : st === 'climb' ? '' : key('Hold Space to take off and flap', 'Hold TAKE OFF to take off and flap');
    if (!T[k + ':fly'] && st === 'fly') return key('Steer with A/D. W dives, S climbs. Release Space to glide.', 'Steer with the left stick: push to dive, pull to climb. Release FLAP to glide.');
    if (!T[k + ':land'] && st === 'fly') return this.target ? key(`Press E to ${sp.flight.land === 'top' ? 'perch on' : 'hang from'} the marked branch`, `Tap ${sp.flight.land === 'top' ? 'PERCH' : 'HANG'} (or the gold marker) to land`) : 'Fly towards a tree to find a branch';
    if (a.turningBack) return 'Turning back towards the park';
    if (st === 'ground' && sp.flight.groundTakeoff) return a.hold > 0 ? 'Keep flapping…' : key('Flying-foxes struggle to take off from the ground: hold Space, or Q to climb a trunk', 'Hard take-off from the ground: hold TAKE OFF, or climb a trunk');
    if (st === 'climb') return this.animal.climb.h < 2.2 ? 'Climb higher (up), then let go to drop into flight' : '';
    if (this.save.settings.meters && a.energy < 15 && st === 'fly') return sp.id === 'flyingfox' ? 'Tired: glide to a branch and hang to rest' : 'Tired: land and rest';
    return '';
  }

  /* ------------------------------------------------ loop */
  frame() {
    if (this.lost) return;
    this.clock.update(); this.rawDt = this.clock.getDelta(); const dt = Math.min(0.05, this.rawDt); this.t += dt;
    const I = this.input.read(), a = this.animal, S = this.save.settings;
    // wind: steady breeze from the west-south-west with gusts
    const ws = (this.windBase || 0) * (0.75 + 0.35 * Math.sin(this.t * 0.37) + 0.15 * Math.sin(this.t * 1.9)); this.env.wind.set(ws * 0.92, 0, -ws * 0.38);
    if (this.bench) this.benchStep(dt, I);
    if (!this.paused && !this.photo) this.simulate(dt, I);
    this.rig.update(dt, a, I); this.input.consume();
    // world upkeep shared with v3
    wind.time.value = this.t; this.W.water.userData.uniforms.time.value = this.t;
    const focus = a.pos; this.W.atmo.follow(focus, dt, this.t); this.W.trees.update(this.camera, dt);
    const low = a.pos.y - this.env.H(a.pos.x, a.pos.z) < 25 && this.rig.mode !== 'aerial';
    if (this.W.grass) { if (low) this.W.grass.update(focus); this.W.grass.mesh.visible = this.W.grass.leaves.visible = low; }
    this.hud.update(dt);
    this.W.render(dt);
    this.frames++; this.fpsAcc += dt;
    if (this.fpsAcc > 1.5) { this.fps = this.frames / this.fpsAcc; this.frames = 0; this.fpsAcc = 0; $('fps').textContent = `${Math.round(this.fps)} fps · ${this.presetName}`;
      const P = this.W.P; if (P.dyn) { const target = this.fps < 27 ? this.pr * 0.85 : this.fps > 50 ? this.pr * 1.1 : this.pr, np = Math.max(0.55, Math.min(this.W.maxPR, target)); if (Math.abs(np - this.pr) > 0.04) { this.pr = this.W.pr = np; this.renderer.setPixelRatio(np); this.W.resize(); } }
      if ((this.saveAcc = (this.saveAcc || 0) + 1) % 6 === 0) this.persist(); }
  }
  // one simulation step (also used by the deterministic tests, without rendering)
  simulate(dt, I) {
    const a = this.animal, S = this.save.settings, prev = (this._prev ||= new THREE.Vector3()).copy(a.pos), st0 = a.state;
    a.lookYaw = this.rig.mode === 'third' ? this.rig.yawOff : 0;
    a.update(dt, I, { assist: S.assist, meters: S.meters });
    this.target = a.state === 'fly' ? a.target() : null; if (this.target) this.target._d = this.target[a.contact === 'top' ? 'top' : 'bottom'].distanceTo(a.pos);
    const stroke = a.animate(dt, this.rig.mode === 'first');
    if (a.flapping && (a.state === 'fly' || a.state === 'approach' || a.state === 'ground') && Math.sign(stroke) !== Math.sign(this._stroke || 0) && stroke < 0) this.voices.wing(a.species.id, 1);
    this._stroke = stroke;
    for (const e of a.events) this.onEvent(e, st0); a.events.length = 0;
    if (a.inLeaves > 0.35 && !this._rustle) { this.voices.leaves(); this._rustle = 0.6; } this._rustle = Math.max(0, (this._rustle || 0) - dt);
    if (a.state === 'ground' && a.walk > 0.05 && (this._stepT = (this._stepT || 0) + dt * a.walk * 6) > 1) { this._stepT = 0; this.voices.step(a.species.id); }
    // progress and discoveries (Free Roam keeps these light; no mandatory objectives)
    const rec = speciesRecord(this.save, a.species.id); if (a.state === 'fly') rec.distance = (rec.distance || 0) + a.speed * dt;
    if ((this._discAcc = (this._discAcc || 0) + dt) > 0.5) { this._discAcc = 0; for (const l of this.landmarks) if (!rec.discoveries.includes(l.id) && Math.hypot(l.x - a.pos.x, l.z - a.pos.z) < l.r * 1.3) { rec.discoveries.push(l.id); this.hud.toast(`Discovered: ${l.name}`); } }
    if (this.lab.active) { const r = this.lab.update(dt, a, prev); if (r === 'ring') this.voices.grip(); if (r === 'done') this.labDone(); }
    this.flock.update(dt, this.camera, a, { night: (this.W.atmo.night || 0) > 0.6 }, this.voices);
    this.camp.update(dt, this.W.atmo.night || 0, a.pos, this.voices);
    this.life.update(dt, this.camera.position, a.state === 'ground' ? a.pos : null);
  }
  onEvent(e, st0) {
    const a = this.animal, T = this.save.tutorials, k = a.species.id, rec = speciesRecord(this.save, k);
    if (e === 'takeoff' || e === 'drop') { T[k + ':takeoff'] = true; rec.flights = (rec.flights || 0) + 1; this.voices.wing(k, 1.4); this._flyT = this.t; }
    if (e === 'grip') { this.voices.grip(); if (st0 === 'approach') { T[k + ':land'] = true; T[k + ':fly'] = true; } }
    if (e === 'touchdown') this.voices.step(k);
    if (e === 'bump') { this.hud.toast('Bump!', 900); }
    if (e === 'skim') { if (!this._skimT || this.t - this._skimT > 3) { this._skimT = this.t; this.voices.splash(); this.hud.toast('Skimmed the river for a drink', 1500); if (this.save.settings.meters) a.energy = Math.min(100, a.energy + 8); } }
    if (a.state === 'fly' && this._flyT && this.t - this._flyT > 6) T[k + ':fly'] = true;
  }
  labDone() {
    const r = this.lab.result, rec = speciesRecord(this.save, this.animal.species.id), best = rec.records.lab;
    if (!best || r.time < best.time) rec.records.lab = r;
    $('labEndBody').innerHTML = `<h2>${r.medal ? r.medal + ' · ' : ''}${r.time} s</h2><p>${r.hits} of ${r.of} rings${r.hits < r.of ? ` (+10 s for each missed ring)` : ''}. Flight time ${r.raw} s.</p><p>${!best || r.time < best.time ? 'New personal best for this animal.' : `Best: ${best.time} s ${best.medal || ''}`}</p>`;
    $('labEnd').classList.add('on'); this.persist();
    $('labAgain').onclick = () => { $('labEnd').classList.remove('on'); this.lab.start(this.animal); };
    $('labFree').onclick = () => { $('labEnd').classList.remove('on'); this.setMode('free'); };
  }
  step(n = 30, dt = 1 / 30) { for (let i = 0; i < n; i++) { const I = this.input.read(); this.simulate(dt, I); this.rig.update(dt, this.animal, I); this.input.consume(); } }

  /* ------------------------------------------------ benchmark: autopilot both animals round the Flight Lab course */
  startBench() {
    this.bench = { list: ['cockatoo', 'flyingfox'], i: 0, t: 0, dts: [], per: {} }; this.save.settings.time = 'auto';
    this.setSpecies('cockatoo', { quiet: true }); this.setMode('lab'); this.rig.set('third'); this.hud.toast('Benchmark: about 70 s, please don’t touch the screen', 4000);
  }
  benchStep(dt, I) {
    const B = this.bench, a = this.animal; B.t += dt; if (B.t > 1) B.dts.push(this.rawDt || dt);
    if (a.state === 'perch' || a.state === 'hang') a.act('takeoff');
    const r = this.lab.nextRing(), tg = r ? r.c : (this.lab.goal() ? new THREE.Vector3(this.lab.goal().x, this.lab.goal().y + 14, this.lab.goal().z) : a.pos);
    const want = Math.atan2(-(tg.x - a.pos.x), -(tg.z - a.pos.z)), d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
    I.x = Math.max(-1, Math.min(1, -d * 1.6)); I.y = Math.max(-1, Math.min(1, (tg.y - a.pos.y) * 0.2)); I.flap = a.pos.y < tg.y + 1 || a.speed < a.species.flight.cruise * 0.7;
    if (!r && this.lab.goal() && a.state === 'fly' && Math.hypot(tg.x - a.pos.x, tg.z - a.pos.z) < 30) { const s = this.env.branches.nearest(a.pos, a.yaw, 40, a.contact, 0.02); if (s && s.tree === this.lab.goalTree) a.act('perchAt', { site: s }); }
    if (this.lab.result || B.t > 35) {
      const f = B.dts.map(x => 1 / x).sort((x, y) => x - y), q = k => f[Math.floor(k * (f.length - 1))] || 0;
      B.per[a.species.id] = { medianFps: +q(0.5).toFixed(1), fps1Low: +q(0.01).toFixed(1), fps5Low: +q(0.05).toFixed(1), frames: f.length, lab: this.lab.result?.time ?? null };
      B.i++; B.t = 0; B.dts = [];
      if (B.i < B.list.length) { this.setSpecies(B.list[B.i], { quiet: true }); this.lab.start(this.animal); }
      else { this.bench = null; this.setMode('free'); this.benchReport(B.per); }
    }
  }
  benchReport(per) {
    const info = this.renderer.info.render, res = { game: 'through-wild-eyes', build: UI.build, preset: this.presetName, pixelRatio: +this.pr.toFixed(2), screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`,
      ua: navigator.userAgent, cores: navigator.hardwareConcurrency || null, memoryGB: navigator.deviceMemory || null, drawCalls: info.calls, triangles: info.triangles, loadSeconds: +((UI.tReady || 0) / 1000).toFixed(1), species: per, when: new Date().toISOString() };
    try { localStorage.setItem('twe-bench', JSON.stringify(res)); } catch { }
    window.__benchResult = res;
    $('labEndBody').innerHTML = `<h2>Benchmark</h2><p>Cockatoo median ${per.cockatoo?.medianFps} fps (1% low ${per.cockatoo?.fps1Low}) · Flying-fox median ${per.flyingfox?.medianFps} fps (1% low ${per.flyingfox?.fps1Low}) · ${this.presetName}, pixel ratio ${res.pixelRatio}</p><pre style="white-space:pre-wrap;font-size:11px;max-height:40vh;overflow:auto">${JSON.stringify(res, null, 1)}</pre><button class="btn" id="benchCopy">Copy results</button>`;
    $('benchCopy').onclick = () => navigator.clipboard?.writeText(JSON.stringify(res)).then(() => this.hud.toast('Copied'));
    $('labEnd').classList.add('on'); $('labAgain').onclick = () => location.reload(); $('labFree').onclick = () => $('labEnd').classList.remove('on');
  }

  /* ------------------------------------------------ saving */
  storeAnimal() { const a = this.animal; if (!a) return; const r = speciesRecord(this.save, a.species.id);
    const st = a.state === 'approach' || a.state === 'fly' || a.state === 'climb' ? null : a.state;
    if (st) { r.pos = [+a.pos.x.toFixed(3), +a.pos.y.toFixed(3), +a.pos.z.toFixed(3)]; r.yaw = +a.yaw.toFixed(3); r.state = st; } }
  persist(withPreset) { this.storeAnimal(); if (withPreset === undefined) this.save.settings.preset ||= null; writeSave(this.save); }
  exportSave() { this.persist(); exportSave(this.save); }
  importSave(f) { if (!f) return; importSave(f).then(() => location.reload()).catch(e => this.hud.toast('Could not import: ' + e.message, 3500)); }
  resetSave() { resetSave(); this.save = loadSave(); writeSave(this.save); location.reload(); }
}
