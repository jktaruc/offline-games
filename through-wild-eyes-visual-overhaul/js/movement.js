import {mealPose} from './ronin-wildlife/family-motion.js?v=4830a810e6';
import {socialFrame} from './ronin-wildlife/social-motion.js?v=4830a810e6';
import { Wingbeat, flightStep } from './ronin-wildlife/flight.js?v=4830a810e6';
import { observer } from './ronin-wildlife/stance.js?v=4830a810e6';
import { footSupport } from './ronin-wildlife/contact.js?v=4830a810e6';
import { barkSupport, branchStep } from './ronin-wildlife/contact.js?v=4830a810e6';
// Shared movement components and the animal controller.
//
// Each motor owns one way of moving and reads its numbers from the species definition, so species differ in
// mechanics, not only in looks:
//   FlightMotor   powered flight, gliding, banking, climb/dive, stall (advanced), collisions, energy use
//   ApproachMotor assisted landing on a branch top, a branch underside (with the bat's flip) or the ground
//   BranchMotor   standing on a branch (cockatoo) or hanging beneath it (flying-fox); sidling, turning, clambering
//   GroundMotor   waddling or hopping (cockatoo), crawling on thumbs and feet (flying-fox); walking on roofs
//   ClimbMotor    climbing a trunk (flying-fox) to get high enough to drop into flight
//   SwimMotor     paddling on the water surface with momentum (duck); walking out up a low bank; dabbling in place
//   PounceMotor   a kookaburra's drop from a perch on to prey on the ground, steerable on the way down
// Frame: x east, z south, y up; forward = (−sin yaw, −cos yaw).
import {clearance} from './north-edge.js?v=4830a810e6';
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const V = THREE.Vector3, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (k, dt) => 1 - Math.exp(-k * dt);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const fwd = (yaw, out = new V()) => out.set(-Math.sin(yaw), 0, -Math.cos(yaw));
const TRUNK_R = [0.45, 0.35, 1.0, 0.35, 0.6], TREE_H = [27, 15, 15, 11, 21], CROWN_R = [6, 5, 8, 3.5, 8.5];
export { TREE_H, CROWN_R };

// Use the folded body for clearance. Flexible wing tips and soft foliage
// are allowed to brush. AI moving towards the player uses the same guard.
// The branch rig tracks feet. During the final metre of landing, move
// the bark probe to the body above the grip (bird) or below it (fox).
const bodyOffset=kind=>kind==='top' ? .13 : kind==='bottom' ? -.15 : 0;
const gripHeight=(kind,p,to)=>bodyOffset(kind)*(1-THREE.MathUtils.smoothstep(p.distanceTo(to),.1,1));
function barkOffset(a,p) {
  if(a.state==='perch' || a.state==='hang') return bodyOffset(a.contact);
  if(a.state!=='approach' || !a.approachTarget?.site) return 0;
  return gripHeight(a.contact,p,a.approachTarget.pos);
}

function blocked(a,env,p,q,r=.12,head=r,wood=true) {
  if(a.ai) return env.gripSpace?.approachesPlayer?.(a,p,q);
  if(a.species.id!=='cockatoo' && a.species.id!=='flyingfox') return false;
  return env.solidSpace?.crosses(p,q,r,head,wood,barkOffset(a,p),barkOffset(a,q)) || env.gripSpace?.crosses?.(a,p,q);
}

/* ------------------------------------------------------------------ flight */
export class FlightMotor {
  constructor(cfg, id) {
    this.c = cfg;
    this.deflectUntil = -Infinity;
    this.wing = id === 'cockatoo' || id === 'flyingfox' ? new Wingbeat(id) : null;
  }
  update(a, dt, I, env, o) {
    const F = a.F || this.c, x = clamp(I.x, -1, 1), y = clamp(I.y + (I.ascend ? 1 : 0) - (I.descend ? 1 : 0), -1, 1);
    a.boost = Math.max(0, a.boost - dt);
    const tired = o.meters && a.energy <= 0;
    a.flapping = (I.flap || a.boost > 0) && !(tired && a.boost <= 0 && Math.sin(a.t * 9) < 0.4);
    const thrust = tired ? 0.45 : 1;
    if (this.wing) {
      flightStep(a, this.wing, F, dt, x, y, I.analog, o.assist, thrust);
    } else {
      // target speed and vertical speed: flapping climbs; gliding sinks slowly and can trade speed for height
      let vT, vyT;
      if (a.flapping) { vT = F.cruise * (0.85 + 0.15 * thrust) - Math.min(0, y) * F.dive * 0.6; vyT = y >= 0 ? F.climb * thrust * (0.22 + 0.78 * y) : y * F.dive; }
      else { vT = F.glide - Math.min(0, y) * F.dive * 0.9; vyT = y >= 0 ? -F.sink + y * F.zoom * Math.max(0, a.speed - F.min) : -F.sink + y * F.dive; }
      const spring = a.boost > 0 && a.swimM;                                  // a duck's springing take-off goes up first, then forward
      if (spring) vT = Math.min(vT, F.min * 0.7);
      const k = F.accel / F.inertia;
      a.speed += (vT - a.speed) * damp(k * (a.speed > vT && !a.flapping ? 0.38 : 0.63), dt);
      if (!a.flapping && a.vy > 0) a.speed -= a.vy * dt * 0.9;               // a glide climb costs airspeed
      const stalled = !o.assist && a.speed < F.min;
      if (stalled) vyT -= 3.2;
      a.speed = clamp(a.speed, F.min * (o.assist ? 1 : 0.6) * (spring ? 0.4 : 1), F.max);
      a.vy += (vyT - a.vy) * damp(2.4 / F.inertia, dt);
      // banking turns; assisted flight levels the wings when the stick is centred
      const rT = -x * F.bank * (I.analog ? 0.72 + 0.28 * Math.abs(x) : 1);
      a.roll += (rT - a.roll) * damp((o.assist && Math.abs(x) < 0.05 ? 6 : 4.5) / F.inertia, dt);
      a.yaw += (a.roll / F.bank) * F.turn * Math.sqrt(clamp(a.speed / F.cruise, 0.35, 1.4)) * dt;
      a.pitch += (clamp(Math.atan2(a.vy, Math.max(1, a.speed)) * 0.85, -0.8, 0.6) + (stalled ? -0.3 : 0) - a.pitch) * damp(6, dt);
    }
    // Continue the bank away from a wall over several frames rather than
    // rotating the animal and chase view through 108 degrees in one tick.
    if (a.t < this.deflectUntil) {
      const delta = wrap(this.exitYaw - a.yaw);
      a.yaw += clamp(delta, -5 * dt, 5 * dt);
      a.roll += (clamp(delta, -.65, .65) * F.bank - a.roll) * damp(7, dt);
    }
    // move (wind drifts the animal a little)
    const f = fwd(a.yaw, a._f || (a._f = new V())), prev = a._prev || (a._prev = new V()); prev.copy(a.pos);
    // Wingbeats and glide speed are relative to the air. Apply the local
    // flow to world displacement only, so a rising column cannot consume
    // airspeed as if the player were pulling up. A dive cuts through it.
    const air = this.wing && !a.ai && a.wildAir;
    const spread = air && !a.boost && !a.dropTime ? Math.max(0, 1 + Math.min(0, y) * 1.5) : 0;
    a.pos.x += (f.x * a.speed + (air ? air.windX : env.wind.x * 0.6)) * dt;
    a.pos.z += (f.z * a.speed + (air ? air.windZ : env.wind.z * 0.6)) * dt;
    a.pos.y += (a.vy + (air ? air.lift * spread : 0)) * dt;
    a.dist += a.speed * dt;
    if (o.meters) {
      const saving = air ? air.glideSaving * spread : 0;
      a.energy = Math.max(0, a.energy - dt * (a.flapping ? F.cost.flap : F.cost.glide * (1 - saving)));
    }
    // ---- surroundings
    let floor = env.floor(a.pos.x, a.pos.z, a.pos.y), water = env.overWater(a.pos.x, a.pos.z);
    // assisted clearance: look ahead along the path and lift over rising ground and roofs (after Codex's cockatoo)
    if (o.assist && !a.wantLand) {
      // over the river the terrain model can sit above the water surface, so use the water surface there (or skimming lifts you off)
      const nearWater = water || floor < env.waterLevel + 3;
      // Apply one lift budget per step, independent of the number of
      // samples that hit the same obstacle. Nine hits used to stack.
      let liftTo = a.pos.y;
      for (let i = 2; i <= 18; i += 2) {
        const px = a.pos.x + f.x * i, pz = a.pos.z + f.z * i;
        const ahead = nearWater && env.overWater(px, pz) ? env.waterLevel : env.floor(px, pz, a.pos.y);
        liftTo = Math.max(liftTo, ahead + 0.7 - i * 0.55);
      }
      if (liftTo > a.pos.y) {
        a.pos.y = Math.min(liftTo, a.pos.y + dt * 6);
        a.vy = Math.max(a.vy, 0);
      }
    }
    const roof = env.roofAt(a.pos.x, a.pos.z, a.pos.y);
    if (a.pos.y < roof && prev.y >= roof) a.pos.y = roof + .1;
    const under = a.pos.y < roof && prev.y < a.pos.y &&
      env.roofAt(a.pos.x, a.pos.z, prev.y) <= prev.y;
    if (under) {
      a.pos.y = prev.y;
      a.vy = Math.min(0, a.vy);
    }
    const wall = !under && a.pos.y < roof;
    if (wall || blocked(a,env,prev,a.pos)) {
      // Keep moving horizontally when skimming over or under a deck.
      const height = a.pos.y;
      a.pos.y = prev.y;
      if (!wall && height !== prev.y && !blocked(a,env,prev,a.pos)) {
        a.vy = 0;
      } else {
        a.pos.copy(prev);
        if (a.t >= this.deflectUntil) {
          // Probe both shoulders so a glancing hit slides into clear air.
          const left = env.roofAt(prev.x + f.z, prev.z - f.x, prev.y);
          const right = env.roofAt(prev.x - f.z, prev.z + f.x, prev.y);
          const sign = left === right ? (a.roll < 0 ? -1 : 1) : (left < right ? 1 : -1);
          this.exitYaw = a.yaw + sign * Math.PI * .6;
          this.deflectUntil = a.t + .4;
          a.speed *= .4;
          a.emit('bump');
          if (o.meters) a.energy = Math.max(0, a.energy - 4);
        }
      }
      water = env.overWater(a.pos.x, a.pos.z);
    }
    // A rejected wall or slab must never become the floor under the animal.
    floor = env.floor(a.pos.x, a.pos.z, a.pos.y);
    // Keep the inexpensive stem slide for background flyers and the soft
    // crown drag for everyone. Players have already swept the real trunk.
    for (const ti of env.branches.treesNear(a.pos.x, a.pos.z, 12)) {
      const t = env.trees[ti], dx = a.pos.x - t.x, dz = a.pos.z - t.z, d = Math.hypot(dx, dz), h = TREE_H[t.t] * t.s;
      const r = env.branches.trunkR(t, a.pos.y - t.y) + 0.2;
      if ((!env.solidSpace || a.ai) && d < r && a.pos.y < t.y + h * 0.55 && d > 1e-4) { a.pos.x = t.x + dx / d * r; a.pos.z = t.z + dz / d * r; }
      const cy = t.y + h * 0.72, R = CROWN_R[t.t] * t.s;
      if (d < R * 0.85 && Math.abs(a.pos.y - cy) < R * 0.55) { a.speed *= 1 - dt * 0.9; a.inLeaves = 0.4; }
    }
    // ground and water
    const surface = water ? env.waterLevel : floor;
    if (water && a.pos.y < env.waterLevel + 0.9 && a.speed > 3 && a.species.id === 'flyingfox') a.emit('skim');   // low and fast over the river: a drink
    if (a.pos.y < surface + 0.3) {
      a.pos.y = surface + 0.3;
      if (water && a.swimM && !a.flapping && y < -0.3 && env.swimmable(a.pos.x, a.pos.z)) return 'swim';   // a swimmer glides in onto the water
      if (water) a.vy = Math.max(a.vy, 0.4);
      else if (a.vy < -2.5 && !o.assist) { a.speed *= 0.5; a.emit('bump'); }
      else if (!a.flapping && y < -0.3) return 'ground';            // glide in low with the stick held down: land on the ground
      a.vy = Math.max(a.vy, 0);
    }
    // stay over the park: gently turn back towards the centre near the edge
    const dc = Math.hypot(a.pos.x - env.center.x, a.pos.z - env.center.z);
    if (dc > env.radius) { const want = Math.atan2(-(env.center.x - a.pos.x), -(env.center.z - a.pos.z)); a.yaw += wrap(want - a.yaw) * dt * 1.2; a.turningBack = true; } else a.turningBack = false;
    if (a.pos.y > floor + 150) { a.pos.y = floor + 150; a.vy = Math.min(0, a.vy); }
    return null;
  }
}

