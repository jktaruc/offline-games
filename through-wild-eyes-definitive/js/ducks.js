// AI Pacific black ducks and ducklings (Phase 6). They replace the shared park's placeholder ducks (hidden at runtime;
// the shared module is unchanged).
//   DuckFlock  a few adult ducks on the river. They use the same Animal controller and SwimMotor as the player duck.
//              Each one paddles about its stretch of river, tips up to feed (more at water plants), rests, and keeps
//              its distance: people on the bank make it swim out; a dog close by makes it spring up and fly to
//              quieter water. A player duck that quacks near them is joined, and they paddle along behind it.
//   Ducklings  a brood that follows its parent in a line on the water and waddles after it on a bank. Ducklings
//              cannot fly: if the parent flies off they wait, peeping, where they are.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Animal } from './movement.js?v=90fa890cc6';
import { makeDuckling } from './models/duck.js?v=90fa890cc6';
import { shadowNear } from './perf.js?v=90fa890cc6';

const V = THREE.Vector3, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// a swimmable point near (x, z), searching outwards in rings
export function waterNear(env, x, z, maxR = 120) {
  if (env.swimmable(x, z)) return { x, z };
  for (let r = 4; r <= maxR; r += 4) for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2, px = x + Math.cos(t) * r, pz = z + Math.sin(t) * r; if (env.swimmable(px, pz) && env.swimmable(px + 2, pz) && env.swimmable(px - 2, pz) && env.swimmable(px, pz + 2) && env.swimmable(px, pz - 2)) return { x: px, z: pz }; }
  return null;
}

