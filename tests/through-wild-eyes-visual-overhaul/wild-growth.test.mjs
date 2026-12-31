import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {Growing,growthRecord} from '../../through-wild-eyes-visual-overhaul/js/wild-growth.js';
import {Neighbours} from '../../through-wild-eyes-visual-overhaul/js/wild-neighbours.js';
import {family,carryFamily,memoryText} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {memory,nodeKey} from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';
import {homeStop} from '../../through-wild-eyes-visual-overhaul/js/wild-solo-flight.js';

function prepare(sp,real=false) {
  const g=setup(sp);
  if(real)g.rec().life.ready=g.rec().life.gen;
  g.growth=new Growing(g);g.neighbours=new Neighbours(g);
  g.neighbours.update(1/30);
  return g;
}
function tick(g,n=1){
  for(let i=0;i<n;i++){
    g.t+=1/30;
    g.neighbours.update(1/30);
    g.growth.update(1/30);
    g.dyn.update(1/30);
    g.animal.animate(1/30,false);
  }
}
function wait(g,done,seconds=95){
  const x=g.growth;
  for(let i=0;i<seconds*30;i++){
    if(done())return;
    tick(g);
  }
  assert.fail(JSON.stringify({stage:x.state?.stage,phase:x.phase,last:g.events.slice(-2),state:x.actor?.state,
    aim:x.stop?.pos.toArray(),actual:x.actor?.pos.toArray(),player:g.animal.pos.toArray(),home:x.home?.tree}));
}
// Position only the parent for these tests. The pupil takes every leg via its own motors.
function teach(g,index=0) {
  const x=g.growth,a=g.animal;
  const desired=x.options()[index];
  assert.ok(desired);
  assert.equal(x.start(index),true);
  const h=x.home;
  const parentSite=a.site.tree===h.tree?a.site:homeStop(g,h,x.actor).site;
  assert.equal(x.state.patch,nodeKey(desired));
  if(a.contact==='top')a.placeOnGround(x.meal.x,x.meal.z,0);
  else a.placeOnSite(g.env.branches.siblings({tree:x.meal.tree,id:-1}).find(s=>s.r>.012 && s.height>3));
  assert.equal(x.share(),false);
  wait(g,()=>x.companionReady());
  const before=x.meal.uses;
  g.call();g.call();
  assert.equal(x.state.stage,'home');
  assert.equal(x.meal.uses,before-1);
  a.placeOnSite(parentSite);
  wait(g,()=>x.state.stage==='ready');
  assert.equal(x.actor.site.tree,a.site.tree);
  assert.notEqual(x.actor.site.id,a.site.id);
  return x;
}
function solo(g) {
  const x=g.growth;
  assert.ok(x.launch());
  assert.ok(!x.launch());
  const target=x.meal,uses=target.uses;
  wait(g,()=>x.state.stage==='feed');
  assert.equal(x.actor.state,target.kind==='lawn'?'ground':'hang');
  assert.equal(target.uses,uses);
  wait(g,()=>x.state.stage==='return');
  assert.equal(target.uses,uses-1);
  wait(g,()=>x.state.stage==='proved');
  assert.ok(x.atHome(x.actor));
  assert.equal(memory(g).food.find(e=>e.key===nodeKey(target)).solo,1);
}
for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · practice, two autonomous return trips, recognition and a later generation',()=>{
    const g=prepare(sp),life=structuredClone(g.rec().life);
    const x=teach(g);
    assert.ok(!x.release());solo(g);
    assert.equal(x.release(),true);
    tick(g,15);g.call();
    assert.equal(x.state.stage,'wild');
    wait(g,()=>x.atEarshot() && x.actor.pos.distanceTo(g.animal.pos)>6,140);
    g.call();g.call();
    assert.equal(x.state.stage,'greet');
    wait(g,()=>x.state.stage==='visit');
    assert.equal(x.state.visits,1);
    assert.ok(x.actor.pos.distanceTo(g.animal.pos)<9);
    tick(g,18);
    assert.equal(x.actor.socialCue?.style,'reunion');
    wait(g,()=>x.state.kin,360);
    assert.equal(x.state.trips,2);
    assert.ok(x.state.kin);
    assert.notEqual(x.descendant.a.site.id,x.actor.site.id);
    assert.deepEqual(g.rec().life,life);
    assert.equal(family(g).journal.length,0);
    x.clear();assert.equal(x.actor,null);
    g.save=JSON.parse(JSON.stringify(g.save));
    tick(g,2);
    assert.ok(x.descendant);
    assert.equal(x.state.visits,1);
    g.pair.call(g.animal);
    assert.equal(x.actor,null);
    g.pair.clear();
    tick(g);
    assert.equal(x.state.stage,'wild');
    assert.ok(x.actor);
  });
  test(sp+' · real parent teaches a chosen route, including interrupted return and generation handover',()=>{
    const g=prepare(sp,true),options=g.growth.options();
    const x=teach(g,options.length-1);
    assert.equal(family(g).learned.young,x.state.patch);
    assert.ok(x.launch());
    wait(g,()=>x.state.stage==='return');
    const stock=x.meal.uses;
    const st=structuredClone(x.state);
    x.pause();tick(g,15);
    assert.deepEqual(x.state,st);
    g.save=JSON.parse(JSON.stringify(g.save));
    assert.ok(x.resume());
    wait(g,()=>x.state.stage==='proved');
    assert.equal(x.meal.uses,stock);
    assert.ok(x.release());
    assert.ok(family(g).journal.some(e=>e.event==='left' && memoryText(g,e).includes(x.name)));
    const patch=x.state.patch;
    x.clear();carryFamily(g);
    delete g.rec().life.ready;g.rec().life.gen++;
    assert.equal(growthRecord(g),null);
    assert.equal(family(g).learned.parent,patch);
    assert.ok(family(g).journal.some(e=>e.event==='solo'));
  });
  test(sp+' · unavailable patch, pauses, mode isolation and stale save fields',()=>{
    const g=prepare(sp),x=teach(g),first=x.meal;
    const lost=x.state.patch;
    first.uses=0;
    assert.equal(x.launch(),true);
    assert.notEqual(x.meal,first);
    assert.equal(x.state.patch,lost);
    assert.notEqual(x.state.chosen,lost);
    const saved=JSON.stringify(x.state);
    const before=x.actor.pos.clone();
    for(const key of ['photo','paused','bench','blackout']){g[key]=true;x.update(10);g[key]=false;}
    g.autopilot.on=true;x.update(15);g.autopilot.on=false;
    g.mode='career';x.update(10);g.mode='free';
    assert.equal(JSON.stringify(x.state),saved);
    assert.equal(before.distanceTo(x.actor.pos),0);
    tick(g);g.dyn.skip();assert.equal(x.actor,null);assert.ok(x.resume());
    wait(g,()=>x.state.stage==='proved');
    x.clear();
    const r=g.rec().wild;
    for (const bad of [null,{stage:'bad'},{patch:'fig@x/y'},{tree:'<script>'},{gen:0},{practice:false}]){
      r.growth=bad?{...JSON.parse(saved),...bad}:bad;
      assert.equal(growthRecord(g),null);
    }
    r.growth={v:5,unknown:true};
    assert.equal(x.start(),false);
    assert.deepEqual(r.growth,{v:5,unknown:true});
  });
}

