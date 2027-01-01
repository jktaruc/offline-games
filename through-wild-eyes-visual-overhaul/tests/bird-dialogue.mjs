import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import {BirdLife} from '../js/bird-life.js';
import {Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

function park(preset='low') {
  const g=fixture('cockatoo',preset),B=g.env.branches;
  g.env.col={resolve(){}};
  const point=new Vector3(300,g.env.H(300,244)+12,244);
  const seats=B.treesNear(300,244,45).flatMap(tree=>B.siblings({tree,id:-1}))
    .filter(o=>o.height>6 && o.r>.025)
    .sort((x,y)=>x.top.distanceToSquared(point)-y.top.distanceToSquared(point));
  g.animal.placeOnSite(seats[0]);
  const pair=new BirdLife(g);
  let active;
  g.communication={cueFor:view=>pair.focus===view ? active:null};
  pair.update(1/30);
  function advance(t) {
    for(let i=0;i<Math.round(30*t);i++) {
      if(active)active.answering=(active.t+=1/30)>=active.delay;
      pair.update(1/30);
    }
  }
  function cue(kind,reply='yes',index=0) {
    active=null;
    advance(.067);
    if(kind)active={kind,reply,index,t:0,delay:.6,
      duration:.6+(reply!=='yes'?2.4:kind==='contact'||kind==='alarm'?2.5:4.6)};
  }
  return {g,pair,advance,cue};
}

for(const preset of ['low','high'])test('A twig offered during a meal reaches two bills, and the lesson carries on · '+preset,()=>{
  const {g,pair,advance,cue}=park(preset);
  pair.set('meal');
  advance(1.83);
  const {actors,pods}=pair,trial=pods.bout;
  const food=g.res.nodes.map(n=>n.uses);
  const sites=actors.map(a=>a.pos.clone());
  assert.ok(pods.fragments.mesh.visible);
  cue('twig');
  const paused=pair.elapsed;
  advance(.5);
  const sprig=pair.dialogue.sprig;
  assert.ok(sprig.stick.visible && !pods.fragments.mesh.visible);
  advance(1.65);
  for(const [i,a] of actors.entries()) {
    const grip=sprig.stick.localToWorld(new Vector3(i?-.065:.065,0,0));
    const bill=a.model.head.localToWorld(new Vector3(0,-.056,-.058));
    assert.ok(grip.distanceTo(bill)<.001 && a.pos.equals(sites[i]));
  }
  assert.equal(pair.elapsed,paused);
  assert.equal(pods.bout,trial);
  cue(null);
  assert.ok(!sprig.stick.parent && !sprig.leaf.parent);
  assert.ok(pods.fragments.mesh.visible);
  // The lifting foot needs to come back up before the nut is in view.
  advance(.26);
  assert.ok(pods.nuts[0].nut.visible);
  advance(2);
  assert.ok(trial.every(t=>t.opened));
  assert.deepEqual(g.res.nodes.map(n=>n.uses),food);
});

test('The caller can prompt Luma to reply, inspect a gumnut, groom or dance',()=>{
  const {pair,cue,advance}=park();
  const [a,b]=pair.actors;
  cue('contact','yes',1);
  advance(.71);
  assert.ok(!a.call && b.call>.65);
  cue('food','yes',1);
  advance(1.84);
  const {nuts}=pair.pods;
  assert.ok(!nuts[0].nut.visible && nuts[1].nut.visible);
  assert.deepEqual(pair.pods.skill,[0,0]);
  cue('groom');
  advance(2.5);
  assert.ok(pair.jaw.rotation.x<0);
  assert.ok(!nuts.some(n=>n.nut.visible));
  cue('play');
  advance(1.35);
  assert.ok(a.socialCue.crest>.9 && b.socialCue.crest<.6);
  advance(.59);
  assert.ok(b.socialCue.crest>.9);
  cue('comfort');
  advance(2.2);
  assert.ok(a.socialCue.resting>.8 && b.socialCue.resting>.8);
  cue(null);
  assert.ok(!pair.dialogue.active && pair.elapsed>0);
});

test('A hesitant bird checks its neighbour, a refusal turns away, and neither takes the sprig',()=>{
  const {pair,cue,advance}=park();
  const a=pair.actors[0],head=a.model.head;
  cue('twig','wait');
  advance(1.34);
  const tilt=Math.abs(head.rotation.z);
  assert.ok(tilt>.29 && !a.call);
  cue('twig','no');
  advance(1.34);
  assert.ok(Math.abs(head.rotation.z)<tilt && !a.call);
  assert.ok(Math.abs(a.socialCue.look)>1.25);
  assert.ok(head.rotation.y*pair.dialogue.sprig.side<-.9);
  assert.equal(pair.twigs.turn,0);
  cue(null);
  assert.ok(!pair.dialogue.sprig.stick.parent);
});

test('Real hazards interrupt communication even in reduced motion',()=>{
  const {g,pair,cue,advance}=park();
  g.rig={reduced:true};
  cue('alarm');
  advance(1.34);
  assert.ok(pair.actors.every(a=>a.socialCue.crest>0 && a.socialCue.crest<.5));
  cue('twig');
  advance(1.5);
  const sprig=pair.dialogue.sprig;
  assert.ok(sprig.stick.visible && !sprig.leaf.visible);
  g.eco.weather.phase='storm';
  advance(.4);
  assert.equal(pair.phase,'shelter');
  assert.ok(!pair.canRespond() && !pair.dialogue.active && !sprig.stick.parent);
});
