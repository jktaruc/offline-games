// Parramatta Park v3 — digital twin vertical slice (George St entrance → Old Government House → river viewpoint).
import * as THREE from './vendor/three-bundle.min.js';
import { GLTFLoader, MeshoptDecoder, EffectComposer, RenderPass, GTAOPass, OutputPass } from './vendor/three-bundle.min.js';
import { HeightField, makeHeight, texLoader, buildSliceTerrain, buildParkTerrain, noiseTexture, waterNormalTexture, buildWater, Atmosphere, buildGenericBuildings, buildFurniture, buildBridges } from './world.js';
import { buildOGH, buildGatehouse } from './landmarks.js';
import { Trees, Grass, wind } from './vegetation.js';
import { Player, Colliders, makePerson, animatePerson, makeBike, pip } from './player.js';
import { Ambience } from './audio.js';
import { HUD } from './ui.js';
import { FlyingFoxMode, ANIMALS } from './wildlife.js';
import { presetDate, PRESETS as TIME, sydneyDate, sydneyOffsetHours, fmtSydneyTime } from './sun.js';

const $ = id => document.getElementById(id);
const UI = window.PPV2;                         // bootstrap API from index.html (progress, errors, fallback)

export const GRAPHICS = {
  low:    { label: 'Low',    pr: 0.85, shadows: 0,    shadowRange: 0,   normalMaps: false, tex: '512', terrainStep: 2, parkStep: 3, grass: 0,    treeHi: 0,   treeLo: 55,  treeFar: 900,  fog: 0.0016, clouds: false, aa: false, msaa: false, dyn: true },
  medium: { label: 'Medium', pr: 1.5,  shadows: 1024, shadowRange: 45,  normalMaps: true,  tex: '512', terrainStep: 1, parkStep: 2, grass: 650,  treeHi: 28,  treeLo: 95,  treeFar: 1300, fog: 0.0013, clouds: true,  aa: false, msaa: false, dyn: true },
  high:   { label: 'High',   pr: 2,    shadows: 2048, shadowRange: 70,  normalMaps: true,  tex: '1k',  terrainStep: 1, parkStep: 1, grass: 1500, treeHi: 60,  treeLo: 170, treeFar: 1900, fog: 0.0011, clouds: true,  aa: true,  msaa: false, dyn: false, ao: true },
  ultra:  { label: 'Ultra',  pr: 2,    shadows: 4096, shadowRange: 110, normalMaps: true,  tex: '1k',  terrainStep: 1, parkStep: 1, grass: 2800, treeHi: 110, treeLo: 280, treeFar: 2600, fog: 0.0010, clouds: true,  aa: true,  msaa: true,  dyn: false, ao: true },
};
function autoPreset() {
  const touch = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4;
  if (mem <= 2) return 'low';
  return touch ? 'medium' : 'high';
}
const SAVE_KEY = 'ppark-v3', STAMP_KEY = 'ppark-stamps';     // stamps shared with v1 (same ids, same key)
const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };

