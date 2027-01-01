import test from 'node:test';
import { strict as assert } from 'node:assert';
import { Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { CAMP, Camp } from '../js/ambient.js';
import { FoxLife } from '../js/fox-life.js';
import { foxReply,nurseryReply } from '../js/fox-dialogue.js';

function call(kind,age,reply='yes',index=0) {
  const delay=.82;
  return {kind,delay,reply,t:age+delay,index,answering:age>=0,
    duration:delay+(reply!=='yes'?2.4:kind==='contact'||kind==='alarm'?2.5:4.6)};
}

test('The addressed fox listens before opening its jaw, then its companion answers',()=>{
  for(const index of [0,1]) {
    const respond=(t,familiar=false)=>foxReply({...call('contact',t,'yes',index),familiar});
    const lead=index?'second':'first', other=index?'first':'second';
    assert.ok(Math.abs(respond(-.51)[lead].ear)>.9);
    assert.equal(respond(-.51)[lead].mouth,0);
    assert.ok(respond(.14)[lead].mouth>.7);
    assert.equal(respond(.14)[other].mouth,0);
    assert.ok(respond(.86)[other].mouth>.7);
    assert.ok(respond(.56,true)[other].mouth>.7);
    assert.equal(respond(.56,false)[other].mouth,0);
  }
});

test('Invitations, hesitation, space, grooming and comfort change the wing and face pose',()=>{
  const play=foxReply(call('play',.67)).first;
  const wait=foxReply(call('play',.67,'wait')).first;
  const space=foxReply(call('play',.67,'no')).first;
  assert.ok(play.fan>.8 && wait.fan<.21 && space.fan>.9);
  assert.ok(space.tilt<0 && play.tilt>0 && wait.wrap>.2);
  assert.ok(foxReply(call('play',.67),true).first.fan<.5*play.fan);
  assert.ok(foxReply(call('comfort',2)).second.rest>.6);
  assert.ok(foxReply(call('groom',1.27)).first.tongue>.8);
  assert.ok(foxReply(call('groom',3.14)).second.tongue>.8);
  assert.ok(foxReply(call('alarm',.7)).first.wrap>.35);
});

test('The pup peeps after its mother calls, then they settle together',()=>{
  const respond=t=>nurseryReply(call('contact',t));
  assert.ok(respond(.15).mother>.9 && !respond(.15).pup);
  assert.ok(respond(.76).pup>.9 && !respond(.76).mother);
  assert.ok(respond(1.77).meet>.9);
  assert.ok(nurseryReply(call('comfort',1.57)).meet>.9);
  assert.ok(nurseryReply(call('alarm',1.57)).alarm>.9);
  assert.equal(respond(2.5).weight,0);
});

for(const preset of ['low','high']){
  test('A food signal draws Pico to the fig without completing a game on '+preset,()=>{
    const g=fixture('flyingfox',preset);
    g.presetName=preset;
    g.clock.h=g.clock.sunset+.21;
    g.animal.pos.set(CAMP.x,g.env.H(CAMP.x,CAMP.z)+12,CAMP.z);
    g.camp=new Camp(g.env,g.scene,preset==='low'?160:700);
    const life=new FoxLife(g);
    life.update(.03);
    const p=life.play, nest=life.nest;
    const origin=p.rigs.map(r=>r.root.position.clone());
    const saved=JSON.stringify(g.save);
    g.lens={shot:p.focus};
    p.t=17.74;
    let cue=call('food',1.8);
    g.communication={cueFor(s){return s===g.lens.shot?cue:null;}};
    life.update(.05);
    assert.ok(!p.blocked);
    assert.equal(p.t,17.74);
    assert.equal(p.round,0);
    const nose=p.rigs[0].head.localToWorld(new Vector3(0,-.021,-.071));
    const fig=p.twig.localToWorld(new Vector3(-.086,-.263,.052));
    assert.ok(nose.distanceTo(fig)<.025);
    p.rigs.forEach((r,i)=>assert.ok(origin[i].equals(r.root.position)));
    cue=null;
    life.update(.05);
    assert.equal(p.round,1);
    g.lens.shot=nest.focus;
    cue=call('comfort',1.92);
    life.update(.05);
    const head=nest.root.getObjectByName('Adult flying-fox').getObjectByName('Skull');
    assert.ok(head.rotation.x<-2.14);
    cue=call('alarm',1.46);
    life.update(.05);
    assert.ok(head.rotation.z<-.9);
    g.eco.weather.phase='storm';
    g.lens.shot=p.focus;
    cue=call('play',.7);
    for(let k=0;k<15;k++)life.update(.05);
    assert.ok(p.blocked && nest.blocked && life.alert>.9);
    assert.equal(p.phase,'shelter');
    assert.equal(p.round,1);
    assert.equal(JSON.stringify(g.save),saved);
  });
}
