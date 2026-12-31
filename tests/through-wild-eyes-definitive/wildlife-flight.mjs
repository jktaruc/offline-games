// Flat, unobstructed flight range in metres. Use the real controller,
// including branch landings, with no browser, frame scheduler or world.
import assert from 'node:assert/strict';
import { Scene, Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { Animal } from '../../through-wild-eyes-definitive/js/movement.js';
import { SPECIES } from '../../through-wild-eyes-definitive/js/species.js';
import { portrait } from '../../through-wild-eyes-definitive/js/portrait.js';
import { Wingbeat } from '../../through-wild-eyes-definitive/js/ronin-wildlife/flight.js';

const env = {
  wind: new Vector3(),
  center: new Vector3(),
  radius: 2000,
  floor: () => 0,
  roofAt: () => -Infinity,
  overWater: () => false,
  waterLevel: -10,
  branches: { treesNear: () => [] },
};
const assist = { assist: true },
  neutral = { x: 0, y: 0, flap: false };
function pilot(id, rigged = false) {
  const species = SPECIES[id];
  const model = rigged ? portrait(new Scene(), species) : {};
  const a = new Animal(species, env, { model });
  a.speed = a.F.cruise;
  a.pos.y = 70;
  a.state = 'fly';
  return a;
}
function fly(a, seconds, y = 0, x = 0, flap = false, hz = 60) {
  for (let i = 0; i < seconds * hz; i++) {
    a.update(1 / hz, { x, y, flap }, assist);
    assert(a.speed >= a.F.min && a.speed <= a.F.max);
    assert(Number.isFinite(a.pos.y + a.yaw + a.roll + a.pitch));
  }
  return a;
}

for (const id of ['flyingfox', 'cockatoo']) {
  const glide = pilot(id);
  glide.speed = glide.F.glide;
  fly(glide, 10, 1);
  assert(glide.pos.y < 70 && glide.vy < 0, 'perpetual zoom climb');
  // Repeated, shallow pull-outs must not pump the glide into a climb.
  for (const hz of [30, 60]) {
    const pump = pilot(id);
    pump.speed = pump.F.glide;
    for (let i = 0; i < 8; i++) {
      fly(pump, 0.2, -0.5, 0, false, hz);
      fly(pump, 0.8, 1, 0, false, hz);
    }
    assert(pump.pos.y < 70 && pump.state === 'fly', 'gained height by pulsing pitch');
  }
  const dive = fly(pilot(id), 2, -1);
  const fast = dive.speed;
  assert(fast > dive.F.cruise + 2);
  const turn = pilot(id);
  turn.speed = fast;
  fly(turn, 0.5, 0, 1);
  assert(Math.abs(turn.yaw) < Math.abs(fly(pilot(id), 0.5, 0, 1).yaw), 'turn tightened in a dive');
  fly(dive, 1, 1);
  assert(dive.speed < fast && dive.vy > 0, 'spend speed to pull out');
  fly(dive, 6, 1);
  assert(dive.vy < 0, 'zoom did not settle');
  const straight = fly(pilot(id), 2, 0, 0, true);
  const left = fly(pilot(id), 2, 0, -1, true);
  const right = fly(pilot(id), 2, 0, 1, true);
  assert(left.pos.y < straight.pos.y && left.speed < straight.speed);
  assert(Math.abs(left.yaw + right.yaw) < 1e-7 && left.yaw > 0);
  fly(left, 1);
  assert(Math.abs(left.roll) < 0.03);
  const at30 = fly(pilot(id), 3, 0.4, 0.6, true, 30);
  const at60 = fly(pilot(id), 3, 0.4, 0.6, true, 60);
  assert(at30.pos.distanceTo(at60.pos) < 0.6);
  const wind = pilot(id);
  wind.env = { ...env, wind: new Vector3(2, 0, 0) };
  fly(wind, 2, 0, 0, true);
  assert(Math.abs(wind.pos.x - 2.4) < 0.001 && wind.speed === straight.speed);
  const stalled = pilot(id);
  stalled.speed = stalled.F.min * 0.6;
  stalled.update(1 / 60, neutral, { assist: false });
  assert(stalled.vy < -0.08 && stalled.pitch < 0);
  const cycle = new Wingbeat(id);
  let lift = 0;
  for (let i = 0; i < 240; i++) cycle.advance(1 / 60, true, cycle.profile.cruise, 0, 0, 0);
  for (let i = 0; i < 120; i++) {
    cycle.advance(1 / (cycle.profile.hz * 120), true, cycle.profile.cruise, 0, 0, 0);
    lift += cycle.impulse;
    assert(cycle.impulse * -Math.cos(cycle.phase) > -0.02);
  }
  assert(Math.abs(lift) < 1e-6, 'cycle added extra mean lift');

  // Integrating the same constant demand at different step sizes
  // must lead to the same wing pose through attack and release.
  const runStroke = (hz) => {
    const wing = new Wingbeat(id);
    for (let i = 0; i < hz; i++) {
      wing.advance(1 / hz, i < 0.8 * hz, wing.profile.cruise, 0, 0, 0);
    }
    assert(wing.power > 0 && wing.power < 0.3, 'glide must ease in');
    return wing;
  };
  const slow = runStroke(30), fastClock = runStroke(60);
  assert(Math.abs(slow.power - fastClock.power) < 1e-8);
  assert(Math.abs(Math.sin(slow.phase) - Math.sin(fastClock.phase)) < 1e-8);
  for (let i = 0; i < 60; i++) slow.advance(1 / 60, false, slow.profile.cruise, 0, 0, 0);
  assert(slow.phase === 0 && slow.power === 0 && slow.impulse === 0);

  const a = pilot(id, true);
  const site = {
    top: new Vector3(0, 70, 0),
    bottom: new Vector3(0, 69.94, 0),
    r: 0.03,
    yaw: 0,
    dir: new Vector3(1, 0, 0),
    tree: 0,
  };
  a.placeOnSite(site);
  const rest = a.state;
  function step(input = neutral, first = false) {
    a.update(1 / 60, input, assist);
    const phase = a.flight.wing.phase;
    const stroke = a.animate(1 / 60, first);
    assert.equal(a.flight.wing.phase, phase, 'render advanced the physics clock');
    assert(Number.isFinite(stroke));
    return stroke;
  }
  for (let i = 0; i < 30; i++) step();
  assert(a.act('takeoff'));
  const height = a.pos.y;
  for (let i = 0; i < 90; i++) {
    const stroke = step({ ...neutral, flap: true }, i >= 45 && i < 60);
    if (i === 6) assert.equal(a.pos.y > height, id === 'cockatoo');
    if (i >= 32) assert(Math.abs(stroke - a.flight.wing.power * Math.sin(a.flight.wing.phase)) < 1e-5);
  }
  const target = { ...site, top: new Vector3(0, 68, -34), bottom: new Vector3(0, 67.94, -34) };
  assert(a.act('perchAt', { site: target }));
  const grip = a.model.root.getObjectByName('Pip grip');
  for (let i = 0; i < 600 && a.state === 'approach'; i++) {
    step();
    if (grip && a.flare > 0.9) assert(grip.position.length() < 0.001);
  }
  assert.equal(a.state, rest);
  assert.equal(a.site, target);
  assert(!a.flight.wing.active);
  for (let i = 0; i < 24; i++) {
    step();
    if (grip) assert(grip.position.length() < 0.001, 'feet retracted after contact');
  }
  assert(a.pos.distanceTo(target[a.contact]) < 1e-5);
  console.log(
    id,
    'unpowered height change',
    (glide.pos.y - 70).toFixed(2),
    'm, dive',
    fast.toFixed(2),
    'm/s, 30/60 Hz endpoint gap',
    at30.pos.distanceTo(at60.pos).toFixed(3),
    'm',
  );
}
for (const id of ['duck', 'ibis', 'kookaburra']) assert.equal(pilot(id).flight.wing, null);
console.log('Stroke sync, power, glides, dives, wind, stalls, turns, launch and branch contact passed');
