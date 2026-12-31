import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './wild-fixture.mjs';
import {PerspectiveCamera,Vector3,Matrix4} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {WildInstincts} from '../../through-wild-eyes-visual-overhaul/js/wild-instincts.js';
import {usableFood,distance} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';

const seek=(g,kind)=>g.res.nodes.find(n=>n.kind===kind && usableFood(g,n));
function world(sp) {
  const g=fixture(sp);
  g.env.center={x:130,z:80};g.env.radius=1100;
  g.rec(); // Opening a playable animal creates its baseline species record.
  g.instincts=new WildInstincts(g);
  g.presetName='low';
  g.camera=new PerspectiveCamera();
  g.camera.position.copy(g.animal.pos);
  return g;
}
function frames(x,n){
  for(let i=0;i<n;i++)x.update(1/30);
}
function motes(x) {
  const mesh=x.plume.mesh,m=new Matrix4();
  return Array.from({length:mesh.count},(_,i)=>{
    mesh.getMatrixAt(i,m);
    assert.ok(m.elements.every(Number.isFinite));
    return new Vector3().setFromMatrixPosition(m);
  });
}

test('Sniff follows the wind to an open flowering gum and reuses one low-preset draw batch',()=>{
  const g=world('flyingfox'),x=g.instincts,n=seek(g,'blossom');
  g.res.nodes=[n];
  const {animal:a}=g;
  a.pos.set(n.x+50,n.y+n.r,n.z);a.yaw=0;
  const amount=n.uses,entry=JSON.stringify(g.save),children=g.scene.children.length;
  g.env.wind.set(2,0,0);
  assert.equal(x.sense().kind,'scent');
  assert.match(x.cue().text,/upwind/);
  assert.ok(x.ear()<-.7);
  x.draw();
  assert.equal(g.scene.children.length,children+1);
  const first=motes(x);
  assert.equal(first.length,54);
  assert.ok(first.some(p=>p.x>n.x+68) && first.every(p=>p.x>n.x-5));
  frames(x,20);x.draw();
  const next=motes(x);
  assert.ok(next.some((p,i)=>p.distanceTo(first[i])>.5));
  g.env.wind.set(-2,0,0);
  x.sense();x.draw();
  assert.doesNotMatch(x.cue().text,/upwind/);
  assert.ok(motes(x).every(p=>p.x<n.x+5));
  g.save.settings.reduced=true;
  x.draw();const still=motes(x);
  frames(x,30);x.draw();
  assert.deepEqual(motes(x),still);
  g.save.settings.reduced=false;
  assert.equal(g.scene.children.length,children+1);
  assert.equal(n.uses,amount);
  assert.equal(JSON.stringify(g.save),entry);
  g.eco.closed.add(n.tree);
  x.update(1/30);x.draw();
  assert.equal(x.cue(),null);assert.ok(!x.plume.mesh.visible);
  g.eco.closed.clear();
  x.sense();n.dormant=true;x.update(1/30);
  assert.equal(x.cue(),null);
  n.dormant=false;x.sense();n.uses=0;x.update(1/30);
  assert.equal(x.cue(),null);
});

test('Wind direction changes active scent ranking. A passive whiff must intersect the plume',()=>{
  const g=world('flyingfox'),x=g.instincts,n=seek(g,'blossom');
  const other=g.res.nodes.find(m=>m!==n && m.kind==='blossom' && distance(m,n)<430 && usableFood(g,m));
  assert.ok(other);
  g.res.nodes=[n,other];
  const p=g.animal.pos;
  p.set((n.x+other.x)/2,n.y,(n.z+other.z)/2);
  g.env.wind.set(other.x-n.x,0,other.z-n.z).setLength(3);
  x.sense();assert.equal(x.node,n);
  g.env.wind.negate();
  x.sense();assert.equal(x.node,other);
  x.reset();
  g.res.nodes=[n];g.env.wind.set(2,0,0);
  p.set(n.x-40,n.y+n.r,n.z);frames(x,14);assert.equal(x.cue(),null);
  p.x=n.x+40;p.z+=30;frames(x,14);assert.equal(x.cue(),null);
  p.z=n.z;p.y+=80;frames(x,14);assert.equal(x.cue(),null);
  p.y=n.y+n.r;frames(x,14);
  assert.equal(x.cue().kind,'scent');
  assert.equal(x.node,n);
  x.reset();g.env.wind.setScalar(0);
  frames(x,14);assert.equal(x.cue(),null);
  assert.match(x.sense().text,/still air/);x.draw();
  const near=motes(x);assert.ok(near.every(p=>distance(p,n)<12));
});

