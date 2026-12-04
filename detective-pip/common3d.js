// Detective Pip 3D — shared toolkit: renderer, camera rig, materials, toy animals, sound/speech, UI helpers.
window.P3 = (() => {
'use strict';
const $ = s => document.querySelector(s);
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TAU = Math.PI * 2;
const QA = /qa|shot/.test(location.hash);

// ---------------- renderer + one camera shared by both modes ----------------
const canvas = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch (e) {
  document.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;display:grid;place-items:center;background:#fff8ec;z-index:99;font-size:22px;text-align:center;padding:20px">😿 3D needs WebGL, which this browser has turned off.<br><a href="../index.html">Play the flat (2D) version</a></div>');
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 400);

function addLights(scene, { sunPos = [-25, 40, 20], box = 34, intensity = 2.2 } = {}) {
  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x7a9a55, 0.9));
  const sun = new THREE.DirectionalLight(0xfff2dc, intensity);
  sun.position.set(...sunPos); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far: 140 });
  sun.shadow.bias = -0.0005; scene.add(sun);
  return sun;
}

// ---------------- materials + shapes ----------------
const matCache = {};
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  return matCache[key] || (matCache[key] = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...opts }));
}
const G = {
  sphere: new THREE.SphereGeometry(1, 20, 14),
  half: new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 14),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, 0.22, 10, 24),
  thin: new THREE.TorusGeometry(1, 0.06, 8, 32),
  capsule: new THREE.CapsuleGeometry(1, 2, 6, 12),
  ico: new THREE.IcosahedronGeometry(1, 1),
  plane: new THREE.PlaneGeometry(1, 1),
};
function mesh(geom, material, s = [1, 1, 1], p = [0, 0, 0], r = [0, 0, 0], parent) {
  const m = new THREE.Mesh(geom, material);
  m.scale.set(...s); m.position.set(...p); m.rotation.set(...r);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
function canvasTex(draw, w = 64, h = w) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// an emoji or text drawn on a little always-facing-you card
function sprite(text, size = 1) {
  const t = canvasTex((g, w, h) => { g.font = `${h * 0.8}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + h * 0.05); }, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(size, size, size); s.renderOrder = 10;
  return s;
}

// ---------------- toy animals ----------------
const FUR = { orange: 0xf08a24, brown: 0x8b5a2b, gray: 0x9aa3ad, yellow: 0xf6c945, white: 0xf6f6f6, pink: 0xf59ac0 };
const ANIMALS = [
  { e: '🦊', kind: 'Fox', fur: 'orange', names: ['Felix', 'Fiona'] },
  { e: '🐯', kind: 'Tiger', fur: 'orange', names: ['Tilly', 'Toby'] },
  { e: '🐻', kind: 'Bear', fur: 'brown', names: ['Bella', 'Benny'] },
  { e: '🐵', kind: 'Monkey', fur: 'brown', names: ['Milo', 'Molly'] },
  { e: '🐨', kind: 'Koala', fur: 'gray', names: ['Kiki', 'Kip'] },
  { e: '🐭', kind: 'Mouse', fur: 'gray', names: ['Max', 'Mabel'] },
  { e: '🐱', kind: 'Cat', fur: 'yellow', names: ['Coco', 'Cleo'] },
  { e: '🦁', kind: 'Lion', fur: 'yellow', names: ['Leo', 'Lena'] },
  { e: '🐰', kind: 'Bunny', fur: 'white', names: ['Bonnie', 'Bobby'] },
  { e: '🐷', kind: 'Pig', fur: 'pink', names: ['Penny', 'Pablo'] },
];
const SHIRTS = { blue: '#2f80ed', green: '#27ae60', purple: '#8e44ad', orange: '#f2994a', yellow: '#f2c94c', pink: '#ff7eb6' };
const SCARF = { red: 0xe53935, blue: 0x1e88e5, green: 0x43a047, purple: 0x8e44ad };
const SCARF_MARK = { red: '♥', blue: '★', green: '♣', purple: '●' };
const scarfTex = {};
function scarfMat(c) {   // knitted colour + a white symbol pattern, so colour-blind players can tell scarves apart
  if (scarfTex[c]) return scarfTex[c];
  const map = canvasTex((g, n) => {
    g.fillStyle = '#' + new THREE.Color(SCARF[c]).getHexString(); g.fillRect(0, 0, n, n);
    g.fillStyle = '#ffffffd8'; g.font = `bold ${n * 0.42}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(SCARF_MARK[c], n * 0.25, n * 0.28); g.fillText(SCARF_MARK[c], n * 0.75, n * 0.76);
  }, 64);
  map.repeat.set(6, 1);
  return (scarfTex[c] = new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
}
const texCache = {};
function shirtMat(color, pat) {
  const key = color + pat;
  if (texCache[key]) return texCache[key];
  const map = canvasTex((g, n) => {
    g.fillStyle = SHIRTS[color] || color; g.fillRect(0, 0, n, n);
    if (pat === 'striped') { g.fillStyle = '#00000048'; for (let y = 0; y < n; y += 16) g.fillRect(0, y, n, 8); }
    if (pat === 'spotty') { g.fillStyle = '#ffffffd0'; for (let y = 4; y < n; y += 16) for (let x = (y / 16 % 2) * 8 + 4; x < n; x += 16) { g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill(); } }
  });
  map.repeat.set(3, 1);
  return (texCache[key] = new THREE.MeshStandardMaterial({ map, roughness: 0.75 }));
}
const tigerMat = new THREE.MeshStandardMaterial({ roughness: 0.6, map: canvasTex((g, n) => {
  g.fillStyle = '#f08a24'; g.fillRect(0, 0, n, n); g.fillStyle = '#2b2118';
  for (let x = 0; x < n; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 0); g.lineTo(x + 1, 22); g.fill(); }
}) });
const animalByKind = k => ANIMALS.find(a => a.kind === k) || (k === 'Pip' ? { e: '🐶', kind: 'Pip', fur: 'white', names: ['Pip'] } : undefined);

function buildFace(h, a) {
  const fur = FUR[a.fur], k = a.kind;
  const furM = k === 'Tiger' ? tigerMat : mat(fur), light = mat(k === 'Pig' ? 0xf7b3cf : 0xfff4e6), black = mat(0x1d1d1d, { roughness: 0.3 });
  mesh(G.sphere, furM, [0.4, 0.38, 0.38], [0, 0, 0], [0, 0, 0], h);
  for (const sx of [-1, 1]) {
    mesh(G.sphere, black, [0.055, 0.065, 0.04], [sx * 0.14, 0.06, 0.345], [0, 0, 0], h);
    mesh(G.sphere, mat(0xffffff), [0.018, 0.018, 0.01], [sx * 0.14 - 0.015, 0.085, 0.383], [0, 0, 0], h);
  }
  const nose = (c = 0x1d1d1d, z = 0.47, y = -0.07) => mesh(G.sphere, mat(c, { roughness: 0.3 }), [0.05, 0.04, 0.04], [0, y, z], [0, 0, 0], h);
  const muzzle = (m = light, s = [0.17, 0.12, 0.13]) => mesh(G.sphere, m, s, [0, -0.11, 0.32], [0, 0, 0], h);
  for (const sx of [-1, 1]) {
    if (k === 'Fox' || k === 'Cat') mesh(G.cone, mat(fur), [0.12, 0.28, 0.08], [sx * 0.22, 0.38, -0.02], [0, 0, -sx * 0.35], h);
    if (k === 'Tiger' || k === 'Lion' || k === 'Bear') mesh(G.sphere, furM, [0.12, 0.12, 0.07], [sx * 0.27, 0.3, 0], [0, 0, 0], h);
    if (k === 'Koala') { mesh(G.sphere, mat(fur), [0.2, 0.2, 0.08], [sx * 0.37, 0.24, -0.02], [0, 0, 0], h); mesh(G.sphere, mat(0xf2f2f2), [0.12, 0.12, 0.04], [sx * 0.37, 0.24, 0.04], [0, 0, 0], h); }
    if (k === 'Mouse') { mesh(G.sphere, mat(fur), [0.2, 0.2, 0.05], [sx * 0.3, 0.32, -0.02], [0, 0, 0], h); mesh(G.sphere, mat(0xf5b5c8), [0.13, 0.13, 0.03], [sx * 0.3, 0.32, 0.02], [0, 0, 0], h); }
    if (k === 'Monkey') mesh(G.sphere, mat(0xd9a877), [0.13, 0.13, 0.05], [sx * 0.42, 0.02, 0], [0, sx * 1.2, 0], h);
    if (k === 'Bunny') { mesh(G.capsule, mat(0xf6f6f6), [0.075, 0.13, 0.05], [sx * 0.13, 0.62, -0.02], [0, 0, -sx * 0.12], h); mesh(G.capsule, mat(0xf5b5c8), [0.04, 0.11, 0.03], [sx * 0.13, 0.62, 0.02], [0, 0, -sx * 0.12], h); }
    if (k === 'Pig') mesh(G.cone, mat(fur), [0.12, 0.2, 0.06], [sx * 0.24, 0.34, 0.06], [0.5, 0, -sx * 0.4], h);
  }
  if (k === 'Fox') { muzzle(mat(0xffffff), [0.16, 0.12, 0.2]); nose(0x1d1d1d, 0.5, -0.08); }
  if (k === 'Cat') { muzzle(mat(0xfff7df), [0.14, 0.1, 0.12]); nose(0xf07a9a, 0.44, -0.07); }
  if (k === 'Tiger') { muzzle(mat(0xffffff)); nose(0xf07a9a, 0.45, -0.06); }
  if (k === 'Bear') { muzzle(mat(0xd8b48a)); nose(); }
  if (k === 'Lion') { mesh(G.torus, mat(0xc8742a), [0.42, 0.42, 0.6], [0, 0, -0.06], [0, 0, 0], h); muzzle(mat(0xfff3d6)); nose(0x6b3b1f); }
  if (k === 'Monkey') { mesh(G.sphere, mat(0xe7c09a), [0.3, 0.27, 0.15], [0, -0.05, 0.28], [0, 0, 0], h); nose(0x5a3a22, 0.43, -0.06); }
  if (k === 'Koala') mesh(G.sphere, mat(0x2a2a2a, { roughness: 0.3 }), [0.08, 0.12, 0.07], [0, -0.04, 0.38], [0, 0, 0], h);
  if (k === 'Mouse') { muzzle(mat(0xd9dde2), [0.12, 0.09, 0.15]); nose(0xf07a9a, 0.48, -0.09); }
  if (k === 'Bunny') { muzzle(mat(0xffffff), [0.12, 0.09, 0.1]); nose(0xf07a9a, 0.42, -0.07); }
  if (k === 'Pig') { mesh(G.cyl, mat(0xf7b3cf), [0.13, 0.1, 0.1], [0, -0.08, 0.39], [Math.PI / 2, 0, 0], h); for (const sx of [-1, 1]) mesh(G.sphere, mat(0x9b4a66), [0.025, 0.03, 0.01], [sx * 0.045, -0.08, 0.445], [0, 0, 0], h); }
}
function buildHat(h, hat) {
  if (hat === 'tophat') { const b = mat(0x1f1f24, { roughness: 0.35 }); mesh(G.cyl, b, [0.24, 0.38, 0.24], [0, 0.56, 0], [0, 0, 0], h); mesh(G.cyl, b, [0.38, 0.03, 0.38], [0, 0.36, 0], [0, 0, 0], h); mesh(G.cyl, mat(0xc0392b), [0.245, 0.07, 0.245], [0, 0.41, 0], [0, 0, 0], h); }
  if (hat === 'cap') { const b = mat(0x2f80ed); mesh(G.half, b, [0.4, 0.3, 0.4], [0, 0.17, 0], [0, 0, 0], h); mesh(G.cyl, b, [0.24, 0.025, 0.2], [0, 0.18, 0.33], [0, 0, 0], h); }
  if (hat === 'sunhat') { const s = mat(0xe8c983); mesh(G.cyl, s, [0.62, 0.025, 0.62], [0, 0.26, 0], [0, 0, 0], h); mesh(G.half, s, [0.33, 0.3, 0.33], [0, 0.26, 0], [0, 0, 0], h); mesh(G.torus, mat(0x6fbf3b), [0.33, 0.33, 0.25], [0, 0.29, 0], [Math.PI / 2, 0, 0], h); }
}
function buildGlasses(h) {
  const m = mat(0x111111, { roughness: 0.3 });
  for (const sx of [-1, 1]) mesh(G.torus, m, [0.095, 0.085, 0.06], [sx * 0.145, 0.06, 0.385], [0, 0, 0], h);
  mesh(G.box, m, [0.08, 0.02, 0.02], [0, 0.07, 0.4], [0, 0, 0], h);
}
// ---------------- smooth toy animals modelled in Blender (toys.js) ----------------
const toyGeo = {};
function b64(str, Type) { const bin = atob(str), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Type(u8.buffer); }
function toyGeometry(key, part) {
  if (toyGeo[key]) return toyGeo[key];
  const q = TOYS.q, pos = b64(part.pos, Int16Array), nrm = b64(part.nrm, Int8Array);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos, v => v / q), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(nrm, v => v / 127), 3));
  if (part.uv) g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(b64(part.uv, Uint16Array), v => v / q), 2));
  g.setIndex(new THREE.BufferAttribute(b64(part.idx, Uint16Array), 1));
  g.computeBoundingSphere();
  return (toyGeo[key] = g);
}
function buildToy(p) {
  const T = TOYS.animals[p.a.kind], g = new THREE.Group(), piv = { root: g };
  for (const k of ['legL', 'legR', 'armL', 'armR', 'head', 'tail']) {
    const d = T.pivots[k]; if (!d) continue;
    const grp = new THREE.Group(); grp.position.set(...d.p); grp.rotation.set(...(d.r || [0, 0, 0])); g.add(grp); piv[k] = grp;
  }
  const shirt = p.shirt ? shirtMat(p.shirt, p.pat) : mat(0xf3ede2, { roughness: 0.8 }), pants = mat(p.pants || 0x2c3e50, { roughness: 0.7 });
  const pick = part => part.mat === 'Shirt' ? shirt : part.mat === 'Pants' ? pants : part.mat === 'Scarf' ? (part.uv ? scarfMat(p.scarf) : mat(SCARF[p.scarf], { roughness: 0.95 }))
    : mat(part.color, { roughness: /Eye|Nose|Shine|Accent|Frame|HatBlack/.test(part.mat) ? 0.3 : 0.6 });
  const add = (parts, keyBase, where) => parts.forEach((part, i) => {
    const m = new THREE.Mesh(toyGeometry(keyBase + i, part), pick(part));
    m.castShadow = true; m.receiveShadow = true; (piv[where || part.pivot] || g).add(m);
  });
  add(T.parts, p.a.kind);
  if (p.hat && p.hat !== 'none') add(TOYS.acc[p.hat].parts, p.hat, 'head');
  if (p.glasses) add(TOYS.acc.glasses.parts, 'glasses', 'head');
  if (p.scarf) add(TOYS.acc.scarf.parts, 'scarf', 'root');
  g.userData = { legs: [piv.legR, piv.legL], arms: [piv.armR, piv.armL], head: piv.head, tail: piv.tail, toy: true };
  return g;
}
// a smooth Blender prop (toys.js 'props'), or null if there isn't one
function buildToyProp(name) {
  const T = window.TOYS && TOYS.props && TOYS.props[name];
  if (!T) return null;
  const g = new THREE.Group();
  T.parts.forEach((part, i) => {
    const m = new THREE.Mesh(toyGeometry('prop:' + name + i, part), mat(part.color, { roughness: /e2b33c|9aa3ad|7f8890|aee3ff/.test(part.color) ? 0.35 : 0.65 }));
    m.castShadow = true; m.receiveShadow = true; g.add(m);
  });
  return g;
}
const WAVE = () => (window.TOYS ? 2.5 : -2.5);   // raise the right-hand (screen-left... +x) arm up and outward

