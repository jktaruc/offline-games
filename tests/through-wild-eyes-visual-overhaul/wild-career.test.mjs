import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './wild-game.mjs';
import {CAREER,careerDef,dailyDef} from '../../through-wild-eyes-visual-overhaul/js/modes.js';
import {routeFood} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';

const start=(g,id)=>{
  g.setMode('career',{def:careerDef(id)});
  assert.ok(g.run.target(),g.run.mission?.failure);
  assert.match(g.run.text(),/s left/);
  return g.run;
};
const tick=(r,dt=.1)=>{ r.g.t+=dt;return r.update(dt,r.g.animal,null,'approach'); };
const warn=(r,range)=>{
  const g=r.g,a=g.animal,m=r.mission;
  assert.equal(m.warn(),false);
  for (const s of m.sites.slice(0,2)) {
    a.placeOnSite(s);assert.equal(tick(r),'cp');
    tick(r);
  }
  assert.equal(m.phase,'warn');assert.equal(m.warn(),false);
  g.kit.update((75-range)/1.5);
  g.voices.screech=()=>{};g.unlock=()=>{};g.call();
  assert.equal(m.phase,'lead');
  assert.equal(m.warn(),false);
};
test('Steward · two distinct trees, timed call, company, roost and personal best',()=>{
  const g=game('cockatoo'),a=g.animal;
  for(const [range,company,expected] of [[35,true,100],[15,true,80],[15,false,60]]) {
    const r=start(g,'sc_steward'),m=r.mission;
    warn(r,range);
    a.placeOnGround(m.refuge.x,m.refuge.z,0);
    for (const b of g.flock.birds) b.placeOnGround(a.pos.x+(company?2:100),a.pos.z,0);
    tick(r);tick(r,8);
    assert.equal(m.phase,'roost');
    a.placeOnSite(g.branches.siblings({tree:m.roost.tree,id:-1})[0]);
    assert.equal(tick(r),'done');
    assert.equal(r.result.score,expected);assert.equal(tick(r),null);
    g.runEnd();assert.equal(g.save.career.sc_steward.best,100);
    assert.ok(!g.kit.walkerObj);
  }
  assert.equal(g.save.career.sc_steward.runs,3);
});
test('Pathfinder · distinct feeding trees, fresh skim, reserve tiers and camp',()=>{
  const g=game('flyingfox'),a=g.animal;
  for (const [third,reserves,expected] of [[true,50,100],[false,50,80],[false,30,60]]) {
    const r=start(g,'ff_pathfinder'),m=r.mission;
    g.discovery.observe=()=>{};g.voices.splash=()=>{};g.fx={splash(){}};
    const eat=n=>{
      a.placeOnSite(g.branches.siblings({tree:n.tree,id:-1}).find(s=>s.height>3&&s.r>=.012));
      assert.equal(g.res.at(a)?.id,n.id);
      g.t++;g.feeding=n;g.onEvent('fed',a.state);tick(r);
    };
    const old=m.food;
    g.res.strip(old);tick(r);
    assert.notEqual(m.food,old);
    const n=m.food;
    eat(n);eat(n);
    assert.equal(m.seen.length,1);
    g.lastSkimT=g.t;
    eat(m.food);assert.equal(m.phase,'water');assert.ok(r.target());
    g.lastDrinkT=++g.t;tick(r);assert.equal(m.phase,'water');
    if (third) eat(routeFood(g,['blossom'],m.seen));
    g.t++;g.onEvent('skim','fly');tick(r);
    assert.equal(m.phase,'camp');
    a.placeOnSite(g.camp.sites[0]);a.energy=reserves;g.needs.v.water=reserves;
    assert.equal(tick(r),'done');
    assert.equal(r.result.score,expected); g.runEnd();
    assert.equal(g.save.career.ff_pathfinder.medal,'Gold');
  }
});
test('Failure, autopilot and expiry cannot earn medals',()=>{
  for (const id of ['ff_pathfinder','sc_steward']) {
    const g=game(careerDef(id).species);
    let r=start(g,id);
    assert.equal(tick(r,900),'done');assert.equal(r.result.score,null);
    r=start(g,id);g.autopilot.on=true;assert.equal(tick(r),'done');
    assert.equal(r.result.medal,'');
  }
});
test('Original challenges remain and daily selection repeats for the local date',()=>{
  const pair=['cockatoo','flyingfox'];
  for(const sp of pair) assert.equal(CAREER[sp].length,3);
  for(const d of ['2026-12-31','2027-01-01']) {
    const a=dailyDef(d,pair),b=dailyDef(d,pair);
    assert.ok(pair.includes(a.species));
    assert.deepEqual([a.seed,a.task,a.species],[b.seed,b.task,b.species]);
  }
});

for (const sp of ['cockatoo','flyingfox']) test(sp+' · both original Career results still record',()=>{
  const g=game(sp),a=g.animal;
  for(const d of CAREER[sp].slice(0,2)) {
    g.setMode('career',{def:careerDef(d.id)});
    const r=g.run;
    assert.ok(!r.mission);
    if (d.kind==='count') {
      g.rec().stats.pollinated+=d.tiers[0];tick(r,d.limit);
    } else {
      assert.ok(r.cps.length);
      const initial=a.site;
      for(const c of r.cps) {
        const prev=a.pos.clone();
        switch(c.type) {
          case 'ring':
            prev.copy(c.c).addScaledVector(c.n,-1);a.pos.copy(c.c).addScaledVector(c.n,1);break;
          case 'perch':a.placeOnSite(c.site);break;
          case 'perchAny':a.placeOnSite(initial);break;
          case 'flag':g.rec().stats.drinks++;break;
          case 'zone':a.placeOnSite(g.camp.sites[0]);break;
          default:assert.fail(c.type);
        }
        r.update(.5,a,prev,'approach');
      }
    }
    assert.ok(r.result?.medal,d.id);g.runEnd();assert.equal(g.save.career[d.id].runs,1);
  }
});
