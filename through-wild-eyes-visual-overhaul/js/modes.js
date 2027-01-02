import {steward,pathfinder,updateMission} from './wild-career.js?v=4c9ac3773d';
// Phase 8 modes, built on the systems the species already use (movement, food, stories, objectives, field notes).
//   ChallengeRun  a run with clear bronze, silver and gold criteria, shown before the start: a course (checkpoints,
//                 timed), a count (how many in the time) or a hold (how long a good state is kept). Used by:
//   CAREER        Wildlife Career: two mastery challenges per species (after the brief's examples: cockatoo aerial
//                 agility, flying-fox night foraging, duck river exploration, possum canopy navigation, water dragon
//                 habitat survival).
//   dailyDef      Daily Challenge: one scenario per local calendar day, the same on every device, from a seed made of
//                 the date: the species, the task, its targets, time of day and weather. Records stay on the device.
//   JourneyRun    Scenic Journey: a guided route with captions, the cinematic camera and almost no interface. Flyers
//                 and the duck can hand the controls to an autopilot.
//   Discovery     an educational journal (habitats, behaviours, plants, ecological relationships, conservation, real
//                 landmarks), found by visiting places, watching animals and doing things. Every entry cites its source.
//                 Landmarks are described, never named, so players who know the place recognise it themselves.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { RingRun } from './companions.js?v=4c9ac3773d';
import { waterNear } from './ducks.js?v=4c9ac3773d';
import { CAMP } from './ambient.js?v=4c9ac3773d';
import { NOTES } from './progress.js?v=4c9ac3773d';
import { PLACE_NAMES } from './places.js?v=4c9ac3773d';

const V = THREE.Vector3, GOLD = 0xffc928, GREEN = 0x7ee08a;
export const MEDALS = ['Bronze', 'Silver', 'Gold'];
export const medalOf = (def, s) => { if (s === null || s === undefined) return ''; for (let k = 2; k >= 0; k--) if (def.better === 'low' ? s <= def.tiers[k] : s >= def.tiers[k]) return MEDALS[k]; return ''; };
export const criteria = def => MEDALS.map((m, k) => def.better === 'low' ? `${m}: ${def.tiers[k]} s or faster` : def.kind === 'hold' ? `${m}: ${def.tiers[k]} s ${def.unit}` : `${m}: ${def.tiers[k]} ${def.unit}`);
export const scoreText = (def, s) => s === null || s === undefined ? '–' : def.better === 'low' ? `${s} s` : def.kind === 'hold' ? `${s} s ${def.unit}` : `${s} ${def.unit}`;
const rng = s => { let x = (Math.abs(Math.floor(s)) % 2147483646) + 1; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
export const hashStr = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const clockH = (g, h) => typeof h === 'function' ? h(g) : h;

/* ------------------------------------------------------------------ world helpers */
const sitesOf = (env, ti, kind, minH, minR) => env.branches.siblings({ tree: ti, id: -1 }).filter(s => s.height > minH && s.r >= minR && !s.hollow);
// a chain of n branches in different trees, each `gap` metres on from the last, turning gently
export function perchChain(env, from, n, gap, kind = 'top', seed = 1) {
  const r = rng(seed), out = []; const used = new Set(); let p = { x: from.x, z: from.z }, dir = r() * 6.28;
  for (let i = 0; i < n; i++) {
    let best = null, bs = 1e9;
    for (const ti of env.branches.treesNear(p.x, p.z, gap[1] + 5)) {
      if (used.has(ti) || env.branches.closed?.has(ti)) continue; const t = env.trees[ti], d = Math.hypot(t.x - p.x, t.z - p.z); if (d < gap[0] || d > gap[1]) continue;
      const L = sitesOf(env, ti, kind, kind === 'bottom' ? 3 : 4, kind === 'bottom' ? 0.012 : 0.02); if (!L.length) continue;
      const a = Math.atan2(t.z - p.z, t.x - p.x), turn = Math.abs(Math.atan2(Math.sin(a - dir), Math.cos(a - dir))), sc = turn * 8 + Math.abs(d - (gap[0] + gap[1]) / 2) * 0.3 + r() * 6;
      if (sc < bs) { bs = sc; best = { ti, L, a }; }
    }
    if (!best) break; used.add(best.ti); out.push(best.L[Math.floor(r() * best.L.length)]); p = { x: env.trees[best.ti].x, z: env.trees[best.ti].z }; dir = best.a + (r() - 0.5) * 1.6;
  }
  return out;
}
// Phase 9: a chain of trees chosen from tree positions alone (the same at every graphics preset, unlike branch sites,
// which come from each preset's tree models), for the Daily Challenge
export function treeChain(env, from, n, gap, seed = 1) {
  const r = rng(seed), out = [], used = new Set(); let p = { x: from.x, z: from.z }, dir = r() * 6.28;
  for (let i = 0; i < n; i++) {
    let best = null, bs = 1e9; const near = env.branches.treesNear(p.x, p.z, gap[1] + 5).slice().sort((u, v) => u - v);
    for (const ti of near) { if (used.has(ti)) continue; const t = env.trees[ti], d = Math.hypot(t.x - p.x, t.z - p.z); if (d < gap[0] || d > gap[1] || (t.s ?? 1) < 0.7) continue;
      const a = Math.atan2(t.z - p.z, t.x - p.x), turn = Math.abs(Math.atan2(Math.sin(a - dir), Math.cos(a - dir))), sc = turn * 8 + Math.abs(d - (gap[0] + gap[1]) / 2) * 0.3 + r() * 6; if (sc < bs) { bs = sc; best = { ti, a }; } }
    if (!best) break; used.add(best.ti); out.push(best.ti); p = { x: env.trees[best.ti].x, z: env.trees[best.ti].z }; dir = best.a + (r() - 0.5) * 1.6;
  }
  return out;
}
// open water along the river from the bank point nearest `from`, about `step` metres apart
// points on swimmable water along one bank of the river, about `step` apart. The river outline leaves the park and
// comes back on the far bank, so a chain stops at a gap (a point more than 2.2 steps from the last); if that leaves it
// short, the other direction is tried and the longer chain kept.
export function riverChain(g, from, n, step, dir = 1) {
  const ring = g.W.data.F.river[0]; let i0 = 0, bd = 1e9; ring.forEach(([x, z], k) => { const d = Math.hypot(x - from.x, z - from.z); if (d < bd) { bd = d; i0 = k; } });
  const walk = dir => { const out = []; let acc = 0, i = i0, last = ring[i], prev = from;
    for (let k = 0; k < ring.length && out.length < n; k++) {
      i = (i + dir + ring.length) % ring.length; const p = ring[i]; acc += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; if (!g.W.inPark(p[0], p[1])) { if (out.length) break; continue; } if (acc < step) continue;
      const w = waterNear(g.env, p[0], p[1], 18); if (!w) continue;
      const gap = Math.hypot(w.x - prev.x, w.z - prev.z); if (gap > step * 2.2 + (out.length ? 0 : 30)) break;
      if ((!out.length || gap > step * 0.6) && Math.hypot(w.x - from.x, w.z - from.z) > step * 0.5) { out.push(new V(w.x, g.env.waterLevel, w.z)); prev = w; acc = 0; }
    }
    return out; };
  const a = walk(dir); if (a.length >= n) return a; const b = walk(-dir); return b.length > a.length ? b : a;
}
const pathLen = (from, pts) => { let L = 0, p = from; for (const q of pts) { L += Math.hypot(q.x - p.x, q.z - p.z); p = q; } return L; };
const beacon = (h = 16) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, h, 10, 1, true), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.4, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.position.y = h / 2; m.userData.base = 0.4; return m; };
const ringM = (R = 0.8) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 6, 32), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.9, fog: false })); m.rotation.x = Math.PI / 2; m.userData.base = 0.9; return m; };