// p: { a (animal), hat, glasses, shirt?, pat?, scarf?, pants? }
function buildPerson(p) {
  if (window.TOYS && TOYS.animals[p.a.kind]) return buildToy(p);
  const g = new THREE.Group(), pants = mat(p.pants || 0x2c3e50), shoe = mat(0x3b2a20), hand = mat(FUR[p.a.fur]);
  const shirt = p.shirt ? shirtMat(p.shirt, p.pat) : mat(0xf3ede2, { roughness: 0.8 });
  const legs = [-1, 1].map(sx => { const l = new THREE.Group(); l.position.set(sx * 0.13, 0.52, 0); mesh(G.cyl, pants, [0.11, 0.5, 0.11], [0, -0.25, 0], [0, 0, 0], l); mesh(G.box, shoe, [0.2, 0.1, 0.3], [0, -0.5, 0.05], [0, 0, 0], l); g.add(l); return l; });
  const body = mesh(new THREE.CylinderGeometry(0.9, 1.1, 1, 18), shirt, [0.3, 0.72, 0.3], [0, 0.86, 0], [0, 0, 0], g);
  const arms = [-1, 1].map(sx => { const a = new THREE.Group(); a.position.set(sx * 0.37, 1.16, 0); mesh(G.capsule, shirt, [0.085, 0.11, 0.085], [0, -0.2, 0], [0, 0, 0], a); mesh(G.sphere, hand, [0.09, 0.09, 0.09], [0, -0.44, 0], [0, 0, 0], a); a.rotation.z = sx * 0.12; g.add(a); return a; });
  if (p.scarf) {   // a chunky knitted scarf with a tail hanging down the front
    const sm = mat(SCARF[p.scarf], { roughness: 0.9 });
    mesh(G.torus, sm, [0.3, 0.3, 0.55], [0, 1.24, 0], [Math.PI / 2, 0, 0], g);
    mesh(G.box, sm, [0.13, 0.42, 0.07], [0.1, 1.02, 0.3], [0.15, 0, 0.12], g);
  }
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); g.add(head);
  buildFace(head, p.a);
  if (p.hat && p.hat !== 'none') buildHat(head, p.hat);
  if (p.glasses) buildGlasses(head);
  g.userData = { legs, arms, head, body };
  return g;
}
// ---------------- character animation: one blended pose for every animal, every frame ----------------
// st: { walk: speed (0 = standing), wave, happy (seconds since cheering, or null), sad, phase, lift }
// Walking and standing fade into each other, so nobody snaps from mid-stride to still.
const ease = (cur, want, k, dt) => cur + (want - cur) * Math.min(1, dt * k);
function animate(o, st, t, dt) {
  const u = o.userData; if (!u.legs || !u.legs[0] || !u.arms[1]) return;
  const b = u.base || (u.base = { az: u.arms.map(a => a.rotation.z), tail: u.tail ? u.tail.rotation.y : 0 });
  const ph = st.phase || 0;
  if (st.walk) u.sp = st.walk;
  u.gait = ease(u.gait || 0, st.walk ? 1 : 0, 5, dt);                  // 0 standing … 1 walking
  u.waveW = ease(u.waveW || 0, st.wave ? 1 : 0, 6, dt);
  u.sadW = ease(u.sadW || 0, st.sad ? 1 : 0, 3, dt);
  const g = u.gait, idle = 1 - g, sp = u.sp || 1;
  // walking: legs and arms swing, the body bobs twice a stride and rocks onto the stepping foot
  const cyc = t * 7 * sp + ph, s = Math.sin(cyc), c = Math.cos(cyc);
  let legX = s * 0.6 * g, armX = -s * 0.5 * g, roll = s * 0.07 * g, y = Math.abs(c) * 0.08 * g;
  let headX = Math.abs(c) * 0.06 * g, headZ = -roll * 0.6, tail = Math.sin(cyc * 1.3) * 0.4 * g;
  // standing: breathing, a slow shift of weight, arms that drift, a slow tail
  const br = Math.sin(t * 2.2 + ph);
  let sq = 1 + br * 0.02 * idle;
  roll += Math.sin(t * 0.6 + ph) * 0.03 * idle;
  const armZ = [-br * 0.05 * idle, br * 0.05 * idle];
  tail += Math.sin(t * 2.6 + ph) * 0.25 * idle;
  // looking around: pick somewhere new to look every few seconds, and turn the head there smoothly
  if (!(u.lookAt > t)) { u.lookAt = t + 1.5 + Math.random() * 2.5; u.lookY = (Math.random() - 0.5) * 1.1; u.lookX = (Math.random() - 0.5) * 0.25; }
  u.headY = ease(u.headY || 0, u.lookY * idle, 3, dt); u.headX = ease(u.headX || 0, u.lookX * idle, 3, dt);
  headX += u.headX; let headY = u.headY;
  // waving with the left arm
  armZ[1] += (WAVE() + Math.sin(t * 6 + ph) * 0.35 - armZ[1]) * u.waveW;
  // sad (a wrong guess): head down, arms hang, no swagger
  headX += 0.38 * u.sadW; tail *= 1 - u.sadW * 0.8; armZ[0] *= 1 - u.sadW; armZ[1] *= 1 - u.sadW;
  // cheering: both arms up, jumping, stretched at the top of the jump and squashed on landing
  if (st.happy != null) {
    const hop = Math.abs(Math.sin(st.happy * 6));
    y = hop * 0.45; sq *= 1 + (hop - 0.4) * 0.14;
    armZ[0] = -WAVE() * 0.9 + Math.sin(t * 9) * 0.2; armZ[1] = WAVE() * 0.9 - Math.sin(t * 9) * 0.2;
    tail = Math.sin(t * 14) * 0.6; headX = -0.15; headY = 0;
  }
  u.legs[0].rotation.x = legX; u.legs[1].rotation.x = -legX;
  u.arms[0].rotation.x = armX; u.arms[1].rotation.x = -armX;
  u.arms[0].rotation.z = b.az[0] + armZ[0]; u.arms[1].rotation.z = b.az[1] + armZ[1];
  if (u.head) u.head.rotation.set(headX, headY, headZ);
  if (u.tail) u.tail.rotation.y = b.tail + tail;
  o.rotation.z = roll;
  o.position.y = y + (st.happy == null ? st.lift || 0 : 0);
  const w = 1 / Math.sqrt(sq); o.scale.set(w, sq, w);   // squash keeps the same volume
}
// give a model its own materials (so it can fade without fading everyone else)
function ownMaterials(obj) { obj.traverse(m => { if (m.isMesh) m.material = m.material.clone(); }); return obj; }
function setOpacity(obj, o) { obj.traverse(m => { if (m.isMesh) { m.material.transparent = o < 1; m.material.opacity = o; m.material.depthWrite = o >= 1; } }); }