export class DuckFlock {
  constructor(env, scene, species, count, home, fx) {
    this.env = env; this.fx = fx; this.home = { ...home }; this.birds = []; this.frame = 0; this.joined = false; this.res = null; this.eco = null; this.events = [];
    this.I = { x: 0, y: 0, flap: false, ascend: false, descend: false, lookX: 0, lookY: 0, zoom: 1, sprint: false };
    for (let i = 0; i < count; i++) {
      const a = new Animal(species, env, { ai: true, detail: 0.45 }); scene.add(a.model.root);
      const p = waterNear(env, home.x + (i - count / 2) * 6, home.z + (i % 2) * 5) || home; a.placeOnWater(p.x, p.z, i * 1.7);
      a.brain = { rest: 2 + i * 1.5, tx: p.x, tz: p.z, mode: 'rest', dabble: 0, off: { x: (i % 3 - 1) * 1.4, z: 1.2 + Math.floor(i / 3) * 1.2 }, fled: 0 };
      this.birds.push(a);
    }
  }
  emit(type, d = {}) { this.events.push({ type, ...d }); if (this.events.length > 40) this.events.shift(); this.onEvent?.({ type, ...d }); }
  reset(home) { this.home = { ...home }; this.joined = false; this.birds.forEach((a, i) => { const p = waterNear(this.env, home.x + (i - 1) * 6, home.z + (i % 2) * 5) || home; a.placeOnWater(p.x, p.z, i); a.brain.rest = 2 + i; a.brain.mode = 'rest'; a.brain.tx = p.x; a.brain.tz = p.z; a.feedT = 0; }); }
  join(player) { this.joined = true; for (const a of this.birds) if (a.pos.distanceTo(player.pos) < 60) a.brain.rest = 0; }
  nearPlayer(p, r) { return this.birds.filter(a => a.pos.distanceTo(p.pos) < r).length; }
  centre() { const c = { x: 0, z: 0 }; for (const a of this.birds) { c.x += a.pos.x; c.z += a.pos.z; } c.x /= this.birds.length; c.z /= this.birds.length; return c; }
  // where to paddle next: somewhere else on its stretch of river, often towards water plants
  pick(a) {
    const env = this.env, B = a.brain;
    const weed = this.res?.nodes.filter(n => n.kind === 'weed' && n.uses > 0 && Math.hypot(n.x - this.home.x, n.z - this.home.z) < 140);
    if (weed?.length && Math.random() < 0.45) { const n = weed[Math.floor(Math.random() * weed.length)]; const p = waterNear(env, n.x + (Math.random() - 0.5) * 3, n.z + (Math.random() - 0.5) * 3, 12); if (p) { B.tx = p.x; B.tz = p.z; B.toWeed = true; return true; } }
    for (let k = 0; k < 8; k++) { const ang = Math.random() * 6.283, r = 10 + Math.random() * 45, x = this.home.x + Math.cos(ang) * r, z = this.home.z + Math.sin(ang) * r; if (env.swimmable(x, z)) { B.tx = x; B.tz = z; B.toWeed = false; return true; } }
    return false;
  }
  update(dt, cam, player, opts = {}, voices) {
    this.frame++; const env = this.env, eco = this.eco, I = this.I;
    const leader = this.joined && player && player.species.id === 'duck' && player.state === 'swim' ? player : null;
    this.birds.forEach((a, i) => {
      if (a.parked) { a.model.root.visible = false; return; }   // Sandbox: a quiet park
      const dc = a.pos.distanceTo(cam.position), far = dc > 100; a.model.root.visible = dc < 220; shadowNear(a, dc);
      const step = far ? 3 : 1; if ((this.frame + i) % step) return; const sdt = dt * step, B = a.brain;
      I.x = I.y = 0; I.flap = false; I.sprint = false;
      B.rest -= sdt;
      // threats: people on a bank or at the water's edge make a duck swim out; a dog close by, or anything very close
      // while it is ashore, puts it in the air
      const th = eco ? eco.threatNear(a.pos, 1.0) : null;
      if (th && a.state !== 'fly' && a.state !== 'approach') {
        const dx = a.pos.x - th.x, dz = a.pos.z - th.z, d = Math.hypot(dx, dz) || 1;
        if ((th.kind === 'dog' && d < (th.chasing ? 18 : 10)) || (a.state === 'ground' && d < th.r)) {
          a.feedT = 0; if (a.state === 'ground' || a.state === 'swim') { a.act('takeoff'); B.mode = 'flee'; B.fled = 0; const p = waterNear(env, a.pos.x + dx / d * 70, a.pos.z + dz / d * 70, 60) || waterNear(env, this.home.x, this.home.z); if (p) { B.tx = p.x; B.tz = p.z; }
            this.fx?.splash(a.pos.x, a.pos.z, 18, 0.9); if (voices && dc < 80) voices.quack?.(0.6 * (1 - dc / 80), 3); if (dc < 150) this.emit('flush', { kind: th.kind, x: a.pos.x, z: a.pos.z }); }
        } else if (a.state === 'swim' && d < th.r * 1.6 && B.mode !== 'away') { const p = waterNear(env, a.pos.x + dx / d * 14, a.pos.z + dz / d * 14, 10); if (p) { B.tx = p.x; B.tz = p.z; B.mode = 'away'; B.rest = 6; a.feedT = 0; } }
      }
      if (a.state === 'swim') {
        if (leader && Math.hypot(a.pos.x - leader.pos.x, a.pos.z - leader.pos.z) < 80 && B.mode !== 'flee') {
          // paddle in loose formation behind the player
          const f = { x: -Math.sin(leader.yaw), z: -Math.cos(leader.yaw) }, r = { x: -f.z, z: f.x };
          B.tx = leader.pos.x - f.x * (1.6 + B.off.z) + r.x * B.off.x; B.tz = leader.pos.z - f.z * (1.6 + B.off.z) + r.z * B.off.x; B.mode = 'follow';
          if (a.feedT <= 0 && leader.feedT > 0 && Math.random() < sdt * 0.8) a.startFeed(3 + Math.random() * 3);   // dabble when the leader does
        } else if (B.rest <= 0 && B.mode !== 'paddle') {
          if (B.mode === 'follow') B.mode = 'rest';
          const roll = Math.random();
          if (roll < 0.5 && this.pick(a)) { B.mode = 'paddle'; B.rest = 30; }
          else if (roll < 0.85) { a.startFeed(4 + Math.random() * 6); B.mode = 'dabble'; B.rest = 8 + Math.random() * 6; }
          else { B.mode = 'rest'; B.rest = 6 + Math.random() * 10; }
        }
        if ((B.mode === 'paddle' || B.mode === 'away' || B.mode === 'follow') && a.feedT <= 0) {
          const dx = B.tx - a.pos.x, dz = B.tz - a.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), dy = wrap(want - a.yaw);
          I.x = Math.max(-1, Math.min(1, -dy * 2)); I.y = d > 0.6 ? Math.min(1, 0.3 + d * 0.15) * (Math.abs(dy) < 1.4 ? 1 : 0.2) : 0;
          if (B.mode === 'follow' && d > 6) I.sprint = true;
          if (d < 0.7 && B.mode !== 'follow') { if (B.toWeed) { a.startFeed(5 + Math.random() * 5); B.mode = 'dabble'; B.rest = 10; } else { B.mode = 'rest'; B.rest = 4 + Math.random() * 8; } }
        }
        if (Math.random() < sdt * 0.02 && voices && dc < 60) { a.call = 1; voices.quack?.(0.35 * (1 - dc / 60), 1 + Math.floor(Math.random() * 3)); }
      } else if (a.state === 'fly') {
        // fly to quieter water, then land on it
        B.fled += sdt; const dx = B.tx - a.pos.x, dz = B.tz - a.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), dy = wrap(want - a.yaw);
        const ty = env.waterLevel + Math.min(18, 4 + d * 0.2);
        I.x = Math.max(-1, Math.min(1, -dy * 1.6)); I.y = Math.max(-1, Math.min(1, (ty - a.pos.y) * 0.25)); I.flap = true;
        if ((d < 40 && B.fled > 2.5) || B.fled > 25) { if (a.act('land')) B.mode = 'landing'; }
      } else if (a.state === 'ground') {
        const p = waterNear(env, a.pos.x, a.pos.z, 30);                   // walk back to the water
        if (p) { const dx = p.x - a.pos.x, dz = p.z - a.pos.z, want = Math.atan2(-dx, -dz); I.x = Math.max(-1, Math.min(1, -wrap(want - a.yaw) * 2)); I.y = 0.8; }
      }
      if (a.state === 'swim' && B.mode === 'landing') { B.mode = 'rest'; B.rest = 4; this.home = { x: (this.home.x * 3 + a.pos.x) / 4, z: (this.home.z * 3 + a.pos.z) / 4 }; }
      const st0 = a.state;
      a.update(sdt, I, { assist: true, meters: false });
      if (st0 !== 'swim' && a.state === 'swim') this.fx?.splash(a.pos.x, a.pos.z, 16, 0.8);
      a.events.length = 0;
      { a.animate(sdt, false); if (a.model.root.visible) this.fx?.trail(a, sdt); }   // (far animals already update every third frame; the old extra check froze all but the first)
    });
  }
}

