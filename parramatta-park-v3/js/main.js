// Parramatta Park v3 — digital twin vertical slice (George St entrance → Old Government House → river viewpoint).
import * as THREE from './vendor/three-bundle.min.js';
import { wind } from './vegetation.js';
import { Player, pip } from './player.js';
import { loadPark, ParkLife, GRAPHICS, autoPreset } from './park.js';
import { Ambience } from './audio.js';
import { HUD } from './ui.js';
import { FlyingFoxMode, ANIMALS } from './wildlife.js';
import { presetDate, PRESETS as TIME, sydneyDate, sydneyOffsetHours, fmtSydneyTime } from './sun.js';

const $ = id => document.getElementById(id);
const UI = window.PPV2;                         // bootstrap API from index.html (progress, errors, fallback)

export { GRAPHICS };
const SAVE_KEY = 'ppark-v3', STAMP_KEY = 'ppark-stamps';     // stamps shared with v1 (same ids, same key)
const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };

/* ---------------------------------------------------------------- app */
export async function boot(opts = {}) {
  const app = new App(opts);
  window.__app = app;
  try { await app.init(); } catch (e) { console.error(e); UI.fail(e.message || String(e)); throw e; }
  return app;
}

class App {
  constructor(opts) {
    this.opts = opts; this.build = opts.build || 'dev';
    const s = load(SAVE_KEY) || {};
    this.settings = s;
    this.presetName = opts.preset || s.preset || autoPreset();
    if (!GRAPHICS[this.presetName]) this.presetName = 'medium';
    this.P = GRAPHICS[this.presetName];
    this.timeName = s.time || 'midday';
    this.visited = new Set((load(STAMP_KEY) || []).filter(x => typeof x === 'string'));
    this.audio = new Ambience(s.audio);
    this.input = { x: 0, y: 0, lookX: 0, lookY: 0, zoom: 1, sprint: false, panX: 0, panZ: 0 };
    this.keys = {}; this.t = 0; this.frames = 0; this.fpsAcc = 0; this.fps = 0; this.hideUI = false; this.photo = false;
  }

  async init() {
    const W = this.world = await loadPark({ base: '', build: this.build, preset: this.presetName, canvas: $('c'), ui: UI,
      onContextLost: () => { this.lost = true; $('glLost').classList.add('on'); this.saveResume(); } });
    for (const k of ['loader', 'renderer', 'scene', 'camera', 'H', 'data', 'splat', 'water', 'atmo', 'trees', 'grass', 'col', 'airColliders', 'composer', 'aoPass', 'maxPR', 'pr', 'inSlice']) this[k] = W[k];
    const { F } = this.data, H = this.H, camera = this.camera, r = this.renderer, scene = this.scene, col = this.col, bridges = W.bridges;
    addEventListener('resize', () => this.resize());

    /* player: start just inside the George St gatehouse, looking along the old George St axis towards Old Government House */
    const S = F.slice;
    const resume = load('ppark-v3-resume'); try { sessionStorage.removeItem('x'); } catch { }
    this.player = new Player(scene, H, col, { start: [470.5, 303.5], yaw: Math.atan2(470.5 - 229, 303.5 - 238) * 0 + 1.315, bounds: [S[0] + 2, S[1] + 2, S[2] - 2, S[3] - 2], water: F.terrain.water, decks: bridges.decks });
    this.player.blockers = W.blockers;
    if (resume && Date.now() - resume.t < 120000) { this.player.teleport(resume.x, resume.z, resume.yaw); localStorage.removeItem('ppark-v3-resume'); }
    if (this.settings.distance) this.player.distance = this.settings.distance;

    /* people and wildlife */
    this.spawnLife();

    /* UI + input */
    this.hud = new HUD(this);
    this.bindInput();
    this.setTime(this.timeName, true);
    this.tour = new Tour(this);
    this.wild = new FlyingFoxMode(this);
    this.resize();
    // warm up: compile shaders before the first visible frame to avoid a hitch
    this.trees.update(camera, 0, true); this.player.update(0.016, this.input, camera);
    try { r.compile(scene, camera); } catch { }
    UI.ready(() => this.start());
  }