/* ------------------------------------------------------------------ assisted approach (perch, hang or ground) */
// Path and clearance profile adapted from Codex's cockatoo prototype (wild-parramatta-park/motion.js, descend/follow).
export class ApproachMotor {
  start(a, target, env) {
    a.approach=this.plan(a,target,env);
  }
  plan(a, target, env) {
    const start = a.pos.clone(), to = target.pos.clone(), dx = to.x - start.x, dz = to.z - start.z, len = Math.hypot(dx, dz);
    const f = fwd(a.yaw), mid = new V(start.x + f.x * len * 0.39, (to.y + start.y) * 0.5 + (target.kind === 'bottom' ? -Math.min(2, len * 0.05) : 0), start.z + f.z * len * 0.39);
    const path = new THREE.QuadraticBezierCurve3(start, mid, to);
    const n = 80, arc = Math.min(1.85, len * 0.11), prof = [start.y];
    const wet = target.kind === 'water';
    for (let i = 1; i < n; i++) { const t = i / n, v = path.getPoint(t), fl = wet && env.overWater(v.x, v.z) ? env.waterLevel : env.floor(v.x, v.z, v.y);
      prof.push(Math.max(v.y + arc * Math.sin(Math.PI * t) * (target.kind === 'bottom' ? -0.4 : 1), fl + Math.min(0.6, len * (1 - t) * 0.19, len * t * 0.19))); }
    prof.push(to.y);
    const slope = Math.max(7, len * 0.78) / n;
    for (let i = 1; i < n; i++) prof[i] = Math.max(prof[i], prof[i - 1] - slope);
    for (let i = n - 1; i > 0; i--) prof[i] = Math.max(prof[i], prof[i + 1] - slope);
    for (let j = 0; j < 6; j++) { const c = prof.slice(); for (let i = 1; i < n; i++) prof[i] = Math.max(c[i], (c[i - 1] + 2 * c[i] + c[i + 1]) * 0.25); }
    const peak = Math.max(...prof), cruise = (a.F || a.species.flight).cruise;
    return { target, path, prof, t: 0, duration: Math.max(1.3, len / (cruise * (wet ? 0.65 : 0.8)) + 0.7, (2 * peak - start.y - to.y) / 6.5) };
  }
  point(A,t,out) {
    const next = A.path.getPoint(t,out), u = t * (A.prof.length - 1), i = Math.min(A.prof.length - 2, Math.floor(u));
    next.y = A.prof[i] + (A.prof[i + 1] - A.prof[i]) * (u - i);
    return next;
  }
  // Preview the actual bend and slope before advertising an ordinary
  // perch. A clear destination may have another limb across its approach.
  clear(a,site,env) {
    if(a.ai || !env.solidSpace || !gripSpace(a,env)) return true;
    const kind=a.contact,pos=site[kind],r=site.hollow ? .055 : .11;
    const route=this.plan(a,{pos,kind},env);
    const prev=this.prev ??= new V(), next=this.next ??= new V();
    prev.copy(a.pos);
    let offset=0;
    for(let i=1;i<=16;i++) {
      this.point(route,i/16,next);
      const end=gripHeight(kind,next,pos);
      if(env.solidSpace.crosses(prev,next,r,r,true,offset,end) ||
          env.gripSpace.props?.(prev,next,i===16 ? kind : 'air')) return false;
      prev.copy(next);
      offset=end;
    }
    return true;
  }
  update(a, dt) {
    const A = a.approach; A.t = Math.min(1, A.t + dt / A.duration);
    const t = A.t < 0.7 ? A.t / 0.85 : 1 - (1 - A.t) ** 2 / 0.51;
    const next=this.point(A,t);
    const target=A.target.site || A.target.pos;
    if (blocked(a,a.env,a.pos,next,A.target.site?.hollow ? .055 : .11) ||
        (A.t>=1 && gripSpace(a,a.env)?.occupied?.(a,target))) {
      a.act('abort');
      a.approachTarget=null;
      a.speed=Math.max(a.speed,a.F.min);
      a.vy=Math.max(0,a.vy);
      return null;
    }
    const dx = next.x - a.pos.x, dz = next.z - a.pos.z, dy = next.y - a.pos.y;
    a.vy = dy / dt; a.speed = Math.hypot(dx, dz) / dt; a.pos.copy(next); a.dist += a.speed * dt;
    const end = A.t > 0.73, turn = A.t > 0.55 ? (A.t - 0.55) / 0.45 : 0;
    // Phase 9: turn to face the perch over the last 45% of the approach, faster as it closes, instead of all in the last
    // tenth of a second (a turn of up to 180° used to snap round)
    if (turn > 0) a.yaw += wrap(A.target.yaw - a.yaw) * damp(2.5 + 13 * turn * turn, dt);
    else if (a.speed > 0.3) a.yaw += wrap(Math.atan2(-dx, -dz) - a.yaw) * damp(6, dt);
    a.pitch += (clamp(Math.atan2(a.vy, Math.max(0.5, a.speed)) * 0.45, -0.4, 0.35) - a.pitch) * damp(7, dt);
    a.roll += (0 - a.roll) * damp(5, dt);
    a.flare = end ? clamp((A.t - 0.73) / 0.27, 0, 1) : 0;
    a.flip = A.target.kind === 'bottom' ? clamp((A.t - 0.68) / 0.32, 0, 1) : 0;
    a.flapping = a.vy > 1 || end;
    if (A.t >= 1) { a.pos.copy(A.target.pos); const k = A.target.kind; a.approach = null; a.flare = 0; a.flip = 0; return k === 'ground' ? 'ground' : k === 'water' ? 'swim' : k === 'top' ? 'perch' : 'hang'; }
    return null;
  }
}

// A cockatoo can use its bill as a third contact on short ascending
// transfers. Project the beak onto the same bounded seat as the feet.
// Reject the back of the bird, heavy trunks and unreachable cross-branches.
function billPoint(a,site) {
  if (a.species?.id!=='cockatoo' || !site.dir || site.r>.069) return null;
  const {sin,cos}=Math, c=cos(a.yaw), s=sin(a.yaw);
  const goal=new V(-.157*s,.232,-.157*c).add(a.pos);
  const seat=clamp(goal.sub(site.top).dot(site.dir),-.49,.49);
  const p=site.top.clone().addScaledVector(site.dir,seat);
  const x=p.x-a.pos.x, z=p.z-a.pos.z;
  return Math.hypot(c*x-s*z,p.y-a.pos.y-.232,s*x+c*z+.157)<.046 ? {point:p,seat} : null;
}

function billHold(h,root,yaw) {
  if (!h?.anchor || h.t>=.43) return null;
  const p=h.target.copy(h.to).sub(root.position);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  p.set(c*p.x-s*p.z,p.y,s*p.x+c*p.z);
  p.divideScalar(root.scale.x);
  const smooth=THREE.MathUtils.smoothstep;
  h.anchor.weight=smooth(h.t,0,.16)*(1-smooth(h.t,.28,.43));
  return h.anchor;
}

/* ------------------------------------------------------------------ branch contact: perch on top, or hang beneath */
function gripSpace(a, env) {
  return !a.ai && (a.species?.id==='cockatoo' || a.species?.id==='flyingfox') ? env.gripSpace : null;
}

// Foot positions describe the base of a perched bird but the top of a
// hanging fox. Clip the step to the part where the two bodies share height,
// then measure the closest horizontal approach along that part of the step.
function openStep(from, to, kind, neighbours) {
  if (!neighbours?.length) return true;
  const bird = kind === 'top';
  const dx=to.x-from.x, dy=to.y-from.y, dz=to.z-from.z, span=dx*dx+dz*dz;
  for (const other of neighbours) {
    const p=other.pos, perched=other.kind==='top';
    const low=p.y-(perched ? 0 : .35)-(bird ? .32 : 0)-.012;
    const high=p.y+(perched ? .32 : 0)+(bird ? 0 : .35)+.012;
    if (Math.max(from.y,to.y)<low || Math.min(from.y,to.y)>high) continue;
    const x=from.x-p.x, z=from.z-p.z;
    const radius=(bird ? .135 : .1)+(perched ? .135 : .1);
    const dot=x*dx+z*dz;
    // Allow a crowded starting grip to be left without moving closer.
    if (from.y>=low && from.y<=high && dot>=0 &&
        (span>0 || (from.y-(low+high)*.5)*dy>=0)) continue;
    let t=span ? -dot/span : 0;
    if (dy) {
      const entry=(low-from.y)/dy, exit=(high-from.y)/dy;
      t=clamp(t,Math.max(0,Math.min(entry,exit)),Math.min(1,Math.max(entry,exit)));
    } else t=clamp(t,0,1);
    if ((x+t*dx)**2 + (z+t*dz)**2 < radius*radius) return false;
  }
  return true;
}

// Preview and animation share the exact same curve, including the short
// pause while the cockatoo braces its bill on an ascending grip.
function transferPose(out,from,to,t,kind,brace) {
  const k=THREE.MathUtils.smoothstep(t,brace ? .24 : 0,1);
  out.lerpVectors(from,to,k);
  out.y+=Math.sin(Math.PI*t)*(brace ? .032*k : kind==='top' ? .35 : -.15);
}

