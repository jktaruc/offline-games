import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {startRescue} from '../../through-wild-eyes-visual-overhaul/js/wild-storm.js';
import {family,partners,memoryText,bond,carryFamily} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {flightOptions,startFlight} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
import {markerLabel} from '../../through-wild-eyes-visual-overhaul/js/wild-landing.js';
import {temperament} from '../../through-wild-eyes-visual-overhaul/js/wild-temper.js';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';

function step(g,n=1) {
  for (let i=0;i<n*30;i++){
    g.t+=1/30;
    g.animal.update(1/30,{x:0,y:0,flap:false},{assist:true});
    g.pair.update(1/30,g.animal);
    g.dyn.update(1/30);
  }
}
function saved(g) {
  g.persist();g.pair.clear();g.save=loadSave();
  return family(g);
}
function escort(g) {
  const r=g.pair.company.rescue;
  g.useSense();step(g,.6);
  assert.equal(r.state.heard,true);
  assert.equal(r.target(),r.site()[g.animal.contact]);
  g.animal.placeOnSite(r.lost[1]);step(g);
  assert.equal(r.label(),'Guide');
  g.onAction('call');step(g);
  assert.equal(r.state.step,'escort');
  return r;
}
for(const sp of ['cockatoo','flyingfox']){
  test(sp+' · search preserves a family flight, goals and settings across a pause and reload',()=>{
    const g=setup(sp);
    g.save.settings.suggestions=false;
    const weather=g.save.settings.weather,orig=g.animal.pos.clone();
    const food=flightOptions(g)[0].node;
    assert.ok(startFlight(g,food));
    const trip=structuredClone(family(g).trip);
    assert.ok(startRescue(g));
    const c=g.pair.company;
    assert.equal(c.trip,null);
    assert.equal(c.rescue.target(),null);
    assert.equal(c.scout.start(true),false);
    assert.equal(startRescue(g),false);
    assert.equal(startFlight(g),false);
    g.onAction('call');step(g);
    assert.equal(g.dyn.cur.id,'rescue');assert.ok(g.dyn.target());
    assert.equal(c.rescue.state.heard,true);
    assert.equal(c.rescue.state.step,'search');
    assert.ok(g.animal.pos.equals(orig));assert.ok(!g.autopilot.on);
    const before=structuredClone(family(g).rescue);
    g.dyn.skip();
    assert.ok(!c.rescue && !g.dyn.cur);
    const profile=saved(g);
    assert.deepEqual(profile.rescue,before);
    assert.deepEqual(profile.trip,trip);
    assert.ok(startRescue(g));step(g);
    assert.ok(g.dyn.target());
    assert.equal(g.save.settings.suggestions,false);
    assert.equal(g.save.settings.weather,weather);
    assert.deepEqual(family(g).rescue,before);
    g.dyn.skip();assert.ok(startFlight(g));
    assert.equal(g.pair.company.trip.meal,food);
    assert.deepEqual(family(g).trip,trip);
    assert.ok(!family(g).bonds.friend.includes('rescued'));
  });
  test(sp+' · real shelter only, no solo, wrong-tree, closed-tree or autopilot credit',()=>{
    const g=setup(sp);
    g.setMode('survival');
    g.photo=true;assert.equal(startRescue(g),false);g.photo=false;
    g.autopilot.on=true;assert.equal(startRescue(g),false);g.autopilot.on=false;
    assert.ok(startRescue(g));const r=escort(g),c=g.pair.company;
    assert.equal(markerLabel(g,r.lost[0]),'');
    assert.equal(markerLabel(g,r.cover[0]),'Shelter');
    const closed=r.cover[0].tree;g.eco.closed.add(closed);
    step(g);assert.notEqual(r.cover[0].tree,closed);
    const pending=structuredClone(r.state);
    assert.equal(r.strength()>.1,true);
    g.t+=140;step(g);
    assert.equal(r.strength(),0);
    assert.equal(c.rescue,r);assert.equal(r.state.step,'escort');
    const p=saved(g);
    assert.deepEqual(p.rescue,pending);assert.ok(startRescue(g));
    const j=g.pair.company.rescue;
    assert.equal(j.state.step,'escort');
    g.animal.placeOnSite(j.cover[0]);step(g,.2);
    assert.ok(!family(g).bonds.friend.includes('rescued'));
    j.friend.placeOnSite(j.cover[1]);g.autopilot.on=true;step(g,1);
    assert.ok(!family(g).bonds.friend.includes('rescued'));
    g.autopilot.on=false;step(g,1.5);
    assert.ok(!g.pair.company.rescue);
    const f=saved(g),notes=f.journal.filter(e=>e.event==='rescued');
    assert.equal(notes.length,1);
    assert.match(memoryText(g,notes[0]),/shelter/);
    assert.equal(bond(g,'friend','rescued'),false);
    assert.equal(temperament(g,partners(g)[1]).confident,true);
  });
  test(sp+' · the missing family member can be your youngster, with a lasting memory',()=>{
    const g=setup(sp);
    g.rec().life.ready=1;
    assert.ok(startRescue(g));const r=escort(g);
    assert.equal(r.state.role,'young');
    g.animal.placeOnSite(r.cover[0]);r.friend.placeOnSite(r.cover[1]);
    step(g,2);
    assert.equal(family(g).bonds.young.includes('rescued'),true);
    assert.equal(g.pair.company.social.style,'reunion');
    g.pair.clear();carryFamily(g);g.rec().life.gen++;
    const f=saved(g);
    assert.ok(!f.rescue);assert.equal(f.bonds.parent.includes('rescued'),true);
    assert.equal(f.bonds.friend.includes('rescued'),false);
    assert.equal(f.journal.filter(x=>x.event==='rescued').length,1);
  });
}
