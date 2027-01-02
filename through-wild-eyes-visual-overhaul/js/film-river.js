// The river between the two footbridges is clear of trees and buildings.
// One physical clock drives the flight, the ballistic spray and the wake.
// Slow it as the fur meets the water. Replaying a frame needs no history.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { flyingFox } from './models/painted-flying-fox.js?v=dd21c0949f';
import { wildlifeMesh } from './models/coat.js?v=dd21c0949f';

const { abs, sin, cos, min, max, PI } = Math;
const { lerp, smoothstep } = T.MathUtils;
export const riverSpeed = 6.7;
const contact = .12; // half duration of the dip, in physical seconds

const dipCentre = 12, slowRate = .055;
// The first bead leaves the fur during the constant-speed part of the shot.
export const skimContactTime = dipCentre - contact / slowRate;

function flightTime(t) {
  const delta = t - dipCentre;
  const ramp = max(0, abs(delta) - 3);
  return slowRate * delta + Math.sign(delta) * .8 * (ramp < 4 ? ramp * ramp / 8 : ramp - 2);
}

// A short disturbance on the existing water, with a bow wave that parts at
// the belly and spreads out from the track. The surrounding river is untouched.
function makeWake() {
  const surface = new T.Mesh(new T.PlaneGeometry(2, 3.6), new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { flight: { value: 0 }, height: { value: 0 } },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = vec2(position.x, -position.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float flight, height;
      void main() {
        float z = p.y + ${riverSpeed} * flight;
        float x = abs(p.x);
        float age = z / ${riverSpeed};
        float activeTime = abs(flight-age);
        float strength = 1. - smoothstep(.045, ${contact}, activeTime);
        strength *= smoothstep(-.006,.008,age)*(1.-smoothstep(.16,.56,age));
        float wave = x - .032 - 1.14 * max(age,0.);
        float chop = sin(p.y*65.+p.x*14.) + .6*cos(p.y*118.-p.x*18.);
        wave += .005*chop;
        float width = .01 + max(age,0.) * .11;
        float crest = 1. - smoothstep(0.,width,abs(wave));
        float foam = (1. - smoothstep(-width,width,wave)) * (.16+.065*chop);
        float echoes = max(0.,sin(138.*wave-4.*chop)) * (1.-smoothstep(0.,.15,abs(wave)));
        float sparkle = strength*(crest*.7 + foam + .19*echoes);
        float shade = 1.-smoothstep(.23,1.,length(vec2(p.x/.18,z/.31)));
        shade *= .53 * (1.-smoothstep(0.,.42,height));
        gl_FragColor = vec4(mix(vec3(.01,.025,.045),vec3(.52,.78,.95),smoothstep(0.,.23,sparkle)),
                            max(shade,min(.83,sparkle)));
        #include <colorspace_fragment>
      }`
  }));
  surface.name = 'Belly dip wake';
  surface.rotation.x = -PI / 2;
  surface.position.y = .0015;
  return surface;
}

// Release each bead once from a known point along the contact path. Some
// of the water travels forwards with the animal as it pulls clear.
function makeSpray() {
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({color:0xb3e7ff, toneMapped:false}), 96);
  drops.name = 'River spray';
  drops.frustumCulled = false;
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const bead = new T.Object3D();
  function move(t) {
    let count = 0;
    for (let i=0; i<96; i++) {
      const side = i % 2 ? -1 : 1;
      const launch = (i / 95 * 2 - 1) * contact;
      const age = t - launch;
      if (age <= 0) continue;
      const lift = .63 + 1.21 * ((i*37)%97)/97;
      const y = age * (lift - 4.905 * age);
      if (y <= 0) continue;
      const lateral = side * (.4 + (i*71%101)/83);
      const forward = .18 + (i*23%109)/173;
      const radius = (.0017 + .003 * (i*11%47)/47) * (1 - .6*abs(launch)/contact);
      bead.position.set(.022*side + lateral*age, y, -riverSpeed*(launch + forward*age));
      bead.scale.set(radius, radius * (1.4 + .7*abs(lift-9.81*age)), radius);
      bead.rotation.set(-Math.atan2(forward*riverSpeed, lift-9.81*age),0,-.36*side);
      bead.updateMatrix();
      drops.setMatrixAt(count++,bead.matrix);
    }
    drops.count = count;
    drops.visible = count>0;
    if (count) drops.instanceMatrix.needsUpdate = true;
  }
  return { drops, move };
}

export function makeFilmRiver(g) {
  const root = new T.Group();
  root.name = 'River drinking';
  root.position.set(355,g.env.waterLevel,140);
  root.rotation.y = -PI/2;
  // Share only the painted atlas and park light. Wet fur and the moonlit
  // edge belong to this actor, never to the player or the colony.
  const shared = wildlifeMesh(g.scene).material;
  const coat = root.userData.coat = shared.clone();
  coat.uniforms = {...shared.uniforms, moonRim:{value:1}, rainFilm:{value:0}, furDrift:{value:0}};
  const bat = flyingFox(root,false,false,g.presetName==='high');
  bat.root.name = 'Dipping flying-fox';
  const state = bat.captureBend();
  state[7] = .02;
  const wake = makeWake();
  const spray = makeSpray();
  root.add(wake,spray.drops);

  // Free Roam and the film share a single water contact. The former
  // supplies elapsed seconds directly, the latter retimes the event.
  function pass(s, approach) {
    const u = abs(s);
    const climb = min(.8,u);
    const phase = s * 2*PI*2.8 + .33;
    // Break off the wingbeats before reaching the surface. The bat keeps
    // its wrist high and raises its chin through the entire skimming pass.
    const power = smoothstep(u,.58,.94) * (s<0 ? .64 : .94);
    const beat = sin(phase)*power;
    const bank = .1 * sin(s*1.65) * smoothstep(u,.4,1.8);
    const pitch = Math.atan(1.4*climb*Math.sign(s)/riverSpeed) + .094;
    const height = .047 + .7*climb*(2*u-climb) - .01*beat;
    bat.root.position.set(0,height,-riverSpeed*s);
    bat.spine.position.set(0,-.146*sin(pitch),.146*cos(pitch));
    bat.spine.rotation.set(pitch,0,bank,'YXZ');
    bat.head.position.set(0,.001,-.276);
    bat.head.rotation.set(.08-.44*pitch-.026*beat,.11*sin(s*2),-.63*bank,'YXZ');
    // Use the same wing, finger, claw and expression channels as replay.
    state[0]=beat; state[1]=bank; state[2]=power; state[3]=phase;
    state[11]=(.68+.084*sin(6*s))*(1-smoothstep(u,.18,.76));
    state[13]=smoothstep(abs(s+1.6),.005,.064);
    state[16]=sin(s*2.8); state[17]=.56+.32*sin(s*9+beat);
    if (approach) approach(state,bat);
    else bat.showBend(state);
    coat.uniforms.rainFilm.value=.69*smoothstep(s,-contact,.04);
    wake.visible = s>-.32 && s<.69;
    wake.material.uniforms.flight.value=s;
    wake.material.uniforms.height.value=height;
    spray.move(s);
  }

  function pose(kind, time, aspect, eye, aim) {
    const s=flightTime(time);
    pass(s);
    const height=bat.root.position.y;

    // Start above the water, settle into a low three-quarter profile and
    // widen after the dip. Keep space for the leading wing on a phone.
    const close = g.rig?.reduced ? 0 : smoothstep(time,1,10)*(1-smoothstep(time,14,19));
    const angle = lerp(1.05,.45,close);
    const distance = lerp(2.64,1.32,close)*max(1,.58/aspect);
    const down = lerp(.36,.18,close);
    aim.set(0,height+.055*close,-riverSpeed*s+.1*close);
    eye.set(distance*cos(angle),height+distance*down,-riverSpeed*s-distance*sin(angle));
  }
  function dispose() {
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    spray.drops.dispose();
    spray.drops.material.dispose();
    wake.material.dispose();
    coat.dispose();
  }
  return {root,pose,dispose,pass,bat,coat,wake,drops:spray.drops};
}
