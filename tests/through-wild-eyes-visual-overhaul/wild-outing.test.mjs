import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './wild-pair.mjs';
import {family,partners} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {startFlight,flightOptions} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {nodeKey} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';
const input={x:0,y:0,flap:false,ascend:false,descend:false};
function tick(g,seconds,until=()=>false) {
  for (let i=0;i<seconds*30 && !until();i++) {
    const dt=1/30;
    g.t+=dt;
    g.pair.update(dt,g.animal);
    g.dyn.update(dt);
  }
}
function atMeal(g,n) {
  const a=g.animal;
  if(n.kind==='lawn') a.placeOnGround(n.x,n.z,0);
  else a.placeOnSite(g.branches.siblings({tree:n.tree,id:-1}).find(s=>s.r>=.012 && s.height>3));
  g.food=g.res.at(a);assert.equal(g.food?.id,n.id);
}
function getHome(g) {
  const trip=g.pair.company.trip;
  const tree=trip.home.tree;
  const site=g.branches.siblings({tree,id:-1}).find(s=>s[g.animal.contact].distanceTo(trip.home.point)<.001);
  assert.ok(site);g.animal.placeOnSite(site);
  tick(g,150,()=>!g.pair.company.trip);
  const m=g.pair.members[1].a;
  assert.ok(!family(g).trip,'Partner still '+m.state+' at '+Math.round(g.animal.pos.distanceTo(m.pos))+' m');
}
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · Share, resume at the home stage and return, no duplicate meals',()=>{
    const g=setup(sp),a=g.animal;
    g.setMode('survival');
    const n=flightOptions(g)[0].node;atMeal(g,n);
    const food=g.needs.v.food;
    n.uses=1;assert.ok(startFlight(g,n));tick(g,.2);
    const pair=g.pair.company;
    assert.equal(g.dyn.cur.id,'family');assert.ok(pair.trip.canOffer());
    g.onAction('call');assert.equal(n.uses,1);assert.equal(family(g).trip.step,'meal');
    tick(g,12);
    g.onAction('call');assert.equal(n.uses,0);assert.equal(g.needs.v.food,food);
    assert.equal(family(g).trip.step,'home');assert.equal(g.rec().stats.feeds,0);
    assert.equal(pair.trip.offer(),false);assert.equal(n.uses,0);
    g.dyn.skip();assert.equal(pair.trip,null);
    g.setMode('free');g.save=loadSave();assert.equal(family(g).trip.step,'home');
    assert.ok(startFlight(g));tick(g,.5);getHome(g);
    assert.deepEqual(family(g).bonds.friend,['shared','taught']);
    assert.equal(family(g).patch,nodeKey(n));
    assert.equal(n.uses,0);assert.equal(g.dyn.cur,null);
    const stored=loadSave().species[sp].wild.family;
    assert.equal(stored.trip,null);assert.equal(stored.journal.filter(x=>x.event==='shared').length,1);
  });
  test(sp+' · player eats via the action button, no gift or boost to another profile',()=>{
    const g=setup(sp),a=g.animal;
    g.setMode('survival');g.needs.v.food=32;
    const n=flightOptions(g)[0].node, before=n.uses;
    atMeal(g,n);startFlight(g,n);tick(g,8);
    g.onAction('land');assert.ok(a.feedT>0);
    g.onAction('call');assert.equal(n.uses,before);
    for(let i=0;i<105;i++) {
      a.update(1/30,input,{assist:true,meters:true});
      for (const event of a.events) if(event==='fed') g.onEvent(event,a.state);
      a.events.length=0;tick(g,1/30);
    }
    assert.equal(n.uses,before-1);assert.ok(g.needs.v.food>32);
    assert.equal(family(g).trip.shared,false);assert.equal(family(g).trip.step,'home');
    getHome(g);
    assert.equal(family(g).bonds.friend.includes('taught'),false);
    assert.equal(g.rec().stats.feeds,1);
  });
  test(sp+' · offer choices, skip, storm, lost food, autopilot and no safe route',()=>{
    const g=setup(sp);g.dyn.guide(true);tick(g,.2);
    const options=flightOptions(g);
    assert.ok(options.length>=2 && options.length<=3);
    const n=options[0].node;
    assert.ok(startFlight(g,n));tick(g,.4);assert.equal(g.dyn.cur.id,'family');
    assert.equal(g.rec().wild.guided,false);
    g.eco.weather.phase='storm';tick(g,1);
    assert.equal(g.dyn.cur.id,'storm');
    g.eco.weather.phase='clear';n.uses=0;tick(g,1.2);
    assert.equal(g.dyn.cur.id,'family');assert.notEqual(g.dyn.target(),n);
    g.dyn.skip();tick(g,.1);assert.equal(g.dyn.cur,null);
    startFlight(g);g.autopilot.on=true;tick(g,1);
    assert.equal(g.dyn.cur,null);assert.equal(g.pair.company.trip.offer(),false);
    g.autopilot.on=false;
    for(const x of g.res.nodes) x.uses=0;
    tick(g,3);assert.equal(g.dyn.target(),null);assert.match(g.dyn.cur.text,/No safe/);
    g.dyn.guide(true);assert.equal(g.pair.company.trip,null);
    g.setMode('story');assert.equal(g.pair.members,null);assert.equal(startFlight(g,n),false);
  });
}
test('Share at the lawn edge without dismissing the pair on a double tap',()=>{
  const g=setup('cockatoo'),n=flightOptions(g)[0].node;
  g.animal.placeOnGround(n.x+n.r-.1,n.z,0);
  g.food=g.res.at(g.animal);
  assert.equal(g.food,n);
  startFlight(g,n);tick(g,10);
  const close=g.pair.members[1].a;
  assert.equal(close.state,'ground');
  assert.ok(close.pos.x>n.x+n.r);
  const count=n.uses;
  g.onAction('call');g.t+=.1;g.onAction('call');
  assert.equal(n.uses,count-1);
  assert.equal(g.pair.company.trip.state.step,'home');
  g.t+=.5;g.onAction('call');assert.equal(g.pair.members,null);
});
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · teach the young a route and revisit the area with the parent',()=>{
    const g=setup(sp);
    g.rec().life.chapter=4;g.setMode('life');
    if(sp==='cockatoo')g.kit.atHollow(g.kit.hollows.list[0]);
    g.storyEnd(true);
    g.setMode('free');g.res.place(123,g.anchors());
    const n=flightOptions(g)[1].node;
    const child=partners(g)[1];assert.equal(child.role,'young');
    atMeal(g,n);startFlight(g,n);tick(g,12);
    g.onAction('call');getHome(g);
    assert.equal(family(g).links[0].patch,nodeKey(n));
    g.nextGeneration(sp,1);g.save=loadSave();g.setMode('free');
    assert.equal(partners(g)[1].role,'parent');
    assert.ok(family(g).bonds.parent.includes('taught'));
    // The next season may put the exact plant out of bloom. Reuse a
    // known resource layout here, then make it unavailable.
    g.res.place(123,g.anchors());
    assert.equal(family(g).links[0].patch,nodeKey(n));
    const patch=g.res.nodes.find(x=>nodeKey(x)===nodeKey(n));
    const route=flightOptions(g)[0];
    assert.match(route.label,/Parent’s route/);
    assert.equal(route.node,patch);
    patch.uses=0;
    assert.ok(!flightOptions(g).some(r=>r.node===patch));
  });
}