export class BranchMotor {
  constructor(cfg) { this.c = cfg; this.step = new V(); this.prev = new V(); }
  update(a, dt, I, env) {
    const s = a.site; if (!s) { a.hop=null; return 'ground'; }
    const kind=this.c.contact;
    // sidle along the branch (bounded), turn around with the stick pulled back
    if (!a.hop) {
      const lim=s.hollow ? .04 : .6, facing=Math.cos(a.yaw-s.yaw);
      const along=clamp(a.along+I.x*this.c.sidle*dt*(Math.abs(facing)>.5 ? Math.sign(facing) : 1),-lim,lim);
      if (along!==a.along) {
        const next=this.step.copy(s[kind]).addScaledVector(s.dir,along);
        if (openStep(a.pos,next,kind,gripSpace(a,env)?.near(a)) &&
            !blocked(a,env,a.pos,next,s.hollow ? .05 : .1)) a.along=along;
      }
      a.pos.copy(s[kind]).addScaledVector(s.dir,a.along);
    }
    if (I.y < -0.75 && !a.turnLock) { a.faceYaw = wrap(a.faceYaw + Math.PI); a.turnLock = true; } if (I.y > -0.3) a.turnLock = false;
    a.yaw += wrap(a.faceYaw - a.yaw) * damp(5, dt);
    a.pitch = 0; a.roll = 0; a.speed = 0; a.vy = 0; a.flapping = false;
    if (a.hop) {                                                            // clambering between branches
      const h=a.hop, t=clamp(h.t+(h.returning ? -dt : dt)/h.dur,0,1);
      transferPose(this.step,h.from,h.to,t,kind,h.anchor);
      // A new arrival can change the gap after takeoff. Retrace the arc
      // instead of snapping to either branch or landing inside the newcomer.
      const closed=env.branches.closed?.has(h.site.tree), space=gripSpace(a,env), near=space?.near(a);
      if ((!h.returning && closed) || !openStep(a.pos,this.step,kind,near) || blocked(a,env,a.pos,this.step,.1)) {
        if (!h.returning) h.returning=true;
        else if (!closed && this.openArc(h.from,h.to,h.anchor,space?.near(a),!a.ai && env.solidSpace,space,h.t)) h.returning=false;
        else a.act('takeoff'); // Both directions filled. Release from here.
        return null;
      }
      h.t=t;
      a.pos.copy(this.step);
      if (h.returning && t===0) a.hop=null;
      if (t===1) {
        this.previous=s.id; this.arrived=h.site;
        a.site=h.site; a.along=h.seat||0; a.faceYaw=h.site.yaw; a.hop=null;
        if (!a.ai && (a.species?.id==='cockatoo' || a.species?.id==='flyingfox')) a.emit('clambered');
        a.emit('grip');
      }
    }
    return null;
  }
  // Cache only the static wood, including the full sidling range. Recheck
  // the actual grip and moving neighbours for both the HUD and each press.
  candidates(s,env) {
    if (this.source===s && this.index===env.branches) return this.sites;
    this.source=s; this.index=env.branches;
    const sites=this.sites=[], kind=this.c.contact, here=s[kind];
    for (const ti of env.branches.treesNear(here.x,here.z,this.c.hop+11)) {
      const n=env.branches.local[env.trees[ti].t].length;
      for (let i=0;i<n;i++) {
        const o=env.branches.site(ti,i);
        if (o && o.id!==s.id && o.r>=this.c.minR && o[kind].distanceTo(here)<=this.c.hop+.601) sites.push(o);
      }
    }
    return sites;
  }
  openArc(from,to,brace,near,solids,space,start=0) {
    if (!near?.length && !solids && !space?.props) return true;
    transferPose(this.prev,from,to,start,this.c.contact,brace);
    for (let i=1;i<=16;i++) {
      transferPose(this.step,from,to,start+(1-start)*i/16,this.c.contact,brace);
      if (!openStep(this.prev,this.step,this.c.contact,near) ||
          space?.props?.(this.prev,this.step,this.c.contact) ||
          (solids && solids.crosses(this.prev,this.step,.1,.1,true,bodyOffset(this.c.contact)))) return false;
      this.prev.copy(this.step);
    }
    return true;
  }
  reach(a,env,reserved) { return this.select(a,env,false,reserved); }
  clamber(a,env) { return this.select(a,env,true)>0; }
  select(a,env,commit,reserved) {
    if (!a.site || a.site.hollow || a.hop) return 0;
    const space=gripSpace(a,env), occupants=space?.near(a), here=a.pos, kind=this.c.contact;
    // Nursery placement can query a potential extra occupant without
    // mutating the live list or moving an animal to test the route.
    const near=reserved ? [...(occupants||[]),reserved] : occupants;
    const forward=commit && fwd(a.yaw+(a.lookYaw||0));
    let count=0, best=null, grip=null, score=Infinity;
    for (const site of this.candidates(a.site,env)) {
      if (env.branches.closed?.has(site.tree)) continue;
      const p=site[kind], d=p.distanceTo(here);
      if (d>this.c.hop) continue;
      // The bill reaches .28 m and can slide .49 m along the new branch.
      // Skip projecting the bill onto distant wood on every HUD refresh.
      const bill=d<.83 ? billPoint(a,site) : null;
      if ((d<.35 && !bill) || !this.openArc(here,bill?.point||p,bill,near,!a.ai && env.solidSpace,space)) continue;
      count++;
      if (!commit) continue;
      const dir=this.step.subVectors(p,here).setY(0).normalize();
      const facing=dir.dot(forward);
      const reverse=a.site===this.arrived && site.id===this.previous && Math.abs(a.lookYaw||0)<.35;
      const cost=d-facing*1.5+(reverse ? 3.25 : 0);
      if (cost<score) { score=cost; best=site; grip=bill; }
    }
    if (!commit || !best) return count;
    a.hop = { from: here.clone(), to: best[kind].clone(), t: 0, dur: kind === 'top' ? 0.55 : 1.1, site: best };
    if (grip) {
      const target=new V();
      Object.assign(a.hop,{to:grip.point,seat:grip.seat,target,anchor:{target,weight:0}});
    }
    space?.react?.(a,a.hop);
    return count;
  }
}

/* ------------------------------------------------------------------ canopy (possum) */
// The possum runs along branches instead of sitting on one spot. Forward walks along the branch it faces (hold sprint
// to hurry); at the end of a stretch of branch it steps onto the next connected one, in the same tree or a touching
// neighbour, steering with left and right at forks. Pull back to turn round. Thin branches slow it down, and hurrying
// on them makes it wobble until it stops to steady itself. Leap jumps to a branch up to `leap` m ahead (also into the
// next tree); from a low branch it can jump down. Near the trunk it can step onto the trunk and climb.
export class CanopyMotor extends BranchMotor {
  update(a, dt, I, env) {
    const s = a.site, c = this.c; if (!s) return 'ground';
    a.pitch = 0; a.roll = 0; a.speed = 0; a.vy = 0; a.flapping = false; a.walk = 0;
    if (a.hop) {                                                            // a leap in the air
      const h = a.hop; h.t = Math.min(1, h.t + dt / h.dur); const k = h.t;
      a.pos.lerpVectors(h.from, h.to, k); a.pos.y += Math.sin(Math.PI * k) * h.arc; if (h.walk) a.walk = h.v || 0.7;
      if (h.face !== undefined) { a.faceYaw = h.face; a.yaw += wrap(a.faceYaw - a.yaw) * damp(10, dt); }
      if (h.t >= 1) { a.hop = null; a.leaping = false;
        if (h.ground) { a.site = null; return 'ground'; }
        if (h.toClimb) { a.climb = h.toClimb; a.site = null; a.state = 'climb'; a.emit('grip'); return null; }
        a.site = h.site; a.along = h.along || 0; a.bdir = h.bdir; a.emit('grip'); if (!h.walk) a.emit('leapLand'); }
      return null;
    }
    if (a.denned) return null;                                              // curled up in a hollow
    if (a.steady > 0) { a.steady -= dt; return null; }                       // steadying itself after a wobble
    a.bdir ||= 1;
    if (I.y < -0.75 && !a.turnLock) { a.bdir = -a.bdir; a.turnLock = true; } if (I.y > -0.3) a.turnLock = false;
    const thin = s.r < c.thin, v = Math.max(0, I.y) * (I.sprint ? c.run : c.walk) * (thin ? 0.6 : 1) * (s.hollow ? 0 : 1) * (a.climbK || 1);
    a.along += a.bdir * v * dt; a.walk = v;
    a.wobble = thin && I.sprint && v > 0.3 ? (a.wobble || 0) + dt * 0.9 : Math.max(0, (a.wobble || 0) - dt * 0.6);
    if (a.wobble > 1) { a.wobble = 0; a.steady = 1.2; a.emit('wobble'); }
    if (Math.abs(a.along) > c.span) { if (!this.link(a, env, I.x)) a.along = clamp(a.along, -c.span, c.span); }
    const S = a.site, p = S.top, d = S.dir.clone().multiplyScalar(a.bdir);
    a.pos.set(p.x + S.dir.x * a.along, p.y + S.dir.y * a.along, p.z + S.dir.z * a.along);
    const hz = Math.hypot(d.x, d.z); a.slope = Math.atan2(d.y, Math.max(0.05, hz));
    a.faceYaw = hz > 0.25 ? Math.atan2(-d.x, -d.z) : S.yaw; a.yaw += wrap(a.faceYaw - a.yaw) * damp(9, dt);
    return null;
  }
  // step on to the next connected stretch of branch ahead (steer picks left or right at a fork)
  link(a, env, steer = 0) {
    const s = a.site, c = this.c, f = s.dir.clone().multiplyScalar(a.bdir), end = s.top.clone().addScaledVector(s.dir, a.along);
    let best = null, bs = 1e9;
    for (const ti of env.branches.treesNear(end.x, end.z, c.link + 16)) {
      const n = env.branches.local[env.trees[ti].t].length;
      for (let i = 0; i < n; i++) { const o = env.branches.site(ti, i); if (!o || o.id === s.id || o.r < this.c.minR || env.branches.closed?.has(ti)) continue;
        const dv = new V().subVectors(o.top, end), d = dv.length(); if (d > c.link) continue;
        const ahead = dv.dot(f); if (ahead < -0.05) continue;
        const side = (f.x * dv.z - f.z * dv.x) / Math.max(0.05, d);              // + = to the right of travel
        const sc = d - ahead * 0.4 - side * steer * 0.5 + Math.abs(o.dir.dot(f)) * -0.15; if (sc < bs) { bs = sc; best = o; } }
    }
    if (!best) return false;
    const bd = Math.sign(best.dir.dot(f)) || 1, along = clamp(new V().subVectors(end, best.top).dot(best.dir), -c.span * 0.9, c.span * 0.9);
    if (best.tree !== s.tree) a.emit('crossTree');
    // the tree models give branches as separate points, so the possum scampers across to the next one
    const to = best.top.clone().addScaledVector(best.dir, along), d = to.distanceTo(a.pos), v = Math.max(0.5, a.walk || c.walk);
    const fd = new V().subVectors(to, a.pos); a.hop = { from: a.pos.clone(), to, t: 0, dur: Math.max(0.12, d / v), arc: 0.04, site: best, bdir: bd, along, walk: true, v, face: Math.atan2(-fd.x, -fd.z) };
    a.emit('step'); return true;
  }
  // a branch to leap to: ahead, within range, not much higher than here
  leapTarget(a, env) {
    const key = a.t + ':' + (a.yaw + (a.lookYaw || 0)).toFixed(3) + ':' + a.site?.id; if (this._ltK === key) return this._lt;
    // aimed where the possum is looking (look around to pick another tree), else anything roughly ahead
    const c = this.c, here = a.pos, f = fwd(a.yaw + (a.lookYaw || 0)); let best = null, bs = 1e9;
    for (const ti of env.branches.treesNear(here.x, here.z, c.leap + 16)) {        // big crowns: the trunk can be far from its branch tips
      if (env.branches.closed?.has(ti)) continue;
      const n = env.branches.local[env.trees[ti].t].length;
      for (let i = 0; i < n; i++) { const o = env.branches.site(ti, i); if (!o || o.id === a.site?.id || o.r < c.minR) continue;
        const dv = new V().subVectors(o.top, here), d = dv.length(), dy = dv.y; if (d > c.leap || d < c.leapMin || dy > 1.5 || dy < -3) continue;
        const h = Math.hypot(dv.x, dv.z), cosA = h > 0.01 ? (dv.x * f.x + dv.z * f.z) / h : 0; if (cosA < 0.35) continue;
        const sc = d * (1.2 - cosA) + (1 - cosA) * 4 - (o.tree !== a.site?.tree ? 0.6 : 0); if (sc < bs) { bs = sc; best = o; } }   // where it's looking matters most
    }
    this._lt = best; this._ltK = key; return best;
  }
  leap(a, env) {
    const o = this.leapTarget(a, env); if (!o) return false; const d = o.top.distanceTo(a.pos);
    const f = new V().subVectors(o.top, a.pos).normalize(), bd = Math.sign(o.dir.dot(f)) || 1;
    a.hop = { from: a.pos.clone(), to: o.top.clone(), t: 0, dur: 0.28 + d * 0.11, arc: 0.15 + d * 0.09, site: o, bdir: bd }; a.leaping = true; a.emit('leap');
    if (o.tree !== a.site.tree) a.emit('crossTree'); return true;
  }
  // from a low branch: jump down to the ground a metre ahead
  dropSpot(a, env) {
    const f = fwd(a.yaw), x = a.pos.x + f.x * 1.1, z = a.pos.z + f.z * 1.1, y = env.floor(x, z);
    if (a.pos.y - y > this.c.drop || env.overWater(x, z)) return null; return new V(x, y, z);
  }
  jumpDown(a, env) { const g = this.dropSpot(a, env); if (!g) return false; a.hop = { from: a.pos.clone(), to: g, t: 0, dur: 0.35 + (a.pos.y - g.y) * 0.08, arc: 0.2, ground: true }; a.leaping = true; a.emit('leap'); return true; }
  // close enough to the trunk to step onto it
  trunkNear(a, env) { const s = a.site; if (!s) return false; if (s.hollow) return true; const t0 = env.trees[s.tree]; return Math.hypot(a.pos.x - t0.x, a.pos.z - t0.z) < (this.c.toTrunk || 6.5); const t = env.trees[s.tree]; return Math.hypot(a.pos.x - t.x, a.pos.z - t.z) < env.branches.trunkR(t, a.pos.y - t.y) + 0.9; }
}