/* ------------------------------------------------------------------ the challenge runner */
export class ChallengeRun {
  constructor(g, def) { Object.assign(this, { g, def, t: 0, cps: [], value: 0, held: 0, result: null, count: {}, extra: [], group: new THREE.Group() }); this.group.name = 'challenge'; g.scene.add(this.group); }
  start() {
    const g = this.g, d = this.def; d.setup?.(g, this); this.t0 = g.t;
    this.cps = (d.course?.(g, this) || []).filter(Boolean); for (const c of this.cps) this.marker(c);
    this.base = d.base ? d.base(g, this) : 0; this.refresh();
    if (d.daily && d.kind === 'course') d.limit = Math.max(d.limit || 0, d.tiers[0] + 60);   // a daily course always leaves time for bronze
  }
  marker(c) {
    if (c.type === 'ring' || c.type === 'flag' && !c.p) return;
    const p = c.p || c.site?.top; if (!p) return; c.p ||= p.clone();
    const grp = new THREE.Group(); grp.position.set(p.x, p.y ?? this.g.env.floor(p.x, p.z), p.z); grp.add(beacon(c.type === 'perch' ? 6 : 14)); grp.add(ringM(c.type === 'perch' ? 0.35 : c.type === 'sector' ? 4 : Math.min(3, (c.r || 2) * 0.5)));
    this.group.add(grp); c.m = grp;
  }
  cur() { return this.cps.find(c => !c.done); }
  refresh() { const cur = this.cur(); for (const c of this.cps) { if (!c.m) continue; c.m.visible = !c.done; const on = this.def.any || c === cur; c.m.traverse(o => { if (o.material) o.material.opacity = (o.userData.base || 0.5) * (on ? 1 : 0.3); }); } }
  reached(c, a, prev, st0) {
    const g = this.g, st = a.state, d2 = c.p ? Math.hypot(a.pos.x - c.p.x, a.pos.z - c.p.z) : 0;
    switch (c.type) {
      case 'ring': { const s0 = c.n.dot(new V().subVectors(prev, c.c)), s1 = c.n.dot(new V().subVectors(a.pos, c.c)); return Math.sign(s0) !== Math.sign(s1) && a.pos.distanceTo(c.c) < (c.r || 2.8); }
      case 'perch': return (st === 'perch' || st === 'hang') && !!a.site && (c.site ? a.site.id === c.site.id : a.site.tree === c.tree);
      case 'perchAny': return (st === 'perch' || st === 'hang') && !!a.site;
      case 'water': return st === 'swim' && d2 < (c.r || 7);
      case 'waterLand': return st === 'swim' && (st0 === 'approach' || st0 === 'fly') && d2 < (c.r || 10);
      case 'zone': return d2 < c.r && (!c.states || c.states.includes(st));
      case 'sector': return st === 'perch' && g.kookas.sectorOf(a.pos.x, a.pos.z) === c.sector;
      case 'flag': return !!c.test(g, this);
    }
    return false;
  }
  update(dt, a, prev, st0) {
    if (this.result) return null; const d = this.def, g = this.g; this.t += dt; d.tick?.(g, this, dt); let ev = null;
    if (d.kind==='mission') return updateMission(this,dt,st0);
    if (d.kind === 'course') {
      for (const c of d.any ? this.cps.filter(x => !x.done) : [this.cur()].filter(Boolean)) if (this.reached(c, a, prev, st0)) { c.done = true; if (c.ring) c.ring.material.color.set(GREEN); ev = 'cp'; }
      if (ev) this.refresh();
      if (this.cps.length && this.cps.every(c => c.done)) return this.finish(+(this.t + (d.penalty ? d.penalty(g, this) : 0)).toFixed(1));   // (a penalty adds seconds, e.g. for touching the ground)
      if (d.limit && this.t >= d.limit) return this.finish(null, 'Time’s up');
    } else {
      if (d.kind === 'count') this.value = Math.max(0, Math.round(d.count(g, this) - this.base));
      if (d.kind === 'hold' && d.hold(g, this)) this.held += dt;
      if (this.t >= d.limit) return this.finish(d.kind === 'hold' ? Math.round(this.held) : this.value);
    }
    const f = d.fail?.(g, this); if (f) return this.finish(null, f);
    return ev;
  }
  finish(score, failed = null) { this.result = { score, medal: failed ? '' : medalOf(this.def, score), failed, time: +this.t.toFixed(1) }; this.dispose(); return 'done'; }
  dispose() { this.mission?.dispose?.(); this.g.scene.remove(this.group); for (const o of this.extra) o.dispose?.(); this.extra = []; this.def.cleanup?.(this.g, this); }
  target() {
    if (this.mission) return this.mission.target();
    if (this.def.target) return this.def.target(this.g, this); const a = this.g.animal, L = this.cps.filter(c => !c.done && (c.p || c.dyn));
    const c = this.def.any ? L.sort((u, v) => Math.hypot(u.p.x - a.pos.x, u.p.z - a.pos.z) - Math.hypot(v.p.x - a.pos.x, v.p.z - a.pos.z))[0] : this.cur();
    const p = c?.dyn ? c.dyn(this.g) : c?.p; return p ? { x: p.x, y: p.y, z: p.z } : null;
  }
  text() {
    const d = this.def, left = Math.max(0, Math.ceil((d.limit || 0) - this.t));
    if (this.mission) return this.mission.text()+' · '+Math.min(left,Math.ceil((this.mission.night??99)*60))+' s left';
    if (d.kind === 'course') { const pen = d.penalty ? d.penalty(this.g, this) : 0; return `${this.cps.filter(c => c.done).length} of ${this.cps.length}${this.cur()?.label ? ` · next: ${this.cur().label}` : ''} · ${Math.floor(this.t)} s${pen ? ` + ${pen} s` : ''}${d.limit ? ` (limit ${d.limit} s)` : ''}`; }
    if (d.kind === 'count') return `${this.value} ${d.unit} · ${left} s left`;
    return `${Math.floor(this.held)} s ${d.unit} · ${left} s left`;
  }
}

