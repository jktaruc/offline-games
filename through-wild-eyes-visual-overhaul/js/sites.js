// Wildlife interaction points derived from the shared park.
//
// Branch sites come from the real bark geometry of each tree model, not invented points. On each model, a vertex
// whose normal points up lies on the top of a near-horizontal branch (a perch). The matching downward-facing vertex
// below it lies on the underside (a hang point). The midpoint of the two is the branch axis, and their gap gives the
// branch thickness. Branch direction comes from mesh edges between neighbouring top vertices. Sites are worked out
// once per tree model, in model space, then placed for each tree instance on demand.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { TREE_TYPES } from '../../parramatta-park-v3/js/park.js';

const V = THREE.Vector3;
function extract(geo, maxSites = 48) {
  const P = geo.attributes.position, N = geo.attributes.normal, idx = geo.index?.array; if (!P || !N || !idx) return [];
  const n = P.count, up = new Uint8Array(n), down = [];
  for (let i = 0; i < n; i++) { const ny = N.getY(i); if (ny > 0.72) up[i] = 1; else if (ny < -0.72) down.push(i); }
  // hash the underside vertices for the thickness lookup
  const cell = 0.3, grid = new Map(), key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  for (const i of down) { const k = key(P.getX(i), P.getZ(i)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  // branch direction from edges joining two top vertices
  const dir = new Float32Array(n * 3), dcount = new Uint8Array(n);
  const addDir = (a, b) => { let dx = P.getX(b) - P.getX(a), dy = P.getY(b) - P.getY(a), dz = P.getZ(b) - P.getZ(a); const L = Math.hypot(dx, dy, dz); if (L < 1e-4) return;
    dx /= L; dy /= L; dz /= L; for (const v of [a, b]) { const s = dir[v * 3] * dx + dir[v * 3 + 2] * dz < 0 ? -1 : 1; dir[v * 3] += dx * s; dir[v * 3 + 1] += dy * s; dir[v * 3 + 2] += dz * s; dcount[v]++; } };
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (up[a] && up[b]) addDir(a, b); if (up[b] && up[c]) addDir(b, c); if (up[c] && up[a]) addDir(c, a); }
  const cand = [];
  for (let i = 0; i < n; i++) {
    if (!up[i] || !dcount[i]) continue;
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), rr = Math.hypot(x, z);
    if (y < 2.2 || rr < 0.55) continue;                                 // out along a branch, not on the trunk or near the ground
    let d = new V(dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]); if (d.lengthSq() < 1e-6) continue; d.normalize();
    if (Math.abs(d.y) > 0.5) continue;                                  // near-horizontal only
    let best = -1, bd = 1e9;
    for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) for (const j of grid.get((Math.floor(x / cell) + gx) + ',' + (Math.floor(z / cell) + gz)) || []) {
      const dy = y - P.getY(j); if (dy <= 0.004 || dy > 0.7) continue; const h = Math.hypot(P.getX(j) - x, P.getZ(j) - z); if (h > 0.12 + dy * 0.6) continue;
      const sc = h * 2 + dy; if (sc < bd) { bd = sc; best = j; } }
    if (best < 0) continue;
    const r = (y - P.getY(best)) / 2; if (r < 0.01 || r > 0.32) continue;
    cand.push({ topIndex: i, bottomIndex: best, top: new V(x, y, z), bottom: new V(P.getX(best), P.getY(best), P.getZ(best)), dir: d, r, rr });
  }
  // spread the sites out (greedy farthest-point sampling), preferring branches further from the trunk
  cand.sort((a, b) => b.rr - a.rr);
  const out = [];
  for (const c of cand) { if (out.length >= maxSites) break; if (out.every(o => o.top.distanceTo(c.top) > 0.8)) out.push(c); }
  return out;
}