/* ------------------------------------------------------------------ ground (and roofs) */
export class GroundMotor {
  constructor(cfg) { this.c = cfg; }
  update(a, dt, I, env) {
    // run with Shift, or with a stick pushed fully
    const G = this.c, run = I.sprint || (I.analog && Math.abs(I.y) > 0.92), v = clamp(I.y, -1, 1) * (run ? G.run : G.walk) * (a.groundK || 1);   // groundK: a cold lizard is slow
    a.yaw -= clamp(I.x, -1, 1) * G.turn * dt;
    const f = fwd(a.yaw), nx = a.pos.x + f.x * v * dt, nz = a.pos.z + f.z * v * dt;
    if (env.overWater(nx, nz)) {
      if (a.swimM && v > 0.05 && env.swimmable(nx, nz)) { a.walk = 0; a.pos.set(nx, env.waterLevel, nz); return 'swim'; }   // only a swimmer can paddle off
      const Wd = a.species.wade;                                             // a wader walks into the shallows near the bank
      if (Wd && this.shallow(nx, nz, env, Wd.reach)) {
        // slower in the water; the step taken must itself be over water (the polygon edge and the terrain disagree in places)
        const vs = v * Wd.slow; let px = a.pos.x + f.x * vs * dt, pz = a.pos.z + f.z * vs * dt; if (!env.overWater(px, pz)) { px = nx; pz = nz; }
        const y = Math.max(env.H(px, pz), env.waterLevel - Wd.depth); a.pos.set(px, a.pos.y + (y - a.pos.y) * Math.min(1, dt * 8), pz);   // ease up or down into wading depth
        a.walk = Math.abs(vs); a.wading = true; a.pitch = 0; a.roll = 0; a.speed = 0; a.vy = 0; return null; }
      a.walk = 0; return null;
    }
    const wasWading = a.wading; a.wading = false;
    const p = { x: nx, z: nz };
    // Building footprints repel walkers at street level. Both flyers can
    // rest on a roof or move over its edge without hitting the walls below.
    const onRoof = (a.species.id === 'cockatoo' || a.species.id === 'flyingfox') &&
      Math.abs(env.roofAt(a.pos.x, a.pos.z, a.pos.y) - a.pos.y) < 0.1;
    if (!onRoof) env.col.resolve(p, a.species.id === 'cockatoo' ? 0.15 : 0.18);
    const here = a.pos.y, fl = env.floor(p.x, p.z, here);
    const step = this.step ??= new V();
    step.set(p.x,Math.min(here+.6,Math.max(here-.8,fl)),p.z);
    if(blocked(a,env,a.pos,step,.135,.28)) {
      a.walk=0; a.wading=wasWading; return null;
    }
    if (fl < here - 0.8 && !wasWading) {                                    // walked off a roof edge or a bank: drop and open the wings
      a.pos.x = p.x; a.pos.z = p.z; a.speed = Math.max(2.5, Math.abs(v)); a.vy = -1; a.boost = a.species.id === 'cockatoo' ? 0.4 : 0; return 'fly';
    }
    if (fl > here + (wasWading ? 1.0 : 0.6)) { a.walk = 0; a.wading = wasWading; return null; }   // a wall (or a bank too steep to step up out of the water)
    a.pos.set(p.x, fl, p.z); a.walk = Math.abs(v); a.pitch = 0; a.roll = 0; a.speed = 0; a.vy = 0;
    return null;
  }
  // shallow enough to wade: dry land within `reach` metres (cached per half-metre cell)
  shallow(x, z, env, reach) {
    const k = Math.round(x * 2) + ',' + Math.round(z * 2); if (this._sk === k) return this._sv;
    let ok = false; for (let i = 0; i < 12 && !ok; i++) { const t = i * 0.5236; for (const r of [reach * 0.5, reach]) if (!env.overWater(x + Math.cos(t) * r, z + Math.sin(t) * r)) { ok = true; break; } }
    this._sk = k; this._sv = ok; return ok;
  }
  // nearest trunk in front, for climbing
  trunkAhead(a, env) {
    const f = fwd(a.yaw); let best = null, bd = 1.6;
    for (const ti of env.branches.treesNear(a.pos.x, a.pos.z, 4)) { const t = env.trees[ti], dx = t.x - a.pos.x, dz = t.z - a.pos.z, d = Math.hypot(dx, dz) - env.branches.trunkR(t, 0.5);
      if (d < bd && (dx * f.x + dz * f.z) > -0.2) { bd = d; best = ti; } }
    return best;
  }
}

/* ------------------------------------------------------------------ trunk climbing (flying-fox) */
export class ClimbMotor {
  constructor(cfg) { this.c = cfg; }
  start(a, ti, env) {
    const t = env.trees[ti]; a.climb = { ti, ang: Math.atan2(a.pos.x - t.x, a.pos.z - t.z), h: Math.max(0.1, a.pos.y - t.y) };
  }
  update(a, dt, I, env) {
    const C = a.climb, t = env.trees[C.ti], r = env.branches.trunkR(t, C.h) + 0.05, top = Math.min(this.c.maxHeight, TREE_H[t.t] * t.s * (this.c.topFrac || 0.5));
    const h=C.h, angle=C.ang;
    C.h = clamp(C.h + I.y * this.c.speed * (a.climbK || 1) * dt, 0.05, top); C.ang += I.x * this.c.speed / r * dt * 0.6;
    const step=this.step ??= new V();
    step.set(t.x + Math.sin(C.ang) * r, t.y + C.h, t.z + Math.cos(C.ang) * r);
    if(blocked(a,env,a.pos,step,.10,.18,false)) {
      C.h=h; C.ang=angle; a.climbV=0; return null;
    }
    a.pos.copy(step);
    a.yaw = Math.atan2(Math.sin(C.ang), Math.cos(C.ang)); a.faceYaw = a.yaw;   // facing the trunk (head up)
    a.climbV = Math.abs(I.y) * this.c.speed; if (Math.abs(I.y) > 0.1) a.lastClimbY = I.y; a.speed = 0; a.vy = 0;
    if (C.h <= 0.06 && I.y < -0.5) return 'ground';
    return null;
  }
  // a branch leaving the trunk beside the climber, to step on to (possum)
  branchAt(a, env) {
    if (this._bt === a.t) return this._b; let best = null, bd = 1.3;
    for (const d of env.dens || []) if (d.tree === a.climb.ti && d !== a.leftDen && Math.abs(d.top.y - a.pos.y) < 0.6) { this._bt = a.t; this._b = d; return d; }   // a hollow beside the climber comes first (not the one just left)
    if (a.leftDen && a.leftDen.top.distanceTo(a.pos) > 1.2) a.leftDen = null;
    // a branch leaving the trunk near this height (any side: the possum can shuffle round); nearest to the climber first
    const t = env.trees[a.climb.ti], R = env.branches.trunkR(t, a.climb.h); bd = 1e9;
    for (const s of env.branches.siblings({ tree: a.climb.ti, id: -1 })) { if (s.r < 0.02) continue; const dy = Math.abs(s.top.y - a.pos.y), hz = Math.hypot(s.top.x - t.x, s.top.z - t.z) - R;
      if (dy > (this.c.reachY || 0.9) || hz > (this.c.reach || 2.2)) continue; const d = s.top.distanceTo(a.pos); if (d < bd) { bd = d; best = s; } }
    this._bt = a.t; this._b = best; return best;
  }
}