/* ------------------------------------------------------------------ Wildlife Career */
const placeAt = (g, x, z, h = 12) => g.placeAtStart(g.animal, { x, z, h });
const stat = k => g => g.rec().stats[k] || 0;
const nearestFood = (kinds, sp) => g => g.res.nodes.filter(n => kinds.includes(n.kind) && n.uses > 0).sort((u, v) => Math.hypot(u.x - g.animal.pos.x, u.z - g.animal.pos.z) - Math.hypot(v.x - g.animal.pos.x, v.z - g.animal.pos.z))[0] || null;
export const CAREER = {
  cockatoo: [
    { id: 'sc_agility', title: 'Aerial agility', blurb: 'Fly through eight rings weaving between the trees, then land on any branch.', kind: 'course', better: 'low', tiers: [60, 40, 28], h: 8,
      setup: g => { g.flock.reset({ x: 290, z: 236 }); placeAt(g, 300, 244, 12); },
      course: (g, run) => { const a = g.animal, R = new RingRun(g.env, g.scene, a.pos, a.yaw, 8); run.extra.push({ dispose: () => g.scene.remove(R.g) }); return [...R.rings.map(r => ({ type: 'ring', c: r.c, n: r.n, r: 2.8, ring: r.m, p: r.c, label: 'ring' })), { type: 'perchAny', label: 'land on a branch' }]; } },
    { id: 'sc_perch', title: 'Perch precision', blurb: 'Land on five marked branches, each in a different tree.', kind: 'course', better: 'low', tiers: [80, 55, 36], h: 9,
      setup: g => { g.flock.reset({ x: 290, z: 236 }); placeAt(g, 300, 244, 12); }, course: g => perchChain(g.env, g.animal.pos, 5, [14, 38], 'top', 11).map(s => ({ type: 'perch', site: s, label: 'the marked branch' })) },
    steward,
  ],
  flyingfox: [
    { id: 'ff_forage', title: 'Night foraging', blurb: 'Feed at flowering gums, carrying pollen from tree to tree. Each tree pollinated counts.', kind: 'count', better: 'high', tiers: [2, 4, 6], unit: 'trees pollinated', limit: 240, h: g => g.clock.sunset + 0.3, scale: 60,
      setup: g => { g.placeAtStart(g.animal); g.lastBlossomTree = null; }, base: stat('pollinated'), count: stat('pollinated'), target: g => g.res.nearest(g.animal.pos,'flyingfox',n => n.kind==='blossom' && n.tree!==g.lastBlossomTree && !n.dormant && !g.eco.closed.has(n.tree)) },
    { id: 'ff_return', title: 'Dawn return', blurb: 'Far from the camp, with dawn close: skim the river for a drink, then hang in the camp.', kind: 'course', better: 'low', tiers: [340, 230, 160], h: g => g.clock.sunrise - 1.4,
      setup: g => { const s = g.env.branches.nearest(new V(110, g.env.H(110, 165) + 10, 165), 0, 60, 'bottom', 0.012); if (s) g.animal.placeOnSite(s); },
      course: g => { const d0 = g.rec().stats.drinks || 0, rp = g.riverPoint(); return [{ type: 'flag', label: 'a drink from the river', test: g => (g.rec().stats.drinks || 0) > d0, p: rp ? new V(rp.x, g.env.waterLevel, rp.z) : null }, { type: 'zone', label: 'hang in the camp', r: CAMP.r, states: ['hang'], p: new V(CAMP.x, g.env.H(CAMP.x, CAMP.z), CAMP.z) }]; } },
    pathfinder,
  ],
  duck: [
    { id: 'dk_river', title: 'River exploration', blurb: 'Follow the river past five markers. Swim, or fly and land, but pass each marker on the water.', kind: 'course', better: 'low', tiers: [110, 75, 52], h: 7.5,
      setup: g => { g.ducks.reset(g.duckHome); g.placeAtStart(g.animal); }, course: g => riverChain(g, g.animal.pos, 5, 45).map(p => ({ type: 'water', r: 8, p, label: 'the marker on the water' })) },
    { id: 'dk_landing', title: 'Water landings', blurb: 'Land on the water beside four markers along the river.', kind: 'course', better: 'low', tiers: [150, 95, 60], h: 8,
      setup: g => { g.ducks.reset(g.duckHome); g.placeAtStart(g.animal); }, course: g => riverChain(g, g.animal.pos, 4, 85, -1).map(p => ({ type: 'waterLand', r: 12, p, label: 'land by the marker' })) },
  ],
  ibis: [
    { id: 'ib_forage', title: 'Natural forager', blurb: 'Probe the lawns for grubs and wade the shallows for crayfish. Only natural food counts.', kind: 'count', better: 'high', tiers: [3, 5, 7], unit: 'natural feeds', limit: 180, h: 9,
      setup: g => { g.ibises.reset(g.ibisHome); g.placeAtStart(g.animal); }, base: stat('natural'), count: stat('natural'), target: nearestFood(['grubs', 'shallows']) },
    { id: 'ib_sticks', title: 'Nest builder', blurb: 'Carry sticks to the colony tree.', kind: 'count', better: 'high', tiers: [2, 3, 5], unit: 'sticks', limit: 240, h: 10,
      setup: g => { g.ibises.reset(g.ibisHome); g.placeAtStart(g.animal); g.carry = null; g.showStick?.(false); }, base: stat('sticks'), count: stat('sticks'), target: g => g.carry === 'stick' ? g.ibises.roostPos() : nearestFood(['sticks'])(g) },
  ],
  possum: [
    // Phase 9: the canopy near the possum's home is patchy (the biggest group of trees joined by leapable branches is 4 on Medium and 2 on
    // Low), so this is a timed route through marked trees rather than a count of crossings, which could be farmed by leaping back and forth
    { id: 'pm_canopy', title: 'Canopy navigation', blurb: 'Leap the gap into the next tree, then reach two more marked trees as fast as you can. The canopy here is patchy, so you will need the ground between some trees, but each touch of the ground adds 5 seconds.', kind: 'course', better: 'low', tiers: [185, 120, 85], limit: 300, h: g => g.clock.sunset + 0.4,
      setup: g => { g.possums.reset(); g.placeAtStart(g.animal); g.animal.act('leaveden'); }, penalty: (g, run) => 5 * (run.count.ground || 0),
      course: g => { const E = g.env, a = g.animal, c = g.possums.crossing, here = a.site?.tree ?? null, first = c ? (here === c.b ? c.a : c.b) : null, used = new Set([here, first]);
        const ok = t => !E.branches.closed?.has(t) && E.branches.siblings({ tree: t, id: -1 }).some(s => s.r >= 0.02 && s.height > 3);
        const L = []; let from = E.trees[first ?? here]; for (let i = 0; i < 2 && from; i++) { const t = E.branches.treesNear(from.x, from.z, 50).filter(x => !used.has(x) && ok(x) && Math.hypot(E.trees[x].x - from.x, E.trees[x].z - from.z) > 12).sort((u, v) => Math.hypot(E.trees[u].x - from.x, E.trees[u].z - from.z) - Math.hypot(E.trees[v].x - from.x, E.trees[v].z - from.z))[0]; if (t === undefined) break; used.add(t); L.push(t); from = E.trees[t]; }
        const flag = (ti, label) => ({ type: 'flag', label, test: g => g.animal.state === 'perch' && g.animal.site?.tree === ti, p: new V(E.trees[ti].x, E.H(E.trees[ti].x, E.trees[ti].z) + 6, E.trees[ti].z) });
        return [first !== null ? flag(first, 'leap into the next tree') : null, ...L.map((t, i) => flag(t, `marked tree ${i + 2}`))].filter(Boolean); } },
    { id: 'pm_den', title: 'Hollow hunt', blurb: 'Dawn is close. Find a free hollow (not your own) and settle in.', kind: 'course', better: 'low', tiers: [75, 50, 35], h: g => g.clock.sunrise - 0.9,
      setup: g => { g.possums.reset(); g.placeAtStart(g.animal); g.animal.act('leaveden'); }, course: () => [{ type: 'flag', label: 'a free hollow', test: g => g.animal.denned && g.animal.site !== g.possums.playerDen, dyn: g => g.kit.freeDen()?.entrance }] },
  ],
  waterdragon: [
    { id: 'dr_habitat', title: 'Habitat survival', blurb: 'For three minutes, keep warm enough (bask in the sun) but not too hot, and keep out of a dog’s way.', kind: 'hold', better: 'high', tiers: [95, 125, 150], unit: 'in good shape', limit: 180, h: 8.2, scale: 40,
      setup: g => { g.dragons.reset(); g.placeAtStart(g.animal); g.warmth = 30; }, tick: (g, run) => { if (run.t > 50 && !run.dog) { run.dog = true; g.kit.dragonDog(); } },
      hold: g => { const a = g.animal, W = g.warmth, dog = g.eco.threats.some(t => t.kind === 'dog' && Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < 14); return W >= 45 && W <= 88 && !(dog && !(a.state === 'swim' && a.submerged)); },
      target: g => g.warmth < 45 ? g.kit.sunnySpot() : null },
    { id: 'dr_hunt', title: 'Bankside hunter', blurb: 'Snap up insects along the bank and catch yabbies in the shallows.', kind: 'count', better: 'high', tiers: [6, 10, 14], unit: 'catches', limit: 180, h: 10,
      setup: g => { g.dragons.reset(); g.placeAtStart(g.animal); g.warmth = 65; }, base: stat('natural'), count: stat('natural'), target: nearestFood(['insects', 'yabbies']) },
  ],
  kookaburra: [
    { id: 'kb_hunt', title: 'Perch hunter', blurb: 'Watch the ground from your perches and pounce. Every catch counts.', kind: 'count', better: 'high', tiers: [2, 3, 5], unit: 'catches', limit: 180, h: 9.5,
      setup: g => { g.kookas.reset(); g.dropCatch(); g.placeAtStart(g.animal); }, base: stat('catches'), count: stat('catches'), target: g => g.animal.state === 'perch' ? null : g.kit.huntPerch()?.top },
    { id: 'kb_patrol', title: 'Territory patrol', blurb: 'Perch in all six parts of your family’s territory, in any order.', kind: 'course', any: true, better: 'low', tiers: [150, 100, 70], h: 9,
      setup: g => { g.kookas.reset(); g.dropCatch(); g.placeAtStart(g.animal); }, course: g => g.kookas.sectors.map((p, i) => ({ type: 'sector', sector: i, p: new V(p.x, g.env.H(p.x, p.z), p.z), label: 'a part of the territory' })) },
  ],
};
export const careerDef = id => { for (const [sp, L] of Object.entries(CAREER)) for (const d of L) if (d.id === id) return { ...d, species: sp }; return null; };

