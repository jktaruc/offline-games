import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {setup} from '../../tests/through-wild-eyes-visual-overhaul/wild-pair.mjs';
import {partners} from '../js/wild-family.js';
import {Communication} from '../js/wild-communication.js';
import {canSignalCompanion,companionConfidence,completeCompanionSignal,cancelCompanionSignal,
  companionship,updateSocial,requestSocial} from '../js/wild-temper.js';

function familyAtRest(id) {
  const actor=x=>({species:{id},pos:new Vector3(x,6,0),site:{tree:4},yaw:0,
    state:id==='cockatoo'?'perch':'hang'});
  const player=actor(0),friend=actor(1.5),scout=actor(-1.4);
  const g={animal:player,mode:'free',t:30,save:{settings:{},life:{gen:1}},rec(){return this.save;},
    eco:{weather:{phase:'clear'},threats:[]},env:{branches:{closed:new Set()}}};
  const c={members:[{a:scout},{a:friend}],profiles:partners(g),scout:{phase:'with'}};
  g.pair={company:c};
  const signal=(kind,reply='yes',index=1)=>{
    const cue={kind,reply,index,t:0,actor:c.members[index].a,delay:1,
      duration:1+(reply!=='yes'?2.4:kind==='contact'||kind==='alarm'?2.5:4.6)};
    g.communication={forCompany:company=>company===c?cue:null};
    return cue;
  };
  function pose(cue,t) {
    cue.t=t;
    cue.answering=t>=cue.delay;
    return updateSocial(g,c,1/30);
  }
  return {g,c,player,friend,scout,pose,signal};
}