/* ------------------------------------------------------------------ swimming (duck) */
// The bird floats on the water surface. Paddling pushes it forward (a little astern); water drag lets it glide on
// after it stops paddling, and sideways drift dies away faster than forward glide, so turns feel like a boat's.
// Holding sprint (or the stick fully forward) rushes, half paddling, half flapping, at a cost in energy.
// At a low bank it walks out; a steep bank stops it.
export class SwimMotor {
  constructor(cfg) { this.c = cfg; }
  update(a, dt, I, env, o) {
    const S = this.c, fin = clamp(I.y, -0.4, 1), rush = (I.sprint || (I.analog && I.y > 0.92)) && fin > 0.3, top = (rush ? S.rush : S.paddle) * (a.swimK || 1);
    const W = a.wv || (a.wv = new V()), f = fwd(a.yaw, a._f || (a._f = new V()));
    const sp0 = Math.hypot(W.x, W.z);
    a.yaw -= clamp(I.x, -1, 1) * S.turn * (0.6 + 0.4 * (1 - Math.min(1, sp0 / S.rush))) * dt;
    fwd(a.yaw, f);
    W.x += f.x * fin * S.accel * (rush ? 1.7 : 1) * dt; W.z += f.z * fin * S.accel * (rush ? 1.7 : 1) * dt;
    let vf = W.x * f.x + W.z * f.z; const lx = W.x - f.x * vf, lz = W.z - f.z * vf;
    vf *= Math.exp(-S.drag * dt); if (vf > top) vf += (top - vf) * damp(3, dt); if (vf < -top * 0.35) vf = -top * 0.35;
    const lk = Math.exp(-S.drag * 3.5 * dt); W.x = f.x * vf + lx * lk; W.z = f.z * vf + lz * lk;
    W.x += env.wind.x * 0.015 * dt; W.z += env.wind.z * 0.015 * dt;              // a breeze nudges a floating bird
    const nx = a.pos.x + W.x * dt, nz = a.pos.z + W.z * dt;
    let next = null;
    if (!env.swimmable(nx, nz)) {
      const fl = env.floor(nx, nz), roof = env.roofAt(nx, nz);
      if (!env.overWater(nx, nz) && roof === -Infinity && fl < env.waterLevel + S.exit && fin > 0.2) { a.pos.set(nx, fl, nz); W.set(0, 0, 0); next = 'ground'; }   // walk out up a low bank
      else { W.multiplyScalar(-0.15); a.emit('bankBump'); }
    } else { a.pos.x = nx; a.pos.z = nz; a.pos.y = env.waterLevel - (a.submerged ? S.dive.depth : 0) * (a.subK = Math.min(1, (a.subK || 0) + dt * 2)) * (a.submerged ? 1 : 0); }
    if (S.dive) {                                                            // under water: holding breath, slower; up for air when it runs out
      if (a.submerged) { a.breath = Math.max(0, (a.breath ?? S.dive.breath) - dt); if (a.breath <= 0) { a.submerged = false; a.emit('surface'); a.emit('outOfBreath'); } }
      else { a.subK = 0; a.breath = Math.min(S.dive.breath, (a.breath ?? S.dive.breath) + dt * 6); }
      if (next === 'ground') a.submerged = false;
    }
    a.speed = Math.hypot(W.x, W.z); a.vy = 0; a.pitch = 0; a.paddle = Math.max(0, fin) * top; a.rushing = rush; a.flapping = rush && Math.sin(a.t * 30) > -0.2;
    a.roll += (-clamp(I.x, -1, 1) * 0.12 * Math.min(1, a.speed / S.paddle) - a.roll) * damp(4, dt);
    a.dist += a.speed * dt;
    if (o.meters) a.energy = clamp(a.energy + dt * (rush ? -0.9 : 0.55 * (o.regen ?? 1)), 0, 100);   // floating quietly is restful
    return next;
  }
}

/* ------------------------------------------------------------------ pounce (kookaburra) */
// From a perch the kookaburra drops on to prey on the ground below: wings swept back, an accelerating fall that
// shoots forward at the end. Prey can dart while it falls, so the stick shifts the aim point (left/right across the
// line of the dive, forward/back along it), up to a couple of metres. Assisted play drifts the aim towards the prey.
// The dive always ends on the ground; whether it caught anything is up to the game (it knows where the prey is).
export class PounceMotor {
  constructor(cfg) { this.c = cfg; }
  start(a, to, prey = null) {
    const from = a.pos.clone(), hx = to.x - from.x, hz = to.z - from.z, hl = Math.hypot(hx, hz), drop = Math.max(0.5, from.y - to.y);
    a.pounce = { from, aim: new V(to.x, to.y, to.z), start: new V(to.x, to.y, to.z), prey, t: 0, dur: clamp(0.45 + hl * 0.04 + drop * 0.035, 0.5, 1.3), hl: Math.max(0.01, hl), drop };
    a.state = 'pounce'; a.site = null; a.feedT = 0; a.hop = null; if (hl > 0.05) a.yaw = a.faceYaw = Math.atan2(-hx, -hz); a.emit('pounce');
  }
  update(a, dt, I, env, o) {
    const P = a.pounce, c = this.c; P.t = Math.min(1, P.t + dt / P.dur);
    if (P.t < 0.95) {
      const fx = (P.start.x - P.from.x) / P.hl, fz = (P.start.z - P.from.z) / P.hl, k = (c.steer || 3) * dt, ax = P.aim.x, az = P.aim.z;
      P.aim.x += (-fz * clamp(I.x, -1, 1) + fx * clamp(I.y, -1, 1)) * k; P.aim.z += (fx * clamp(I.x, -1, 1) + fz * clamp(I.y, -1, 1)) * k;
      const pr = P.prey; if (o.assist && pr && !pr.hidden) { const dx = pr.x - P.aim.x, dz = pr.z - P.aim.z, d = Math.hypot(dx, dz); if (d > 0.01) { const m = Math.min(d, 1.5 * dt); P.aim.x += dx / d * m; P.aim.z += dz / d * m; } }
      const ox = P.aim.x - P.start.x, oz = P.aim.z - P.start.z, od = Math.hypot(ox, oz); if (od > 2.4) { P.aim.x = P.start.x + ox / od * 2.4; P.aim.z = P.start.z + oz / od * 2.4; }
      if (env.overWater(P.aim.x, P.aim.z) || env.roofAt(P.aim.x, P.aim.z) > -Infinity) { P.aim.x = ax; P.aim.z = az; }   // it won't steer into the river or on to a roof
      P.aim.y = env.floor(P.aim.x, P.aim.z);
    }
    // an accelerating drop that falls away below the straight line early on (it drops first, then shoots forward)
    const e = P.t * P.t * (1.5 - 0.5 * P.t), px = a.pos.x, py = a.pos.y, pz = a.pos.z;
    a.pos.lerpVectors(P.from, P.aim, e); a.pos.y = Math.max(P.aim.y, a.pos.y - Math.sin(Math.PI * Math.min(1, P.t * 1.2)) * 0.15 * P.drop);
    const dx = a.pos.x - px, dz = a.pos.z - pz, dy = a.pos.y - py, h = Math.hypot(dx, dz); a.speed = h / dt; a.vy = dy / dt; a.dist += h;
    if (h > 0.004) a.yaw += wrap(Math.atan2(-dx, -dz) - a.yaw) * damp(10, dt);
    a.pitch = clamp(Math.atan2(dy, Math.max(0.02, h)), -1.25, 0.2) * 0.9; a.roll = 0; a.flapping = false; a.flare = clamp((P.t - 0.78) / 0.22, 0, 1);
    if (P.t >= 1) { a.pos.copy(P.aim); a.flare = 0; a.pitch = 0; a.pounceLast = { aim: P.aim.clone(), prey: P.prey, start: P.start.clone() }; a.pounce = null; a.emit('pounceEnd'); return 'ground'; }
    return null;
  }
}

