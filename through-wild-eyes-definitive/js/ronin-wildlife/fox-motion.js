import { Wingbeat } from './flight.js?v=70acc540dd';
import { clawProfile } from './fox-limb.js?v=70acc540dd';
import { stride } from './contact.js?v=70acc540dd';
const { sin, cos, PI, min, max } = Math;
const smooth = (x) => x * x * (3 - 2 * x);
const damp = (x, to, rate, dt) => to + (x - to) * Math.exp(-rate * dt);

// Blend contact regimes separately from the power envelope. The mesh
// deformer consumes this same short vector during Guided Tour replay.
let instance = 0;
export function foxMotion(root, spine, head, young, expression, bend) {
  let seed = 8663 * ++instance;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const offset = rand() * 2.3;
  const local = new Wingbeat('flyingfox', young);
  let folded = 1,
    climbing = 0,
    walking = 0,
    step = 0,
    strength = 0;
  let slope = 0,
    heading = 0,
    radius = 0.02,
    groom = 0,
    cleanTime = 0,
    attention = 0,
    meal = 0, wrapped = 0, nap = 0, nextNap = 8 + 7 * rand();
  let nextLook = 1.35 + offset,
    nextBlink = 2.1 + offset,
    nextGroom = 6 + offset,
    look = 0,
    twitch = -2,
    voice = 0,
    release = 0,
    wasHanging = false;
  const state = new Float32Array(18);
  let claws=null;
  function apply(frame,profile=null) {
    claws=profile;
    bend(frame,profile);
    expression(frame[13], frame[14], frame[15], frame[16], frame[17]);
  }
  function pose(s) {
    const { time: t, mode, first } = s,
      dt = min(0.15, s.dt),
      hang = mode === 'hang';
    const grip = s.contact,
      fly = mode === 'fly';
    root.visible = !first;
    const goal = fly ? s.flip || 0 : 1;
    // Drop clear of the roost before extending. Begin the first power
    // stroke from a high wrist regardless of how long we hung there.
    if (fly && wasHanging && folded > .95) {
      release = .055;
    }
    wasHanging = hang;
    if (!fly || goal) release = 0;
    const unfolding = max(0, dt - release);
    release = max(0, release - dt);
    folded += max(-unfolding * 3.25, min(dt * 3.9, goal - folded));
    const f = smooth(folded),
      air = 1 - f;
    walking = damp(walking, +(mode === 'ground' || mode === 'climb'), 14, dt);
    climbing = damp(climbing, +(mode === 'climb'), 14, dt);
    const floor = (walking - climbing) * f,
      suspended = (1 - walking) * f;
    const speed = mode === 'climb' ? s.climb : s.crawl;
    strength = damp(strength, min(1, Math.abs(speed || 0) * 9), 16, dt);
    step += ((speed || 0) * dt) / 0.128;
    const bank = s.roll || 0, pitch = s.pitch || 0;
    const wing = s.wing || (fly
      ? local.advance(dt, s.flapping, s.speed, bank, pitch, s.flare || 0)
      : local.reset());
    const phase = wing.phase;
    const stroke = wing.power * smooth(air) * (1 - .29*wing.rush - .35*(s.flare || 0));
    const beat = stroke * sin(phase);
    if (t > nextLook) {
      look = (rand() - 0.5) * 0.88;
      twitch = t;
      nextLook = t + 1.3 + rand() * 3.7;
    }
    if (t > nextBlink + 0.12) nextBlink = t + 1.7 + rand() * 4.9;
    const quiet = hang && !s.chew && !s.call && Math.abs(s.look || 0) < .15;
    voice = damp(voice, s.chew ? 0 : min(1,s.call || 0), s.call ? 17 : 10, dt);
    if (voice < .0001) voice = 0;
    if (!quiet) nextGroom = t + 5 + offset;
    if (t > nextGroom + 2.2) nextGroom = t + 8 + rand() * 17;
    // Brief daytime rest bouts, interrupted by handling food, a call or a threat.
    if (!quiet || s.groom || !s.dayRoost) {
      nap = 0;
      nextNap = t + 7 + offset * 5;
    } else if (t >= nextNap) {
      nap = t + 4 + 5 * rand();
      nextNap = nap + 13 + 16 * rand();
    }
    const asleep = quiet && !s.groom && (s.resting || t < nap);
    wrapped = damp(wrapped, asleep ? 1 : 0, asleep ? 2.9 : 9, dt);
    if (wrapped < .00001) wrapped = 0;
    const clean = quiet && !asleep && (s.groom || (t >= nextGroom && t < nextGroom + 2.2));
    cleanTime = clean ? cleanTime + dt : groom < 0.01 ? 0 : cleanTime;
    groom = damp(groom, clean ? 1 : 0, 6, dt);
    // Turn first, open one forearm and wrap again before the head settles.
    // Use the existing replay channel so a tour can freeze the exact membrane.
    const reach = smooth(max(0, min(1, (cleanTime - 0.24) / 0.88)));
    const tuck = smooth(max(0, min(1, (cleanTime - 1.35) / 0.78)));
    attention = damp(attention, hang ? look : 0, 4, dt);
    meal = damp(meal, min(1, s.chew || 0), 8, dt);
    const nibble = 0.5 + 0.5 * sin(t * 19);
    const breath = sin(offset + t * 2.63 + 0.24 * sin(t * 1.33));
    const scan = attention + 0.58 * (s.look || 0);
    const present = meal * suspended;
    const nose = (1 - wrapped) * suspended * (1 - groom) * (1 - meal);
    // Short paired sniffs following a change of gaze, then a still nose.
    const since = max(0, t - twitch);
    const sniff = sin(PI*min(1,since/1.08))**2 * (.62 + .38*cos(13*since));
    const vocal = voice * (.73 + .27*sin(21*t));
    slope = damp(slope, grip ? max(-0.74, min(0.74, grip.slope)) : 0, 16, dt);
    heading = damp(heading, grip ? grip.heading : 0, 14, dt);
    radius = damp(radius, grip ? min(0.045, max(0.012, grip.radius)) : 0.02, 14, dt);
    // Snap the last fraction of a millimetre before the silent-vertex
    // threshold so a replay rebuilds the exact resting membrane.
    if(grip && hang){
      const angle=max(-.74,min(.74,grip.slope));
      const r=min(.045,max(.012,grip.radius));
      if(Math.abs(slope-angle)<.0001)slope=angle;
      if(Math.abs(radius-r)<.0001)radius=r;
    }
    // Keep the feet fixed. Head and rib cage move at the other end of the chain.
    const lateral=(grip?.depth||0)*suspended;
    spine.position.set(
      lateral*sin(heading),
      (-0.075 + (grip?.centre || 0)) * suspended + 0.078 * floor - 0.009 * beat,
      0.146 * (air + floor) + 0.023 * climbing + lateral*cos(heading),
    );
    spine.rotation.set(
      pitch * air - suspended * PI * 0.5 + climbing * PI * 0.5,
      suspended * heading,
      bank * air + 0.028 * walking * strength * sin(2 * PI * step),
      'YXZ',
    );
    head.position.set(
      .011 * wrapped + 0.006 * scan - 0.008 * groom,
      -0.002 + 0.002 * breath - 0.011 * suspended - 0.006 * present,
      -0.276 + .031 * wrapped - 0.024 * suspended - 0.004 * nose * sniff + 0.008 * present,
    );
    head.rotation.set(
      -0.022 -
        1.18 * suspended - .99 * wrapped - nose * (.29 * sniff + .22 * vocal) +
        0.16 * floor -
        0.32 * meal -
        0.09 * meal * nibble -
        (0.42 + 0.09 * sin(13 * t)) * groom,
      .47 * wrapped + scan * (1 - wrapped) * (1 - groom) * (1 - present) + 0.82 * groom - 0.22 * present + 0.16 * bank * air,
      (.036 * breath - .53 * scan) * suspended * (1-wrapped) - .24 * groom - .58 * bank * air,
      'YXZ',
    );

    if (first) return beat;
    state[0] = beat;
    state[1] = air * (bank + .46*wing.steer);
    state[2] = stroke;
    state[3] = phase;
    state[4] = smooth(max(0, min(1, (f - 0.13) / 0.87)));
    state[5] = walking;
    state[6] = slope * suspended;
    state[7] = radius;
    state[8] = strength * walking * stride(step) * 0.128;
    state[9] = strength * walking * sin(step * 2 * PI);
    // A signed wrist channel retains the existing eighteen-value tour format.
    state[10] = groom * (0.28 + 0.72 * reach * (1 - tuck)) - present * (0.91 + 0.09 * nibble);
    // A roost cannot flare. The negative range carries the wing wrap in replays.
    state[11] = air * (s.flare || 0) - suspended * wrapped;
    state[12] = air * min(1, max(0, -pitch) + .56*wing.rush);
    state[13] = min(1-.96*wrapped, Math.abs(t - nextBlink) * 13);
    // Signed pinna channel chooses the leading ear without adding tour data.
    state[14] = (scan < 0 ? -1 : 1) * (1-wrapped) * max(0,1-5*Math.abs(since-.19));
    state[15] = min(1, (0.65 + 0.35*nibble)*meal + .44*groom*nibble + vocal);
    state[16] = breath;
    state[17] = min(1, (s.wind || 0) * 0.18 + air * 0.68) * (0.58 + 0.42 * sin(t * 9 + beat));
    apply(state,clawProfile(grip,s.step));
    return beat;
  }
  return { pose, captureClaws: () => claws, captureBend: () => state.slice(), showBend: apply };
}