export class BranchIndex {
  constructor(W) {
    this.W = W; this.local = []; this.bark = [];
    const useLo = !W.P.treeHi;                                       // the Low preset only ever draws the simplified models
    TREE_TYPES.forEach((name, t) => { let bark = null; const g = W.gltfs[useLo ? name + '_lo' : name] || W.gltfs[name];
      g.scene.traverse(o => { if (o.isMesh && o.name === 'bark' && !bark) bark = o; }); this.bark[t] = bark?.geometry; this.local[t] = bark ? extract(bark.geometry) : []; });
    // trunk radius profile per model (0.5 m bins), measured from the bark mesh: used for climbing and stem collisions
    this.trunk = TREE_TYPES.map(name => { let bark = null; const g = W.gltfs[useLo ? name + '_lo' : name] || W.gltfs[name]; g.scene.traverse(o => { if (o.isMesh && o.name === 'bark' && !bark) bark = o; });
      const P = bark.geometry.attributes.position, bins = []; for (let i = 0; i < P.count; i++) { const y = P.getY(i), r = Math.hypot(P.getX(i), P.getZ(i)); if (r > 1.6 || y < 0) continue; const k = Math.floor(y / 0.5); (bins[k] ||= []).push(r); }
      const prof = []; let last = 0.3; for (let k = 0; k < 40; k++) { const b = bins[k]; if (b && b.length > 4) { b.sort((x, y) => x - y); last = b[Math.floor(b.length * 0.45)]; } prof.push(last); } return prof; });
    this.trees = W.trees.list; this.cell = 30; this.grid = new Map();
    this.trees.forEach((o, i) => { const k = Math.floor(o.x / this.cell) + ',' + Math.floor(o.z / this.cell); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(i); });
    this.counts = this.local.map(l => l.length);
  }
  // world-space site i of tree ti
  site(ti, si) {
    const o = this.trees[ti], L = this.local[o.t][si]; if (!L) return null;
    const c = Math.cos(o.r), s = Math.sin(o.r), tf = v => new V(o.x + (v.x * c + v.z * s) * o.s, o.y + v.y * o.s, o.z + (-v.x * s + v.z * c) * o.s);
    const dir = new V(L.dir.x * c + L.dir.z * s, L.dir.y, -L.dir.x * s + L.dir.z * c).normalize();
    const top = tf(L.top), bottom = tf(L.bottom), out = new V(top.x - o.x, 0, top.z - o.z).normalize();
    // face along the branch's outward normal (perpendicular to the branch, away from the trunk)
    const perp = new V(-dir.z, 0, dir.x); if (perp.dot(out) < 0) perp.negate();
    return { id: ti * 64 + si, tree: ti, type: o.t, top, bottom, dir, r: L.r * o.s, yaw: Math.atan2(-perp.x, -perp.z), height: top.y - o.y };
  }
  trunkR(o, h) { const p = this.trunk[o.t]; return p[Math.max(0, Math.min(p.length - 1, Math.floor(h / o.s / 0.5)))] * o.s; }
  treesNear(x, z, R) {
    const out = [], c = this.cell, i0 = Math.floor((x - R) / c), i1 = Math.floor((x + R) / c), j0 = Math.floor((z - R) / c), j1 = Math.floor((z + R) / c);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const ti of this.grid.get(i + ',' + j) || []) { const o = this.trees[ti]; if ((o.x - x) ** 2 + (o.z - z) ** 2 < R * R) out.push(ti); }
    return out;
  }
  /* best site within `range` metres, weighted towards the direction of travel.
     kind 'top' (stand on) or 'bottom' (hang under); minR = minimum branch radius the animal can grip */
  nearest(pos, heading, range, kind = 'top', minR = 0.012, exclude = null, available = null) {
    let best = null, bs = 1e9;
    // Test the nearest few approaches in score order. Avoid re-running
    // flight clearance for every branch of every tree in a dense stand.
    const choices=available ? [] : null;
    for (const ti of this.treesNear(pos.x, pos.z, range + 12)) {
      if (this.closed && this.closed.has(ti)) continue;               // fenced off by a tree crew (Phase 5)
      const n = this.local[this.trees[ti].t].length;
      for (let si = 0; si < n; si++) {
        const s = this.site(ti, si); if (!s || s.r < minR || (exclude && exclude === s.id)) continue;
        const p = kind === 'top' ? s.top : s.bottom, d = p.distanceTo(pos); if (d > range) continue;
        const ang = Math.atan2(-(p.x - pos.x), -(p.z - pos.z)) - heading, cosA = Math.cos(ang);
        const sc = d * (1.25 - 0.75 * cosA) + (d < 2 ? 6 : 0);
        if (sc>=bs) continue;
        if (!choices) { bs=sc; best=s; continue; }
        let i=choices.length;
        while(i && choices[i-1].score>sc) i--;
        choices.splice(i,0,{site:s,score:sc});
        if(choices.length>=8) {
          choices.length=8;
          bs=choices[7].score;
        }
      }
    }
    if(choices) for(const c of choices) if(available(c.site)) return c.site;
    return best;
  }
  // sites of the same tree (for climbing or hopping between branches)
  siblings(site) { const n = this.local[this.trees[site.tree].t].length, out = []; for (let i = 0; i < n; i++) { const s = this.site(site.tree, i); if (s && s.id !== site.id) out.push(s); } return out; }
}