// ---------------- camera rig: drag to spin, pinch/wheel to zoom ----------------
const cam = { az: 0, pol: 1, r: 30, tr: 30, focus: new THREE.Vector3(), goal: new THREE.Vector3(), lim: { az: [-Infinity, Infinity], pol: [0.35, 1.3], r: [9, 75] }, azGoal: null };
function setRig(o) { Object.assign(cam, o); if (o.focus) cam.goal.copy(o.focus); if (o.r) cam.tr = o.r; }
function placeCamera() {
  if (cam.azGoal != null) { cam.az += (cam.azGoal - cam.az) * 0.12; if (Math.abs(cam.azGoal - cam.az) < 0.001) cam.azGoal = null; }
  cam.az = Math.max(cam.lim.az[0], Math.min(cam.lim.az[1], cam.az));
  cam.r += (cam.tr - cam.r) * 0.15;
  cam.focus.lerp(cam.goal, 0.1);
  const { az, pol, r, focus } = cam;
  camera.position.set(focus.x + r * Math.sin(pol) * Math.sin(az), focus.y + r * Math.cos(pol), focus.z + r * Math.sin(pol) * Math.cos(az));
  camera.lookAt(focus);
  camera.updateMatrixWorld();
}
const zoom = f => { cam.tr = Math.max(cam.lim.r[0], Math.min(cam.lim.r[1], cam.tr * f)); if (cam.onZoom) cam.onZoom(); };
const spin = d => { cam.azGoal = Math.max(cam.lim.az[0], Math.min(cam.lim.az[1], cam.az + d)); };
let tapHandler = null, hoverHandler = null, hovered = null, hoverT = 0;
const onTap = f => { tapHandler = f; };
function puff(x, y) {
  const d = document.createElement('div'); d.textContent = '🔍';
  d.style.cssText = `position:fixed;left:${x}px;top:${y}px;translate:-50% -50%;font-size:26px;pointer-events:none;z-index:9;transition:opacity .6s, scale .6s;opacity:.9`;
  document.body.appendChild(d); requestAnimationFrame(() => { d.style.opacity = 0; d.style.scale = 1.8; }); setTimeout(() => d.remove(), 700);
}
const tapLog = t => { if (window.__tapLog) window.__tapLog(t); };
// hover: a mode gives back the 3D object under the mouse that can be tapped (or null).
// Tappable things get a pointing-hand cursor and grow a little, so it's obvious they can be clicked.
const onHover = f => { hoverHandler = f; setHovered(null); };
function setHovered(o) {
  if (o === hovered) return;
  if (hovered && hovered.userData.baseScale) hovered.scale.copy(hovered.userData.baseScale);
  hovered = o;
  if (o) { o.userData.baseScale = o.userData.baseScale || o.scale.clone(); o.scale.copy(o.userData.baseScale).multiplyScalar(1.1); }
  canvas.style.cursor = o ? 'pointer' : '';
}
function hoverAt(x, y) {
  const now = performance.now(); if (now - hoverT < 50) return; hoverT = now;
  setHovered(hoverHandler ? hoverHandler(x, y) || null : null);
}
canvas.addEventListener('pointerleave', () => setHovered(null));
const pointers = new Map(); let drag = null, pinch = null;
canvas.addEventListener('pointerdown', e => {
  // a primary press means no other finger is down: forget any press whose release we never heard about
  if (e.isPrimary) { pointers.clear(); pinch = null; }
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) drag = { moved: 0 };
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), r: cam.tr }; drag = null; }
});
canvas.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) { if (e.pointerType === 'mouse') hoverAt(e.clientX, e.clientY); return; }
  const prev = pointers.get(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size === 2) { const [a, b] = [...pointers.values()]; cam.tr = Math.max(cam.lim.r[0], Math.min(cam.lim.r[1], pinch.r * pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)))); return; }
  if (!drag) return;
  drag.moved += Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
  if (drag.moved > 16) { canvas.classList.add('grabbing'); setHovered(null); }
  if (drag.moved < 16) return;
  cam.azGoal = null;
  cam.az -= (e.clientX - prev.x) * 0.008;
  cam.pol = Math.max(cam.lim.pol[0], Math.min(cam.lim.pol[1], cam.pol - (e.clientY - prev.y) * 0.005));
});
canvas.addEventListener('pointerup', e => {
  const wasTap = drag && drag.moved < 16 && pointers.size === 1;   // a little wiggle while clicking still counts as a tap
  pointers.delete(e.pointerId); canvas.classList.remove('grabbing');
  if (wasTap && tapHandler) tapHandler(e.clientX, e.clientY);
  if (pointers.size < 2) pinch = null;
  if (!pointers.size) drag = null;
});
canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); drag = null; pinch = null; });
canvas.addEventListener('lostpointercapture', e => { pointers.delete(e.pointerId); if (!pointers.size) { drag = null; pinch = null; canvas.classList.remove('grabbing'); } });
addEventListener('blur', () => { pointers.clear(); drag = null; pinch = null; canvas.classList.remove('grabbing'); });
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick3(x, y, scene, rect = canvas.getBoundingClientRect(), cameraUsed = camera) {
  ndc.set((x - rect.left) / rect.width * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, cameraUsed);
  scene.updateMatrixWorld();
  return ray.intersectObjects(scene.children, true);
}
function screenOf(obj, dy = 0, cameraUsed = camera, rect = canvas.getBoundingClientRect()) {
  const v = new THREE.Vector3(); obj.getWorldPosition(v); v.y += dy; v.project(cameraUsed);
  return [rect.left + (v.x + 1) / 2 * rect.width, rect.top + (1 - v.y) / 2 * rect.height];
}

