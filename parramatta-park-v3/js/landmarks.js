// Reference-based reconstructions of the vertical-slice landmarks.
// Footprints, positions and orientation: OpenStreetMap (survey-derived). Heights, openings and details: estimated from
// openly licensed reference photographs (Wikimedia Commons) — see docs/ASSET_MANIFEST.md. Hidden sides are approximations.
import * as THREE from './vendor/three-bundle.min.js';
import { BufferGeometryUtils } from './vendor/three-bundle.min.js';

/* ------------------------------------------------------------ helpers */
class Builder {                      // collects geometry per material and merges into few draw calls
  constructor() { this.parts = {}; }
  add(geo, key, m) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    if (m) g.applyMatrix4(m);
    (this.parts[key] ||= []).push(g);
  }
  box(key, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { this.add(new THREE.BoxGeometry(w, h, d), key, T(x, y + h / 2, z, ry, rx, rz)); }
  build(mats, opts = {}) {
    for (const m of Object.values(mats)) if (m && !m.userData.ao && opts.groundY !== undefined) { m.userData.ao = true; contactShade(m, opts.groundY); }
    const g = new THREE.Group();
    for (const [k, list] of Object.entries(this.parts)) {
      const m = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(list), mats[k]);
      m.castShadow = opts.cast !== false && !/glass/.test(k); m.receiveShadow = true; m.userData.collide = true; m.name = k;
      g.add(m);
    }
    return g;
  }
}
// cheap baked-looking contact shading: walls darken within ~1 m of the ground; downward faces (soffits) darker
export function contactShade(mat, groundY) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev && prev(sh, r); sh.uniforms.gY = { value: groundY };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPc; varying vec3 vWNc;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPc = (modelMatrix * vec4(transformed, 1.0)).xyz; vWNc = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPc; varying vec3 vWNc; uniform float gY;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n float cAO = mix(0.55, 1.0, smoothstep(gY - 0.2, gY + 1.1, vWPc.y)) * mix(1.0, 0.55, smoothstep(-0.3, -0.9, vWNc.y));\n reflectedLight.indirectDiffuse *= cAO; reflectedLight.directDiffuse *= mix(1.0, cAO, 0.5);');
  };
  mat.customProgramCacheKey = () => (mat.type + 'cAO' + groundY.toFixed(1));
}
const T = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));

// wall slab in face space: x 0..W along the face, y 0..H, front at z=0, back at z=-t; openings are holes
function slab(W, H, t, openings = []) {
  const s = new THREE.Shape([[0, 0], [W, 0], [W, H], [0, H]].map(p => new THREE.Vector2(...p)));
  for (const o of openings) s.holes.push(openingPath(o));
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -t);
  return g;
}
function openingPath(o) {                 // rect | round (semicircular head) | tudor (four-centred arch)
  const p = new THREE.Path(), { x, y, w, h } = o;
  if (o.shape === 'round') {
    const r = w / 2; p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h - r); p.absarc(x + r, y + h - r, r, 0, Math.PI, false); p.lineTo(x, y);
  } else if (o.shape === 'tudor') {
    const rise = o.rise ?? w * 0.28, spring = y + h - rise, r1 = w * 0.22;
    p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, spring);
    p.absarc(x + w - r1, spring, r1, 0, Math.PI * 0.42, false);
    p.lineTo(x + w / 2, y + h); p.lineTo(x + r1 - r1 * Math.cos(Math.PI * 0.58) + 0.0001, spring + r1 * Math.sin(Math.PI * 0.42));
    p.absarc(x + r1, spring, r1, Math.PI * 0.58, Math.PI, false); p.lineTo(x, y);
  } else { p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x, y + h); p.lineTo(x, y); }
  return p;
}
// place face-space geometry onto a building face: origin (ox, oz) in building space, face rotation ry
const face = (ox, oy, oz, ry) => T(ox, oy, oz, ry);

/* ------------------------------------------------------------ procedural material textures (no external assets) */
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t;
}
function ashlarRender(plasterImg) {        // lime render scored to imitate ashlar (Old Colonial Georgian)
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#ece2cb'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${150 + Math.random() * 60},${140 + Math.random() * 50},${110 + Math.random() * 40},${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 8, 2 + Math.random() * 8); }
    g.strokeStyle = 'rgba(120,108,88,0.38)'; g.lineWidth = 1.4;
    const course = h / 5;                    // texture spans 2.25 m => 0.45 m courses, 1.1 m blocks
    for (let r = 0; r < 5; r++) { g.beginPath(); g.moveTo(0, r * course + 0.5); g.lineTo(w, r * course + 0.5); g.stroke();
      const off = (r % 2) * w / 4; for (let k = 0; k < 3; k++) { const x = (off + k * w / 2) % w; g.beginPath(); g.moveTo(x, r * course); g.lineTo(x, (r + 1) * course); g.stroke(); } }
  });
}
function louvreTex() {
  return canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = '#1b201c'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h - 6; y += 7) { g.fillStyle = '#2a312b'; g.fillRect(5, y, w - 10, 4); g.fillStyle = '#0d100e'; g.fillRect(5, y + 4, w - 10, 2); }
    g.strokeStyle = '#2f362f'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, w - 5, h - 5); g.fillStyle = '#2f362f'; g.fillRect(0, h / 2 - 3, w, 6);
  });
}