// Tree hollows on big old eucalypts (cockatoo nesting). Hollows aren't in the tree models, so they are placed on the
// real trunk surface (measured radius) at 6–11 m, seeded, and drawn as dark openings. Each one is a perch site at the
// lip of the entrance, facing into the trunk.
export function makeHollows(bi, scene, centre, R, seed, max = 12, opts = {}) {
  let s = (seed % 2147483646) + 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = [], grp = new THREE.Group(); grp.name = 'hollows';
  const mat = new THREE.MeshBasicMaterial({ color: 0x0d0906 }), rim = new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 1 });
  const geo = new THREE.CircleGeometry(0.1, 16), rg = new THREE.RingGeometry(0.1, 0.13, 16);
  // opts.types: tree models that can hold hollows (default the big gums 0 and 4); opts.first: trees to use first; opts.gap: spacing
  const types = opts.types || [0, 4], minS = opts.minS ?? 0.95, gap = opts.gap ?? 25;
  const cand = bi.treesNear(centre.x, centre.z, R).filter(ti => { const t = bi.trees[ti]; return types.includes(t.t) && t.s >= minS; }).sort(() => rnd() - 0.5);
  for (const f of (opts.first || []).slice().reverse()) { const i = cand.indexOf(f); if (i >= 0) cand.splice(i, 1); cand.unshift(f); }
  for (const ti of cand) {
    if (out.length >= max) break; const t = bi.trees[ti];
    if (out.some(h => Math.hypot(h.top.x - t.x, h.top.z - t.z) < gap)) continue;
    const [h0, h1] = opts.h || [6, 11], h = Math.min(h1, Math.max(h0, 0.42 * 27 * t.s * (0.8 + 0.3 * rnd()) * (h1 / 11))), ang = rnd() * Math.PI * 2, r = bi.trunkR(t, h);
    const out_ = new V(Math.sin(ang), 0, Math.cos(ang)), c = new V(t.x + out_.x * (r + 0.01), t.y + h, t.z + out_.z * (r + 0.01));
    const m = new THREE.Mesh(geo, mat); m.position.copy(c); m.lookAt(c.clone().add(out_)); m.scale.set(0.9, 1.5, 1); grp.add(m);
    const ri = new THREE.Mesh(rg, rim); ri.position.copy(c).addScaledVector(out_, 0.002); ri.lookAt(c.clone().add(out_)); ri.scale.set(0.9, 1.5, 1); grp.add(ri);
    const lip = c.clone().addScaledVector(out_, 0.07); lip.y -= 0.17;
    out.push({ id: 'hollow:' + out.length, hollow: true, tree: ti, type: t.t, top: lip, bottom: lip.clone(), entrance: c, dir: new V(-out_.z, 0, out_.x), r: 0.05,
      yaw: Math.atan2(out_.x, out_.z), height: h, found: false });
  }
  scene.add(grp);
  return { list: out, group: grp, dispose() { scene.remove(grp); geo.dispose(); rg.dispose(); mat.dispose(); rim.dispose(); } };
}
