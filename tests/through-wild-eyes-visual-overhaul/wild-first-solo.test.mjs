import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {Growing} from '../../through-wild-eyes-visual-overhaul/js/wild-growth.js';
import {nodeKey,memory,restoreForage} from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';
import {FOOD} from '../../through-wild-eyes-visual-overhaul/js/resources.js';
import {homeStop} from '../../through-wild-eyes-visual-overhaul/js/wild-solo-flight.js';
import {traitsFor} from '../../through-wild-eyes-visual-overhaul/js/wild-lineage.js';
import {family,carryFamily} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {restDay,avoidLawn,forage,resumeHabitat} from '../../through-wild-eyes-visual-overhaul/js/wild-ecosystem.js';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {startFlight,flightOptions} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';

// These checks start at an existing teaching checkpoint. The two browser
// pilots separately traverse both halves of the lesson using real inputs.
function lesson(sp,real=false){
  const g=setup(sp),r=g.rec();
  g.applyMods();g.save.created=110923;
  if(real)r.life.ready=1;
  const x=g.growth=new Growing(g);
  assert.ok(x.start());
  x.finishLesson();
  assert.ok(x.atHome(g.animal));
  assert.ok(x.atHome(x.actor));
  return g;
}
function tick(g,n=1){
  for(let i=0;i<n;i++){
    g.t+=1/30;g.growth.update(1/30);g.dyn.update(1/30);
    g.animal.animate(1/30,false);
  }
}
function eat(g) {
  const x=g.growth,a=g.animal,n=x.meal,before=n.uses;
  if(n.kind==='lawn')a.placeOnGround(n.x,n.z,0);
  else a.placeOnSite(g.env.branches.siblings({tree:n.tree,id:-1}).find(s=>s.r>=.012 && s.height>3));
  g.food=g.res.at(a);
  assert.equal(g.food?.id,n.id);
  assert.ok(g.interact());
  assert.equal(x.state.pilot,'out');
  a.feedT=0;g.onEvent('fed',a.state);g.onEvent('fed',a.state);
  assert.equal(n.uses,before-1);
  assert.equal(x.state.pilot,'return');
  assert.equal(memory(g).food.find(f=>f.key===nodeKey(n)).solo,1);
}
function land(g) {
  const x=g.growth,stop=homeStop(g,x.home,x.actor);
  assert.ok(stop && stop.site.tree===x.home.tree);
  g.animal.placeOnSite(stop.site);
  tick(g,2);
  g.call();
  for(let i=0;i<600 && x.state.pilot!=='greet';i++)tick(g);
  assert.equal(x.state.pilot,'greet');
  assert.notEqual(g.animal.site.id,x.actor.site.id);
  tick(g,15);
  assert.equal(x.actor.socialCue?.style,'reunion');
  tick(g,142);
  assert.equal(x.state.pilot,undefined);
  assert.equal(x.state.flown,true);
  assert.equal(g.animal.sizeK,1);
  assert.ok(x.actor.sizeK<1);
}
function reload(g){
  g.persist();g.growth.clear();g.save=loadSave();
  g.res.place(1234,g.anchors());
  restoreForage(g.save,g.res,FOOD);resumeHabitat(g);
  tick(g,2);
}
for (const sp of ['cockatoo','flyingfox']) {
  test(sp+' · playable solo exchanges grips and traits, stops double spending and restores the parent on a reload',()=>{
    const g=lesson(sp),x=g.growth,a=g.animal,r=g.rec();
    const parent=a.site.id,child=x.actor.site.id,life=structuredClone(r.life),xp=structuredClone(r.skills);
    const initial=[a.F.cost.flap,a.F.range,g.skill.sense],inherited=traitsFor(g,2);
    assert.ok(x.flyAs());
    assert.equal(x.control.parent,sp==='cockatoo'?'Sunny':'Ember');
    assert.equal(x.actor.site.id,parent);assert.equal(a.site.id,child);
    tick(g,30);assert.equal(x.actor.site?.id,parent);assert.ok(x.atHome(x.actor));
    assert.ok(x.active && x.piloting);
    assert.equal(x.launch(),false);assert.equal(x.release(),false);assert.equal(x.flyAs(),false);
    assert.equal(a.model.root.scale.x,.82);
    assert.equal(a.F.cost.flap,initial[0]*(1-.2*inherited.endurance));
    assert.equal(a.F.range,initial[1]+5*inherited.confidence);
    assert.equal(g.skill.sense,initial[2]*(1+.36*inherited.curiosity));
    assert.equal(x.control.reach,Math.round(48+52*inherited.sociability));
    g.applyMods();assert.equal(a.F.range,initial[1]+5*inherited.confidence);
    assert.ok(!restDay(g));
    assert.ok(!startFlight(g,flightOptions(g)[0]?.node));
    const pos=r.pos.slice();
    eat(g);
    const uses=x.meal.uses,key=nodeKey(x.meal);
    assert.ok(!g.interact());assert.equal(x.meal.uses,uses);
    g.persist();
    assert.deepEqual(r.pos,pos);
    reload(g);
    assert.ok(!x.actor && !x.piloting && a.model.root.scale.x===1);
    assert.equal(x.state.pilot,'return');
    assert.ok(x.resume());assert.equal(x.state.pilot,'return');
    assert.equal(x.meal.uses,uses);
    assert.deepEqual(x.control.traits,inherited);
    land(g);
    assert.equal(x.state.stage,'proved');assert.equal(x.state.routeTaken,key);
    assert.equal(x.meal.uses,uses);
    assert.deepEqual([a.F.cost.flap,a.F.range,g.skill.sense],initial);
    assert.deepEqual(g.rec().life,life);assert.deepEqual(g.rec().skills,xp);
    assert.equal(family(g).journal.length,0);
    assert.ok(x.release());
    tick(g,2);
    assert.equal(x.state.stage,'wild');
    assert.ok(x.flyAs());assert.ok(x.active);
    x.pause();tick(g,46);
    assert.ok(!x.actor && !x.control && a.sizeK===1);
    assert.equal(x.state.pilot,'out');assert.ok(x.resume());
  });
  test(sp+' · changed habitat causes a safe detour without replacing the taught route or losing the generation',()=>{
    const g=lesson(sp,true),x=g.growth,old=x.meal,route=nodeKey(old);
    assert.ok(x.flyAs());
    if(sp==='cockatoo') {
      for(let i=0;i<3;i++){g.res.consume(old);forage(g,old,'shares');}
      assert.ok(avoidLawn(g,old));
      x.pause();assert.ok(x.resume());
    } else {
      g.res.strip(old);tick(g,19);
    }
    assert.ok(x.meal && x.meal!==old);
    assert.equal(x.state.patch,route);
    const actual=nodeKey(x.meal);
    eat(g);
    const expected=x.meal.uses;
    land(g);
    assert.equal(x.state.routeTaken,actual);
    assert.equal(x.meal.uses,expected);
    assert.ok(family(g).journal.some(e=>e.event==='solo'));
    x.clear();carryFamily(g);delete g.rec().life.ready;g.rec().life.gen++;
    const f=family(g);
    assert.equal(f.learned.parent,route);
    assert.ok(f.links[0].flown);assert.equal(f.links[0].routeTaken,actual);
    assert.equal(x.state,null);
  });
  test(sp+' · pause before a meal, malformed pilot data and interrupted greetings do not skip the lesson',()=>{
    const g=lesson(sp),x=g.growth,a=g.animal;
    const before=x.meal.uses;
    assert.ok(x.flyAs());tick(g);
    g.dyn.skip();assert.equal(x.actor,null);
    assert.ok(x.resume());assert.equal(x.meal.uses,before);
    g.call();tick(g,30);
    assert.equal(x.state.pilot,'out');
    eat(g);const uses=x.meal.uses;
    const seat=homeStop(g,x.home,x.actor);a.placeOnSite(seat.site);
    g.call();tick(g,45);
    assert.equal(x.state.pilot,'greet');
    reload(g);assert.equal(x.state.pilot,'return');
    assert.ok(x.resume());assert.equal(x.meal.uses,uses);
    for (const key of ['photo','paused','bench','blackout']) {
      g[key]=true;x.update(90);g[key]=false;
      assert.equal(x.state.pilot,'return');
    }
    x.clear();
    const r=g.rec().wild,stored=structuredClone(r.growth);
    r.growth={...stored,pilot:'bad',flown:true};
    assert.equal(x.state.pilot,undefined);assert.ok(!x.state.flown);
    r.growth={...stored,pilot:'return',chosen:'nonsense'};
    assert.equal(x.state.pilot,undefined);
    r.growth={...stored,pilot:'return',stage:'lesson'};
    assert.ok(!x.state.pilot);assert.ok(!x.state.flown);
  });
}

for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · the parent responds only within inherited call range, flies to the returning child and lands separately',()=>{
    const g=lesson(sp),x=g.growth,a=g.animal;
    assert.ok(x.flyAs());eat(g);
    const p=x.actor.pos.clone(),home=x.home,goal=homeStop(g,home,x.actor);
    a.state='fly';a.site=null;
    a.pos.copy(p);a.pos.x+=x.control.reach+2;
    g.call();tick(g,29);
    assert.ok(!x.control.heard && x.atHome(x.actor));
    a.pos.copy(p);a.pos.x+=27;a.pos.y+=6;
    g.call();tick(g,15);
    assert.equal(x.control.heard,true);
    assert.equal(x.actor.state,'fly');
    assert.ok(x.actor.pos.distanceTo(p)>1);
    a.placeOnSite(goal.site);
    for(let i=0;i<30*30 && x.state.pilot!=='greet';i++)tick(g);
    assert.equal(x.state.pilot,'greet');
    assert.notEqual(a.site.id,x.actor.site.id);
    assert.ok(a.pos.distanceTo(x.actor.pos)>.55);
    tick(g,144);
    assert.ok(x.state.flown && x.state.stage==='proved' && !x.piloting);
  });
}
