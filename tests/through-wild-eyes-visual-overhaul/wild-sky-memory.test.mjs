import assert from 'node:assert/strict';
import test from 'node:test';
import {setup} from './wild-pair.mjs';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {WildSkies,skyLog} from '../../through-wild-eyes-visual-overhaul/js/wild-skies.js';
import {practiceStart} from '../../through-wild-eyes-visual-overhaul/js/wild-danger.js';
import {advanceMemory,caution,mealMemory,memory,nodeKey,pointKey} from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';
import {family} from '../../through-wild-eyes-visual-overhaul/js/wild-family.js';
import {flightOptions,rememberedStops} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';

function world(sp) {
  const g=setup(sp);
  g.env.center={x:130,z:80};g.env.radius=1100;
  g.rig={set(){},update(){}};
  g.save.current=sp;g.presetName='low';
  g.clock.set(12);
  g.sky=new WildSkies(g);
  g.save.settings.roamingPredators=true;
  return g;
}

// Isolate exposure from movement so the real scheduler starts each approach
// at a known food patch. Only simulated game hours age a saved warning.
function observe(g,seconds) {
  for(let i=0;i<seconds*30;i++){
    g.t+=1/30;g.sky.before(1/30);g.sky.after(1/30);
  }
}
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · a raptor changes a scout and family route after reload until a safe meal',()=>{
    const g=world(sp),a=g.animal,home=a.site;
    g.pair.call(a);
    const stop=g.pair.company.scout.choose().node;
    g.pair.clear();
    family(g).patch=nodeKey(stop);
    assert.equal(flightOptions(g)[0].node,stop);
    a.enter('fly');a.speed=a.F.glide;
    a.pos.set(stop.x,g.env.floor(stop.x,stop.z)+45,stop.z);
    observe(g,35);
    assert.equal(g.sky.danger?.kind,'raptor');
    assert.ok(!g.sky.danger.practice);
    // A bank takes the flyer well outside the warning radius. Remember
    // where the approach began, rather than the successful escape point.
    a.pos.x+=45*Math.cos(a.yaw);a.pos.z-=45*Math.sin(a.yaw);
    observe(g,5);
    assert.equal(skyLog(g).raptor,1);
    g.save=loadSave();
    const m=memory(g);
    assert.deepEqual(m.alerts,[{kind:'raptor',key:pointKey(stop),at:0}]);
    assert.ok(!caution(m,a.pos));
    a.placeOnSite(home);
    assert.ok(!flightOptions(g).some(o=>o.node===stop));
    g.pair.call(a);
    const scout=g.pair.company.scout;
    assert.notEqual(scout.choose().node,stop);
    assert.ok(!m.friends.some(f=>f.alerts),'The player observed this hazard, not the scout');
    // Only now change food familiarity, which separately affects the scout.
    mealMemory(g,stop,'meals',null,false);
    assert.equal(rememberedStops(g)[0].risk.kind,'raptor');
    mealMemory(g,stop);
    assert.equal(m.alerts.length,0);
    assert.equal(flightOptions(g)[0].node,stop);
  });

  test(sp+' · a Survival cat is only a ground caution and two close calls share one warning',()=>{
    const g=world(sp),a=g.animal,p=practiceStart(g,'cat');
    g.mode='survival';g.needs.set('normal');
    a.placeOnGround(p.x,p.z,p.yaw);
    observe(g,40);
    assert.equal(skyLog(g).close,1);
    g.save=loadSave();
    observe(g,104);
    assert.equal(skyLog(g).close,2);
    const m=memory(g);
    assert.deepEqual(m.alerts,[{kind:'cat',key:pointKey(p),at:0}]);
    assert.equal(caution(m,{...p,kind:'lawn'}).kind,'cat');
    for(const kind of ['gumnut','blossom','fig'])assert.ok(!caution(m,{...p,kind}));
    advanceMemory(g,23.9);assert.equal(m.alerts.length,1);
    advanceMemory(g,.11);assert.equal(m.alerts.length,0);
  });
}

test('Practice, an interrupted pursuit and an early dismissal leave no local hazard behind',()=>{
  const g=world('cockatoo'),p=practiceStart(g,'cat');
  for(const kind of ['cat','raptor']){
    assert.ok(g.sky.begin(kind));observe(g,10);
    assert.ok(!memory(g)?.alerts.length);
  }
  assert.equal(skyLog(g).drills,2);
  for(const reason of ['storm','dismiss']){
    g.sky.reset();g.animal.placeOnGround(p.x,p.z,p.yaw);observe(g,31);
    assert.equal(g.sky.danger?.kind,'cat');
    if(reason==='storm'){
      g.eco.weather.phase='storm';observe(g,1);g.eco.weather.phase='clear';
    }else assert.ok(g.sky.dismiss());
    assert.equal(g.sky.danger,null);assert.ok(!memory(g)?.alerts.length);
    assert.equal(skyLog(g).close,0);
  }
});