import {nature,foodCost} from '../../through-wild-eyes-visual-overhaul/js/wild-character.js';
import {forage,restDay,stormLoss,passHours} from '../../through-wild-eyes-visual-overhaul/js/wild-ecosystem.js';
import {pickMeal,routeReason} from '../../through-wild-eyes-visual-overhaul/js/wild-foraging.js';
import {startFlight} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
import {startRescue} from '../../through-wild-eyes-visual-overhaul/js/wild-storm.js';

test('The same food choice changes with experience, personality and dependants',()=>{
  const rate=(who,d,stock,known,gap,kin=false)=>foodCost(nature(who),d,stock,known,gap,false,kin);
  for(const who of ['Fig','Wattle']) {
    assert.ok(rate(who,110,3,false,35)<rate(who,70,2,true,15));
    assert.ok(rate(who,110,3,false,35,true)>rate(who,70,2,true,15,true));
  }
  for(const who of ['Pip','Nectar','Silk'])
    assert.ok(rate(who,70,2,true,15)<rate(who,110,3,false,35));
  assert.ok(rate('Cloud',90,2,true,4)<rate('Cloud',85,2,true,20));
});

for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · a lost feeding site leads to a real second route while the original lesson survives',()=>{
    const g=prepare(sp),x=teach(g),n=x.meal,s=x.state,original=s.patch;
    assert.equal(x.selectFood(false),n);
    assert.ok(!restDay(g));
    assert.ok(!startFlight(g,n));
    assert.ok(!startRescue(g));
    if(sp==='cockatoo'){
      for(let i=0;i<2;i++){g.res.consume(n);forage(g,n);}
      assert.equal(n.uses,2);
      assert.match(routeReason(g,s),/lawn/);
    } else {
      g.res.strip(n);stormLoss(g,[n]);
      assert.match(routeReason(g,s),/storm/);
    }
    assert.ok(x.launch());
    assert.ok(!s.reserve);
    const alt=x.meal,portions=alt.uses;
    assert.notEqual(alt,n);
    wait(g,()=>s.stage==='proved',170);
    assert.equal(alt.uses,portions-1);
    assert.equal(s.reserve,nodeKey(alt));
    assert.equal(s.patch,original);
    x.clear();g.save=JSON.parse(JSON.stringify(g.save));
    assert.ok(x.resume());
    assert.equal(x.state.reserve,nodeKey(alt));
    assert.equal(x.selectFood(true),alt);
    if(sp==='cockatoo')g.res.update(24);
    passHours(g,24);
    assert.equal(x.selectFood(false),n);
    assert.equal(x.state.patch,original);
  });
  test(sp+' · following a grown animal earns a detour on arrival only, with no extra charges',()=>{
    const g=prepare(sp),x=teach(g);
    solo(g);assert.ok(x.release());
    const s=x.state,p=x.detour();
    assert.ok(p);
    const left=p.uses;
    assert.ok(!x.showRoute(s.patch));
    assert.ok(x.showRoute(nodeKey(p)));
    assert.ok(!s.reserve && x.leading && !x.showRoute(nodeKey(p)));
    assert.ok(!restDay(g));
    wait(g,()=>!!s.reserve,190);
    assert.equal(x.phase,'feed');
    assert.equal(x.actor.state,sp==='cockatoo'?'ground':'hang');
    assert.equal(s.reserve,nodeKey(p));
    assert.equal(left,p.uses);
    assert.equal(family(g).journal.length,0);
    x.stopShowing();
    assert.ok(!x.leading);
    wait(g,()=>s.trips===1,180);
    x.clear();g.save=JSON.parse(JSON.stringify(g.save));
    assert.equal(x.state.reserve,nodeKey(p));
    const rec=g.rec().wild;
    rec.growth={...x.state,reserve:sp==='cockatoo'?'blossom@12/3':'lawn@12/3'};
    assert.equal(x.state.reserve,undefined);
  });
  test(sp+' · a stale Follow button and mid-flight closure cannot create a false discovery',()=>{
    const g=prepare(sp),x=g.growth;
    assert.ok(x.start());
    x.state.stage='wild';x.phase='rest';
    const food=x.detour(),key=nodeKey(food),s=x.state;
    assert.ok(food);
    food.uses=0;assert.ok(!x.showRoute(key));
    food.uses=food.max;assert.ok(x.showRoute(key));
    tick(g,25);
    for(const n of g.res.nodes)if(n.kind===food.kind)n.uses=0;
    tick(g,50);
    assert.equal(x.leading,false);
    assert.equal(pickMeal(x,true,true),null);
    assert.equal(s.reserve,undefined);assert.equal(s.trips,0);
    assert.ok(x.phase==='home'||x.phase==='rest');
  });
}