  start() {
    this.started = true; this.audio.start(); window.PPV2.started = true;
    this.clock = new THREE.Timer(); this.clock.connect?.(document); this.renderer.setAnimationLoop(() => this.frame());
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register(`sw.js?v=${this.build}`).catch(() => { });
    this.hud.toast('Welcome to Parramatta Park — George St entrance');
    if (/[?&]bench(=|&|$)/.test(location.search)) this.startBench();
    if (/[?&]wild=ghff/.test(location.search) || window.PPV2.wildStart) this.wild.start();
  }

  /* ------------------------------------------------ benchmark: fixed cycling route, frame-time statistics */
  startBench() {
    const p = this.player; if (p.view === 'aerial') this.toggleAerial(); p.view = 'third'; p.setMode('bike');
    p.teleport(470.5, 303.5, 1.315); this.setTime('midday', true); this.hud.hideCard();
    this.bench = { route: [[404, 284], [300, 258], [266, 246], [255, 200], [240, 150], [234, 142]], i: 0, t: 0, dts: [], tLoad: (window.PPV2.tReady || 0) / 1000 };
    this.hud.toast('Benchmark running — about 75 s, please don’t touch the screen');
  }
  benchStep(dt) {
    const B = this.bench, p = this.player; B.t += dt; if (B.t > 1.5) B.dts.push(dt);       // skip the first 1.5 s (warm-up)
    if (B.t > 110) return this.endBench();
    const [tx, tz] = B.route[B.i], dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz);
    if (d < 5) { B.i++; if (B.i >= B.route.length) return this.endBench(); }
    const want = Math.atan2(-dx, -dz); let diff = ((want - p.camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; p.camYaw += diff * Math.min(1, dt * 3);
    this.input.y = 1; this.input.x = 0;
  }
  endBench() {
    const B = this.bench; this.bench = null; this.input.y = 0;
    const f = B.dts.map(d => 1 / d).sort((a, b) => a - b), q = k => f[Math.min(f.length - 1, Math.floor(f.length * k))] || 0;
    const gl = this.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const info = this.renderer.info.render;
    const res = { when: new Date().toISOString(), build: this.build, preset: this.presetName, loadSeconds: +B.tLoad.toFixed(1), frames: f.length, seconds: +B.t.toFixed(1),
      medianFps: +q(0.5).toFixed(1), fps1Low: +q(0.01).toFixed(1), fps5Low: +q(0.05).toFixed(1), minFps: +(f[0] || 0).toFixed(1), pixelRatioEnd: +this.pr.toFixed(2),
      drawCalls: info.calls, triangles: info.triangles, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/a', screen: `${screen.width}x${screen.height}@${devicePixelRatio}`, ua: navigator.userAgent };
    const txt = JSON.stringify(res, null, 1);
    const el = document.getElementById('benchOut'); el.querySelector('pre').textContent = txt; el.classList.add('on');
    document.getElementById('benchCopy').onclick = () => navigator.clipboard?.writeText(txt).then(() => this.hud.toast('Copied'), () => this.hud.toast('Select the text and copy it'));
    try { localStorage.setItem('ppark-v3-bench', txt); } catch { }
  }

  /* ------------------------------------------------ life: pedestrians, cyclists, ibis, ducks */
  spawnLife() { this.life = new ParkLife(this.world, this.scene); this.people = this.life.people; this.birds = this.life.birds; this.ducks = this.life.ducks; }
  updateLife(dt) { this.life.update(dt, this.camera.position, this.player.pos); }

  /* ------------------------------------------------ input */
  bindInput() {
    const cv = $('c'), I = this.input;
    addEventListener('keydown', e => {
      if (e.target.closest?.('input,select,textarea')) return;
      this.keys[e.code] = true;
      const k = e.code;
      if (k === 'Space') e.preventDefault();
      if (this.wild?.active) { if (k === 'Escape') this.wild.stop(); return; }
      if (k === 'KeyB') this.toggleBike(); if (k === 'KeyV') this.cycleView(); if (k === 'KeyF') this.toggleAerial(); if (k === 'KeyT') this.cycleTime();
      if (k === 'KeyH') this.setHideUI(!this.hideUI); if (k === 'KeyP') this.setPhoto(!this.photo); if (k === 'KeyM') this.hud.passport(); if (k === 'KeyG') this.toggleTour();
      if (k === 'Escape') { this.hud.hideCard(); $('pass').classList.remove('on'); $('menu').classList.remove('on'); if (this.photo) this.setPhoto(false); }
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    const ptr = new Map(); let joy = null, pinch = 0;
    const joyB = $('joyB'), joyK = $('joyK');
    cv.addEventListener('pointerdown', e => {
      try { cv.setPointerCapture?.(e.pointerId); } catch { } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
      this.audio.start();
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42 && !joy && this.player.view !== 'aerial') { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; joyB.style.display = 'block'; joyB.style.left = e.clientX + 'px'; joyB.style.top = e.clientY + 'px'; }
    });
    cv.addEventListener('pointermove', e => {
      const p = ptr.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (joy && e.pointerId === joy.id) { let jx = e.clientX - joy.x, jy = e.clientY - joy.y; const l = Math.hypot(jx, jy), m = 52; if (l > m) { jx *= m / l; jy *= m / l; } this.joy = [jx / m, -jy / m]; joyK.style.transform = `translate(${jx}px,${jy}px)`; return; }
      const others = [...ptr.entries()].filter(([id]) => id !== joy?.id);
      if (others.length >= 2) {      // pinch zoom / two-finger pan
        const [a, b] = others.map(([, v]) => v), d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) I.zoom *= pinch / d; pinch = d;
        if (this.player.view === 'aerial') { I.panX -= dx * 0.5; I.panZ -= dy * 0.5; }
        return;
      }
      if (this.player.view === 'aerial' && e.pointerType === 'mouse' && e.buttons === 2) { I.panX -= dx; I.panZ -= dy; return; }
      I.lookX += dx * 0.005; I.lookY += dy * 0.004;
    });
    const end = e => { ptr.delete(e.pointerId); pinch = 0; if (joy && e.pointerId === joy.id) { joy = null; this.joy = null; joyB.style.display = 'none'; joyK.style.transform = ''; } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { I.zoom *= Math.exp(e.deltaY * 0.001); e.preventDefault(); }, { passive: false });
    // Wild mode controls
    const fb = $('wildFlap'), setFlap = v => e => { e.preventDefault(); this.flapHeld = v; this.audio.start(); };
    fb.addEventListener('pointerdown', setFlap(true)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) fb.addEventListener(ev, setFlap(false));
    $('bWild').onclick = () => { $('wildList').innerHTML = ANIMALS.map(a => `<button class="animal${a.ready ? '' : ' soon'}" data-id="${a.id}" ${a.ready ? '' : 'disabled'}><b>${a.name}</b><i>${a.sci}</i><span>${a.blurb}</span></button>`).join(''); $('wildPick').classList.add('on'); };
    $('wildList').onclick = e => { const b = e.target.closest('.animal'); if (!b || b.disabled) return; $('wildPick').classList.remove('on'); this.wild.start(); };
    $('wildPickX').onclick = () => $('wildPick').classList.remove('on');
    $('wildExit').onclick = () => this.wild.stop();
    $('wildAgain').onclick = () => { this.wild.stop(false); this.wild.start(); };
    $('wildBack').onclick = () => this.wild.stop();
  }
  readInput() {
    const k = this.keys, I = this.input; let x = 0, y = 0;
    if (k.KeyW || k.ArrowUp) y += 1; if (k.KeyS || k.ArrowDown) y -= 1; if (k.KeyA || k.ArrowLeft) x -= 1; if (k.KeyD || k.ArrowRight) x += 1;
    if (this.joy) { x += this.joy[0]; y += this.joy[1]; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    I.flap = !!k.Space || !!this.flapHeld;
    I.x = x; I.y = y; I.sprint = !!(k.ShiftLeft || k.ShiftRight) || (this.joy && Math.hypot(...this.joy) > 0.97);
    if (k.KeyQ) I.lookX -= 0.03; if (k.KeyE) I.lookX += 0.03;
  }

  /* ------------------------------------------------ modes */
  cycleView() { const p = this.player; if (p.view === 'aerial') this.toggleAerial(); p.view = p.view === 'third' ? 'first' : 'third'; p.first = true; $('bView').textContent = p.view === 'first' ? '1st' : '3rd'; this.hud.toast(p.view === 'first' ? 'First-person view' : 'Third-person view'); }
  toggleBike() { const p = this.player; p.setMode(p.mode === 'bike' ? 'walk' : 'bike'); $('bBike').setAttribute('aria-pressed', p.mode === 'bike'); this.hud.toast(p.mode === 'bike' ? 'Cycling (5.5 m/s, hold Shift / push joystick fully for 8 m/s)' : 'Walking (1.4 m/s, Shift to jog)'); }
  toggleAerial() {
    const p = this.player;
    if (p.view === 'aerial') { p.view = this.prevView || 'third'; p.first = true; } else { this.prevView = p.view; p.view = 'aerial'; p.aerial.focus.copy(p.pos); p.aerial.yaw = p.camYaw; p.camPos.copy(this.camera.position); }
    $('bAerial').setAttribute('aria-pressed', p.view === 'aerial'); $('joyB').style.display = 'none'; this.joy = null;
  }
  cycleTime() { const order = ['morning', 'midday', 'golden', 'dusk', 'night']; const i = order.indexOf(this.timeName); this.setTime(order[(i + 1) % order.length]); }
  setTime(name, quiet) {
    this.timeName = name; $('qTime').value = name;
    this.date = presetDate(name); this.applySun(); if (!quiet) this.hud.toast(`${TIME[name].label} · ${fmtSydneyTime(this.date)} Sydney time`);
    const off = sydneyOffsetHours(this.date), l = new Date(this.date.getTime() + off * 3600000); $('photoTime').value = l.getUTCHours() + l.getUTCMinutes() / 60;
    this.saveSettings();
  }
  setHours(h) { this.date = sydneyDate(new Date(), h); this.applySun(); }
  applySun() {
    const s = this.atmo.set(this.date); this.day = s.day;
    this.trees?.setDaylight(s.day, this.atmo.night);
    $('clock').textContent = fmtSydneyTime(this.date);
  }
  setHideUI(v) { this.hideUI = v; document.body.classList.toggle('noui', v); }
  setPhoto(v) { this.photo = v; document.body.classList.toggle('photo', v); if (v && this.player.view !== 'aerial') { this.photoPrev = this.player.view; } }
  screenshot() {
    if (this.composer) this.composer.render(0); else this.renderer.render(this.scene, this.camera);
    this.renderer.domElement.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `parramatta-park-${Date.now()}.png`; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png');
  }
  changePreset(name) { this.settings.preset = name; this.saveSettings(); this.saveResume(); location.reload(); }
  toggleTour() { this.tour.toggle(); $('bTour').setAttribute('aria-pressed', this.tour.active); }
  travelTo(l) { const p = this.player; if (p.view === 'aerial') this.toggleAerial(); const a = l.travel || [l.x + 6, l.z + 6]; this.safeTeleport(a[0], a[1]); }
  tapTravel(x, z) {
    if (this.player.view === 'aerial') { this.player.aerial.focus.set(x, this.H(x, z), z); return; }
    if (!this.inSlice(x, z)) { this.hud.toast('That spot is outside the preview area'); return; }
    if (!this.safeTeleport(x, z)) this.hud.toast('Can’t stand there — try a path or lawn');
  }
  safeTeleport(x, z) {
    for (let r = 0; r < 30; r += 1.5) for (let a = 0; a < 6.28; a += 0.7) {
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, q = { x: px, z: pz }; this.col.resolve(q, 0.4);
      if (Math.hypot(q.x - px, q.z - pz) < 0.01 && this.player.walkable(px, pz)) { this.player.teleport(px, pz); return true; }
    }
    return false;
  }
  saveSettings() { store(SAVE_KEY, { preset: this.settings.preset, time: this.timeName, audio: this.audio.levels, distance: Math.round(this.player?.distance || 0) }); }
  saveResume() { if (this.player) store('ppark-v3-resume', { x: this.player.pos.x, z: this.player.pos.z, yaw: this.player.heading, t: Date.now() }); }
  resize() { const r = this.renderer; if (!r) return; r.setSize(innerWidth, innerHeight, false); if (this.composer) { this.composer.setPixelRatio(this.pr); this.composer.setSize(innerWidth, innerHeight); } this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); this.hud && (this.hud.bg = null); }

  /* ------------------------------------------------ loop */
  frame() {
    if (this.lost) return;
    this.clock.update(); const dt = Math.min(0.05, this.clock.getDelta()); this.t += dt;
    this.readInput();
    const p = this.player;
    const W = this.wild && this.wild.active;
    if (W) this.wild.update(dt, this.input);
    else { if (this.bench) this.benchStep(dt); p.update(dt, this.input, this.camera); }
    this.input.lookX = this.input.lookY = 0; this.input.zoom = 1; this.input.panX = this.input.panZ = 0;
    if (this.timeName === 'live' && (this.liveAcc = (this.liveAcc || 0) + dt) > 30) { this.liveAcc = 0; this.date = new Date(); this.applySun(); }
    wind.time.value = this.t; this.water.userData.uniforms.time.value = this.t;
    const focus = W ? this.wild.pos : p.view === 'aerial' ? p.aerial.focus : p.pos;
    this.atmo.follow(focus, dt, this.t);
    this.trees.update(this.camera, dt);
    const lowView = W ? this.wild.pos.y - this.H(this.wild.pos.x, this.wild.pos.z) < 20 : p.view !== 'aerial';
    if (this.grass && lowView) this.grass.update(focus);
    if (this.grass) this.grass.mesh.visible = this.grass.leaves.visible = lowView;
    this.updateLife(dt);
    // footsteps & audio context
    if (!W && p.stepped) { const sp = this.splat(p.pos.x, p.pos.z) || [0, 1, 0, 0]; const surf = sp[1] > 0.5 ? 'asphalt' : sp[0] > 0.5 ? 'gravel' : 'grass'; this.audio.step(surf, p.vel); }
    if ((this.audioAcc = (this.audioAcc || 0) + dt) > 0.25) {
      this.audioAcc = 0;
      const rd = Math.min(...this.data.F.river[0].filter((_, i) => i % 3 === 0).map(([x, z]) => Math.hypot(x - focus.x, z - focus.z)));
      this.audio.update(0.25, { riverDist: Math.max(0, rd - 10), cityDist: Math.max(0, 495 - focus.x) + Math.abs(Math.min(0, focus.z - 240)) * 0.3, day: this.day || 1, wind: 0.5 + 0.5 * Math.sin(this.t * 0.05) });
      if (!W) { this.checkStamps(); this.tour.update(); }
    }
    if (W) { this.hud.drawMini({ pos: this.wild.pos, heading: this.wild.yaw }, this.wild.yaw + this.wild.camYawOff); this.hud.setStatus(p.distance, 'Flying-fox · Parramatta Park'); }
    else { this.hud.drawMini(p, p.view === 'aerial' ? p.aerial.yaw : p.camYaw); this.hud.setStatus(p.distance, this.placeName()); }
    if (this.composer) this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
    // dynamic resolution (Low/Medium): keep frame time near 33 ms on phones
    this.frames++; this.fpsAcc += dt;
    if (this.fpsAcc > 1.5) {
      this.fps = this.frames / this.fpsAcc; this.frames = 0; this.fpsAcc = 0; $('fps').textContent = `${Math.round(this.fps)} fps · ${this.presetName}`;
      if (this.P.dyn) { const target = this.fps < 27 ? this.pr * 0.85 : this.fps > 50 ? this.pr * 1.1 : this.pr; const np = Math.max(0.55, Math.min(this.maxPR, target)); if (Math.abs(np - this.pr) > 0.04) { this.pr = np; this.renderer.setPixelRatio(np); this.resize(); } }
      this.saveSettings();
    }
  }
  // deterministic simulation step (no rendering) — used by automated tests so results don't depend on GPU speed
  step(n = 30, dt = 1 / 30) {
    for (let i = 0; i < n; i++) { this.readInput(); if (this.wild?.active) this.wild.update(dt, this.input); else this.player.update(dt, this.input, this.camera); this.input.lookX = this.input.lookY = 0; this.input.zoom = 1; this.input.panX = this.input.panZ = 0; if (i % 8 === 0 && !this.wild?.active) this.checkStamps(); }
  }
  placeName() {
    const p = this.player.pos; let best = null, bd = 1e9;
    for (const l of this.data.landmarks) { const d = Math.hypot(l.x - p.x, l.z - p.z); if (d < l.r * 1.4 && d < bd) { bd = d; best = l.name; } }
    if (best) return best;
    if (this.player.view === 'aerial') return 'Aerial view';
    return this.player.mode === 'bike' ? 'Cycling in Parramatta Park' : 'Parramatta Park';
  }
  checkStamps() {
    const p = this.player.pos;
    for (const l of this.data.landmarks) {
      if (!this.inSlice(l.x, l.z)) continue;
      const near = Math.hypot(l.x - p.x, l.z - p.z) < l.r;
      if (near && !this.visited.has(l.id)) { this.visited.add(l.id); store(STAMP_KEY, [...this.visited]); this.hud.toast('+ Stamp: ' + l.name); this.hud.card(l, true); }
      else if (near && this.nearId !== l.id && this.hud.cardFor !== l.id && !this.photo) this.hud.card(l, false);
      if (near) this.nearId = l.id; else if (this.nearId === l.id) { this.nearId = null; if (this.hud.cardFor === l.id) this.hud.hideCard(); }
    }
  }
}

/* ---------------------------------------------------------------- guided heritage walk (slice) */
class Tour {
  constructor(app) {
    this.app = app; this.active = false; this.i = 0;
    this.stops = [
      { x: 478, z: 306, name: 'George St Gatehouse', text: 'Start under the 1885 Tudor gatehouse. Look for the red brick, cream dressings and the oriel window above the carriage arch.' },
      { x: 405, z: 284, name: 'The George Street axis', text: 'The old line of George Street continues as a path straight up the rise to Old Government House — the house faces down this vista towards the river town.' },
      { x: 262, z: 248, name: 'Old Government House', text: 'The portico (c.1816) is attributed to convict architect Francis Greenway. Note the shuttered windows and the deep eaves of the low hipped roof.' },
      { x: 76, z: 101, name: 'The Crescent', text: 'A natural amphitheatre curving down to the river. The terrain here comes from NSW Spatial Services elevation data.' },
      { x: 224, z: 98, name: 'River viewpoint', text: 'The Burramatta (Parramatta River). The water surface follows the mapped NSW river boundary.' },
    ];
  }
  toggle() { this.active = !this.active; this.i = 0; $('tour').classList.toggle('on', this.active); if (this.active) this.show(); }
  current() { return this.active ? this.stops[this.i] : null; }
  show() { const s = this.stops[this.i]; $('tourTxt').innerHTML = `<b>Stop ${this.i + 1}/${this.stops.length}: ${s.name}</b><br>${s.text}`; }
  update() {
    if (!this.active) return; const s = this.stops[this.i], p = this.app.player.pos, d = Math.hypot(s.x - p.x, s.z - p.z);
    const brg = (Math.atan2(s.x - p.x, -(s.z - p.z)) * 180 / Math.PI + 360) % 360;
    $('tourDist').textContent = `${Math.round(d)} m · bearing ${Math.round(brg)}°`;
    if (d < 14) { if (this.i < this.stops.length - 1) { this.i++; this.show(); this.app.hud.toast('Next stop: ' + this.stops[this.i].name); } else { this.app.hud.toast('Tour complete'); this.toggle(); $('bTour').setAttribute('aria-pressed', false); } }
  }
}
