// Food and water. Every resource defines who can use it, what it gives, how many feeds it holds, how fast it grows
// back, and where it is found. Locations are seeded per day (and per story replay), so the best route changes.
//   blossom  flowering eucalypts, flying-fox (nectar and pollen; feeding at a second tree pollinates)
//   fig      fruiting figs, flying-fox
//   lawn     grass seeds and roots on open lawn, cockatoo (on the ground; best in the morning and late afternoon)
//   gumnut   gum nuts under and in eucalypts, cockatoo (on the ground below, or chewed while perched in the tree)
//   water    river edges, cockatoo drinks from the bank; flying-fox skims (handled by flight)
//   scraps   food left at a picnic (Phase 5), cockatoo, on the ground beside the blanket while the picnic lasts
//   weed     water plants and their seeds near the banks (Phase 6), duck, by dabbling (tipping up) while swimming;
//            ducks also graze lawns and drink anywhere on the river
//   grubs    worms and insect larvae in lawn soil (Phase 7), ibis, by probing; plentiful again after rain
//   shallows crayfish, mussels and insects in shallow water near the banks, ibis, by wading and probing
//   bin      a park bin (ibis): quick food, but people food costs a little health (`junk`); someone nearby shoos you off
//   sticks   fallen sticks under trees, ibis, picked up and carried to the colony tree for nests
// Flowering moves (Phase 5): some gums start dormant and come into flower later; a storm or the end of a tree's
// flowering strips one (ecology.js decides when).
// Which trees flower, and how much a feed restores, are gameplay choices (documented in WILDLIFE_SIMULATION.md).
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export const FOOD = {
  blossom: { label: 'Eucalypt blossom', verb: 'Feed on blossom', species: ['flyingfox', 'possum'], gives: { food: 30, energy: 10 }, uses: 3, renewH: 3, contact: 'hang' },
  fig: { label: 'Native figs', verb: 'Eat figs', species: ['flyingfox', 'possum'], gives: { food: 35, water: 8 }, uses: 4, renewH: 4, contact: 'hang' },
  lawn: { label: 'Seeds and roots in the grass', verb: 'Forage', species: ['cockatoo', 'duck'], gives: { food: 18 }, uses: 5, renewH: 6, contact: 'ground' },
  gumnut: { label: 'Gum nuts', verb: 'Eat gum nuts', species: 'cockatoo', gives: { food: 24 }, uses: 4, renewH: 8, contact: 'ground|perch' },
  water: { label: 'River water', verb: 'Drink', species: ['cockatoo', 'duck', 'ibis', 'kookaburra'], gives: { water: 40 }, uses: 99, renewH: 0, contact: 'ground|swim' },
  scraps: { label: 'Picnic scraps', verb: 'Grab scraps', species: ['cockatoo', 'ibis'], gives: { food: 26 }, uses: 3, renewH: 0, contact: 'ground', junkFor: ['ibis'] },
  grubs: { label: 'Worms and grubs in the soil', verb: 'Probe', species: 'ibis', gives: { food: 20 }, uses: 5, renewH: 6, contact: 'ground' },
  shallows: { label: 'Crayfish and insects in the shallows', verb: 'Probe', species: 'ibis', gives: { food: 28, water: 10 }, uses: 4, renewH: 5, contact: 'wade' },
  bin: { label: 'A park bin', verb: 'Raid the bin', species: ['ibis', 'possum'], gives: { food: 30 }, uses: 3, renewH: 3, contact: 'ground', junkFor: ['ibis', 'possum'] },
  insects: { label: 'Insects in the bankside plants', verb: 'Snap up insects', species: 'waterdragon', gives: { food: 20 }, uses: 4, renewH: 4, contact: 'ground' },
  yabbies: { label: 'Yabbies and snails in the shallows', verb: 'Catch a yabby', species: 'waterdragon', gives: { food: 26 }, uses: 3, renewH: 6, contact: 'swim' },
  leaves: { label: 'Fresh eucalypt leaves', verb: 'Eat leaves', species: 'possum', gives: { food: 18, water: 6 }, uses: 4, renewH: 8, contact: 'perch' },
  sticks: { label: 'Fallen sticks', verb: 'Pick up a stick', species: 'ibis', gives: {}, uses: 6, renewH: 12, contact: 'ground' },
  weed: { label: 'Water plants and seeds', verb: 'Dabble', species: 'duck', gives: { food: 22 }, uses: 5, renewH: 5, contact: 'swim' },
};
// can this species use this kind of food (a food can suit more than one animal)
export const eats = (kind, sp) => { const s = FOOD[kind].species; return Array.isArray(s) ? s.includes(sp) : s === sp; };
const HT = [27, 15, 15, 11, 21], RT = [6, 5, 8, 3.5, 8.5];
const isGum = t => t === 0 || t === 1 || t === 4;

