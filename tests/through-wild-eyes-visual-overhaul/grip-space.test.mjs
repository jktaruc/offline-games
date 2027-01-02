import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3 as V} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {SolidSpace} from '../../through-wild-eyes-visual-overhaul/js/solid-space.js';
import {GripSpace} from '../../through-wild-eyes-visual-overhaul/js/grip-space.js';
import {Camp} from '../../through-wild-eyes-visual-overhaul/js/ambient.js';
import {Animal} from '../../through-wild-eyes-visual-overhaul/js/movement.js';
import {game} from './wild-game.mjs';

const bird = x => ({state:'perch', pos:new V(x,0,0), ai:true, species:{id:'cockatoo'}, yaw:0});
const neutral = {x:0,y:0};

test('Live bodies, reserved arrivals and grip offsets are collected without detached or distant actors',()=>{
  const a=bird(0), pip=bird(.21), visitor=bird(.8), resting=bird(1.2);
  const incoming={state:'approach',approachTarget:{kind:'top',pos:new V(4.1,0,0)}};
  const hidden={...bird(1.8),model:{root:{visible:false}}};
  const moving={state:'hang',pos:new V(1.3,0,0),hop:{to:new V(2,0,0)}};
  const mum={source:new V(.32,0,0),grip:{},mother:{root:{visible:true}}};
  const g={animal:a,night:{family:mum},feather:{actor:{actor:pip}},
    flock:{birds:[a,hidden,incoming,{...bird(1.7),parked:true},bird(12)]},
    growth:{actor:resting},park:{visitors:{rows:[{actor:visitor}]}},pair:{members:[{a:moving}]}};
  const space=new GripSpace(g);
  const grips=()=>space.near(a).map(o=>[o.kind,o.pos.x]).sort((a,b)=>a[1]-b[1]);
  assert.deepEqual(grips(),[['top',.21],['bottom',.32],['top',.8],['top',1.2],
    ['bottom',1.3],['bottom',2],['top',4.1]]);
  incoming.state='fly';moving.hop=null;mum.launched=true;visitor.parked=true;
  assert.deepEqual(grips(),[['top',.21],['top',1.2],['bottom',1.3]]);
});

test('Two offsets on a rotated roost have distinct world-space contacts, including before render',()=>{
  const root=new Group(), rigs=[{root:new Group()},{root:new Group()}];
  root.position.set(1,0,0);root.rotation.y=Math.PI/2;
  rigs[0].root.position.x=.13;rigs[1].root.position.x=-.13;
  const g={animal:bird(0),foxLife:{active:true,play:{root,rigs}}};
  const space=new GripSpace(g);
  const points=space.near(g.animal).map(o=>o.pos);
  assert.equal(points.length,2);
  assert.ok(points[0].distanceTo(new V(1,0,-.13))<1e-7);
  assert.ok(points[1].distanceTo(new V(1,0,.13))<1e-7);
  g.foxLife.active=false;
  assert.equal(space.near(g.animal).length,0);
});

test('Only the closest idle observer glances and scripted, reduced motion and cooldown rules win',()=>{
  const a=bird(0),b=bird(1),c=bird(1.5);
  const g={animal:a,flock:{birds:[b,c]},t:1,rig:{reduced:false}};
  const space=new GripSpace(g),hop={to:new V(.45,0,0)};
  space.react(a,hop);g.t+=.5;
  assert.ok(space.glance(b)>.4);
  assert.equal(space.glance(c),0);
  g.t+=.55;assert.equal(space.glance(b),0);
  space.react(a,hop);g.t+=.5;assert.equal(space.glance(b),0);
  g.t+=3;g.story={};space.react(a,hop);g.story=null;g.t+=.5;
  assert.equal(space.glance(b),0);
  g.rig.reduced=true;space.react(a,hop);g.rig.reduced=false;g.t+=.5;
  assert.equal(space.glance(b),0);
  b.socialCue={};space.react(a,hop);g.t+=.5;assert.ok(space.glance(c)>.4);
});

test('Sweeps test the entire flight path, including the opposite motion of an AI flyer',()=>{
  const a=bird(0), other=bird(6);
  a.state=other.state='fly';
  const space=new GripSpace({animal:a,flock:{birds:[other]}});
  assert.ok(space.crosses(a,a.pos,new V(8,0,0)),'both ends of a long step are outside the body');
  assert.ok(!space.crosses(a,a.pos,new V(8,2,0)),'up and clear');
  assert.ok(space.approachesPlayer(other,other.pos,new V(-1,0,0)));
  assert.ok(!space.approachesPlayer(other,other.pos,new V(8,0,0)));
  other.pos.set(.08,0,0);
  assert.ok(!space.crosses(a,a.pos,new V(-.1,0,0)),'can escape a crowded start');
  assert.ok(space.crosses(a,a.pos,new V(.6,0,0)),'cannot escape through the other animal');
  other.parked=true;
  assert.ok(!space.crosses(a,a.pos,new V(.6,0,0)));
});

