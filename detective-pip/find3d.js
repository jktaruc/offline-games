// Detective Pip 3D — "Find It!": spot the WANTED animal in a crowd on a park island.
window.FIND3 = (() => {
'use strict';
const { $, rnd, pick, shuffle, TAU, mat, G, mesh, buildPerson, ANIMALS, SHIRTS, save, persist } = P3;
const HATS = ['none', 'tophat', 'cap', 'sunhat'];
const HAT_NAME = { tophat: 'a top hat', cap: 'a cap', sunhat: 'a sun hat' };
const PATTERNS = ['plain', 'striped', 'spotty'];
const PANTS = [0x2c3e50, 0x6d4c41, 0x7f8c8d, 0x3949ab, 0x455a64];
const ITEMS = [['ball', '🔴', 'red ball'], ['star', '⭐', 'gold star'], ['gift', '🎁', 'present'], ['duck', '🐤', 'rubber duck']];
const LOOK = ['a', 'hat', 'glasses', 'shirt', 'pat'];
const randomLook = () => ({ a: pick(ANIMALS), hat: pick(HATS), glasses: Math.random() < 0.5, shirt: pick(Object.keys(SHIRTS)), pat: pick(PATTERNS) });
const sameLook = (a, b) => LOOK.every(k => a[k] === b[k]);
function nearLook(t) {
  const o = Object.fromEntries(LOOK.map(k => [k, t[k]])), k = pick(LOOK);
  if (k === 'a') o.a = pick(ANIMALS.filter(a => a !== t.a));
  if (k === 'hat') o.hat = pick(HATS.filter(h => h !== t.hat));
  if (k === 'glasses') o.glasses = !t.glasses;
  if (k === 'shirt') o.shirt = pick(Object.keys(SHIRTS).filter(c => c !== t.shirt));
  if (k === 'pat') o.pat = pick(PATTERNS.filter(c => c !== t.pat));
  return o;
}
const shirtName = t => `${t.pat === 'plain' ? '' : t.pat + ' '}${t.shirt} shirt`;
const describe = t => `${t.name.split(' ')[0]} is a ${t.a.kind.toLowerCase()} with ${t.hat === 'none' ? 'no hat' : HAT_NAME[t.hat]}, ${t.glasses ? 'glasses' : 'no glasses'} and a ${shirtName(t)}.`;
function notThem(p, t) {
  const f = t.name.split(' ')[0];
  if (p.a !== t.a) return `That's a ${p.a.kind.toLowerCase()}! ${f} is a ${t.a.kind.toLowerCase()}.`;
  if (p.hat !== t.hat) return t.hat === 'none' ? `That one has a hat! ${f} has no hat.` : `Look at the hat! ${f} has ${HAT_NAME[t.hat]}.`;
  if (p.glasses !== t.glasses) return t.glasses ? `No glasses! ${f} wears glasses.` : `That one has glasses! ${f} has no glasses.`;
  if (p.shirt !== t.shirt) return `Look at the shirt color! ${f} has a ${t.shirt} shirt.`;
  return `Look at the shirt! ${f}'s shirt is ${t.pat === 'plain' ? 'plain' : t.pat}.`;
}

// ---------------- the park island ----------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe6ff);
scene.fog = new THREE.Fog(0xbfe6ff, 90, 200);
P3.addLights(scene);
// ---------------- six island scenes, one per level (like the 2D version) ----------------
const WORLDS = [
  { name: 'Park', ground: 0x8fcf63, side: 0x8a5a33, sea: 0x7cc9f0, sky: 0xbfe6ff, path: 0xead9a6, big: ['tree', 'pine tree'], bigN: 16, small: [], fountain: true, benches: true, lamps: true, flowers: [0xff6b8b, 0xffd23f, 0xffffff, 0xb57bff, 0xff8c42], fence: 0xf3ead8 },
  { name: 'Beach', ground: 0xf3dc9e, side: 0xc9a865, sea: 0x3fc1e8, sky: 0xaee3ff, path: null, big: ['palm tree', 'umbrella'], bigN: 14, small: ['sand castle', 'bucket', 'shell'], smallN: 10, boats: true, fence: null },
  { name: 'Town Square', ground: 0xd8cfc0, side: 0x9b8f7c, sea: 0x7cc9f0, sky: 0xc9ecff, path: 0xc9bea9, big: ['tree', 'house'], bigN: 12, small: ['plant', 'bike'], smallN: 8, fountain: true, benches: true, lamps: true, houses: true, fence: null },
  { name: 'Funfair', ground: 0xa9d86a, side: 0x8a5a33, sea: 0x7cc9f0, sky: 0xffe0b8, path: 0xf1dfb8, big: ['tent', 'tree'], bigN: 12, small: ['present', 'teddy bear'], smallN: 8, ferris: true, balloons: true, fence: 0xffffff },
  { name: 'Farm', ground: 0xb5d36b, side: 0x8a5a33, sea: 0x7cc9f0, sky: 0xc6ecff, path: 0xd9c08a, big: ['farmhouse', 'tractor', 'pine tree', 'hay'], bigN: 12, small: ['corn', 'hay', 'log'], smallN: 12, fence: 0xb07a45 },
  { name: 'Snow Day', ground: 0xf4f8fc, side: 0xb9c7d6, sea: 0x8fb8d8, sky: 0xdbe9f7, path: 0xdfe8f2, big: ['pine tree', 'snowman'], bigN: 16, small: ['rock'], smallN: 6, lamps: true, snow: true, fence: 0xf3ead8 },
];
const R = 28, obstacles = [], clouds = [];
let world = null, worldIndex = -1;
// a couple of extra builders only the islands need
function tent() {
  const g = new THREE.Group();
  const stripes = new THREE.MeshStandardMaterial({ roughness: 0.7, map: P3.canvasTex((x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#e5484d'; x.fillRect(i * w / 12, 0, w / 12 + 1, h); } }) });
  mesh(G.cyl, stripes, [1.6, 1.6, 1.6], [0, 0.8, 0], [0, 0, 0], g);
  mesh(new THREE.ConeGeometry(1, 1, 24), stripes, [1.9, 1.5, 1.9], [0, 2.35, 0], [0, 0, 0], g);
  mesh(G.cyl, mat(0x333333), [0.03, 0.8, 0.03], [0, 3.4, 0], [0, 0, 0], g);
  mesh(G.box, mat(0xffd23f), [0.5, 0.3, 0.02], [0.25, 3.65, 0], [0, 0, 0], g);
  mesh(G.box, mat(0x3b2a20), [0.7, 1.2, 0.05], [0, 0.6, 1.6], [0, 0, 0], g);
  return g;
}
function snowman() {
  const g = new THREE.Group(), w = mat(0xffffff, { roughness: 0.9 });
  mesh(G.sphere, w, [0.75, 0.7, 0.75], [0, 0.65, 0], [0, 0, 0], g); mesh(G.sphere, w, [0.55, 0.52, 0.55], [0, 1.65, 0], [0, 0, 0], g); mesh(G.sphere, w, [0.4, 0.4, 0.4], [0, 2.4, 0], [0, 0, 0], g);
  mesh(G.cone, mat(0xff8c1a), [0.07, 0.35, 0.07], [0, 2.4, 0.55], [Math.PI / 2, 0, 0], g);
  for (const sx of [-1, 1]) mesh(G.sphere, mat(0x222222), [0.05, 0.05, 0.05], [sx * 0.14, 2.52, 0.34], [0, 0, 0], g);
  mesh(G.torus, mat(0xe5484d, { roughness: 0.9 }), [0.42, 0.42, 0.6], [0, 2.05, 0], [Math.PI / 2, 0, 0], g);
  mesh(G.cyl, mat(0x222222), [0.32, 0.4, 0.32], [0, 2.85, 0], [0, 0, 0], g); mesh(G.cyl, mat(0x222222), [0.5, 0.04, 0.5], [0, 2.67, 0], [0, 0, 0], g);
  return g;
}
const bigThing = name => name === 'tent' ? tent() : name === 'snowman' ? snowman() : PROPS.prop(name);
const BIG_R = { tree: 1.1, 'pine tree': 1.0, 'palm tree': 0.8, umbrella: 1.3, house: 2.0, farmhouse: 2.0, tent: 1.8, tractor: 1.3, hay: 1.0, snowman: 0.9 };
const BIG_S = { house: 1.5, farmhouse: 1.5, tractor: 1.4, hay: 1.4, tree: 1.1, 'palm tree': 1.2, umbrella: 1.1 };

function buildWorld(i) {
  if (i === worldIndex) return;
  if (world) scene.remove(world);
  world = new THREE.Group(); scene.add(world); worldIndex = i;
  obstacles.length = 0; clouds.length = 0;
  const W = WORLDS[i], add = o => { world.add(o); return o; };
  scene.background = new THREE.Color(W.sky); scene.fog.color = new THREE.Color(W.sky);
  const island = add(new THREE.Mesh(new THREE.CylinderGeometry(R, R - 1.5, 2.4, 64), [mat(W.side), mat(W.ground, { roughness: 0.95 }), mat(0x6b4426)]));
  island.position.y = -1.2; island.receiveShadow = true; island.userData.ground = true;
  const water = add(new THREE.Mesh(new THREE.CircleGeometry(220, 64), mat(W.sea, { roughness: 0.2 }))); water.rotation.x = -Math.PI / 2; water.position.y = -2.2;
  if (W.path) {
    const sand = mat(W.path, { roughness: 0.9 });
    const ring = add(new THREE.Mesh(new THREE.RingGeometry(9, 11.5, 64), sand)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.receiveShadow = true; ring.userData.ground = true;
    for (const a of [0, Math.PI / 2]) { const p = add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, R * 2 - 3), sand)); p.rotation.set(-Math.PI / 2, 0, a); p.position.y = 0.012; p.receiveShadow = true; p.userData.ground = true; }
  }
  if (W.fountain) { const f = add(PROPS.prop('fountain')); f.scale.setScalar(2.3); obstacles.push({ x: 0, z: 0, r: 3.6 }); }
  if (W.ferris) {   // a big wheel in the middle
    const g = add(new THREE.Group()), steel = mat(0xe5484d, { roughness: 0.4 });
    for (const sx of [-1, 1]) mesh(G.box, mat(0x9aa3ad), [0.2, 6, 0.2], [sx * 1.2, 3, 0], [0, 0, sx * 0.25], g);
    const wheel = new THREE.Group(); wheel.position.y = 6; g.add(wheel); g.userData.wheel = wheel;
    mesh(G.thin, steel, [4.2, 4.2, 4.2], [0, 0, 0], [0, 0, 0], wheel); mesh(G.thin, steel, [4.2, 4.2, 4.2], [0, 0, 0.5], [0, 0, 0], wheel); mesh(G.cyl, mat(0x9aa3ad), [0.3, 0.7, 0.3], [0, 0, 0.25], [Math.PI / 2, 0, 0], wheel);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; mesh(G.box, mat(0xffffff), [0.08, 8.2, 0.08], [0, 0, 0], [0, 0, a], wheel); mesh(G.box, mat([0x2f80ed, 0xffd23f, 0x27ae60, 0x8e44ad][k % 4]), [0.8, 0.6, 0.7], [Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0], [0, 0, 0], wheel); }
    world.userData.wheel = wheel; obstacles.push({ x: 0, z: 0, r: 2.4 });
  }
  if (W.boats) for (let k = 0; k < 5; k++) { const b = add(PROPS.prop('boat')); const a = k / 5 * Math.PI * 2 + 0.3; b.position.set(Math.cos(a) * 38, -2.2, Math.sin(a) * 38); b.rotation.y = -a; b.scale.setScalar(2); }
  const free = (x, z, r) => Math.hypot(x, z) < R - 2 && !(W.path && Math.hypot(x, z) > 8.5 && Math.hypot(x, z) < 12) && (!W.path || (Math.abs(x) > 1.8 && Math.abs(z) > 1.8)) && obstacles.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r);
  if (W.houses) for (let k = 0; k < 9; k++) {   // a ring of houses facing the square
    const a = k / 9 * Math.PI * 2 + 0.2, x = Math.cos(a) * 23, z = Math.sin(a) * 23, h = add(PROPS.prop(k % 2 ? 'house' : 'farmhouse'));
    h.position.set(x, 0, z); h.rotation.y = -a - Math.PI / 2; h.scale.setScalar(1.6); obstacles.push({ x, z, r: 2.4, hide: true });
  }
  for (let t = 0, n = 0; t < 900 && n < W.bigN; t++) {
    const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 20, x = Math.cos(a) * d, z = Math.sin(a) * d, name = pick(W.big), r = BIG_R[name] || 1.2;
    if (!free(x, z, r + 1)) continue; n++;
    const o = add(bigThing(name)); o.position.set(x, 0, z); o.rotation.y = Math.random() * Math.PI * 2; o.scale.setScalar(BIG_S[name] || 1);
    obstacles.push({ x, z, r, hide: true });
  }
  for (let t = 0, n = 0; t < 600 && n < (W.smallN || 0); t++) {
    const a = Math.random() * Math.PI * 2, d = 5 + Math.random() * 21, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 1)) continue; n++;
    const o = add(PROPS.prop(pick(W.small))); o.position.set(x, 0, z); o.rotation.y = Math.random() * Math.PI * 2; o.scale.setScalar(1.2);
    obstacles.push({ x, z, r: 0.7 });
  }
  if (W.benches) for (let t = 0, n = 0; t < 300 && n < 6; t++) {
    const a = Math.random() * Math.PI * 2, d = 12.5 + Math.random() * 1.2, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 1.4)) continue; n++;
    const b = add(new THREE.Group()); b.position.set(x, 0, z); b.rotation.y = -a + Math.PI / 2;
    const wood = mat(0xb5763f), iron = mat(0x333333);
    mesh(G.box, wood, [2, 0.12, 0.6], [0, 0.55, 0], [0, 0, 0], b); mesh(G.box, wood, [2, 0.5, 0.1], [0, 0.85, -0.28], [0, 0, 0], b);
    for (const sx of [-0.85, 0.85]) mesh(G.box, iron, [0.1, 0.55, 0.55], [sx, 0.27, 0], [0, 0, 0], b);
    obstacles.push({ x, z, r: 1.1 });
  }
  if (W.flowers) for (let t = 0, n = 0; t < 400 && n < 40; t++) {
    const a = Math.random() * Math.PI * 2, d = 4 + Math.random() * 23, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 0.3)) continue; n++;
    mesh(G.cyl, mat(0x4f9e3a), [0.03, 0.35, 0.03], [x, 0.17, z], [0, 0, 0], world);
    mesh(G.sphere, mat(pick(W.flowers)), [0.14, 0.1, 0.14], [x, 0.38, z], [0, 0, 0], world);
  }
  if (W.lamps) for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 10.2, z = Math.sin(a) * 10.2;
    mesh(G.cyl, mat(0x2d3436), [0.1, 3.4, 0.1], [x, 1.7, z], [0, 0, 0], world);
    mesh(G.sphere, mat(0xfff3b0, { emissive: 0xffe680, emissiveIntensity: 0.6 }), [0.3, 0.3, 0.3], [x, 3.5, z], [0, 0, 0], world);
  }
  if (W.balloons) for (let k = 0; k < 14; k++) {
    const x = (Math.random() - 0.5) * 40, z = (Math.random() - 0.5) * 40, y = 8 + Math.random() * 8;
    const b = mesh(G.sphere, mat(pick([0xe5484d, 0xffd23f, 0x2f80ed, 0x8e44ad, 0x27ae60]), { roughness: 0.3 }), [0.6, 0.75, 0.6], [x, y, z], [0, 0, 0], world); b.castShadow = false;
    b.userData.floatY = y; clouds.push(b);
  }
  if (W.snow) for (let k = 0; k < 60; k++) { const m = mesh(G.sphere, mat(0xffffff), [0.08, 0.08, 0.08], [(Math.random() - 0.5) * 50, Math.random() * 20, (Math.random() - 0.5) * 50], [0, 0, 0], world); m.castShadow = false; m.userData.snow = true; clouds.push(m); }
  if (W.fence) for (let k = 0; k < 90; k++) { const a = k / 90 * Math.PI * 2; mesh(G.box, mat(W.fence), [0.16, 0.7, 0.16], [Math.cos(a) * (R - 0.5), 0.35, Math.sin(a) * (R - 0.5)], [0, -a, 0], world); }
  for (let k = 0; k < 7; k++) {
    const c = new THREE.Group(), a = Math.random() * Math.PI * 2, d = 85 + Math.random() * 35;
    c.position.set(Math.cos(a) * d, 30 + Math.random() * 14, Math.sin(a) * d); c.scale.setScalar(2.2);
    for (let j = 0; j < 4; j++) { const m = mesh(G.ico, mat(0xffffff, { flatShading: true }), [2 + Math.random() * 1.5, 1.4 + Math.random(), 2], [j * 2 - 3, Math.random(), Math.random()], [0, 0, 0], c); m.castShadow = false; }
    c.userData.spin = (Math.random() - 0.5) * 0.02; add(c); clouds.push(c);
  }
}
buildWorld(0);

