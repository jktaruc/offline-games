// Laughing kookaburras (Phase 7): the prey a kookaburra hunts, the family it lives with, and the neighbours.
//
//   PreyField  small animals in open ground near trees (worms, beetles, grasshoppers, skinks). Each one comes out of
//              cover for a few seconds at a time and moves in its own way; a kookaburra perched still above it spots
//              it after watching for a moment (a gold ring marks it), and can drop on to it. Prey dart or pull back
//              when the dive starts, so the dive has to be steered. People, dogs and a bird on the ground send them
//              into cover. Prey is generated per 24 m cell from a seed, so the same patches are there each visit.
//   huntPerch  a branch 2.5–10 m up with open ground round it: a good place to hunt from.
//   KookaFamily the family group (a breeding pair and helpers): they hunt from perches round their territory, laugh
//              together at dawn and dusk and when you laugh, roost together in one tree, and bring food to the
//              chicks. A kookaburra from the next territory sometimes intrudes and leaves when the family laughs at it.
//              Nest candidates (tree hollows and a termite nest) and the chicks live here too.
// Gameplay numbers (how long prey shows, how far it darts, territory size) are tuning, documented in
// docs/WILDLIFE_SIMULATION.md. The behaviours themselves follow the sources in docs/SPECIES_DESIGN.md.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Animal } from './movement.js?v=bd88f6d8a1';
import { makeHollows } from './sites.js?v=bd88f6d8a1';
import { shadowNear } from './perf.js?v=bd88f6d8a1';

const V = THREE.Vector3, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const PREY = {
  worm: { label: 'earthworm', food: 10, water: 4, vis: 0.7, big: false, w: 0.28 },
  beetle: { label: 'beetle', food: 12, water: 2, vis: 0.85, big: false, w: 0.26 },
  grasshopper: { label: 'grasshopper', food: 14, water: 3, vis: 1.0, big: false, w: 0.26 },
  skink: { label: 'skink', food: 26, water: 6, vis: 1.25, big: true, w: 0.2 },
};
const KINDS = Object.keys(PREY);
const hash = (i, j, s) => { let h = (i * 73856093) ^ (j * 19349663) ^ (s * 83492791); h = (h ^ (h >>> 13)) >>> 0; return h % 2147483646 + 1; };
const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/* ------------------------------------------------------------------ prey meshes (tiny, merged per kind) */
export function preyMesh(kind) {
  const g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  if (kind === 'worm') { const c = new THREE.CatmullRomCurve3([new V(-0.05, 0.006, 0), new V(-0.015, 0.008, 0.015), new V(0.02, 0.006, -0.01), new V(0.05, 0.005, 0.008)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.0055, 5), M(0xc48272))); }
  if (kind === 'beetle') { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), M(0x231a14)); b.scale.set(0.012, 0.008, 0.018); b.position.y = 0.008; g.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), M(0x161009)); h.position.set(0, 0.006, -0.018); g.add(h); }
  if (kind === 'grasshopper') { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), M(0x7a8a3a)); b.scale.set(0.007, 0.008, 0.026); b.position.y = 0.01; g.add(b);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0012, 0.03, 4), M(0x6a7a30)); l.position.set(s * 0.008, 0.012, 0.008); l.rotation.set(0.9, 0, s * 0.4); g.add(l); } }
  if (kind === 'skink') { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), M(0x6b5a44)); b.scale.set(0.011, 0.007, 0.032); b.position.y = 0.007; g.add(b);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.07, 6), M(0x5f5040)); t.rotation.x = Math.PI / 2; t.position.set(0, 0.006, 0.062); g.add(t);
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), M(0x5a4a38)); h.scale.set(0.008, 0.006, 0.011); h.position.set(0, 0.008, -0.036); g.add(h);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.016, 4), M(0x4a3c2c)); l.rotation.z = Math.PI / 2; l.position.set(x * 0.013, 0.004, z * 0.017); g.add(l); } }
  g.scale.setScalar(1.6); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g;
}

