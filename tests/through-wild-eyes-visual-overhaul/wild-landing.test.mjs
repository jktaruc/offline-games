import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {flightOptions,startFlight} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
import {routeGrip} from '../../through-wild-eyes-visual-overhaul/js/wild-landing.js';
import {Colliders} from '../../parramatta-park-v3/js/player.js';

for (const sp of ['cockatoo','flyingfox']) {
  test(sp+' · approach a marked tree, turn away, pause and respect closed branches',()=>{
    const g=setup(sp),a=g.animal;
    const n=flightOptions(g)[0].node;
    assert.ok(startFlight(g,n));
    const trip=g.pair.company.trip;
    if(sp==='cockatoo')trip.headBack(false);
    g.dyn.update(.25);
    const tree=sp==='cockatoo'?trip.home.tree:n.tree;
    const site=g.branches.siblings({tree,id:-1}).find(s=>s.height>3 && s.r>=.012);
    a.state='fly';a.site=null;
    a.pos.copy(site[a.contact]);a.pos.z+=17;a.yaw=0;
    const offered=routeGrip(g);
    assert.equal(offered?.tree,tree);
    assert.ok(offered[a.contact].distanceTo(a.pos)<=a.F.range);
    a.yaw=Math.PI;assert.equal(routeGrip(g),null);
    a.yaw=0;g.save.settings.assist=false;assert.equal(routeGrip(g),null);
    g.save.settings.assist=true;g.eco.closed.add(tree);assert.equal(routeGrip(g),null);
    g.eco.closed.delete(tree);g.dyn.skip();assert.equal(routeGrip(g),null);
  });
}

import {careerDef} from '../../through-wild-eyes-visual-overhaul/js/modes.js';

for (const sp of ['cockatoo','flyingfox']) {
  test(sp+' · ignore courtyards, stay on a roof, walk off and collide on the ground',()=>{
    const g=setup(sp),a=g.animal,E=g.env;
    const box=x=>({x0:x-3,x1:x+3,z0:-3,z1:3,top:8});
    g.W.airColliders=[box(0),box(20)];
    E.H=()=>0;E.overWater=()=>false;
    E.roofAt=(x,z)=>Math.abs(x-20)<3 && Math.abs(z)<3 ? 8 : -Infinity;
    E.floor=(x,z)=>Math.max(0,E.roofAt(x,z));
    E.col=new Colliders();
    E.col.insert({poly:[[17,-3],[23,-3],[23,3],[17,3]]});
    a.placeOnGround(0,0,0);
    assert.deepEqual(g.kit.nearestRoof(),{x:20,z:0});
    const walk=y=>a.ground.update(a,1/30,{x:0,y},E);
    a.placeOnGround(20,0,0);
    for(let i=0;i<30;i++)assert.equal(walk(0),null);
    assert.deepEqual(a.pos.toArray(),[20,8,0]);
    a.placeOnGround(20,-2.995,0);
    assert.equal(walk(1),'fly');
    const streetZ=3+(sp==='cockatoo' ? .15 : .18);
    a.placeOnGround(20,streetZ,0);
    assert.equal(walk(1),null);
    assert.deepEqual(a.pos.toArray(),[20,0,streetZ]);
  });
}

test('Night foraging · the next pollen delivery needs a different open tree',()=>{
  const g=setup('flyingfox'),find=careerDef('ff_forage').target;
  const n=find(g);assert.ok(n);
  g.lastBlossomTree=n.tree;
  const other=find(g);assert.ok(other);
  assert.notEqual(other.tree,n.tree);
  g.eco.closed.add(other.tree);
  assert.notEqual(find(g)?.tree,other.tree);
  for(const x of g.res.nodes)if(x!==n)x.uses=0;
  assert.ok(!find(g));
});

test('A social level gained on return keeps the companion’s achievement visible',()=>{
  const g=setup('flyingfox');
  g.setMode('free');
  const n=flightOptions(g)[0].node;
  assert.ok(startFlight(g,n));
  const group=g.pair.company;
  group.returnedAt=g.t;
  group.returnNotice='Silk learned the route.';
  let message;
  g.hud.toast=text=>{message=text;};
  g.rec().skills.social=1;
  g.addXP('social');
  assert.match(message,/Silk learned the route\. Social confidence improved to level 1/);
  g.t+=13;
  g.addXP('social',4);
  assert.doesNotMatch(message,/Silk/);
  assert.match(message,/level 2/);
});