/* ------------------------------------------------------------------ Daily Challenge */
// travel speeds used to set fair medal times from a course's length (gameplay tuning)
const SPEED = { cockatoo: 10, flyingfox: 6.5, duck: 6, ibis: 7, possum: 2, waterdragon: 1.6, kookaburra: 8 };
const FOOD_OF = { cockatoo: ['lawn', 'gumnut'], flyingfox: ['blossom', 'fig'], duck: ['weed'], ibis: ['grubs', 'shallows'], possum: ['leaves', 'blossom'], waterdragon: ['insects', 'yabbies'] };
const TASKS = { cockatoo: ['route', 'perches', 'storm', 'discover'], flyingfox: ['route', 'perches', 'discover'], duck: ['route', 'river', 'storm', 'discover'], ibis: ['route', 'perches', 'storm', 'discover'],
  possum: ['route', 'storm', 'discover'], waterdragon: ['route', 'river', 'discover'], kookaburra: ['hunt', 'perches', 'storm', 'discover'] };
// a seeded Fisher–Yates shuffle (a random sort comparator gives different orders in different browsers)
const shuffle = (L, r) => { const A = L.slice(); for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; } return A; };
const timeTiers = (L, v, extra) => { const b = L / v; return [Math.round(b * 2.2 + 40 + extra), Math.round(b * 1.6 + 25 + extra * 0.8), Math.round(b * 1.25 + 15 + extra * 0.6)]; };   // set from bot runs: a near-perfect route takes about b + 0.4 extra
const shelteredNow = g => { const a = g.animal, E = g.eco, st = a.state; if (a.denned || (a.state === 'swim' && a.submerged)) return true; return (st === 'perch' || st === 'hang' || st === 'swim') && E.sheltered(a); };
export function dailyDef(key, playable) {
  const r = rng(hashStr('twe-daily:' + key)), sp = playable[Math.floor(r() * playable.length)], tasks = TASKS[sp], task = tasks[Math.floor(r() * tasks.length)], seed = Math.floor(r() * 1e9);
  const d = { id: 'daily:' + key, daily: key, species: sp, task, seed, kind: 'course', better: 'low', tiers: [300, 200, 140], limit: 420 };
  const night = sp === 'flyingfox' || sp === 'possum'; d.h = g => night ? g.clock.sunset + 0.4 : 8 + (seed % 5) * 0.6;
  const home = g => g.placeAtStart(g.animal);
  const ref = g => { const h = g.anchors()[sp]; return new V(h.x, g.env.H(h.x, h.z), h.z); };   // courses are built from the animal's fixed home point, so the targets depend only on the date
  if (task === 'route') Object.assign(d, { title: 'Foraging route', any: true, blurb: 'Feed at the three marked food spots, in any order, as fast as you can.',
    setup: (g, run) => { g.res.place(seed, g.anchors()); home(g); },
    course: (g, run) => { const a = ref(g), slow = SPEED[sp] < 3, R0 = slow ? 15 : 40, R1 = slow ? 170 : 380, rr = rng(seed + 1), L = g.res.nodes.filter(n => FOOD_OF[sp].includes(n.kind) && n.uses > 0 && !n.dormant && Math.hypot(n.x - a.x, n.z - a.z) > R0 && Math.hypot(n.x - a.x, n.z - a.z) < R1).sort((u, v) => u.id < v.id ? -1 : u.id > v.id ? 1 : 0);
      const pick = []; for (const n of shuffle(L, rr)) { if (pick.length >= 3) break; if (pick.every(q => Math.hypot(q.x - n.x, q.z - n.z) > 25)) pick.push(n); }
      pick.forEach(n => { n.found = true; }); d.tiers = timeTiers(pathLen(a, pick), SPEED[sp], 25);
      return pick.map(n => ({ type: 'flag', label: 'a marked food spot', test: (g, run) => g.lastFedNode === n.id && g.lastFedT > run.t0, p: new V(n.x, n.y ?? g.env.H(n.x, n.z), n.z) })); } });
  if (task === 'hunt') Object.assign(d, { title: 'Morning hunt', kind: 'count', better: 'high', tiers: [2, 3, 4], unit: 'catches', limit: 150, blurb: 'Catch as much as you can from your perches before the time runs out.',
    setup: g => { g.kookas.reset(); g.dropCatch(); home(g); }, base: stat('catches'), count: stat('catches'), target: g => g.animal.state === 'perch' ? null : g.kit.huntPerch()?.top });
  if (task === 'perches') Object.assign(d, { title: 'Perch run', needs: true, blurb: 'Land in four marked trees, in order, without running out of energy.',
    setup: g => { home(g); g.animal.energy = 55; }, fail: g => g.animal.energy <= 0.5 ? 'Out of energy' : null,
    course: g => { const E = g.env, o = ref(g), L = treeChain(E, o, 4, [35, 75], seed), P = L.map(ti => new V(E.trees[ti].x, E.H(E.trees[ti].x, E.trees[ti].z) + 7, E.trees[ti].z)); d.tiers = timeTiers(pathLen(o, P), SPEED[sp], 20);
      return L.map((ti, i) => ({ type: 'flag', label: 'a branch in the marked tree', test: g => (g.animal.state === 'perch' || g.animal.state === 'hang') && g.animal.site?.tree === ti, p: P[i] })); } });
  if (task === 'river') Object.assign(d, { title: 'River run', blurb: 'Follow the river past five markers on the water.',
    setup: g => home(g), course: g => { const o = ref(g), L = riverChain(g, o, sp === 'duck' ? 5 : 4, sp === 'duck' ? 40 : 28, seed % 2 ? 1 : -1); d.tiers = timeTiers(pathLen(o, L), sp === 'duck' ? 3 : 1.1, 15); return L.map(p => ({ type: 'water', r: 8, p, label: 'the marker on the water' })); } });
  if (task === 'storm') Object.assign(d, { title: 'Storm warning', tiers: [80, 50, 30], limit: 180, blurb: 'A storm is coming. Get to shelter and stay there for ten seconds.',
    setup: g => { home(g); const a = g.animal; if (a.denned) { const d = a.site, t = g.env.trees[d.tree]; a.placeOnGround(t.x + 14, t.z + 6, 0); } }, tick: (g, run, dt) => { g.eco.forced.storm = Math.min(1, run.t / 45); run.shelT = shelteredNow(g) ? (run.shelT || 0) + dt : 0; }, cleanup: g => { delete g.eco.forced.storm; },
    course: () => [{ type: 'flag', label: 'shelter (stay 10 s)', test: (g, run) => run.shelT >= 10 }],
    target: g => { const a = g.animal, k = a.contact; if (shelteredNow(g)) return null; if (k === 'water') return g.eco.shelterWater(a.pos); if (a.species.canopy) return g.kit.freeDen()?.entrance; const s = g.eco.shelterSite(a.pos, 140, false, k === 'bottom' ? 'bottom' : 'top', 0.02); return s ? (k === 'bottom' ? s.bottom : s.top) : null; } });
  if (task === 'discover') Object.assign(d, { title: 'Explorer', any: true, blurb: 'Visit the three marked places, in any order.',
    setup: (g, run) => { const L = g.landmarks, s = L[seed % L.length]; run.startLm = s; g.placeAtStart(g.animal, { x: s.x + 6, z: s.z + 6, h: 12 }); },
    course: (g, run) => { const o = { x: run.startLm.x + 6, z: run.startLm.z + 6 }, slow = SPEED[sp] < 3, L = g.landmarks.filter(l => l !== run.startLm && Math.hypot(l.x - o.x, l.z - o.z) < (slow ? 320 : 700)).sort((u, v) => Math.hypot(u.x - o.x, u.z - o.z) - Math.hypot(v.x - o.x, v.z - o.z)).slice(0, 3);
      d.tiers = timeTiers(pathLen(o, L), SPEED[sp], 10); return L.map(l => ({ type: 'zone', r: Math.max(12, l.r * 1.3), p: new V(l.x, g.env.H(l.x, l.z), l.z), label: PLACE_NAMES[l.id] || 'a place' })); } });
  return d;
}

