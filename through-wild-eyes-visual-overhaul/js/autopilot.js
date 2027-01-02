// Free Roam autopilot (Phase 10): the animal goes about its life by itself. It chooses what to do next from the time of
// day and its needs (food, water, rest, home for the night), then drives the same controls a player uses (steering,
// flapping, the action buttons), so it moves with the real flight, walking, swimming and climbing. Steering, flapping or
// pressing an action takes the controls back. Each activity is a generator that runs one step per frame.
import { eats, FOOD } from './resources.js?v=4c9ac3773d';
import { CAMP } from './ambient.js?v=4c9ac3773d';

export const AUTOPILOT_MODES = ['free', 'sandbox', 'discovery', 'tour'];
const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);

export class Autopilot {
  constructor(g) { this.g = g; this.on = false; this.it = null; this.text = ''; this.skip = new Map(); this.log = []; this.t = 0; this.dt = 1 / 30; this.cycle = 0; this.sp = null; this.fails = 0; }
  allowed() { const g = this.g; return AUTOPILOT_MODES.includes(g.mode) && !g.journey && !g.story && !g.run && !g.photo; }
  start() { if (!this.allowed()) return false; this.on = true; this.it = null; return true; }
  stop() { this.on = false; this.it = null; this.text = ''; }
  get a() { return this.g.animal; }
  // one frame: the player's own input has been read (and found idle); the autopilot writes its controls into it
  drive(I, dt) {
    if (!this.on) return; if (!this.allowed()) return this.g.setAutopilot(false);
    this.dt = dt; this.t += dt; this.I = I; I.x = 0; I.y = 0; I.flap = false; I.sprint = false; I.ascend = false; I.descend = false;
    const sp = this.a.species.id; if (!this.it || sp !== this.sp) { this.sp = sp; this.it = this.life(); }
    try { if (this.it.next().done) this.it = null; }
    catch (e) { console.warn('autopilot', e); this.it = null; }
  }
  act(name) { const g = this.g; g._apAct = true; try { g.onAction(name); } finally { g._apAct = false; } }
  doing(t) { if (t !== this.text) { this.text = t; this.log.push([+this.t.toFixed(1), t]); if (this.log.length > 80) this.log.shift(); } }
  dist(x, z) { const a = this.a; return Math.hypot(x - a.pos.x, z - a.pos.z); }
  steer(x, z) { const a = this.a, want = Math.atan2(-(x - a.pos.x), -(z - a.pos.z)); return Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); }
  *wait(sec, until) { for (let t = 0; t < sec; t += this.dt) { if (until && until()) return true; yield; } return false; }
  floor(x, z) { const E = this.g.env; return Math.max(E.floor(x, z), E.overWater(x, z) ? E.waterLevel : -1e9); }
  // a dog close by (or a person right beside a grounded animal)
  danger(r = 14) {
    const a = this.a, low = a.state === 'ground' || a.state === 'swim' || (a.pos.y - this.floor(a.pos.x, a.pos.z) < 3);
    if (!low) return null; return (this.g.eco?.threats || []).find(t => (t.kind === 'dog' && Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < r) || (t.kind === 'person' && a.state === 'ground' && Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < 4)) || null;
  }
  // what next: from the needs when they are on, otherwise a steady round of feeding, drinking and resting
  want() {
    const N = this.g.needs; if (N.on) { const v = N.v; if (v.water < 45 && v.water <= v.food) return 'water'; if (v.food < 75) return 'food'; if (v.energy < 30) return 'rest'; }
    const k = this.cycle++ % 6; return k === 2 ? 'water' : k === 4 ? 'rest' : 'food';
  }
  // the nearest few foods this animal can use (one of them, so it does not always go to the same place)
  pick(kinds, maxD = 400) {
    const sp = this.a.species.id, ok = n => n.uses > 0 && kinds.includes(n.kind) && eats(n.kind, sp) && !((this.skip.get(n) || 0) > this.t);
    const list = this.g.res.nodes.filter(ok).map(n => [n, this.dist(n.x, n.z)]).filter(([, d]) => d < maxD).sort((u, v) => u[1] - v[1]).slice(0, 3);
    return list.length ? list[Math.floor(Math.random() * list.length)][0] : null;
  }
  ban(n, s = 150) { if (n) this.skip.set(n, this.t + s); }
  // a branch site in a tree (top to perch on, bottom to hang from), the one nearest a point
  siteIn(ti, near, kind = 'top', minH = 4) {
    const E = this.g.env; if (ti === null || ti === undefined || ti < 0) return null;
    const s = E.branches.siblings({ tree: ti, id: -1 }).filter(x => x.height > minH && x.r > (kind === 'top' ? 0.02 : 0.012));
    return s.sort((u, v) => u[kind].distanceTo(near) - v[kind].distanceTo(near))[0] || null;
  }

  /* ---------------------------------------------------------------- movement */
  *takeoff() {
    const a = this.a; if (a.state === 'fly') return true; if (a.state === 'approach') yield* this.wait(15, () => a.state !== 'approach');
    if (a.state === 'fly') return true;
    this.act(a.species.hunter && a.state === 'perch' && a.pounceTarget ? 'alt' : 'primary-down');
    for (let t = 0; t < 4; t += this.dt) { if (a.state === 'fly') return true; this.I.flap = true; yield; }
    return a.state === 'fly';
  }
  landed(land) {
    const a = this.a; if (!land) return a.state === 'fly';
    if (land === 'ground') return a.state === 'ground'; if (land === 'water') return a.state === 'swim';
    return (a.state === 'perch' || a.state === 'hang') && a.site && a.site.tree === land.site.tree;
  }
  // fly to a point: land on a branch site ({ site, kind }), on the ground ('ground'), on the water ('water'), or just arrive
  *flyTo(x, z, y, land = null, max = 90) {
    const a = this.a, E = this.g.env, I = this.I; if (!(yield* this.takeoff())) return false;
    const water = land === 'water' ? { water: true, top: a.pos.clone().set(x, E.waterLevel, z), bottom: a.pos.clone().set(x, E.waterLevel, z), yaw: a.yaw, r: 1, tree: -1, id: -1 } : null;
    for (let t = 0; t < max; t += this.dt) {
      if (a.state === 'approach') break;
      if (a.state !== 'fly') { if (this.landed(land)) return true; if (!(yield* this.takeoff())) return false; }
      const d = this.steer(x, z), dist = this.dist(x, z), fl = this.floor(a.pos.x, a.pos.z);
      let ty = dist > 70 ? Math.max(y + 8, fl + 24) : Math.max(y + 3, fl + 5);
      if (land === 'ground' && dist < 30) ty = fl + 2.5; if (land === 'water' && dist < 70) ty = E.waterLevel + 2.5;
      this.I.x = clamp(-d * 1.6); this.I.y = clamp((ty - a.pos.y) * 0.15); this.I.flap = a.pos.y < ty + 1 || a.speed < a.species.flight.cruise * 0.75;
      if (land?.site && dist < 26 && a.act('perchAt', { site: land.site })) break;
      if (land === 'ground' && dist < 6 && a.act('ground')) break;
      if (water && dist < 36 && a.swimM && a.act('perchAt', { site: water })) break;
      if (!land && dist < 14) return true;
      yield;
    }
    yield* this.wait(20, () => a.state !== 'approach');
    return this.landed(land);
  }
  *flyToSite(site, kind = 'top', max = 90) { if (!site) return false; const p = site[kind]; return yield* this.flyTo(p.x, p.z, p.y, { site, kind }, max); }
  // walk (or swim) to a point; gives up when it stops getting closer
  *walkTo(x, z, r = 1.2, max = 45) {
    const a = this.a; let best = 1e9, stuck = 0;
    for (let t = 0; t < max; t += this.dt) {
      if (a.state !== 'ground' && a.state !== 'swim') return false; const dist = this.dist(x, z); if (dist <= r) return true;
      const d = this.steer(x, z); this.I.x = clamp(-d * 2); this.I.y = Math.abs(d) < 1.3 ? 1 : 0.15; this.I.sprint = dist > 5 && a.state === 'ground';
      if (dist < best - 0.05) { best = dist; stuck = 0; } else if ((stuck += this.dt) > 2.5) return false;
      yield;
    }
    return false;
  }
  // get to a food: by its kind of contact and by how this animal moves
  *approach(n) {
    const a = this.a, sp = a.species.id, F = FOOD[n.kind], E = this.g.env, near = a.pos.clone().set(n.x, n.y ?? E.H(n.x, n.z), n.z);
    if (sp === 'possum') {
      if (n.tree !== undefined && n.tree >= 0) { if ((a.state === 'perch' || a.state === 'climb') && a.site?.tree === n.tree && a.site.height > 2.5) return true; return yield* this.climbTree(n.tree); }
      if (a.state !== 'ground') yield* this.toGround(); return yield* this.walkTo(n.x, n.z, Math.max(0.8, n.r * 0.7), 60);
    }
    if (F.contact === 'hang') return yield* this.flyToSite(this.siteIn(n.tree, near, 'bottom'), 'bottom');
    if (n.kind === 'gumnut' && sp === 'cockatoo' && n.tree >= 0) return yield* this.flyToSite(this.siteIn(n.tree, near, 'top'), 'top');
    const swimFood = F.contact === 'swim' || (n.kind === 'water' && sp === 'duck');
    if (sp === 'waterdragon') { if (a.state === 'perch' || a.state === 'climb') this.act('alt'); return yield* this.walkTo(n.x, n.z, Math.max(0.8, n.r * 0.7), 70); }
    if (swimFood && a.swimM) { if (a.state !== 'swim' || this.dist(n.x, n.z) > 40) { if (!(yield* this.flyTo(n.x, n.z, E.waterLevel, 'water'))) return false; } return yield* this.walkTo(n.x, n.z, Math.max(0.8, n.r * 0.7), 40); }
    // on foot (ground, a wade in the shallows, a drink at the edge): fly in unless it is a short walk
    if (a.state !== 'ground' || this.dist(n.x, n.z) > 30) { const off = n.r > 1.5 ? 0 : 1.6; if (!(yield* this.flyTo(n.x + off, n.z + off, this.floor(n.x, n.z), 'ground'))) return false; }
    return yield* this.walkTo(n.x, n.z, Math.max(0.7, n.r * 0.7), 40);
  }
  // feed where it is (a few mouthfuls, while the food lasts); an ibis puffs up and croaks to claim contested food
  *feed(bites = 3) {
    const g = this.g, a = this.a; let fed = 0;
    for (let b = 0; b < bites; b++) {
      yield; const n = g.food; if (!n || this.danger()) break;
      this.act('land'); yield; yield;
      if (!a.feedT && a.species.id === 'ibis' && g.ibises?.holder?.(n)) { this.act('call'); yield* this.wait(0.8); this.act('land'); yield; yield; }
      if (!a.feedT) break; fed++; this.doing(FOOD[n.kind]?.label ? `${FOOD[n.kind].verb}` : 'Feeding');
      yield* this.wait(30, () => !a.feedT || this.danger());
    }
    return fed > 0;
  }
  *forage(kinds, maxD) {
    const n = this.pick(kinds, maxD); if (!n) { yield* this.wander(); return false; }
    const lab = FOOD[n.kind].label.toLowerCase(), d = Math.round(this.dist(n.x, n.z)); this.doing(d > 25 ? `Going to ${lab} (${d} m)` : `Finding ${lab}`);
    const ok = yield* this.approach(n); yield* this.wait(0.3);
    if (!ok || !this.g.food) { this.ban(n, ok ? 60 : 150); this.fails++; return false; }
    this.fails = 0; const fed = yield* this.feed(n.kind === 'water' ? 1 : 3); if (!fed) this.ban(n, 90); return fed;
  }
  *rest(sec, text) { this.doing(text); const a = this.a; yield* this.wait(sec, () => !!this.danger() || (a.state === 'fly' && a.species.flight)); }
  // rest on a branch near by (tree birds and the bat); the others rest where they are
  *restNear(text, kind = 'top') {
    const a = this.a, s = this.g.env.branches.nearest(a.pos, a.yaw, 70, kind, kind === 'top' ? 0.02 : 0.012);
    if (s && !((a.state === 'perch' || a.state === 'hang') && a.site)) { this.doing('Looking for a branch to rest on'); yield* this.flyToSite(s, kind, 40); }
    yield* this.rest(rand(15, 30), text);
  }
  *wander() {
    const a = this.a, yaw = Math.random() * Math.PI * 2, d = rand(80, 160), H = this.home(), x = H ? H.x + Math.sin(yaw) * d : a.pos.x - Math.sin(yaw) * d, z = H ? H.z + Math.cos(yaw) * d : a.pos.z - Math.cos(yaw) * d;
    this.doing('Looking around'); if (a.species.flight && a.state !== 'swim') yield* this.flyTo(x, z, this.floor(x, z) + 15, null, 40); else yield* this.walkTo(x, z, 2, 20);
  }
  home() { const g = this.g, sp = this.a.species.id; return sp === 'cockatoo' ? g.flock?.home : sp === 'duck' ? g.duckHome : sp === 'ibis' ? g.ibisHome : sp === 'kookaburra' ? g.kookas?.home : sp === 'possum' ? g.possumHome : sp === 'waterdragon' ? g.dragonHome : CAMP; }
  // fly to a roost tree and stay there until morning (or until something disturbs it)
  *roost(ti, kind, go, stay, done) {
    const a = this.a, E = this.g.env, t = ti >= 0 ? E.trees[ti] : null; if (!t) { yield* this.restNear(stay, kind); return; }
    const settled = (a.state === 'perch' || a.state === 'hang') && a.site && (a.site.tree === ti || this.dist(t.x, t.z) < 150 || this.roostTry > 1);
    if (!settled) { this.doing(go); this.roostTry = (this.roostTry || 0) + 1; const s = this.siteIn(ti, a.pos.clone().set(t.x, E.H(t.x, t.z) + 12, t.z), kind, 5); if (!(yield* this.flyToSite(s, kind, 120))) { yield* this.restNear(stay, kind); return; } }
    else this.roostTry = 0;
    this.doing(stay); yield* this.wait(60, () => done() || !!this.danger());
  }
  *flee() { const a = this.a, th = this.danger(); if (!th) return; this.doing(th.kind === 'dog' ? 'A dog! Getting away' : 'Too close to people: moving off');
    const dx = a.pos.x - th.x, dz = a.pos.z - th.z, k = 60 / (Math.hypot(dx, dz) || 1); if (a.species.flight) yield* this.flyTo(a.pos.x + dx * k, a.pos.z + dz * k, this.floor(a.pos.x, a.pos.z) + 12, null, 15); }

  /* ---------------------------------------------------------------- climbing (possum) */
  *toGround() {
    const a = this.a; if (a.denned) { this.act('primary-down'); yield* this.wait(2); }
    if (a.state === 'perch') { this.act('alt'); yield* this.wait(10, () => a.state !== 'perch'); }
    for (let t = 0; t < 40 && a.state === 'climb'; t += this.dt) { this.I.y = -1; yield; }
    yield* this.wait(0.3); return a.state === 'ground';
  }
  *climbTree(ti, toY) {
    const a = this.a, E = this.g.env, t = E.trees[ti]; if (!t) return false;
    if (a.state !== 'ground') { if (!(yield* this.toGround())) return false; }
    this.doing(this.text || 'Running to a tree'); if (!(yield* this.walkTo(t.x, t.z, E.branches.trunkR(t, 0.5) + 1.0, 70))) return false;
    for (let k = 0; k < 60 && a.state === 'ground'; k++) { this.I.x = clamp(-this.steer(t.x, t.z) * 2); if (k % 10 === 0) this.act('primary-down'); yield; }
    if (a.state !== 'climb') return false;
    for (let k = 0; k < 900 && a.state === 'climb'; k++) {
      const b = a.climbM.branchAt(a, E); if (toY !== undefined ? Math.abs(a.pos.y - toY) < 0.4 : (b && !b.hollow && a.climb.h > 3)) break;
      this.I.y = toY === undefined || a.pos.y < toY ? 1 : -1; yield;
    }
    this.act('primary-down'); yield* this.wait(1.5); return a.state === 'perch';
  }

  /* ---------------------------------------------------------------- each animal's day (or night) */
  *life() {
    const sp = this.a.species.id;
    for (;;) {
      if (this.danger()) yield* this.flee();
      yield* (this[sp] ? this[sp]() : this.wander());
      if (this.fails > 3) { this.fails = 0; yield* this.wander(); }
      yield* this.wait(0.3);
    }
  }
  *cockatoo() {
    const g = this.g, c = g.clock;
    if (c.isNight || c.h > c.sunset - 0.2) return yield* this.roost(g.flock?.roostTree ?? -1, 'top', 'Flying to the roost tree for the night', 'Roosting with the flock', () => !c.isNight && c.h < c.sunset - 0.2);
    const w = this.want(); if (w === 'water') return yield* this.forage(['water']); if (w === 'rest') return yield* this.restNear('Resting in a gum');
    if (Math.random() < 0.15) this.act('call'); return yield* this.forage(['gumnut', 'lawn', 'scraps']);
  }
  *flyingfox() {
    const g = this.g, c = g.clock, out = c.h > c.sunset - 0.25 || c.h < c.sunrise - 1;
    if (!out) { const E = g.env, s = E.branches.nearest(this.a.pos.clone().set(CAMP.x, E.H(CAMP.x, CAMP.z) + 10, CAMP.z), 0, 80, 'bottom', 0.012);
      return yield* this.roost(s ? s.tree : -1, 'bottom', 'Back to the camp before the light', 'Hanging in the camp for the day', () => c.h > c.sunset - 0.25 || c.h < c.sunrise - 1); }
    const w = this.want(); if (w === 'water') return yield* this.skim(); if (w === 'rest') return yield* this.rest(rand(12, 25), 'Hanging to rest between trees');
    return yield* this.forage(['blossom', 'fig'], 600);
  }
  // the nearest open river (rings of points round the animal, nearest first)
  river() { const a = this.a, E = this.g.env; for (let r = 15; r < 600; r += 15) { const n = Math.max(8, Math.round(r / 6)), o = Math.random() * 6.3;
    for (let i = 0; i < n; i++) { const t = o + i / n * 6.283, x = a.pos.x + Math.sin(t) * r, z = a.pos.z + Math.cos(t) * r; if (E.overWater(x, z) && E.overWater(x + 6, z) && E.overWater(x - 6, z) && E.overWater(x, z + 6) && E.overWater(x, z - 6)) return { x, z }; } } return null; }
  // a flying-fox drinks on the wing: a low skim over the river
  *skim() {
    const g = this.g, E = g.env, a = this.a, n = this.river(); if (!n) return;
    this.doing('Flying to the river for a drink'); if (!(yield* this.flyTo(n.x, n.z, E.waterLevel + 6, null, 60))) return;
    this.doing('Skimming the river'); const t0 = g._skimT || 0;
    for (let t = 0; t < 10 && a.state === 'fly'; t += this.dt) { if ((g._skimT || 0) !== t0) break; const fwdX = a.pos.x - Math.sin(a.yaw) * 20, fwdZ = a.pos.z - Math.cos(a.yaw) * 20, over = E.overWater(fwdX, fwdZ);
      this.I.x = over ? 0 : 0.8; const ty = E.waterLevel + 0.5; this.I.y = clamp((ty - a.pos.y) * 0.4); this.I.flap = a.pos.y < ty + 0.3 || a.speed < 6; yield; }
    yield* this.flyTo(a.pos.x - Math.sin(a.yaw) * 40, a.pos.z - Math.cos(a.yaw) * 40, E.waterLevel + 12, null, 6);
  }
  *duck() {
    const g = this.g, c = g.clock, a = this.a;
    if (c.isNight) { if (a.state !== 'swim') { const n = this.pick(['weed', 'water'], 600); if (n) yield* this.approach(n); } return yield* this.rest(40, 'Resting on the water for the night'); }
    const w = this.want(); if (w === 'water') return yield* this.forage(['water', 'weed']);
    if (w === 'rest') return yield* this.rest(rand(15, 30), a.state === 'swim' ? 'Floating and preening' : 'Resting on the bank');
    return yield* this.forage(Math.random() < 0.7 ? ['weed'] : ['lawn', 'weed']);
  }
  *ibis() {
    const g = this.g, c = g.clock;
    if (c.isNight || c.h > c.sunset - 0.2) return yield* this.roost(g.ibises?.roostTree ?? -1, 'top', 'Flying to the colony tree for the night', 'Roosting in the colony', () => !c.isNight && c.h < c.sunset - 0.2);
    const w = this.want(); if (w === 'water') return yield* this.forage(['shallows', 'water']); if (w === 'rest') return yield* this.rest(rand(12, 22), 'Standing and preening');
    return yield* this.forage(Math.random() < 0.8 ? ['grubs', 'shallows'] : ['bin', 'scraps', 'grubs']);
  }
  *kookaburra() {
    const g = this.g, c = g.clock, a = this.a;
    if (c.isNight) { const s = g.kit.huntPerch(); return yield* this.roost(s ? s.tree : -1, 'top', 'Flying to a roost for the night', 'Roosting for the night', () => !c.isNight); }
    const w = this.want(); if (w === 'water') return yield* this.forage(['water']);
    if (Math.random() < 0.12) { this.act('call'); this.doing('Laughing with the family'); yield* this.wait(3); }
    // hunt: a low perch, keep still and watch, pounce on what moves, then bash and swallow it on a perch
    for (let k = 0; k < 6; k++) {
      if (g.catch) { if (a.state !== 'perch') { this.doing('Taking the catch to a perch'); yield* this.flyToSite(g.kit.huntPerch(), 'top', 40); } this.doing('Bashing and swallowing the catch'); this.act('land'); yield* this.wait(2.4); continue; }
      if (a.state !== 'perch' || a.site?.nest) { this.doing('Flying to a hunting perch'); if (!(yield* this.flyToSite(g.kit.huntPerch(), 'top', 40))) { this.fails++; return; } }
      this.doing('Watching the ground'); yield* this.wait(14, () => !!a.pounceTarget || !!this.danger());
      if (!a.pounceTarget) { this.doing('Moving to another perch'); yield* this.flyToSite(g.kit.huntPerch(true) || g.kit.huntPerch(), 'top', 40); continue; }
      const p = a.pounceTarget; this.doing('Pouncing!'); this.act('primary-down');
      for (let j = 0; j < 150 && a.state === 'pounce'; j++) { const P = a.pounce; if (P && P.hl) { const fx = (P.start.x - P.from.x) / P.hl, fz = (P.start.z - P.from.z) / P.hl, ex = p.x - P.aim.x, ez = p.z - P.aim.z, side = -fz * ex + fx * ez, fwd = fx * ex + fz * ez;
        this.I.x = side > 0.06 ? 1 : side < -0.06 ? -1 : 0; this.I.y = fwd > 0.06 ? 1 : fwd < -0.06 ? -1 : 0; } yield; }
      yield* this.wait(0.3);
    }
  }
  *possum() {
    const g = this.g, c = g.clock, a = this.a, night = c.isNight || c.h > c.sunset + 0.2;
    if (!night || c.h > c.sunrise - 0.6 && c.h < c.sunrise + 8) {
      if (a.denned) return yield* this.rest(60, 'Asleep in the hollow');
      const den = g.kit.freeDen(); if (!den) return yield* this.rest(30, 'Resting in the branches');
      this.doing('Heading for a hollow to sleep'); yield* this.climbTree(den.tree, den.top.y); if (!a.denned && a.site?.hollow) this.act('land'); yield* this.wait(1); return;
    }
    if (a.denned) { this.doing('Leaving the hollow'); this.act('primary-down'); yield* this.wait(2); }
    const w = this.want(); if (w === 'rest') return yield* this.rest(rand(12, 24), 'Sitting still in the branches');
    return yield* this.forage(Math.random() < 0.8 ? ['leaves', 'blossom', 'fig'] : ['bin', 'leaves'], 90);
  }
  *waterdragon() {
    const g = this.g, c = g.clock, a = this.a, W = g.warmth ?? 50;
    if (c.isNight) return yield* this.rest(40, 'Resting still for the night');
    if (a.state === 'perch' || a.state === 'climb') this.act('alt');
    if (W > 88) { const s = this.nearSpot(); if (s) { this.doing('Too warm: cooling off in the river'); yield* this.walkTo(s.water.x, s.water.z, 1.5, 40); yield* this.wait(12, () => (g.warmth ?? 50) < 60); if (a.state === 'swim') this.act('alt'); return; } }
    if (W < 45) { const s = this.nearSpot(true); if (s) { this.doing('Off to a sunny spot to bask'); yield* this.walkTo(s.x, s.z, 1.2, 50); } return yield* this.rest(25, 'Basking in the sun'); }
    const w = this.want(); if (w === 'rest') return yield* this.rest(rand(12, 20), 'Keeping still on the bank');
    return yield* this.forage(Math.random() < 0.7 ? ['insects'] : ['yabbies', 'insects'], 90);
  }
  nearSpot(sunny = false) { const g = this.g; return (g.dragons?.spots || []).filter(p => !sunny || g.dragonSun(p.x, p.z)).sort((u, v) => this.dist(u.x, u.z) - this.dist(v.x, v.z))[0] || null; }
}