test('The nearest lookout starts a timed crest relay without turning the player or forcing takeoff',()=>{
  const g=world('cockatoo'),x=g.instincts,[a,b]=g.flock.birds;
  const pos=g.animal.pos.clone(),yaw=g.animal.yaw;
  a.placeOnGround(pos.x+10,pos.z,0);b.placeOnGround(pos.x-12,pos.z,0);
  const dog={kind:'dog',x:pos.x+34,z:pos.z,y:pos.y-5,r:18};
  const calls=[];g.voices.screech=(pan,volume)=>calls.push({pan,volume});
  g.eco.threats.push(dog);frames(x,7);
  assert.equal(x.cue().kind,'alarm');
  assert.equal(x.cue().point.x,dog.x);
  assert.equal(x.relay.length,2);
  assert.ok(a.crestAlarm>.7 && a.call>.5 && a.gaze<0);
  assert.ok(!b.crestAlarm && !b.call);
  assert.equal(calls.length,1);assert.ok(Math.abs(calls[0].pan)<=1);
  assert.ok(x.crest()>.7);
  frames(x,14);
  assert.ok(b.crestAlarm>.7 && b.call>.5);
  assert.equal(a.state,'ground');assert.equal(b.state,'ground');
  assert.equal(g.animal.yaw,yaw);assert.deepEqual(g.animal.pos,pos);
  assert.equal(g.flock.mode,'wander');
  frames(x,70);
  assert.equal(a.crestAlarm,0);assert.equal(b.crestAlarm,0);
  assert.equal(x.relay.length,0);assert.equal(calls.length,1);
  x.reset();
  a.parked=b.parked=true;
  frames(x,10);assert.equal(x.cue(),null);
});

test('Look finds a reachable feeding flock in view, excludes disturbed lawns and respects reduced motion',()=>{
  const g=world('cockatoo'),x=g.instincts,n=seek(g,'lawn');
  const [b,other]=g.flock.birds;
  other.parked=true;
  g.res.nodes=[n];g.animal.pos.set(n.x,n.y+9,n.z+35);g.animal.yaw=0;
  b.placeOnGround(n.x,n.z,0);b.brain.foraging=true;
  assert.equal(x.sense().text,'Flock feeding');
  g.animal.yaw=Math.PI;
  assert.notEqual(x.sense().kind,'food');
  g.animal.yaw=0;g.save.settings.reduced=true;
  g.eco.threats.push({kind:'dog',x:n.x+14,y:n.y,z:n.z,r:14});
  assert.equal(x.sense().kind,'alarm');frames(x,6);
  assert.ok(x.crest()<.6 && b.crestAlarm<.6);
  assert.notEqual(x.sense().kind,'food');
  g.eco.threats=[];n.uses=0;
  assert.notEqual(x.sense().kind,'food');
});

for(const sp of ['cockatoo','flyingfox'])test(sp+' reacts to an actual visitor taking flight or calling, with no cues in guided modes',()=>{
  const g=world(sp),x=g.instincts,p=g.animal.pos;
  const actor={state:'perch',pos:p.clone().add(new Vector3(62,0,0)),call:0};
  g.park={visitors:{nearby:()=>[{name:'Reed',actor}]}};
  g.env.wind.setScalar(0);g.animal.yaw=0;
  x.update(.03);assert.equal(x.cue(),null);
  actor.state='fly';frames(x,10);assert.equal(x.cue().kind,'movement');
  assert.equal(x.cue().text,'Reed in flight');
  x.reset();actor.call=.85;
  g.mode='survival';x.update(.03);assert.equal(x.cue().kind,'call');
  assert.ok(sp==='cockatoo'?x.crest()>.4:x.ear()>.5);
  const controls=[{mode:'life'},{mode:'story'},{mode:'lab'},{mode:'daily'},{photo:true},{bench:true},
    {blackout:true},{autopilot:{on:true}},{pair:{company:{rescue:{}}}}];
  for(const overrides of controls){
    const previous={};
    for(const k in overrides)previous[k]=g[k];
    Object.assign(g,overrides);
    x.update(.03);assert.equal(x.cue(),null);assert.equal(x.sense(),null);assert.equal(x.crest(),0);assert.equal(x.ear(),0);
    Object.assign(g,previous);
  }
  assert.equal(x.cue(),null);
});

test('Nearby barks elicit a directional listening cue, idle dogs and distant chases stay quiet',()=>{
  const g=world('flyingfox'),x=g.instincts;
  g.animal.yaw=0;
  const dog={dpos:g.animal.pos.clone().add(new Vector3(31,0,0)),bark:.7};
  g.eco.humans.dogs=[dog];frames(x,12);
  assert.equal(x.cue(),null);
  dog.chase={};dog.dpos.x+=100;frames(x,12);
  assert.equal(x.cue(),null);
  dog.dpos.x-=100;dog.bark=.42;frames(x,12);
  assert.equal(x.cue(),null);
  dog.bark=.84;frames(x,12);
  assert.equal(x.cue().text,'Dog barking');
  assert.ok(x.ear()>.5);
  frames(x,110);assert.equal(x.cue(),null);
});

test('Intentional family visits keep food cues out of the greeting and restore Sniff on departure',()=>{
  const g=world('flyingfox'),x=g.instincts,n=seek(g,'blossom');
  g.res.nodes=[n];
  g.animal.pos.set(n.x+24,n.y+n.r,n.z);g.animal.yaw=0;
  g.env.wind.set(2,0,0);
  const guest={name:'Sunny',pos:g.animal.pos.clone().add(new Vector3(-2,0,0))};
  g.park={tracking:{kind:'family'},close:null};
  x.sense();x.draw();assert.equal(x.cue().kind,'scent');
  g.park.close=guest;
  frames(x,2);x.draw();assert.equal(x.cue(),null);assert.ok(!x.plume.mesh.visible);
  assert.equal(x.sense().text,'Sunny nearby');assert.ok(x.ear()<-.6);
  frames(x,600);assert.equal(x.cue(),null);
  g.park.tracking=null;
  assert.equal(x.sense().kind,'scent');
});