function buildItem(kind) {
  const g = new THREE.Group();
  if (kind === 'ball') mesh(G.sphere, mat(0xe53935, { roughness: 0.3 }), [0.3, 0.3, 0.3], [0, 0.3, 0], [0, 0, 0], g);
  if (kind === 'gift') { mesh(G.box, mat(0x3f8efc), [0.55, 0.45, 0.55], [0, 0.23, 0], [0, 0, 0], g); mesh(G.box, mat(0xffd23f), [0.12, 0.47, 0.57], [0, 0.23, 0], [0, 0, 0], g); mesh(G.box, mat(0xffd23f), [0.57, 0.47, 0.12], [0, 0.23, 0], [0, 0, 0], g); }
  if (kind === 'star') {
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.38, a = i / 10 * TAU + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), mat(0xffc928, { metalness: 0.3, roughness: 0.3, emissive: 0x553300, emissiveIntensity: 0.3 }));
    m.position.y = 0.45; m.castShadow = true; g.add(m); g.userData.spinner = m;
  }
  if (kind === 'duck') { const y = mat(0xffd23f); mesh(G.sphere, y, [0.32, 0.24, 0.24], [0, 0.22, 0], [0, 0, 0], g); mesh(G.sphere, y, [0.17, 0.17, 0.17], [0.18, 0.5, 0], [0, 0, 0], g); mesh(G.cone, mat(0xff8c1a), [0.07, 0.14, 0.07], [0.36, 0.48, 0], [0, 0, -Math.PI / 2], g); }
  return g;
}