/* ------------------------------------------------------------------ the prey */
export class PreyField {
  constructor(env, scene, W, seed, home, R) {
    this.env = env; this.W = W; this.seed = seed; this.home = home; this.R = R; this.cell = 24; this.cells = new Map(); this.near = []; this.t = 0; this.nearAcc = 0; this.on = false;
    this.group = new THREE.Group(); this.group.name = 'prey'; scene.add(this.group); this.pool = {}; this.rain = 0;
    const ringGeo = new THREE.TorusGeometry(0.22, 0.014, 5, 24); this.ringMat = new THREE.MeshBasicMaterial({ color: 0xffc928, transparent: true, opacity: 0.85, fog: false, depthWrite: false });
    this.targetMat = new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.95, fog: false, depthWrite: false });
    this.rings = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(ringGeo, this.ringMat); m.rotation.x = Math.PI / 2; m.visible = false; m.renderOrder = 3; this.group.add(m); this.rings.push(m); }
    this.targetRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 5, 28), this.targetMat); this.targetRing.rotation.x = Math.PI / 2; this.targetRing.visible = false; this.targetRing.renderOrder = 4; this.group.add(this.targetRing);
  }
  // open ground near trees: in the park, dry, not under a roof, not hard against a trunk, but with a tree within 22 m
  ok(x, z) { const E = this.env; if (!this.W.inPark(x, z) || E.overWater(x, z) || E.roofAt(x, z) > -Infinity) return false;
    const B = E.branches; if (B.treesNear(x, z, 1.8).length || !B.treesNear(x, z, 22).length) return false; const h = E.H(x, z); return Math.abs(E.H(x + 1.5, z) - h) < 0.5 && Math.abs(E.H(x, z + 1.5) - h) < 0.5; }
  pickKind(r) { let u = r() * KINDS.reduce((s, k) => s + PREY[k].w, 0); for (const k of KINDS) { u -= PREY[k].w; if (u <= 0) return k; } return 'beetle'; }
  ensure(i, j) {
    const key = i + ',' + j; if (this.cells.has(key)) return this.cells.get(key);
    const r = rng(hash(i, j, this.seed)), c = this.cell, cx = (i + 0.5) * c, cz = (j + 0.5) * c, home = Math.hypot(cx - this.home.x, cz - this.home.z) < this.R;
    const n = home ? 3 : r() < 0.55 ? 2 : 1, list = [];
    for (let k = 0; k < n; k++) for (let tries = 0; tries < 6; tries++) { const x = i * c + r() * c, z = j * c + r() * c; if (!this.ok(x, z)) continue;
      list.push({ id: key + ':' + k, cell: key, i, j, kind: this.pickKind(r), x, z, y: this.env.floor(x, z), hx: x, hz: z, hidden: true, timer: r() * 6, seen: 0, marked: false, hiddenFor: 0, caught: false, respawn: 0, mesh: null, dir: r() * 6.28, mv: 0, dart: null, r }); break; }
    this.cells.set(key, list); return list;
  }
  // a new spot in the same cell (after a catch)
  reseat(p) { const c = this.cell; for (let tries = 0; tries < 8; tries++) { const x = p.i * c + p.r() * c, z = p.j * c + p.r() * c; if (this.ok(x, z)) { p.x = p.hx = x; p.z = p.hz = z; p.y = this.env.floor(x, z); break; } } p.kind = this.pickKind(p.r); }
  listNear(x, z, R) { const out = [], c = this.cell; for (let i = Math.floor((x - R) / c); i <= Math.floor((x + R) / c); i++) for (let j = Math.floor((z - R) / c); j <= Math.floor((z + R) / c); j++) for (const p of this.ensure(i, j)) if (Math.hypot(p.x - x, p.z - z) < R) out.push(p); return out; }
  hide(p, t0 = 6, t1 = 12) { p.hidden = true; p.timer = t0 + p.r() * (t1 - t0); p.dart = null; }
  // prey reacts to the start of a dive at it: skinks dart, grasshoppers hop, worms pull back into the ground if the dive is slow
  react(p, dur) {
    if (!p || p.hidden) return; const r = p.r();
    if (p.kind === 'skink' && r < 0.6) { const a = p.r() * 6.28, d = 0.9 + p.r() * 0.5; p.dart = { at: 0.22 + p.r() * 0.22, t: 0, dur: 0.28, fx: p.x, fz: p.z, tx: p.x + Math.cos(a) * d, tz: p.z + Math.sin(a) * d }; }
    if (p.kind === 'grasshopper' && r < 0.4) { const a = p.r() * 6.28, d = 0.6 + p.r() * 0.4; p.dart = { at: 0.15 + p.r() * 0.3, t: 0, dur: 0.3, fx: p.x, fz: p.z, tx: p.x + Math.cos(a) * d, tz: p.z + Math.sin(a) * d, hop: true }; }
    if (p.kind === 'worm' && dur > 0.95) p.dart = { at: 0.85, t: 0, dur: 0.01, withdraw: true };
    if (p.dart && !p.dart.withdraw && !this.ok(p.dart.tx, p.dart.tz)) p.dart = null;   // never into the water or under a trunk
    p.timer = Math.max(p.timer, 3);
  }
  take(p) { p.caught = true; p.hidden = true; p.marked = false; p.seen = 0; p.respawn = 90 + p.r() * 70; p.dart = null; }
  escape(p) { this.hide(p, 15, 30); p.marked = false; p.seen = 0.3; }
  // a viewer perched above (pos, look direction, still) spots active prey in front within R: returns the newly marked
  spot(viewer, R, rate, look, minDrop = 1.2) {
    const out = [], f = { x: -Math.sin(look), z: -Math.cos(look) };
    for (const p of this.near) { if (p.hidden || p.caught || p.marked) continue; const dx = p.x - viewer.pos.x, dz = p.z - viewer.pos.z, d = Math.hypot(dx, dz);
      if (d > R || viewer.pos.y - p.y < minDrop || (d > 1.5 && (dx * f.x + dz * f.z) / d < -0.1)) continue;   // a wide field of view ahead
      p.seen += rate * PREY[p.kind].vis * (1.25 - 0.6 * d / R); if (p.seen >= 1) { p.marked = true; out.push(p); } }
    return out;
  }
  // mark everything active round a point (the Watch sense)
  revealAll(pos, R, minDrop = 0) { const out = []; for (const p of this.near) { if (p.hidden || p.caught) continue; if (Math.hypot(p.x - pos.x, p.z - pos.z) < R && pos.y - p.y >= minDrop) { p.marked = true; p.seen = 1; out.push(p); } } return out; }
  // the marked prey to pounce on: in range and below, best aligned with where the bird is looking
  best(viewer, R, look, minDrop = 1.2) {
    let best = null, bs = 1e9; const f = { x: -Math.sin(look), z: -Math.cos(look) };
    for (const p of this.near) { if (!p.marked || p.hidden || p.caught) continue; const dx = p.x - viewer.pos.x, dz = p.z - viewer.pos.z, d = Math.hypot(dx, dz);
      if (d > R + 2 || viewer.pos.y - p.y < minDrop) continue; const cosA = d > 0.5 ? (dx * f.x + dz * f.z) / d : 1, sc = d * 0.15 + (1 - cosA) * 4; if (sc < bs) { bs = sc; best = p; } }
    return best;
  }
  // place a given kind out in the open near a point, facing a perch (stories make sure there is something to hunt)
  plant(kind, x, z, active = 20) { const list = this.listNear(x, z, 12); let p = list.find(q => q.kind === kind && !q.caught) || list.find(q => !q.caught);
    if (!p) { const i = Math.floor(x / this.cell), j = Math.floor(z / this.cell), L = this.ensure(i, j); p = { id: i + ',' + j + ':p' + L.length, cell: i + ',' + j, i, j, kind, x, z, y: 0, hx: x, hz: z, hidden: true, timer: 0, seen: 0, marked: false, hiddenFor: 0, caught: false, respawn: 0, mesh: null, dir: 0, mv: 0, dart: null, r: rng(hash(i, j, this.seed + L.length)) }; L.push(p); }
    if (this.ok(x, z)) { p.x = p.hx = x; p.z = p.hz = z; p.y = this.env.floor(x, z); } p.kind = kind; p.caught = false; p.hidden = false; p.timer = active; p.dart = null; if (this.on && !this.near.includes(p)) this.near.push(p); return p; }
  mesh(p, on) {
    if (on && !p.mesh) { const P = this.pool[p.kind] ||= []; p.mesh = P.pop() || preyMesh(p.kind); if (!p.mesh.parent) this.group.add(p.mesh); p.mesh.visible = true; }
    if (!on && p.mesh) { p.mesh.visible = false; (this.pool[p.kind] ||= []).push(p.mesh); p.mesh = null; }
  }
  /* o: { night, threats, player (Animal or null), target (prey or null), pounce: { prey, t (s since start) } } */
  update(dt, centre, o = {}) {
    this.t += dt; const E = this.env;
    if (!this.on) { for (const p of this.near) this.mesh(p, false); this.near = []; this.rings.forEach(r => r.visible = false); this.targetRing.visible = false; return; }
    if ((this.nearAcc -= dt) <= 0) { this.nearAcc = 0.5; const nn = this.listNear(centre.x, centre.z, 46); for (const p of this.near) if (!nn.includes(p)) { this.mesh(p, false); if (p.marked && !p.caught) { p.marked = false; p.seen = 0; } } this.near = nn; }
    const pl = o.player, ground = pl && pl.state === 'ground';
    for (const p of this.near) {
      if (p.caught) { if ((p.respawn -= dt) <= 0) { p.caught = false; this.reseat(p); this.hide(p, 2, 8); } this.mesh(p, false); continue; }
      // startled into cover: a bird on the ground close by, a person or a dog
      if (!p.hidden && !p.dart && ((ground && Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) < 4) || (o.threats || []).some(t => (t.kind === 'dog' || t.kind === 'person' || t.kind === 'crowd') && Math.hypot(t.x - p.x, t.z - p.z) < 5))) this.hide(p, 8, 14);
      p.timer -= dt; if (o.night && !p.hidden) this.hide(p, 5, 10);   // nothing much moves in the grass at night
      if (p.hidden) { p.hiddenFor += dt; if (p.marked && p.hiddenFor > 2.5) { p.marked = false; p.seen = 0.4; } if (p.timer <= 0 && !o.night) { p.hidden = false; p.hiddenFor = 0; p.timer = (p.kind === 'worm' ? 4 + 3 * (this.rain > 0 ? 1 : 0) : 3.5) + p.r() * 4; } }
      else {
        p.hiddenFor = 0;
        if (p.dart) { const D = p.dart; D.t += dt; if (D.t >= D.at) { if (D.withdraw) { this.hide(p, 6, 10); } else { const k = Math.min(1, (D.t - D.at) / D.dur); p.x = D.fx + (D.tx - D.fx) * k; p.z = D.fz + (D.tz - D.fz) * k; p.y = E.floor(p.x, p.z) + (D.hop ? Math.sin(Math.PI * k) * 0.25 : 0); if (k >= 1) { p.dart = null; p.y = E.floor(p.x, p.z); } } } }
        else {
          // their own ways of moving: worms stay put, beetles crawl, grasshoppers hop now and then, skinks scuttle and stop
          const sp = p.kind === 'beetle' ? 0.07 : p.kind === 'skink' ? ((this.t + p.hx) % 1.8 < 0.45 ? 0.55 : 0) : 0;
          if (p.kind === 'grasshopper' && (p.mv -= dt) <= 0) { p.mv = 1.5 + p.r() * 2; p.dir = p.r() * 6.28; p.hopT = 0.3; }
          let v = sp; if (p.kind === 'grasshopper' && p.hopT > 0) { p.hopT -= dt; v = 2.2; }
          if (v > 0) { if (p.r() < dt * 0.6) p.dir += (p.r() - 0.5) * 2; const nx = p.x + Math.cos(p.dir) * v * dt, nz = p.z + Math.sin(p.dir) * v * dt;
            if (Math.hypot(nx - p.hx, nz - p.hz) < 2.2 && this.ok(nx, nz)) { p.x = nx; p.z = nz; } else p.dir += Math.PI * 0.7; }
          p.y = E.floor(p.x, p.z) + (p.kind === 'grasshopper' && p.hopT > 0 ? Math.sin(Math.PI * p.hopT / 0.3) * 0.15 : 0);
          if (p.timer <= 0) this.hide(p, 3, 9);
        }
      }
      const show = !p.hidden && Math.hypot(p.x - centre.x, p.z - centre.z) < 40; this.mesh(p, show);
      if (p.mesh) { p.mesh.position.set(p.x, p.y + 0.01, p.z); p.mesh.rotation.y = -p.dir + Math.PI / 2; if (p.kind === 'worm') p.mesh.rotation.y += Math.sin(this.t * 3 + p.hx) * 0.4; }
    }
    // gold rings on marked prey; a brighter, pulsing ring on the one a pounce would go for
    let i = 0; for (const p of this.near) { if (!p.marked || p.hidden || p.caught || p === o.target || i >= this.rings.length) continue; const m = this.rings[i++]; m.visible = true; m.position.set(p.x, p.y + 0.04, p.z); }
    for (; i < this.rings.length; i++) this.rings[i].visible = false;
    const T = o.target; this.targetRing.visible = !!T && !T.hidden; if (T) { this.targetRing.position.set(T.x, T.y + 0.05, T.z); this.targetRing.scale.setScalar(1 + 0.12 * Math.sin(this.t * 7)); }
  }
}

