import assert from 'node:assert/strict';
import test from 'node:test';
import {PerspectiveCamera} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {setup} from './wild-pair.mjs';
import {loadSave} from '../../through-wild-eyes-visual-overhaul/js/save.js';
import {WildSkies,skyLog} from '../../through-wild-eyes-visual-overhaul/js/wild-skies.js';
import {practiceStart} from '../../through-wild-eyes-visual-overhaul/js/wild-danger.js';

const dt=1/30;
const neutral={x:0,y:0,flap:false,analog:true};
function world(sp='cockatoo') {
  const g=setup(sp);
  g.env.center={x:130,z:80};g.env.radius=1100;
  g.camera=new PerspectiveCamera();g.rig={set(){},update(){}};
  g.presetName='low';g.save.current=sp;
  g.clock.set(sp==='flyingfox'?g.clock.sunset+.3:8);
  g.placeAtStart(g.animal);g.sky=new WildSkies(g);
  return g;
}
// For exposure and cost checks keep the actor still and advance the sky
// controller in isolation. Ordinary flight costs and resting would mask
// whether the chase has charged a second time during the hunter's retreat.
function observe(g,steps) {
  for(let i=0;i<steps;i++){g.t+=dt;g.sky.before(dt);g.sky.after(dt);}
}
function fly(g,input) {
  g.t+=dt;g.sky.before(dt);
  g.animal.update(dt,{...neutral,...input},{assist:true,meters:g.needs.on});
  g.sky.after(dt);
}
function onLawn(g) {
  const site=practiceStart(g,'cat');
  assert.ok(site);
  g.animal.placeOnGround(site.x,site.z,site.yaw);
}