/* ------------------------------------------------------------------ Scenic Journey */
const lm = (g, id) => g.landmarks.find(l => l.id === id);
const cap = id => NOTES[id]?.text || '';
const air = (g, x, z, h, caption) => ({ kind: 'air', p: new V(x, g.env.H(x, z) + h, z), r: 12, caption });
const airL = (g, id, h, caption) => { const l = lm(g, id); return l ? air(g, l.x, l.z, h, caption) : null; };
export const JOURNEYS = {
  cockatoo: { id: 'jr_cockatoo', title: 'Morning flight', blurb: 'A loop of the waking park: the lawns, the gates, the gardens, the old house, the grassy bowl and the river bend, and back to a high branch.', h: 6.9, auto: true,
    route: g => { const s = g.env.branches.nearest(new V(300, g.env.H(300, 244) + 14, 244), 0, 50, 'top', 0.02); return [
      air(g, 318, 226, 16, 'First light. Cockatoos roost together in tall trees and set off to feed in the morning.'), air(g, 340, 200, 18, cap('sc_lookout')),
      airL(g, 'george', 24, cap('sc_range')), airL(g, 'macq', 22, cap('sc_diet')), airL(g, 'roses', 20, cap('sc_beak')),
      airL(g, 'ogh', 24, `The big white house on the rise. ${cap('sc_roofs')}`), airL(g, 'stones', 18, cap('sc_hollow')),
      airL(g, 'crescent', 20, 'The grassy bowl, an ancient natural amphitheatre above the river.'), airL(g, 'river', 16, 'The river bend: water to drink, and a corridor of trees along the banks.'),
      s ? { kind: 'perch', site: s, p: s.top.clone(), r: 3, caption: 'Back to a high branch. Time to find breakfast.' } : null].filter(Boolean); } },
  flyingfox: { id: 'jr_flyingfox', title: 'Sunset departure', blurb: 'Leave the camp at dusk with the colony, follow the river and find a flowering gum.', h: g => g.clock.sunset + 0.05, auto: true,
    route: g => { const n = g.res.nodes.filter(x => x.kind === 'blossom' && x.uses > 0).sort((u, v) => Math.abs(Math.hypot(u.x - CAMP.x, u.z - CAMP.z) - 320) - Math.abs(Math.hypot(v.x - CAMP.x, v.z - CAMP.z) - 320))[0];
      const site = n ? g.env.branches.siblings({ tree: n.tree, id: -1 }).find(s => s.r > 0.012 && s.height > 4) : null, rv = riverChain(g, { x: CAMP.x, z: CAMP.z }, 4, 80, 1), rc = ['ff_drink', 'ff_travel', 'ff_calls', 'ff_status'];
      return [air(g, CAMP.x, CAMP.z, 22, cap('ff_flyout')), ...rv.map((p, i) => ({ kind: 'air', p: new V(p.x, g.env.waterLevel + 14, p.z), r: 14, caption: cap(rc[i]) })),
        n ? air(g, n.x, n.z, 26, cap('ff_pollinate')) : null, site ? { kind: 'hang', site, p: site.bottom.clone(), r: 3, caption: 'A gum in flower: nectar and pollen tonight, and pollen carried on to the next tree.' } : null].filter(Boolean); } },
  duck: { id: 'jr_duck', title: 'River journey', blurb: 'Paddle, fly low along the river and splash down again, in the early morning.', h: 7.1, auto: true,
    route: g => { const P = riverChain(g, g.animal.pos, 7, 40, 1), L = g.env.waterLevel, c = [cap('dk_dabble'), cap('dk_takeoff'), cap('dk_speculum'), 'A splash-down: feet first, wings braking.', cap('dk_land'), 'Weirs hold the river back. Fishways let native fish such as Australian bass move upstream past them.', cap('dk_name')];
      const out = P.map((p, i) => i === 1 || i === 2 || i === 5 ? { kind: 'air', p: new V(p.x, L + 5, p.z), r: 14, caption: c[i] } : { kind: 'water', p, r: 9, caption: c[i] }), home = waterNear(g.env, g.animal.pos.x, g.animal.pos.z, 20);
      if (P.length >= 5) out.push({ kind: 'air', p: new V(P[3].x, L + 6, P[3].z), r: 14, caption: cap('dk_species') }, { kind: 'water', p: P[1], r: 9, caption: cap('dk_ducklings') });   // and back home
      if (home && P.length >= 5) out.push({ kind: 'water', p: new V(home.x, L, home.z), r: 9, caption: 'Home water, and a quiet stretch to rest.' }); return out; } },
  ibis: { id: 'jr_ibis', title: 'Lawn to colony', blurb: 'From the lawns, over the shallows and the grassy bowl, up to the colony tree in the late afternoon.', h: 16.8, auto: true,
    route: g => { const t = g.ibises.roostTree, s = t !== null ? g.env.branches.siblings({ tree: t, id: -1 }).find(x => x.height > 6 && x.r > 0.025) : null, rp = g.riverPoint();
      return [air(g, g.ibisHome.x + 20, g.ibisHome.z - 20, 12, cap('ib_rain')), air(g, 340, 205, 14, cap('ib_probe')), rp ? { kind: 'air', p: new V(rp.x, g.env.waterLevel + 10, rp.z), r: 14, caption: cap('ib_diet') } : null,
        airL(g, 'crescent', 20, cap('ib_flight')), airL(g, 'ogh', 22, cap('ib_numbers')),
        s ? { kind: 'perch', site: s, p: s.top.clone(), r: 3, caption: cap('ib_twig') } : null].filter(Boolean); } },
  possum: { id: 'jr_possum', title: 'Night canopy route', blurb: 'Out of the den at dusk and through the branches to the next tree, without touching the ground.', h: g => g.clock.sunset + 0.4, auto: false,
    route: g => { const c = g.possums.crossing, t = c ? g.env.trees[c.b] : null, t0 = c ? g.env.trees[c.a] : null; return [
      t0 ? { kind: 'tree', tree: c.a, p: new V(t0.x, t0.y + 6, t0.z), r: 3, caption: 'Dusk. A brushtail possum leaves its hollow for the night.' } : null,
      t ? { kind: 'tree', tree: c.b, p: new V(t.x, t.y + 6, t.z), r: 3, caption: 'Across through the branches. Strong claws and a gripping tail make the leap.' } : null].filter(Boolean); } },
  waterdragon: { id: 'jr_dragon', title: 'Riverbank morning', blurb: 'A slow morning on the bank: find the sun, take a swim, and bask on a branch by the water.', h: 8.4, auto: false,
    route: g => { const s = g.kit.sunnySpot(), wb = g.kit.waterBranch(), w = s ? waterNear(g.env, s.x, s.z, 20) : null; return [
      s ? { kind: 'ground', p: new V(s.x, g.env.floor(s.x, s.z), s.z), r: 2.5, caption: 'Morning sun on the bank. Water dragons bask to warm up.' } : null,
      w ? { kind: 'water', p: new V(w.x, g.env.waterLevel, w.z), r: 4, caption: 'Into the river. Dragons swim with their long tails.' } : null,
      wb ? { kind: 'perch', site: wb, p: wb.top.clone(), r: 2, caption: 'A branch beside the water: a basking spot, and a quick escape.' } : null].filter(Boolean); } },
  kookaburra: { id: 'jr_kookaburra', title: 'Dawn chorus tour', blurb: 'The family laughs at first light; then a tour of the territory, perch to perch, ending at a nest hollow.', h: g => g.clock.sunrise + 0.1, auto: true,
    route: g => { const K = g.kookas, P = [0, 1, 2, 3, 4, 5].map(i => K.perches.filter(s => K.sectorOf(s.top.x, s.top.z) === i).sort((u, v) => u.top.distanceTo(new V(K.sectors[i].x, u.top.y, K.sectors[i].z)) - v.top.distanceTo(new V(K.sectors[i].x, v.top.y, K.sectors[i].z)))[0]).filter(Boolean);
      const caps = ['First light, and the family laughs together: this territory is theirs, all year round.', cap('kb_dawn'), cap('kb_pounce'), cap('kb_family'), cap('kb_diet'), cap('kb_season')], nest = K.nests.list.find(n => n.quality === 'good') || K.nests.list[0];
      return [...P.map((s, i) => ({ kind: 'perch', site: s, p: s.top.clone(), r: 3, caption: caps[i] })), ...(nest ? [{ kind: 'perch', site: nest, p: nest.top.clone(), r: 2, caption: cap('kb_nest') }] : [])]; } },
};
export class JourneyRun {
  constructor(g, def) { Object.assign(this, { g, def, i: 0, t: 0, auto: !!def.auto, done: false, group: new THREE.Group() }); this.group.name = 'journey'; g.scene.add(this.group); }
  start() {
    this.wps = this.def.route(this.g).filter(w => w && w.p);
    const orb = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.85, fog: false })); return m; };
    for (const w of this.wps) { const m = orb(); m.position.copy(w.p); if (w.kind === 'perch' || w.kind === 'hang' || w.kind === 'tree') m.scale.setScalar(0.5); this.group.add(m); w.m = m; }
    this.refresh(); this.say(this.def.blurb);
  }
  cur() { return this.wps[this.i] || null; }
  refresh() { this.wps.forEach((w, k) => { w.m.visible = k >= this.i && k < this.i + 3; w.m.material.opacity = k === this.i ? 0.9 : 0.35; }); }
  say(t) { this.caption = t; this.captionT = t && t.length > 110 ? 9 : 7; }
  reached(w, a) {
    const d = Math.hypot(a.pos.x - w.p.x, a.pos.z - w.p.z), st = a.state;
    if (w.kind === 'perch') return st === 'perch' && a.site && (a.site.id === w.site.id || a.site.tree === w.site.tree);
    if (w.kind === 'hang') return st === 'hang' && a.site && a.site.tree === w.site.tree;
    if (w.kind === 'tree') return (st === 'perch' || st === 'climb') && ((a.site && a.site.tree === w.tree) || (a.climb && a.climb.ti === w.tree));
    if (w.kind === 'water') return st === 'swim' && d < w.r;
    if (w.kind === 'ground') return (st === 'ground') && d < w.r;
    return d < w.r && Math.abs(a.pos.y - w.p.y) < 14;
  }
  update(dt) {
    if (this.done) return null; this.t += dt; this.captionT = Math.max(0, this.captionT - dt); const w = this.cur(); if (!w) return null;
    if (this.reached(w, this.g.animal)) { this.say(w.caption); this.i++; this.refresh(); if (this.i >= this.wps.length) { this.done = true; return 'done'; } return 'wp'; }
    return null;
  }
  // the autopilot: flies (or paddles) to the next waypoint and lands where the route says
  pilot(I) {
    const g = this.g, a = g.animal, w = this.cur(); if (!w || !this.auto) return;
    const steer = p => { const want = Math.atan2(-(p.x - a.pos.x), -(p.z - a.pos.z)), d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); return d; };
    if (a.state === 'perch' || a.state === 'hang' || a.state === 'ground') { if (this.t > 1.5) a.act('takeoff'); return; }
    if (a.state === 'swim') { if (w.kind === 'water' && Math.hypot(w.p.x - a.pos.x, w.p.z - a.pos.z) < 32) { const d = steer(w.p); I.x = Math.max(-1, Math.min(1, -d * 2)); I.y = Math.abs(d) < 1.2 ? 1 : 0.2; I.sprint = Math.abs(d) < 0.6; } else a.act('takeoff'); return; }
    if (a.state !== 'fly') return;
    const ty = w.kind === 'water' ? g.env.waterLevel + (Math.hypot(w.p.x - a.pos.x, w.p.z - a.pos.z) < 70 ? 2.5 : 6) : w.p.y + (w.kind === 'perch' || w.kind === 'hang' ? 3 : 0), d = steer(w.p), dist = Math.hypot(w.p.x - a.pos.x, w.p.z - a.pos.z);
    I.x = Math.max(-1, Math.min(1, -d * 1.6)); I.y = Math.max(-1, Math.min(1, (ty - a.pos.y) * 0.15)); I.flap = a.pos.y < ty + 1 || a.speed < a.species.flight.cruise * 0.75;
    if ((w.kind === 'perch' || w.kind === 'hang') && dist < 28) a.act('perchAt', { site: w.site });
    if (w.kind === 'water' && dist < 38 && a.swimM) a.act('perchAt', { site: { water: true, top: w.p.clone(), bottom: w.p.clone(), yaw: a.yaw, r: 1, tree: -1, id: -1 } });
  }
  target() { const w = this.cur(); return w ? { x: w.p.x, y: w.p.y, z: w.p.z } : null; }
  dispose() { this.g.scene.remove(this.group); }
}

