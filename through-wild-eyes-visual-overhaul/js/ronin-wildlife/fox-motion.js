import { respiration, eyelid } from './quiet-motion.js?v=2c8fe7f5c1';
import { membrane } from './membrane.js?v=2c8fe7f5c1';
import { Wingbeat } from './flight.js?v=2c8fe7f5c1';
import { clawProfile } from './fox-limb.js?v=2c8fe7f5c1';
import { stride } from './contact.js?v=2c8fe7f5c1';
const { sin, cos, PI, min, max } = Math;
const smooth = (x) => x * x * (3 - 2 * x);
const damp = (x, to, rate, dt) => to + (x - to) * Math.exp(-rate * dt);

// Blend contact regimes separately from the power envelope. The mesh
// deformer consumes this same short vector during documentary replay.
let instance = 0;
export function foxMotion(root, spine, head, young, expression, bend, wristPoint) {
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
    listening = 0,
    release = 0,
    wasHanging = false;
  // Touchdown is a short pendulum swing about the loaded claws. The
  // response is sampled in seconds so it also works in a slowed replay.
  let incoming = 0, catchAge = 3, flying = false, nextPass = 0, watch = 0;
  let nextShift = 10 + 9*rand(), shiftStart = -10, side = rand() < .5 ? 1 : -1;
  let warm = 0, free = 0, settled = 0, lastGrip;
  const state = new Float32Array(18);
  const panels=membrane();
  // Optional, in-memory secondary channels. Keep the 18 main values
  // and the immutable bark profile usable independently.
  const web=state.web=new Float32Array(12);
  let habit='', started=-10, nextHabit=4.8+rand()*3.7, greeting=-5;
  let stretch=0, scratch=0, lick=0, yawn=0;
  const wrist=head.position.clone(), tip=head.position.clone();
  const turn=head.quaternion.clone(), curl=head.rotation.clone();
  let claws=null;
  function apply(frame,profile=null) {
    claws=profile;
    bend(frame,profile);
    expression(frame[13], frame[14], frame[15], frame[16], frame[17], frame[11],
      frame.web?.[10] || 0, max(0,-frame[10]));
  }
  function pose(s) {
    const { time: t, mode, first } = s,
      dt = min(0.15, s.dt),
      hang = mode === 'hang';
    const grip = s.contact,
      fly = mode === 'fly';
    root.visible = !first;
    const catching = fly && Number.isFinite(s.eta);
    // Start turning the feet upwards before the final tuck. Hold the
    // shoulders wide for braking, then allow a short two-claw catch.
    const approach = catching ? smooth(min(1,max(0,1-s.eta/.47))) : s.flip || 0;
    const goal = fly ? approach : 1;
    if (hang && flying) catchAge = 0;
    else catchAge += dt;
    if (fly && (!catching || s.eta > .27)) incoming = max(.32, min(1, (s.speed || 0) / 7));
    flying = fly;
    if (!hang) catchAge = 3;
    const swing = catchAge < 1.6 ? -(.16 + .22*incoming) *
      sin(8.6*catchAge) * Math.exp(-3.6*catchAge) * (1-smooth(min(1,catchAge/1.6))) : 0;
    // Drop clear of the roost before extending. Begin the first power
    // stroke from a high wrist regardless of how long we hung there.
    if (fly && wasHanging && folded > .95) {
      release = .094;
    }
    wasHanging = hang;
    if (!fly || goal) release = 0;
    const unfolding = max(0, dt - release);
    release = max(0, release - dt);
    folded += max(-unfolding * 3.48, min(dt * 4.1, goal - folded));
    const f = smooth(folded),
      air = 1 - f;
    walking = damp(walking, +(mode === 'ground' || mode === 'climb'), 14, dt);
    climbing = damp(climbing, +(mode === 'climb'), 14, dt);
    if (walking < 1e-5) walking = 0;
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
    // Briefly track an actual passing colony member. Rescan only after
    // a refractory interval and never override the player's gaze.
    if (hang && !s.social && s.passing && s.position && t >= nextPass && !s.look && !s.chew) {
      nextPass = t + .36;
      let distance = 49;
      for (const b of s.passing) {
        if (!b.on) continue;
        const d = s.position.distanceToSquared(b.p);
        if (d > distance || d < .04) continue;
        distance = d;
        const a = Math.atan2(s.position.x-b.p.x, s.position.z-b.p.z) - s.yaw;
        look = max(-.76,min(.76,Math.atan2(sin(a),cos(a))));
        twitch = t;
        greeting=t;
        watch = nextLook = t + .64 + rand()*.52;
        nextPass = t + 2 + rand()*3;
      }
    }
    // A reply owns the head and wrists while both animals are settled.
    // Keep the thumb and membrane deformation on the existing replay tracks.
    const social=hang && !s.chew && !s.call && !s.step && catchAge>.6 ? s.social : null;
    const quiet = hang && !s.social && t >= watch && !s.chew && !s.call && !s.step &&
      Math.abs(s.look || 0) < .15 && catchAge > 1;
    const fan = quiet && s.dayRoost && s.heat > .61 && !s.groom;
    warm = damp(warm, fan ? min(1,(s.heat-.61)*4.5) : 0, 7, dt);
    if (warm < .001) warm = 0;
    voice = damp(voice, s.chew ? 0 : min(1,s.call || 0), s.call ? 17 : 10, dt);
    if (voice < .0001) voice = 0;
    if (!quiet) nextGroom = t + 5 + offset;
    if (t > nextGroom + 2.2) nextGroom = t + 8 + rand() * 17;
    // Brief daytime rest bouts, interrupted by handling food, a call or a threat.
    if (!quiet || s.groom || fan || !s.dayRoost) {
      nap = 0;
      nextNap = t + 7 + offset * 5;
    } else if (t >= nextNap) {
      nap = t + 4 + 5 * rand();
      nextNap = nap + 13 + 16 * rand();
    }
    const request=s.scratch?'scratch':s.stretch?'stretch':s.yawn?'yawn':s.lick?'lick':'';
    const available=quiet && !fan && !s.resting && !s.groom;
    if(!available || (!request && t<nap)) habit='';
    else if(request && request!==habit || !request && t>=nextHabit && t<nextGroom-.5) {
      habit=request || ['scratch','stretch','yawn','lick'][Math.floor(rand()*4)];
      started=t;
      nextHabit=t+7+rand()*10;
    }
    const age=(t-started)%3.25;
    if(!request && t-started>=2.35)habit='';
    const envelope=habit ? smooth(min(1,age/.46))*smooth(min(1,max(0,(2.27-age)/.69))) : 0;
    stretch=damp(stretch,social ? social.stretch : habit==='stretch'?envelope:0,10,dt);
    scratch=damp(scratch,habit==='scratch'?envelope:0,11,dt);
    lick=damp(lick,habit==='lick'?envelope:0,13,dt);
    yawn=damp(yawn,habit==='yawn'?envelope:0,7,dt);
    const asleep = social ? social.resting : quiet && !s.groom && !habit && (s.resting || t < nap);
    wrapped = damp(wrapped, social ? social.resting : asleep ? 1 : 0, asleep ? 2.9 : 9, dt);
    if (wrapped < .00001) wrapped = 0;
    const clean = social ? social.groom : !habit && quiet && !fan && !asleep && (s.groom || (t >= nextGroom && t < nextGroom + 2.2));
    cleanTime = clean ? cleanTime + dt : groom < 0.01 ? 0 : cleanTime;
    groom = damp(groom, social ? social.groom : clean ? 1 : 0, 6, dt);
    // Turn first, open one forearm and wrap again before the head settles.
    // Use the existing replay channel so a tour can freeze the exact membrane.
    const reach = smooth(max(0, min(1, (cleanTime - 0.24) / 0.88)));
    const tuck = smooth(max(0, min(1, (cleanTime - 1.35) / 0.78)));
    attention = damp(attention, hang && !s.social ? look : 0, 4, dt);
    meal = damp(meal, min(1, s.chew || 0), 8, dt);
    const nibble = 0.5 + 0.5 * sin(t * 19);
    // A long pass along the wrist, a pause and a return lick. This local
    // clock keeps the partners in a grooming exchange out of unison.
    const wash=groom*suspended*(1-wrapped)*(1-meal);
    const comb=wash ? cleanTime*12.4+.48*sin(cleanTime*5.7)+offset : 0;
    const lap=!wash ? 0 : s.reduced ? .64 : (.5+.5*sin(comb))**1.75;
    // Alternate the supporting foot during a pause. Both feet are
    // available again before a sidestep, alarm, dive or meal.
    const stationary = !s.step && hang && (!grip?.trace || lastGrip === grip);
    settled = stationary ? settled+dt : 0;
    lastGrip = grip;
    const canShift = !habit && (s.oneFoot || settled>4) && quiet && !clean && !asleep && !fan && wrapped < .01 && groom < .01;
    if (canShift && (s.oneFoot || t >= nextShift) && t > shiftStart+3.4) {
      shiftStart = t; side = -side;
      nextShift = t + 14 + 18*rand();
    }
    if (!canShift) shiftStart = -10;
    const one = min(1, max(0, min((t-shiftStart)*2.5, (shiftStart+3.2-t)*2.2)));
    free = damp(free, side * smooth(one), 17, dt);
    if (Math.abs(free)<.0001 || !stationary) free = 0;
    // Carry one breath through the rib cage, throat, muzzle and guard
    // hairs. Keep the rhythm independent of neighbouring sleepers.
    const calm=hang && !s.reduced && !s.social && !s.call && !s.chew && !s.step;
    const lungs=offset+t*2.63+.24*sin(t*1.33);
    const breath=calm ? respiration(lungs) : sin(lungs);
    const scan = attention + 0.58 * (s.look || 0);
    const present = meal * suspended;
    const nose = (1 - wrapped) * suspended * (1 - groom) * (1 - meal);
    // Short paired sniffs following a change of gaze, then a still nose.
    const since = max(0, t - twitch);
    const sniff = social ? 0 : sin(PI*min(1,since/1.08))**2 * (.62 + .38*cos(13*since));
    // A short ear flick once the nose settles after checking a direction.
    // Food, sleep and real sounds take priority.
    const flickReady=calm && quiet && !habit && !asleep && !clean && !fan && !s.listen;
    const flick=flickReady ? sin(PI*min(1,max(0,(since-.84)/.31)))**2 : 0;
    const vocal = voice * (.73 + .27*sin(21*t));
    // Keep the nose steadier than the shoulders on a power stroke. Fade
    // the correction out before touchdown or a wrapped rest.
    const steady=stroke*(1-approach)*sin(phase-.46);
    slope = damp(slope, grip ? max(-0.74, min(0.74, grip.slope||0)) : 0, 16, dt);
    heading = damp(heading, grip?.heading||0, 14, dt);
    radius = damp(radius, grip ? min(0.045, max(0.012, grip.radius||.02)) : 0.02, 14, dt);
    // Once the claws carry the load, sample the actual tangent and bark
    // radius. Easing them after contact slid the upper foot through the wood.
    if(grip && hang && suspended===1){
      slope=max(-.74,min(.74,grip.slope||0));
      radius=min(.045,max(.012,grip.radius||.02));
    }
    // Keep the feet fixed. Head and rib cage move at the other end of the chain.
    const lateral=(grip?.depth||0)*suspended;
    // The spine is shortened to .84 along its axis. The pivot is 75 mm
    // behind its origin. The ankle solver counter-rotates the contact patch.
    const rock = f === 1 && !walking ? swing : 0;
    const dz = lateral - .075*sin(rock);
    spine.position.set(
      dz*sin(heading),
      (-0.075 + (grip?.centre || 0)) * suspended + 0.078 * floor - 0.009 * beat + .075*(1-cos(rock)),
      0.146 * (air + floor) + 0.023 * climbing + dz*cos(heading),
    );
    spine.rotation.set(
      pitch * air + rock - suspended * PI * 0.5 + climbing * PI * 0.5,
      suspended * heading,
      bank * air + 0.028 * walking * strength * sin(2 * PI * step),
      'YXZ',
    );
    head.position.set(
      .011 * wrapped + 0.006 * scan * (1-present) - 0.008 * groom - .011*free,
      -0.002 + 0.002 * breath - 0.011 * suspended - 0.006 * present + .0048*steady,
      -0.276 + .031 * wrapped - 0.024 * suspended - 0.004 * nose * sniff + 0.008 * present,
    );
    // Begin the chin turn slightly ahead of the thorax. Hold the gaze
    // through the fastest part of inversion and finish as the wings tuck.
    // The correction and its time derivative vanish at full extension.
    const chin = suspended + 1.45 * suspended * (1-f) * (.5-f);
    head.rotation.set(
      -0.022 -
        1.39 * chin - .78 * wrapped - nose * (.29 * sniff + .22 * vocal) +
        0.16 * floor - .033*steady -
        0.32 * meal - .61*rock -
        0.09 * meal * nibble -
        (0.42 + 0.09 * sin(13 * t)) * groom,
      .47 * wrapped + scan * (1 - wrapped) * (1 - groom) * (1 - present) + 0.82 * groom - 0.22 * present + 0.16 * bank * air + .12*free,
      (.036 * breath - .53 * scan) * suspended * (1-wrapped) - .24 * groom - .58 * bank * air,
      'YXZ',
    );

    // A brief double nod follows a tracked fly-out. For scratching, bring
    // the muzzle towards the wrist before lifting the hooked thumb.
    const answer=quiet || !hang ? 0 : sin(PI*min(1,(t-greeting)/.69))**2;
    head.rotation.x+=.42*yawn-.23*stretch+.15*answer*sin(16*(t-greeting))-.29*scratch;
    head.rotation.y+=.49*scratch-.26*stretch;
    head.rotation.z+=.31*scratch;
    head.position.z+=.012*scratch;
    if (first) return beat;
    state[0] = beat;
    state[1] = air * (bank + .46*wing.steer);
    state[2] = stroke;
    state[3] = phase;
    state[4] = smooth(max(0, min(1, (f - 0.13) / 0.87)));
    state[5] = walking;
    // Reuse the unloaded slope channel for differential pressure in
    // open flight. It returns to zero before a leg can take weight.
    const gust = min(1,(s.wind || 0)*.17) * (.62*sin(t*4.7+offset)+.38*sin(t*9.3));
    state[6] = !state[4] ? gust : slope * suspended;
    state[7] = radius;
    // Crawl and roost are mutually exclusive. Keep the 18-scalar replay.
    const hanging = !state[5] && state[4] === 1;
    state[8] = hanging ? rock : strength * walking * stride(step) * .128;
    state[9] = hanging ? free : strength * walking * sin(step * 2 * PI);
    // A signed wrist channel retains the existing eighteen-value tour format.
    const cool = warm * (.52+.41*sin(t*10.1+offset)+.07*sin(t*20.2));
    const settle = max(0, 1-catchAge/.46);
    const opening = max(cool, .65*smooth(settle), .65*smooth(approach));
    // Keep the full gesture envelope on the existing replay channel.
    const cleanReach=wash*(.28+.72*reach*(1-tuck));
    state[10] = opening > .001 && !s.chew && !walking ? 1+opening : cleanReach - present * (0.91 + 0.09 * nibble);
    // A roost cannot flare. The negative range carries the wing wrap in replays.
    state[11] = air * (s.flare || 0) - suspended * wrapped;
    state[12] = air * min(1, max(0, -pitch) + .56*wing.rush);
    state[13] = min(1-.96*wrapped, calm ? eyelid(t-nextBlink) : Math.abs(t-nextBlink)*13);
    // A sound on local +X draws the +X ear first. A brief check with
    // the other ear follows a change of gaze. Yaw turns the muzzle to −X.
    const source = social ? social.listen : s.listen || (t < watch ? -scan : -(s.look || 0));
    const sideOfSound = (source || -scan) < 0 ? -1 : 1;
    const orient = max(0, 1-Math.abs(since-.13)/.13);
    const check = max(0, 1-Math.abs(since-.42)/.115);
    const cue = hang && !asleep ? min(1, max(-1,
      .86*source + (social ? 0 : sideOfSound*(.91*orient-.32*check+.56*flick)))) : 0;
    listening = damp(listening, cue, Math.abs(cue)>Math.abs(listening) ? 24 : 13, dt);
    if(Math.abs(listening)<.001) listening=0;
    state[14] = listening * (1-wrapped) * (1-groom);
    state[15] = min(1, (.31 + .56*nibble)*meal + .54*wash*lap + vocal);
    state[13] *= 1-.17*present*(1-nibble)**2;
    state[16] = breath;
    state[17] = min(1, (s.wind || 0) * 0.18 + air * 0.68) * (0.58 + 0.42 * sin(t * 9 + beat));
    if(calm)state[17]=min(1,state[17]+.11*(1+breath)+.19*flick);
    panels(web,dt,t,s.speed||0,s.wind||0,state);
    web[8]=stretch>.0001?stretch:0;
    web[9]=scratch>.0001?scratch*(.90+.1*sin(21*t)):0;
    // The tongue shifts the pulp a quarter cycle ahead of jaw closure.
    // Its excursion and the existing wrist cup recover the bite on replay.
    web[10]=max(lick*(.49+.49*sin(12*t)),wash*lap,meal*(.18+.18*cos(19*t)));
    web[11]=air*min(1,(s.wind||0)*.18)*sin(38*t+offset);
    state[15]=max(state[15],yawn,.64*web[10]);
    state[13]*=1-.76*yawn;
    apply(state,clawProfile(grip,s.step));
    if(wash>.12 && state[10]>0 && state[10]<=1 && wristPoint) {
      // Work in thorax coordinates. Turn round the inverted shoulder
      // before bringing the tongue to the wrist, keeping the jaw clear
      // on the return. Tour frames already capture the final skull pose.
      const w=smooth(min(1,(wash-.12)/.8));
      const sweep=s.reduced ? 0 : sin(comb-.91);
      turn.setFromEuler(curl.set(-2.07-.06*sweep,0,-1.12+.05*sweep,'ZXY'));
      head.quaternion.slerp(turn,w);
      wristPoint(wrist,.664+.025*sweep);
      tip.set(.002,-.02616,-.079).multiply(head.scale).applyQuaternion(turn);
      head.position.lerp(wrist.sub(tip),w);
    }
    return beat;
  }
  return { pose, respiration: () => state[16], captureClaws: () => claws, captureBend: () => Object.assign(state.slice(),{web:web.slice()}), showBend: apply };
}