for(const id of ['cockatoo','flyingfox']) {
  test(id+' · contact, alarm and food signals reach each family member in turn',()=>{
    const {g,c,player,friend,scout,pose,signal}=familyAtRest(id);
    const initial=[player,friend,scout].map(a=>a.pos.clone());
    const cue=signal('contact');
    assert.ok(pose(cue,.08));
    assert.equal(player.socialCue.voice,1);
    assert.equal(friend.socialCue.voice,0);
    assert.ok(pose(cue,1.08));
    assert.equal(player.socialCue.voice,0);
    assert.equal(friend.socialCue.voice,1);
    assert.equal(scout.socialCue.voice,0);
    assert.ok(canSignalCompanion(g,c,1));
    assert.equal(requestSocial(g,c),false);
    pose(cue,1.28);
    assert.ok(friend.socialCue.nod>.7 && scout.socialCue.nod===0);
    pose(cue,1.66);
    assert.ok(scout.socialCue.nod>.47 && friend.socialCue.nod<.25);
    const alarm=signal('alarm');
    pose(alarm,1.49);
    assert.ok(friend.socialCue.listen>.9 && friend.socialCue.crest>.9);
    pose(alarm,2.48);
    assert.ok(friend.socialCue.listen<-.9);
    alarm.t=alarm.duration;
    assert.ok(completeCompanionSignal(g,c,alarm));
    assert.equal(companionship(g,c.profiles[1]),'');
    const food=signal('food');
    pose(food,.69);
    assert.ok(player.socialCue.nod>.92 && friend.socialCue.nod===0);
    for(const t of [1.69,2.97]) {
      pose(food,t);
      assert.ok(friend.socialCue.nod>.92);
    }
    assert.deepEqual([player.pos,friend.pos,scout.pos],initial);
  });

  test(id+' · refusals and hesitation stay distinct from quiet visits',()=>{
    const {g,c,player,friend,scout,pose,signal}=familyAtRest(id);
    const saved=JSON.stringify(g.save);
    for(const reply of ['wait','no']) {
      const cue=signal('play',reply);
      assert.ok(pose(cue,1.63));
      assert.ok(friend.socialCue.look<-.86);
      assert.equal(friend.socialCue.voice,0);
      assert.equal(friend.socialCue.resting>.5,reply==='wait');
      assert.equal(scout.socialCue.stretch,0);
      if(id==='flyingfox')assert.equal(friend.socialCue.stretch>.6,reply==='no');
      cue.t=cue.duration;
      assert.equal(completeCompanionSignal(g,c,cue),false);
      assert.equal(companionship(g,c.profiles[1]),'');
    }
    for(const kind of ['groom','comfort']) {
      const cue=signal(kind);
      const key=kind==='groom'?'groom':'resting';
      pose(cue,1.39);
      assert.ok(player.socialCue[key]>.86 && friend.socialCue[key]<.05);
      pose(cue,2.56);
      assert.ok(friend.socialCue[key]>.95);
      assert.equal(completeCompanionSignal(g,c,cue),false);
      cue.t=cue.duration;
      assert.ok(completeCompanionSignal(g,c,cue));
      assert.equal(completeCompanionSignal(g,c,cue),false);
      assert.equal(companionConfidence(g,c,1),kind==='comfort');
      assert.equal(companionConfidence(g,c,0),false);
      for(const a of [player,friend,scout])assert.equal(a.socialCue,null);
    }
    assert.equal(JSON.stringify(g.save),saved);
  });

  test(id+' · interrupted signals clear all gestures and leave session trust alone',()=>{
    const {g,c,player,friend,scout,pose,signal}=familyAtRest(id);
    assert.ok(requestSocial(g,c));
    const first=signal('play');
    pose(first,1.9);
    assert.equal(c.social.style,'signal');
    const next=signal('groom');
    pose(next,1.9);
    cancelCompanionSignal(c,first);
    assert.equal(c.social.dialogue,next);
    cancelCompanionSignal(c,next);
    assert.equal(c.social.dialogue,null);
    for(const block of ['mode','trip','rescue','storm','predator','return','departure','gone','feed']) {
      const cue=signal('play');
      assert.ok(pose(cue,.45));
      const state=friend.state;
      if(block==='mode')g.mode='survival';
      if(block==='trip')c.trip={};
      if(block==='rescue')c.rescue={};
      if(block==='storm')g.eco.weather.phase='storm';
      if(block==='predator')g.sky={danger:{}};
      if(block==='return')c.reunionAt=g.t;
      if(block==='departure')friend.state='fly';
      if(block==='gone')g.pair.company=null;
      if(block==='feed')player.feedT=1;
      assert.equal(pose(cue,1.23),false,block);
      cue.t=cue.duration;
      assert.equal(completeCompanionSignal(g,c,cue),false,block);
      for(const a of [player,friend,scout])assert.ok(!a.socialCue,block);
      g.mode='free';c.trip=c.rescue=c.reunionAt=g.sky=undefined;
      g.eco.weather.phase='clear';friend.state=state;g.pair.company=c;player.feedT=0;
    }
    assert.equal(companionship(g,c.profiles[1]),'');
  });

  test(id+' · wing clearance, reduced motion and departure of a bystander',()=>{
    const {g,c,player,friend,scout,pose,signal}=familyAtRest(id);
    const cue=signal('play');
    pose(cue,2.03);
    assert.ok(friend.socialCue.stretch>.56);
    scout.pos.x=1.92;
    pose(cue,2.03);
    assert.equal(friend.socialCue.stretch,0);
    scout.state='fly';
    pose(cue,2.03);
    assert.ok(friend.socialCue.stretch>.56);
    assert.equal(scout.socialCue,null);
    g.save.settings.reduced=true;
    pose(cue,1.28);
    assert.ok(friend.socialCue.nod<=.18);
    assert.equal(player.socialCue.stretch,0);
    assert.equal(friend.socialCue.stretch,0);
    friend.site.tree=9;
    assert.equal(canSignalCompanion(g,c,1),false);
  });

  test(id+' · calls reach the real rigs, settle into trust and survive parting in this session',()=>{
    const g=setup(id);
    g.placeAtStart(g.animal);
    g.playmates={};g.foxLife={};
    g.pair.call(g.animal);
    const c=g.pair.company;
    const shot={};
    g.lens={active:true,companion:shot,shot,canWatch:()=>true};
    g.communication=new Communication(g);
    const dt=1/30;
    function tick() {
      g.t+=dt;
      g.communication.update(dt);
      g.pair.update(dt,g.animal);
    }
    for(let i=0;i<100;i++)tick();
    assert.ok(canSignalCompanion(g,c,1));
    const a=c.members[1].a;
    const site=a.site,origin=a.pos.clone(),stock=g.res.nodes.map(n=>n.uses);
    for(const action of ['contact','comfort','play']) {
      assert.ok(g.communication.begin(action,1));
      assert.equal(g.communication.cue.reply,'yes');
      let opened=false;
      for(let i=0;i<240 && g.communication.cue;i++) {
        tick();
        a.model.root.updateMatrixWorld(true);
        assert.ok(a.model.head.matrixWorld.elements.every(Number.isFinite));
        if(a.socialCue?.voice) {
          const jaw=id==='cockatoo' ? -a.model.head.getObjectByName('Lower mandible').rotation.x :
            a.model.captureBend()[15];
          if(jaw>.03)opened=true;
        }
      }
      assert.ok(opened,action);
      assert.ok(!g.communication.cue && !a.socialCue);
      assert.ok(a.pos.equals(origin));
      assert.equal(a.site,site);
      assert.equal(a.call,0);
    }
    assert.ok(companionConfidence(g,c,1));
    assert.deepEqual(g.res.nodes.map(n=>n.uses),stock);
    g.pair.clear();g.pair.call(g.animal);
    assert.ok(companionConfidence(g,g.pair.company,1));
    g.pair.clear();
  });
}
