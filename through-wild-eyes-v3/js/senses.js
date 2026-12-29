// Senses: simplified, and labelled as game visualisations, not claims about animal perception.
//   flying-fox "Sniff the air": flying-foxes find flowering and fruiting trees by smell and sight. Trees with food
//     within 350 m are revealed and their scent glow brightens for a few seconds.
//   cockatoo "Look around": cockatoos have keen eyesight. Food patches, drinking spots and other cockatoos ahead
//     (within 150 m, a wide field of view) are marked, and nearby people are flagged.
//   duck "Look around": water plants, lawns and drinking spots ahead (within 120 m), other ducks, and people and
//     dogs near the water are marked.
//   ibis "Look around": soft lawns to probe, shallows, bins, picnic scraps, sticks and water ahead (within 120 m),
//     other ibis, and people and dogs are marked.
//   kookaburra "Watch": kookaburras hunt by sight from a perch. Active prey within 30 m (more from higher up) gets a
//     gold ring; the family, the neighbour, nest hollows and people and dogs are marked.
// Passive senses discover food that is very close (bat 60 m, cockatoo 25 m, duck 20 m, ibis 18 m) without pressing anything.
export const SENSE = {
  flyingfox: { label: 'Sniff', name: 'Sniff the air', range: 350, passive: 60, kinds: ['blossom', 'fig'], fov: Math.PI * 2,
    note: 'Flying-foxes find flowering and fruiting trees by smell and sight. The glow is a game visualisation.' },
  cockatoo: { label: 'Look', name: 'Look around', range: 150, passive: 25, kinds: ['lawn', 'gumnut', 'water', 'scraps'], fov: Math.PI * 1.35,
    note: 'Cockatoos spot food and danger by sight. The markers are a game visualisation.' },
  duck: { label: 'Look', name: 'Look around', range: 120, passive: 20, kinds: ['weed', 'lawn', 'water'], fov: Math.PI * 1.6,
    note: 'Ducks watch the water and the banks for food and danger. The markers are a game visualisation.' },
  waterdragon: { label: 'Look', name: 'Look around', range: 60, passive: 12, kinds: ['insects', 'yabbies'], fov: Math.PI * 1.6,
    note: 'Water dragons hunt by sight and watch for movement. The markers are a game visualisation.' },
  possum: { label: 'Sniff', name: 'Sniff the air', range: 70, passive: 14, kinds: ['leaves', 'blossom', 'fig', 'bin'], fov: Math.PI * 2,
    note: 'Possums find food and dens by smell, and read the scent marks of other possums. The markers are a game visualisation.' },
  kookaburra: { label: 'Watch', name: 'Watch for prey', range: 30, passive: 15, kinds: ['water'], fov: Math.PI * 2,
    note: 'Kookaburras hunt by sight, watching the ground for movement from a perch. The rings and markers are a game visualisation.' },
  ibis: { label: 'Look', name: 'Look around', range: 120, passive: 18, kinds: ['grubs', 'shallows', 'scraps', 'bin', 'sticks', 'water'], fov: Math.PI * 1.5,
    note: 'Ibis find food mostly by probing and feel, and watch for people and dogs. The markers are a game visualisation.' },
};
// returns marker points [{x,y,z,label,kind}] and marks the food found
export function sense(g, mult = 1) {
  const a = g.animal, S = SENSE[a.species.id], range = S.range * mult, pts = [], fwd = { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) };
  const inView = (x, z) => { if (S.fov >= Math.PI * 2) return true; const dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz) || 1; return (dx * fwd.x + dz * fwd.z) / d > Math.cos(S.fov / 2); };
  for (const n of g.res.nodes) {
    if (!S.kinds.includes(n.kind) || n.uses <= 0) continue; const d = Math.hypot(n.x - a.pos.x, n.z - a.pos.z); if (d > range || !inView(n.x, n.z)) continue;
    n.found = true; pts.push({ x: n.x, y: n.kind === 'blossom' || n.kind === 'fig' ? n.y + n.r * 0.4 : n.y + 0.3, z: n.z, kind: n.kind, label: n.kind === 'water' ? 'Water' : n.kind === 'weed' ? 'Water plants' : n.kind === 'lawn' ? 'Seeds' : n.kind === 'gumnut' ? 'Gum nuts' : n.kind === 'fig' ? 'Figs' : n.kind === 'scraps' ? 'Scraps' : n.kind === 'grubs' ? 'Soft soil' : n.kind === 'shallows' ? 'Shallows' : n.kind === 'bin' ? 'Bin' : n.kind === 'sticks' ? 'Sticks' : n.kind === 'leaves' ? 'Leaves' : n.kind === 'insects' ? 'Insects' : n.kind === 'yabbies' ? 'Yabbies' : 'Blossom' });
  }
  if (a.species.id === 'waterdragon') {                              // other dragons, sunny basking spots on the bank, dogs and people
    for (const b of g.dragons?.list || []) if (b.pos.distanceTo(a.pos) < range) pts.push({ x: b.pos.x, y: b.pos.y + 0.3, z: b.pos.z, kind: 'flock', label: b.brain.male ? 'Water dragon (male)' : 'Water dragon' });
    for (const p of g.dragons?.spots || []) if (Math.hypot(p.x - a.pos.x, p.z - a.pos.z) < range && g.dragonSun?.(p.x, p.z)) pts.push({ x: p.x, y: g.env.floor(p.x, p.z) + 0.6, z: p.z, kind: 'hollow', label: 'Sunny spot' });
    for (const t of g.eco?.threats || []) { if (t.kind !== 'dog' && t.kind !== 'person') continue; if (Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < 60) pts.push({ x: t.x, y: t.y + 1.2, z: t.z, kind: 'threat', label: t.kind === 'dog' ? 'Dog' : 'Person' }); }
  }
  if (a.species.id === 'kookaburra') {                               // prey (marked with rings), the family, the neighbour, nest hollows, people and dogs
    const h = a.pos.y - g.env.floor(a.pos.x, a.pos.z), R = Math.min(38, range + h * 1.2);
    for (const p of g.prey?.revealAll(a.pos, R) || []) pts.push({ x: p.x, y: p.y + 0.25, z: p.z, kind: 'food', label: p.kind === 'skink' ? 'Skink' : p.kind === 'worm' ? 'Worm' : p.kind === 'beetle' ? 'Beetle' : 'Grasshopper' });
    const K = g.kookas; if (K) { for (const b of K.list) if (b.pos.distanceTo(a.pos) < 160) pts.push({ x: b.pos.x, y: b.pos.y + 0.35, z: b.pos.z, kind: 'flock', label: b.brain.role === 'helper' ? 'Family (helper)' : b.brain.role === 'father' ? 'Family (father)' : 'Family (mother)' });
      if (K.intruding) pts.push({ x: K.rival.pos.x, y: K.rival.pos.y + 0.4, z: K.rival.pos.z, kind: 'threat', label: 'Intruder' });
      for (const n of K.nests.list) if (n.top.distanceTo(a.pos) < 140) pts.push({ x: n.entrance.x, y: n.entrance.y + 0.3, z: n.entrance.z, kind: 'hollow', label: n === K.nest ? 'Your nest' : n.inspected ? (n.quality === 'good' ? 'Good hollow' : 'Unsuitable hollow') : n.kind === 'termite' ? 'Termite nest' : 'Hollow' }); }
    for (const t of g.eco?.threats || []) { if (t.kind !== 'dog' && t.kind !== 'person' && t.kind !== 'crowd') continue; if (Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < 80) pts.push({ x: t.x, y: t.y + 1.2, z: t.z, kind: 'threat', label: t.kind === 'dog' ? 'Dog' : t.kind === 'crowd' ? 'Picnic' : 'Person' }); }
  }
  if (a.species.id === 'possum') {                                   // dens (free or taken), neighbours and their scent-marked patches
    for (const d of g.env.dens || []) { if (d.top.distanceTo(a.pos) > range) continue; d.found = true; pts.push({ x: d.entrance.x, y: d.entrance.y + 0.3, z: d.entrance.z, kind: d.occupied ? 'threat' : 'hollow', label: d.occupied ? 'Taken hollow' : 'Free hollow' }); }
    for (const b of g.possums?.list || []) { const t = g.possums.territory(b), d = Math.hypot(t.x - a.pos.x, t.z - a.pos.z);
      if (d < range) pts.push({ x: t.x, y: g.env.H(t.x, t.z) + 2.5, z: t.z, kind: 'threat', label: 'Scent marks: a neighbour’s patch' });
      if (!b.denned && b.pos.distanceTo(a.pos) < range) pts.push({ x: b.pos.x, y: b.pos.y + 0.4, z: b.pos.z, kind: 'flock', label: 'Possum' }); }
  }
  if (a.species.id === 'cockatoo' || a.species.id === 'duck' || a.species.id === 'ibis') {
    const id = a.species.id, mates = id === 'duck' ? g.ducks?.birds || [] : id === 'ibis' ? g.ibises?.birds || [] : g.flock.birds, name = id === 'duck' ? 'Duck' : id === 'ibis' ? 'Ibis' : 'Cockatoo';
    for (const b of mates) { const d = b.pos.distanceTo(a.pos); if (d < 220 && inView(b.pos.x, b.pos.z)) pts.push({ x: b.pos.x, y: b.pos.y + 0.4, z: b.pos.z, kind: 'flock', label: name }); }
    for (const p of g.life.people) { if (!p.m.visible) continue; const d = Math.hypot(p.pos.x - a.pos.x, p.pos.z - a.pos.z); if (d < 40) pts.push({ x: p.pos.x, y: p.pos.y + 2, z: p.pos.z, kind: 'threat', label: 'Person' }); }
    // Phase 5: dogs, picnics and tree crews (seen from further away: they matter more)
    const LB = { dog: 'Dog', crowd: 'Picnic', crew: 'Tree crew' };
    for (const t of g.eco?.threats || []) { if (!LB[t.kind]) continue; const d = Math.hypot(t.x - a.pos.x, t.z - a.pos.z); if (d < 120) pts.push({ x: t.x, y: t.y + (t.kind === 'crew' ? 4 : 1.2), z: t.z, kind: 'threat', label: LB[t.kind] }); }
  } else if (a.species.id !== 'kookaburra') g.res.glowBoost = 1;
  return pts.sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z)).slice(0, 14);
}
