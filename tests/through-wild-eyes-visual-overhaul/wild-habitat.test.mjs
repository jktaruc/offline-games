import {Ecology} from '../../through-wild-eyes-visual-overhaul/js/ecology.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './wild-fixture.mjs';
import {advanceHabitat,distance,habitatNote,nodeKey,outingFood,routeFood,wildRecord} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';

for (const [sp,kind] of [['cockatoo','lawn'],['flyingfox','blossom']]) {
  test(sp+' · old area, explore, safe fallback and one delayed change',()=>{
    const g=fixture(sp),r=wildRecord(g),n=routeFood(g,[kind]);
    r.lastRoute=[nodeKey(n)];r.preference='return';
    assert.equal(outingFood(g,kind,[]),n);
    r.preference='explore';
    assert.ok(distance(outingFood(g,kind,[]),n)>90);
    r.preference='return';
    if (sp==='flyingfox') g.res.strip(n);
    else n.uses=0;
    assert.notEqual(outingFood(g,kind,[]),n);
    r.habitat={v:1,remaining:24};
    let writes=0;g.persist=()=>writes++;
    for (const mode of ['daily','career','story','life','sandbox']) {
      g.mode=mode;advanceHabitat(g,25);assert.equal(n.uses,0);
    }
    g.mode='survival';g.autopilot.on=true;advanceHabitat(g,25);
    assert.equal(r.habitat.remaining,24);
    g.autopilot.on=false;advanceHabitat(g,23.9);assert.equal(n.uses,0);
    const save=JSON.stringify(g.save);
    g.save=JSON.parse(save);
    advanceHabitat(g,.2);assert.equal(n.uses,n.max);
    assert.equal(wildRecord(g).habitat.place,nodeKey(n));
    assert.match(habitatNote(wildRecord(g)),/new gum|fresh seed/);
    n.uses=0;advanceHabitat(g,48);
    assert.equal(n.uses,0);assert.equal(writes,1);
  });

  test(sp+' · thirty simulated minutes of optional goals have bounded state',()=>{
    const g=fixture(sp);g.save.settings.suggestions=true;
    g.eco.env=g.env;
    for (const k of ['sheltered','shaded','shelterSite']) g.eco[k]=Ecology.prototype[k];
    g.dyn.guide(true);
    const t0=performance.now();
    for(let frame=0;frame<54000;frame++) {
      g.t+=1/30;
      g.eco.weather.phase=frame%2700<30?'building':'clear';
      g.dyn.update(1/30);
    }
    const bytes=JSON.stringify(g.rec().wild).length;
    console.log(sp,'54k objective ticks (ms)',Math.round(performance.now()-t0),'saved characters',bytes);
    assert.ok(bytes<1024);assert.equal(g.dyn.done,0);
    assert.equal(g.kit.items.length,0);
    assert.ok(g.dyn.cur.guide);
  });
}
