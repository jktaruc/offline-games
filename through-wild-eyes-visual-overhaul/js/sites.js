import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
export { BranchIndex } from '../../shared/ronin-parramatta/sites.js';
const V = THREE.Vector3;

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
