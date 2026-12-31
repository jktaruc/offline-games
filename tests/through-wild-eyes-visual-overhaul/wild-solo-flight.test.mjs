import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {Follower} from '../../through-wild-eyes-visual-overhaul/js/companions.js';
import {SoloFlight,homeStop,foodStop,kinStop} from '../../through-wild-eyes-visual-overhaul/js/wild-solo-flight.js';

const dt=1/24;
function course(sp) {
  const g=setup(sp),a=g.animal;
  const m=new Follower(g.env,g.scene,a.species,a.pos,.82);
  const home=homeStop(g,a.pos);
  const node=g.res.nodes.filter(n=>n.kind===(sp==='cockatoo'?'lawn':'blossom'))
    .sort((p,q)=>Math.hypot(p.x-a.pos.x,p.z-a.pos.z)-Math.hypot(q.x-a.pos.x,q.z-a.pos.z))
    .find(n=>foodStop(g,n));
  const dest=foodStop(g,node);
  const flight=new SoloFlight(g,m);
  m.a.placeOnSite(home.site);
  return {g,a,b:m.a,flight,node,dest,home};
}
function fly(flight,stop) {
  const b=flight.follower.a,prev=b.pos.clone();
  const states=new Set();
  for (let frame=0;frame<90/dt;frame++) {
    const done=flight.go(dt,stop);
    states.add(b.state);
    assert.ok(prev.distanceTo(b.pos)<1.7,'the approach must not skip to a distant point');
    prev.copy(b.pos);
    if (done) {
      assert.ok(states.has('approach'));
      assert.equal(b.state,stop.state);
      assert.equal(b.site?.id,stop.site?.id);
      assert.ok(b.pos.distanceTo(stop.pos)<.02);
      assert.equal(b.events.length,0);
      return states;
    }
  }
  assert.fail('did not reach '+stop.state);
}
for (const sp of ['cockatoo','flyingfox']) {
  test(sp+' · flies to real food and back under crosswind, with separate branch contact',()=>{
    const {g,a,b,flight,node,dest,home}=course(sp);
    const playerPos=a.pos.clone(),uses=node.uses;
    assert.equal(home.site.tree,a.site.tree);
    assert.notEqual(home.site.id,a.site.id);
    assert.ok(home.pos.distanceTo(a.pos)>.7);
    g.env.wind.set(1.35,0,-1.4);
    assert.ok(fly(flight,dest).has('fly'));
    assert.equal(g.res.at(b),node);
    assert.equal(flight.go(dt,dest),true);
    assert.ok(fly(flight,home).has('fly'));
    assert.equal(b.state,sp==='cockatoo'?'perch':'hang');
    assert.ok(b.pos.equals(home.site[b.contact]));
    assert.equal(flight.go(dt,home),true);
    assert.ok(a.pos.equals(playerPos));
    assert.equal(node.uses,uses,'the flight motor cannot award food or progress');
  });
  test(sp+' · reserve a second feeding place, fly a short leg and abort a stale approach',()=>{
    const {g,b,flight,node,dest,home}=course(sp);
    const other=foodStop(g,node,dest);
    assert.ok(other.pos.distanceTo(dest.pos)>=.72);
    if (dest.site) b.placeOnSite(dest.site);
    else b.placeOnGround(dest.pos.x,dest.pos.z,0);
    fly(flight,other);
    assert.equal(g.res.at(b),node);
    assert.equal(flight.go(dt,dest),false);
    assert.equal(b.state,'approach');
    assert.equal(flight.go(dt,null),false);
    assert.equal(b.state,'fly');
    assert.equal(b.approach,null);
    // The parent claims the original stop while the youngster is away.
    if(dest.site) g.animal.placeOnSite(dest.site);
    else g.animal.placeOnGround(dest.pos.x,dest.pos.z,0);
    assert.equal(flight.go(dt,dest),false);
    assert.equal(b.state,'fly');
    const free=foodStop(g,node);
    assert.ok(free.pos.distanceTo(g.animal.pos)>=.72);
    if(!dest.site) {
      const before=free.pos.clone();
      g.env.col.resolve=p=>{if(Math.hypot(p.x-before.x,p.z-before.z)<.1)p.x+=1;};
      assert.ok(foodStop(g,node).pos.distanceTo(before)>.1);
    }
    g.eco.closed.add(home.site.tree);
    const replacement=homeStop(g,home);
    assert.notEqual(replacement.site.tree,home.site.tree);
    assert.equal(flight.go(dt,home),false);
    assert.equal(b.state,'fly');
    g.eco.threats.push({kind:'crew',x:node.x,z:node.z,r:20});
    assert.equal(foodStop(g,node),null);
    g.eco.threats.length=0;
    node.uses=0;
    assert.equal(foodStop(g,node),null);
  });
}

// Regression from the portrait captures. On these sparse trees the next
// generic grip was several metres behind the family.
for (const [sp,player,adult] of [['cockatoo',98372,98369],['flyingfox',48968,48970]]) {
  test(sp+' · a small third grip on the family branch is stable and clear of both adults',()=>{
    const g=setup(sp),B=g.env.branches;
    const site=id=>B.site(Math.floor(id/64),id%64);
    g.animal.placeOnSite(site(player));
    const s=site(adult);
    const parent={state:g.animal.state,pos:s[g.animal.contact],site:s,yaw:s.yaw};
    const h=kinStop(g,parent);
    assert.equal(h.site.tree,s.tree);
    assert.ok(h.pos.distanceTo(g.animal.pos)<2);
    for(const a of [g.animal,parent])assert.ok(a.pos.distanceTo(h.pos)>.55);
    assert.equal(kinStop(g,parent).site.id,h.site.id);
    assert.equal(h.state,g.animal.state);
    g.eco.closed.add(s.tree);
    assert.notEqual(kinStop(g,parent)?.site.tree,s.tree);
  });
}