const S = { people: [], items: [], target: null, found: new Set(), hints: 0, rings: [] };
function newPicture() {
  Music.play('find');
  buildWorld((save.findLevel - 1) % WORLDS.length);
  for (const p of S.people) scene.remove(p.obj);
  for (const it of S.items) scene.remove(it.obj);
  S.people = []; S.items = []; S.rings = []; S.found = new Set(); S.hints = 0;
  const lv = save.findLevel, n = Math.min(26 + 8 * (lv - 1), 80), near = Math.min(0.35 + 0.06 * (lv - 1), 0.75);
  const target = randomLook(); target.name = pick(target.a.names) + ' ' + target.a.kind;
  S.target = target;
  const spot = () => { for (let i = 0; i < 500; i++) { const a = Math.random() * TAU, d = 4.5 + Math.random() * 21.5, x = Math.cos(a) * d, z = Math.sin(a) * d; if (obstacles.every(o => Math.hypot(o.x - x, o.z - z) > o.r + 0.6) && S.people.every(p => Math.hypot(p.obj.position.x - x, p.obj.position.z - z) > 1.2)) return [x, z]; } return [Math.random() * 10, Math.random() * 10]; };
  for (let i = 0; i < n; i++) {
    let look = i === 0 ? target : null;
    if (!look) do { look = Math.random() < near ? nearLook(target) : randomLook(); } while (sameLook(look, target));
    const p = { ...look, pants: pick(PANTS), wave: Math.random() < 0.15 };
    p.obj = buildPerson(p);
    const [x, z] = spot(); p.obj.position.set(x, 0, z); p.obj.rotation.y = Math.random() * TAU;
    p.walk = !p.wave && Math.random() < 0.65; p.speed = 0.7 + Math.random() * 0.6; p.phase = Math.random() * TAU; p.goal = null;
    p.obj.traverse(m => { m.userData.pi = i; });
    scene.add(p.obj); S.people.push(p);
  }
  const trees = shuffle(obstacles.filter(o => o.hide));
  shuffle(ITEMS).slice(0, Math.min(2 + Math.floor((lv - 1) / 2), 4)).forEach(([kind, e, name], i) => {
    const t = trees[i % trees.length], a = Math.random() * TAU;
    const it = { kind, e, name, obj: buildItem(kind) };
    it.obj.position.set(t.x + Math.cos(a) * 1.6, 0, t.z + Math.sin(a) * 1.6);
    it.obj.traverse(m => { m.userData.ii = i; });
    scene.add(it.obj); S.items.push(it);
  });
  $('#f-name').textContent = target.name;
  $('#f-desc').textContent = describe(target);
  $('#f-wanted').classList.remove('got');
  $('#f-items').innerHTML = '<span>Also find:</span>' + S.items.map((it, i) => `<span class="fi" data-i="${i}" title="${it.name}">${it.e}</span>`).join('');
  posterPerson(target);
  P3.setRig({ az: 0.6, pol: 0.88, r: 62, focus: new THREE.Vector3(0, 0, 0) });
  P3.popup('🔎', `<b>${target.name}</b> is hiding in the park! ${describe(target)}<br>Also find: ${S.items.map(i => i.e).join(' ')}<br><small>Drag to spin the park around. Pinch or ➕ to zoom. Tap the grass to look there.</small>`, "🔎 Let's look!");
}

