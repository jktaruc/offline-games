// Close views of a feeding branch and a nursery. Every moving part is a
// function of film time, including the wing and muzzle channels, so replay
// can visit these shots in either direction without running a second pilot.
import { nurseryReply } from './fox-dialogue.js?v=fc26b4552b';
import { PlantTraces } from './plant-traces.js?v=fc26b4552b';
import { clawProfile } from './ronin-wildlife/fox-limb.js?v=fc26b4552b';
import { flyingFox } from './models/painted-flying-fox.js?v=fc26b4552b';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { wildlifeMesh } from './models/coat.js?v=fc26b4552b';

const { sin, cos, PI, min, max } = Math;
const tau = 2 * PI;
function ease(t, start, end) {
  const x = max(0, min(1, (t-start)/(end-start)));
  return x*x*(3-2*x);
}
const windowAt = (t,a,b,c,d) => ease(t,a,b)*(1-ease(t,c,d));

// Feed the painted model's existing replay input. The folded wings, wrist,
// lower jaw, tongue, eyelids and ears all deform on the real rig. Rotating
// the body about its grip also counter-rotates the claws around the bough.
export function hangingFox(parent, young, fine, grip) {
  const model = flyingFox(parent, young, false, fine);
  const { root, head, spine } = model;
  const bend = model.captureBend();
  root.name = young ? 'Flying-fox pup' : 'Adult flying-fox';
  spine.rotation.x = -PI/2;
  spine.position.set(0,-.075+(grip?.centre||0),grip?.depth||0);
  const claws = clawProfile(grip);
  bend[4] = 1;
  function hang(t, tilt, fan, wrap, pitch, turn, tuck, mouth, tongue, ear, rest, cup=0) {
    const breath = sin(t*2.61 + .24*sin(t*1.33));
    root.rotation.z = tilt;
    bend[6] = (grip?.slope||0)-tilt;
    bend[7] = grip ? min(.045, max(.012, grip.radius)) : .019 / root.scale.x;
    bend[10] = cup ? -cup : fan>.0001 ? 1+fan : 0;
    bend[11] = -wrap;
    bend[13] = (1-rest)*min(1, Math.abs((t+.92)%4.33-2)*13);
    bend[14] = ear;
    bend[15] = mouth;
    bend[16] = breath;
    bend.web[10] = tongue;
    model.showBend(bend,claws);
    head.position.set(.006*turn, -.013-.020*tuck+.0016*breath, -.300+.041*tuck);
    head.rotation.set(pitch, .06*breath, turn, 'ZXY');
  }
  return { root, head, spine, hang };
}

function bough(kit, parent) {
  const { grid, line } = kit;
  // Keep a level underside where each pair of feet bears weight.
  grid(parent, 72, 52, 0xa38b6e, .6, (t,u) => {
    const x = t*3-1.5, a = tau*u, outside = ease(Math.abs(x),.22,.75);
    const grain = .5*sin(22*a+4*x)+.22*sin(31*a-10*x)+.28*sin(19*a+13*x);
    const r = .019 + .0004*sin(8*a+4*x) - .007*x*outside + .00053*grain;
    const rise = max(0,Math.abs(x)-.35)**2;
    return [x,.019+r*cos(a)+.064*outside+rise, r*sin(a)-.053*outside+.34*rise,
      null,null,max(.15,.65+.21*cos(a)+.40*grain+.21*sin(9*a-28*x))];
  });
  line(parent,[[-.39,.03,-.012,.014],[-.31,.058,-.058,.009],[-.23,.08,-.1,.006],
    [-.18,.17,-.16,.002]],0x967358,8,.6);
}