/* ---------------------------------------------------------------- asset loading with progress, timeouts and retry */
class Loader {
  constructor(manifest, build) { this.m = manifest; this.build = build; this.done = 0; this.total = 0; this.parts = new Map(); }
  size(path) { return this.m.files[path] || 50000; }
  report(path, bytes) { this.parts.set(path, bytes); let d = 0; for (const v of this.parts.values()) d += v; UI.progress(d / this.total, path); }
  plan(paths) { this.total = paths.reduce((a, p) => a + this.size(p), 0); }
  async fetch(path, type = 'arrayBuffer', timeout = 30000) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
      try {
        const r = await fetch(`${path}?v=${this.build}`, { signal: ctl.signal });
        if (!r.ok) throw new Error(`${r.status} ${path}`);
        let buf;
        if (r.body && r.body.getReader) {
          const rd = r.body.getReader(), chunks = []; let n = 0;
          for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); n += value.length; this.report(path, Math.min(n, this.size(path))); }
          buf = new Uint8Array(n); let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
          buf = buf.buffer;
        } else buf = await r.arrayBuffer();
        clearTimeout(tm); this.report(path, this.size(path));
        return type === 'json' ? JSON.parse(new TextDecoder().decode(buf)) : buf;
      } catch (e) {
        clearTimeout(tm); if (attempt === 2) throw new Error(`Could not load ${path} (${e.name === 'AbortError' ? 'timed out' : e.message})`);
        await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
      }
    }
  }
  image(path) {          // decoded <img> for textures that are needed CPU-side
    return this.fetch(path).then(buf => new Promise((res, rej) => { const img = new Image(); const url = URL.createObjectURL(new Blob([buf])); img.onload = () => { res(img); }; img.onerror = () => rej(new Error('Bad image ' + path)); img.src = url; }));
  }
}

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
  inSlice(x, z) { const s = this.data.F.slice; return x > s[0] && z > s[1] && x < s[2] && z < s[3]; }

  async init() {
    UI.status('Checking graphics…');
    const manifest = await fetch(`data/manifest.json?v=${this.build}`).then(r => r.json()).catch(() => ({ files: {} }));
    const L = this.loader = new Loader(manifest, this.build);
    const texDir = `assets/tex/${this.P.tex}/`;
    const texNames = ['grass_d', 'grass2_d', 'gravel_d', 'asphalt_d', 'riverbank_d', 'litter_d', 'plaster_d', 'brick_d', 'sandstone_d', 'roof_slate_d', 'timber_d']
      .concat(this.P.normalMaps ? ['grass_n', 'gravel_n', 'asphalt_n', 'riverbank_n', 'litter_n', 'plaster_n', 'brick_n', 'roof_slate_n'] : []);
    const treeFiles = ['gum_tall', 'gum_med', 'fig', 'paperbark', 'gum_spread'].flatMap(n => [`assets/trees/${n}.glb`, `assets/trees/${n}_lo.glb`]);
    const barkFiles = ['bark_euc_d', 'bark_fig_d'].concat(this.P.normalMaps ? ['bark_euc_n', 'bark_fig_n'] : []).map(n => `assets/trees/tex/${n}.jpg`).concat(['assets/trees/tex/leaf_euc.png']);
    const essentials = ['data/features.json', 'data/park_v1.json', 'data/trees.json', 'data/landmarks.json', 'data/terrain_slice.bin', 'data/terrain_park.bin', 'data/splat_slice.png', 'data/ground_park.jpg', 'data/ground_park.json',
      ...texNames.map(n => texDir + n + '.jpg'), ...treeFiles, ...barkFiles];
    L.plan(essentials);
    UI.status('Downloading park data…');
    const [F, V1, trees, landmarks, tSlice, tPark, splatImg, groundImg, groundMeta] = await Promise.all([
      L.fetch('data/features.json', 'json'), L.fetch('data/park_v1.json', 'json'), L.fetch('data/trees.json', 'json'), L.fetch('data/landmarks.json', 'json'),
      L.fetch('data/terrain_slice.bin'), L.fetch('data/terrain_park.bin'), L.image('data/splat_slice.png'), L.image('data/ground_park.jpg'), L.fetch('data/ground_park.json', 'json')]);
    this.data = { F, V1, trees, landmarks };
    // textures (images decoded off the network loader so progress is real)
    const imgs = {}; await Promise.all([...texNames.map(n => texDir + n + '.jpg'), ...barkFiles].map(async p => { imgs[p] = await L.image(p); }));
    const gltfBufs = {}; await Promise.all(treeFiles.map(async p => { gltfBufs[p] = await L.fetch(p); }));
    UI.status('Building the park…'); UI.progress(1, '');
    await new Promise(r => setTimeout(r, 30));

    /* renderer */
    const canvas = $('c');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.P.aa, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.maxPR = Math.min(devicePixelRatio || 1, this.P.pr); this.pr = this.maxPR; r.setPixelRatio(this.pr);
    r.setSize(innerWidth, innerHeight, false);
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
    r.shadowMap.enabled = this.P.shadows > 0; r.shadowMap.type = THREE.PCFShadowMap;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; $('glLost').classList.add('on'); this.saveResume(); });
    canvas.addEventListener('webglcontextrestored', () => { location.reload(); });
    const scene = this.scene = new THREE.Scene();
    const camera = this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.15, 6000);
    addEventListener('resize', () => this.resize());
    const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
    const tex = (name, srgb = true) => {
      const key = name + srgb; this._tex ||= {}; if (this._tex[key]) return this._tex[key];
      const img = imgs[texDir + name] || imgs[texDir + name.replace(/\.jpg$/, '') + '.jpg'];
      const t = new THREE.Texture(img); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (!img) console.warn('missing texture', name);
      return (this._tex[key] = t);
    };

    /* terrain */
    const sliceHF = new HeightField({ ...F.terrain.slice }, tSlice), parkHF = new HeightField({ ...F.terrain.park }, tPark);
    const H = this.H = makeHeight(sliceHF, parkHF);
    const splatTex = new THREE.Texture(splatImg); splatTex.needsUpdate = true; splatTex.colorSpace = THREE.NoColorSpace; splatTex.flipY = false;
    const noise = noiseTexture(256);
    scene.add(buildSliceTerrain(sliceHF, splatTex, tex, this.P, noise));
    const groundTex = new THREE.Texture(groundImg); groundTex.needsUpdate = true;
    scene.add(buildParkTerrain(parkHF, sliceHF, groundTex, groundMeta, tex, this.P));
    // CPU splat sampler for grass placement and footstep surfaces
    { const c = document.createElement('canvas'); c.width = splatImg.width; c.height = splatImg.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(splatImg, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data, [x0, z0, x1, z1] = F.slice, sx = c.width / (x1 - x0), sz = c.height / (z1 - z0);
      this.splat = (x, z) => { const i = Math.floor((x - x0) * sx), j = Math.floor((z - z0) * sz); if (i < 0 || j < 0 || i >= c.width || j >= c.height) return null; const k = (j * c.width + i) * 4; return [d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, d[k + 3] / 255]; }; }

    /* water */
    this.water = buildWater(F.river, F.terrain.water, waterNormalTexture(256)); scene.add(this.water);

    /* atmosphere */
    this.atmo = new Atmosphere(r, scene, this.P);

    /* buildings */
    const footprint = id => F.buildings.find(b => b.id === id)?.pts || [];
    const ctx = { tex: (n, s) => tex(n, s), H, normalMaps: this.P.normalMaps, footprint };
    const ogh = buildOGH(ctx), gate = buildGatehouse(ctx);
    scene.add(ogh.group, gate.group);
    const skip = new Set([214519085, 214519091, 214519092, 925449560]);
    const gen = buildGenericBuildings(F, H, tex, skip, this.P); scene.add(gen.group);
    const furn = buildFurniture(F, H, tex); scene.add(furn.group);
    const bridges = buildBridges(F, H, F.terrain.water, tex); scene.add(bridges.group);

    /* vegetation */
    const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
    const gltfs = {};
    for (const p of treeFiles) {
      const g = await gl.parseAsync(gltfBufs[p], '');
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (o.isMesh) {                          // dequantise + bake node transform (gltfpack quantisation)
        const src = o.geometry, geo = new THREE.BufferGeometry();
        for (const a of ['position', 'normal', 'uv']) { const at = src.attributes[a]; if (!at) continue; const n = at.count, sz = at.itemSize, out = new Float32Array(n * sz);
          for (let i = 0; i < n; i++) for (let k = 0; k < sz; k++) out[i * sz + k] = at.getComponent(i, k);
          geo.setAttribute(a, new THREE.BufferAttribute(out, sz)); }
        if (src.index) geo.setIndex(Array.from(src.index.array));
        geo.applyMatrix4(o.matrixWorld); if (geo.attributes.normal) geo.attributes.normal.normalize?.();
        o.geometry = geo; o.name = (o.material?.name || o.name || '').toLowerCase().includes('lea') ? 'leaves' : 'bark'; } });
      gltfs[p.split('/').pop().replace('.glb', '')] = g;
    }
    const bt = n => { const t = new THREE.Texture(imgs[`assets/trees/tex/${n}.jpg`] || imgs[`assets/trees/tex/${n}.png`]); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = /_n$/.test(n) ? THREE.NoColorSpace : THREE.SRGBColorSpace; return (imgs[`assets/trees/tex/${n}.jpg`] || imgs[`assets/trees/tex/${n}.png`]) ? t : null; };
    this.trees = new Trees(scene, r, gltfs, { gum: bt('bark_euc_d'), fig: bt('bark_fig_d'), gumN: bt('bark_euc_n'), figN: bt('bark_fig_n'), leafEuc: bt('leaf_euc') }, trees, H, this.P);
    this.grass = this.P.grass ? new Grass(scene, H, this.splat, this.P, F.terrain.water) : null;

    /* colliders */
    const col = this.col = new Colliders();
    for (const c of [...ogh.colliders, ...gate.colliders, ...gen.colliders, ...furn.colliders, ...this.trees.colliders]) col.insert(c);

    /* player: start just inside the George St gatehouse, looking along the old George St axis towards Old Government House */
    const S = F.slice;
    const resume = load('ppark-v3-resume'); try { sessionStorage.removeItem('x'); } catch { }
    this.player = new Player(scene, H, col, { start: [470.5, 303.5], yaw: Math.atan2(470.5 - 229, 303.5 - 238) * 0 + 1.315, bounds: [S[0] + 2, S[1] + 2, S[2] - 2, S[3] - 2], water: F.terrain.water, decks: bridges.decks });
    this.player.blockers = [ogh.group, gate.group, gen.group];
    if (resume && Date.now() - resume.t < 120000) { this.player.teleport(resume.x, resume.z, resume.yaw); localStorage.removeItem('ppark-v3-resume'); }
    if (this.settings.distance) this.player.distance = this.settings.distance;

    /* people and wildlife */
    this.spawnLife();

    /* UI + input */
    this.hud = new HUD(this);
    this.bindInput();
    this.setTime(this.timeName, true);
    this.tour = new Tour(this);
    // flight colliders for Wild mode: building prisms (footprint + roof height) in the detailed slice
    const prism = (poly, top) => ({ poly, top, x0: Math.min(...poly.map(q => q[0])), x1: Math.max(...poly.map(q => q[0])), z0: Math.min(...poly.map(q => q[1])), z1: Math.max(...poly.map(q => q[1])) });
    this.airColliders = F.buildings.filter(b => b.b !== 'roof' && b.pts.length > 2).map(b => { let y = 1e9; for (const [x, z] of b.pts) y = Math.min(y, H(x, z));
      const small = b.hist || /cottage|gatehouse/.test(b.b) || b.h <= 3.6; return prism(b.pts, y + (b.id === 214519085 ? 11.5 : b.id === 925449560 ? 14.5 : small ? 6.5 : b.h + 1)); });
    this.wild = new FlyingFoxMode(this);
    // screen-space ambient occlusion (High/Ultra only; Low/Medium rely on the cheap contact shading in materials)
    if (this.P.ao) { try {
      const c = this.composer = new EffectComposer(r); c.addPass(new RenderPass(scene, camera));
      const ao = this.aoPass = new GTAOPass(scene, camera, innerWidth, innerHeight); ao.blendIntensity = 0.85; ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: this.presetName === 'ultra' ? 16 : 10 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      c.addPass(ao); c.addPass(new OutputPass());
    } catch (e) { console.warn('AO disabled', e); this.composer = null; } }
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
  spawnLife() {
    const F = this.data.F, H = this.H; let s = 42; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const routes = F.paths.filter(p => /footway|path|pedestrian|cycleway/.test(p.h) && this.inSlice(...p.pts[0]) && p.pts.length > 2 && !p.bridge)
      .map(p => { let L = 0; const cum = [0]; for (let i = 1; i < p.pts.length; i++) { L += Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1]); cum.push(L); } return { p, L, cum }; })
      .filter(r => r.L > 60).sort((a, b) => b.L - a.L).slice(0, 14);
    const shirts = [0xb84a3c, 0x3d6b4f, 0xd9c27a, 0x5a6fa8, 0xe8e4dc, 0x7a4f7f, 0x2e2e33, 0xc77b30];
    this.people = [];
    for (let i = 0; i < Math.min(9, routes.length); i++) {
      const route = routes[i % routes.length], bike = i >= 7 && /cycleway/.test(route.p.h) || i === 8;
      const m = makePerson({ shirt: shirts[i % shirts.length], pants: [0x2c2f36, 0x4a4a52, 0x6b5a45][i % 3], hair: [0x3a2a1e, 0x1a1a1a, 0x8a6a3a, 0x9a9a9a][i % 4], skin: [0xc99a76, 0x8d5e3c, 0xe0b897, 0x6b4428][i % 4] });
      this.scene.add(m); const b = bike ? makeBike() : null; if (b) this.scene.add(b);
      this.people.push({ m, b, route, s: rnd() * route.L, dir: rnd() < 0.5 ? 1 : -1, v: bike ? 4.5 : 1.15 + rnd() * 0.35, phase: rnd() * 6, off: (rnd() - 0.5) * 1.2 });
    }
    // Australian white ibis on the lawns near the paths (simple stylised model)
    const ibisMat = new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.8 }), black = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.7 });
    this.birds = [];
    const homes = [[455, 300], [330, 262], [268, 252], [395, 285], [290, 300]];
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), ibisMat); body.scale.set(0.8, 0.75, 1.5); body.position.y = 0.42; g.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.32, 6), black); neck.position.set(0, 0.6, 0.22); neck.rotation.x = 0.5; g.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), black); head.position.set(0, 0.74, 0.32); g.add(head);
      const beak = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.2, 5), black); beak.position.set(0, 0.66, 0.42); beak.rotation.x = 2.3; g.add(beak);
      for (const sx of [-0.05, 0.05]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 4), black); l.position.set(sx, 0.17, 0); g.add(l); }
      g.traverse(o => { if (o.isMesh) o.castShadow = true; });
      const [hx, hz] = homes[i % homes.length]; const x = hx + (rnd() - .5) * 14, z = hz + (rnd() - .5) * 14;
      g.position.set(x, H(x, z), z); this.scene.add(g); this.birds.push({ g, hx, hz, tx: x, tz: z, wait: rnd() * 4 });
    }
    // Pacific black ducks on the river near the viewpoint
    const duckMat = new THREE.MeshStandardMaterial({ color: 0x5b4a38, roughness: 0.8 }); this.ducks = [];
    const river = F.river[0];
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), duckMat); b.scale.set(0.8, 0.6, 1.4); g.add(b);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), duckMat); h.position.set(0, 0.14, 0.2); g.add(h);
      let x, z, k = 0; do { x = 150 + rnd() * 300; z = 40 + rnd() * 140; k++; } while (!pip(x, z, river) && k < 200);
      g.position.set(x, F.terrain.water + 0.04, z); this.scene.add(g); this.ducks.push({ g, tx: x, tz: z });
    }
  }
  updateLife(dt) {
    const H = this.H, F = this.data.F, cp = this.camera.position;
    for (const p of this.people) {
      const { route } = p; p.s += p.dir * p.v * dt; if (p.s > route.L) { p.s = route.L; p.dir = -1; } if (p.s < 0) { p.s = 0; p.dir = 1; }
      let i = 1; while (i < route.cum.length - 1 && route.cum[i] < p.s) i++;
      const a = route.p.pts[i - 1], b = route.p.pts[i], t = (p.s - route.cum[i - 1]) / Math.max(1e-3, route.cum[i] - route.cum[i - 1]);
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, x = a[0] + dx * t - dz / l * p.off, z = a[1] + dz * t + dx / l * p.off;
      const yaw = Math.atan2(-dx * p.dir, -dz * p.dir); p.phase += p.v * dt / 1.4 * Math.PI * (p.b ? 3 : 1);
      const far = Math.hypot(x - cp.x, z - cp.z) > 160; p.m.visible = !far; if (p.b) p.b.visible = !far; if (far) continue;
      p.m.position.set(x, H(x, z) + (p.b ? 0.12 : Math.abs(Math.sin(p.phase)) * 0.03), z); p.m.rotation.y = yaw + Math.PI; animatePerson(p.m, p.phase, p.v, p.b ? 'bike' : 'walk');
      if (p.b) { p.b.position.set(x, H(x, z), z); p.b.rotation.y = yaw + Math.PI; for (const w of p.b.userData.wheels) w.rotation.x -= p.v * dt / 0.34; }
    }
    for (const b of this.birds) {
      const o = b.g.position; b.wait -= dt;
      const pd = Math.hypot(this.player.pos.x - o.x, this.player.pos.z - o.z);
      if (pd < 3) { b.tx = o.x + (o.x - this.player.pos.x) * 2; b.tz = o.z + (o.z - this.player.pos.z) * 2; b.wait = 0; }
      if (b.wait <= 0) { const dx = b.tx - o.x, dz = b.tz - o.z, d = Math.hypot(dx, dz);
        if (d < 0.2) { b.tx = b.hx + (Math.random() - .5) * 18; b.tz = b.hz + (Math.random() - .5) * 18; b.wait = 1 + Math.random() * 5; }
        else { const sp = pd < 3 ? 1.6 : 0.45; o.x += dx / d * dt * sp; o.z += dz / d * dt * sp; b.g.rotation.y = Math.atan2(dx, dz); } }
      o.y = H(o.x, o.z) + Math.abs(Math.sin(this.t * 7 + b.hx)) * 0.015; b.g.children[2].position.y = 0.74 - (b.wait > 0 ? Math.max(0, Math.sin(this.t * 2 + b.hz)) * 0.35 : 0);
    }
    for (const d of this.ducks) {
      const o = d.g.position, dx = d.tx - o.x, dz = d.tz - o.z, l = Math.hypot(dx, dz);
      if (l < 0.3) { for (let k = 0; k < 20; k++) { const x = o.x + (Math.random() - .5) * 30, z = o.z + (Math.random() - .5) * 30; if (pip(x, z, F.river[0])) { d.tx = x; d.tz = z; break; } } }
      else { o.x += dx / l * dt * 0.35; o.z += dz / l * dt * 0.35; d.g.rotation.y = Math.atan2(dx, dz); }
      o.y = F.terrain.water + 0.04 + Math.sin(this.t * 2 + o.x) * 0.01;
    }
  }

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
