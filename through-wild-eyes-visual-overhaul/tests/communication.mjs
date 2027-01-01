import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {Communication} from '../js/wild-communication.js';
import {signalVoice,signalSound,actionsFor,cueText} from '../js/wild-signals.js';
import {setup} from '../../tests/through-wild-eyes-visual-overhaul/wild-pair.mjs';

function park(id,r={}) {
  const bird=id==='cockatoo',shot={point:new Vector3(6,1,4)};
  const bursts=[],g={
    animal:{species:{id},pos:new Vector3()},mode:'free',t:10,
    eco:{weather:{}},voices:{[bird?'screech':'chatter']:(pan,vol,role)=>bursts.push({pan,vol,role})},rec:()=>r,
    persists:0,persist(){this.persists++;},
    birdLife:{focus:shot,canRespond:()=>true},
    playmates:{birds:{},foxes:{}},
    foxLife:{play:{focus:shot,root:{visible:true}},nest:{focus:{},root:{visible:true}}},
    lens:{active:true,shot,canWatch:()=>true},
  };
  const c=g.communication=new Communication(g);
  const time=t=>{g.t+=t;c.update(t);};
  const finish=()=>time(c.cue.duration-c.cue.t+.001);
  return {g,c,r,bursts,shot,bird,finish,time};
}

for(const id of ['cockatoo','flyingfox']) {
  test(id+' · call and answer use the Calls slider and only one reply per animal',()=>{
    const {g,c,bursts,bird,time,finish}=park(id);
    assert.ok(c.begin('contact',1));
    assert.ok(!c.begin('play',0));
    const {delay}=c.cue;
    assert.equal(bursts.length,1);
    assert.ok(bursts.every(b=>b.role==='signal' && !b.pan));
    time(delay-.01);
    assert.equal(bursts.length,1);
    assert.ok(cueText(c.cue).includes('softly'));
    time(.05);
    assert.equal(bursts.length,2);
    assert.ok(cueText(c.cue).includes(c.cue.name));
    time(1);
    finish();
    assert.equal(bursts.length,bird?2:3);
    assert.equal(g.persists,1);
    assert.equal(c.cue,null);
  });
  test(id+' · recognition survives reload separately for each animal, warnings and refusals are temporary',()=>{
    const {g,c,finish,r}=park(id,{wild:{other:true}});
    assert.ok(c.begin('contact',1));finish();
    const visit=park(id,JSON.parse(JSON.stringify(r)));
    const next=visit.c;
    assert.ok(next.recognises(c.last.group,1) && !next.recognises(c.last.group,0));
    next.begin('play',1);
    assert.equal(next.cue.reply,'yes');visit.finish();
    next.begin('play',1);
    assert.equal(next.cue.reply,'no');visit.finish();
    next.begin('alarm',1);visit.finish();
    next.begin('play',0);
    assert.equal(next.cue.reply,'no');visit.finish();
    visit.time(13);next.begin('play',0);
    assert.equal(next.cue.reply,'yes');visit.finish();
    assert.deepEqual(visit.r.wild.voices.heard,[true,true]);
    assert.ok(visit.r.wild.other);
    assert.equal(g.persists,1);
    assert.equal(visit.g.persists,1);
  });
  test(id+' · switching views, moving away, threats and auto modes cannot leave phantom replies',()=>{
    for(const interrupt of [
      g=>g.lens.shot={},g=>g.lens.active=false,g=>g.sky={danger:{}},
      g=>g.animal.pos.x=90,g=>g.bench=true,g=>g.mode='tour',g=>g.mode='survival',
      g=>g.eco.weather.phase='storm',g=>g.growth={piloting:true},g=>g.autopilot={on:true}
    ]) {
      const {g,c,r,time,bursts}=park(id);
      assert.ok(c.begin('contact',0));
      interrupt(g);time(1.7);
      assert.equal(c.cue,null);
      assert.equal(bursts.length,1);
      assert.equal(g.persists,0);
      assert.equal(r.wild,undefined);
      assert.equal(c.begin('contact',0),false);
    }
    const {c,r,finish}=park(id,{wild:{voices:{v:3,heard:'new'}}});
    assert.ok(!c.begin('missing',0) && !c.begin('contact',-1));
    assert.ok(c.begin('contact',0));finish();
    assert.deepEqual(r.wild.voices,{v:3,heard:'new'});
  });
  test(id+' · accepted chase leaves the player in control and stops on danger',()=>{
    const g=setup(id);
    g.placeAtStart(g.animal);
    g.playmates={};g.foxLife={};
    g.pair.call(g.animal);
    const shot={};
    g.lens={active:true,shot,companion:shot,canWatch:()=>true,close(){this.active=false;}};
    const c=g.communication=new Communication(g);
    function step(n) {
      for(let i=0;i<n;i++) {
        g.t+=1/30;c.update(1/30);g.pair.update(1/30,g.animal);
      }
    }
    step(101);
    for(const action of ['contact','chase']) {
      assert.ok(c.begin(action,1));
      assert.equal(c.cue.reply,'yes');
      step(Math.ceil(c.cue.duration*30)+1);
    }
    assert.ok(c.chase && !g.lens.active);
    assert.equal(g.animal.state,id==='cockatoo'?'perch':'hang');
    const pos=g.animal.pos.clone();
    g.animal.act('takeoff');
    step(45);
    assert.ok(c.chase.elapsed>1 && g.pair.members.every(m=>m.chase>0));
    assert.ok(g.animal.pos.equals(pos));
    g.sky={danger:{}};
    c.fly(.04);
    assert.equal(c.chase,null);
    g.pair.clear();
  });
}

test('Flying foxes · a shy animal hesitates until greeted, and the nursery offers only gentle contact and warnings',()=>{
  const {g,c,finish,bursts,time}=park('flyingfox');
  assert.ok(c.begin('play',1));assert.equal(c.cue.reply,'wait');finish();
  assert.equal(g.persists,0);
  assert.ok(c.begin('contact',1));finish();
  assert.ok(c.begin('play',1));assert.equal(c.cue.reply,'yes');finish();
  g.lens.shot=g.foxLife.nest.focus;
  assert.ok(!c.begin('play',0) && !c.begin('chase',0) && !c.begin('groom',0));
  bursts.length=0;
  assert.ok(c.begin('contact',0));
  time(c.cue.delay+.5);assert.equal(bursts.length,2);
  time(.2);assert.equal(bursts.length,3);
  assert.ok(bursts[1].pan<0 && bursts[2].pan>0);
  finish();assert.equal(g.persists,1);
});
test('Each gesture starts a single recorded call on a visible mouth beat',()=>{
  for(const bird of [true,false]) {
    const {g,bursts}=park(bird?'cockatoo':'flyingfox');
    for(const kind of actionsFor(bird?'birds':'foxes')) {
      bursts.length=0;
      signalSound(g,kind);
      assert.equal(bursts.length,1);
      for(const b of bursts) {
        assert.ok(b.vol>0 && b.vol<1 && b.role==='signal');
        assert.equal(signalVoice(kind,0,bird),1);
      }
      assert.equal(signalVoice(kind,.9,bird),0);
    }
  }
});