// All the plant details of one feeding shot share one mesh. The local
// origin is the centre of the flower cup or the skin of the ripening fig.
export function feedingSpray(kit, parent, fruit, stemPath) {
  const { grid, line, group } = kit;
  const twig = group(parent);
  const stem = fruit ? 0x899552 : 0xa27847;
  function twigLine(path) { line(twig, path, stem, 7, .6); }
  twigLine(stemPath || [[-1.1,-1,.61,.029],[-.76,-.35,.085,.021],[-.54,-.149,-.038,.014],[-.26,-.048,-.034,.009],[-.153,-.012,-.02,.006],
    [-.09,.018,-.012,.004],[-.041,.024,0,.0026],[-.008,fruit ? .018 : 0,0,.0015]]);
  for(let i=0;i<7;i++) {
    const x=-.091-i*.022, y=.018-i*.008, z=-.011-.003*i;
    const length=.105+.034*cos(i*2.3), r=fruit ? .031 : .015, side=i%2?1:-1;
    grid(twig,13,6,fruit?0x6d994a:0x74a185,.6,(t,u)=>{
      const w=(u*2-1)*r*sin(PI*t)**.83;
      return [x-length*t*(.5+.8*sin(i*2.4)) + w*.94, y+side*length*t-.042*t*t,
        z-.018*t+w*.22-.006*sin(PI*u)*sin(PI*t),null,null,.55+.29*t+.64*(u===.5)+.17*sin(29*t-3*u)];
    });
  }
  for (let i=0;i<4;i++) {
    const x=[0,-.041,-.089,-.082][i], y=[0,-.041,.046,.006][i], z=[0,-.021,.002,.042][i];
    if(i) twigLine([[-.089,.017,-.012,.0027],[x-.008,y+(fruit ? .019 : 0),z,.0014]]);
    if(fruit) {
      // The ripening fruit is stippled and tapered toward the stalk.
      grid(twig,16,24,i===2?0xd7953a:0xcd425c,.6,(t,u)=>{
        const a=tau*u, r=.021*sin(PI*t)*(1-.15*cos(PI*t));
        return [x-.015+r*cos(a)+.007*(1-t), y-.005+.024*cos(t*PI), z+r*sin(a),
          null,null,1.08+.44*cos(t*PI)+.35*sin(195*t+77*u)*cos(21*t-56*u)];
      });
    } else {
      // A brush of long cream-coloured stamens with golden anthers.
      grid(twig,6,12,0xc28953,.6,(t,u)=>[x-.013+.016*t,
        y+(.003+.009*t)*cos(tau*u),z+(.003+.009*t)*sin(tau*u),null,null,.7+.6*t]);
      for(let k=0;k<39;k++) {
        const phi=k*2.39996, reach=Math.sqrt((k+.5)/39);
        grid(twig,5,4,0xffe6a4,.6,(t,u)=>{
          const r=reach*(.007+.016*t*t), w=t>.93 ? .0014 : .00065;
          return [x+t*(.025-.009*reach+.002*sin(k)), y+r*cos(phi)+w*cos(tau*u),
            z+r*sin(phi)+w*sin(tau*u),null,null,.8+.84*t];
        });
      }
    }
  }
  return twig;
}

function flecks(kit, parent, pollen) {
  const part=kit.group(parent);
  part.position.set(0, pollen ? -.014 : -.056, pollen ? -.06 : -.19);
  for(let i=0;i<(pollen?26:15);i++) {
    const x=pollen ? .012*sin(i*2.4) : .032*sin(i*2.4);
    const y=pollen?-.011-.011*(i%9)/9:-.056+.011*(x/.032)**2;
    const z=pollen?-.07+.014*(i%5)/5:-.189-.033*sin(4.1*i);
    const r=pollen ? .0014 : .002;
    kit.grid(part,4,5,pollen?0xffcc38:0xadccdd,.6,(t,u)=>[
      x+r*sin(PI*t)*cos(tau*u), y-part.position.y+r*sin(PI*t)*sin(tau*u), z-part.position.z+r*cos(PI*t),null,null,1.55+.95*sin(tau*u)]);
  }
  return part;
}

// A real colony grip needs only the family, without the film's props.
// The extra six seconds of the cycle ease back from shelter to grooming.
function nurse(adult,pup,t,sway,twitch,alert,reply) {
  const cradle=.25+.22*cos(.64*t)+.52*windowAt(t,18,26,30,36);
  let wash=(windowAt(t,2,4,8,9.5)+windowAt(t,12,14,18,20)+windowAt(t,22,24,27,29))*(1-alert);
  let fold=max(cradle,alert), mother=0, peep=0, scan=0;
  if(reply) {
    const w=reply.weight;
    scan=w*reply.alarm;
    mother=w*reply.mother;
    peep=w*reply.pup;
    fold=T.MathUtils.lerp(fold,.16+.84*max(reply.meet,reply.alarm),w);
    wash=T.MathUtils.lerp(wash,reply.meet,w);
    twitch=T.MathUtils.lerp(twitch,reply.ear,w);
  }
  // A pup nestles into the lap just after each brush, rather than
  // oscillating in phase with its mother. Keep the grip on her chest.
  const rhythm=9.6*t+.47*sin(t*3.6);
  const motion=reply?.quiet ? 1-reply.weight : 1;
  const stroke=(.5+.5*sin(rhythm)*motion)*wash;
  const nuzzle=(.5+.5*sin(rhythm-1.13)*motion)*wash;
  adult.hang(t,sway,(.65*(1-fold)+.12)*(1-alert),.56*fold+.26*(alert+scan),-1.73-.54*wash+.11*stroke+.14*mother,
    -.36-.22*wash+.09*sin(t*1.7)+.41*mother-.74*scan,.24+.71*wash,.5*stroke+.8*mother,.86*stroke,twitch,0);
  // Follow the pup as it turns. At full extension the tip of the
  // tongue just brushes the down at the base of its cheek.
  adult.head.position.y-=.006*stroke;
  adult.head.position.z+=.006*stroke;
  pup.root.position.set(-.021,-.033+.006*wash,-.015)
    .applyQuaternion(adult.spine.quaternion).add(adult.spine.position).applyQuaternion(adult.root.quaternion);
  pup.root.scale.setScalar(.43);
  pup.root.rotation.x=-.44+.03*sin(t*2.7)+.12*peep+.034*nuzzle;
  pup.hang(t+.66,sway-.04+.04*sin(1.5*t),.01,.26+.22*fold,-1.29+.14*sin(1.33*t)-.084*nuzzle,
    -.67+.23*cos(2*t)+.36*peep+.14*nuzzle,.06,.09+.08*sin(9*t)+.73*peep,
    0,.47*twitch-.65*peep+.22*nuzzle,.56*wash+.29*nuzzle+.19*scan);
}