for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · climb away from a practice cat, bank out of the raptor pass and restore the drill count',()=>{
    const g=world(sp),s=g.sky,a=g.animal;
    const before=JSON.stringify(g.rec().life);
    for(const kind of ['cat','raptor']) {
      assert.ok(s.begin(kind));assert.equal(s.begin(kind),false);
      const n=s.danger,model=s.hunt.model;
      assert.ok(n.practice && s.card().warning && !s.card().fixed);
      assert.equal(s.cue().kind,'alarm');
      assert.equal(model.root.parent,g.scene);assert.equal(model.shadow.parent,g.scene);
      const b=g.flock.birds[0];
      b.state='ground';b.pos.copy(a.pos);b.parked=false;
      assert.ok(s.hunt.warn() && s.hunt.warn());
      assert.ok(n.warned && b.brain.flush);
      if(kind==='cat' && sp==='cockatoo')assert.ok(a.act('takeoff'));
      for(let i=0;i<250 && s.danger;i++)fly(g,kind==='cat'?{y:1,flap:true}:{x:.8});
      assert.equal(s.danger,null);
      assert.match(s.notice.text,kind==='cat'?/climbed/:/turn/);
      assert.equal(a.state,'fly');
      assert.equal(skyLog(g).drills,kind==='cat'?1:2);
      observe(g,104);
      assert.equal(s.hunt.live,null);
      assert.equal(model.root.parent,null);assert.equal(model.shadow.parent,null);
    }
    assert.equal(JSON.stringify(g.rec().life),before);
    assert.deepEqual(loadSave().species[sp].wild.sky,{v:1,cat:0,raptor:0,close:0,drills:2,best:0});
  });

  test(sp+' · one bounded Survival close call including during the retreat',()=>{
    const g=world(sp),a=g.animal,s=g.sky;
    g.mode='survival';g.needs.set('normal');
    assert.equal(s.begin('cat'),false);assert.equal(s.begin('raptor'),false);
    onLawn(g);
    a.energy=g.needs.v.energy=61;g.needs.v.safety=63;
    observe(g,750);
    assert.equal(s.danger,null);
    observe(g,170);
    assert.equal(s.danger.kind,'cat');assert.ok(!s.danger.practice && s.card().fixed);
    s.dismiss();assert.equal(s.danger.kind,'cat');
    observe(g,200);
    assert.equal(s.danger,null);
    assert.equal(skyLog(g).close,1);assert.equal(a.energy,52);
    assert.deepEqual(g.needs.v,{food:80,water:80,energy:52,health:100,safety:51});
    observe(g,350);
    assert.equal(s.hunt.live,null);assert.equal(skyLog(g).close,1);
    assert.equal(a.energy,52);assert.equal(g.needs.v.safety,51);
    // A later close call at low reserves cannot underflow either meter.
    a.energy=g.needs.v.energy=3;g.needs.v.safety=5;
    observe(g,90/dt);
    assert.equal(skyLog(g).close,2);
    assert.equal(g.needs.v.energy,0);assert.equal(g.needs.v.safety,0);
    assert.equal(a.energy,0);assert.equal(g.needs.v.health,100);
  });

  test(sp+' · rising leaves, full lift lesson, reduced motion and opt-out',()=>{
    const g=world(sp),s=g.sky,a=g.animal;
    g.env.wind.set(.92,0,-.38);
    g.save.settings.reduced=true;
    assert.ok(s.begin('lift'));
    const p=s.target;
    s.draw();
    const seeds=s.seeds.mesh;
    assert.ok(seeds.visible && seeds.count>0 && seeds.count<=48);
    const first=[...seeds.instanceMatrix.array];
    observe(g,10);s.draw();
    assert.deepEqual([...seeds.instanceMatrix.array],first);
    g.save.settings.reduced=false;s.draw();
    assert.notDeepEqual([...seeds.instanceMatrix.array],first);
    assert.ok(a.act('takeoff'));
    for(let i=0;i<360 && Math.hypot(a.pos.x-p.x,a.pos.z-p.z)>11;i++) {
      const d=Math.atan2(a.pos.x-p.x,a.pos.z-p.z)-a.yaw;
      const x=Math.min(1,Math.max(-1,-1.35*Math.atan2(Math.sin(d),Math.cos(d))+.75*a.roll));
      const y=Math.min(1,Math.max(-.4,(p.y-a.pos.y)*.3-.16*a.vy));
      fly(g,{x,y,flap:true});
    }
    assert.equal(s.cue().kind,'lift');
    assert.equal(skyLog(g).best,0,'flapping does not set the neutral glide record');
    for(let i=0;i<72;i++)fly(g);
    assert.ok(!s.target && s.gain>2 && s.card());
    assert.ok(skyLog(g).best>=20);
    g.persist();assert.equal(loadSave().species[sp].wild.sky.best,skyLog(g).best);
    s.reset();g.save.settings.wildAir=false;
    s.before(dt);s.draw();assert.equal(a.wildAir,null);assert.equal(s.cue(),null);
    assert.equal(s.begin('lift'),false);assert.equal(seeds.visible,false);
  });
}

test('Free Roam requires opt-in to surprise predators and never debits a close call',()=>{
  const g=world(),s=g.sky;
  g.needs.set('relaxed');onLawn(g);observe(g,45/dt);
  assert.ok(!s.roaming && !s.danger && !s.hunt.live);
  g.save.settings.roamingPredators=true;observe(g,128);
  assert.equal(s.danger.kind,'cat');assert.equal(s.danger.practice,false);
  const before={...g.needs.v};
  observe(g,210);
  assert.equal(skyLog(g).close,1);assert.deepEqual(g.needs.v,before);
  assert.equal(g.animal.energy,before.energy);
  s.reset();observe(g,920);assert.ok(s.danger);
  g.save.settings.roamingPredators=false;observe(g,1);
  assert.equal(s.hunt.live,null);assert.equal(skyLog(g).close,1);
});

