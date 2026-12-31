import assert from 'node:assert/strict';
import test from 'node:test';
import {family} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {routeFood} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';

import {setup} from './wild-pair.mjs';
function fly(g,seconds) {
  for(let i=0;i<seconds*30;i++) {
    g.t+=1/30;g.pair.update(1/30,g.animal);
  }
}
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · actual companion flight, separate landing points, storm response and rejoining',()=>{
    const g=setup(sp),p=g.pair,a=g.animal;
    const size=g.scene.children.length;
    const preferred=g.eco.shelterSite(a.pos,90,true,a.contact,.012);
    if(preferred) a.placeOnSite(preferred);
    p.call(a);
    assert.equal(g.scene.children.length,size+2);
    const [scout,friend]=p.members;
    p.flown=true;fly(g,12);
    assert.ok(p.members.every(m=>m.a.state===a.state && m.a.site.tree===a.site.tree));
    assert.ok(scout.pos.distanceTo(friend.pos)>.2);
    assert.ok(family(g).bonds.scout.includes('landed'));
    assert.equal(p.company.trustedNearby,true);
    g.eco.weather.phase='storm';fly(g,6);
    assert.ok(p.company.plans.every(v=>v.leader));
    assert.equal(p.company.warning,'storm');
    g.eco.weather.phase='clear';fly(g,12);
    assert.ok(p.members.every(m=>m.a.site?.tree===a.site.tree));
    assert.ok(p.members.every(m=>m.a.events.length===0));
    const before=JSON.stringify(family(g));
    g.autopilot.on=true;p.flown=true;fly(g,1);
    assert.equal(JSON.stringify(family(g)),before);g.autopilot.on=false;
    for(let i=0;i<20;i++) {p.clear();assert.equal(g.scene.children.length,size);p.call(a);}
    assert.equal(p.pool.size,1);assert.equal(p.members[0],scout);
    g.setMode('free');assert.equal(p.members,null);assert.equal(g.scene.children.length,size);
  });
}
test('Cockatoos leave a threatened lawn, come back after the dog passes and respect danger caps',()=>{
  const g=setup('cockatoo'),p=g.pair,a=g.animal;
  const n=routeFood(g,['lawn']);a.placeOnGround(n.x,n.z,0);
  g.mode='survival';g.clock.h=10;p.call(a);fly(g,9);
  assert.ok(p.members.every(m=>m.a.state==='ground'));
  assert.ok(p.members[0].pos.distanceTo(p.members[1].pos)>1);
  const before=g.safetyTarget();
  family(g).bonds.scout.push('landed');fly(g,1);
  assert.equal(g.safetyTarget(),before+6);
  g.eco.threats.push({kind:'dog',x:n.x,z:n.z,r:15});fly(g,2);
  assert.ok(p.members.every(m=>m.a.state!=='ground'));assert.ok(g.safetyTarget()<=18);
  g.eco.threats=[];fly(g,23);
  assert.ok(p.members.every(m=>m.a.state==='ground'));
});
