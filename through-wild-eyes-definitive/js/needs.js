// Needs and survival. Each need runs 0–100, where 100 is good: fed, watered, rested, healthy, safe.
// Rates are gameplay tuning, scaled by the chosen intensity. Failure is never graphic: an animal that runs out of
// health becomes "exhausted" and wakes later in a safe roost.
export const NEED_KEYS = ['food', 'water', 'energy', 'health', 'safety'];
export const NEED_LABEL = { food: 'Food', water: 'Water', energy: 'Energy', health: 'Health', safety: 'Safety' };
export const INTENSITY = {
  off:         { label: 'Off', k: 0, fail: false },
  relaxed:     { label: 'Relaxed', k: 0.5, fail: false, floor: 15 },        // meters move slowly and never fail
  normal:      { label: 'Normal', k: 1, fail: true },
  challenging: { label: 'Challenging', k: 1.6, fail: true, renew: 0.5 },     // faster drain, food grows back more slowly
  realistic:   { label: 'Realistic', k: 1, fail: true, renew: 0.5, slowTime: 0.25 },   // slower game clock and real-scale days
};

export class Needs {
  constructor() { this.v = { food: 80, water: 80, energy: 100, health: 100, safety: 90 }; this.level = 'off'; this.warn = ''; }
  set(level) { this.level = INTENSITY[level] ? level : 'off'; }
  get on() { return this.level !== 'off'; }
  reset(x = 80) { this.v = { food: x, water: x, energy: 100, health: 100, safety: 90 }; }
  get regenFactor() { return this.on && this.v.food < 20 ? 0.3 : 1; }
  add(k, d) { this.v[k] = Math.max(0, Math.min(100, this.v[k] + d)); }
  /* ctx: { state, flapping, species, hot (0..1 midday heat), safetyTarget, resting } — returns 'exhausted' once health hits 0 */
  update(dt, ctx) {
    const L = INTENSITY[this.level]; if (!L.k) return null; const v = this.v, k = L.k * dt;
    const flying = ctx.state === 'fly' || ctx.state === 'approach', resting = ctx.state === 'perch' || ctx.state === 'hang';
    this.add('food', -k * (0.11 + (flying ? 0.08 : 0)));
    this.add('water', -k * (0.09 + (flying ? 0.05 : 0)) * (1 + 0.5 * (ctx.hot || 0)));
    // energy is spent by the flight motor and recovered by resting (Animal); hunger slows recovery (see regenFactor)
    // safety eases towards what the situation allows (roost, open ground, people nearby, daylight for a bat)
    const st = ctx.safetyTarget ?? 80; this.add('safety', (st - v.safety) * Math.min(1, dt * (st < v.safety ? 0.9 : 0.35)));
    let dh = 0;
    if (v.food < 5) dh -= 0.35; if (v.water < 5) dh -= 0.35; if (v.energy <= 0) dh -= 0.15; if (v.safety < 12) dh -= 0.2;
    if (dh === 0 && v.food > 40 && v.water > 40 && resting) dh = 0.25;
    this.add('health', dh * k);
    if (L.floor) for (const n of NEED_KEYS) if (n !== 'energy') v[n] = Math.max(L.floor, v[n]);
    // most urgent warning, shown as a contextual prompt
    this.warn = v.health < 25 ? 'health' : v.water < 15 ? 'water' : v.food < 15 ? 'food' : v.safety < 25 ? 'safety' : v.energy < 10 ? 'energy' : '';
    if (L.fail && v.health <= 0) return 'exhausted';
    return null;
  }
}
