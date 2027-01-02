// One story-local Cloud. The park's family bonds, rescue and First Day checkpoint
// have no part in this visit. All gesture and call delays run on simulation time.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { bearingPan } from './sound.js?v=753c2b5710';
import { Story } from './story.js?v=753c2b5710';
import { Follower } from './companions.js?v=753c2b5710';
import { TwigPlay } from './twig-play.js?v=753c2b5710';
import { socialPose, clearSocialPose } from './ronin-wildlife/social-motion.js?v=753c2b5710';
import { closed, distance, homeKey, inRange, wildRecord } from './wild-goals.js?v=753c2b5710';

const { smoothstep, clamp } = T.MathUtils;
const seated = (a, site) => a.state === 'perch' && !a.hop && a.site?.id === site.id;
const actors = new WeakMap();
// The longer player call is 1.87 s. Leave a gap before the 1.19 s reply.
const ANSWER_DELAY=2, GREETING=3.4;

// Use actual separate grips, on the same bough where possible. A checkpoint
// contains the tree centre, never a preset-dependent mesh/branch index.
function branchPair(g, near, exclude, key) {
  const B = g.env.branches;
  const candidates = B.treesNear(near.x, near.z, 125)
    .filter(i => !closed(g, i) && !exclude.includes(i) && inRange(g, g.env.trees[i]))
    .map(i => ({ i, rank: homeKey(g,i) === key ? -1 : distance(g.env.trees[i], near) }))
    .sort((a,b) => a.rank - b.rank);
  let best = Infinity, pair;
  for (const {i,rank} of candidates) {
    if (rank > best) break;
    const sites = B.siblings({ tree:i, id:-1 }).filter(s => !s.hollow && s.height > 4 &&
      s.r >= g.animal.species.perch.minR && s.top.y > g.env.floor(s.top.x, s.top.z) + 1);
    for (const a of sites) for (const b of sites) {
      const gap = a.top.distanceTo(b.top);
      if (gap < .55 || gap > 2.35) continue;
      const across = Math.abs(Math.cos(a.yaw)*(b.top.x-a.top.x) - Math.sin(a.yaw)*(b.top.z-a.top.z));
      const cost = rank + 6*Math.abs(gap-.8) + 9*Math.abs(a.top.y-b.top.y) +
        6*(gap-across) + Math.abs(a.height-11) + 6*Math.max(0,1.7-distance(a.top,g.env.trees[i]));
      if (cost < best) { best=cost; pair=[a,b]; }
    }
    if (rank === -1 && pair) return pair;
  }
  return pair;
}

// A single curved, double-sided vane caught in the shelter tree. Its narrow
// centre strip is the shaft. Wind bends the free end around the lodged base.
function featherMesh() {
  const points=[], rgb=[], triangles=[];
  const colour = new T.Color();
  for (let i=0; i<=30; i++) {
    const u=i/30, span=.028*Math.pow(Math.sin(Math.PI*u),.68)*(i===13||i===21 ? .69 : 1);
    for (const [j,x] of [-span-.001,-.001,.001,span*.7+.001].entries()) {
      points.push(x+.043*u*u, .202*u-Math.abs(x)*.37, .04*u*u+Math.abs(x)*.3);
      colour.setHex(j===1 || j===2 ? 0xd6ad57 : u<.32 ? 0xffe578 : 0xfffcf0);
      rgb.push(colour.r,colour.g,colour.b);
      const k=points.length/3-1;
      if (i && j) triangles.push(k-5,k-4,k,k-5,k,k-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.87}));
  mesh.name='Cloud’s lost feather';
  return mesh;
}

export function startLostFeather(g) {
  const record = wildRecord(g);
  const cp = record.lostFeather;
  const saved = cp?.version===1 && cp.friend==='Cloud' &&
    ['explore','storm','reply','home'].includes(cp.step) ? cp : null;
  // The short arc over the east lawns has two possible hiding places. Flying
  // higher over the first trees sends Cloud across the other side of the track.
  const home = branchPair(g,{x:333,z:251},[],saved?.home);
  const cover = home && branchPair(g,{x:239,z:108},[home[0].tree],saved?.cover);
  const hide = high => branchPair(g,high?{x:142,z:98}:{x:321,z:58},
    [home[0].tree, cover[0].tree],saved?.lost);
  const lost = cover && hide(!!saved?.high);
  if (!lost || !home || !cover) {
    g.mode='free';
    g.hud.toast('The trees are unavailable. You can still explore in Free Roam.',4000);
    return null;
  }
  return new LostFeather(g,home,cover,lost,saved);
}