test('Raptors seek exposed daylight flight, and the canopy breaks a pass',()=>{
  const g=world(),a=g.animal,s=g.sky;
  g.save.settings.roamingPredators=true;
  g.clock.set(0);a.enter('fly');a.pos.set(292,62,252);a.speed=a.F.glide;
  observe(g,40/dt);assert.equal(s.danger,null);
  g.clock.set(12);
  const exposed=a.pos.clone();
  const tree=g.env.trees.find(t=>t.t===0 && t.s>.85);
  a.pos.set(tree.x,tree.y+14,tree.z);
  observe(g,10/dt);
  assert.ok(a.wildAir.shelter>.62);assert.equal(s.danger,null);
  a.pos.copy(exposed);observe(g,7/dt);assert.equal(s.danger,null);
  observe(g,40);assert.equal(s.danger.kind,'raptor');
  a.pos.set(tree.x,tree.y+14,tree.z);observe(g,14);
  assert.match(s.notice.text,/canopy/);
  assert.equal(skyLog(g).raptor,1);
});

test('Photo and pause freeze a pursuit. A new urgent or family task ends it without penalty',()=>{
  const g=world(),s=g.sky;
  assert.ok(s.begin('cat'));
  observe(g,10);
  const age=s.danger.age,model=s.hunt.model;
  g.setPhoto(true);observe(g,300);
  assert.equal(s.card(),null);assert.equal(s.danger.age,age);
  g.setPhoto(false);g.paused=true;observe(g,300);
  assert.equal(s.danger.age,age);
  g.paused=false;observe(g,2);assert.ok(s.danger.age>age);
  g.park={tracking:{kind:'family'}};observe(g,1);
  assert.equal(model.root.parent,null);assert.equal(s.hunt.live,null);
  assert.equal(skyLog(g).drills,0);
  assert.equal(s.begin('cat'),false);assert.equal(s.begin('lift'),false);
  g.park=null;g.encounters={active:true};assert.equal(s.begin('cat'),false);
  g.encounters=null;g.growth={leading:true};assert.equal(s.begin('raptor'),false);
  g.growth=null;assert.ok(s.begin('raptor'));
  g.eco.weather.phase='storm';observe(g,1);
  assert.equal(s.hunt.live,null);assert.equal(skyLog(g).drills,0);
  assert.equal(s.begin('raptor'),false);
  g.eco.weather.phase='clear';g.needs.set('normal');g.needs.v.water=12;
  assert.equal(s.begin('cat'),false);
});

test('Foreign records survive a practice pass and malformed counters are bounded',()=>{
  const g=world('flyingfox'),s=g.sky;
  const future={v:2,history:[9,4],best:9800};
  g.rec().wild={sky:JSON.parse(JSON.stringify(future))};
  assert.ok(s.begin('cat'));observe(g,240);
  assert.equal(skyLog(g).drills,0);
  assert.deepEqual(g.rec().wild.sky,future);
  g.rec().wild.sky={v:1,close:-1,drills:99999999,best:400000,cat:1.8,raptor:'infinite'};
  assert.deepEqual(skyLog(g),{v:1,close:0,drills:9999,cat:0,raptor:0,best:1500});
  s.reset();assert.ok(s.begin('cat'));observe(g,240);
  assert.equal(g.rec().wild.sky.drills,9999);
});

test('A tracked thermal fades after dark even with a river updraft still available',()=>{
  const g=world(),s=g.sky;
  g.clock.set(12);assert.ok(s.begin('lift'));assert.equal(s.target.kind,'thermal');
  g.clock.set(0);observe(g,24);assert.ok(!s.target);assert.match(s.notice.text,/faded/);
  assert.ok(s.begin('lift'));assert.equal(s.target.kind,'river');
});
test('Raptors can make a twilight pass during flying fox survival, even while tracking lift',()=>{
  const g=world('flyingfox'),s=g.sky,a=g.animal;
  g.mode='survival';g.needs.set('normal');g.clock.set(g.clock.sunset+1);
  a.enter('fly');a.pos.set(292,62,252);a.speed=a.F.glide;
  observe(g,930);assert.ok(!s.danger);assert.ok(s.begin('lift'));
  observe(g,135);assert.equal(s.danger.kind,'raptor');assert.ok(!s.target);
});
