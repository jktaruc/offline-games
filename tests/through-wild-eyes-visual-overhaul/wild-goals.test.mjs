import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './wild-fixture.mjs';
import { PLAYABLE } from '../../through-wild-eyes-visual-overhaul/js/species.js';
import { guideState, nodeKey, routeFood, usableFood, wildRecord } from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';
import { Ecology } from '../../through-wild-eyes-visual-overhaul/js/ecology.js';
const tick=(g,dt=.1)=>{g.t+=dt;g.dyn.update(dt)};
const feed=(g,n)=>{
  const a=g.animal;
  if(n.kind==='lawn') a.placeOnGround(n.x,n.z,0);
  else a.placeOnSite(g.branches.siblings({tree:n.tree,id:-1}).find(s=>s.height>3&&s.r>=.012));
  assert.equal(g.res.at(a)?.id,n.id);
  g.lastFedT=g.t+.001; g.lastFedNode=n.id; n.uses--;
  tick(g); tick(g);
};
test('only the preview pair is playable',()=>assert.deepEqual(PLAYABLE,['cockatoo','flyingfox']));
for (const sp of ['cockatoo','flyingfox']) {
  test(sp+' · previous meal, last portion, depletion and XP once',()=>{
    const g=fixture(sp), d=g.dyn;
    tick(g,60); assert.equal(d.cur,null);
    g.save.settings.suggestions=true;
    const food=d.candidates().find(x=>x.id==='food');
    d.activate(food);g.lastFedT=10;g.lastFedNode=d.target().id;
    tick(g); assert.equal(d.done,0);
    const old=d.target();old.uses=0;tick(g);assert.notEqual(d.target(),old);
    d.activate(d.candidates().find(x=>x.id==='food'));
    const n=d.target();n.uses=1;
    g.lastFedT=g.t+.001;g.lastFedNode=n.id;n.uses=0;
    tick(g);tick(g);assert.equal(d.done,1);
    assert.equal(g.events.filter(Array.isArray).length,1);
  });
  test(sp+' · guided route pauses for a storm and retargets after a closure',()=>{
    const g=fixture(sp), d=g.dyn, E=g.eco;
    g.pair={};E.env=g.env;
    for (const k of ['sheltered','shaded','shelterSite']) E[k]=Ecology.prototype[k];
    d.guide(true); tick(g); assert.equal(d.cur.stage,sp==='cockatoo'?'look':'sniff');
    g.wildSenseT=g.t+.001; tick(g); tick(g);
    const n=d.target(); assert.ok(usableFood(g,n));
    E.weather.phase='storm';tick(g);assert.equal(d.cur.id,'storm'); assert.ok(d.target()||E.sheltered(g.animal));
    if (n.tree!=null) E.closed.add(n.tree);else n.uses=0;
    E.weather.phase='clear';tick(g);tick(g);assert.ok(d.cur.guide);
    assert.notEqual(nodeKey(d.target()),nodeKey(n));
    d.skip(); tick(g); assert.equal(d.cur,null);assert.equal(guideState(g).status,'paused');
    g.save=JSON.parse(JSON.stringify(g.save));d.guide(true);tick(g);
    const first=d.target(); feed(g,first);
    if (sp==='flyingfox') {
      assert.notEqual(d.target().tree,first.tree);
      const next=d.target(); g.lastFedT=g.t+.01;g.lastFedNode=first.id;tick(g);assert.equal(d.cur.stage,'pollen');
      feed(g,next); g.animal.placeOnSite(g.camp.sites.find(s=>Math.hypot(s.top.x-372,s.top.z+472)<45));
    } else {
      g.pair.members=[{},{}];tick(g);tick(g);
      g.animal.placeOnSite(g.branches.siblings({tree:g.flock.roostFor(),id:-1})[0]);
    }
    tick(g);tick(g);assert.equal(guideState(g).status,'completed');
    assert.equal(g.events.filter(Array.isArray).length,1);
    assert.equal(wildRecord(g).guided,false);
  });
  test(sp+' · autopilot and quiet mode cannot complete a guided goal',()=>{
    const g=fixture(sp);g.mode='survival';g.dyn.guide(true);tick(g);
    g.autopilot.on=true;g.wildSenseT=g.t+0.01;tick(g);assert.equal(g.dyn.cur,null);
    g.autopilot.on=false;tick(g,2);assert.equal(g.dyn.cur.stage,sp==='cockatoo'?'look':'sniff');
    wildRecord(g).quiet=true;tick(g);assert.equal(g.dyn.cur,null);
    assert.equal(g.events.filter(Array.isArray).length,0);
  });
  test(sp+' · no candidate on an exhausted or closed map',()=>{
    const g=fixture(sp);
    for(const n of g.res.nodes) if (n.tree!=null) g.eco.closed.add(n.tree); else n.uses=0;
    assert.equal(routeFood(g,['lawn','blossom','fig']),null);
  });
}
