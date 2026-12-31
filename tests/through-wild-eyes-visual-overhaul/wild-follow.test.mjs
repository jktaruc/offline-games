import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {family,learnedPatch,returned} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {flightOptions,followOption,followCompanion,startFlight,pauseFlight} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
import {nodeKey,distance} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';

function step(g,seconds=1) {
  for(let i=0;i<Math.ceil(seconds*30);i++) {
    g.t+=1/30;g.pair.update(1/30,g.animal);g.dyn.update(1/30);
  }
}
function teach(g,n) {
  const f=family(g);
  f.trip={step:'home',shared:true,patch:nodeKey(n)};
  assert.ok(returned(g,f.trip));
}
for (const id of ['cockatoo','flyingfox']) {
  test(id+' · optional guide steers only the companion and pauses cleanly',()=>{
    const g=setup(id);
    const [meal,other]=flightOptions(g);
    assert.equal(followOption(g),null);
    assert.equal(followCompanion(g),false);
    teach(g,meal.node);
    const key=nodeKey(meal.node);
    assert.equal(followOption(g).node,meal.node);
    assert.equal(startFlight(g,other.node,'friend'),false);
    assert.ok(!g.pair.members);
    g.photo=true;assert.equal(followCompanion(g),false);g.photo=false;
    assert.ok(followCompanion(g));
    const group=g.pair.company, player=g.animal;
    assert.equal(followCompanion(g),false);
    assert.equal(group.trip.state.lead,'friend');
    const pos=player.pos.clone(),count=meal.node.uses;
    step(g);
    assert.ok(pos.equals(player.pos));
    assert.equal(g.autopilot.on,false);
    assert.equal(group.plans[0].guide.active,false);
    assert.equal(group.plans[1].guide.active,true);
    const dest=group.plans[1].guide.point;
    assert.ok(distance(dest,meal.node)<distance(pos,meal.node));
    pauseFlight(g);step(g);
    assert.equal(group.plans[1].guide.active,false);
    g.save=loadSave();
    assert.equal(family(g).trip.lead,'friend');
    assert.equal(family(g).trip.patch,key);
    assert.ok(startFlight(g));step(g);
    assert.equal(group.trip.target(),meal.node);
    assert.equal(learnedPatch(g),key);
    assert.equal(meal.node.uses,count);
    assert.ok(!family(g).journal.some(x=>x.event==='guided'));
  });
  test(id+' · no replacement stop or free meal when the known patch becomes unsafe',()=>{
    const g=setup(id);
    g.setMode('survival');
    const n=flightOptions(g)[0].node;
    teach(g,n);const key=nodeKey(n),before=n.uses;
    const hazard={kind:'crew',x:n.x,z:n.z,r:12};
    g.eco.threats.push(hazard);
    assert.equal(followOption(g).node,null);
    assert.equal(followCompanion(g),false);
    g.eco.threats.length=0;
    assert.ok(followCompanion(g));step(g,1);
    const group=g.pair.company;
    g.eco.weather.phase='storm';step(g,1.2);
    assert.equal(group.plans[1].guide.active,false);
    g.eco.weather.phase='clear';g.eco.threats.push(hazard);step(g,1.2);
    assert.equal(group.trip.target(),null);
    assert.equal(group.trip.offer(),false);
    assert.equal(group.trip.state.patch,key);
    assert.equal(learnedPatch(g),key);
    g.eco.threats.length=0;step(g,1.2);
    assert.equal(group.trip.target(),n);
    assert.equal(n.uses,before);
    n.uses=0;step(g,1.2);
    assert.equal(group.trip.target(),null);
    assert.equal(learnedPatch(g),key);
    assert.ok(!family(g).journal.some(s=>s.event==='guided'));
  });
}