/* ------------------------------------------------------------------ hunting perches */
// a branch 2.5–10 m up, strong enough, with open ground round it (at least three of eight directions open at 7 m)
const perchCache = new Map();
export function huntPerch(env, s) {
  if (!s || s.hollow || s.r < 0.015 || s.height < 2.5 || s.height > 10) return false; if (perchCache.has(s.id)) return perchCache.get(s.id);
  let open = 0; for (let k = 0; k < 8; k++) { const a = k * 0.785, x = s.top.x + Math.cos(a) * 7, z = s.top.z + Math.sin(a) * 7; if (!env.overWater(x, z) && env.roofAt(x, z) === -Infinity && !env.branches.treesNear(x, z, 2.2).length) open++; }
  const ok = open >= 3; perchCache.set(s.id, ok); return ok;
}
export function huntPerchesNear(env, x, z, R) { const out = []; for (const ti of env.branches.treesNear(x, z, R)) { if (env.branches.closed?.has(ti)) continue; for (const s of env.branches.siblings({ tree: ti, id: -1 })) if (huntPerch(env, s)) out.push(s); } return out; }

/* ------------------------------------------------------------------ nest candidates and chicks */
// Three hollows on big gums (one roomy, one too small, one already taken) and an arboreal termite nest. Each is a
// perch site at the entrance; the family's choice becomes the nest.
function makeNests(env, scene, home, R, seed, exclude) {
  const B = env.branches, gums = B.treesNear(home.x, home.z, R).filter(ti => { const t = env.trees[ti]; return (t.t === 0 || t.t === 4) && t.s >= 0.9 && ti !== exclude; })
    .sort((u, v) => Math.hypot(env.trees[u].x - home.x, env.trees[u].z - home.z) - Math.hypot(env.trees[v].x - home.x, env.trees[v].z - home.z));
  const H = makeHollows(B, scene, home, R, seed, 3, { types: [0, 4], minS: 0.9, gap: 14, first: gums.slice(0, 6), h: [5, 10] }); H.group.name = 'kookaburra-nests';
  const kinds = [{ quality: 'good', size: 1.5, note: 'Deep and roomy, with a dry floor: a good nest hollow.' }, { quality: 'small', size: 0.55, note: 'Far too small: a hole for a rosella, not a kookaburra.' }, { quality: 'taken', size: 1.1, note: 'Taken: a pair of rainbow lorikeets is already nesting in here.' }];
  const order = [1, 0, 2]; H.list.forEach((h, i) => { const k = kinds[order[i % 3]]; Object.assign(h, { nest: true, quality: k.quality, note: k.note, kind: 'hollow' }); const m = H.group.children[2 * i], ri = H.group.children[2 * i + 1]; for (const o of [m, ri]) if (o) o.scale.multiplyScalar(k.size); });
  // the termite nest: a lumpy brown mound on the trunk of another gum, with a burrow entrance in it
  const used = new Set(H.list.map(h => h.tree)), tm = B.treesNear(home.x, home.z, R).filter(ti => { const t = env.trees[ti]; return (t.t === 0 || t.t === 1 || t.t === 4) && !used.has(ti) && ti !== exclude && t.s >= 0.8; })
    .sort((u, v) => Math.abs(Math.hypot(env.trees[u].x - home.x, env.trees[u].z - home.z) - R * 0.45) - Math.abs(Math.hypot(env.trees[v].x - home.x, env.trees[v].z - home.z) - R * 0.45))[0];
  if (tm !== undefined) {
    const t = env.trees[tm], r0 = rng(seed + 7)(), h = 5.5 + r0 * 2, ang = r0 * 6.28, r = B.trunkR(t, h), out = new V(Math.sin(ang), 0, Math.cos(ang));
    const geo = new THREE.SphereGeometry(0.32, 18, 14), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const n = 1 + 0.1 * Math.sin(P.getX(i) * 24) * Math.cos(P.getY(i) * 28) + 0.05 * Math.sin(P.getZ(i) * 37); P.setXYZ(i, P.getX(i) * n * 0.9, P.getY(i) * n * 1.25, P.getZ(i) * n * 0.9); } geo.computeVertexNormals();
    const c = new V(t.x + out.x * (r + 0.15), t.y + h, t.z + out.z * (r + 0.15)), mound = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x75604a, roughness: 1 })); mound.position.copy(c); mound.castShadow = true; H.group.add(mound);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), new THREE.MeshBasicMaterial({ color: 0x0d0906 })), e = c.clone().addScaledVector(out, 0.29); e.y += 0.04; hole.position.copy(e); hole.lookAt(e.clone().add(out)); H.group.add(hole);
    const lip = e.clone().addScaledVector(out, 0.06); lip.y -= 0.16;
    H.list.push({ id: 'termite:0', hollow: true, nest: true, tree: tm, type: t.t, top: lip, bottom: lip.clone(), entrance: e, dir: new V(-out.z, 0, out.x), r: 0.05, yaw: Math.atan2(out.x, out.z), height: h, found: true, quality: 'good', kind: 'termite',
      note: 'A termite nest high on the trunk: soft enough to dig a burrow into. A good place for a nest.' });
  }
  for (const h of H.list) h.found = true;
  return H;
}
// three fluffy chick heads in the nest entrance; they bob up and gape when food is near
function makeChicks(scene, nest) {
  const g = new THREE.Group(), heads = [], M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
  const out = new V(Math.sin(nest.yaw), 0, Math.cos(nest.yaw)), side = new V(out.z, 0, -out.x);
  for (let i = 0; i < 3; i++) { const h = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M(0xe9e1d0)); h.add(b);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), M(0x3a2a1f)); st.scale.set(0.006, 0.005, 0.016); st.position.set(s * 0.024, 0.004, 0.004); h.add(st); }
    const bill = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.04, 6), M(0x2a2420)); bill.rotation.x = -Math.PI / 2; bill.position.set(0, -0.004, -0.04); h.add(bill);
    const base = nest.entrance.clone().addScaledVector(side, (i - 1) * 0.05).addScaledVector(out, -0.02); h.position.copy(base); h.lookAt(base.clone().add(out)); h.rotateY(Math.PI); h.userData.base = base; h.userData.ph = i * 1.7; g.add(h); heads.push(h); }
  scene.add(g);
  return { group: g, update(dt, t, beg) { for (const h of heads) { const k = beg ? Math.max(0, Math.sin(t * 9 + h.userData.ph)) : 0.3 + 0.2 * Math.sin(t * 1.3 + h.userData.ph); h.position.copy(h.userData.base).addScaledVector(out, 0.02 * k); h.position.y += 0.035 * k; } }, dispose() { scene.remove(g); } };
}