/* ------------------------------------------------------------ windows, doors, columns */
// Georgian 6-over-6 double-hung sash in an opening (face space), with sandstone sill and optional louvred shutters
function sashWindow(B, x, y, w, h, opt = {}) {
  const fr = 0.07, d = -0.16;                                  // frame set back in the reveal
  B.box('frame', w, fr, 0.1, x + w / 2, y + h - fr, d); B.box('frame', w, fr, 0.1, x + w / 2, y, d);
  B.box('frame', fr, h, 0.1, x + fr / 2, y, d); B.box('frame', fr, h, 0.1, x + w - fr / 2, y, d);
  B.box('frame', w - 2 * fr, 0.06, 0.08, x + w / 2, y + h / 2 - 0.03, d + 0.02);            // meeting rail
  B.box('glass', w - 2 * fr, h - 2 * fr, 0.01, x + w / 2, y + fr, d - 0.02);
  for (let i = 1; i < 3; i++) B.box('frame', 0.025, h - 2 * fr, 0.03, x + fr + (w - 2 * fr) * i / 3, y + fr, d + 0.03);
  for (const fy of [0.25, 0.75]) B.box('frame', w - 2 * fr, 0.025, 0.03, x + w / 2, y + h * fy - 0.0125, d + 0.03);
  B.box('sill', w + 0.2, 0.09, 0.28, x + w / 2, y - 0.09, 0.08);
  if (opt.shutters) for (const s of [-1, 1]) {
    const cx = s < 0 ? x - w / 4 - 0.04 : x + w + w / 4 + 0.04;
    B.add(new THREE.BoxGeometry(w / 2 + 0.03, h, 0.04), 'shutter', T(cx, y + h / 2, 0.03));
  }
}
function panelDoor(B, x, y, w, h) {
  B.box('door', w, h, 0.07, x + w / 2, y, -0.2);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) B.box('door', w / 2 - 0.16, h / 3 - 0.18, 0.03, x + w / 4 + c * w / 2, y + 0.1 + r * h / 3, -0.15);
  B.box('frame', w + 0.12, 0.08, 0.12, x + w / 2, y + h, -0.18);
}
function fanlight(B, cx, y, r) {           // semicircular fanlight with radial glazing bars
  B.add(new THREE.CircleGeometry(r, 24, 0, Math.PI), 'glass', T(cx, y, -0.2));
  for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; B.add(new THREE.BoxGeometry(r, 0.03, 0.03), 'frame', T(cx + Math.cos(a) * r / 2, y + Math.sin(a) * r / 2, -0.17, 0, 0, a)); }
  B.add(new THREE.TorusGeometry(r, 0.04, 6, 24, Math.PI), 'frame', T(cx, y, -0.17));
}
function tuscanColumn(B, key, x, y, z, h, r) {
  const prof = [[0, 0], [r * 1.35, 0], [r * 1.35, 0.12], [r * 1.12, 0.16], [r * 1.05, 0.24], [r, 0.3], [r * 0.86, h - 0.42], [r * 0.92, h - 0.36], [r * 1.05, h - 0.3], [r * 1.25, h - 0.18], [r * 1.32, h - 0.18], [r * 1.32, h], [0, h]];
  B.add(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 20), key, T(x, y, z));
}

