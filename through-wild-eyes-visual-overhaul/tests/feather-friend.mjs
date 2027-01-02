import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { fixture } from '../../tests/through-wild-eyes-visual-overhaul/wild-fixture.mjs';
import { portrait } from '../js/portrait.js';
import { FeatherFriend, friendGrip } from '../js/feather-friend.js';
import { resolvePerch } from '../js/lost-feather.js';

const dt=1/30;
const controls={x:0,y:.12,flap:true};
const air={assist:true};

function initialise(preset,shared,step='play') {
  const g=fixture('cockatoo',preset),p=g.animal;
  g.rig={mode:'third'};
  g.env.center={x:0,z:0};
  g.env.radius=2400;
  p.model=portrait(g.scene,p.species);
  g.flock.reset({x:290,z:236});
  const at=(x,z)=>resolvePerch(g,x,z,new Set(),null,true);
  const s={home:at(290,236),friend:shared?at(60,-120):at(-90,-150),clue:at(35,40),
    step,name:'Pip',storm:0,reply:0,shared:null};
  p.placeOnSite(step==='play'?s.home:s.friend);
  p.setMods({size:.93,cruise:1.17});
  p.animate(dt,false);
  return {g,p,s};
}

function arrive(friend,site) {
  const before=new T.Vector3();
  let inFlight=false;
  for(let i=0;i<1600;i++) {
    before.copy(friend.source);
    friend.update(dt);
    assert.ok(before.distanceTo(friend.source)<1.3,'Pip moves continuously');
    if(friend.actor.state==='fly') inFlight=true;
    if(friend.settled) break;
  }
  assert.ok(inFlight && friend.settled);
  assert.equal(friend.actor.state,'perch');
  assert.equal(friend.actor.site.tree,site.tree);
  assert.notEqual(friend.actor.site.id,site.id);
  const span=friend.source.distanceTo(site.top);
  assert.ok(span>.18 && span<.28);
}

for (const preset of ['low','high']) {
  const shared=preset==='low';
  test(preset+' • two real grips, the two taps and a single prop held by both beaks',()=>{
    const {g,p,s}=initialise(preset,shared);
    const save=JSON.stringify(g.save);
    const f=new FeatherFriend(g,s);
    assert.ok(f.settled && f.paired && p.featherPair);
    assert.equal(f.source,p.familyView);
    assert.notEqual(p.site,f.actor.site);
    assert.equal(f.actor.model.root.name,'Pip');
    const grip=f.source.clone();
    const {nut,twig,bills}=f.exchange;
    s.shared=shared;
    for(let i=0;i<50;i++) {
      s.reply=2-dt*i;
      p.animate(dt,false);
      f.update(dt);
      assert.ok(grip.equals(f.source));
      assert.equal(nut.visible,shared);
      assert.equal(twig.stick.visible,!shared);
      if(i===9 || i===19) {
        assert.ok(f.actor.crestAlarm>.8);
        assert.ok(f.actor.model.captureBend()>.45);
        // At the handover, both bills are on the same capsule or stem.
        const gap=bills[0].distanceTo(bills[1]);
        assert.ok(Math.abs(gap-(shared?.027:.11))<.01);
      }
    }
    f.dispose();
    assert.equal(f.actor.model.root.parent,null);
    assert.equal(f.feather.parent,null);
    assert.equal(p.familyView,null);
    assert.equal(JSON.stringify(g.save),save);
  });

  test(preset+' • Pip flies independently, answers from his search tree and physically lands back home',()=>{
    const {g,p,s}=initialise(preset,shared);
    const f=new FeatherFriend(g,s),actor=f.actor;
    assert.ok(f.settled && f.paired);
    s.shared=shared;s.step='explore';
    assert.ok(p.act('takeoff'));
    for(let i=0;i<54;i++){p.update(dt,controls,air); f.update(dt);}
    assert.ok(!f.settled && !f.paired && actor.state==='fly');
    s.step='shelter';
    arrive(f,s.friend);
    s.step='feather';s.looked=true;
    p.placeOnSite(s.clue);
    f.update(dt);
    assert.ok(f.feather.visible && f.featherPoint.distanceTo(s.clue.top)<.58);
    assert.ok(f.feather.position.distanceTo(s.clue.top)>.1);
    s.step='answer';
    s.reply=1.67;
    f.update(dt);
    assert.ok(actor.crestAlarm>.8 && !f.paired);
    s.step='reunite';p.placeOnSite(s.friend);
    f.update(dt);
    assert.ok(f.paired && !f.feather.visible);
    s.step='leadHome';
    assert.ok(p.act('takeoff'));
    for(let i=0;i<15;i++){p.update(dt,controls,air);f.update(dt);}
    assert.equal(actor.state,'perch','Pip waits for the invitation');
    s.invited=true;
    for(let i=0;i<12;i++){p.update(dt,controls,air);f.update(dt);}
    assert.equal(actor.state,'fly');
    assert.ok(!f.settled && !f.paired);
    p.placeOnSite(s.home);
    arrive(f,s.home);
    assert.ok(f.paired && actor===f.actor);
    s.step='ending';
    p.animate(dt,false);f.update(dt);
    assert.ok(shared?f.exchange.nut.visible:f.exchange.twig.stick.visible);
    f.dispose();
  });
}

test('A closed perch and a grip occupied by another bird are rejected',()=>{
  const {g,s}=initialise('high',true);
  const grip=friendGrip(g,s.friend);
  assert.ok(grip);
  g.flock.birds.push({pos:grip.top,state:'perch'});
  assert.equal(friendGrip(g,s.friend),null);
  g.flock.birds.pop();
  g.env.branches.closed.add(s.friend.tree);
  assert.equal(friendGrip(g,s.friend),null);
});
