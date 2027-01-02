// Shared Parramatta Park v3 world. Used by the v3 explorer (main.js) and by Through Wild Eyes (../through-wild-eyes/).
// It loads and builds terrain, water, sky, buildings, trees, grass, colliders and ambient park life. Gameplay stays in
// each game. `base` is the URL prefix of this folder ('' for v3, '../parramatta-park-v3/' from another game).
import * as THREE from './vendor/three-bundle.min.js';
import { GLTFLoader, MeshoptDecoder, EffectComposer, RenderPass, GTAOPass, OutputPass } from './vendor/three-bundle.min.js';
import { HeightField, makeHeight, buildSliceTerrain, buildParkTerrain, noiseTexture, waterNormalTexture, buildWater, Atmosphere, buildGenericBuildings, buildFurniture, buildBridges } from './world.js';
import { buildOGH, buildGatehouse } from './landmarks.js';
import { Trees, Grass } from './vegetation.js';
import { Colliders, makePerson, animatePerson, makeBike, pip } from './player.js';

export const GRAPHICS = {
  low:    { label: 'Low',    pr: 0.85, shadows: 0,    shadowRange: 0,   normalMaps: false, tex: '512', terrainStep: 2, parkStep: 3, grass: 0,    treeHi: 0,   treeLo: 55,  treeFar: 900,  fog: 0.0016, clouds: false, aa: false, msaa: false, dyn: true },
  medium: { label: 'Medium', pr: 1.5,  shadows: 1024, shadowRange: 45,  normalMaps: true,  tex: '512', terrainStep: 1, parkStep: 2, grass: 650,  treeHi: 28,  treeLo: 95,  treeFar: 1300, fog: 0.0013, clouds: true,  aa: false, msaa: false, dyn: true },
  high:   { label: 'High',   pr: 2,    shadows: 2048, shadowRange: 70,  normalMaps: true,  tex: '1k',  terrainStep: 1, parkStep: 1, grass: 1500, treeHi: 60,  treeLo: 170, treeFar: 1900, fog: 0.0011, clouds: true,  aa: true,  msaa: false, dyn: false, ao: true },
  ultra:  { label: 'Ultra',  pr: 2,    shadows: 4096, shadowRange: 110, normalMaps: true,  tex: '1k',  terrainStep: 1, parkStep: 1, grass: 2800, treeHi: 110, treeLo: 280, treeFar: 2600, fog: 0.0010, clouds: true,  aa: true,  msaa: true,  dyn: false, ao: true },
};
export function autoPreset() {
  const ua = navigator.userAgent, touch = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 4;
  // Safari doesn't report memory. Safari 15 and older (iPadOS/iOS 15: iPad mini 4, iPad Air 2, iPhone 6s/7, …) means an
  // older device, so start on Low; the player can raise it in the menu.
  const safari = /Safari\//.test(ua) && !/Chrome|CriOS|FxiOS|Edg/.test(ua), v = +(ua.match(/Version\/(\d+)/) || [])[1] || 99;
  const iPad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (mem <= 2 || (safari && v < 16) || ((iPad || /iPhone|iPad/.test(ua)) && v < 16)) return 'low';
  return touch ? 'medium' : 'high';
}

