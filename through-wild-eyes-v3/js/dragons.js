// Eastern water dragons (Phase 7): the sun, body warmth, and a few AI dragons on the riverbank.
//
// Sun: daytime, no storm, and not under a tree crown or a roof. A water dragon warms up basking in the sun (keeping
// still), a little when moving in the sun, and cools in shade, in the water and at night. Warmth is a 0–100 game value,
// not a body temperature in degrees: cold makes it slow; too hot and it must cool off.
//
// AI dragons live along the bank near the dragon's start. They bask on the bank (adult males bob their heads and wave
// an arm now and then), move between basking spots, and when a person or dog comes close they run into the water,
// dive, and come back out a while later.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Animal } from './movement.js?v=bd88f6d8a1';
import { shadowNear } from './perf.js?v=bd88f6d8a1';

const HT = [27, 15, 15, 11, 21], RT = [6, 5, 8, 3.5, 8.5];           // tree model height and crown radius (m), as resources.js
export function inSun(env, clock, x, z, y, eco, ownTree = -1) {          // ownTree: the tree it is perched in (its own crown doesn't count)
  if (clock.h < clock.sunrise + 0.4 || clock.h > clock.sunset - 0.4) return false;
  if ((eco?.weather?.storm || 0) > 0.3) return false;
  if (env.roofAt(x, z) > -Infinity) return false;
  for (const ti of env.branches.treesNear(x, z, 12)) { if (ti === ownTree) continue; const t = env.trees[ti]; if (Math.hypot(t.x - x, t.z - z) < RT[t.t] * t.s * (ownTree >= 0 ? 0.55 : 0.8) && y < t.y + HT[t.t] * t.s * 0.92) return false; }
  return true;
}
// dry bank spots within 3 m of water, round a centre (basking places for AI dragons; insects live here too)
export function bankSpots(env, centre, R, n, seed) {
  let s = (seed % 2147483646) + 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [];
  for (let k = 0; k < 6000 && out.length < n; k++) {
    const x = centre.x + (rnd() - 0.5) * 2 * R, z = centre.z + (rnd() - 0.5) * 2 * R;
    if (env.overWater(x, z) || env.roofAt(x, z) > -Infinity || env.floor(x, z) > env.waterLevel + 2.5) continue;
    let w = null; for (let j = 0; j < 8 && !w; j++) { const wx = x + Math.cos(j * 0.785) * 2.5, wz = z + Math.sin(j * 0.785) * 2.5; if (env.swimmable(wx, wz)) w = { x: wx, z: wz }; }
    if (!w || out.some(o => Math.hypot(o.x - x, o.z - z) < 6)) continue; out.push({ x, z, water: w });
  }
  return out;
}

export class DragonNeighbours {
  constructor(env, scene, species, count, home, seed) {
    this.env = env; this.home = home; this.spots = bankSpots(env, home, 110, Math.max(14, count * 4), seed); this.list = [];
    for (let i = 0; i < count && i < this.spots.length; i++) {
      const a = new Animal(species, env, { ai: true, detail: 0.5 }); scene.add(a.model.root);
      a.brain = { spot: this.spots[i], mode: 'bask', t: 3 + Math.random() * 10, id: i, male: i % 2 === 0, under: 0 }; this.list.push(a); this.toSpot(a);
    }
  }
  get birds() { return this.list; }
  toSpot(a) { const p = a.brain.spot; a.placeOnGround(p.x, p.z, Math.atan2(-(p.water.x - p.x), -(p.water.z - p.z)) + Math.PI); a.submerged = false; a.brain.mode = 'bask'; }
  reset() { for (const a of this.list) { this.toSpot(a); a.brain.t = 3 + Math.random() * 10; a.brain.dispT = 0; a.call = 0; } }
  update(dt, cam, player, opts = {}) {
    const threats = opts.threats || [], night = !!opts.night;
    for (const a of this.list) {
      if (a.parked) { a.model.root.visible = false; continue; }   // Sandbox: a quiet park
      const B = a.brain, I = { x: 0, y: 0, sprint: false }, d2c = a.pos.distanceTo(cam.position); a.model.root.visible = d2c < 140; shadowNear(a, d2c); B.t -= dt;
      const steer = (x, z) => { const want = Math.atan2(-(x - a.pos.x), -(z - a.pos.z)), d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); I.x = Math.max(-1, Math.min(1, -d * 2)); I.y = Math.abs(d) < 1.2 ? 1 : 0.2; return Math.hypot(x - a.pos.x, z - a.pos.z); };
      // something big close by: a person, a dog, or a player animal that isn't another dragon
      const scare = threats.some(t => Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < (t.kind === 'dog' ? 9 : 4.5)) || (player && player.species.id !== 'waterdragon' && player.state !== 'fly' && player.pos.distanceTo(a.pos) < 3);
      if (scare && (B.mode === 'bask' || B.mode === 'walk') && a.state === 'ground') { B.mode = 'flee'; this.onEvent?.({ type: 'flee', a }); }
      if (B.mode === 'flee') {
        if (a.state === 'ground') { steer(B.spot.water.x, B.spot.water.z); I.sprint = true; }
        else if (a.state === 'swim') { a.submerged = true; B.mode = 'under'; B.under = 10 + Math.random() * 15; }
      } else if (B.mode === 'under') { B.under -= dt; if (B.under <= 0 && !scare) { a.submerged = false; B.mode = 'return'; } }
      else if (B.mode === 'return') {
        if (a.state === 'swim') { if (!a.act('ashore')) { steer(B.spot.x, B.spot.z); I.y = 0.6; } }
        else if (steer(B.spot.x, B.spot.z) < 0.6) { B.mode = 'bask'; B.t = 8 + Math.random() * 20; }
      } else if (B.mode === 'walk') { if (steer(B.spot.x, B.spot.z) < 0.6 || B.t < -20) { B.mode = 'bask'; B.t = 10 + Math.random() * 25; } }
      else if (B.mode === 'bask') {
        if (B.male && player?.species.id === 'waterdragon' && player.pos.distanceTo(a.pos) < 3 && (B.dispT || 0) <= 0) { a.call = 1.6; B.dispT = 6; this.onEvent?.({ type: 'display', a }); }
        if (B.male && Math.random() < dt * 0.04) a.call = 1.2;                // a head-bob now and then
        if (B.t <= 0 && !night) { const free = this.spots.filter(p => !this.list.some(o => o !== a && o.brain.spot === p)); if (free.length) { B.spot = free[Math.floor(Math.random() * free.length)]; B.mode = 'walk'; B.t = 0; } else B.t = 20; }
        a.basking = !night;
      }
      B.dispT = (B.dispT || 0) - dt; if (a.call > 0) a.call = Math.max(0, a.call - dt);
      if (d2c > 120 && B.mode === 'bask') { a.animate(dt, false); continue; }
      a.update(dt, I, {}); a.animate(dt, false);
    }
  }
}
