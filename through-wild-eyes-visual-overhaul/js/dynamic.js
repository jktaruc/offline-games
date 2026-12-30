// Optional objectives in Free Roam and Survival, built from what is happening in the world: a place you haven't
// been, food you've noticed, thirst, the evening roost or the dawn return, or a short agility run. Phase 5 adds ones
// that come from the ecosystem: shelter from a storm, shade on a hot afternoon, picnic scraps, warning the flock about
// a dog, and new flowering after a storm. A storm warning replaces whatever objective is showing. They never block
// play. Tap the objective card (or press X) to skip one.
import { CAMP } from './ambient.js?v=cef81f33b3';

export class Dynamic {
  constructor(g) { this.g = g; this.cur = null; this.next = 40; this.done = 0; this.pending = null; }
  // something in the world needs attention now (a storm, new flowering): replaces the current objective
  urgent(id, data) { this.pending = { id, data }; }
  skip() { if (!this.cur) return; this.cur.cleanup?.(); this.cur = null; this.next = 45; this.g.hud.toast('Objective skipped', 1200); }
  candidates() {
    const g = this.g, a = g.animal, sp = a.species.id, rec = g.rec(), c = g.clock, out = [];
    const place = g.landmarks.filter(l => !rec.discoveries.includes(l.id)).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0];
    if (place && Math.hypot(place.x - a.pos.x, place.z - a.pos.z) < 800) out.push({ id: 'place', text: `Explore: ${g.placeLabel(place.id)}`, skill: 'knowledge', target: () => ({ x: place.x, z: place.z }), check: () => rec.discoveries.includes(place.id) });
    const kinds = sp === 'cockatoo' ? ['lawn', 'gumnut'] : sp === 'duck' ? ['weed', 'lawn'] : sp === 'ibis' ? ['grubs', 'shallows'] : sp === 'possum' ? ['leaves', 'blossom'] : sp === 'waterdragon' ? ['insects', 'yabbies'] : sp === 'kookaburra' ? [] : ['blossom', 'fig'];
    const food = g.res.nodes.filter(n => kinds.includes(n.kind) && n.uses > 0).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[sp === 'cockatoo' ? 1 : 2];
    if (food) out.push({ id: 'food', text: sp === 'waterdragon' ? (food.kind === 'insects' ? 'Insects in the plants along the bank: go and snap some up' : 'Yabbies in the shallows: swim out and catch one') : sp === 'possum' ? (food.kind === 'leaves' ? 'Fresh leaves in a gum nearby: climb up and eat' : 'A gum in flower nearby: climb up for the blossom') : sp === 'ibis' ? (food.kind === 'grubs' ? 'Soft lawn nearby: probe for worms and grubs' : 'Shallows by the bank: wade in and probe for crayfish') : sp === 'duck' ? (food.kind === 'weed' ? 'Water plants near the bank: go and dabble' : 'Seed on a lawn near the water: go and graze') : sp === 'cockatoo' ? (food.kind === 'lawn' ? 'Fresh seed on a lawn nearby: go and forage' : 'Gum nuts are down under a tree nearby: go and feed') : (food.kind === 'fig' ? 'Figs are ripe on a tree nearby: go and eat' : 'A gum is in flower nearby: go and feed'),
      skill: 'foraging', target: () => food, check: () => g.lastFedNode === food.id, init: () => { food.found = true; } });
    if (g.needs.on && g.needs.v.water < 50) out.push({ id: 'water', text: sp === 'duck' ? 'You’re getting thirsty: get on the water and drink' : sp === 'cockatoo' || sp === 'ibis' ? 'You’re getting thirsty: drink at the river bank' : 'You’re getting thirsty: skim the river', skill: 'knowledge', target: () => g.riverPoint(), check: () => g.lastDrinkT > (this.t0 || 0) });
    if (c.scale && sp === 'cockatoo' && c.h > c.sunset - 1.3 && c.h < c.sunset + 0.5) out.push({ id: 'roost', text: 'Evening: join the flock in the roost tree', skill: 'social', target: () => g.flock.roostPos(), check: () => a.state === 'perch' && a.site?.tree === g.flock.roostTree });
    if (c.scale && sp === 'flyingfox' && c.hoursUntil(c.sunrise) > 0 && c.hoursUntil(c.sunrise) < 1.5) out.push({ id: 'dawn', text: 'Dawn is coming: get back to the camp', skill: 'knowledge', target: () => ({ x: CAMP.x, z: CAMP.z }), check: () => a.state === 'hang' && Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z) < CAMP.r });
    const E = g.eco, k = a.contact;
    if (sp === 'duck' && !g.ducks.joined && g.ducks.birds.some(b => Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) < 250)) out.push({ id: 'ducks', text: 'Other ducks are on the river: swim over and quack to join them', skill: 'social', target: () => g.ducks.centre(), check: () => g.ducks.joined && g.ducks.nearPlayer(a, 20) >= 1, done: 'Paddling with the other ducks' });
    if (sp === 'waterdragon') {                                 // warmth and a branch over the water
      if (g.warmth < 45 && !g.clock.isNight) { const p = g.kit.sunnySpot(); if (p) out.push({ id: 'warm', text: 'Cool and slow: find a sunny spot and bask', skill: 'knowledge', target: () => p, check: () => g.warmth >= 60, done: 'Warm again' }); }
      const b0 = rec.stats.branchBasks || 0, wb = g.kit.waterBranch(); if (wb && !g.clock.isNight) out.push({ id: 'branch', text: 'A branch hangs out over the water: climb out and bask on it', skill: 'knowledge', target: () => wb.top, check: () => (rec.stats.branchBasks || 0) > b0, done: 'Basking over the river' });
    }
    if (sp === 'kookaburra') {                                  // hunting perches, a catch, the patrol, the family's chorus, an intruder
      const L0 = (rec.stats.huntPerches || []).length, hp = g.kit.huntPerch(true);
      if (hp) out.push({ id: 'huntperch', text: 'Find a new hunting perch: a low branch with open ground below. Keep still and watch', skill: 'knowledge', target: () => hp.top, check: () => (rec.stats.huntPerches || []).length > L0, done: 'A new hunting perch' });
      const c0 = rec.stats.catches || 0; if (!c.isNight) out.push({ id: 'catch', text: 'Hunt: watch the ground from a perch, then pounce', skill: 'hunting', check: () => (rec.stats.catches || 0) > c0, done: 'A good catch' });
      const K = g.kookas, old = K.sectors.map((p, i) => ({ p, i, t: g.sectorT[i] ?? -1e9 })).sort((u, v) => u.t - v.t)[0];
      if (old && g.t - old.t > 120 && !c.isNight) out.push({ id: 'patrol', text: 'Patrol: you haven’t perched in this part of the territory for a while', skill: 'knowledge', target: () => old.p, check: () => (g.sectorT[old.i] ?? -1e9) > this.t0, done: 'Territory patrolled' });
      if (K.intruding) out.push({ id: 'rival', text: 'An intruder from next door is in your territory: fly close and laugh', skill: 'social', target: () => K.rival.pos, check: () => !K.intruding, done: 'Intruder seen off' });
      const ch0 = rec.stats.choruses || 0; if (c.scale && ((c.h > c.sunrise - 0.2 && c.h < c.sunrise + 1) || (c.h > c.sunset - 1 && c.h < c.sunset))) out.push({ id: 'chorus', text: 'Your family is laughing: join in (Call) close to them', skill: 'social', target: () => K.centre(), check: () => (rec.stats.choruses || 0) > ch0, done: 'Laughing together' });
    }
    if (sp === 'possum') {                                      // canopy routes and dens
      const c0 = rec.stats.crossings || 0; if (a.state === 'perch' && g.animal.branch.leapTarget(a, g.env)) out.push({ id: 'cross', text: 'Cross to another tree through the branches, without touching the ground', skill: 'climbing', check: () => (rec.stats.crossings || 0) > c0, done: 'Across through the canopy' });
      const fd = (g.env.dens || []).filter(d => !d.occupied && !d.used).sort((u, v) => u.top.distanceTo(a.pos) - v.top.distanceTo(a.pos))[0];
      if (fd && fd.top.distanceTo(a.pos) < 200) out.push({ id: 'denfind', text: 'Find a new hollow and try it for size', skill: 'knowledge', target: () => fd.entrance, check: () => !!fd.used, init: () => { fd.found = true; }, done: 'A new hollow' });
    }
    if (sp === 'ibis') {                                        // nesting material for the colony; getting past people
      const st0 = rec.stats.sticks || 0, stick = g.res.nearest(a.pos, 'ibis', n => n.kind === 'sticks');
      if (stick || g.carry === 'stick') out.push({ id: 'sticks', text: 'Nesting: carry a stick to the colony tree', skill: 'knowledge', target: () => g.carry === 'stick' ? g.ibises.roostPos() : g.res.nearest(a.pos, 'ibis', n => n.kind === 'sticks'), check: () => (rec.stats.sticks || 0) > st0, init: () => { if (stick) stick.found = true; }, done: 'A stick for the nests' });
      const P = E?.humans.picnic, c0 = g.crossedAt ?? -1;
      if (P && P.state !== 'leaving' && Math.hypot(P.x - a.pos.x, P.z - a.pos.z) < 300) out.push({ id: 'picnic', text: 'A busy picnic ground: walk close past the blanket without being shooed', skill: 'social', target: () => E.humans.picnic, check: () => (g.crossedAt ?? -1) > c0, done: 'Past the picnic, unshooed' });
    }
    if (E && E.mode === 'full') {
      if (E.weather.phase === 'building' || E.weather.phase === 'storm') out.push({ id: 'storm', text: sp === 'duck' ? 'Storm coming: shelter on the water under the bank trees' : sp === 'cockatoo' || sp === 'ibis' ? 'Storm coming: shelter in a dense tree, close to the trunk' : 'Storm coming: hang up in a dense tree crown out of the rain', skill: 'knowledge',
        target: () => { if (k === 'water') return E.sheltered(a) ? null : E.shelterWater(a.pos); if (a.state === 'perch' || a.state === 'hang') { if (E.sheltered(a)) return null; } const s = (this._ss && g.t - this._ssT < 3) ? this._ss : (this._ssT = g.t, this._ss = E.shelterSite(a.pos, 140, false, k, k === 'top' ? 0.02 : 0.012)); return s ? s[k === 'top' ? 'top' : 'bottom'] : null; },
        check: () => (this.shelT = E.sheltered(a) && (a.state === 'perch' || a.state === 'hang' || a.state === 'swim') ? (this.shelT || 0) + this.dt : 0) > 8, done: 'Sheltered from the storm' });
      if (E.heat > 0.6) out.push({ id: 'shade', text: sp === 'duck' ? 'Hot afternoon: rest in the shade of the bank trees' : sp === 'cockatoo' || sp === 'ibis' ? 'Hot afternoon: rest in the shade, low inside a tree crown' : 'Hot afternoon: move down into the shade of the crown', skill: 'knowledge',
        target: () => { if (k === 'water') return E.shaded(a) ? null : E.shelterWater(a.pos); const s = E.shelterSite(a.pos, 120, true, k, k === 'top' ? 0.02 : 0.012); return E.shaded(a) || !s ? null : s[k === 'top' ? 'top' : 'bottom']; }, check: () => (this.shadeT = E.shaded(a) ? (this.shadeT || 0) + this.dt : 0) > 20, done: 'Cooling off in the shade' });
      const scraps = g.res.nodes.find(n => n.kind === 'scraps' && n.uses > 0);
      if (sp === 'cockatoo' && scraps && Math.hypot(scraps.x - a.pos.x, scraps.z - a.pos.z) < 500) out.push({ id: 'scraps', text: 'A picnic on the lawn: grab some scraps (bold birds get the best of it)', skill: 'foraging', target: () => scraps, check: () => g.lastFedNode === scraps.id, init: () => { scraps.found = true; }, done: 'Grabbed some picnic scraps' });
      const dog = E.threats.find(t => t.kind === 'dog' && g.flock.birds.some(b => b.state === 'ground' && Math.hypot(b.pos.x - t.x, b.pos.z - t.z) < 70));
      if (sp === 'cockatoo' && dog) { const t0 = g.t; out.push({ id: 'dogwarn', text: 'A dog is heading for the feeding flock: fly close and screech to warn them', skill: 'social', target: () => g.flock.centre(), check: () => (E.warned ?? -1) >= t0, done: 'Flock warned in time' }); }
    }
    if (a.state === 'fly' || a.state === 'perch' || a.state === 'hang') out.push({ id: 'rings', text: 'Agility: fly through the 3 rings ahead', skill: 'flight', init: () => { g.kit.rings(3); }, target: () => g.kit.ringRun?.next()?.c, check: () => g.kit.ringRun?.complete, cleanup: () => { g.kit.ringRun?.dispose(); g.kit.ringRun = null; } });
    return out;
  }
  update(dt) {
    const g = this.g; this.dt = dt; if (!(g.mode === 'free' && g.save.settings.suggestions || g.mode === 'survival') || g.bench) { if (this.cur) { this.cur.cleanup?.(); this.cur = null; } this.pending = null; return; }
    // urgent: a storm building, or new flowering after a storm (flying-fox)
    const E = g.eco, stormy = E && E.mode === 'full' && (E.weather.phase === 'building' || E.weather.phase === 'storm');
    if (stormy && this.cur?.id !== 'storm' && !this.stormShown) { const c = this.candidates().find(x => x.id === 'storm'); if (c) { this.cur?.cleanup?.(); this.cur = { ...c, age: 0 }; this.last = 'storm'; this.t0 = g.t; this.shelT = 0; this.stormShown = true; } }
    if (!stormy) this.stormShown = false;
    // a dog heading for the feeding flock: a short chance to warn them (cockatoo, close enough to help)
    if ((this.urgAcc = (this.urgAcc || 0) - dt) < 0 && !stormy && g.animal.species.id === 'cockatoo' && (this.urgAcc = 1) && this.cur?.id !== 'dogwarn' && this.cur?.id !== 'storm' && g.t - (this.dogT ?? -1e9) > 120 && g.flock.centre && Math.hypot(g.flock.centre().x - g.animal.pos.x, g.flock.centre().z - g.animal.pos.z) < 160) {
      const c = this.candidates().find(x => x.id === 'dogwarn'); if (c) { this.cur?.cleanup?.(); this.cur = { ...c, age: 0 }; this.last = 'dogwarn'; this.t0 = g.t; this.dogT = g.t; } }
    if (this.pending) { const P = this.pending; this.pending = null;
      if (P.id === 'den' && g.animal.species.id === 'possum') { const a = g.animal, d = (g.env.dens || []).filter(x => !x.occupied).sort((u, v) => u.top.distanceTo(a.pos) - v.top.distanceTo(a.pos))[0];
        if (d) { this.cur?.cleanup?.(); this.cur = { id: 'den', text: 'Dawn is coming: get into a free hollow', skill: 'knowledge', target: () => d.entrance, check: () => a.denned, done: 'Safe for the day', age: 0 }; d.found = true; this.last = 'den'; this.t0 = g.t; } }
      if (P.id === 'rival' && g.animal.species.id === 'kookaburra' && g.kookas.intruding) { const K = g.kookas; this.cur?.cleanup?.(); this.cur = { id: 'rival', text: 'An intruder from next door is in your territory: fly close and laugh', skill: 'social', target: () => K.rival.pos, check: () => !K.intruding, done: 'Intruder seen off', age: 0 }; this.last = 'rival'; this.t0 = g.t; }
      if (P.id === 'worms' && g.animal.species.id === 'ibis') { const t0 = g.t, a = g.animal, n = g.res.nearest(a.pos, 'ibis', x => x.kind === 'grubs');
        if (n) { this.cur?.cleanup?.(); this.cur = { id: 'worms', text: 'After the rain the worms are near the surface: probe a lawn', skill: 'foraging', target: () => n, check: () => g.lastFedNode?.startsWith?.('grubs') && g.lastFedT > t0, done: 'Worms after the rain', age: 0 }; n.found = true; this.last = 'worms'; this.t0 = g.t; } }
      if (P.id === 'bloom' && g.animal.species.id === 'flyingfox' && P.data?.length) { const born = P.data, ids = born.map(n => n.id), a = g.animal; const near = [...born].sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0];
        this.cur?.cleanup?.(); this.cur = { id: 'bloom', text: 'After the storm, other gums have come into flower: find one and feed', skill: 'foraging', target: () => near, check: () => ids.includes(g.lastFedNode), done: 'Found the new flowering', age: 0 }; near.found = true; this.last = 'bloom'; this.t0 = g.t; } }
    if (this.cur) {
      this.cur.age += dt;
      if (this.cur.id === 'storm' && !stormy) { this.cur = null; this.next = 20; return; }
      if (this.cur.id === 'dogwarn' && this.cur.age > 60) { this.cur = null; this.next = 30; return; }
      if (this.cur.id === 'chorus' && this.cur.age > 90) { this.cur = null; this.next = 30; return; }
      if (this.cur.check()) { g.addXP(this.cur.skill, this.cur.id === 'rings' ? 2 : 1); g.hud.toast(this.cur.done ? `Done: ${this.cur.done}` : `Done: ${this.cur.text.split(':')[0]}`, 1800); g.voices.grip(); this.cur.cleanup?.(); this.cur = null; this.done++; this.next = 30 + Math.random() * 40; }
      else if (this.cur.age > 240) { this.cur.cleanup?.(); this.cur = null; this.next = 30; }
      return;
    }
    if ((this.next -= dt) > 0) return;
    const c = this.candidates().filter(x => !(this.last === x.id && x.id !== 'roost' && x.id !== 'dawn'));
    const pri = c.find(x => x.id === 'storm' || x.id === 'dogwarn') || c.find(x => x.id === 'dawn' || x.id === 'roost' || x.id === 'water' || x.id === 'shade');
    const pick = pri || c[Math.floor(Math.random() * c.length)]; if (!pick) { this.next = 30; return; }
    this.cur = { ...pick, age: 0 }; this.last = pick.id; this.t0 = g.t; pick.init?.();
  }
  target() { return this.cur?.target?.() || null; }
}