test('The rival kookaburra blocks both flyers and reserves only its side of the branch',()=>{
  const rival={...bird(1),species:{id:'kookaburra'},model:{root:new Group()}};
  const site={top:rival.pos.clone(),bottom:new V(1,-.1,0)};
  const a={...bird(0),state:'fly',ai:false,contact:'top'};
  const fox={...a,species:{id:'flyingfox'},contact:'bottom'};
  const g={animal:fox,kookas:{list:[]}},space=new GripSpace(g);
  const flyPast=()=>space.crosses(g.animal,new V(0,.14,0),new V(2,.14,0));
  assert.ok(!flyPast());
  g.kookas.rival=rival;
  assert.ok(flyPast());
  assert.ok(!space.occupied(fox,site));
  g.animal=a;
  assert.ok(flyPast());
  assert.ok(space.occupied(a,site));
  rival.state='approach';rival.pos.x=4;
  rival.approachTarget={kind:'top',pos:site.top};
  assert.ok(!flyPast(),'the reserved perch does not block flight');
  assert.ok(space.occupied(a,site));
  assert.ok(space.crosses(a,a.pos,new V(5,0,0)));
  assert.ok(space.near(a).some(row=>row.pos.equals(site.top)));
  rival.model.root.visible=false;
  assert.equal(space.near(a).length,0);
  assert.ok(!space.crosses(a,a.pos,new V(5,0,0)));
});

test('A walker, a dog and an active colony flyer block only their own height and position',()=>{
  const a=bird(0), dog={dpos:new V(.45,0,0),pos:new V(30,0,0)};
  const g={animal:a,life:{people:[{pos:new V(1.6,0,0)}]},
    eco:{humans:{dogs:[dog]}},camp:{active:1,fly:[{on:true,p:new V(0,4,0)}]}};
  const space=new GripSpace(g);
  a.state='ground';
  assert.ok(space.crosses(a,a.pos,new V(.6,0,0)));
  assert.ok(space.occupied(a,dog.dpos));
  a.state='fly';
  assert.ok(!space.crosses(a,new V(0,1,0),new V(1,1,0)));
  assert.ok(space.crosses(a,new V(1,1,0),new V(2,1,0)));
  assert.ok(!space.crosses(a,new V(1,2.3,0),new V(2,2.3,0)));
  assert.ok(space.crosses(a,new V(-1,4,0),new V(1,4,0)));
  g.camp.fly[0].on=false;
  assert.ok(!space.crosses(a,new V(-1,4,0),new V(1,4,0)));
});

test('Landing checks use the distant destination and reserve arrivals without creating solid air',()=>{
  const a=bird(0), other=bird(20), site={top:new V(12,3,0),bottom:new V(12,2.9,0)};
  const g={animal:a,flock:{birds:[other]}},space=new GripSpace(g);
  a.state='fly';a.contact='top';
  other.state='approach';other.approachTarget={pos:site.top,kind:'top'};
  assert.ok(space.occupied(a,site));
  assert.ok(!space.crosses(a,new V(11,3,0),new V(13,3,0)));
  a.contact='bottom';
  assert.ok(!space.occupied(a,site),'different sides of the limb');
  other.approachTarget={pos:site.bottom,kind:'bottom'};
  assert.ok(space.occupied(a,site));
  other.state='hang';other.pos.copy(site.bottom);
  assert.ok(space.occupied(a,site));
  other.pos.x+=.4;assert.ok(!space.occupied(a,site));
});

test('Pip can still share the measured story bough, without allowing a landing on his feet',()=>{
  const a=bird(0), pip=bird(.201), g={animal:a,feather:{actor:{actor:pip}}};
  const space=new GripSpace(g);
  a.state='fly';a.contact='top';
  assert.ok(!space.occupied(a,{top:a.pos}));
  assert.ok(space.occupied(a,{top:pip.pos}));
  assert.ok(!space.approachesPlayer(pip,new V(.6,0,0),pip.pos));
});