class LostFeather {
  constructor(g,home,cover,lost,saved) {
    this.g=g;
    this.home=home;
    this.cover=cover;
    this.lost=lost;
    this.high=!!saved?.high;
    this.clue=!!saved?.clue;
    this.assist=false;
    this.oldStorm=g.eco.forced.storm;
    g.eco.forced.storm=0;
    const a=g.animal;
    const first=saved?.step==='home'?lost:['storm','reply'].includes(saved?.step)?cover:home;
    a.placeOnSite(first[0]);
    a.energy=100;
    a.roll=a.pitch=a.flip=a.flare=a.feedT=a.call=a.walk=0;
    a.approach=null;
    g.feeding=null;
    g.senseReady=0;
    g.needs.set('off');
    g.clock.set(8.2,0);
    g.rig.set('third');
    g.rig.pos=null;
    g.rig.zoom=1;
    g.rig.pitch=.12;
    g.hud.tipClose();

    // Reuse the painted companion and props on replay. The family portrait
    // is built only once, regardless of the number of exhibition visitors.
    let props=actors.get(g);
    if (!props) {
      const friend = new Follower(g.env,g.scene,a.species,a.pos,.96);
      const twig = new TwigPlay({g,actors:[a,friend.a]}).stick;
      twig.position.set(0,-.05,-.061);
      friend.a.model.head.add(twig);
      props={friend,twig,feather:featherMesh()};
      actors.set(g,props);
    }
    Object.assign(this,props);
    const b=this.friend.a;
    b.placeOnSite(saved && first!==home ? lost[1] : home[1]);
    b.roll=b.pitch=b.flip=b.flare=b.feedT=b.call=b.walk=0;
    b.approach=null;
    b.events.length=0;
    this.friend.cool=0;
    this.friend.side=1;
    b.model.root.visible=true;
    g.scene.add(b.model.root,this.feather);
    this.twig.visible=this.feather.visible=false;
    b.animate(0,false);
    this.feather.position.copy(cover[0].top).addScaledVector(cover[0].dir,.32);
    this.feather.rotation.y=cover[0].yaw;

    const steps=[
      {id:'play', text:'Screech to start a twig game with Cloud.', check:()=>this.played},
      {id:'explore', text:'Fly together over the lawns. Try the canopy or skim the trees.',
        check:()=>a.state==='fly' && distance(a.pos,home[0].top)>65 && this.friend.a.state==='fly'},
      {id:'storm', text:'A shower! Perch in the shelter tree. Look for a pale feather.',
        check:()=>this.answered},
      {id:'reply', text:'Follow Cloud’s reply. Perch beside your friend and screech.',
        check:()=>this.reunited},
      {id:'home', text:'Lead Cloud home. Perch together in the first tree.', check:()=>this.settled},
    ];
    for (const step of steps) {
      step.start=()=>this.begin(step.id);
      step.target=()=>this.point();
    }
    g.storyDef={id:'lostFeather',title:'The Lost Feather',scale:0,steps};
    g.story=new Story(g,g.storyDef);
    g.storyT0=g.t;
    if (saved) {
      g.story.i=steps.findIndex(s=>s.id===saved.step);
      g.hud.toast('Back with Cloud · The Lost Feather',2100);
    }
    this.resuming=!!saved;
    g.story.begin();
    this.resuming=false;
    g.objTarget=g.story.target();
  }