/* ------------------------------------------------------------------ the family and the neighbours */
export class KookaFamily {
  constructor(env, scene, W, species, count, home, seed = 1) {
    this.env = env; this.scene = scene; this.W = W; this.species = species; this.home = { ...home }; this.R = 110; this.list = []; this.frame = 0; this.t = 0; this.seed = seed;
    this.I = { x: 0, y: 0, flap: false, ascend: false, descend: false, lookX: 0, lookY: 0, zoom: 1, sprint: false };
    const B = env.branches, r = rng(seed * 31 + 9);
    // the roost tree: a big gum near the middle of the territory with plenty of branches 6–16 m up
    let best = null, bd = 1e9; for (const ti of B.treesNear(home.x, home.z, 70)) { const t = env.trees[ti]; if (!(t.t === 0 || t.t === 4) || t.s < 0.9) continue; const n = B.siblings({ tree: ti, id: -1 }).filter(s => s.height > 6 && s.height < 16 && s.r >= 0.02).length; if (n < 4) continue; const d = Math.hypot(t.x - home.x, t.z - home.z); if (d < bd) { bd = d; best = ti; } }
    this.roostTree = best;
    this.perches = huntPerchesNear(env, home.x, home.z, this.R - 8).filter(s => s.tree !== best);   // a little inside the edge, so dives and flights stay in the territory
    this.nests = makeNests(env, scene, home, this.R, seed * 7 + 3, best); this.nest = null; this.chicks = null; this.feeding = false;
    // six parts of the territory (for patrols): the middle of each sector
    this.sectors = Array.from({ length: 6 }, (_, k) => { const a = (k + 0.5) * Math.PI / 3; return { x: home.x + Math.cos(a) * 70, z: home.z + Math.sin(a) * 70 }; });
    const roles = ['father', 'mother', 'helper', 'helper', 'helper'];
    for (let i = 0; i < count; i++) { const a = new Animal(species, env, { ai: true, detail: 0.45 }); scene.add(a.model.root); a.brain = { role: roles[i], mode: 'perch', rest: 4 + r() * 20, site: null, id: i, laughAt: null, flyT: 0 }; this.list.push(a); }
    // the next family's territory, and one of its birds (it can intrude)
    this.rivalHome = { x: home.x - 112, z: home.z - 38 }; this.rivalPerches = huntPerchesNear(env, this.rivalHome.x, this.rivalHome.z, 55);
    const rv = this.rival = new Animal(species, env, { ai: true, detail: 0.45 }); scene.add(rv.model.root); rv.brain = { role: 'rival', mode: 'home', rest: 20, site: null, id: 9, laughAt: null, flyT: 0 };
    this.reset();
  }
  emit(type, d = {}) { this.onEvent?.({ type, ...d }); }
  inTerritory(x, z) { return Math.hypot(x - this.home.x, z - this.home.z) < this.R; }
  sectorOf(x, z) { const d = Math.hypot(x - this.home.x, z - this.home.z); if (d < 18 || d > this.R) return -1; return Math.floor((((Math.atan2(z - this.home.z, x - this.home.x)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 3)); }
  roostSites() { if (this.roostTree === null) return []; return this.env.branches.siblings({ tree: this.roostTree, id: -1 }).filter(s => s.height > 6 && s.height < 16 && s.r >= 0.02).sort((u, v) => v.height - u.height); }
  centre() { const L = this.list; if (!L.length) return this.home; let x = 0, z = 0; for (const b of L) { x += b.pos.x; z += b.pos.z; } return { x: x / L.length, z: z / L.length }; }
  freePerch(near, R = 45, avoid = null) { const taken = new Set([...this.list, this.rival].map(b => b.brain.site?.id)); const c = this.perches.filter(s => !taken.has(s.id) && s !== avoid && Math.hypot(s.top.x - near.x, s.top.z - near.z) < R); return c[Math.floor(Math.random() * c.length)] || this.perches[Math.floor(Math.random() * this.perches.length)] || null; }
  reset(roost = false) {
    const rs = this.roostSites();
    this.list.forEach((a, i) => { const s = roost ? rs[i % Math.max(1, rs.length)] : this.perches[(i * 7 + 3) % Math.max(1, this.perches.length)] || rs[i]; a.feedT = 0; a.pounce = null; if (s) a.placeOnSite(s); else a.placeOnGround(this.home.x + i * 2, this.home.z, 0);
      Object.assign(a.brain, { mode: roost ? 'roost' : 'perch', rest: 3 + i * 4 + Math.random() * 6, site: s || null, laughAt: null, flyT: 0 }); });
    this.placeRival(); this.chorusDay = -1; this.duskDay = -1; this.intruding = false;
  }
  placeRival() { const rv = this.rival, s = this.rivalPerches[0] || this.env.branches.nearest(new V(this.rivalHome.x, 12, this.rivalHome.z), 0, 60, 'top', 0.02); if (s) rv.placeOnSite(s); else rv.placeOnGround(this.rivalHome.x, this.rivalHome.z, 0); Object.assign(rv.brain, { mode: 'home', rest: 30, site: s || null, flyT: 0 }); this.intruding = false; }
  // laugh together: everyone within range of `from` (all of them if none) joins in turn
  chorus(from = null, delay = 0.5) { let n = 0; this.list.forEach((b, i) => { if (from && b.pos.distanceTo(from) > 70) return; b.brain.laughAt = this.t + delay + n * 0.4 + Math.random() * 0.2; n++; }); return n; }
  // the neighbour comes into the territory and sits on a perch well inside it
  intrude(player) {
    const rv = this.rival; if (this.intruding) return; const c = this.perches.filter(s => { const d = Math.hypot(s.top.x - this.home.x, s.top.z - this.home.z); return d > 30 && d < 90 && (!player || s.top.distanceTo(player.pos) > 25); });
    const s = c.sort((u, v) => (player ? u.top.distanceTo(player.pos) - v.top.distanceTo(player.pos) : 0))[Math.min(c.length - 1, 2)] || this.perches[0]; if (!s) return;
    if (rv.state === 'perch' || rv.state === 'ground') rv.act('takeoff'); else if (rv.state !== 'fly') rv.placeOnSite(s);
    Object.assign(rv.brain, { mode: 'intrude', site: s, rest: 15, flyT: 0 }); this.intruding = true; this.emit('intrude', { site: s });
  }
  chaseOff() { const rv = this.rival; if (!this.intruding) return false; this.intruding = false; rv.brain.laughAt = this.t + 0.8; const s = this.rivalPerches[Math.floor(Math.random() * Math.max(1, this.rivalPerches.length))] || null;
    if (rv.state === 'perch' || rv.state === 'ground') rv.act('takeoff'); Object.assign(rv.brain, { mode: 'flee', site: s, rest: 40, flyT: 0 }); this.emit('rivalGone'); return true; }
  hatch(nest) { this.nest = nest || this.nests.list.find(n => n.quality === 'good') || this.nests.list[0]; this.chicks?.dispose(); this.chicks = this.nest ? makeChicks(this.scene, this.nest) : null; this.feeding = !!this.chicks; }
  unhatch() { this.chicks?.dispose(); this.chicks = null; this.feeding = false; }
  // fly towards a site and land on it from close range (as the AI ibis do)
  steer(b, I, s) {
    const tp = s.top, dx = tp.x - b.pos.x, dz = tp.z - b.pos.z, d = Math.hypot(dx, dz), dy = wrap(Math.atan2(-dx, -dz) - b.yaw);
    I.x = clamp(-dy * 1.6, -1, 1); I.y = clamp((tp.y + Math.min(8, d * 0.2) - b.pos.y) * 0.2, -1, 1); I.flap = b.pos.y < tp.y + 2 || b.speed < 8 || (this.frame % 60) < 25;
    if (d < 24 && !b.act('perchAt', { site: s })) b.brain.site = null;
    if ((b.brain.flyT += 1 / 30) > 25) { b.placeOnSite(s); b.brain.flyT = 0; }      // never circles for ever
  }
  /* o: { night, dawn, dusk, dayIndex, player } */
  update(dt, cam, player, o = {}) {
    this.frame++; this.t += dt; const I = this.I, env = this.env, night = !!o.night;
    // the family laughs at first light and towards dusk, once each; the next family answers a little later
    if (o.dawn && this.chorusDay !== o.dayIndex) { this.chorusDay = o.dayIndex; if (this.chorus(null, 1.5)) this.emit('dawnChorus'); this.farAt = this.t + 6; }
    if (this.farAt && this.t >= this.farAt) { this.farAt = 0; this.emit('farLaugh'); }
    if (o.dusk && this.duskDay !== o.dayIndex) { this.duskDay = o.dayIndex; if (this.chorus(null, 1)) this.emit('duskChorus'); }
    [...this.list, this.rival].forEach((a, i) => {
      if (a.parked) { a.model.root.visible = false; return; }   // Sandbox: a quiet park
      const dc = a.pos.distanceTo(cam.position), far = dc > 110; a.model.root.visible = dc < 240; shadowNear(a, dc);
      const step = far ? 3 : 1; if ((this.frame + i) % step) return; const sdt = dt * step, B = a.brain;
      I.x = I.y = 0; I.flap = false; B.rest -= sdt;
      if (B.laughAt !== null && this.t >= B.laughAt) { B.laughAt = null; a.call = 2.6; this.emit('laugh', { a, rival: B.role === 'rival' }); }
      const rival = B.role === 'rival';
      if (a.state === 'perch') {
        B.flyT = 0;
        if (rival) {
          if (B.mode === 'intrude' && B.rest <= 0) { B.rest = 12 + Math.random() * 10; B.laughAt = this.t + 0.2; }       // it laughs from inside your territory
          else if (B.mode !== 'intrude' && B.rest <= 0 && !night && this.rivalPerches.length > 1) { B.mode = 'home'; B.site = this.rivalPerches[Math.floor(Math.random() * this.rivalPerches.length)]; if (B.site && B.site.id !== a.site?.id) a.act('takeoff'); B.rest = 30 + Math.random() * 40; }
        } else if (night) {
          if (B.mode !== 'roost' || a.site?.tree !== this.roostTree) { const rs = this.roostSites(), s = rs[B.id % Math.max(1, rs.length)]; if (s && a.site?.id !== s.id) { a.act('takeoff'); B.site = s; } B.mode = 'roost'; }
        } else if (B.rest <= 0) {
          // a feeding parent takes food to the chicks; otherwise drop on to prey below (most of the time) or move to another perch
          if (B.mode === 'nestVisit') { B.mode = 'perch'; B.site = this.freePerch(a.pos, 40); a.act('takeoff'); B.rest = 10; }
          else if (Math.random() < 0.6 && a.pos.y - env.floor(a.pos.x, a.pos.z) > 1.6) {
            let g = null; for (let k = 0; k < 8 && !g; k++) { const ang = a.yaw + (Math.random() - 0.5) * 2.2, d = 3 + Math.random() * 6, x = a.pos.x - Math.sin(ang) * d, z = a.pos.z - Math.cos(ang) * d; if (!env.overWater(x, z) && env.roofAt(x, z) === -Infinity && !env.branches.treesNear(x, z, 1.5).length) g = new V(x, env.floor(x, z), z); }
            if (g && a.act('pounce', { pos: g })) { B.mode = 'eat'; B.rest = 1.5 + Math.random() * 2; } else B.rest = 5;
          } else { B.site = this.freePerch(a.pos, 50, a.site); if (B.site) a.act('takeoff'); B.mode = 'perch'; B.rest = 15 + Math.random() * 25; }
        }
      } else if (a.state === 'ground') {
        if (B.rest <= 0 || night) {
          const toNest = !rival && this.feeding && this.nest && (B.role === 'father' || B.role === 'mother' || Math.random() < 0.4);
          B.site = toNest ? this.nest : rival ? this.rivalPerches[0] : this.freePerch(a.pos, 30); B.mode = toNest ? 'nestVisit' : rival ? B.mode : 'perch'; a.act('takeoff'); B.rest = toNest ? 3 : 15 + Math.random() * 20;
        }
      } else if (a.state === 'fly') {
        if (!B.site) B.site = rival ? (B.mode === 'intrude' ? null : this.rivalPerches[0]) : night ? this.roostSites()[B.id] : this.freePerch(a.pos, 50);
        if (B.site) this.steer(a, I, B.site); else { I.flap = true; }
      }
      if (a.state === 'perch' && B.mode === 'nestVisit' && a.site === this.nest && B.rest > 3) B.rest = 3;
      a.update(sdt, I, { assist: true, meters: false });
      a.events.length = 0;
      a.animate(sdt, false);   // (far birds already update every third frame; the old extra check froze all but the first)
    });
    this.chicks?.update(dt, this.t, this.feeding && this.list.some(b => b.state === 'perch' && b.site === this.nest) || o.playerAtNest);
  }
  dispose() { this.nests?.dispose(); this.chicks?.dispose(); }
}