/* ---------------------------------------------------------------- asset loading with progress, timeouts and retry */
export class Loader {
  constructor(manifest, build, ui, base = '') { this.m = manifest; this.build = build; this.ui = ui; this.base = base; this.parts = new Map(); this.total = 1; }
  size(path) { return this.m.files?.[path] || 50000; }
  report(path, bytes) { this.parts.set(path, bytes); let d = 0; for (const v of this.parts.values()) d += v; this.ui.progress(d / this.total, path); }
  plan(paths) { this.total = paths.reduce((a, p) => a + this.size(p), 0); }
  async fetch(path, type = 'arrayBuffer', timeout = 30000) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
      try {
        const r = await fetch(`${this.base}${path}?v=${this.build}`, { signal: ctl.signal });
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
export const TREE_TYPES = ['gum_tall', 'gum_med', 'fig', 'paperbark', 'gum_spread'];

/* ---------------------------------------------------------------- build the park
   opts: { base, build, preset, canvas, ui:{status,progress}, onContextLost, extraFiles:[paths relative to the caller] }
   Returns a world object. The caller owns the render loop, player and HUD. */
export async function loadPark(opts) {
  const base = opts.base || '', ui = opts.ui, W = { base };
  const presetName = W.presetName = GRAPHICS[opts.preset] ? opts.preset : 'medium';
  // Optional scene overrides must never change another game's defaults.
  const P = W.P = { ...GRAPHICS[presetName], ...opts.graphics };
  ui.status('Checking graphics…');
  const manifest = await fetch(`${base}data/manifest.json?v=${opts.build || Date.now()}`).then(r => r.json()).catch(() => ({ files: {} }));
  const build = W.build = base ? (manifest.build || opts.build || 'dev') : (opts.build || manifest.build || 'dev');
  const L = W.loader = new Loader(manifest, build, ui, base);
  const texDir = `assets/tex/${P.tex}/`;
  const texNames = ['grass_d', 'grass2_d', 'gravel_d', 'asphalt_d', 'riverbank_d', 'litter_d', 'plaster_d', 'brick_d', 'sandstone_d', 'roof_slate_d', 'timber_d']
    .concat(P.normalMaps ? ['grass_n', 'gravel_n', 'asphalt_n', 'riverbank_n', 'litter_n', 'plaster_n', 'brick_n', 'roof_slate_n'] : []);
  const treeFiles = TREE_TYPES.flatMap(n => [`assets/trees/${n}.glb`, `assets/trees/${n}_lo.glb`]);
  const barkFiles = ['bark_euc_d', 'bark_fig_d'].concat(P.normalMaps ? ['bark_euc_n', 'bark_fig_n'] : []).map(n => `assets/trees/tex/${n}.jpg`).concat(['assets/trees/tex/leaf_euc.png']);
  const essentials = ['data/features.json', 'data/park_v1.json', 'data/trees.json', 'data/landmarks.json', 'data/terrain_slice.bin', 'data/terrain_park.bin', 'data/splat_slice.png', 'data/ground_park.jpg', 'data/ground_park.json',
    ...texNames.map(n => texDir + n + '.jpg'), ...treeFiles, ...barkFiles];
  L.plan(essentials);
  ui.status('Downloading park data…');
  const [F, V1, trees, landmarks, tSlice, tPark, splatImg, groundImg, groundMeta] = await Promise.all([
    L.fetch('data/features.json', 'json'), L.fetch('data/park_v1.json', 'json'), L.fetch('data/trees.json', 'json'), L.fetch('data/landmarks.json', 'json'),
    L.fetch('data/terrain_slice.bin'), L.fetch('data/terrain_park.bin'), L.image('data/splat_slice.png'), L.image('data/ground_park.jpg'), L.fetch('data/ground_park.json', 'json')]);
  W.data = { F, V1, trees, landmarks };
  const imgs = {}; await Promise.all([...texNames.map(n => texDir + n + '.jpg'), ...barkFiles].map(async p => { imgs[p] = await L.image(p); }));
  const gltfBufs = {}; await Promise.all(treeFiles.map(async p => { gltfBufs[p] = await L.fetch(p); }));
  ui.status('Building the park…'); ui.progress(1, '');
  await new Promise(r => setTimeout(r, 30));

  /* renderer */
  const canvas = opts.canvas;
  const r = W.renderer = new THREE.WebGLRenderer({ canvas, antialias: P.aa, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  W.maxPR = Math.min(devicePixelRatio || 1, P.pr); W.pr = W.maxPR; r.setPixelRatio(W.pr);
  r.setSize(innerWidth, innerHeight, false);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = P.shadows > 0; r.shadowMap.type = THREE.PCFShadowMap;
  const lost = e => { e.preventDefault(); opts.onContextLost?.(); };
  const restored = opts.onContextRestored ?? (() => location.reload());
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  W.detachContext = () => {
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
  };
  const scene = W.scene = new THREE.Scene();
  const camera = W.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.15, 6000);
  const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  const cache = {};
  const tex = W.tex = (name, srgb = true) => {
    const key = name + srgb; if (cache[key]) return cache[key];
    const img = imgs[texDir + name] || imgs[texDir + name.replace(/\.jpg$/, '') + '.jpg'];
    const t = new THREE.Texture(img); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (!img) console.warn('missing texture', name);
    return (cache[key] = t);
  };

  /* terrain */
  const sliceHF = new HeightField({ ...F.terrain.slice }, tSlice), parkHF = new HeightField({ ...F.terrain.park }, tPark);
  const H = W.H = makeHeight(sliceHF, parkHF);
  const splatTex = new THREE.Texture(splatImg); splatTex.needsUpdate = true; splatTex.colorSpace = THREE.NoColorSpace; splatTex.flipY = false;
  scene.add(buildSliceTerrain(sliceHF, splatTex, tex, P, noiseTexture(256)));
  const groundTex = new THREE.Texture(groundImg); groundTex.needsUpdate = true;
  scene.add(buildParkTerrain(parkHF, sliceHF, groundTex, groundMeta, tex, P));
  { const c = document.createElement('canvas'); c.width = splatImg.width; c.height = splatImg.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(splatImg, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, [x0, z0, x1, z1] = F.slice, sx = c.width / (x1 - x0), sz = c.height / (z1 - z0);
    W.splat = (x, z) => { const i = Math.floor((x - x0) * sx), j = Math.floor((z - z0) * sz); if (i < 0 || j < 0 || i >= c.width || j >= c.height) return null; const k = (j * c.width + i) * 4; return [d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, d[k + 3] / 255]; }; }
  W.inSlice = (x, z) => { const s = F.slice; return x > s[0] && z > s[1] && x < s[2] && z < s[3]; };
  W.inPark = (x, z) => V1.park.some(ring => pip(x, z, ring));
  W.overWater = (x, z) => F.river.some(ring => pip(x, z, ring));
  W.waterLevel = F.terrain.water;

  /* water + atmosphere */
  W.water = buildWater(F.river, F.terrain.water, waterNormalTexture(256)); scene.add(W.water);
  W.atmo = new Atmosphere(r, scene, P);

  /* buildings */
  const footprint = id => F.buildings.find(b => b.id === id)?.pts || [];
  const ctx = { tex: (n, s) => tex(n, s), H, normalMaps: P.normalMaps, footprint };
  const ogh = W.ogh = buildOGH(ctx), gate = W.gate = buildGatehouse(ctx);
  scene.add(ogh.group, gate.group);
  const skip = new Set([214519085, 214519091, 214519092, 925449560]);
  const gen = W.gen = buildGenericBuildings(F, H, tex, skip, P); scene.add(gen.group);
  const furn = W.furn = buildFurniture(F, H, tex); scene.add(furn.group);
  const bridges = W.bridges = buildBridges(F, H, F.terrain.water, tex); scene.add(bridges.group);
  W.blockers = [ogh.group, gate.group, gen.group];

  /* vegetation */
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  const gltfs = W.gltfs = {};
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
  const bt = n => { const img = imgs[`assets/trees/tex/${n}.jpg`] || imgs[`assets/trees/tex/${n}.png`]; if (!img) return null; const t = new THREE.Texture(img); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = /_n$/.test(n) ? THREE.NoColorSpace : THREE.SRGBColorSpace; return t; };
  W.trees = new Trees(scene, r, gltfs, { gum: bt('bark_euc_d'), fig: bt('bark_fig_d'), gumN: bt('bark_euc_n'), figN: bt('bark_fig_n'), leafEuc: bt('leaf_euc') }, trees, H, P, opts.wind);
  W.grass = P.grass ? new Grass(scene, H, W.splat, P, F.terrain.water) : null;

  /* ground colliders (walking) and flight colliders (building prisms with roof heights, detailed slice) */
  const col = W.col = new Colliders();
  for (const c of [...ogh.colliders, ...gate.colliders, ...gen.colliders, ...furn.colliders, ...W.trees.colliders]) col.insert(c);
  const prism = (poly, top) => ({ poly, top, x0: Math.min(...poly.map(q => q[0])), x1: Math.max(...poly.map(q => q[0])), z0: Math.min(...poly.map(q => q[1])), z1: Math.max(...poly.map(q => q[1])) });
  W.airColliders = F.buildings.filter(b => b.b !== 'roof' && b.pts.length > 2).map(b => { let y = 1e9; for (const [x, z] of b.pts) y = Math.min(y, H(x, z));
    const small = b.hist || /cottage|gatehouse/.test(b.b) || b.h <= 3.6; return prism(b.pts, y + (b.id === 214519085 ? 11.5 : b.id === 925449560 ? 14.5 : small ? 6.5 : b.h + 1)); });
  W.roofAt = (x, z) => { let top = -Infinity; for (const b of W.airColliders) { if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue; if (b.top > top && pip(x, z, b.poly)) top = b.top; } return top; };

  /* screen-space ambient occlusion (High/Ultra only) */
  if (P.ao) { try {
    const c = W.composer = new EffectComposer(r); c.addPass(new RenderPass(scene, camera));
    const ao = W.aoPass = new GTAOPass(scene, camera, innerWidth, innerHeight); ao.blendIntensity = 0.85; ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: presetName === 'ultra' ? 16 : 10 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    c.addPass(ao); c.addPass(new OutputPass());
  } catch (e) { console.warn('AO disabled', e); W.composer = null; } }
  W.resize = () => { r.setSize(innerWidth, innerHeight, false); if (W.composer) { W.composer.setPixelRatio(W.pr); W.composer.setSize(innerWidth, innerHeight); } camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  W.render = dt => { if (W.composer) W.composer.render(dt); else r.render(scene, camera); };
  return W;
}

/* ---------------------------------------------------------------- ambient park life: people on paths, ibis on lawns, ducks on the river */
export class ParkLife {
  constructor(W, scene) {
    this.W = W; const F = W.data.F, H = W.H; let s = 42; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const routes = F.paths.filter(p => /footway|path|pedestrian|cycleway/.test(p.h) && W.inSlice(...p.pts[0]) && p.pts.length > 2 && !p.bridge)
      .map(p => { let L = 0; const cum = [0]; for (let i = 1; i < p.pts.length; i++) { L += Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1]); cum.push(L); } return { p, L, cum }; })
      .filter(r => r.L > 60).sort((a, b) => b.L - a.L).slice(0, 14);
    const shirts = [0xb84a3c, 0x3d6b4f, 0xd9c27a, 0x5a6fa8, 0xe8e4dc, 0x7a4f7f, 0x2e2e33, 0xc77b30];
    this.people = [];
    for (let i = 0; i < Math.min(9, routes.length); i++) {
      const route = routes[i % routes.length], bike = i >= 7 && /cycleway/.test(route.p.h) || i === 8;
      const m = makePerson({ shirt: shirts[i % shirts.length], pants: [0x2c2f36, 0x4a4a52, 0x6b5a45][i % 3], hair: [0x3a2a1e, 0x1a1a1a, 0x8a6a3a, 0x9a9a9a][i % 4], skin: [0xc99a76, 0x8d5e3c, 0xe0b897, 0x6b4428][i % 4] });
      scene.add(m); const b = bike ? makeBike() : null; if (b) scene.add(b);
      this.people.push({ m, b, route, s: rnd() * route.L, dir: rnd() < 0.5 ? 1 : -1, v: bike ? 4.5 : 1.15 + rnd() * 0.35, phase: rnd() * 6, off: (rnd() - 0.5) * 1.2, pos: new THREE.Vector3() });
    }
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
      g.position.set(x, H(x, z), z); scene.add(g); this.birds.push({ g, hx, hz, tx: x, tz: z, wait: rnd() * 4 });
    }
    const duckMat = new THREE.MeshStandardMaterial({ color: 0x5b4a38, roughness: 0.8 }); this.ducks = [];
    const river = F.river[0];
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), duckMat); b.scale.set(0.8, 0.6, 1.4); g.add(b);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), duckMat); h.position.set(0, 0.14, 0.2); g.add(h);
      let x, z, k = 0; do { x = 150 + rnd() * 300; z = 40 + rnd() * 140; k++; } while (!pip(x, z, river) && k < 200);
      g.position.set(x, F.terrain.water + 0.04, z); scene.add(g); this.ducks.push({ g, tx: x, tz: z });
    }
    this.t = 0;
  }
  // `scare` is a position (the player) that walking birds move away from; null for none
  update(dt, camPos, scare) {
    const W = this.W, H = W.H, F = W.data.F; this.t += dt;
    for (const p of this.people) {
      const { route } = p; p.s += p.dir * p.v * dt; if (p.s > route.L) { p.s = route.L; p.dir = -1; } if (p.s < 0) { p.s = 0; p.dir = 1; }
      let i = 1; while (i < route.cum.length - 1 && route.cum[i] < p.s) i++;
      const a = route.p.pts[i - 1], b = route.p.pts[i], t = (p.s - route.cum[i - 1]) / Math.max(1e-3, route.cum[i] - route.cum[i - 1]);
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, x = a[0] + dx * t - dz / l * p.off, z = a[1] + dz * t + dx / l * p.off;
      p.pos.set(x, H(x, z), z);
      const yaw = Math.atan2(-dx * p.dir, -dz * p.dir); p.phase += p.v * dt / 1.4 * Math.PI * (p.b ? 3 : 1);
      const far = Math.hypot(x - camPos.x, z - camPos.z) > 160; p.m.visible = !far; if (p.b) p.b.visible = !far; if (far) continue;
      p.m.position.set(x, H(x, z) + (p.b ? 0.12 : Math.abs(Math.sin(p.phase)) * 0.03), z); p.m.rotation.y = yaw + Math.PI; animatePerson(p.m, p.phase, p.v, p.b ? 'bike' : 'walk');
      if (p.b) { p.b.position.set(x, H(x, z), z); p.b.rotation.y = yaw + Math.PI; for (const w of p.b.userData.wheels) w.rotation.x -= p.v * dt / 0.34; }
    }
    for (const b of this.birds) {
      const o = b.g.position; b.wait -= dt;
      const pd = scare ? Math.hypot(scare.x - o.x, scare.z - o.z) : 1e9;
      if (pd < 3) { b.tx = o.x + (o.x - scare.x) * 2; b.tz = o.z + (o.z - scare.z) * 2; b.wait = 0; }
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
}