/* ------------------------------------------------------------------ the animal */
export class Animal {
  constructor(species, env, opts = {}) {
    this.species = species; this.env = env; this.ai = !!opts.ai;
    this.model = opts.model || (species.id==='flyingfox' && env.companionFox
      ? env.companionFox(false) : species.make(opts.detail ?? 1));
    this.pos = new V(); this.yaw = 0; this.pitch = 0; this.roll = 0; this.speed = 0; this.vy = 0; this.t = 0; this.dist = 0;
    this.state = 'ground'; this.site = null; this.along = 0; this.faceYaw = 0; this.boost = 0; this.flapping = false; this.flare = 0; this.flip = 0;
    this.energy = 100; this.walk = 0; this.climbV = 0; this.hold = 0; this.events = []; this.call = 0; this.inLeaves = 0;
    this.flight = new FlightMotor(species.flight, this.ai ? null : species.id); this.approachM = new ApproachMotor();
    const bc = species.perch || species.hang; this.branch = species.canopy ? new CanopyMotor({ ...bc, ...species.canopy }) : bc ? new BranchMotor(bc) : null;
    this.ground = new GroundMotor(species.ground); this.climbM = species.climb ? new ClimbMotor(species.climb) : null;
    this.swimM = species.swim ? new SwimMotor(species.swim) : null; this.paddle = 0; this.rushing = false;
    this.pounceM = species.pounce ? new PounceMotor(species.pounce) : null; this.pounceTarget = null;
    this.F = species.flight; this.mods = {};
  }
  /* life stage, carrying young and skills adjust the species' flight numbers for this animal only.
     m: { size, cruise, turn, climb, flapCost, range (×), rangeAdd (+ m) } */
  setMods(m = {}) {
    const B = this.species.flight, k = v => v ?? 1; this.mods = m;
    this.F = { ...B, cruise: B.cruise * k(m.cruise), glide: B.glide * k(m.cruise), max: B.max * k(m.cruise), turn: B.turn * k(m.turn), climb: B.climb * k(m.climb),
      cost: { flap: B.cost.flap * k(m.flapCost), glide: B.cost.glide * k(m.flapCost) }, range: B.range * k(m.range) + (m.rangeAdd || 0) };
    this.model.root.scale.setScalar(k(m.size));
  }
  emit(e) { this.events.push(e); }
  get contact() { return (this.species.perch || this.species.hang)?.contact || 'water'; }
  placeOnSite(site) { this.denned = false; this.hop = null; this.site = site; this.along = 0; this.faceYaw = this.yaw = site.yaw; this.state = this.contact === 'top' ? 'perch' : 'hang'; this.pos.copy(this.contact === 'top' ? site.top : site.bottom); this.speed = this.vy = 0; }
  placeOnGround(x, z, yaw, savedY) { this.denned = false; this.hop = null; this.state = 'ground'; this.wading = false; this.pos.set(x, this.env.floor(x, z, savedY), z); this.yaw = this.faceYaw = yaw; this.site = null; this.speed = this.vy = 0; }
  placeOnWater(x, z, yaw) { this.state = 'swim'; this.pos.set(x, this.env.waterLevel, z); this.yaw = this.faceYaw = yaw; this.site = null; this.speed = this.vy = 0; (this.wv ||= new V()).set(0, 0, 0); }
  enter(state) {
    const from = this.state; this.state = state;
    if (state === 'perch' || state === 'hang') { this.site = this.approachTarget?.site || this.site; this.along = 0; this.faceYaw = this.site.yaw; this.emit('grip'); }
    if (state === 'ground') { this.site = null; this.faceYaw = this.yaw; this.pos.y = this.env.floor(this.pos.x, this.pos.z, this.pos.y); this.emit('touchdown'); }
    if (state === 'fly') this.site = null;
    if (state === 'swim') {                                                 // splash down: keep some speed as a skid across the water
      const f = fwd(this.yaw), k = Math.min(from === 'approach' ? Math.max(this.speed, 1.4) : this.speed, this.swimM.c.rush * 1.6); this.site = null;   // a short, accurate skid
      this.pos.y = this.env.waterLevel; this.faceYaw = this.yaw;
      (this.wv ||= new V()).set(f.x * k, 0, f.z * k); this.emit('splash'); this.emit('touchdown');
    }
  }
  /* --------------------------------------- context actions (only what this animal can do right now) */
  target(range) {
    const sp = this.species, k = this.contact;
    if (this.state !== 'fly') return null;
    if (k === 'water') { if (!this._wsT || this.t - this._wsT > 0.25) { this._wsT = this.t; this._ws = this.waterSite(range ?? this.F.range); } return this._ws; }
    const R = range ?? this.F.range, minR=(sp.perch || sp.hang).minR;
    const space=gripSpace(this,this.env);
    const free=s=>!space?.occupied?.(this,s) && this.approachM.clear(this,s,this.env);
    const best=this.env.branches.nearest(this.pos,this.yaw,R,k,minR,null,space ? free : null);
    // the game can offer extra landing spots that aren't branches of the tree models (nest hollows): the better scored wins
    const ex = k === 'top' ? this.env.extraSites?.(this) : null; if (!ex?.length) return best;
    const score = p => { const d = p.distanceTo(this.pos); if (d > R) return 1e9; return d * (1.25 - 0.75 * Math.cos(Math.atan2(-(p.x - this.pos.x), -(p.z - this.pos.z)) - this.yaw)) + (d < 2 ? 6 : 0); };
    let eb = null, es = 1e9; for (const s of ex) { const v = score(s.top) - 1.5; if (v < es && free(s)) { es = v; eb = s; } }
    return !eb || es >= 1e8 ? best : !best || es < score(best.top) ? eb : best;
  }
  actions() {
    const s = this.state, sp = this.species, out = [];
    if (sp.lizard) {                                                         // water dragon: run, climb, perch, swim and dive; no flight
      const env = this.env;
      if (s === 'ground') out.push({ id: 'climb', label: 'Climb', primary: true, disabled: this.ground.trunkAhead(this, env) === null });
      else if (s === 'climb') out.push({ id: 'onto', label: 'Onto branch', primary: true, disabled: !this.climbM.branchAt(this, env) });
      else if (s === 'perch') { const w = this.waterBelow(); out.push(w ? { id: 'dropwater', label: 'Drop into water', primary: true } : { id: 'trunk', label: 'To trunk', primary: true }); if (w) out.push({ id: 'trunk', label: 'To trunk' }); }
      else if (s === 'swim') { out.push({ id: 'dive', label: this.submerged ? 'Surface' : 'Dive', primary: true }); if (this.bankAhead()) out.push({ id: 'ashore', label: 'Walk ashore' }); }
      return out;
    }
    if (sp.canopy) {                                                         // possum: climbing, branches and leaps; no flight
      const B = this.branch, env = this.env;
      if (s === 'ground') out.push({ id: 'climb', label: 'Climb', primary: true, disabled: this.ground.trunkAhead(this, env) === null });
      else if (s === 'climb') out.push({ id: 'onto', label: 'Onto branch', primary: true, disabled: !this.climbM.branchAt(this, env) });
      else if (s === 'perch' && !this.hop) {
        if (this.denned) out.push({ id: 'leaveden', label: 'Leave hollow', primary: true });
        else { out.push({ id: 'leap', label: 'Leap', primary: true, disabled: !B.leapTarget(this, env) });
          if (this.site?.hollow) out.push({ id: 'den', label: 'Den here' });
          if (B.trunkNear(this, env)) out.push({ id: 'trunk', label: 'To trunk' }); else if (B.dropSpot(this, env)) out.push({ id: 'jumpdown', label: 'Jump down' }); }
      }
      return out;
    }
    if (sp.pounce && s === 'perch' && this.pounceTarget) { out.push({ id: 'pounce', label: 'Pounce', primary: true }); out.push({ id: 'ground', label: 'Take off' }); return out; }   // kookaburra: prey marked below
    if (s === 'pounce') { out.push({ id: 'pullup', label: 'Pull up', primary: true }); return out; }
    if (s === 'perch' || s === 'hang') { out.push({ id: 'takeoff', label: s === 'hang' ? 'Let go' : 'Take off', primary: true }); if (!this.site?.hollow && this.branch && this.env && this.branch.reach(this, this.env) > 0) out.push({ id: 'clamber', label: s === 'hang' ? 'Climb across' : 'Hop across' }); }
    else if (s === 'ground') {
      out.push({ id: 'takeoff', label: sp.flight.groundTakeoff ? 'Take off (hold)' : 'Take off', primary: true, hold: !!sp.flight.groundTakeoff });
      if (this.climbM && this.ground.trunkAhead(this, this.env) !== null) out.push({ id: 'climb', label: 'Climb trunk' });
    } else if (s === 'climb') { out.push({ id: 'takeoff', label: 'Let go', primary: true, disabled: this.climb.h < 2.2 }); out.push({ id: 'hangnear', label: 'Hang on branch' }); }
    else if (s === 'fly') { out.push({ id: 'flap', label: 'Flap', primary: true, hold: true }); out.push({ id: 'land', label: k2(sp) }); out.push({ id: 'ground', label: 'Land on ground' }); }
    else if (s === 'approach') out.push({ id: 'abort', label: 'Abort', primary: true });
    else if (s === 'swim') { out.push({ id: 'takeoff', label: 'Take off', primary: true }); if (this.bankAhead()) out.push({ id: 'ashore', label: 'Walk ashore' }); }
    return out;
    function k2(sp) { return sp.flight.land === 'bottom' ? 'Hang' : sp.flight.land === 'water' ? 'Land on water' : 'Perch'; }
  }
  act(id, opts = {}) {
    const sp = this.species, env = this.env;
    if (sp.lizard) {                                                         // water dragon
      if (id === 'climb' && this.state === 'ground') { const ti = this.ground.trunkAhead(this, env); if (ti === null) return false; this.climbM.start(this, ti, env); this.state = 'climb'; this.emit('grip'); return true; }
      if (id === 'onto' && this.state === 'climb') { const s = this.climbM.branchAt(this, env); if (!s || s.hollow) return false; this.placeOnSite(s); this.emit('grip'); return true; }
      if (id === 'trunk' && this.state === 'perch') { const ti = this.site.tree, t = env.trees[ti]; this.climb = { ti, ang: Math.atan2(this.pos.x - t.x, this.pos.z - t.z), h: Math.max(0.1, this.pos.y - t.y) }; this.site = null; this.state = 'climb'; this.emit('grip'); return true; }
      if (id === 'dropwater' && this.state === 'perch' && !this.dropping) { const w = this.waterBelow(); if (!w) return false; const to = new V(w.x, env.waterLevel, w.z); this.dropping = { from: this.pos.clone(), to, t: 0, dur: 0.35 + Math.sqrt(Math.max(0.1, this.pos.y - to.y)) * 0.22 }; this.yaw = Math.atan2(-(w.x - this.pos.x), -(w.z - this.pos.z)); this.emit('leap'); return true; }
      if (id === 'dive' && this.state === 'swim') { if (!this.submerged && (this.breath ?? 99) < 5) return false; this.submerged = !this.submerged; this.emit(this.submerged ? 'dive' : 'surface'); return true; }
      if (id === 'ashore' && this.state === 'swim') { const b = this.bankAhead(); if (!b) return false; this.submerged = false; this.pos.set(b.x, env.floor(b.x, b.z), b.z); this.wv?.set(0, 0, 0); this.enter('ground'); return true; }
      return false;
    }
    if (sp.canopy) {                                                         // possum
      const B = this.branch;
      if (id === 'climb' && this.state === 'ground') { const ti = this.ground.trunkAhead(this, env); if (ti === null) return false; this.climbM.start(this, ti, env); this.state = 'climb'; this.emit('grip'); return true; }
      if (id === 'onto' && this.state === 'climb') {
        const s = this.climbM.branchAt(this, env); if (!s) return false; const t = env.trees[s.tree], bd = Math.sign(s.dir.x * (s.top.x - t.x) + s.dir.z * (s.top.z - t.z)) || 1;
        this.state = 'perch'; this.site = s; this.along = 0; this.bdir = bd; const d = s.top.distanceTo(this.pos), fd = new V().subVectors(s.top, this.pos);
        if (d < 0.25 || s.hollow) { this.placeOnSite(s); this.bdir = bd; this.emit('grip'); return true; }
        this.hop = { from: this.pos.clone(), to: s.top.clone(), t: 0, dur: 0.2 + d / 2.4, arc: 0.06, site: s, bdir: bd, walk: true, v: 2.4, face: Math.atan2(-fd.x, -fd.z) }; return true;
      }
      if (id === 'trunk' && this.state === 'perch' && B.trunkNear(this, env)) {
        const ti = this.site.tree, t = env.trees[ti], ang = Math.atan2(this.pos.x - t.x, this.pos.z - t.z), h = Math.max(0.1, this.pos.y - t.y), r = env.branches.trunkR(t, h) + 0.05;
        const to = new V(t.x + Math.sin(ang) * r, t.y + h, t.z + Math.cos(ang) * r), d = to.distanceTo(this.pos);
        if (d < 0.3 || this.site.hollow) { if (this.site.hollow) this.leftDen = this.site; this.climb = { ti, ang, h }; this.site = null; this.state = 'climb'; this.emit('grip'); return true; }
        this.hop = { from: this.pos.clone(), to, t: 0, dur: 0.2 + d / 2.4, arc: 0.05, walk: true, v: 2.4, toClimb: { ti, ang, h }, face: Math.atan2(t.x - this.pos.x, t.z - this.pos.z) + Math.PI }; return true;
      }
      if (id === 'leap' && this.state === 'perch' && !this.hop && !this.denned) return B.leap(this, env);
      if (id === 'jumpdown' && this.state === 'perch' && !this.hop && !this.denned) return B.jumpDown(this, env);
      if (id === 'den' && this.state === 'perch' && this.site?.hollow && !this.site.occupied) { this.denned = true; this.emit('den'); return true; }
      if (id === 'leaveden' && this.denned) { this.denned = false; this.emit('leaveden'); return true; }
      return false;
    }
    if (id === 'pounce' && this.pounceM && this.state === 'perch' && !this.hop) {   // kookaburra: on to the marked prey (or a given spot: AI)
      const p = opts.pos || this.pounceTarget; if (!p) return false; this.pounceM.start(this, p, opts.prey ?? (opts.pos ? null : this.pounceTarget)); return true;
    }
    if (id === 'pullup' && this.state === 'pounce') { this.pounce = null; this.state = 'fly'; this.speed = Math.max(4.5, this.speed * 0.5); this.vy = 2.5; this.boost = 0.5; this.flare = 0; this.emit('pullup'); return true; }
    if (id === 'takeoff') {
      // A release during a transfer starts flight at the current position.
      // Discard the old grip so it cannot resume on a later landing.
      if (this.state==='perch' || this.state==='hang') this.hop=null;
      if (this.state === 'swim') {                                          // a dabbler springs straight up off the water
        const T = sp.flight.takeoff; this.state = 'fly'; this.speed = T.v; this.vy = T.vy; this.boost = T.boost; this.pitch = 0.5; this.yaw += this.lookYaw || 0; this.site = null; this.feedT = 0; this.emit('takeoff'); this.emit('waterTakeoff'); this.emit('splash'); return true;
      }
      if (this.state === 'perch' || (this.state === 'ground' && !sp.flight.groundTakeoff)) {
        const T = sp.flight.takeoff; this.state = 'fly'; this.speed = T.v; this.vy = T.vy; this.boost = T.boost; this.yaw += this.lookYaw || 0; this.site = null; this.emit('takeoff'); return true;
      }
      if (this.state === 'hang' || this.state === 'climb') {
        const T = sp.flight.takeoff, from = this.state;
        if (from === 'climb' && this.climb.h < 2.2) return false;
        if (from === 'climb') this.yaw = wrap(this.yaw + Math.PI);              // push off away from the trunk
        // Allow a released flying fox to fall clear before the wings
        // carry weight. The normal obstacle and water checks stay active.
        this.dropTime = from==='hang' && !this.ai && sp.id==='flyingfox' ? .112 : 0;
        this.state = 'fly'; this.speed = T.v; this.vy = T.vy; this.boost = T.boost; this.pitch = -0.5; this.site = null; this.emit('drop'); return true;
      }
      if (this.state === 'ground' && sp.flight.groundTakeoff) { this.hold += opts.dt || 0; return false; }
    }
    if (id === 'groundLaunch') {                                              // flying-fox: a laboured launch from the ground
      const G = sp.flight.groundTakeoff; this.state = 'fly'; this.speed = 3.2; this.vy = 2.6; this.boost = 1.2; this.hold = 0;
      if (opts.meters) this.energy = Math.max(0, this.energy - G.cost); this.emit('takeoff'); return true;
    }
    if (id === 'clamber' && this.branch && (this.state === 'perch' || this.state === 'hang')) return this.branch.clamber(this, env);
    if (id === 'climb' && this.climbM) { const ti = this.ground.trunkAhead(this, env); if (ti === null) return false; this.climbM.start(this, ti, env); this.state = 'climb'; return true; }
    if (id === 'hangnear' && this.state === 'climb') { const s = env.branches.nearest(this.pos, this.yaw, 3.5, 'bottom', 0.01); if (!s || gripSpace(this,env)?.occupied?.(this,s) || blocked(this,env,this.pos,s.bottom,.05)) return false; this.approachTarget = { site: s }; this.placeOnSite(s); this.emit('grip'); return true; }
    if ((id === 'land' || id === 'perchAt') && this.state === 'fly' && this.contact === 'water') {
      const w = opts.site?.water ? opts.site : this.waterSite(); if (!w) return false;
      this.approachTarget = { kind: 'water', pos: w.top.clone(), yaw: w.yaw }; this.approachM.start(this, this.approachTarget, env); this.state = 'approach'; this.emit('approach'); return true;
    }
    if (id === 'ashore' && this.state === 'swim') { const b = this.bankAhead(); if (!b) return false; this.pos.set(b.x, env.floor(b.x, b.z), b.z); this.wv?.set(0, 0, 0); this.enter('ground'); return true; }
    if ((id === 'land' || id === 'perchAt') && this.state === 'fly') {
      const site = opts.site || this.target(); if (!site || env.branches.closed?.has(site.tree) || gripSpace(this,env)?.occupied?.(this,site)) return false;   // a fenced-off tree (Phase 5)
      const k = this.contact; this.approachTarget = { site, kind: k, pos: (k === 'top' ? site.top : site.bottom).clone(), yaw: site.yaw };
      this.approachM.start(this, this.approachTarget, env); this.state = 'approach'; this.emit('approach'); return true;
    }
    if (id === 'ground' && this.state === 'fly') {
      const g = this.groundSite(); if (!g || gripSpace(this,env)?.occupied?.(this,g)) return false;
      this.approachTarget = { kind: 'ground', pos: g, yaw: this.yaw }; this.approachM.start(this, this.approachTarget, env); this.state = 'approach'; this.emit('approach'); return true;
    }
    if (id === 'landAt' && this.state === 'fly' && opts.pos) {                 // land on a given patch of ground (AI foraging)
      if(gripSpace(this,env)?.occupied?.(this,opts.pos)) return false;
      this.approachTarget = { kind: 'ground', pos: opts.pos.clone(), yaw: this.yaw }; this.approachM.start(this, this.approachTarget, env); this.state = 'approach'; this.emit('approach'); return true;
    }
    if (id === 'abort' && this.state === 'approach') { this.approach = null; this.state = 'fly'; this.boost = 0.4; this.flare = this.flip = 0; return true; }
    return false;
  }
  // open water under (or just beside) a perch, within a safe drop: a water dragon's escape route
  waterBelow() {
    if (this.state !== 'perch' || !this.site) return null; if (this._wbS === this.site.id) return this._wb; const env = this.env; let best = null;
    for (const r of [0, 1, 2, 3, 4]) { for (let k = 0; k < (r ? 8 : 1) && !best; k++) { const x = this.pos.x + Math.cos(k * 0.785) * r, z = this.pos.z + Math.sin(k * 0.785) * r; if (env.swimmable(x, z) && this.pos.y - env.waterLevel < 12) best = { x, z }; } if (best) break; }
    this._wbS = this.site.id; this._wb = best; return best;
  }
  // a clear patch of ground or roof ahead (from Codex's ground-site search, simplified)
  groundSite() {
    const env = this.env, h = this.pos.y - env.floor(this.pos.x, this.pos.z, this.pos.y), range = clamp(Math.max(3, this.speed) * h * 0.16, 5, 26);
    let best = null, bs = 1e9;
    for (let r = 3; r <= 44; r += 3) for (let k = 0; k < 16; k++) {
      const ang = this.yaw + (k / 16) * Math.PI * 2, x = this.pos.x - Math.sin(ang) * r, z = this.pos.z - Math.cos(ang) * r;
      if (env.overWater(x, z) || clearance(x,z)<1) continue;
      const sc = Math.abs(r - range) + r * (1 - Math.cos(ang - this.yaw)) * 1.4;
      if (sc >= bs) continue;
      // A ground request should never carry a low flyer up a facade.
      const y = env.floor(x, z, this.pos.y);
      if (y > this.pos.y + .6) continue;
      if (env.branches.treesNear(x, z, 3).some(ti => { const t = env.trees[ti]; return Math.hypot(t.x - x, t.z - z) < TRUNK_R[t.t] * t.s + 1; })) continue;
      bs = sc; best = new V(x, y, z);
    }
    return best;
  }
  // open water ahead to land on (a swimmer): straight ahead at a distance that suits the height, else a little to the
  // side; at least 3 m of water round it and nothing overhead. Returns a site-like object so the HUD can mark it.
  waterSite(range = 60) {
    const env = this.env, h = Math.max(1, this.pos.y - env.waterLevel), want = clamp(h * 2.2 + this.speed * 0.6, 10, range);
    const ok = (x, z) => { if (!env.swimmable(x, z) || env.roofAt(x, z) > -Infinity) return false; for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2; if (!env.swimmable(x + Math.cos(t) * 3, z + Math.sin(t) * 3)) return false; } return true; };
    for (const off of [0, 0.25, -0.25, 0.5, -0.5]) for (const d of [want, want * 0.75, want * 1.3, want * 0.5]) {
      if (d > range) continue; const ang = this.yaw + off, x = this.pos.x - Math.sin(ang) * d, z = this.pos.z - Math.cos(ang) * d;
      if (ok(x, z)) { const p = new V(x, env.waterLevel, z); return { water: true, top: p, bottom: p, yaw: ang, r: 1, tree: -1, id: -1 }; }
    }
    return null;
  }
  // a low bank within a stride ahead (swimming): where "Walk ashore" would step out
  bankAhead() {
    if (this.state !== 'swim') return null; const env = this.env;
    if (this._baT && this.t - this._baT < 0.2) return this._ba; this._baT = this.t; this._ba = null;
    for (const off of [0, 0.4, -0.4]) for (const d of [0.8, 1.4, 2.0]) { const ang = this.yaw + off, x = this.pos.x - Math.sin(ang) * d, z = this.pos.z - Math.cos(ang) * d;
      if (!env.overWater(x, z) && env.roofAt(x, z) === -Infinity && env.floor(x, z) < env.waterLevel + this.swimM.c.exit) { this._ba = { x, z }; return this._ba; } }
    return null;
  }
  /* --------------------------------------- per-frame */
  startFeed(dur) { if (!['perch', 'hang', 'ground', 'swim'].includes(this.state)) return false; this.feedT = dur; this.feedFrom = this.state; return true; }
  update(dt, I, o) {
    if (this.dropping) {                                                   // a water dragon's dive off a branch into the river
      const D = this.dropping; D.t = Math.min(1, D.t + dt / D.dur); this.pos.lerpVectors(D.from, D.to, D.t); this.pos.y += Math.sin(Math.PI * D.t) * 0.4 - 0; this.walk = 0;
      if (D.t >= 1) { this.dropping = null; this.site = null; this.enter('swim'); this.submerged = true; this.emit('dropIn'); }
      this.t += dt; return;
    }
    this.t += dt; this.call = Math.max(0, this.call - dt * 0.8); this.inLeaves = Math.max(0, this.inLeaves - dt);
    if (this.feedT > 0) {                                                   // feeding holds the animal in place
      if (this.state !== this.feedFrom) this.feedT = 0;
      else { this.feedT -= dt; this.feedAnim = 1; if (this.feedT <= 0) { this.feedT = 0; this.emit('fed'); } I = { x: 0, y: 0, flap: false, ascend: false, descend: false }; }
    } else if (!this.ai) this.feedAnim = Math.max(0, (this.feedAnim || 0) - dt * 3);
    let next = null;
    if (this.state === 'fly') next = this.flight.update(this, dt, I, this.env, o);
    else if (this.state === 'approach') next = this.approachM.update(this, dt);
    else if (this.state === 'perch' || this.state === 'hang') { next = this.branch.update(this, dt, I, this.env); if (o.meters) this.energy = Math.min(100, this.energy + dt * 1.2 * (o.regen ?? 1)); }
    else if (this.state === 'ground') {
      next = this.ground.update(this, dt, I, this.env); if (o.meters) this.energy = Math.min(100, this.energy + dt * 0.6 * (o.regen ?? 1));
      const G = this.species.flight.groundTakeoff;
      if (G) { if (I.flap) { this.hold += dt; this.flapping = true; if (this.hold > G.hold) this.act('groundLaunch', o); } else { this.hold = Math.max(0, this.hold - dt * 2); this.flapping = false; } }
    }
    else if (this.state === 'climb') next = this.climbM.update(this, dt, I, this.env);
    else if (this.state === 'swim') next = this.swimM.update(this, dt, I, this.env, o);
    else if (this.state === 'pounce') next = this.pounceM.update(this, dt, I, this.env, o);
    if (next === 'ground') { if (this.state === 'fly') { const g = this.groundSite(); if (g && g.distanceTo(this.pos) < 8) { this.act('ground'); next = null; } else { this.enter('ground'); next = null; } } else { this.enter('ground'); next = null; } }
    if (next) this.enter(next);
    // Keep the same stroke through the scripted approach. Contact ends
    // the cycle, so a new takeoff always begins with the same wind-up.
    const wing = this.flight.wing;
    if (wing && this.state === 'approach') {
      wing.advance(dt, this.flapping, this.speed, this.roll, this.pitch, this.flare, this.F);
    } else if (wing?.active && this.state !== 'fly') wing.reset();
  }
  // drive the model from the controller state
  // Phase 9: a quarter-second cross-fade of every joint when the animal changes between resting, flying, swimming, climbing
  // and leaping, so landings and take-offs no longer snap the body from one attitude to the other in a single frame. The
  // flying-fox and the painted parrot blend inside the rig. Blending their
  // nodes again would separate the animated toes and wrist from the skin.
  animate(dt, firstPerson) {
    // Camera visibility belongs to the flock controller. A bird's first-person
    // mask otherwise re-enables it on every distant animation tick.
    if (this.ai && !this.model.root.visible) {
      this.model.root.position.copy(this.pos);
      // Never blend across a state transition that happened out of view.
      this._xs = this._xc = null;
      return;
    }
    this.eyeView = firstPerson;
    const r = this.animatePose(dt, firstPerson);
    if (this.species.id !== 'flyingfox' && !this.model.selfBlended) this.crossfade(dt);
    return r;
  }
  crossfade(dt) {
    const st = this.state, cat = this.hop && !this.hop.walk ? 'leap' : st === 'fly' || st === 'approach' || st === 'pounce' ? 'air' : st === 'swim' ? 'swim' : st === 'climb' ? 'climb' : this.denned ? 'den' : 'rest';
    const N = this._xn ||= (() => { const L = []; this.model.root.traverse(o => { if (o !== this.model.root) L.push(o); }); return L; })();
    if (!this._xq) { this._xq = N.map(o => o.quaternion.clone()); this._xp = N.map(o => o.position.clone()); this._xc = cat; return; }
    if (this._xc && cat !== this._xc && N.length) { this._xs = { t: 0, q: this._xq.map(q => q.clone()), p: this._xp.map(p => p.clone()) }; }
    this._xc = cat;
    const X = this._xs;
    if (X) { X.t += dt; const u = Math.min(1, X.t / 0.25), w = u * u * (3 - 2 * u);
      for (let i = 0; i < N.length; i++) { N[i].quaternion.slerpQuaternions(X.q[i], N[i].quaternion.clone(), w); N[i].position.lerpVectors(X.p[i], N[i].position.clone(), w); }
      if (u >= 1) this._xs = null; }
    for (let i = 0; i < N.length; i++) { this._xq[i].copy(N[i].quaternion); this._xp[i].copy(N[i].position); }
  }
  animatePose(dt, firstPerson) {
    const m = this.model, sp = this.species.id;
    const wing = this.flight.wing?.active ? this.flight.wing : null;
    const gift=this.gift && mealPose(this,dt);
    const social = this.socialCue && !firstPerson && !gift ? socialFrame(this) : null;
    const gazeTarget = gift ? gift.look : social ? social.look : this.lookYaw || (firstPerson || this.feedAnim ? 0 : this.env.gripSpace?.glance?.(this) || observer(this));
    this.gaze = (this.gaze||0)+(gazeTarget-(this.gaze||0))*(1-Math.exp(-7*dt));
    const gaze=this.gaze;
    m.root.position.copy(this.pos);
    const contact=this.state==='hang' ? barkSupport(this) : footSupport(this);
    // Keep the motor, camera target and site ownership at the original point.
    if(!this.ai && (contact?.seat || contact?.bias || contact?.lift || this.gripShift)){
      const delta=this.gripShift ||= new V(), w=damp(32,dt);
      const seat=contact?.seat||0, axis=this.site?.dir;
      const cross=contact?.bias ? contact.bias/Math.hypot(axis.x,axis.z) : 0;
      delta.x+=((axis?.x||0)*seat-(axis?.z||0)*cross-delta.x)*w;
      delta.y+=((axis?.y||0)*seat+(contact?.lift||0)-delta.y)*w;
      delta.z+=((axis?.z||0)*seat+(axis?.x||0)*cross-delta.z)*w;
      m.root.position.add(delta);
      if(!seat && !cross && !contact?.lift && delta.lengthSq()<1e-10)this.gripShift=null;
    }
    const step=branchStep(this,dt);
    if (sp === 'cockatoo') {
      const rest = this.state === 'perch' || this.state === 'ground';
      m.root.rotation.set(0, this.yaw, 0);
      const brace=billHold(this.hop,m.root,this.yaw);
      const push=this.hop?.anchor ? THREE.MathUtils.clamp((this.hop.t-.24)/.76,0,1) : this.hop?.t;
      return m.pose({ dt, time: this.t, wind: this.windSpeed || 0, contact, mode: this.state, wing, speed: this.speed, rest, step, brace, hopPhase:push, wet:m.exposure?.read(), hop:this.hop ? Math.sin(Math.PI*push)*(this.hop.anchor ? .54 : 1) : 0, flapping: this.flapping || (this.state === 'approach' && this.vy > 1), flare: this.flare, roll: this.roll, pitch: rest ? 0 : this.pitch, first: firstPerson, walk: this.state === 'ground' ? this.walk : 0, call:this.call || social?.voice || 0,
        reduced:!!this.env.reducedMotion, watch:this.crestAlarm || social?.crest,foodKind:gift?.kind,feed:gift ? gift.bite : this.feedAnim||0,
        social,nod:gift?.nod ?? social?.nod,look:rest ? gaze*.6 : 0 });
    }
    if (sp === 'kookaburra') {
      const mode = this.state === 'perch' ? 'perch' : this.state === 'ground' ? 'ground' : this.state === 'pounce' ? 'dive' : 'fly';
      m.root.rotation.set(0, this.yaw, 0);
      return m.pose({ dt, time: this.t, wind: this.windSpeed || 0, contact, step, mode, flapping: this.flapping || (this.state === 'approach' && this.vy > 1), flare: this.flare, roll: this.roll, pitch: mode === 'fly' || mode === 'dive' ? this.pitch : 0, first: firstPerson,
        walk: mode === 'ground' ? this.walk : 0, call: this.call, watch: this.watch || 0, bash: !!this.bashing, feed: this.feedAnim || 0, look: mode === 'perch' || mode === 'ground' ? gaze * 0.6 : 0 });
    }
    if (sp === 'waterdragon') {
      const mode = this.state === 'perch' ? 'perch' : this.state === 'climb' ? 'climb' : this.state === 'swim' ? 'swim' : 'ground';
      m.root.rotation.set(0, this.yaw, 0);
      return m.pose({ dt, time: this.t, wind: this.windSpeed || 0, contact, mode, walk: mode === 'swim' ? this.speed : mode === 'ground' ? this.walk : 0, climbV: mode === 'climb' ? this.climbV * Math.sign(this.lastClimbY || 1) : 0, submerged: !!this.submerged,
        bask: this.basking ? 1 : 0, call: this.call, feed: this.feedAnim || 0, look: gaze * 0.6, first: firstPerson });
    }
    if (sp === 'possum') {
      const mode = this.denned ? 'den' : this.hop && !this.hop.walk ? 'leap' : this.state === 'perch' ? 'branch' : this.state === 'climb' ? 'climb' : 'ground';
      m.root.rotation.set(mode === 'branch' ? this.slope || 0 : 0, this.yaw, 0, 'YXZ');
      const climbV = mode === 'climb' ? this.climbV * Math.sign(this.lastClimbY || 1) : 0;
      return m.pose({ dt, time: this.t, wind: this.windSpeed || 0, contact, mode, walk: mode === 'climb' ? 0 : this.walk, climbV, feed: this.feedAnim || 0, call: this.call, look: gaze * 0.6, first: firstPerson });
    }
    if (sp === 'ibis') {
      const mode = this.state === 'perch' ? 'perch' : this.state === 'ground' ? 'ground' : 'fly';
      m.root.rotation.set(0, this.yaw, 0);
      return m.pose({ dt, time: this.t, wind: this.windSpeed || 0, contact, step, mode, flapping: this.flapping || (this.state === 'approach' && this.vy > 1), flare: this.flare, roll: this.roll, pitch: mode === 'fly' ? this.pitch : 0, first: firstPerson,
        walk: mode === 'ground' ? this.walk : 0, feed: this.feedAnim || 0, call: this.call, look: mode !== 'fly' ? gaze * 0.6 : 0 });
    }
    if (sp === 'duck') {
      const mode = this.state === 'swim' ? 'swim' : this.state === 'ground' ? 'ground' : 'fly';
      m.root.rotation.set(0, this.yaw, 0);
      return m.pose({ dt, time: this.t, wind: this.windSpeed || 0, contact, mode, flapping: this.flapping || (this.state === 'approach' && this.vy > 0.5), flare: this.flare, roll: this.roll, pitch: mode === 'fly' ? this.pitch : 0, first: firstPerson,
        walk: mode === 'ground' ? this.walk : 0, paddle: mode === 'swim' ? this.paddle : 0, feed: this.feedAnim || 0, call: this.call, look: mode !== 'fly' ? gaze * 0.6 : 0 });
    }
    // flying-fox: in flight the model origin is the body centre; hanging, its origin is the feet
    const mode = this.state === 'hang' ? 'hang' : this.state === 'ground' ? 'ground' : this.state === 'climb' ? 'climb' : 'fly';
    m.root.rotation.set(0, this.yaw, 0);
    // The branch solver owns the path. Use the actual seconds remaining
    // for the catch so a long approach does not invert the bat metres away.
    const eta = this.approach?.target?.kind === 'bottom'
      ? (1 - this.approach.t) * this.approach.duration : Infinity;
    return m.pose({
      dt, time: this.t, mode, wing, speed: this.speed, flare: this.flare,
      wind: this.ai ? 0 : Math.hypot(this.env.wind?.x || 0, this.env.wind?.z || 0),
      contact: mode === 'hang' ? contact : null, step,
      flapping: this.flapping, spread: this.state === 'fly' || this.state === 'approach' ? 1 : 0,
      reduced:!!this.env.reducedMotion, eta, heat: this.heat, passing: this.campFlyers, position: this.pos, yaw: this.yaw,
      flip: this.flip, roll: this.roll, pitch: this.pitch, first: firstPerson,
      crawl: this.state === 'ground' ? this.walk : 0,
      climb: this.climbV * (this.ai ? 1 : Math.sign(this.lastClimbY || 1)),
      look: this.state === 'hang' ? gaze * 0.5 : 0, listen:social?.listen ?? this.listenSide,foodKind:gift?.kind,
      chew:gift ? gift.bite : this.feedAnim||0, social,nod:gift?.nod ?? social?.nod,call:this.call || social?.voice || 0, dayRoost:this.dayRoost,
    });
  }
}
