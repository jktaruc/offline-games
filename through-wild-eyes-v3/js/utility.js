// Phase 5 utility AI for the AI cockatoos. Each bird has its own needs and personality; at every decision it scores
// each action from 0 to 1 and takes the best, with a small bias towards what it is already doing (so it does not
// dither). The scores are plain functions of the situation, so tests can check them directly.
//
//   flee      a threat inside this bird's flight distance (bold birds let people come closer); handled before scoring
//   shelter   a storm: into a dense crown near the trunk
//   shade     a hot afternoon: low inside a crown
//   drink     thirst: the river bank
//   forage    hunger, best in the morning and late afternoon, and only with a lookout up in a tree
//   scavenge  picnic scraps: hungry and bold birds only, less so with a dog about
//   lookout   flockmates feeding on the ground with nobody watching
//   regroup   too far from the flock
//   explore   curiosity: another tree in the home range (may find a new feeding spot)
//   rest      tired, or nothing better to do
import { seeded } from './ecology.js?v=bd88f6d8a1';

const clamp01 = v => Math.max(0, Math.min(1, v)), ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ACTIONS = ['flee', 'shelter', 'shade', 'drink', 'forage', 'scavenge', 'lookout', 'regroup', 'explore', 'rest'];

export function newBrain(i, seed) {
  const r = seeded(seed * 97 + i * 131 + 7);
  return { needs: { food: 0.45 + r() * 0.4, water: 0.5 + r() * 0.4, energy: 0.7 + r() * 0.3 }, pers: { bold: 0.25 + r() * 0.65, curious: 0.2 + r() * 0.7, social: 0.4 + r() * 0.5 }, action: 'rest', scores: {} };
}
// flight initiation distance (m): the threat's own reach (a person ~7 m, a chasing dog 26 m, a crew's chainsaw the
// whole tree and more) scaled by boldness. A bird up in a tree only minds noise from a tree crew.
export function flightDistance(brain, t, perched) { if (perched && t.kind !== 'crew') return 0; return t.r * (1.3 - 0.6 * brain.pers.bold); }

// ctx: { threat (nearest {kind,d} or null), storm, heat, sheltered, shaded, feeding (clock window), lookout (another
// bird perched near the feeders), foragersUnwatched, picnic, dogNear, distFlock, night, onGround, perched }
export function score(brain, ctx) {
  const N = brain.needs, P = brain.pers, hunger = 1 - N.food, thirst = 1 - N.water, tired = 1 - N.energy;
  const s = {
    flee: ctx.threat && ctx.threat.d < flightDistance(brain, ctx.threat, ctx.perched) ? 1 : 0,
    shelter: ctx.storm > 0.25 ? (ctx.sheltered ? 0.2 : 0.45 + 0.5 * ctx.storm) : 0,
    shade: ctx.heat > 0.55 && !ctx.shaded ? 0.35 + 0.45 * ctx.heat - 0.3 * hunger : 0,
    drink: Math.pow(thirst, 1.6) * (1 + 0.4 * ctx.heat) * 0.95,
    forage: Math.pow(hunger, 1.4) * (ctx.feeding ? 1 : 0.6) * (ctx.lookout ? 1 : 0.55) * (1 - 0.7 * ctx.storm) * (ctx.dogNear ? 0.3 : 1),
    scavenge: ctx.picnic ? hunger * P.bold * 1.2 * (ctx.dogNear ? 0.25 : 1) * (1 - ctx.storm) : 0,
    lookout: ctx.foragersUnwatched ? 0.72 * (0.5 + 0.5 * N.energy) : 0,
    regroup: P.social * ss(35, 100, ctx.distFlock),
    explore: P.curious * 0.25 * N.energy * (1 - ctx.storm) * (ctx.night ? 0 : 1),
    rest: 0.22 + 0.7 * tired + (ctx.night ? 0.8 : 0) + (ctx.sheltered && ctx.storm > 0.25 ? 0.6 : 0),
  };
  for (const k of ACTIONS) s[k] = clamp01(s[k]);
  return s;
}
export function choose(brain, ctx) {
  const s = score(brain, ctx); let best = 'rest', bs = -1;
  for (const k of ACTIONS) { const v = s[k] + (k === brain.action ? 0.08 : 0); if (v > bs) { bs = v; best = k; } }
  brain.scores = s; brain.action = best; return best;
}
// needs drift with what the bird is doing (real seconds; slow, so a bird's day has a rhythm)
export function tickNeeds(brain, dt, state, doing, heat) {
  const N = brain.needs;
  N.food = clamp01(N.food - dt / 420 + (doing === 'feeding' ? dt / 18 : 0));
  N.water = clamp01(N.water - dt / 600 * (1 + heat) + (doing === 'drinking' ? dt / 6 : 0));
  N.energy = clamp01(N.energy + (state === 'fly' ? -dt / 100 : dt / 70));
}
