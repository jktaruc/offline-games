import { attention, contour, guardHairs } from '../ronin-wildlife/anatomy.js?v=7c5250b5ff';
// Pacific black duck (Anas superciliosa): original procedural model for Through Wild Eyes, built in the same style
// as the cockatoo (vertex-coloured surfaces merged into one mesh per moving part, lit by the park's sun and sky).
//
// Field marks (Centennial Parklands; Field of Mars EEC):
//   - mottled brown body, each feather edged fawn (it is not black);
//   - cream face crossed by two dark bands from the bill: one through the eye, one lower across the cheek;
//   - dark crown and nape;
//   - dark grey bill with a black nail;
//   - metallic green speculum edged with black on the upper wing, often glimpsed on the folded wing;
//   - white underwing; dark grey-olive legs and feet.
// Proportions: about 55 cm long, wingspan about 90 cm, broad wings for a springing take-off.
// Local frame: bill points down −Z, +Y up. Origin: the waterline when swimming, the foot contact on land, the body
// centre in flight (the controller places the root accordingly).
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function makeDuck(detail = 1) {
  const T = THREE, V = T.Vector3, D = detail, pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8, metalness: 0 });
  const sheen = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.35, metalness: 0.25 });   // the speculum's gloss
  // body plumage: rows of brown feathers, each with a fawn fringe at its tip, drawn once into a small canvas texture
  // (vertex colours alone are too coarse for 1.5 cm feathers); vertex colours then shade and tint it
  const plumage = new T.MeshStandardMaterial({ vertexColors: true, map: featherTexture(), side: T.FrontSide, roughness: 0.85, metalness: 0 });
  const C = c => new T.Color(c), mix = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
  const brown = C(0x4a3a2b), dark = C(0x2b2119), fawn = C(0xa88a63), cream = C(0xe2d2ad), buff = C(0xc9b28a), bill = C(0x3e464b),
    teal = C(0x1f7a68), tealHi = C(0x39a68c), black = C(0x121212), white = C(0xf2f0ea), legC = C(0x5a5d4c);
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  // merged batches per (parent, material)
  const batches = new Map();
  function part(parent, geo, tone, mat = material) {
    const key = parent.uuid + mat.uuid; let b = batches.get(key);
    if (!b) { b = { parent, mat, p: [], n: [], c: [], uv: [], ix: [] }; batches.set(key, b); }
    const { position: p, normal: n, uv } = geo.attributes, k = b.p.length / 3;
    for (let i = 0; i < p.count; i++) { const c = tone(i, p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); b.p.push(p.getX(i), p.getY(i), p.getZ(i)); b.n.push(n.getX(i), n.getY(i), n.getZ(i)); b.c.push(c.r, c.g, c.b); b.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); }
    for (const i of geo.index.array) b.ix.push(k + i);
    geo.dispose();
  }
  // an ellipsoid; `fn(x, y, z, ny)` colours each vertex. Feathered ovals have their poles at the front and back, so
  // the texture's rows run round the body and its feathers point backwards
  function oval(parent, fn, x, y, z, rx, ry, rz, tilt = 0, mat) {
    const g = new T.SphereGeometry(1, Math.max(10, Math.round(26 * D)), Math.max(8, Math.round(18 * D)));
    if (mat === plumage) {                // near the poles the feather rows would bunch into a target: plain dark brown there
      g.rotateX(-pi / 2); const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) { const v = uv.getY(i); if (v < 0.13 || v > 0.87) uv.setXY(i, 0.0625, 0.47); else uv.setXY(i, uv.getX(i) * 3.5, v * 2.6 * rz / 0.19); }
    }
    g.scale(rx, ry, rz); g.rotateX(tilt); g.translate(x, y, z);
    part(parent, g, (i, px, py, pz, ny) => (typeof fn === 'function' ? fn(px, py, pz, ny) : fn).clone().multiplyScalar(0.86 + 0.14 * ny), mat);
  }
  function surface(parent, rows, cols, point, mat) {
    const p = [], idx = [], cols_ = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const [v, c] = point(j / rows, i / cols); const n = p.length / 3; p.push(v.x, v.y, v.z); cols_.push(c); if (i && j) idx.push(n - cols - 2, n - cols - 1, n, n, n - 1, n - cols - 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
    part(parent, g, i => cols_[i], mat);
  }
  // a feather: a ribbon from `from` to `to`, spread along `span`, bowed by `curve`; colour from base to tip, with a
  // pale fringe on its edges (fawn-edged brown feathers) when `fringe` is set
  function plume(parent, from, to, span, w, curve, tip, base, fringe = null, mat) {
    const a = new V(...from), b = new V(...to), d = new V(...span).normalize(), bend = new V(...curve);
    const dir = b.clone().sub(a).normalize(), norm = new V().crossVectors(dir, d).normalize(); if (norm.y < 0) norm.negate();
    surface(parent, Math.max(3, Math.round(8 * D)), D < 0.7 ? 2 : 4, (t, u) => {
      const edge = u * 2 - 1, width = Math.pow(0.001 + sin(pi * t), 0.45) * w * (0.75 + 0.35 * t);
      const v = a.clone().lerp(b, t).addScaledVector(bend, sin(pi * t)).addScaledVector(d, edge * width).addScaledVector(norm, (1 - Math.abs(edge)) * width * 0.2);
      let c = mix(base, tip, t * 0.8 + 0.2);
      if (fringe) c = mix(c, fringe, Math.max(Math.abs(edge) > 0.7 ? (Math.abs(edge) - 0.7) / 0.3 : 0, t > 0.85 ? (t - 0.85) / 0.15 : 0) * 0.85);
      return [v, c];
    }, mat);
  }
  function tube(parent, c, path, r) {
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p => new V(...p))), Math.max(3, Math.round(8 * D)), r, Math.max(4, Math.round(7 * D)), false);
    part(parent, g, () => c);
  }
  // scalloped body plumage: rows of feathers, each dark in the middle with a fawn fringe
  const scallop = (x, y, z, base = brown) => {
    // feathers in offset rows (about 1.5 cm apart); each feather's fawn fringe is a U at its tip
    const R = 64, cx = x * R, row = Math.floor(z * R + 0.5 * (Math.floor(cx) & 1)), fz = z * R + 0.5 * (Math.floor(cx) & 1) - row, fx = cx - Math.floor(cx) - 0.5;
    const u = fz + 0.9 * fx * fx, fringe = u > 0.78 ? Math.min(1, (u - 0.78) / 0.12) : 0;
    return mix(mix(base, dark, 0.2 + Math.min(0.3, Math.max(0, y) * 4)), fawn, fringe * 0.6);
  };

  const root = new T.Group(), body = group(root), tail = group(body, 0, 0.022, 0.19), neck = group(body, 0, 0.045, -0.13), head = group(neck, 0, 0.085, -0.02);
  const folded = group(body), legs = group(root), wings = [], legGroups = [];
  // ---- body: a boat-shaped hull, broad breast, flat back, tapering stern
  const tint = (back, belly) => (x, y) => mix(belly, back, Math.min(1, Math.max(0, 0.55 + y * 9)));
  const W = C(0xffffff), paleT = C(0xffe9cc), darkT = C(0xb3a393);
  oval(body, tint(darkT, W), 0, 0, 0.01, 0.112, 0.085, 0.19, 0.04, plumage);
  oval(body, (x, y, z) => mix(mix(brown, dark, 0.2), buff, 0.12 + 0.1 * Math.max(0, -y) * 12), 0, -0.006, -0.085, 0.1, 0.082, 0.1);   // breast
  oval(body, tint(darkT, darkT), 0, 0.03, 0.1, 0.085, 0.05, 0.11, -0.12, plumage);                              // rump, held up
  oval(body, tint(W, C(0xfff2dd)), 0, -0.04, 0.0, 0.095, 0.045, 0.16, 0, plumage);                              // belly (paler)
  // ---- tail: short, pointed, held clear of the water
  for (let i = -4; i <= 4; i++) { const k = Math.abs(i) / 4; plume(tail, [i * 0.006, 0, 0], [i * 0.014, 0.012 - k * 0.012, 0.085 - k * 0.02], [1, 0, 0], 0.016, [0, 0.008, 0], dark, brown, fawn); }
  // ---- neck and head
  // neck: buff with fine dark streaks, darkening into the brown body at its base
  oval(neck, (x, y, z) => mix(mix(buff, brown, 0.25 + 0.25 * (sin(y * 420 + x * 90) > 0.6 ? 1 : 0)), brown, 0.55 - y * 11), 0, 0.03, 0.004, 0.031, 0.058, 0.033, 0.3);
  const face = (x, y, z) => {
    // dark crown and nape; two dark bands from the bill on each side: one through the eye, a fainter one lower down
    const zz = z + 0.05, side = Math.abs(x) > 0.016 + 0.25 * Math.max(0, -z - 0.03), eye = 0.006 + 0.07 * zz, cheek = -0.02 + 0.09 * zz;
    if (y > 0.022 - 0.06 * Math.max(0, z - 0.01)) return mix(dark, brown, 0.15);
    if (side && Math.abs(y - eye) < 0.0048) return dark;
    if (side && Math.abs(y - cheek) < 0.0036 && z < 0.02) return mix(dark, buff, 0.25);
    return mix(cream, buff, Math.max(0, z) * 7 + Math.max(0, -y - 0.01) * 6);
  };
  oval(head, face, 0, 0, 0, 0.04, 0.04, 0.054, -0.12);
  for (const s of [-1, 1]) {                                           // dark brown iris with a catchlight
    oval(head, C(0x2a1a10), 0.037 * s, 0.009, -0.014, 0.0055, 0.0075, 0.0075);
    oval(head, C(0x050505), 0.04 * s, 0.009, -0.0145, 0.004, 0.0055, 0.0055);
    oval(head, C(0xffffff), 0.0425 * s, 0.011, -0.017, 0.0011, 0.0016, 0.0016);
  }
  // spatulate bill: flat, wide, rounded tip with a black nail
  surface(head, Math.max(6, Math.round(12 * D)), Math.max(8, Math.round(18 * D)), (t, u) => {
    const a = u * 2 * pi, w = 0.017 - 0.003 * t + 0.003 * sin(pi * t), h = 0.011 * (1 - 0.55 * t), z = -0.042 - 0.054 * t, y = -0.004 - 0.011 * t;
    const v = new V(w * cos(a), y + h * Math.max(-0.6, sin(a)) * (sin(a) > 0 ? 1 : 0.5), z);
    return [v, mix(bill, black, t > 0.88 && sin(a) > 0.2 ? 0.9 : 0).multiplyScalar(1.05 - 0.2 * t)];
  });
  // ---- wings: broad, brown above with fawn edges, a green speculum edged black, white beneath
  for (const s of [-1, 1]) {
    const arm = group(body, s * 0.07, 0.045, -0.05), wrist = group(arm, 0.18, 0.006, -0.012);
    arm.scale.x = s; wings.push({ arm, wrist, s });
    oval(arm, (x, y) => y > 0 ? scallop(x, 0.01, x) : white, 0.09, 0, 0, 0.11, 0.025, 0.055);
    oval(wrist, (x, y) => y > 0 ? mix(brown, dark, 0.3) : white, 0.05, 0, -0.004, 0.085, 0.018, 0.04);
    for (let j = 0; j < 11; j++) {                                      // secondaries: the speculum
      const f = j / 10, from = [f * 0.165, 0, -0.026], to = [0.012 + f * 0.19, -0.018, 0.17 - 0.045 * f];
      plume(arm, from, to, [1, 0, -0.08], 0.026, [0, 0.008, 0], black, mix(teal, tealHi, f), null, sheen);
      plume(arm, [from[0], -0.004, from[2]], [to[0], -0.022, to[2] - 0.004], [1, 0, -0.08], 0.024, [0, 0.008, 0], white, white);     // underside
    }
    for (let j = 0; j < 10; j++) {                                      // primaries: long and dark
      const f = j / 9;
      plume(wrist, [0.006 + 0.06 * f, -0.002, -0.014], [0.03 + 0.24 * Math.pow(f, 0.8), -0.04 + 0.05 * f, 0.15 - 0.19 * f * f], [0.85 - f, 0, -0.15 - f], 0.027, [0.02, 0.007, -0.005], dark, brown, mix(brown, fawn, 0.4));
      plume(wrist, [0.006 + 0.06 * f, -0.006, -0.014], [0.03 + 0.235 * Math.pow(f, 0.8), -0.044 + 0.05 * f, 0.145 - 0.19 * f * f], [0.85 - f, 0, -0.15 - f], 0.024, [0.02, 0.007, -0.005], mix(white, C(0xcfcac0), f), white);
    }
    for (let j = 0; j < 14; j++) {                                      // coverts over the speculum, brown with fawn fringes
      const f = j / 13, p = f < 0.65 ? arm : wrist, dx = f * 0.27 - (p === arm ? 0 : 0.18);
      plume(p, [dx, 0.012, -0.038], [dx + 0.03 + 0.025 * f, 0.012, 0.11 - 0.06 * f], [1, 0, -0.15], 0.021, [0, 0.012, 0], brown, mix(brown, dark, 0.2), fawn);
    }
    // folded at rest: wing along the flank, with the speculum showing as a strip near the stern
    oval(folded, (x, y, z) => mix(brown, dark, 0.1 + 0.2 * Math.max(0, z) * 5), s * 0.083, 0.025, 0.03, 0.03, 0.05, 0.13, -0.06);
    for (let j = 0; j < 8; j++) { const f = j / 7; plume(folded, [s * 0.095, -0.015 + f * 0.06, -0.06], [s * (0.085 - 0.02 * f), 0.02 + 0.035 * f, 0.19 - 0.02 * f], [0, 1, 0.15], 0.016, [s * 0.012, 0, 0], dark, brown, fawn); }
    plume(folded, [s * 0.1, 0.012, 0.02], [s * 0.088, 0.03, 0.14], [0, 1, 0.1], 0.011, [s * 0.006, 0, 0], black, teal, null, sheen);
    // legs: set near the middle of the body (a dabbler walks well); webbed feet
    const leg = group(legs, s * 0.035, 0, 0.01); legGroups.push(leg);
    tube(leg, legC, [[0, 0.075, 0.0], [0, 0.04, 0.006], [0, 0.008, 0]], 0.0075);
    surface(leg, 2, 4, (t, u) => { const a = (u - 0.5) * 1.1; return [new V(Math.sin(a) * 0.045 * t, 0.004 + 0.002 * (1 - t), -Math.cos(a) * 0.045 * t), mix(legC, C(0x3c3e33), t)]; });
  }
  for (const [, b] of batches) {
    const g = new T.BufferGeometry();
    for (const [n, v] of [['position', b.p], ['normal', b.n], ['color', b.c]]) g.setAttribute(n, new T.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
    g.setIndex(b.ix); const m = new T.Mesh(g, b.mat); m.castShadow = true; b.parent.add(m);
  }
  batches.clear();
  let tris = 0; root.traverse(o => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  let fold = 1, power = 0, beat = 0, walkPh = 0, padPh = 0, tip = 0;
  /* s: { dt, time, mode: 'swim' | 'ground' | 'fly', flapping, flare (landing), roll, pitch, first, walk (m/s on land),
          paddle (m/s on water), feed (0..1: dabbling on water, grazing on land), call (0..1), look (head yaw) } */
  const scan=attention();
  function pose(s) {
    const dt = s.dt, time = s.time, mode = s.mode, flare = s.flare || 0, roll = s.roll || 0, pitch = s.pitch || 0, feed = s.feed || 0;
    root.visible = !s.first;
    const rest = mode !== 'fly' ? 1 : 0;
    fold += Math.sign(rest - fold) * Math.min(Math.abs(rest - fold), dt * 4.5);
    power += ((s.flapping ? 1 : 0) - power) * (1 - Math.exp(-dt * 10));
    beat += dt * (31 + 5 * power);                                      // fast, shallow duck wingbeats (about 5–6 a second)
    const stroke = sin(beat) * power;
    // dabbling on water: tip up, tail to the sky (eased in and out)
    tip += ((mode === 'swim' ? feed : 0) - tip) * (1 - Math.exp(-dt * 5));
    walkPh += dt * (s.walk || 0) * 16; padPh += dt * (2 + (s.paddle || 0) * 9);
    const step = mode === 'ground' && (s.walk || 0) > 0.02 ? 1 : 0, sway = sin(walkPh) * 0.12 * step;
    if (mode === 'swim') {
      // floats high: waterline about 40% up the hull; gentle bob; tips up to feed
      body.position.set(0, 0.03 + sin(time * 2.1) * 0.004 + tip * 0.02, 0.02 * tip);
      body.rotation.set(-0.02 + sin(time * 1.7) * 0.015 - tip * 1.45, 0, roll * 0.3);
    } else if (mode === 'ground') {
      body.position.set(0, 0.155 + Math.abs(sin(walkPh)) * 0.008 * step, 0);
      body.rotation.set(-0.12 - 0.35 * feed + flare * 0.25, 0, roll * 0.3 + sway);
    } else {
      body.position.set(0, 0, 0);
      body.rotation.set(pitch + 0.35 * flare, 0, roll);
    }
    // neck stretched out in flight, held up when resting; head down when grazing (dabbling is a whole-body tip)
    neck.rotation.x = mode === 'fly' ? -1.05 + 0.4 * flare : 0.05 + 0.85 * (mode === 'ground' ? feed : 0) + sin(time * 1.3) * 0.03;
    neck.position.set(0, mode === 'fly' ? 0.02 : 0.045, mode === 'fly' ? -0.16 : -0.13);
    head.rotation.set(mode === 'fly' ? 1.0 - 0.35 * flare : -0.05 + 0.4 * (mode === 'ground' ? feed : 0) * (0.8 + 0.2 * sin(time * 10)) - 0.3 * (s.call || 0) + 0.12 * tip,
      (s.look || 0) + (mode !== 'fly' ? 0.35 * sin(time * 0.9) * (1 - feed) : 0), 0, 'YXZ');
    tail.rotation.x = -0.15 - 0.25 * flare + 0.04 * stroke - 0.25 * tip;
    folded.visible = fold > 0.5;
    // legs: standing on land, paddling under the water (mostly out of sight), tucked back in flight, thrust forward to land
    legs.visible = mode !== 'fly' || flare > 0.05;
    if (mode === 'ground') { legs.position.set(0, 0, 0); legs.rotation.set(0, 0, 0); legGroups.forEach((g, i) => { g.rotation.x = step * sin(walkPh + i * pi) * 0.5; g.position.y = step * Math.max(0, sin(walkPh + i * pi)) * 0.018; g.rotation.z = 0; }); }
    else if (mode === 'swim') { legs.position.set(0, -0.1 + 0.02 * tip, 0.04); legs.rotation.set(0.6 - tip * 1.4, 0, 0); legGroups.forEach((g, i) => { g.rotation.x = sin(padPh + i * pi) * 0.7; g.position.y = 0; }); }
    else { legs.position.set(0, -0.06 + 0.02 * flare, 0.08 - 0.12 * flare); legs.rotation.set(0.9 - 1.6 * flare, 0, 0); legGroups.forEach(g => { g.rotation.x = 0; g.position.y = 0; }); }
    const spread = 1 - Math.pow(fold, 1.6);
    for (const { s: sd, arm, wrist } of wings) {
      arm.visible = fold < 0.86;
      arm.scale.x = sd * Math.max(0.06, spread);
      arm.rotation.order = 'YZX';
      // mirrored left wing: negate z and y rotations so both wings beat together (see the cockatoo model)
      arm.rotation.z = sd * (0.08 + stroke * 0.72 + 0.12 * flare);
      arm.rotation.y = sd * (-fold * 1.15 - 0.08 * power);
      wrist.rotation.z = -0.08 + 0.5 * power * sin(beat - 0.9) + 0.1 * flare;
      wrist.rotation.y = -0.06 - 0.16 * power * (1 - cos(beat));
    }
    const f=scan(s);
    head.rotation.y+=f.yaw*.83+f.groom*1.17;
    head.rotation.z+=f.yaw*.29;
    head.rotation.x-=f.groom*(.62+.07*sin(time*11));
    body.scale.y=1+.014*f.breath;
    return stroke;
  }
  return { root, pose, tris, eye: 0.13, wings };
}

// rows of overlapping feathers, shingled from the front backwards: each feather is dark brown with a soft fawn
// fringe round its tip, and the next row forward covers its base (canvas top = towards the head). The tile repeats.
function featherTexture() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#3e3025'; x.fillRect(0, 0, S, S);
  const cols = 8, rows = 8, w = S / cols, h = S / rows, jit = [];
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) jit.push([rnd(), rnd(), rnd()]);
  for (let r = rows; r >= -1; r--) for (let k = -1; k <= cols; k++) {          // rear rows first; front rows overlap them
    const J = jit[((r + rows) % rows) * cols + ((k + cols) % cols)], cx = (k + (r & 1) * 0.5) * w + w / 2 + (J[0] - 0.5) * 4, cy = r * h + (J[1] - 0.5) * 3;
    const L = 0.86 + 0.28 * J[2], rgb = (a, b_, c_, al = 1) => `rgba(${Math.round(a * L)},${Math.round(b_ * L)},${Math.round(c_ * L)},${al})`;
    const rx = w * 0.62, ry = h * 1.05;
    const g = x.createLinearGradient(cx, cy - ry, cx, cy + ry);
    g.addColorStop(0, rgb(48, 37, 28)); g.addColorStop(0.75, rgb(62, 48, 35)); g.addColorStop(0.9, rgb(104, 84, 62)); g.addColorStop(1, rgb(138, 113, 85));
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = rgb(160, 132, 99, 0.55); x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, rx - 1, ry - 1, 0, 0.18 * Math.PI, 0.82 * Math.PI); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// One shared body and head per brood. The head tracks the leading duck
// without turning the collider or pulling the swimmer off its trail.
export function makeDuckling(detail = .6, sibling = null) {
  const T = THREE, root = new T.Group(), body = new T.Group();
  root.add(body);
  let head;
  if (sibling) {
    body.add(sibling.body.children[0].clone());
    head = sibling.head.clone();
    body.add(head);
  } else {
    const brown = new T.Color(0x4a3928), cream = new T.Color(0xe7d7ac);
    const buff = new T.Color(0xc6aa6f), dark = new T.Color(0x241a12), bill = new T.Color(0x403f39);
    const material = new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
    const positions=[], colors=[], indices=[];
    function add(g, fn) {
      const p=g.attributes.position, offset=positions.length/3;
      for (let i=0;i<p.count;i++) {
        const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
        const c=fn(i,x,y,z);
        positions.push(x,y,z);
        colors.push(c.r,c.g,c.b);
      }
      for(const i of g.index.array) indices.push(i+offset);
      g.dispose();
    }
    function finish() {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      g.setIndex(indices);
      g.computeVertexNormals();
      const mesh=new T.Mesh(g,material);
      mesh.castShadow=true;
      body.add(mesh);
      positions.length=colors.length=indices.length=0;
      return mesh;
    }
    const back=[[-.051,.041,.0001,.0001],[-.046,.042,.013,.014],[-.038,.039,.022,.021],[-.014,.031,.032,.028],
      [.016,.031,.034,.029],[.046,.033,.024,.019],[.068,.042,.0001,.0001]];
    const down=(x,y,z)=>y<.028+.006*Math.sin(110*z)?cream:
      Math.abs(x)>.023 && Math.cos(133*z-.7)>.13?buff:brown;
    add(contour(back,detail,22),(_,x,y,z)=>down(x,y,z));
    guardHairs((_,g,tone)=>add(g,tone),null,back,92,.0018,down);
    const firstWeb=positions.length/3;
    for(const side of [-1,1]){
      const web=contour([[-.024,.004,.003,.001],[-.018,.005,.009,.002],[-.003,.005,.005,.002],
        [.004,.008,.003,.005],[.008,.014,.002,.002]],.6,10);
      add(web.translate(side*.014,0,0),()=>bill);
    }
    const endWeb=positions.length/3;
    // A downy throat overlaps the breast throughout the tracking arc.
    const throat=contour([[-.019,0,.001,.001],[-.013,0,.015,.016],
      [.002,.002,.018,.019],[.017,.004,.014,.014],[.023,.004,.001,.001]],1.25,14);
    throat.rotateX(-Math.PI/2).translate(0,.045,-.029);
    add(throat,(_,x,y,z)=>z<-.028?cream:brown);
    const torso=finish(), geometry=torso.geometry;
    const pos=geometry.attributes.position;
    const targets=['Stride','Left web','Right web','Paddle'].map(name=>{
      const delta=new T.BufferAttribute(new Float32Array(pos.count*3),3);
      delta.name=name;
      return delta;
    });
    for(let i=firstWeb;i<endWeb;i++){
      const side=Math.sign(pos.getX(i));
      const w=1-THREE.MathUtils.smoothstep(pos.getY(i),.006,.016);
      targets[0].setZ(i,side*.014*w);
      targets[side<0?1:2].setY(i,.011*w);
      targets[3].setXYZ(i,.001*side*w,-.018*w,(.008-pos.getZ(i))*.7*w);
    }
    geometry.morphTargetsRelative=true;
    geometry.morphAttributes.position=targets;
    torso.updateMorphTargets();
    const skull=[[-.025,-.004,.0001,.0001],[-.022,-.004,.012,.01],[-.017,.001,.019,.016],[.001,.003,.023,.021],
      [.016,-.001,.021,.02],[.024,-.007,.01,.012],[.025,-.008,.001,.001]];
    const mask=(x,y,z)=>y>.013+.002*Math.sin(250*z) ? dark :
      Math.abs(y-.006+.12*z)<.0036 && Math.abs(x)>.012 ? brown : cream;
    add(contour(skull,1.28,17),(_,x,y,z)=>mask(x,y,z));
    guardHairs((_,g,tone)=>add(g,tone),null,skull,52,.0014,mask);
    add(contour([[-.042,-.005,.0001,.0001],[-.037,-.005,.009,.003],[-.027,-.004,.008,.004],
      [-.019,-.004,.01,.005],[-.013,-.003,.0001,.0001]],1,11),(_,x,y)=>y<-.006 ? dark : bill);
    for(const s of [-1,1]){
      add(new T.SphereGeometry(.0038,9,6).translate(.019*s,.007,-.012),()=>dark);
      add(new T.SphereGeometry(.00084,6,4).translate(.022*s,.008,-.014),()=>cream);
    }
    head=finish();
    head.position.set(0,.062,-.033);
  }
  const { sin, abs, min } = Math;
  let turn = 0, phase = null;
  function pose(s) {
    const t=s.time+(s.phase||0), wet=s.mode==='swim';
    const effort=min(1,(s.walk||0)*4);
    if(phase===null)phase=s.phase||0;
    phase=(phase+(s.dt||0)*(wet ? 4.3+Math.min(10,(s.walk||0)*9) : 2*Math.PI*Math.min(8,(s.walk||0)/.064)))%(Math.PI*2);
    const feet=body.children[0].morphTargetInfluences;
    const step=sin(phase)*(wet ? .32+.68*effort : effort);
    feet[0]=Math.cos(phase)*(wet?.4+.6*effort:effort);
    feet[1]=Math.max(0,-step);
    feet[2]=Math.max(0,step);
    feet[3]=+wet;
    const wake=wet ? .003*sin(t*3.1) : .002*abs(step);
    body.position.y=(wet?-.012:0)+wake;
    body.rotation.set(wet?.05*sin(t*2.3):0,0,wet?.04*sin(t*1.9):.12*step);
    const target=T.MathUtils.clamp(s.look||0,-.85,.85);
    turn+=(target-turn)*(1-Math.exp(-7*(s.dt||1/30)));
    head.rotation.set(-.08-body.rotation.x+.035*sin(t*3),turn+.09*sin(t*2.2),-.67*body.rotation.z);
    head.position.y=.062-wake*.45;
  }
  return { root, body, head, pose };
}