/* ------------------------------------------------------------ Old Government House */
// Local frame: +Z faces the street (outward, bearing ~106°), x = a0 - along, z = -depth. Along/depth from OSM (way 214519085, 214519091/2).
export function buildOGH(ctx) {
  const { tex, H, normalMaps } = ctx;
  const F0 = new THREE.Vector2(229.3, 229.0), f = new THREE.Vector2(-0.278, 0.961);
  const A0 = 10.5;
  const origin = F0.clone().addScaledVector(f, A0);
  const yaw = Math.atan2(f.y, -f.x);
  const L = (along, depth) => [A0 - along, -depth];
  // ground: sample terrain along the front of the main block
  let gmax = -1e9, gmin = 1e9;
  for (let a = -17; a <= 38; a += 3) for (let d = 0; d <= 25; d += 4) { const p = F0.clone().addScaledVector(f, a).add(new THREE.Vector2(-0.961, -0.278).multiplyScalar(d)); const h = H(p.x, p.y); gmax = Math.max(gmax, h); gmin = Math.min(gmin, h); }
  const floor = gmax + 0.45;
  const B = new Builder();
  const plaster = ashlarRender();
  const mats = {
    render: new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.88, normalMap: normalMaps ? tex('plaster_n.jpg', false) : null, normalScale: new THREE.Vector2(0.4, 0.4) }),
    trim: new THREE.MeshStandardMaterial({ color: 0xf3ecdc, roughness: 0.7 }),
    frame: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.55 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x141b20, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.4 }),
    shutter: new THREE.MeshStandardMaterial({ map: louvreTex(), roughness: 0.6 }),
    sill: new THREE.MeshStandardMaterial({ map: tex('sandstone_d.jpg'), color: 0xe8dcc0, roughness: 0.9 }),
    stone: new THREE.MeshStandardMaterial({ map: tex('sandstone_d.jpg'), roughness: 0.92 }),
    roof: new THREE.MeshStandardMaterial({ map: tex('roof_slate_d.jpg'), color: 0x9a8b7c, roughness: 0.8, normalMap: normalMaps ? tex('roof_slate_n.jpg', false) : null }),
    door: new THREE.MeshStandardMaterial({ map: tex('timber_d.jpg'), color: 0xa0643a, roughness: 0.55 }),
    column: new THREE.MeshStandardMaterial({ color: 0xece4cf, roughness: 0.75 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x23231f, roughness: 0.9 }),
  };
  mats.roof.map.repeat.set(0.6, 0.6);
  // shutter mapping: one louvre per shutter
  const shutterUV = g => g;
  // --- main two-storey block: along 0..21, depth 0..15.9; eaves 7.4 m above floor
  const W = 21, D = 15.9, Hm = 7.4, t = 0.5;
  const gwin = (x) => ({ x, y: 0.75, w: 1.1, h: 2.2 }), uwin = (x) => ({ x, y: 4.45, w: 1.05, h: 1.8 });
  // along positions measured from the reference photograph (scaled to the 21 m OSM façade)
  const upA = [3.0, 5.8, 10.45, 15.1, 17.9], gA = [3.0, 5.8, 15.1, 17.9];
  const doorA = 10.45;
  const frontOpen = [...upA.map(a => uwin(W - a - 0.525)), ...gA.map(a => ({ ...gwin(W - a - 0.55), closed: a < 7 })), { x: W - doorA - 1.1, y: 0.0, w: 2.2, h: 3.45, shape: 'round' }];
  // front façade (x runs right->left in along space, so x_face = W - along)
  const [fx, fz] = L(W, 0);
  B.add(slab(W, Hm, t, frontOpen), 'render', face(fx, floor, fz, 0));
  // windows placed in world-of-building coordinates
  const putWin = (fxo, ry, o, shutters = true) => {
    const B2 = new Builder();
    if (o.closed) { for (const s2 of [0, 1]) B2.add(new THREE.BoxGeometry(o.w / 2 - 0.01, o.h, 0.05), 'shutter', T(o.x + o.w / 4 + s2 * o.w / 2, o.y + o.h / 2, -0.06)); B2.box('sill', o.w + 0.2, 0.09, 0.28, o.x + o.w / 2, o.y - 0.09, 0.08); }
    else sashWindow(B2, o.x, o.y, o.w, o.h, { shutters });
    for (const [k, list] of Object.entries(B2.parts)) for (const g of list) B.add(g, k, face(fxo[0], floor, fxo[1], ry));
  };
  for (const o of frontOpen) if (o.shape !== 'round') putWin([fx, fz], 0, o);
  // door, sidelights and fanlight
  { const B2 = new Builder(); const dx = W - doorA; panelDoor(B2, dx - 0.65, 0, 1.3, 2.55);
    for (const s of [-1, 1]) { B2.box('glass', 0.3, 2.3, 0.01, dx + s * 0.88, 0.15, -0.22); B2.box('frame', 0.08, 2.55, 0.1, dx + s * 1.06, 0, -0.18); B2.box('frame', 0.08, 2.55, 0.1, dx + s * 0.7, 0, -0.18); }
    fanlight(B2, dx, 2.55, 1.05);
    for (const [k, list] of Object.entries(B2.parts)) for (const g of list) B.add(g, k, face(fx, floor, fz, 0)); }
  // side and rear façades (approximation: regular bays; not verified from references)
  const sideOpen = [{ x: D * 0.55 - 0.55, y: 0.75, w: 1.1, h: 2.2, closed: true }, { x: D * 0.55 - 0.52, y: 4.45, w: 1.05, h: 1.8, closed: true }];   // oblique reference: one per floor, shutters closed
  const rearOpen = [0.15, 0.32, 0.5, 0.68, 0.85].flatMap(p => [{ x: W * p - 0.55, y: 0.75, w: 1.1, h: 2.2 }, { x: W * p - 0.52, y: 4.45, w: 1.05, h: 1.8 }]);
  const right = L(0, 0), left = L(W, D);
  B.add(slab(D, Hm, t, sideOpen), 'render', face(right[0], floor, right[1], Math.PI / 2));   // north side
  for (const o of sideOpen) putWin([right[0], right[1]], Math.PI / 2, o);
  B.add(slab(D, Hm, t, sideOpen), 'render', face(left[0], floor, left[1], -Math.PI / 2));    // south side
  for (const o of sideOpen) putWin([left[0], left[1]], -Math.PI / 2, o);
  const rear = L(0, D);
  B.add(slab(W, Hm, t, rearOpen), 'render', face(rear[0], floor, rear[1], Math.PI));
  for (const o of rearOpen) putWin([rear[0], rear[1]], Math.PI, o, false);
  // plinth, string course, eaves
  const mid = L(W / 2, D / 2);
  B.box('stone', W + 0.3, floor - gmin + 0.5, D + 0.3, mid[0], gmin - 0.5, mid[1]);
  B.box('trim', W + 1.9, 0.24, D + 1.9, mid[0], floor + Hm - 0.02, mid[1]);                    // fascia / boxed eaves
  B.box('trim', W + 1.7, 0.05, D + 1.7, mid[0], floor + Hm - 0.06, mid[1]);
  // hipped roof, low pitch (~21°), deep eaves
  const roof = hip(W, D, 0.37, 0.95); roof.translate(mid[0], floor + Hm + 0.2, mid[1]);
  B.add(roof, 'roof');
  // chimney: one low rendered stack visible towards the rear of the north hip in the oblique reference (south one assumed by symmetry)
  for (const a of [2.6, W - 2.6]) { const c = L(a, D - 3.2); B.box('render', 1.1, 2.6, 0.75, c[0], floor + Hm + 1.0, c[1]); B.box('trim', 1.3, 0.16, 0.95, c[0], floor + Hm + 3.6, c[1]); }
  // downpipes at the front corners (oblique reference)
  for (const a of [0.15, W - 0.15]) { const c = L(a, -0.08); B.add(new THREE.CylinderGeometry(0.05, 0.05, Hm, 8), 'trim', T(c[0], floor + Hm / 2, c[1])); }  // --- portico (Greenway, c.1816): along 7.1..13.2 (OSM), projection 1.4 m + steps
  const pc = L(doorA, 0);
  for (const a of [7.75, 8.95, 11.95, 13.15]) { const p = L(a, -1.15); tuscanColumn(B, 'column', p[0], floor, p[1], 3.55, 0.2); }
  for (const a of [7.75, 13.15]) { const p = L(a, -0.1); B.box('column', 0.42, 3.55, 0.25, p[0], floor, p[1]); }  // pilasters
  B.box('trim', 6.3, 0.34, 1.75, pc[0], floor + 3.55, pc[1] + 0.85);              // architrave
  B.box('trim', 6.3, 0.32, 1.75, pc[0], floor + 3.89, pc[1] + 0.85);              // frieze
  B.box('trim', 6.6, 0.14, 1.95, pc[0], floor + 4.21, pc[1] + 0.95);              // cornice
  B.box('roof', 6.4, 0.08, 1.85, pc[0], floor + 4.35, pc[1] + 0.9);
  B.box('stone', 6.4, 0.12, 1.75, pc[0], floor - 0.12, pc[1] + 0.85);              // portico floor
  for (let i = 0; i < 3; i++) B.box('stone', 7.2 - i * 0.2, floor - gmin - i * 0.17 - 0.12 + 0.2, 0.38, pc[0], gmin - 0.2, pc[1] + 1.95 + (2 - i) * 0.36);
  // vents in plinth
  for (const a of [1.5, 4.4, 16.5, 19.5]) { const p = L(a, -0.16); B.box('dark', 0.25, 0.15, 0.02, p[0], floor - 0.32, p[1]); }
  // --- single-storey pavilions and links (OSM ways 214519091 north, 214519092 south)
  const pav = (a0, a1, d0, d1, eave) => {
    const w = a1 - a0, d = d1 - d0, c = L((a0 + a1) / 2, (d0 + d1) / 2), fr = L(a1, d0), rr = L(a0, d1);
    const op = [{ x: w * 0.3 - 0.5, y: 0.7, w: 1.0, h: 2.0 }, { x: w * 0.7 - 0.5, y: 0.7, w: 1.0, h: 2.0 }];
    B.add(slab(w, eave, 0.4, op), 'render', face(fr[0], floor, fr[1], 0));
    for (const o of op) putWin(fr, 0, o);
    B.add(slab(w, eave, 0.4), 'render', face(rr[0], floor, rr[1], Math.PI));
    const s1 = L(a0, d0), s2 = L(a1, d1);
    const sop = [{ x: d * 0.5 - 0.5, y: 0.7, w: 1.0, h: 2.0 }];
    B.add(slab(d, eave, 0.4, sop), 'render', face(s1[0], floor, s1[1], Math.PI / 2)); putWin(s1, Math.PI / 2, sop[0]);
    B.add(slab(d, eave, 0.4, sop), 'render', face(s2[0], floor, s2[1], -Math.PI / 2)); putWin(s2, -Math.PI / 2, sop[0]);
    B.box('stone', w + 0.2, floor - gmin + 0.5, d + 0.2, c[0], gmin - 0.5, c[1]);
    B.box('trim', w + 1.5, 0.2, d + 1.5, c[0], floor + eave - 0.02, c[1]);
    const r = hip(w, d, 0.4, 0.75); r.translate(c[0], floor + eave + 0.15, c[1]); B.add(r, 'roof');
  };
  pav(-17.2, -5.9, 4.3, 25.0, 4.1);
  pav(27.0, 38.0, 3.4, 20.4, 4.1);
  const link = (a0, a1, d0, d1) => { const w = a1 - a0, d = d1 - d0, c = L((a0 + a1) / 2, (d0 + d1) / 2), fr = L(a1, d0);
    B.add(slab(w, 3.7, 0.4, [{ x: w / 2 - 0.5, y: 0.0, w: 1.0, h: 2.4 }]), 'render', face(fr[0], floor, fr[1], 0));
    B.box('render', w, 3.7, d - 0.4, c[0], floor, c[1] - 0.2);
    const r = hip(w, d, 0.4, 0.5); r.translate(c[0], floor + 3.75, c[1]); B.add(r, 'roof'); };
  link(-6.0, 0, 7.0, 13.9); link(21.0, 27.1, 6.7, 13.0);
  const g = B.build(mats, { groundY: gmin });
  g.position.set(origin.x, 0, origin.y); g.rotation.y = yaw; g.name = 'Old Government House';
  g.updateMatrixWorld(true);
  // colliders: OSM footprints in world space (+ portico columns)
  const colliders = [{ poly: ctx.footprint(214519085) }, { poly: ctx.footprint(214519091) }, { poly: ctx.footprint(214519092) }];
  for (const a of [7.75, 8.95, 11.95, 13.15]) { const p = L(a, -1.15), v = new THREE.Vector3(p[0], 0, p[1]).applyMatrix4(g.matrixWorld); colliders.push({ x: v.x, z: v.z, r: 0.3 }); }
  return { group: g, colliders, floor };
}
function hip(L, W, pitch, over) {          // hip roof, long axis local x, base at y=0
  const l = L / 2 + over, w = W / 2 + over, h = w * Math.tan(pitch), r = Math.max(0, l - w);
  const P = [-l, 0, -w, l, 0, -w, l, 0, w, -l, 0, w, -r, h, 0, r, h, 0];
  const I = [0, 4, 5, 0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3, 3, 4, 0];
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  g = g.toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const side = Math.abs(n.getX(i)) > Math.abs(n.getZ(i)); uv[i * 2] = side ? p.getZ(i) : p.getX(i); uv[i * 2 + 1] = (side ? Math.abs(p.getX(i)) : Math.abs(p.getZ(i))) / Math.cos(pitch); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  // soffit underside
  const s = new THREE.PlaneGeometry(L + 2 * over, W + 2 * over); s.rotateX(Math.PI / 2);
  return BufferGeometryUtils.mergeGeometries([g, s.toNonIndexed()]);
}

