// Senses: simplified, and labelled as game visualisations, not claims about animal perception.
//   flying-fox "Sniff the air": flying-foxes find flowering and fruiting trees by smell and sight. Trees with food
//     within 350 m are revealed and their scent glow brightens for a few seconds.
//   cockatoo "Look around": cockatoos have keen eyesight. Food patches, drinking spots and other cockatoos ahead
//     (within 150 m, a wide field of view) are marked, and nearby people are flagged.
//   duck "Look around": water plants, lawns and drinking spots ahead (within 120 m), other ducks, and people and
//     dogs near the water are marked.
//   ibis "Look around": soft lawns to probe, shallows, bins, picnic scraps, sticks and water ahead (within 120 m),
//     other ibis, and people and dogs are marked.
// Passive senses discover food that is very close (bat 60 m, cockatoo 25 m, duck 20 m, ibis 18 m) without pressing anything.
export const SENSE = {
  flyingfox: { label: 'Sniff', name: 'Sniff the air', range: 350, passive: 60, kinds: ['blossom', 'fig'], fov: Math.PI * 2,
    note: 'Flying-foxes find flowering and fruiting trees by smell and sight. The glow is a game visualisation.' },
  cockatoo: { label: 'Look', name: 'Look around', range: 150, passive: 25, kinds: ['lawn', 'gumnut', 'water', 'scraps'], fov: Math.PI * 1.35,
    note: 'Cockatoos spot food and danger by sight. The markers are a game visualisation.' },
  duck: { label: 'Look', name: 'Look around', range: 120, passive: 20, kinds: ['weed', 'lawn', 'water'], fov: Math.PI * 1.6,
    note: 'Ducks watch the water and the banks for food and danger. The markers are a game visualisation.' },
  ibis: { label: 'Look', name: 'Look around', range: 120, passive: 18, kinds: ['grubs', 'shallows', 'scraps', 'bin', 'sticks', 'water'], fov: Math.PI * 1.5,
    note: 'Ibis find food mostly by probing and feel, and watch for people and dogs. The markers are a game visualisation.' },
};
// returns marker points [{x,y,z,label,kind}] and marks the food found
export function sense(g, mult = 1) {
  const a = g.animal, S = SENSE[a.species.id], range = S.range * mult, pts = [], fwd = { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) };
  const inView = (x, z) => { if (S.fov >= Math.PI * 2) return true; const dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz) || 1; return (dx * fwd.x + dz * fwd.z) / d > Math.cos(S.fov / 2); };
  for (const n of g.res.nodes) {
    if (!S.kinds.includes(n.kind) || n.uses <= 0) continue; const d = Math.hypot(n.x - a.pos.x, n.z - a.pos.z); if (d > range || !inView(n.x, n.z)) continue;
    n.found = true; pts.push({ x: n.x, y: n.kind === 'blossom' || n.kind === 'fig' ? n.y + n.r * 0.4 : n.y + 0.3, z: n.z, kind: n.kind, label: n.kind === 'water' ? 'Water' : n.kind === 'weed' ? 'Water plants' : n.kind === 'lawn' ? 'Seeds' : n.kind === 'gumnut' ? 'Gum nuts' : n.kind === 'fig' ? 'Figs' : n.kind === 'scraps' ? 'Scraps' : n.kind === 'grubs' ? 'Soft soil' : n.kind === 'shallows' ? 'Shallows' : n.kind === 'bin' ? 'Bin' : n.kind === 'sticks' ? 'Sticks' : 'Blossom' });
  }
  if (a.species.id === 'cockatoo' || a.species.id === 'duck' || a.species.id === 'ibis') {
    const id = a.species.id, mates = id === 'duck' ? g.ducks?.birds || [] : id === 'ibis' ? g.ibises?.birds || [] : g.flock.birds, name = id === 'duck' ? 'Duck' : id === 'ibis' ? 'Ibis' : 'Cockatoo';
    for (const b of mates) { const d = b.pos.distanceTo(a.pos); if (d < 220 && inView(b.pos.x, b.pos.z)) pts.push({ x: b.pos.x, y: b.pos.y + 0.4, z: b.pos.z, kind: 'flock', label: name }); }
    for (const p of g.life.people) { if (!p.m.visible) continue; const d = Math.hypot(p.pos.x - a.pos.x, p.pos.z - a.pos.z); if (d < 40) pts.push({ x: p.pos.x, y: p.pos.y + 2, z: p.pos.z, kind: 'threat', label: 'Person' }); }
    // Phase 5: dogs, picnics and tree crews (seen from further away: they matter more)
    const LB = { dog: 'Dog', crowd: 'Picnic', crew: 'Tree crew' };
    for (const t of g.eco?.threats || []) { if (!LB[t.kind]) continue; const d = Math.hypot(t.x - a.pos.x, t.z - a.pos.z); if (d < 120) pts.push({ x: t.x, y: t.y + (t.kind === 'crew' ? 4 : 1.2), z: t.z, kind: 'threat', label: LB[t.kind] }); }
  } else g.res.glowBoost = 1;
  return pts.sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z)).slice(0, 14);
}