for (const [species,yaw] of [['cockatoo',Math.PI/2],['flyingfox',Math.PI/6]]) {
  test(species+' · occupied landings, late arrivals and close head-on flights use the real motors',()=>{
    const g=game(species,'low'),a=g.animal,env=g.env;
    env.center={x:0,z:0};env.radius=2400;env.gripSpace=new GripSpace(g);
    g.placeAtStart(a);
    const site=a.site;
    const other=new Animal(a.species,env,{ai:true,detail:.5});
    g.neighbours={members:[{a:other}]};
    for (const b of g.flock.birds) b.parked=true;
    a.enter('fly');
    a.yaw=yaw;
    a.pos.copy(site[a.contact]).add(new V(Math.sin(yaw)*3,a.contact==='top'?.2:-.2,Math.cos(yaw)*3));
    other.placeOnSite(site);
    assert.notEqual(a.target()?.id,site.id);
    assert.ok(!a.act('perchAt',{site}),'a stale HUD selection must be rejected');
    other.parked=true;
    assert.equal(a.target()?.id,site.id);
    assert.ok(a.act('land'));
    a.update(1/30,neutral,{assist:true});
    other.parked=false;
    for(let i=0;i<150 && a.state==='approach';i++)a.update(1/30,neutral,{assist:true});
    assert.equal(a.state,'fly','a newly occupied destination interrupts the approach');
    assert.ok(a.pos.distanceTo(other.pos)>.16);
    for(const pilot of [a,other]) {
      pilot.enter('fly');
      pilot.pos.set(301,80,pilot===a?245:244);
      pilot.yaw=pilot===a?0:Math.PI;
      pilot.pitch=pilot.roll=pilot.vy=pilot.boost=0;
      pilot.speed=pilot.F.cruise;
    }
    for(let frame=0;frame<10;frame++) {
      for(const pilot of [a,other]) {
        pilot.update(1/30,neutral,{assist:true});
        assert.ok(a.pos.distanceTo(other.pos)>.2,'either pilot can move first without passing through');
      }
    }
  });
}

for (const [preset,from,to] of [['low',104132,104129],['high',104128,104130]]) {
  test(preset+' · a flock member on the preferred hop target owns that grip until departure',()=>{
    const g=game('cockatoo',preset),a=g.animal,other=g.flock.birds[0];
    const site=id=>g.branches.site(Math.floor(id/64),id%64);
    a.placeOnSite(site(from));other.placeOnSite(site(to));
    g.flock.birds[1].parked=true;
    g.env.gripSpace=new GripSpace(g);
    assert.equal(a.actions().some(o=>o.id==='clamber'),preset==='high');
    if (a.act('clamber')) {
      assert.notEqual(a.hop.site.id,to);
      for (let i=0;i<30&&a.hop;i++) a.branch.update(a,1/30,neutral,g.env);
      assert.ok(!a.hop && a.pos.distanceTo(other.pos)>.27);
    }
    a.placeOnSite(site(from));
    other.state='fly';
    assert.ok(a.act('clamber'));
    assert.equal(a.hop.site.id,to);
  });

  test(preset+' · colony sidling and crossings respect sleepers as they depart and return',()=>{
    const g=game('flyingfox',preset),a=g.animal;
    g.camp=new Camp(g.env,g.scene,preset==='low'?160:700);
    g.placeAtStart(a);
    const start=a.site, detail=g.camp.detail, space=g.env.gripSpace=new GripSpace(g);
    const index=preset==='low'?11:361;
    const pos=detail.sleeper(index,new V());
    const nearby=()=>space.near(a).some(o=>o.pos.equals(pos));
    detail.update(a.pos,g.camp.N,0);
    assert.ok(nearby());
    detail.reserve(null,new Set([index]));assert.ok(!nearby());
    detail.reserve();assert.ok(nearby());
    detail.update(a.pos,0,0);assert.ok(!nearby());
    detail.update(a.pos,g.camp.N,0);assert.ok(nearby());
    for(let i=0;i<30;i++)a.branch.update(a,1/30,{x:1,y:0},g.env);
    assert.ok(a.pos.distanceTo(pos)>=.2);
    a.placeOnSite(start);
    assert.ok(a.act('clamber'));
    if(preset==='low')assert.notEqual(a.hop.site.id,48963,'the previous path crosses sleeper 74');
    for(let i=0;i<40&&a.hop;i++) {
      a.branch.update(a,1/30,neutral,g.env);
      for(const other of space.near(a))assert.ok(a.pos.distanceTo(other.pos)>=.2);
    }
    assert.ok(!a.hop && a.site.id!==start.id);
  });
}

for(const quality of ['low','high']){
  test(quality+' · the nursery leaves an opening climb clear with the full colony present',async()=>{
    const {FoxLife}=await import('../../through-wild-eyes-visual-overhaul/js/fox-life.js');
    const g=game('flyingfox',quality),a=g.animal;
    g.presetName=quality;
    g.clock.h=g.clock.sunset+.21;
    g.camp=new Camp(g.env,g.scene,quality==='low'?160:700);
    g.placeAtStart(a);
    g.env.gripSpace=new GripSpace(g);
    g.env.solidSpace=new SolidSpace(g.W,g.branches);
    g.foxLife=new FoxLife(g);
    g.foxLife.update(1/30);
    assert.ok(g.foxLife.nest?.root.visible);
    const family=g.foxLife.nest.root.position.clone();
    assert.ok(a.act('clamber'),'the mother and pup must not block the last open crossing');
    for(let i=0;i<42&&a.hop;i++){
      a.branch.update(a,1/30,neutral,g.env);
      assert.ok(a.pos.distanceTo(family)>.2);
    }
    assert.ok(a.events.includes('clambered'));
    assert.ok(g.foxLife.nest.root.position.equals(family));
  });
}