/* ------------------------------------------------------------ George Street Gatehouse (1885, Tudor Revival) */
// Local frame: +Z faces George St (east), x = a0 - along. Along 0 = north-east corner of OSM way 925449560.
export function buildGatehouse(ctx) {
  const { tex, H, normalMaps } = ctx;
  const G0 = new THREE.Vector2(485.0, 296.5), f = new THREE.Vector2(-0.2281, 0.9736), inN = new THREE.Vector2(-0.9736, -0.2281);
  const A0 = 9.0, origin = G0.clone().addScaledVector(f, A0), yaw = Math.atan2(f.y, -f.x);
  const L = (a, d) => [A0 - a, -d];
  let gmin = 1e9, gmax = -1e9;
  for (let a = -1; a <= 19; a += 2) for (let d = -2; d <= 9; d += 2) { const p = G0.clone().addScaledVector(f, a).addScaledVector(inN, d); const h = H(p.x, p.y); gmin = Math.min(gmin, h); gmax = Math.max(gmax, h); }
  const base = gmin + 0.05;
  const brick = tex('brick_d.jpg'); brick.repeat.set(0.8, 0.8);
  const mats = {
    brick: new THREE.MeshStandardMaterial({ map: brick, color: 0xffc2ad, roughness: 0.88, normalMap: normalMaps ? tex('brick_n.jpg', false) : null }),
    dress: new THREE.MeshStandardMaterial({ map: tex('plaster_d.jpg'), color: 0xf6efdc, roughness: 0.8 }),
    plinth: new THREE.MeshStandardMaterial({ color: 0x3e3d3a, roughness: 0.75 }),
    frame: new THREE.MeshStandardMaterial({ color: 0xf2ecdf, roughness: 0.55 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x151c22, roughness: 0.05, envMapIntensity: 1.3 }),
    sill: new THREE.MeshStandardMaterial({ color: 0xeee6d2, roughness: 0.7 }),
    shutter: new THREE.MeshStandardMaterial({ color: 0x222 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x1f3a2a, roughness: 0.45, metalness: 0.55 }),
    lead: new THREE.MeshStandardMaterial({ color: 0x55585a, roughness: 0.6 }),
  };
  const B = new Builder();
  const quoins = (x, z, ry, y0, y1, along = 1) => {            // alternating long/short rendered quoins on a corner
    for (let y = y0, i = 0; y < y1 - 0.2; y += 0.34, i++) {
      const long = i % 2 === 0; B.add(new THREE.BoxGeometry(long ? 0.62 : 0.32, 0.27, 0.04), 'dress', T(x, y + 0.135, z, ry).multiply(T((long ? 0.31 : 0.16) * along - 0.0, 0, 0.02)));
    }
  };
  const windowPair = (BB, x, y, w, h, n = 2) => {               // cream-rendered surrounds, mullioned
    const SW = n * w + (n + 1) * 0.12 + 0.12, SH = h + 0.4;              // rendered surround (frame only, glass stays visible)
    BB.box('dress', SW, 0.2, 0.08, x, y - 0.22, 0.03); BB.box('dress', SW, 0.2, 0.08, x, y + h - 0.02, 0.03);
    BB.box('dress', 0.18, SH, 0.08, x - SW / 2 + 0.09, y - 0.22, 0.03); BB.box('dress', 0.18, SH, 0.08, x + SW / 2 - 0.09, y - 0.22, 0.03);
    if (n > 1) BB.box('dress', 0.12, h, 0.08, x, y, 0.03);
    for (let i = 0; i < n; i++) { const cx = x - (n * w + (n - 1) * 0.12) / 2 + w / 2 + i * (w + 0.12); BB.box('glass', w, h, 0.01, cx, y, -0.06); BB.box('frame', 0.04, h, 0.03, cx, y, -0.04); BB.box('frame', w, 0.04, 0.03, cx, y + h * 0.62, -0.04); }
    BB.box('sill', n * w + (n + 1) * 0.12 + 0.3, 0.1, 0.26, x, y - 0.32, 0.1);
    BB.box('dress', SW + 0.3, 0.14, 0.2, x, y + h + 0.2, 0.1); for (const sx of [-1, 1]) BB.box('dress', 0.14, 0.4, 0.2, x + sx * (SW / 2 + 0.08), y + h - 0.12, 0.1);   // label (hood) mould
  };
  const put = (BB, m) => { for (const [k, list] of Object.entries(BB.parts)) for (const g of list) B.add(g, k, m); };
  // ---- north lodge (two storeys, parapet): along 0..9, depth 0..4.6, rear wing along 5..10.5, depth 4.5..8.2
  { const w = 9.0, h = 7.2, [x, z] = L(9.0, 0);
    const op = [{ x: 1.0, y: 0.9, w: 1.9, h: 1.55 }, { x: 5.4, y: 0.9, w: 1.9, h: 1.55 }, { x: 1.0, y: 4.1, w: 1.9, h: 1.45 }, { x: 5.4, y: 4.1, w: 1.9, h: 1.45 }];
    B.add(slab(w, h, 0.45, op), 'brick', face(x, base, z, 0));
    const W2 = new Builder(); for (const o of op) windowPair(W2, o.x + o.w / 2, o.y, 0.82, o.h, 2); put(W2, face(x, base, z, 0));
    B.box('brick', w, h, 4.1, x + w / 2, base, z - 2.5);
    B.box('dress', w + 0.1, 0.22, 0.12, x + w / 2, base + 3.4, z + 0.03);                // string course
    B.box('dress', w + 0.16, 0.25, 4.8, x + w / 2, base + h, z - 2.3);                   // parapet coping
    B.box('brick', w, 0.7, 0.3, x + w / 2, base + h - 0.6, z - 0.15);
    const [rx, rz] = L(10.5, 4.5); B.box('brick', 5.4, 6.4, 3.7, rx + 2.7, base, rz - 1.85);
    B.box('dress', 5.5, 0.22, 3.8, rx + 2.7, base + 6.4, rz - 1.85);
    B.box('brick', 0.9, 2.0, 0.7, x + 1.2, base + h, z - 3.6); B.box('dress', 1.05, 0.18, 0.85, x + 1.2, base + h + 2.0, z - 3.6);  // chimney
    for (const px of [-0.2, 0.2]) B.add(new THREE.CylinderGeometry(0.11, 0.14, 0.5, 10), 'plinth', T(x + 1.2 + px, base + h + 2.43, z - 3.6));   // terracotta-dark pots
    quoins(x, z, 0, base + 0.75, base + h, 1); }
  // ---- tower (projects 1.1 m, along 9.0..11.6), crenellated, ~13.5 m
  { const w = 2.6, d = 2.6, h = 12.6, [x, z] = L(11.6, -1.1);
    const op = [{ x: 0.85, y: 1.2, w: 0.9, h: 1.5 }, { x: 0.85, y: 5.0, w: 0.9, h: 1.4 }, { x: 0.85, y: 8.6, w: 0.9, h: 1.3 }];
    B.add(slab(w, h, d, op), 'brick', face(x, base, z, 0));
    const W2 = new Builder(); for (const o of op) windowPair(W2, o.x + o.w / 2, o.y, 0.8, o.h, 1); put(W2, face(x, base, z, 0));
    for (const yy of [3.4, 7.3, 11.0]) B.box('dress', w + 0.14, 0.2, d + 0.14, x + w / 2, base + yy, z - d / 2);
    B.box('dress', w + 0.3, 0.3, d + 0.3, x + w / 2, base + h, z - d / 2);
    for (let i = 0; i < 4; i++) for (const [ox, oz, sx, sz] of [[0, 0, 0.5, 0.3], [0, -d, 0.5, 0.3]]) B.box('dress', sx, 0.6, sz, x + 0.25 + i * 0.7, base + h + 0.3, z + oz - (oz ? -0.15 : 0.15));
    for (let i = 0; i < 4; i++) for (const ox of [0, w]) B.box('dress', 0.3, 0.6, 0.5, x + ox + (ox ? -0.15 : 0.15), base + h + 0.3, z - 0.25 - i * 0.7);
    quoins(x, z, 0, base + 0.75, base + h, 1); quoins(x + w, z, 0, base + 0.75, base + h, -1); }
  // ---- carriage arch block: along 11.6..18.1, depth 0..4.1; Tudor arch 4.0 m wide; oriel room above
  { const a0 = 11.6, a1 = 18.1, w = a1 - a0, h = 9.0, d = 4.1, [x, z] = L(a1, 0);
    const archX = (a1 - 14.0) - 2.0, arch = { x: archX, y: 0, w: 4.0, h: 4.7, shape: 'tudor', rise: 1.0 };
    const ped = { x: 0.35, y: 0, w: 1.1, h: 2.7, shape: 'tudor', rise: 0.35 };
    for (const [zz, ry] of [[z, 0], [z - d, Math.PI]]) {
      const fx = ry ? x + w : x; B.add(slab(w, h, 0.5, ry ? [{ ...arch, x: w - archX - 4.0 }, { ...ped, x: w - 0.35 - 1.1 }] : [arch, ped]), 'brick', face(fx, base, zz, ry));
    }
    // piers between the openings, soffits over both passages, solid fill above
    const fill = (x0, x1, y0, y1) => B.box('brick', x1 - x0, y1 - y0, d - 1.0, x + (x0 + x1) / 2, base + y0, z - d / 2);
    fill(0, 0.35, 0, 5.35); fill(1.45, archX, 0, 5.35); fill(archX + 4.0, w, 0, 5.35);
    fill(archX, archX + 4.0, 4.7, 5.35); fill(0.35, 1.45, 2.7, 5.35); fill(0, w, 5.35, h - 0.2);
    // dressed arch surround (voussoirs approximated by a cream band) and hood mould
    const surround = openingPath({ x: archX - 0.3, y: 0, w: 4.6, h: 5.05, shape: 'tudor', rise: 1.1 });
    const sh = new THREE.Shape(surround.getPoints(24)); sh.holes.push(openingPath(arch));
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }); B.add(sg, 'dress', face(x, base, z, 0));
    B.box('dress', 5.0, 0.18, 0.16, x + archX + 2.0, base + 5.15, z + 0.05);
    // oriel bay above the arch (three lights), on a corbel
    const ox = x + archX + 2.0;
    B.box('dress', 1.0, 0.25, 0.3, ox, base + 5.45, z + 0.15); B.box('dress', 1.8, 0.3, 0.55, ox, base + 5.7, z + 0.27);
    B.box('dress', 2.6, 0.25, 0.75, ox, base + 6.0, z + 0.37);
    B.box('dress', 2.6, 2.1, 0.7, ox, base + 6.25, z + 0.35);
    for (const i of [-1, 0, 1]) { B.box('glass', 0.62, 1.45, 0.01, ox + i * 0.8, base + 6.55, z + 0.71); B.box('frame', 0.62, 0.04, 0.03, ox + i * 0.8, base + 7.4, z + 0.72); }
    B.box('dress', 2.8, 0.3, 0.85, ox, base + 8.35, z + 0.4);
    // shaped parapet gable over the arch block with finial; low parapet with shield panel over the pedestrian gate
    const gab = new THREE.Shape([[0, 0], [w, 0], [w, 0.5], [w / 2 + 0.9, 0.5], [w / 2, 1.4], [w / 2 - 0.9, 0.5], [0, 0.5]].map(p => new THREE.Vector2(...p)));
    B.add(new THREE.ExtrudeGeometry(gab, { depth: 0.4, bevelEnabled: false }), 'dress', face(x, base + h, z - 0.4, 0));
    B.add(new THREE.ConeGeometry(0.18, 0.7, 6), 'dress', T(x + w / 2, base + h + 1.75, z - 0.2));
    B.box('dress', w + 0.14, 0.22, d + 0.14, x + w / 2, base + h - 0.22, z - d / 2);
    for (const yy of [5.25]) B.box('dress', w + 0.1, 0.2, 0.1, x + w / 2, base + yy, z + 0.02);
    B.box('dress', 0.6, 0.75, 0.06, x + 0.9, base + 3.2, z + 0.04);                // shield
    quoins(x, z, 0, base + 0.75, base + h, 1); }
  // bluestone plinth across the whole front
  { const [x, z] = L(18.3, -0.02); B.box('plinth', 18.4, 0.75 + (gmax - gmin), 0.12, x + 9.2, gmin - (gmax - gmin), z + 0.02); }
  // wrought-iron gates, modelled swung open against the passage walls so the carriageway is passable
  { const [x, z] = L(16.0, 0.2);
    for (const s of [0, 1]) for (let i = 0; i < 16; i++) { const gx = x + (s ? 4.0 - 0.12 : 0.12), gz = z - 0.15 - i * 0.12; B.box('iron', 0.03, 3.6 + Math.sin(i / 15 * Math.PI) * 0.4, 0.03, gx, base, gz); }
    for (const s of [0, 1]) for (const yy of [0.3, 1.8, 3.4]) B.box('iron', 0.05, 0.05, 2.0, x + (s ? 4.0 - 0.12 : 0.12), base + yy, z - 1.1); }
  const g = B.build(mats, { groundY: base });
  g.position.set(origin.x, 0, origin.y); g.rotation.y = yaw; g.name = 'George St Gatehouse'; g.updateMatrixWorld(true);
  // colliders: solid parts only, leaving the carriage arch and pedestrian arch passable
  const W = (a, d) => { const p = G0.clone().addScaledVector(f, a).addScaledVector(inN, d); return [p.x, p.y]; };
  const rect = (a0, a1, d0, d1) => [W(a0, d0), W(a1, d0), W(a1, d1), W(a0, d1)];
  const colliders = [{ poly: rect(0, 9, 0, 4.6) }, { poly: rect(5.1, 10.5, 4.5, 8.2) }, { poly: rect(9.0, 11.6, -1.1, 4.1) },
    { poly: rect(11.6, 12.0, 0, 4.1) }, { poly: rect(16.0, 16.6, 0, 4.1) }, { poly: rect(17.8, 18.1, 0, 4.1) }];
  return { group: g, colliders, passage: W(14.0, 2.0) };
}