  get step() { return this.g.story?.step?.id; }
  get pair() {
    return this.step==='play' || this.step==='home' ? this.home :
      this.step==='reply' ? this.lost : this.cover;
  }
  together() {
    return seated(this.g.animal,this.pair[0]) && seated(this.friend.a,this.pair[1]) &&
      this.friend.pos.distanceTo(this.g.animal.pos)<2.55;
  }
  view() {
    if (this.step==='storm' && seated(this.g.animal,this.cover[0])) return this.feather.position;
    return this.together() ? this.friend.pos : null;
  }
  point() {
    return seated(this.g.animal,this.pair[0]) ? null : this.pair[0].top;
  }
  landing() {
    const a=this.g.animal, s=this.pair[0];
    return a.state==='fly' && !closed(this.g,s.tree) && a.pos.distanceTo(s.top)<=a.F.range ? s : null;
  }
  begin(step) {
    const g=this.g, a=g.animal;
    this.since=g.story.t;
    this.answerAt=null;
    this.greeting=null;
    if (step==='storm') {
      if (!this.resuming) {
        this.high=a.pos.y-g.env.floor(a.pos.x,a.pos.z)>15;
        if (this.high) this.lost=branchPair(g,{x:142,z:98},[this.home[0].tree,this.cover[0].tree]) || this.lost;
        g.flock.alarm();
      }
      this.squall=this.resuming ? null : g.story.t;
      this.lookAfter=g.t;
      this.separated=this.resuming;
    }
    if (step==='reply') this.separated=true;
    if (step==='home') this.squall=null;
    this.feather.visible=step==='storm';
    this.save();
    if (!this.resuming && step!=='play') g.persist();
  }
  save() {
    const g=this.g;
    if (!this.step || this.step==='play') return;
    wildRecord(g).lostFeather={version:1,friend:'Cloud',step:this.step,
      home:homeKey(g,this.home[0].tree),cover:homeKey(g,this.cover[0].tree),
      lost:homeKey(g,this.lost[0].tree),high:this.high,clue:this.clue};
  }

  call() {
    const g=this.g;
    if (g.story.t<this.nextCall || this.greeting!=null || this.answerAt!=null) return;
    this.nextCall=g.story.t+GREETING;
    g.animal.call=1;
    g.voices.screech(0,.95);
    g.mark('call');
    if ((this.step==='play'||this.step==='reply') && this.together()) {
      this.greeting=g.story.t;
      this.answerAt=g.story.t+ANSWER_DELAY;
    } else if (this.step==='storm' && this.separated && this.friend.pos.distanceTo(g.animal.pos)<165) {
      this.answerAt=g.story.t+ANSWER_DELAY;
      g.story.step.text='Listen for Cloud’s answering call.';
    } else if (this.step==='reply'||this.step==='home'||this.step==='explore') {
      this.answerAt=g.story.t+ANSWER_DELAY;
    } else {
      g.hud.toast('Fly closer to the marked tree.',1800);
    }
  }
  answer() {
    const {g}=this, a=g.animal, b=this.friend.a;
    this.answerAt=null;
    const pan=bearingPan(g,b.pos);
    b.call=1;
    g.voices.screech(pan,.95/(1+b.pos.distanceTo(a.pos)/108),'friend');
    if (this.step==='storm') {
      this.answered=true;
      g.hud.showMarks([{...this.lost[1].top,kind:'flock',label:'Cloud',resident:true}],7);
    }
  }
  toggle() {
    this.assist=!this.assist;
    this.g.hud.toast(this.assist?'You choose when to perch. Steer to take over.':'You have the lead.',1900);
  }
  hint() {
    const g=this.g, a=g.animal;
    if (a.state==='approach') return 'Reaching for the branch…';
    if (a.state==='fly') return this.landing()?'Tap Perch or press E':
      this.assist?'Guide on · Steer to take over':'Steer towards the arrow or tap Guide';
    if (this.greeting!=null || this.answerAt!=null) return 'Watch Cloud’s crest';
    if (this.step==='home' && seated(a,this.home[0])) return 'Let Cloud settle beside you';
    if (this.step==='storm' && seated(a,this.cover[0])) return this.clue?'Tap Screech or press R':'Tap Look or press F · Screech to call';
    if (this.step==='play' || this.step==='reply') {
      if (this.together()) return 'Tap Screech or press R';
      if (seated(a,this.pair[0])) return 'Wait for Cloud to perch';
    }
    return 'Hold Take off or Space to fly';
  }

