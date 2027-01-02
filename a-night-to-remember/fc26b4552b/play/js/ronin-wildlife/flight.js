// Wing height is sin(phase). From the upper reversal to the lower one,
// phase advances faster. The numbers are game tuning, not measured traces.
const { abs, cos, exp, max, min, PI, sin } = Math;
const clamp = (x, lo, hi) => max(lo, min(hi, x));
const tau = 2 * PI;
const profiles = {
  cockatoo: {
    hz: 3,
    cruise: 13.5,
    windup: -2.24,
    attack: 13,
    release: 9,
    bias: 0.18,
    pulse: 4.6,
    coast: 0.47,
  },
  flyingfox: {
    hz: 2.8,
    cruise: 6.7,
    windup: -2.84,
    attack: 8,
    release: 6.5,
    bias: 0.095,
    pulse: 3.1,
    coast: 0.31,
  },
};

// The player advances once per physics step, including in first person.
// Standalone Lab models and visible companions run their own clock.
// None of these values needs to be written to the save or tour formats.
export class Wingbeat {
  constructor(id, young = false) {
    this.profile = profiles[id];
    this.scale = young ? 1.09 : 1;
    this.reset();
  }
  reset() {
    this.active = false;
    this.power = this.impulse = this.steer = this.rush = 0;
    this.angle = this.phase = this.profile.windup;
    return this;
  }
  advance(dt, flap, speed, roll, pitch, flare, flight = null) {
    if (dt <= 0) return this;
    const p = this.profile;
    const cruise = flight?.cruise || p.cruise;
    const ratio = (speed ?? cruise) / cruise;
    const target = flap ? 1 : 0;
    const rate = flap ? p.attack : p.release;
    const gain = 1 - exp(-rate * dt);
    // Integrate the power envelope over the step, so a slow frame has
    // the same effect on phase as two short frames at constant demand.
    const mean = target + ((this.power - target) * gain) / (dt * rate);
    this.power += gain * (target - this.power);
    const rollRate = this.active ? (roll - this.lastRoll) / dt : 0;
    this.active = true;
    this.lastRoll = roll;
    this.steer += (clamp(rollRate * 0.31, -1, 1) - this.steer) * (1 - exp(-10 * dt));
    this.rush += (clamp((ratio - 1) * 1.35, 0, 1) - this.rush) * (1 - exp(-5 * dt));
    if (!flap && this.power < 0.001) {
      this.angle = this.phase = 0;
      this.power = this.impulse = 0;
      return this;
    }
    const effort = clamp(
      0.17 * (1 - ratio) + 0.16 * max(0, pitch) + 0.06 * abs(roll) + 0.14 * flare,
      -0.13,
      0.28,
    );
    const hz = (flight?.flapHz || p.hz) * this.scale * (1 + effort);
    const delta = tau * hz * (0.57 + 0.43 * mean) * dt;
    const next = this.angle + delta;
    // Average the periodic part of lift over the whole interval. Its
    // integral over a full cycle is zero. Mean lift is supplied below.
    this.impulse = (mean * (sin(this.angle) - sin(next))) / delta;
    this.angle = next % tau;
    this.phase = this.angle - p.bias * sin(this.angle);
    return this;
  }
}

// Steering and airspeed only. The existing flight motor owns wind drift,
// obstacles, assistance, energy, the river and mode transitions.
export function flightStep(a, wing, F, dt, x, y, analog, assisted, thrust) {
  const bank = -x * F.bank * (analog ? 0.72 + 0.28 * abs(x) : 1);
  const rollRate = assisted && abs(x) < 0.05 ? 6 : 4.5;
  a.roll += (bank - a.roll) * (1 - exp((-rollRate * dt) / F.inertia));
  wing.advance(dt, a.flapping, a.speed, a.roll, a.pitch, 0, F);
  const load = 1 - cos(a.roll);
  const drive = wing.power;
  const dive = max(0, -y);
  const climb = max(0, y);
  const excess = max(0, a.speed - F.glide);
  // A zoom spends the speed above normal glide. Holding up with no
  // wingbeats can no longer produce a sustained unpowered climb.
  const zoom = min(F.climb * 1.35, F.zoom * excess) * climb;
  const sink = F.sink * (1 + 1.25 * load);
  const powered = F.climb * thrust * (0.22 + 0.78 * climb) * (1 - dive) - 0.45 * sink * load;
  let vertical = drive * powered + (1 - drive) * (zoom - sink) - dive * F.dive;
  const cruise = F.cruise * (0.85 + 0.15 * thrust) * (1 - 0.085 * climb);
  const target = (F.glide + drive * (cruise - F.glide)) * (1 - 0.16 * load);
  // A swept dive presents less area. Preserve some momentum through
  // the pull-out until the wings have taken the load again.
  const coast = wing.profile.coast * (1 - 0.86 * max(dive, 0.7 * climb));
  const response = a.speed > target ? coast + (0.61 - coast) * drive : 0.63;
  a.speed += (target - a.speed) * (1 - exp((-F.accel * response * dt) / F.inertia));

  // Exchange specific potential and kinetic energy in a dive or pull-up.
  // Exclude ordinary glide sink, which is already spent overcoming drag.
  const drop = max(0, -a.vy - F.sink) * dive;
  const rise = max(0, a.vy) * (1 - drive);
  a.speed = Math.sqrt(max(0, a.speed * a.speed + 2 * 9.81 * dt * (0.78 * drop - rise)));
  const falling=min(a.dropTime||0,dt);
  if(falling>0) {
    a.dropTime-=falling;
    a.vy-=9.81*falling;
  }
  const pulse = wing.profile.pulse * wing.impulse * thrust;
  a.speed += dt * pulse * 0.34;
  const stalled = !assisted && a.speed < F.min;
  if (stalled) vertical -= 3.2;
  a.speed = clamp(a.speed, F.min * (assisted ? 1 : 0.6), F.max);
  const pullOut = climb * min(1, excess / (0.28 * F.cruise));
  a.vy += (vertical - a.vy) * (1 - exp((-(2.4 + 2.5 * pullOut) * (dt-falling)) / F.inertia)) + (dt-falling) * pulse;

  // A fast dive carries through a wider arc. Ease the rate at low
  // airspeed instead of allowing an almost stationary pivot.
  const speedRatio = a.speed / F.cruise;
  const authority = min(1.07, 1.25 * speedRatio, 1 / Math.sqrt(speedRatio));
  a.yaw += (a.roll / F.bank) * F.turn * authority * dt;
  const pitch = clamp(Math.atan2(a.vy, max(1, a.speed)) * 0.85, -0.8, 0.6);
  a.pitch += (pitch - (stalled ? 0.3 : 0) - a.pitch) * (1 - exp(-6 * dt));
}
