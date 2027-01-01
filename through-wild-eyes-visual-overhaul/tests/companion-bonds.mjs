import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {setup} from '../../tests/through-wild-eyes-visual-overhaul/wild-pair.mjs';
import {partners,family} from '../js/wild-family.js';
import {companionship,requestSocial,updateSocial,stopSocial} from '../js/wild-temper.js';

function company(id) {
  const seated=x=>({species:{id},pos:new Vector3(x,9,0),state:id==='cockatoo'?'perch':'hang',
    yaw:0,site:{tree:5}});
  const g={animal:seated(0),mode:'free',t:20,save:{settings:{},life:{gen:1}},rec(){return this.save;},
    eco:{weather:{phase:'clear'},threats:[]},env:{branches:{closed:new Set()}}};
  const c={profiles:partners(g),members:[{a:seated(-1.6)},{a:seated(1.2)}],scout:{phase:'with'}};
  g.pair={company:c};
  return {g,c,scout:c.members[0].a,close:c.members[1].a,
    wait:dt=>{g.t+=dt;return updateSocial(g,c,dt);},ask:()=>requestSocial(g,c)};
}

for(const id of ['cockatoo','flyingfox']) {
  test(id+' · a familiar companion gets first choice and yields after two turns',()=>{
    const {g,c,wait,ask,scout,close}=company(id);
    family(g).bonds.scout.push('shared');
    const old=JSON.stringify(g.save);
    assert.ok(ask());
    assert.equal(c.social.partner,scout);
    assert.match(companionship(g,c.profiles[0]),/grooming/);
    wait(5);
    assert.match(companionship(g,c.profiles[0]),/sooner/);
    assert.ok(ask());
    assert.equal(c.social.partner,scout);
    wait(5);
    assert.ok(ask());
    assert.equal(c.social.partner,close);
    stopSocial(c);
    assert.equal(companionship(g,c.profiles[1]),'');
    assert.equal(JSON.stringify(g.save),old);
    g.save=JSON.parse(old);
    assert.equal(companionship(g,c.profiles[0]),'','session familiarity stays out of an imported save');
  });

  test(id+' · a threat, departure or interrupted invitation earns no familiarity',()=>{
    const {g,c,wait,ask,close}=company(id);
    for(const hazard of ['danger','storm','departure','encounter']) {
      assert.ok(ask());
      const safe=close.state;
      if(hazard==='storm')g.eco.weather.phase='storm';
      if(hazard==='danger')g.sky={danger:{kind:'raptor'}};
      if(hazard==='departure')close.state='fly';
      if(hazard==='encounter')g.encounters={active:{kind:'visit'}};
      assert.equal(wait(5),false);
      assert.equal(companionship(g,c.profiles[1]),'');
      assert.equal(close.socialCue,null);
      g.eco.weather.phase='clear';
      close.state=safe;g.sky=g.encounters=null;
    }
  });

  test(id+' · real family members settle and remember time together when recalled',()=>{
    const g=setup(id);
    g.placeAtStart(g.animal);
    const pos=g.animal.pos.clone(),saved=JSON.stringify(family(g)),stock=g.res.nodes.map(n=>n.uses);
    g.pair.call(g.animal);
    const c=g.pair.company;
    let style;
    for(let i=0;i<30*13;i++){
      g.t+=1/30;g.pair.update(1/30,g.animal);
      if(c.social?.style){
        style=c.social.style;
        assert.ok(c.social.partner.model.head.matrixWorld.elements.every(Number.isFinite));
      }else if(style)break;
    }
    assert.equal(style,id==='cockatoo'?'play':'rest');
    g.pair.clear();
    g.pair.call(g.animal);
    const note=companionship(g,g.pair.company.profiles[1]);
    assert.match(note,id==='cockatoo'?/Cloud settles/:/Silk settles/);
    assert.equal(JSON.stringify(family(g)),saved);
    assert.ok(g.animal.pos.equals(pos));
    assert.deepEqual(g.res.nodes.map(n=>n.uses),stock);
    g.pair.clear();
  });
}

test('Cloud leads a bouncing invitation and Wattle checks the branch',()=>{
  const {g,c,close,scout,wait}=company('cockatoo');
  assert.ok(wait(1.6));
  assert.ok(c.social.gesture.leads);
  assert.match(companionship(g,c.profiles[1]),/invites/);
  wait(.14*3.2);
  assert.ok(close.socialCue.nod>.91 && g.animal.socialCue.nod===0);
  wait(4);
  wait(10.1);
  assert.equal(c.social.partner,scout);
  wait(.17*4.2);
  assert.ok(scout.socialCue.nod>.95 && scout.socialCue.crest>.86);
  assert.ok(scout.socialCue.look>.8,'raises the crest and looks away from the player');
  wait(.29*4.2);
  assert.ok(scout.socialCue.groom>.95);
});

test('Silk peeks from a folded wing and offers play after two safe visits',()=>{
  const {g,c,close,scout,wait,ask}=company('flyingfox');
  scout.state='fly';
  assert.ok(ask());
  assert.equal(c.social.style,'rest');
  wait((.39+.115)*4.8);
  assert.ok(close.socialCue.resting<.3 && close.socialCue.listen<-.65);
  wait(4);
  assert.ok(ask());
  assert.equal(c.social.style,'groom');
  wait(5);
  assert.match(companionship(g,c.profiles[1]),/safe enough to play/);
  wait(9.9);
  assert.equal(wait(.2),false);
  assert.ok(wait(2.7));
  assert.equal(c.social.style,'play');
  assert.ok(c.social.gesture.leads);
  wait(1.5);
  assert.ok(close.socialCue.stretch>.42);
});

test('Nectar listens to both sides and reduced motion skips flares and quick ear checks',()=>{
  for(const reduced of [true,false]){
    const {g,close,scout,wait}=company('flyingfox');
    close.state='fly';g.save.settings.reduced=reduced;
    assert.ok(wait(3.7));
    wait(.08*4.2);
    const first=scout.socialCue.listen;
    wait(.14*4.2);
    const second=scout.socialCue.listen;
    assert.equal(first>.9 && second<-.9,!reduced);
    assert.equal(scout.socialCue.stretch,0);
  }
});