// the WANTED poster: a small spinning copy of the target
const pr = new THREE.WebGLRenderer({ canvas: $('#poster'), antialias: true, alpha: true });
pr.outputColorSpace = THREE.SRGBColorSpace;
const pScene = new THREE.Scene(), pCam = new THREE.PerspectiveCamera(30, 140 / 168, 0.1, 50);
pScene.add(new THREE.HemisphereLight(0xffffff, 0x888866, 1.6));
const pl = new THREE.DirectionalLight(0xffffff, 1.6); pl.position.set(-2, 4, 5); pScene.add(pl);
pCam.position.set(0, 1.3, 6.2); pCam.lookAt(0, 1.05, 0);
let pModel = null;
function posterPerson(t) { if (pModel) pScene.remove(pModel); pModel = buildPerson({ ...t, pants: 0x2c3e50 }); pScene.add(pModel); }

function tap(x, y) {
  const hits = P3.pick3(x, y, scene);
  const hit = hits.find(h => h.object.userData.pi != null || h.object.userData.ii != null || h.object.userData.ground || h.object.parent === scene || h.object.parent?.parent === scene);
  if (!hit) return;
  const u = hit.object.userData;
  if (u.pi != null) { if (u.pi === 0) return foundTarget(); P3.sfx(330, 0.12); P3.toast(`${S.people[u.pi].a.e} ${notThem(S.people[u.pi], S.target)}`); return; }
  if (u.ii != null) return foundItem(u.ii);
  if (u.ground) { P3.cam.goal.set(hit.point.x * 0.8, 0, hit.point.z * 0.8); if (P3.cam.tr > 30) P3.cam.tr = 26; }
}
function hover(x, y) {
  const hit = P3.pick3(x, y, scene).find(h => h.object.userData.pi != null || h.object.userData.ii != null || h.object.userData.ground || h.object.parent === scene || h.object.parent?.parent === scene);
  if (!hit) return null;
  const u = hit.object.userData;
  return u.pi != null ? S.people[u.pi].obj : u.ii != null ? S.items[u.ii].obj : null;
}
function ringAt(obj, color, r) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 8, 40), mat(color, { emissive: color, emissiveIntensity: 0.6 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; obj.add(ring); S.rings.push(ring);
}
function foundTarget() {
  if (S.found.has('t')) return;
  const p = S.people[0]; S.found.add('t'); p.walk = false; p.happy = 0;
  ringAt(p.obj, 0x4caf50, 0.9); $('#f-wanted').classList.add('got');
  P3.chime(); P3.toast(`🎉 You found <b>${S.target.name}</b>!`);
  P3.cam.goal.set(p.obj.position.x, 0, p.obj.position.z); P3.cam.tr = Math.min(P3.cam.tr, 18);
  checkWin();
}
function foundItem(i) {
  if (S.found.has('i' + i)) return;
  const it = S.items[i]; S.found.add('i' + i); it.happy = 0;
  ringAt(it.obj, 0x4caf50, 0.6); document.querySelector(`#f-items .fi[data-i="${i}"]`).classList.add('got');
  P3.chime(); P3.toast(`${it.e} You found the ${it.name}!`);
  checkWin();
}
function checkWin() {
  if (S.found.size < S.items.length + 1) return;
  const stars = Math.max(1, 3 - S.hints);
  setTimeout(() => {
    if (save.sound) Music.jingle(); P3.confetti(S.target.a.e);
    save.findLevel++; save.stars += stars; P3.persist();
    P3.popup('🎉', `You found ${S.target.name.split(' ')[0]} and everything else! ${'⭐'.repeat(stars)}`, 'Next picture ➡', newPicture);
  }, 1200);
}
function hint() {
  const goal = !S.found.has('t') ? S.people[0].obj : (S.items.find((_, i) => !S.found.has('i' + i)) || {}).obj;
  if (!goal) return;
  S.hints++;
  const r = Math.max(2.5, 7 - 2 * (S.hints - 1));
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.15, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a4c, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  c.position.set(goal.position.x + (Math.random() - 0.5) * r * 0.8, 0.1, goal.position.z + (Math.random() - 0.5) * r * 0.8);
  scene.add(c); setTimeout(() => scene.remove(c), 4500);
  P3.cam.goal.set(c.position.x, 0, c.position.z); P3.cam.tr = Math.min(P3.cam.tr, 24);
  P3.toast(goal === S.people[0].obj ? `Look inside the orange circle for ${S.target.name.split(' ')[0]}! 👀` : 'Look inside the orange circle! 👀');
}

function update(dt, t) {
  for (const p of S.people) {
    const o = p.obj, ud = o.userData;
    if (p.walk) {
      if (!p.goal || Math.hypot(p.goal[0] - o.position.x, p.goal[1] - o.position.z) < 0.5) { const a = Math.random() * TAU, d = 4.5 + Math.random() * 21; p.goal = [Math.cos(a) * d, Math.sin(a) * d]; }
      const dx = p.goal[0] - o.position.x, dz = p.goal[1] - o.position.z, d = Math.hypot(dx, dz);
      o.position.x += dx / d * p.speed * dt; o.position.z += dz / d * p.speed * dt;
      for (const ob of obstacles) { const ox = o.position.x - ob.x, oz = o.position.z - ob.z, od = Math.hypot(ox, oz); if (od < ob.r + 0.5) { o.position.x = ob.x + ox / od * (ob.r + 0.5); o.position.z = ob.z + oz / od * (ob.r + 0.5); p.goal = null; } }
      const want = Math.atan2(dx, dz); let diff = want - o.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff)); o.rotation.y += diff * Math.min(1, dt * 5);
    }
    P3.animate(o, { walk: p.walk ? p.speed : 0, wave: p.wave, happy: p.happy, phase: p.phase }, t, dt);
    if (p.happy != null) { p.happy += dt; o.rotation.y += dt * 3; }
  }
  for (const it of S.items) { if (it.obj.userData.spinner) it.obj.userData.spinner.rotation.y += dt; if (it.happy != null) { it.happy += dt; it.obj.position.y = Math.abs(Math.sin(it.happy * 5)) * 0.4; } }
  for (const c of clouds) {
    if (c.userData.spin) c.rotation.y += c.userData.spin * dt;
    if (c.userData.floatY) c.position.y = c.userData.floatY + Math.sin(t + c.position.x) * 0.4;
    if (c.userData.snow) { c.position.y -= dt * 1.5; if (c.position.y < 0) c.position.y = 20; }
  }
  if (world && world.userData.wheel) world.userData.wheel.rotation.z += dt * 0.15;
}
function extraRender(dt, t) { if (pModel) { pModel.rotation.y = Math.sin(t * 0.8) * 0.6; P3.animate(pModel, { wave: true }, t, dt); pr.render(pScene, pCam); } }

const mode = { scene, update, extraRender };
function enter() {
  P3.cam.lim = { az: [-Infinity, Infinity], pol: [0.35, 1.3], r: [9, 75] };
  P3.cam.onZoom = () => { if (P3.cam.tr > 50) P3.cam.goal.set(0, 0, 0); };
  P3.onTap(tap); P3.onHover(hover); P3.setMode(mode);
  $('#hint').onclick = hint;
  newPicture();
}
return { enter, S, tap, hint, scene, WORLDS, buildWorld, get worldIndex() { return worldIndex; }, obstacles };
})();