/* ------------------------------------------------------------------ Discovery */
export const DISC_CATS = { habitat: 'Habitats', behaviour: 'Behaviours', plant: 'Native plants', ecology: 'Ecological relationships', conservation: 'Conservation', landmark: 'Landmarks' };
const PARK = 'The park’s biodiversity strategy', PARKP = 'The park managers’ pages', NSWG = 'NSW Government (walks and heritage pages)', COUNCILH = 'The local council’s history pages', COUNCIL = 'The local council’s guide to hollows and nest boxes',
  NSWE = 'NSW Department of Climate Change, Energy, the Environment and Water', UOW = 'Australian Museum and University of Wollongong research', PKA = 'Parks Australia (Booderee National Park)';
const note = id => ({ text: NOTES[id]?.text || '', src: NOTES[id]?.src || '' });
const near = (g, x, z, r) => Math.hypot(g.animal.pos.x - x, g.animal.pos.z - z) < r;
const seeAI = (list, r, fn) => g => (list(g) || []).some(b => b.model.root.visible !== false && b.pos.distanceTo(g.animal.pos) < r && fn(b, g));
export const DISCOVERIES = [
  // habitats
  { id: 'h_river', cat: 'habitat', title: 'The river', hint: 'Visit the river bend', place: { lm: 'river' }, text: 'The river is held back by weirs. Fishways let some native fish, such as Australian bass, move up past them; carp and long-finned eels are the most common fish between the main weirs.', src: PARK },
  { id: 'h_bank', cat: 'habitat', title: 'Riverside plants', hint: 'Explore the river bank below the grassy bowl', place: { x: 70, z: 92, r: 35 }, text: 'Rough-barked apple, broad-leaved apple and river oak grow along the banks. Erosion control and new planting at eight places on the banks in 2010 have helped new habitat grow.', src: PARK },
  { id: 'h_lawn', cat: 'habitat', title: 'Open lawns', hint: 'Spend time on the open lawns', place: { x: 340, z: 205, r: 40 }, text: 'Lawns are feeding ground for ibis, cockatoos and kookaburras. Researchers found far more earthworms in city park lawns after rain, and ibis turned to eating them.', src: UOW },
  { id: 'h_hollows', cat: 'habitat', title: 'Old trees with hollows', hint: 'Find the big old gums in the south of the park', place: { x: 225, z: 340, r: 45 }, text: 'About 300 Australian animals with backbones rely on tree hollows. Locally the hollow-dependent animals include native birds, insect-eating bats and possums and gliders.', src: COUNCIL },
  { id: 'h_camp', cat: 'habitat', title: 'The flying-fox camp', hint: 'Find the colony’s camp on the river', place: { camp: true }, text: 'A breeding camp of grey-headed flying-foxes on the river banks. The park’s managers plan to replant roosting trees around it.', src: PARK },
  { id: 'h_ridge', cat: 'habitat', title: 'Endangered woodland', hint: 'Explore the ridge by the grassy bowl', place: { lm: 'crescent', k: 1.8 }, text: 'Two endangered ecological communities grow here, Cumberland Plain Woodland and River-flat Eucalypt Forest, along the waterways and on the ridge above the grassy bowl. Woodland has been replanted along that ridge since the 1990s.', src: PARK },
  // behaviours (watched in other animals, or done yourself)
  { id: 'b_pounce', cat: 'behaviour', title: 'A kookaburra hunting', hint: 'Watch a kookaburra drop from a perch on to prey', see: seeAI(g => g.kookas?.list, 45, b => b.state === 'pounce'), ev: 'pounce', ...note('kb_pounce') },
  { id: 'b_chorus', cat: 'behaviour', title: 'The family laugh', hint: 'Hear a kookaburra family laughing together', ev: 'chorus', ...note('kb_laugh') },
  { id: 'b_probe', cat: 'behaviour', title: 'Ibis probing', hint: 'Watch an ibis feeding on a lawn or in the shallows', see: seeAI(g => g.ibises?.birds, 30, b => b.feedT > 0), ev: 'probe', ...note('ib_probe') },
  { id: 'b_dabble', cat: 'behaviour', title: 'Ducks dabbling', hint: 'Watch a duck feeding on the river', see: seeAI(g => g.ducks?.birds, 30, b => b.feedT > 0 || b.feedAnim > 0.3), ev: 'dabble', ...note('dk_dabble') },
  { id: 'b_lookout', cat: 'behaviour', title: 'Cockatoo lookouts', hint: 'Find a cockatoo flock feeding on the ground with a bird up in a tree', see: g => { const B = g.flock.birds; return B.some(b => b.state === 'ground') && B.some(b => b.state === 'perch') && B.some(b => b.pos.distanceTo(g.animal.pos) < 45); }, ...note('sc_lookout') },
  { id: 'b_flyout', cat: 'behaviour', title: 'The fly-out', hint: 'Be near the camp at dusk as the colony leaves', see: g => g.camp.active > 20 && near(g, CAMP.x, CAMP.z, 320), ...note('ff_flyout') },
  { id: 'b_bask', cat: 'behaviour', title: 'A dragon basking', hint: 'Find a water dragon basking on the bank', see: seeAI(g => g.dragons?.list, 20, b => b.brain.mode === 'bask' && !g.clock.isNight), ev: 'bask', ...note('dr_bask') },
  { id: 'b_possum', cat: 'behaviour', title: 'A possum at night', hint: 'Find a possum out in the branches after dark', see: seeAI(g => g.possums?.list, 25, b => !b.denned), ...note('pm_dens') },
  // native plants
  { id: 'v_redgum', cat: 'plant', title: 'Forest red gum', hint: 'Spend time in or under a big gum', trees: [0, 4], r: 7, text: 'The main tree on the slopes and ridges is the forest red gum, with the occasional broad-leaved ironbark and grey box.', src: PARK },
  { id: 'v_paperbark', cat: 'plant', title: 'Paperbarks', hint: 'Find a paperbark tree', trees: [3], r: 8, text: 'Narrow-leaved paperbark grows on swampy ground, and prickly-leaved paperbark and white feather honeymyrtle near the creeks.', src: PARK },
  { id: 'v_fig', cat: 'plant', title: 'Figs', hint: 'Find a fig tree', trees: [2], r: 10, text: 'Fig fruit is food for grey-headed flying-foxes, which spread seeds as they feed.', src: NSWE },
  { id: 'v_blossom', cat: 'plant', title: 'Gum blossom', hint: 'Find a gum in flower', see: g => g.res.nodes.some(n => n.kind === 'blossom' && n.uses > 0 && near(g, n.x, n.z, 16)), text: 'Flowering eucalypts give nectar and pollen to flying-foxes and possums. Flying-foxes carry the pollen on to other trees.', src: NSWE },
  { id: 'v_planted', cat: 'plant', title: 'Old plantings', hint: 'Look around the gardens', place: { lm: 'roses', k: 1.6 }, text: 'Lemon-scented gums, turpentines, tallowwoods and blue gums were planted long ago. Pines, English oaks and jacarandas are exotic.', src: PARK },
  // ecological relationships
  { id: 'e_pollinate', cat: 'ecology', title: 'Pollination', hint: 'Be at a flowering gum at night, or carry pollen as a flying-fox', see: g => g.clock.isNight && g.res.nodes.some(n => n.kind === 'blossom' && n.uses > 0 && near(g, n.x, n.z, 25)), ev: 'pollinate', ...note('ff_pollinate') },
  { id: 'e_hollows', cat: 'ecology', title: 'Sharing hollows', hint: 'Get close to a tree hollow', see: g => [...(g.env.dens || []), ...(g.kookas?.nests.list || [])].some(h => h.entrance.distanceTo(g.animal.pos) < 5), text: 'Hollows are scarce, and many animals need them: possums den in them by day, and cockatoos, kookaburras and rosellas nest in them.', src: COUNCIL },
  { id: 'e_foodweb', cat: 'ecology', title: 'Predator and prey', hint: 'Watch a kookaburra catch something, or catch prey yourself', ev: 'catch', see: seeAI(g => g.kookas?.list, 45, b => b.state === 'pounce'), ...note('kb_diet') },
  { id: 'e_people', cat: 'ecology', title: 'Feeding wildlife', hint: 'Find a picnic', see: g => g.eco.threats.some(t => t.kind === 'crowd' && near(g, t.x, t.z, 25)), text: 'Feral animals such as mynas, pigeons, rabbits, foxes and rats are fed by people here. Feeding wild animals does them no good: they come to depend on people.', src: `${PARK}; ${PKA}` },
  { id: 'e_weeds', cat: 'ecology', title: 'Floods and weeds', hint: 'Follow the creek by the playground', place: { lm: 'play', k: 1.6 }, text: 'Weeds spread most along the river and creeks, which flood and are re-infested from upstream.', src: PARK },
  // conservation
  { id: 'c_threatened', cat: 'conservation', title: 'Vulnerable flying-foxes', hint: 'Watch the colony leave the camp', combo: ['b_flyout'], text: 'The grey-headed flying-fox is the only threatened species recorded in the park. It is listed as vulnerable in New South Wales and nationally.', src: PARK },
  { id: 'c_woodland', cat: 'conservation', title: 'Bringing back the woodland', hint: 'Learn about both the river bank and the woodland', combo: ['h_bank', 'h_ridge'], text: 'The plan puts the river banks and the endangered woodland first, extends planting along the river, and chooses plants that show off the local woodland’s variety.', src: PARK },
  { id: 'c_hollows', cat: 'conservation', title: 'Making new hollows', hint: 'Learn about old trees and hollows', combo: ['h_hollows', 'e_hollows'], text: 'When dead wood is pruned from park trees, the managers plan to create hollows and to move good logs to the bushland and river banks.', src: PARK },
  { id: 'c_pests', cat: 'conservation', title: 'Pests and carp', hint: 'Learn about the river and about feeding wildlife', combo: ['h_river', 'e_people'], text: 'Pest baiting with neighbouring land managers, managing ibis numbers and controlling carp are all part of the plan.', src: PARK },
  { id: 'c_darug', cat: 'conservation', title: 'Darug Country', hint: 'Visit the grassy bowl', place: { lm: 'crescent' }, text: 'This is Darug Country. The park holds more than 100 archaeological sites relating to Aboriginal history, and its managers plan to work with the Darug community.', src: `${PARKP}; ${PARK}` },
  // landmarks (described, never named)
  { id: 'l_house', cat: 'landmark', title: 'The big white house on the rise', hint: 'Visit the big white house on the rise', place: { lm: 'ogh' }, text: 'The oldest surviving government house in the country. The grounds around it are one of eleven convict sites on the World Heritage List.', src: PARKP },
  { id: 'l_bowl', cat: 'landmark', title: 'The grassy bowl', hint: 'Visit the grassy bowl', place: { lm: 'crescent' }, text: 'An ancient natural amphitheatre with views over the river.', src: NSWG },
  { id: 'l_cottage', cat: 'landmark', title: 'The old cottage by the water', hint: 'Visit the old cottage by the water', place: { lm: 'dairy' }, text: 'The oldest intact building of European origin in the country, little changed since 1820. It was later a dairy and then the ranger’s home.', src: `${PARKP}; ${NSWG}` },
  { id: 'l_bath', cat: 'landmark', title: 'The little bath house', hint: 'Visit the little bath house', place: { lm: 'bath' }, text: 'Finished in 1823 for a colonial governor, with a convict-built system to pump and heat its water. In 1886 it became a pavilion.', src: PARKP },
  { id: 'l_stones', cat: 'landmark', title: 'The old stones', hint: 'Visit the old stones', place: { lm: 'stones' }, text: 'An observatory stood here in the early 1820s. It fell into ruin and was pulled down in 1848, leaving only its transit stones.', src: PARKP },
  { id: 'l_monument', cat: 'landmark', title: 'The stone monument', hint: 'Visit the stone monument', place: { lm: 'boer' }, text: 'A memorial from 1904 to those who served in the Boer War.', src: COUNCILH },
];
export const DISC = Object.fromEntries(DISCOVERIES.map(d => [d.id, d]));
export class Discovery {
  constructor(g) {
    this.g = g; this.acc = 0; this.group = new THREE.Group(); this.group.name = 'discovery'; this.group.visible = false; g.scene.add(this.group); this.pins = {};
    for (const d of DISCOVERIES) if (d.place) { const p = this.where(d); if (!p) continue; d.at = p;
      const m = new THREE.Group(); m.position.set(p.x, g.env.H(p.x, p.z), p.z); const b = beacon(22); b.material.color.set(0x9fd3ff); b.material.opacity = 0.32; m.add(b); const r = ringM(2.2); r.material.color.set(0x9fd3ff); m.add(r); this.group.add(m); this.pins[d.id] = m; }
  }
  where(d) { const P = d.place; if (P.camp) return { x: CAMP.x, z: CAMP.z, r: CAMP.r }; if (P.lm) { const l = lm(this.g, P.lm); return l ? { x: l.x, z: l.z, r: Math.max(15, l.r * (P.k || 1.3)) } : null; } return { x: P.x, z: P.z, r: P.r }; }
  get found() { return this.g.save.discovery ||= []; }
  has(id) { return this.found.includes(id); }
  allowed() { return ['discovery', 'free', 'sandbox', 'journey'].includes(this.g.mode) && !this.g.bench; }
  unlock(id) {
    if (this.has(id) || !DISC[id]) return false; const d = DISC[id]; this.found.push(id); if (this.pins[id]) this.pins[id].visible = false;
    this.g.hud.toast(`Discovered: ${d.title} (${DISC_CATS[d.cat]})`, 2800); this.g.voices?.burst({ f: 2600, q: 3, dur: 0.12, vol: 0.04 }); return true;
  }
  observe(ev) { if (!this.allowed()) return; for (const d of DISCOVERIES) if (d.ev === ev) this.unlock(d.id); }
  show(on) { this.group.visible = on; for (const [id, m] of Object.entries(this.pins)) m.visible = on && !this.has(id); }
  update(dt) {
    if ((this.acc += dt) < 0.5 || !this.allowed()) return; this.acc = 0; const g = this.g, a = g.animal;
    for (const d of DISCOVERIES) {
      if (this.has(d.id)) continue; let ok = false;
      if (d.at) ok = near(g, d.at.x, d.at.z, d.at.r);
      if (!ok && d.trees) ok = g.env.branches.treesNear(a.pos.x, a.pos.z, d.r + 3).some(ti => { const t = g.env.trees[ti]; return d.trees.includes(t.t) && Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < d.r; });
      if (!ok && d.see) { try { ok = d.see(g); } catch { ok = false; } }
      if (!ok && d.combo) ok = d.combo.every(x => this.has(x));
      if (ok) this.unlock(d.id);
    }
  }
  // the nearest place still to discover (the Discovery mode's guidance arrow)
  nearest() { const a = this.g.animal; let best = null, bd = 1e9; for (const d of DISCOVERIES) { if (!d.at || this.has(d.id)) continue; const dd = Math.hypot(d.at.x - a.pos.x, d.at.z - a.pos.z); if (dd < bd) { bd = dd; best = d; } } return best; }
  counts() { const out = {}; for (const c of Object.keys(DISC_CATS)) out[c] = [DISCOVERIES.filter(d => d.cat === c && this.has(d.id)).length, DISCOVERIES.filter(d => d.cat === c).length]; return out; }
}
