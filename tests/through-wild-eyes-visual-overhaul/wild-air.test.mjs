import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './wild-game.mjs';
import {sampleAir,findLift} from '../../through-wild-eyes-visual-overhaul/js/wild-air.js';

const dt=1/30;
const glide={x:0,y:0,flap:false,analog:true};
const options={assist:true,meters:true};
const clamp=x=>Math.max(-1,Math.min(1,x));
const gap=(a,p)=>Math.hypot(a.pos.x-p.x,a.pos.z-p.z);

function start(sp) {
  const g=game(sp);
  g.started=true;
  g.env.center={x:130,z:80};
  g.env.radius=1100;
  g.env.wind.set(.92,0,-.38);
  g.clock.set(sp==='flyingfox'?g.clock.sunset+.3:8);
  g.placeAtStart(g.animal);
  return g;
}
function step(g,input=glide) {
  const a=g.animal;
  a.wildAir=sampleAir(g,dt);
  a.update(dt,input,options);
  return a.wildAir;
}

for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · from the usual branch, catch a current, glide up and spend less energy',()=>{
    const g=start(sp),a=g.animal;
    const target=findLift(g);
    assert.equal(target.kind,sp==='cockatoo'?'thermal':'river');
    assert.ok(gap(a,target)<80 && target.r>=25);
    const branch=a.site;
    assert.ok(a.act('takeoff'));
    for(let i=0;i<12/dt && gap(a,target)>11;i++) {
      const diff=Math.atan2(a.pos.x-target.x,a.pos.z-target.z)-a.yaw;
      const x=clamp(-1.35*Math.atan2(Math.sin(diff),Math.cos(diff))+.75*a.roll);
      const y=Math.max(-.4,clamp((target.y-a.pos.y)*.3-.16*a.vy));
      step(g,{x,y,flap:true,analog:true});
    }
    assert.ok(gap(a,target)<=11);
    const startY=a.pos.y,startEnergy=a.energy;
    for(let i=0;i<72;i++) {
      const air=step(g);
      assert.ok(air.lift>a.F.sink && !a.flapping);
    }
    assert.ok(a.pos.y-startY>2.5);
    assert.ok(a.speed>=a.F.min && a.vy<0,'the current lifts a descending glide without changing airspeed to pay for a zoom');
    assert.ok(a.energy<startEnergy && startEnergy-a.energy<.55*72*dt*a.F.cost.glide);
    // Maximum weather must not push an assisted landing off its exact grip.
    assert.ok(a.act('perchAt',{site:branch}));
    g.env.wind.set(9,0,3);
    for(let i=0;i<35/dt && a.state==='approach';i++)step(g);
    assert.equal(a.state,sp==='cockatoo'?'perch':'hang');
    assert.equal(a.pos.distanceTo(branch[a.contact]),0);
  });

  test(sp+' · height, weather and day change lift, diving retains authority',()=>{
    const g=start(sp),a=g.animal;
    g.mode='survival';
    const p=findLift(g);
    a.pos.copy(p);
    const max=sampleAir(g,dt).lift;
    assert.ok(max>a.F.sink);
    a.pos.y=p.y+55;
    assert.equal(sampleAir(g,dt).lift,0);
    a.pos.y=p.y-16;
    assert.equal(sampleAir(g,dt).lift,0);
    a.pos.copy(p);
    g.clock.set(sp==='cockatoo'?0:13);
    assert.ok(sampleAir(g,dt).lift<max);
    g.eco.weather.storm=.95;
    assert.equal(findLift(g),null);
    assert.ok(sampleAir(g,dt).lift<a.F.sink);
    g.eco.weather.storm=0;
    g.clock.set(sp==='cockatoo'?13:0);
    a.state='fly';a.speed=a.F.glide;a.vy=-a.F.sink;
    const energy=a.energy;
    for(let i=0;i<30;i++)step(g,{...glide,descend:true});
    assert.ok(a.pos.y<p.y-2);
    assert.ok(Math.abs(energy-a.energy-a.F.cost.glide)<1e-8,'a dive is charged at ordinary glide cost');
  });
}

test('Wind blows towards the animal’s right, then becomes a tailwind after turning east',()=>{
  const g=start('cockatoo'),a=g.animal,p=findLift(g);
  g.env.wind.set(4,0,0);
  a.pos.copy(p);a.yaw=0;a.pos.y+=15;
  const flow=sampleAir(g,dt);
  assert.equal(flow.cross,flow.windX);
  assert.ok(flow.cross>3 && Math.abs(flow.tail)<1e-8);
  const x=a.pos.x;
  a.state='fly';a.speed=a.F.glide;
  step(g);
  assert.ok(Math.abs(a.pos.x-x-dt*flow.cross)<1e-8);
  a.yaw=-Math.PI/2;
  assert.equal(flow,sampleAir(g,dt));
  assert.ok(Math.abs(flow.cross)<1e-8 && flow.tail>3);
  // Storm drift stays below the species' glide speed.
  g.env.wind.set(40,0,0);
  assert.ok(sampleAir(g,dt).tail<a.F.glide*.6);
  assert.equal(g.env.wind.x,40,'the world wind and other actors are untouched');
});

test('The lee of a tree shelters the player more than the windward side or open sky',()=>{
  const g=start('flyingfox'),a=g.animal;
  const tree={x:412,z:-508,y:4.45,t:0,s:1};
  g.env.trees=[tree];g.env.branches.treesNear=()=>[0];g.env.wind.set(3,0,0);
  a.pos.set(tree.x+10,tree.y+15,tree.z);
  const lee=sampleAir(g,dt);
  assert.ok(lee.shelter>.6 && lee.windX<1.2);
  a.pos.x-=20;
  const open=sampleAir(g,dt);
  assert.ok(open.shelter<.1 && open.windX>2);
  a.pos.set(tree.x,tree.y+33,tree.z);
  assert.equal(sampleAir(g,dt).shelter,0);
});

test('Only active manual flyers receive a flow sample, and the guide can still locate lift while paused',()=>{
  const g=start('cockatoo');
  const before=JSON.stringify(g.save);
  for(const mode of ['story','tour','discovery','career','daily','journey','life','sandbox','lab','river']) {
    g.mode=mode;assert.equal(sampleAir(g,dt),null);assert.equal(findLift(g),null);
  }
  g.mode='free';
  g.paused=true;
  assert.ok(findLift(g));assert.equal(sampleAir(g,dt),null);
  g.paused=false;
  for(const [obj,key] of [[g,'photo'],[g,'blackout'],[g,'bench'],[g.autopilot,'on'],[g.animal,'ai']]){
    obj[key]=true;assert.equal(sampleAir(g,dt),null);obj[key]=false;
  }
  assert.deepEqual(JSON.stringify(g.save),before);
  g.animal={species:{id:'ibis'}};
  assert.equal(sampleAir(g,dt),null);assert.equal(findLift(g),null);
});
