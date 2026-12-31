import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './wild-pair.mjs';
import { family } from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import { flightOptions,startFlight } from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
import { disturbance } from '../../through-wild-eyes-visual-overhaul/js/wild-scout.js';
import { flightTarget,markerLabel } from '../../through-wild-eyes-visual-overhaul/js/wild-landing.js';

function frames(g,seconds,until=()=>false) {
  for(let i=0;i<seconds*30 && !until();i++){
    g.t+=1/30;g.pair.update(1/30,g.animal);g.dyn.update(1/30);
  }
}
function ready(sp) {
  const g=setup(sp);
  g.save.settings.suggestions=false;
  g.pair.call(g.animal);
  const scout=g.pair.company.scout;
  return {g,scout};
}
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · scout actually travels, eats once and returns after the call',()=>{
    const {g,scout}=ready(sp);
    const before=JSON.stringify(family(g)),pos=g.animal.pos.clone();
    assert.ok(scout.start(true));
    const n=scout.node, stock=n.uses;
    assert.ok(stock>=2);
    frames(g,.4);assert.equal(g.dyn.cur?.id,'scout');
    assert.equal(n.uses,stock);
    frames(g,31,()=>scout.phase!=='out');
    assert.equal(scout.phase,'waiting',scout.actor.state+' '+JSON.stringify(scout.actor.pos));
    assert.equal(g.res.at(scout.actor),n);assert.ok(scout.actor.gift);
    assert.equal(g.animal.pos.distanceTo(pos),0);
    frames(g,2);
    assert.equal(n.uses,stock-1);
    g.onAction('call');g.onAction('call');
    assert.ok(g.pair.members);assert.equal(scout.phase,'return');
    assert.equal(g.dyn.cur,null);
    frames(g,45,()=>scout.phase==='with');
    assert.equal(scout.phase,'with');assert.ok(scout.actor.pos.distanceTo(pos)<=12);
    assert.equal(n.uses,stock-1);assert.equal(JSON.stringify(family(g)),before);
  });
  test(sp+' · independent departure at rest, interruption, no missing or duplicated portions',()=>{
    const {g,scout}=ready(sp);
    frames(g,29,()=>scout.away);
    assert.equal(scout.phase,'out');
    const n=scout.node, stock=n.uses;
    assert.ok(!g.dyn.cur);
    n.uses=1;
    frames(g,2);
    assert.equal(n.uses,1);
    assert.ok(!scout.away);
    n.uses=stock;
    frames(g,42);
    assert.ok(!scout.away);
    assert.ok(scout.start(true));
    const n2=scout.node;
    const old=n2.uses;
    g.eco.threats.push({kind:sp==='cockatoo'?'dog':'crew',r:14,x:n2.x,z:n2.z});
    frames(g,1);
    assert.equal(n2.uses,old);
    assert.ok(!scout.away);
    assert.ok(g.events.some(x=>String(x).includes('spotted')));
  });
  test(sp+' · family outing, guide, emergency and disabled controls take priority',()=>{
    const {g,scout}=ready(sp);
    g.autopilot.on=true;assert.ok(!scout.start(true));g.autopilot.on=false;
    g.dyn.guide(true);assert.ok(!scout.start(true));g.dyn.guide(false);
    g.eco.weather.phase='storm';assert.ok(!scout.start(true));g.eco.weather.phase='clear';
    assert.ok(scout.start(true));
    const n=scout.node, stock=n.uses;
    assert.ok(startFlight(g,flightOptions(g)[0].node));
    frames(g,2);assert.equal(g.dyn.cur?.id,'family');
    assert.ok(!scout.away && !scout.start(true));assert.equal(n.uses,stock);
    g.dyn.skip();assert.ok(!scout.start(true));
    g.pair.clear();assert.ok(!g.pair.company);
  });
  test(sp+' · a manual landing can hold an acquired marker briefly but never acquires an extra branch',()=>{
    const {g}=ready(sp),a=g.animal;
    const n=flightOptions(g)[0].node;
    startFlight(g,n);
    const trip=g.pair.company.trip;
    if (sp==='cockatoo')trip.headBack(false);
    g.dyn.update(.25);
    const tree=sp==='cockatoo'?trip.home.tree:n.tree;
    const site=g.branches.siblings({tree,id:-1}).find(s=>s.height>3 && s.r>=.012);
    a.state='fly';a.site=null;a.pos.copy(site[a.contact]);a.pos.z+=12;a.yaw=0;
    g.save.settings.assist=false;
    a.target=()=>null;
    assert.equal(flightTarget(g),null);
    a.target=()=>site;
    assert.equal(markerLabel(g,flightTarget(g)),sp==='cockatoo'?'Home':'Blossom');
    a.target=()=>null;g.t+=.15;
    assert.equal(flightTarget(g),site);
    g.t+=.45;assert.equal(flightTarget(g),null);
    a.target=()=>site;flightTarget(g);a.target=()=>null;
    a.yaw=Math.PI;assert.equal(flightTarget(g),null);
    a.yaw=0;a.target=()=>site;flightTarget(g);a.target=()=>null;
    g.eco.closed.add(tree);assert.equal(flightTarget(g),null);
  });
}
test('Only nearby live threats at the right feeding height prompt an alarm',()=>{
  const g=setup('cockatoo'),lawn={x:7,z:4,kind:'lawn'},gum={...lawn,kind:'blossom'};
  g.eco.threats=[{x:7,z:6,kind:'person',r:7}];
  assert.equal(disturbance(g,lawn),'person');assert.equal(disturbance(g,gum),null);
  g.eco.threats[0].kind='crowd';assert.equal(disturbance(g,lawn),'crowd');
  g.eco.threats[0].kind='dog';assert.equal(disturbance(g,gum),null);
  g.eco.threats[0].x=310;assert.equal(disturbance(g,lawn),null);
  g.kookas={intruding:true,rival:{pos:{x:12,z:5}}};assert.equal(disturbance(g,lawn),'rival');
  g.kookas.intruding=false;assert.equal(disturbance(g,lawn),null);
});
