// Optional objectives in Free Roam and Survival, built from what is happening in the world: a place you haven't
// been, food you've noticed, thirst, the evening roost or the dawn return, or a short agility run. They never block
// play. Tap the objective card (or press X) to skip one.
import { CAMP } from './ambient.js?v=abf68b99c5';

export class Dynamic {
  constructor(g) { this.g = g; this.cur = null; this.next = 40; this.done = 0; }
  skip() { if (!this.cur) return; this.cur.cleanup?.(); this.cur = null; this.next = 45; this.g.hud.toast('Objective skipped', 1200); }
  candidates() {
    const g = this.g, a = g.animal, sp = a.species.id, rec = g.rec(), c = g.clock, out = [];
    const place = g.landmarks.filter(l => !rec.discoveries.includes(l.id)).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0];
    if (place && Math.hypot(place.x - a.pos.x, place.z - a.pos.z) < 800) out.push({ id: 'place', text: `Explore: ${g.placeLabel(place.id)}`, skill: 'knowledge', target: () => ({ x: place.x, z: place.z }), check: () => rec.discoveries.includes(place.id) });
    const kinds = sp === 'cockatoo' ? ['lawn', 'gumnut'] : ['blossom', 'fig'];
    const food = g.res.nodes.filter(n => kinds.includes(n.kind) && n.uses > 0).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[sp === 'cockatoo' ? 1 : 2];
    if (food) out.push({ id: 'food', text: sp === 'cockatoo' ? (food.kind === 'lawn' ? 'Fresh seed on a lawn nearby: go and forage' : 'Gum nuts are down under a tree nearby: go and feed') : (food.kind === 'fig' ? 'Figs are ripe on a tree nearby: go and eat' : 'A gum is in flower nearby: go and feed'),
      skill: 'foraging', target: () => food, check: () => g.lastFedNode === food.id, init: () => { food.found = true; } });
    if (g.needs.on && g.needs.v.water < 50) out.push({ id: 'water', text: sp === 'cockatoo' ? 'You’re getting thirsty: drink at the river bank' : 'You’re getting thirsty: skim the river', skill: 'knowledge', target: () => g.riverPoint(), check: () => g.lastDrinkT > (this.t0 || 0) });
    if (c.scale && sp === 'cockatoo' && c.h > c.sunset - 1.3 && c.h < c.sunset + 0.5) out.push({ id: 'roost', text: 'Evening: join the flock in the roost tree', skill: 'social', target: () => g.flock.roostPos(), check: () => a.state === 'perch' && a.site?.tree === g.flock.roostTree });
    if (c.scale && sp === 'flyingfox' && c.hoursUntil(c.sunrise) > 0 && c.hoursUntil(c.sunrise) < 1.5) out.push({ id: 'dawn', text: 'Dawn is coming: get back to the camp', skill: 'knowledge', target: () => ({ x: CAMP.x, z: CAMP.z }), check: () => a.state === 'hang' && Math.hypot(a.pos.x - CAMP.x, a.pos.z - CAMP.z) < CAMP.r });
    if (a.state === 'fly' || a.state === 'perch' || a.state === 'hang') out.push({ id: 'rings', text: 'Agility: fly through the 3 rings ahead', skill: 'flight', init: () => { g.kit.rings(3); }, target: () => g.kit.ringRun?.next()?.c, check: () => g.kit.ringRun?.complete, cleanup: () => { g.kit.ringRun?.dispose(); g.kit.ringRun = null; } });
    return out;
  }
  update(dt) {
    const g = this.g; if (!(g.mode === 'free' || g.mode === 'survival') || g.bench) { if (this.cur) { this.cur.cleanup?.(); this.cur = null; } return; }
    if (this.cur) {
      this.cur.age += dt;
      if (this.cur.check()) { g.addXP(this.cur.skill, this.cur.id === 'rings' ? 2 : 1); g.hud.toast(`Done: ${this.cur.text.split(':')[0]}`, 1800); g.voices.grip(); this.cur.cleanup?.(); this.cur = null; this.done++; this.next = 30 + Math.random() * 40; }
      else if (this.cur.age > 240) { this.cur.cleanup?.(); this.cur = null; this.next = 30; }
      return;
    }
    if ((this.next -= dt) > 0) return;
    const c = this.candidates().filter(x => !(this.last === x.id && x.id !== 'roost' && x.id !== 'dawn'));
    const pri = c.find(x => x.id === 'dawn' || x.id === 'roost' || x.id === 'water');
    const pick = pri || c[Math.floor(Math.random() * c.length)]; if (!pick) { this.next = 30; return; }
    this.cur = { ...pick, age: 0 }; this.last = pick.id; this.t0 = g.t; pick.init?.();
  }
  target() { return this.cur?.target?.() || null; }
}