export function makeNursery(g,grip) {
  const root=new T.Group();
  root.name='Nursery';
  const source=wildlifeMesh(g.scene).material;
  const coat=root.userData.coat=source.clone();
  coat.uniforms={...source.uniforms,moonRim:{value:.16},skyPhase:{value:0},rainFilm:{value:0}};
  const adult=hangingFox(root,false,g.presetName==='high',grip);
  const pup=hangingFox(root,true,false);
  function pose(t,alert,cue) {
    coat.uniforms.skyPhase.value=min(1.58,source.uniforms.skyPhase.value);
    const sway=g.rig?.reduced?0:.016*sin(t*1.53);
    nurse(adult,pup,t,sway,sin(2.6*t)*(.48+.41*cos(t*.61)),alert,cue && nurseryReply(cue,g.rig?.reduced));
  }
  return {root,pose};
}

// The wet belly is about 50 mm below the thorax. Curl in as the
// tongue extends, pause between short bouts, then raise the chin.
export function wetFurLap(t,reduced) {
  const cycle=t%1.89;
  const strokes=windowAt(cycle,.08,.27,1.27,1.59);
  return reduced ? .55 : strokes*(.5+.5*cos(11*t+.54*sin(3.4*t)));
}

export function makeFilmBats(g) {
  // Share the loaded atlas but give these two models independent exposure.
  const source=wildlifeMesh(g.scene).material;
  const root=new T.Group();
  const coat=root.userData.coat=source.clone();
  coat.uniforms={...source.uniforms,furDrift:{value:0},skyPhase:{value:0},
    moonRim:{value:.18},rainFilm:{value:0}};
  const kit=wildlifeMesh(root);
  const adult=hangingFox(root,false,g.presetName!=='low');
  const pup=hangingFox(root,true,false), pupHead=pup.head.scale.clone();
  bough(kit,root);
  const gum=feedingSpray(kit,root,false), fig=feedingSpray(kit,root,true);
  const dust=new PlantTraces(root);
  const pollen=flecks(kit,adult.head,true), drops=flecks(kit,adult.spine,false);
  kit.finish();

  function pose(kind,t,aspect,eye,aim) {
    const nursing=kind==='pup', meeting=kind==='reunion', drink=kind==='lick';
    const guard=kind==='guard', meal=kind==='blossom'||guard;
    coat.uniforms.skyPhase.value=min(1.58,source.uniforms.skyPhase.value);
    coat.uniforms.rainFilm.value=drink ? .63 : 0;
    pup.root.visible=nursing||meeting||guard;
    pup.head.scale.copy(guard ? adult.head.scale : pupHead);
    pup.root.name=guard ? 'Rival flying-fox' : 'Flying-fox pup';
    dust.clear();
    gum.visible=meal;
    pollen.visible=meal && t>1.4;
    pollen.scale.setScalar(max(.01,ease(t,1.4,2.6)));
    fig.visible=kind==='fig';
    drops.visible=drink && t<8;
    adult.root.position.set(0,0,0);
    const motion=g.rig?.reduced?0:1;
    const easeIn=motion*windowAt(t,1,9,19,28);
    const sway=motion*.016*sin(t*1.53);
    const twitch=sin(2.6*t)*(.48+.41*cos(t*.61));
    let azimuth, distance, width;
    if(nursing) {
      nurse(adult,pup,t,sway,twitch,0);
      aim.set(-.01,-.207-.019*easeIn,.05);
      azimuth=-.49+.26*easeIn;
      distance=.70-.28*easeIn;
      width=.221;
    } else if(meeting) {
      const meet=ease(t,5,11), shelter=ease(t,17,23);
      const chirp=windowAt(t,0,1,5,7)*(.52+.48*sin(t*11));
      const sniff=meet*(1-shelter)*(.5+.5*cos(3.8*t));
      adult.root.position.x=.094;
      pup.root.position.set(-.094,0,0);
      pup.root.scale.setScalar(.7);
      pup.root.rotation.x=-.10;
      adult.hang(t,-.192*meet+.43*sway,.01+.54*shelter,.15*shelter,-1.48-.64*meet-.16*sniff,
        -.17-.89*meet+.18*chirp,meet,.07*sniff,.42*sniff,-chirp,0);
      pup.hang(t+.55,.176*meet-.38*sway,.032,.08+.35*shelter,-1.36+.15*meet,
        .08+.86*meet+.13*chirp,.05,.84*chirp,0,twitch,.83*shelter);
      aim.set(0,-.19-.046*easeIn,.024);
      azimuth=-.39+.12*easeIn+.57*motion*shelter;
      distance=.73-.245*easeIn;
      width=.331-.085*easeIn;
    } else if(guard) {
      // The visitor leans towards the flowers, then swings back each time
      // the resident spreads its wings and calls. Both keep their grips.
      const alert=ease(t,6.6,9.5), approach=windowAt(t,1,7,10,17);
      const flare=windowAt(t,9.9,10.7,13,14)+windowAt(t,14.6,15.2,17.7,19.3);
      const voice=flare*(.62+.38*sin(8*t)), sip=windowAt(t,0,1,5.5,6.8);
      const tongue=sip*(.5+.5*sin(15*t));
      adult.root.position.x=-.12;
      adult.hang(t,sway+.039*alert,.12+.85*flare,0,-1.34-.24*sip-.29*alert-.13*voice,
        -.17-.6*sip+1.32*alert,.08*sip,.72*tongue+voice,.92*tongue,twitch,0);
      gum.position.set(-.196-.002*tongue,-.306,.076);
      pup.root.position.set(.12,0,0);
      pup.root.scale.setScalar(.97);
      pup.root.rotation.x=-.07;
      pup.hang(t+.55,-.11*approach+.23*flare+.015*sin(t*2),.06,.14*flare,
        -1.45+.08*cos(2*t),-.56-.64*approach-.26*flare,.03,.03,0,-voice,0);
      aim.set(-.036,-.205,.025);
      azimuth=.19-.45*motion*alert;
      distance=.73;
      width=.52;
    } else if(drink) {
      const curl=windowAt(t,0,1.65,7.85,9.76), lap=curl*wetFurLap(t,!motion);
      adult.hang(t,sway,.28*curl,0,-1.43-.99*curl-.24*lap,.28*sin(t*1.72),
        .98*curl,.62*lap,lap,twitch,0);
      // The last drops cling until the final lick.
      drops.scale.setScalar(max(.01,1-ease(t,2,8)));
      aim.set(0,-.235,.051);
      azimuth=.86;
      distance=.49;
      width=.21;
    } else {
      const fruit=kind==='fig', spray=fruit?fig:gum;
      const contact=windowAt(t%6,0,1.65,4.45,5.75);
      const nibble=contact*(.5+.5*sin(15*t));
      adult.hang(t,sway,fruit ? 0 : .12,0,-1.34-.24*contact+.034*nibble,
        -.17-.6*contact+.063*sin(2*t),.08*contact,.73*nibble,fruit ? .27*contact : .92*nibble,
        twitch,0,fruit ? .32*contact : 0);
      spray.position.set(-.076-.002*nibble,fruit ? -.29 : -.306,.076);

      aim.set(-.042,-.25-.045*easeIn,.03);
      azimuth=.54+.46*easeIn;
      distance=.61-.21*easeIn;
      width=.245-.043*easeIn;
    }
    if(meal) {
      // Give under the tongue and spring back after contact. The hungry
      // rival never releases pollen just by approaching the branch.
      const cycle=guard?t:t%6;
      const contact=guard?windowAt(t,0,1,5.5,6.8):windowAt(cycle,0,1.65,4.45,5.75);
      const roll=motion*(.5+.5*sin(15*t))*contact;
      const rebound=max(0,cycle-(guard?5.5:4.45));
      const bend=roll*.006-motion*.005*sin(14*rebound)*Math.exp(-3.1*rebound);
      gum.position.x-=.45*bend;
      gum.position.y-=bend;
      gum.rotation.z=-.7*bend;
      if(motion) {
        const mark=cycle<3.48 ? 1.78:3.48;
        dust.burst('blossom',gum.position,cycle-mark);
        dust.finish();
      }
    }
    azimuth+=.075*motion*sin(t*.24);
    const radius=max(distance,width/(.75*aspect));
    eye.set(sin(azimuth)*radius,-.075*radius,cos(azimuth)*radius).add(aim);
  }
  return {root,pose,dispose(){
    dust.dispose();
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    coat.dispose();
  }};
}