// ---------------- sound, speech, toast, popup ----------------
const store = JSON.parse(localStorage.getItem('pip3d') || '{}');
const save = Object.assign({ level: 1, findLevel: 1, solved: 0, stars: 0, sound: true, voice: false, crimeShift: rnd(24) }, store);
const persist = () => localStorage.setItem('pip3d', JSON.stringify(save));
let actx;
function sfx(f, d = 0.15, when = 0, type = 'triangle', vol = 0.15) {
  if (!save.sound) return;
  try { actx = actx || new AudioContext(); const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) { /* no audio */ }
}
const chime = () => [660, 880, 1320].forEach((f, i) => sfx(f, 0.18, i * 0.09));
const fanfare = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => sfx(f, 0.22, i * 0.12));
const buzz = () => { sfx(300, 0.2, 0, 'sawtooth', 0.06); sfx(220, 0.3, 0.18, 'sawtooth', 0.06); };
// read-aloud: OFF unless the 🗣️ button is on
function say(html) {
  if (!save.voice || !window.speechSynthesis || QA) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(html.replace(/<small>.*?<\/small>/g, '').replace(/<[^>]+>/g, ' ').replace(/[\p{Extended_Pictographic}\uFE0F\u200D♥★♣●]/gu, ''));
    u.rate = 0.92; u.pitch = 1.15; speechSynthesis.speak(u);
  } catch (e) { /* no speech */ }
}
let toastT = 0;
function toast(html) { const t = $('#toast'); t.innerHTML = html; t.hidden = false; say(html); clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500); }
let popClose = null;
function popup(iconHTML, html, btn = 'OK!', then = null) {
  $('#pop-icon').innerHTML = iconHTML; $('#pop-text').innerHTML = html; $('#pop-ok').textContent = btn;
  $('#pop').hidden = false; popClose = then; say(html);
}
function closePop() { $('#pop').hidden = true; const f = popClose; popClose = null; if (f) f(); }
$('#pop-ok').onclick = () => { sfx(520, 0.08); closePop(); };
function confetti(extra) {
  const box = $('#confetti');
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('span'); s.textContent = pick(['⭐', '🎉', '✨', '🎈', extra || '⭐']);
    s.style.left = Math.random() * 100 + '%'; s.style.animationDuration = 1.8 + Math.random() * 1.8 + 's'; s.style.animationDelay = Math.random() * 0.6 + 's';
    box.appendChild(s); setTimeout(() => s.remove(), 4500);
  }
}

// ---------------- the loop: renders whichever mode is active ----------------
let active = null;     // { scene, update(dt, t), extraRender() }
function setMode(m) { active = m; }
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (active) {
    if (active.update) active.update(dt, t);
    placeCamera();
    renderer.render(active.scene, camera);
    if (active.extraRender) active.extraRender(dt, t);
  }
  requestAnimationFrame(frame);
}
function resize() {
  const r = canvas.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height;
  camera.fov = r.width < r.height ? 55 : 40; camera.updateProjectionMatrix();
  if (active && active.resize) active.resize();
}
addEventListener('resize', resize);

return { animate, buildToyProp, puff, tapLog, onHover, setHovered, WAVE, $, rnd, pick, shuffle, TAU, QA, renderer, camera, canvas, addLights, mat, G, mesh, canvasTex, sprite, FUR, ANIMALS, SHIRTS, SCARF,
  animalByKind, shirtMat, buildPerson, ownMaterials, setOpacity, cam, setRig, placeCamera, zoom, spin, onTap, pick3, screenOf,
  save, persist, sfx, chime, fanfare, buzz, say, toast, popup, closePop, confetti, setMode, frame, resize, clock };
})();