export class Ducklings {
  constructor(env, scene, n, fx) {
    this.env = env; this.fx = fx; this.list = []; this.trail = []; this.scene = scene; this.t = 0; this.peep = 0;
    for (let i = 0; i < n; i++) { const m = makeDuckling(.6, this.list[0]?.m); scene.add(m.root); this.list.push({ m, pos: new V(), yaw: 0, walk: 0, phase: i * 1.3, mode: 'swim' }); }
  }
  place(x, z, yaw = 0) { const env = this.env; this.trail = []; this.list.forEach((d, i) => { const p = { x: x + Math.sin(yaw) * (0.5 + i * 0.35), z: z + Math.cos(yaw) * (0.5 + i * 0.35) }; d.pos.set(p.x, env.swimmable(p.x, p.z) ? env.waterLevel : env.floor(p.x, p.z), p.z); d.yaw = yaw; d.mode = env.swimmable(p.x, p.z) ? 'swim' : 'ground'; }); }
  dispose() {
    for (const d of this.list) this.scene.remove(d.m.root);
    const first = this.list[0]?.m;
    if (first) {
      first.body.children[0].geometry.dispose();
      first.head.geometry.dispose();
      first.head.material.dispose();
    }
    this.list = [];
  }
  // within r metres of the parent (all of them)
  allNear(p, r) { return this.list.every(d => Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r); }
  update(dt, parent, voices) {
    this.t += dt; const env = this.env;
    // the parent leaves a breadcrumb trail; each duckling heads for a point a little further back along it
    const onWater = parent.state === 'swim', onLand = parent.state === 'ground', leading = onWater || onLand;
    if (leading) { const last = this.trail[this.trail.length - 1]; if (!last || Math.hypot(last.x - parent.pos.x, last.z - parent.pos.z) > 0.12) { this.trail.push({ x: parent.pos.x, z: parent.pos.z }); if (this.trail.length > 400) this.trail.shift(); } }
    this.list.forEach((d, i) => {
      let tx = d.pos.x, tz = d.pos.z;
      if (leading && this.trail.length) { const k = Math.max(0, this.trail.length - 1 - (4 + i * 3)); tx = this.trail[k].x; tz = this.trail[k].z; }
      const dx = tx - d.pos.x, dz = tz - d.pos.z, dist = Math.hypot(dx, dz), sp = Math.min(dist * 2.2, 1.4);
      if (dist > 0.05) { const nx = d.pos.x + dx / dist * sp * dt, nz = d.pos.z + dz / dist * sp * dt, wet = env.swimmable(nx, nz);
        if (wet || env.floor(nx, nz) < env.waterLevel + 0.9) { d.pos.x = nx; d.pos.z = nz; d.mode = wet ? 'swim' : 'ground'; }
        d.yaw += wrap(Math.atan2(-dx, -dz) - d.yaw) * Math.min(1, dt * 6); }
      d.pos.y = d.mode === 'swim' ? env.waterLevel : env.floor(d.pos.x, d.pos.z); d.walk = sp;
      d.m.root.position.copy(d.pos);
      d.m.root.rotation.y = d.yaw;
      const bearing = Math.atan2(d.pos.x - parent.pos.x, d.pos.z - parent.pos.z);
      const look = leading && (parent.call || sp < .32) ? wrap(bearing - d.yaw) : 0;
      d.m.pose({ dt, time: this.t, mode: d.mode, walk: d.walk, phase: d.phase, look });
      if (d.mode === 'swim' && sp > 0.2 && Math.random() < dt * 1.5) this.fx?.ring(d.pos.x, d.pos.z, 0.22, 1.0, 0.05);
    });
    // peeping: more often when the parent is far away
    const far = this.list.length && !this.allNear(parent.pos, 6);
    if (voices && (this.peep -= dt) < 0) { this.peep = far ? 0.5 + Math.random() * 0.8 : 2.5 + Math.random() * 3; const dc = this.list.length ? Math.hypot(this.list[0].pos.x - parent.pos.x, this.list[0].pos.z - parent.pos.z) : 99; if (dc < 60) voices.peep?.(far ? 0.6 : 0.3); }
  }
}