  drive(dt,I) {
    const {g,friend}=this, a=g.animal, b=friend.a, step=this.step;
    if (!step) return;
    if (Math.abs(I.x)>.16 || Math.abs(I.y)>.16 || I.ascend || I.descend) this.assist=false;
    const goal=this.point();
    if (this.assist && a.state==='fly' && goal) {
      const turn=Math.atan2(a.pos.x-goal.x,a.pos.z-goal.z)-a.yaw;
      const y=goal.y+Math.min(12,distance(goal,a.pos)*.21);
      I.x=clamp(-Math.atan2(Math.sin(turn),Math.cos(turn))*1.55,-1,1);
      I.y=clamp((y-a.pos.y-a.vy*.55)*.27,-1,1);
      I.flap=a.pos.y<y+.6;
    }

    const t=g.story.t;
    const weather=this.squall==null?0:t-this.squall;
    this.squallLevel=.88*smoothstep(weather,0,2.7)*(1-smoothstep(weather,6,14));
    if (step==='storm') {
      if (b.pos.distanceTo(a.pos)>22 && distance(b.pos,this.home[0].top)>40) this.separated=true;
      this.feather.rotation.z=-.87+(g.rig.reduced?0:.06*Math.sin(t*3.3));
      if (seated(a,this.cover[0]) && !this.clue && g.wildSenseT>this.lookAfter) {
        this.clue=true;
        this.save();
        g.hud.showMarks([{...this.lost[0].top,kind:'flock',label:'A rustle',resident:true}],6);
      }
      if (this.separated && this.answerAt==null && a.pos.distanceTo(b.pos)<165) {
        g.story.step.text=this.clue?'A pale crest feather! Screech and wait for a reply.':
          seated(a,this.cover[0])?'Look at the feather, or screech for Cloud.':
          'Perch by the feather or screech to call for Cloud.';
      }
    }
    if (this.answerAt!=null && t>=this.answerAt) this.answer();
    const together=this.together();
    if (step==='home') {
      if (together) {
        this.arrival??=t;
        this.settled=t-this.arrival>=GREETING;
      } else this.arrival=null;
    }
    if (step==='play' || step==='reply') {
      if (!together) this.greeting=null;
      if (this.greeting!=null && t-this.greeting>GREETING) {
        if (step==='play') this.played=true;
        else this.reunited=true;
      }
    }
    const start=this.greeting ?? this.arrival;
    const playing=together && (step==='play'||step==='reply'||step==='home');
    const phase=start==null ? (t-this.since)%7/GREETING : (t-start)/GREETING;
    socialPose(a,b,'play',playing?phase:-1,g.rig.reduced,{kind:'Playful',leads:start==null});
    this.twig.visible=playing && phase<1;
    // Cloud flies under the ordinary animal controller, without snapping to
    // the next tree. During the storm the player can head straight to Cloud.
    const destination=step==='storm'||step==='reply'?this.lost[1]:
      step==='play'||(step==='home' && seated(a,this.home[0]))?this.home[1]:null;
    if (!destination) friend.update(dt,a,{trail:3,avoidGround:true});
    else if (seated(b,destination)) friend.update(dt,b);
    else friend.update(dt,a,{guide:{active:true,point:destination.top,site:destination}});
    b.events.length=0;
  }

  finish(mins) {
    const g=this.g;
    delete wildRecord(g).lostFeather;
    g.objTarget=null;
    this.dispose();
    g.feather=null;
    const $=id=>document.getElementById(id);
    $('sumBody').innerHTML='<h2>Two crests in the morning sun</h2><p>Cloud remembered the game. This time, your friend followed you home.</p><p>The Lost Feather · '+mins+' min</p>';
    $('summary').classList.add('on');
    $('sumAgain').textContent='Fly together again';
    $('sumAgain').onclick=()=>g.setMode('feather');
    g.persist();
  }
  dispose() {
    const g=this.g;
    if (this.oldStorm===undefined) delete g.eco.forced.storm;
    else g.eco.forced.storm=this.oldStorm;
    clearSocialPose(g.animal);
    clearSocialPose(this.friend.a);
    g.animal.familyView=null;
    this.friend.dispose();
    this.feather.removeFromParent();
  }
}