export class Resources {
  constructor(env, scene, W, camp) { this.env = env; this.scene = scene; this.W = W; this.camp = camp; this.nodes = []; this.group = new THREE.Group(); scene.add(this.group); this.t = 0; }
  // seed: integer; anchors: { cockatoo:{x,z}, flyingfox:{x,z} } for placing some food within reach of where stories start
  place(seed, anchors, renew = 1) {
    let s = (seed % 2147483646) + 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // Every replay replaces these locally owned meshes, buffers and scent sprite.
    for (const o of this.group.children) {
      if (o.isInstancedMesh) o.dispose();
      o.geometry.dispose();
      if (o.material.map) o.material.map.dispose();
      o.material.dispose();
    }
    this.renew = renew; this.nodes = []; this.group.clear();
    this.patches = []; this.view = null;
    const env = this.env, W = this.W, trees = env.trees;
    const inPark = (x, z) => W.inPark(x, z) && !env.overWater(x, z);
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const far = (list, x, z, d) => list.every(n => Math.hypot(n.x - x, n.z - z) > d);
    const near = (o, a, r0, r1) => { const d = Math.hypot(o.x - a.x, o.z - a.z); return d >= r0 && d <= r1; };
    const idx = shuffle(trees.map((_, i) => i).filter(i => inPark(trees[i].x, trees[i].z)));
    const add = (kind, o) => { const F = FOOD[kind]; const n = { id: `${kind}:${this.nodes.length}`, kind, uses: F.uses, max: F.uses, found: false, regrow: 0, ...o }; this.nodes.push(n); return n; };
    // flowering gums: about a third within a short flight of the camp, the rest anywhere (bats commute far)
    const fa = anchors.flyingfox, gums = idx.filter(i => isGum(trees[i].t)), bl = [];
    for (const i of gums) { const o = trees[i]; if (bl.length >= 7) break; if (near(o, fa, 110, 360) && far(bl, o.x, o.z, 45)) bl.push(add('blossom', { tree: i, x: o.x, z: o.z, y: o.y + HT[o.t] * o.s * 0.72, r: RT[o.t] * o.s })); }
    for (const i of gums) { const o = trees[i]; if (bl.length >= 20) break; if (near(o, fa, 110, 2000) && far(bl, o.x, o.z, 80)) bl.push(add('blossom', { tree: i, x: o.x, z: o.z, y: o.y + HT[o.t] * o.s * 0.72, r: RT[o.t] * o.s })); }
    // dormant gums: they can come into flower later in the day or after a storm (start with nothing to eat)
    for (const i of gums) { const o = trees[i]; if (bl.length >= 28) break; if (bl.some(b => b.tree === i)) continue; if (near(o, fa, 110, 1800) && far(bl, o.x, o.z, 80)) { const n = add('blossom', { tree: i, x: o.x, z: o.z, y: o.y + HT[o.t] * o.s * 0.72, r: RT[o.t] * o.s, dormant: true }); n.uses = 0; bl.push(n); } }
    const figs = idx.filter(i => trees[i].t === 2), fg = [];
    for (const i of figs) { const o = trees[i]; if (fg.length >= 4) break; if (far(fg, o.x, o.z, 120)) fg.push(add('fig', { tree: i, x: o.x, z: o.z, y: o.y + HT[2] * o.s * 0.7, r: RT[2] * o.s })); }
    // open lawn patches (away from trunks, buildings and water); half near the cockatoo's start
    const ca = anchors.cockatoo, lw = [];
    for (let k = 0; k < 4000 && lw.length < 16; k++) {
      const nearStart = lw.length < 8, x = nearStart ? ca.x + (rnd() - 0.5) * 420 : -420 + rnd() * 1100, z = nearStart ? ca.z + (rnd() - 0.5) * 420 : -800 + rnd() * 1700;
      if (!inPark(x, z) || env.roofAt(x, z) > -Infinity || env.branches.treesNear(x, z, 7).length || !far(lw, x, z, 60)) continue;
      const h = env.H(x, z); if (Math.abs(env.H(x + 3, z) - h) > 0.6 || Math.abs(env.H(x, z + 3) - h) > 0.6) continue;
      lw.push(add('lawn', { x, z, y: h, r: 6 }));
    }
    // gum nuts under eucalypts (also reachable from the tree's branches)
    const gn = [];
    for (const i of gums) { const o = trees[i]; if (gn.length >= 10) break; if (bl.some(b => b.tree === i)) continue; const close = gn.length < 5;
      if ((close ? near(o, ca, 0, 260) : true) && far(gn, o.x, o.z, 70) && !env.overWater(o.x, o.z)) gn.push(add('gumnut', { tree: i, x: o.x, z: o.z, y: o.y, r: Math.max(3, RT[o.t] * o.s * 0.7) })); }
    // drinking spots: dry bank within a stride of the water, low enough to reach it
    const wt = [], river = W.data.F.river.flat();
    for (let k = 0; k < river.length && wt.length < 14; k += 3) {
      const [rx, rz] = river[k];
      for (let a = 0; a < 8; a++) { const x = rx + Math.cos(a * 0.785) * 1.6, z = rz + Math.sin(a * 0.785) * 1.6;
        if (env.overWater(x, z) || !W.inPark(x, z) || env.H(x, z) - env.waterLevel > 1.1 || !far(wt, x, z, 70)) continue;
        wt.push(add('water', { x, z, y: env.H(x, z), r: 2.2 })); break; }
    }
    // water plants: in the water a few metres off the bank, where a dabbling duck can reach them; some near the
    // duck's start, the rest spread along the river in the park
    const da = anchors.duck, wd = [], sw = env.swimmable;
    if (sw && da) {
      const ring = river.filter(([x, z]) => W.inPark(x, z)); shuffle(ring);
      ring.sort((p, q) => (Math.hypot(p[0] - da.x, p[1] - da.z) < 160 ? 0 : 1) - (Math.hypot(q[0] - da.x, q[1] - da.z) < 160 ? 0 : 1));
      for (const [rx, rz] of ring) { if (wd.length >= 14) break;
        for (let a = 0; a < 12; a++) { const t = a * 0.5236, x = rx + Math.cos(t) * 3.2, z = rz + Math.sin(t) * 3.2;
          if (!sw(x, z) || !sw(x + Math.cos(t) * 2, z + Math.sin(t) * 2) || !far(wd, x, z, wd.length < 4 ? 30 : 55)) continue;
          wd.push(add('weed', { x, z, y: env.waterLevel, r: 2.6 })); break; } }
    }
    // ibis (Phase 7): grubs under lawns, shallows along the banks, park bins beside paths, fallen sticks under trees
    // possum: young eucalypt leaves in the gums round its den (eaten up in the branches), and a few flowering gums
    const pa = anchors.possum;
    if (pa) {
      const lv = [];
      const byNear = gums.filter(i => near(trees[i], pa, 0, 260)).sort((i, j) => Math.hypot(trees[i].x - pa.x, trees[i].z - pa.z) - Math.hypot(trees[j].x - pa.x, trees[j].z - pa.z));
      for (const i of byNear) { const o = trees[i]; if (lv.length >= 30) break; if ((lv.length < 14 || rnd() < 0.6) && !lv.some(n => n.tree === i)) lv.push(add('leaves', { tree: i, x: o.x, z: o.z, y: o.y + HT[o.t] * o.s * 0.6, r: RT[o.t] * o.s })); }
      let nb = 0; for (const i of gums) { const o = trees[i]; if (nb >= 4) break; if (near(o, pa, 15, 200) && !this.nodes.some(n => n.kind === 'blossom' && n.tree === i) && this.nodes.filter(n => n.kind === 'blossom').every(n => Math.hypot(n.x - o.x, n.z - o.z) > 30)) { add('blossom', { tree: i, x: o.x, z: o.z, y: o.y + HT[o.t] * o.s * 0.72, r: RT[o.t] * o.s }); nb++; } }
    }
    // water dragon: insects along the banks and yabbies in the shallows, mostly near its stretch of river
    const wa = anchors.waterdragon;
    if (wa) {
      const ins = [], yb = [];
      for (let k = 0; k < 8000 && (ins.length < 16 || yb.length < 8); k++) {
        const close = k < 5000, x = close ? wa.x + (rnd() - 0.5) * 240 : -420 + rnd() * 1100, z = close ? wa.z + (rnd() - 0.5) * 240 : -800 + rnd() * 1300;
        if (!W.inPark(x, z) || env.roofAt(x, z) > -Infinity) continue;
        const wet = env.swimmable(x, z);
        if (!wet && ins.length < 16 && env.floor(x, z) < env.waterLevel + 3 && far(ins, x, z, 14)) { let nearW = false; for (let j = 0; j < 8 && !nearW; j++) nearW = env.swimmable(x + Math.cos(j * 0.785) * 4, z + Math.sin(j * 0.785) * 4); if (nearW) ins.push(add('insects', { x, z, y: env.floor(x, z), r: 2.2 })); }
        if (wet && yb.length < 8 && far(yb, x, z, 20)) { let bank = false; for (let j = 0; j < 8 && !bank; j++) bank = !env.overWater(x + Math.cos(j * 0.785) * 3, z + Math.sin(j * 0.785) * 3); if (bank) yb.push(add('yabbies', { x, z, y: env.waterLevel, r: 2.6 })); }
      }
    }
    const ia = anchors.ibis;
    if (ia) {
      const gr = [];
      for (let k = 0; k < 4000 && gr.length < 14; k++) { const close = gr.length < 6, x = close ? ia.x + (rnd() - 0.5) * 300 : -420 + rnd() * 1100, z = close ? ia.z + (rnd() - 0.5) * 300 : -800 + rnd() * 1700;
        if (!inPark(x, z) || env.roofAt(x, z) > -Infinity || env.branches.treesNear(x, z, 5).length || !far(gr, x, z, 50)) continue; gr.push(add('grubs', { x, z, y: env.H(x, z), r: 5 })); }
      const sh = [], ring = river.filter(([x, z]) => W.inPark(x, z)); shuffle(ring);
      ring.sort((p, q) => (Math.hypot(p[0] - ia.x, p[1] - ia.z) < 260 ? 0 : 1) - (Math.hypot(q[0] - ia.x, q[1] - ia.z) < 260 ? 0 : 1));
      for (const [rx, rz] of ring) { if (sh.length >= 10) break;
        for (let a = 0; a < 12; a++) { const t = a * 0.5236, x = rx + Math.cos(t) * 1.6, z = rz + Math.sin(t) * 1.6, dx = rx - Math.cos(t) * 2.5, dz = rz - Math.sin(t) * 2.5;
          if (!env.overWater(x, z) || env.overWater(dx, dz) || env.H(dx, dz) > env.waterLevel + 1.2 || !far(sh, x, z, sh.length < 3 ? 35 : 70)) continue; sh.push(add('shallows', { x, z, y: env.waterLevel, r: 2.4 })); break; } }
      // bins beside the footpaths the park's walkers use, spread out (where people are: a raid can get you shooed)
      const bn = [], paths = W.data.F.paths.filter(p => /footway|path|pedestrian/.test(p.h) && p.pts.length > 1 && !p.bridge);
      for (let k = 0; k < 600 && bn.length < 7; k++) { const P = paths[Math.floor(rnd() * paths.length)]; if (!P) break; const i = Math.floor(rnd() * (P.pts.length - 1)), [x0, z0] = P.pts[i], [x1, z1] = P.pts[i + 1], t = rnd();
        const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, x = x0 + dx * t - dz / l * 1.6, z = z0 + dz * t + dx / l * 1.6;
        if (!inPark(x, z) || env.roofAt(x, z) > -Infinity || !far(bn, x, z, bn.length < 3 ? 60 : 110) || Math.hypot(x - ia.x, z - ia.z) > (bn.length < 3 ? 260 : 900)) continue; bn.push(add('bin', { x, z, y: env.H(x, z), r: 1.8, yaw: Math.atan2(dx, dz) })); }
      // fallen sticks under trees near the colony
      const st = [];
      for (const i of idx) { if (st.length >= 8) break; const o = trees[i]; if (Math.hypot(o.x - ia.x, o.z - ia.z) > 380 || !far(st, o.x, o.z, 45)) continue; const a = rnd() * 6.28, r = RT[o.t] * o.s * 0.6, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (!inPark(x, z) || env.roofAt(x, z) > -Infinity) continue; st.push(add('sticks', { x, z, y: env.H(x, z), r: 1.8 })); }
    }
    this.buildVisuals(rnd);
    for (const n of this.nodes) if (n.dormant) this.showUses(n);
    this.refreshGlow();
    return this.nodes;
  }
  buildVisuals(rnd) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    const make = (geo, mat, nodes, per, placeFn, colorFn) => {
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, nodes.length * per)); mesh.frustumCulled = false; mesh.castShadow = false;
      nodes.forEach((n, i) => {
        for (let k = 0; k < per; k++) {
          placeFn(n, k, v, q, sc); m.compose(v, q, sc);
          mesh.setMatrixAt(i * per + k, m);
          if (colorFn) mesh.setColorAt(i * per + k, colorFn(n, k, col));
        }
      });
      // Keep a compact source buffer for nearby patches. Bins never deplete.
      if (per > 1) this.patches.push({ nodes, mesh, per, matrices: mesh.instanceMatrix.array.slice(),
        colours: mesh.instanceColor && mesh.instanceColor.array.slice() });
      mesh.count = nodes.length * per;
      this.group.add(mesh); return mesh;
    };
    const bl = this.nodes.filter(n => n.kind === 'blossom'), fg = this.nodes.filter(n => n.kind === 'fig'), lw = this.nodes.filter(n => n.kind === 'lawn'), gn = this.nodes.filter(n => n.kind === 'gumnut'), wd = this.nodes.filter(n => n.kind === 'weed');
    const bn = this.nodes.filter(n => n.kind === 'bin'), st = this.nodes.filter(n => n.kind === 'sticks'), grb = this.nodes.filter(n => n.kind === 'grubs');
    const crown = (n, k, v, q, sc, small) => { const c = Math.floor(k / 8); const r0 = (c * 9301 + n.tree * 49297) % 233280 / 233280, a = r0 * 6.283 + c * 0.7, e = 0.1 + ((c * 37) % 9) / 10;
      const R = n.r * (0.78 + 0.25 * rnd()); v.set(n.x + Math.cos(a) * Math.cos(e) * R + (rnd() - 0.5) * 0.45, n.y + Math.sin(e) * R * 0.5 - n.r * 0.06 + (rnd() - 0.5) * 0.3, n.z + Math.sin(a) * Math.cos(e) * R + (rnd() - 0.5) * 0.45); q.identity(); sc.setScalar(small * (0.7 + rnd() * 0.7)); };
    make(new THREE.IcosahedronGeometry(0.07, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0x3a3018 }), bl, 96, (n, k, v, q, sc) => crown(n, k, v, q, sc, 1), (n, k, c) => c.set(rnd() < 0.7 ? 0xf5efd2 : 0xe6d79c));
    this.blossomMat = this.group.children[0].material;
    make(new THREE.IcosahedronGeometry(0.03, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), fg, 64, (n, k, v, q, sc) => crown(n, k, v, q, sc, 1.1), (n, k, c) => c.set(rnd() < 0.5 ? 0x7a3a2a : 0x4d2440));
    const stalk = new THREE.ConeGeometry(0.012, 0.16, 4); stalk.translate(0, 0.08, 0);
    make(stalk, new THREE.MeshStandardMaterial({ color: 0xc9b37a, roughness: 0.9 }), lw, 40, (n, k, v, q, sc) => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * n.r; const x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r; v.set(x, this.env.H(x, z), z); q.setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), (rnd() - 0.5) * 0.6); sc.setScalar(0.7 + rnd() * 0.8); });
    make(new THREE.SphereGeometry(0.014, 6, 4), new THREE.MeshStandardMaterial({ color: 0x5b3d25, roughness: 0.8 }), gn, 40, (n, k, v, q, sc) => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * n.r; const x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r; v.set(x, this.env.H(x, z) + 0.01, z); q.identity(); sc.set(1, 0.8, 1.2); });
    // floating water plants: small leaves on the surface with a few seed heads standing out of the water
    const leaf = new THREE.CircleGeometry(0.09, 7); leaf.rotateX(-Math.PI / 2); leaf.scale(1, 1, 0.6);
    make(leaf, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide }), wd, 36, (n, k, v, q, sc) => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * n.r; v.set(n.x + Math.cos(a) * r, this.env.waterLevel + 0.012, n.z + Math.sin(a) * r); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28); sc.setScalar(0.6 + rnd() * 1.1); }, (n, k, c) => c.set(rnd() < 0.6 ? 0x4f7a32 : 0x6d8f3c));
    const head = new THREE.CylinderGeometry(0.008, 0.012, 0.32, 4); head.translate(0, 0.16, 0);
    make(head, new THREE.MeshStandardMaterial({ color: 0x8a7a45, roughness: 0.9 }), wd, 10, (n, k, v, q, sc) => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * n.r * 0.8; v.set(n.x + Math.cos(a) * r, this.env.waterLevel - 0.05, n.z + Math.sin(a) * r); q.setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), (rnd() - 0.5) * 0.4); sc.setScalar(0.8 + rnd() * 0.6); });
    // park bins: a dark green bin with a lid (they don't empty as they're raided; the visuals stay)
    const binG = new THREE.CylinderGeometry(0.27, 0.24, 0.9, 12); binG.translate(0, 0.45, 0);
    make(binG, new THREE.MeshStandardMaterial({ color: 0x2f4a33, roughness: 0.7 }), bn, 1, (n, k, v, q, sc) => { v.set(n.x, n.y, n.z); q.identity(); sc.setScalar(1); });
    const lid = new THREE.CylinderGeometry(0.29, 0.29, 0.05, 12); lid.translate(0, 0.92, 0);
    make(lid, new THREE.MeshStandardMaterial({ color: 0x1f3324, roughness: 0.6 }), bn, 1, (n, k, v, q, sc) => { v.set(n.x, n.y, n.z); q.identity(); sc.setScalar(1); });
    bn.forEach(n => { n.mesh = null; });                               // bins don't disappear as they're raided
    // fallen sticks: thin brown cylinders lying in the leaf litter
    const stick = new THREE.CylinderGeometry(0.012, 0.009, 0.5, 5); stick.rotateZ(Math.PI / 2);
    make(stick, new THREE.MeshStandardMaterial({ color: 0x6b5036, roughness: 0.95 }), st, 6, (n, k, v, q, sc) => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * n.r * 0.8, x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r; v.set(x, this.env.H(x, z) + 0.012, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28); sc.set(0.6 + rnd() * 0.8, 1, 1); });
    // grubs: a few small cast mounds where worms have come up
    make(new THREE.SphereGeometry(0.025, 5, 3), new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 }), grb, 10, (n, k, v, q, sc) => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * n.r, x = n.x + Math.cos(a) * r, z = n.z + Math.sin(a) * r; v.set(x, this.env.H(x, z), z); q.identity(); sc.set(1, 0.45, 1); });
    // scent glow above trees with nectar or fruit (visible at night; brighter after the bat sniffs)
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const g = gc.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.35, 'rgba(255,225,150,.45)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const sc2 = [...bl, ...fg]; this.scented = sc2;
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(sc2.flatMap(n => [n.x, n.y + n.r * 0.35, n.z]), 3)); gp.setAttribute('color', new THREE.Float32BufferAttribute(sc2.flatMap(() => [1, 1, 1]), 3));
    this.glow = new THREE.Points(gp, new THREE.PointsMaterial({ size: 9, map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false }));
    this.glow.frustumCulled = false; this.group.add(this.glow); this.glowBoost = 0; this.refreshGlow();
  }
  refreshGlow() { const c = this.glow.geometry.attributes.color; this.scented.forEach((n, i) => { const f = n.uses > 0 ? (n.kind === 'fig' ? [1, 0.6, 0.45] : [1, 0.95, 0.75]) : [0, 0, 0]; c.setXYZ(i, ...f); }); c.needsUpdate = true; }
  showUses() { this.view = null; }
  // Keep the scent cloud and all resource positions, timers and targets active worldwide.
  // Only the tiny individual seeds, petals, etc. beyond visual range are left out.
  updateView(pos) {
    if (this.view && this.view.distanceToSquared(pos) < 9) return;
    this.view = pos.clone();
    const distance = this.W.presetName === 'low' ? 64 : this.W.presetName === 'medium' ? 90 : 125;
    for (const { nodes, mesh, per, matrices, colours } of this.patches) {
      let count = 0;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!n.uses || (pos.x-n.x)**2 + (pos.z-n.z)**2 > (distance+n.r)**2) continue;
        const first = i * per, size = Math.min(per, Math.ceil(per * n.uses / n.max));
        mesh.instanceMatrix.array.set(matrices.subarray(first * 16, (first + size) * 16), count * 16);
        if (colours) mesh.instanceColor.array.set(colours.subarray(first * 3, (first + size) * 3), count * 3);
        count += size;
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (colours) mesh.instanceColor.needsUpdate = true;
    }
  }
  setNight(night, species) { if (!this.glow) return; this.glow.visible = species === 'flyingfox'; this.glow.material.opacity = 0.15 + night * 0.5 + this.glowBoost * 0.5; this.blossomMat.emissiveIntensity = 0.3 + night * 1.4; }
  // the food or water the animal can use where it is now
  at(a) {
    const sp = a.species.id, st = a.state;
    for (const n of this.nodes) {
      const F = FOOD[n.kind]; if (!eats(n.kind, sp) || n.uses <= 0) continue;
      if (F.contact === 'wade') { if (st === 'ground' && a.wading && Math.hypot(a.pos.x - n.x, a.pos.z - n.z) < n.r) return n; continue; }
      if (st === 'swim' && F.contact.includes('swim') && n.kind !== 'water' && Math.hypot(a.pos.x - n.x, a.pos.z - n.z) < n.r) return n;
      if (st === 'hang' && F.contact === 'hang' && a.site && a.site.tree === n.tree) return n;
      if (st === 'perch' && n.kind === 'gumnut' && a.site && a.site.tree === n.tree) return n;
      if (st === 'perch' && sp === 'possum' && n.tree !== undefined && a.site && !a.site.hollow && a.site.tree === n.tree && a.site.height > 2.5 && (n.kind === 'leaves' || n.kind === 'blossom' || n.kind === 'fig')) return n;   // possum: up in that tree's branches
      if (st === 'ground' && F.contact.includes('ground') && Math.hypot(a.pos.x - n.x, a.pos.z - n.z) < n.r) return n;
    }
    if (st === 'swim') return { kind: 'water', id: 'water:river', uses: 99, max: 99, x: a.pos.x, z: a.pos.z };   // a swimming duck can drink anywhere
    if (st === 'ground' && a.wading) return { kind: 'water', id: 'water:river', uses: 99, max: 99, x: a.pos.x, z: a.pos.z };   // a wading bird can drink where it stands
    if (st === 'ground' && (sp === 'cockatoo' || sp === 'duck' || sp === 'ibis')) {   // any river edge counts for drinking, not only the marked spots
      const key = Math.round(a.pos.x * 2) + ',' + Math.round(a.pos.z * 2);                 // cached per half-metre cell (overWater is not cheap)
      if (this._bankK !== key) { this._bankK = key; this._bankV = false; for (let k = 0; k < 8 && !this._bankV; k++) { const x = a.pos.x + Math.cos(k * 0.785) * 1.3, z = a.pos.z + Math.sin(k * 0.785) * 1.3; if (this.env.overWater(x, z)) this._bankV = true; } }
      if (this._bankV) return { kind: 'water', id: 'water:bank', uses: 99, max: 99, x: a.pos.x, z: a.pos.z };
    }
    return null;
  }
  // rain brings worms up: every grub patch is full again (Phase 7: urban ibis turn to natural food after rain)
  rain() { for (const n of this.nodes) if (n.kind === 'grubs') { n.uses = n.max; n.regrow = 0; this.showUses(n); } this.rainedAt = this.t; }
  // flowering moves (Phase 5): a tree's blossom finishes or a storm strips it; a dormant gum comes into flower
  strip(n) { n.uses = 0; n.regrow = 0; n.dormant = true; this.showUses(n); this.refreshGlow(); }
  bloom(n) { n.dormant = false; n.uses = n.max; n.regrow = 0; n.found = false; this.showUses(n); this.refreshGlow(); }
  consume(n) { n.uses = Math.max(0, n.uses - 1); if (n.uses < n.max && !n.regrow) n.regrow = FOOD[n.kind].renewH; this.showUses(n); this.refreshGlow(); return FOOD[n.kind].gives; }
  // gameHours passed since last update
  update(gameHours) {
    if (!gameHours || !this.renew) return;
    let changed = false;
    for (const n of this.nodes) if (n.regrow && !n.dormant) { n.regrow -= gameHours * this.renew; if (n.regrow <= 0) { n.uses = Math.min(n.max, n.uses + 1); n.regrow = n.uses < n.max ? FOOD[n.kind].renewH : 0; this.showUses(n); changed = true; } }
    if (changed) this.refreshGlow();
  }
  // discover food the animal can sense from here; returns newly found nodes
  reveal(pos, range, species, kinds) {
    const out = [];
    for (const n of this.nodes) { if (n.found || !eats(n.kind, species) || (kinds && !kinds.includes(n.kind))) continue; if (Math.hypot(n.x - pos.x, n.z - pos.z) < range) { n.found = true; out.push(n); } }
    return out;
  }
  nearest(pos, species, filter = () => true) { let best = null, bd = 1e9; for (const n of this.nodes) { if (!eats(n.kind, species) || n.uses <= 0 || !filter(n)) continue; const d = Math.hypot(n.x - pos.x, n.z - pos.z); if (d < bd) { bd = d; best = n; } } return best; }
}
