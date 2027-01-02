import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Animal} from '../js/movement.js';
import {createStadium} from '../js/stadium.js';
import {SPECIES} from '../js/species.js';
import {clearance,constrainNorth,steerNorth,victoriaZ} from '../js/north-edge.js';

const dt = 1/30;
const neutral = {x:0,y:0};
function flight(id,roofAt = () => -Infinity) {
  const env = {
    center:{x:130,z:80},radius:1100,wind:{x:0,z:0},waterLevel:-10,
    overWater:()=>false,roofAt,floor:(...p)=>Math.max(0,roofAt(...p)),
    branches:{treesNear:()=>[]},col:{resolve:()=>{}}
  };
  const a = new Animal(SPECIES[id],env,{model:{}});
  a.state='fly';a.speed=a.F.cruise;a.pos.set(0,5,.01);
  return a;
}

test('The near kerb is the limit on bends, on foot, on approach and at altitude',()=>{
  for(const x of [640,729,820,915,1055,1200]) {
    const p={x,z:victoriaZ(x)+4};
    assert.ok(constrainNorth(p));
    assert.ok(p.z>victoriaZ(x)+8.4);
    assert.ok(!constrainNorth(p));
    for(const state of ['ground','approach','fly']){
      const a=flight('cockatoo');
      a.pos.set(x,state==='ground'?0:83,victoriaZ(x)+4);
      a.state=state;
      steerNorth(a,dt);
      assert.ok(clearance(a.pos.x,a.pos.z)>=0);
      assert.equal(a.state,state==='ground'?'ground':'fly');
      assert.equal(a.pos.y,state==='ground'?0:83);
    }
  }
  const west=flight('flyingfox');
  west.pos.set(608,85,-194);
  steerNorth(west,dt);
  assert.equal(west.yaw,0,'leave the western roost route open');
});

for (const id of ['flyingfox','cockatoo']) {
  test(id+' · bank away from a tall facade once, without a camera snap or lift to the roof',()=>{
    const a=flight(id,(_,z)=>z<0?45:1);
    for (let i=0;i<30;i++) {
      const yaw=a.yaw;
      a.update(dt,neutral,{assist:false,meters:true});
      assert.ok(Math.abs(a.yaw-yaw)<.23);
      assert.ok(a.pos.z>=0 && a.pos.y<=5.1);
    }
    assert.equal(a.events.filter(e=>e==='bump').length,1);
    assert.ok(a.pos.z>.5);
  });
  test(id+' · assistance samples a wall once per frame and picks an attainable landing',()=>{
    const a=flight(id,(_,z)=>z<0?45:-Infinity);
    a.pos.z=1;
    a.update(dt,neutral,{assist:true});
    assert.ok(a.pos.y>5 && a.pos.y<=5+6*dt);
    assert.equal(a.groundSite().y,0);
  });
  test(id+' · passes underneath the stadium roof on climb, touchdown and walking',()=>{
    const a=flight(id,(_x,_z,y=Infinity)=>y>=5?11:-Infinity);
    a.pos.y=4.999;a.vy=3;
    a.update(dt,{x:0,y:1,flap:true},{assist:true});
    assert.ok(a.pos.y<5 && a.pos.z<0);
    a.pos.y=.2;
    a.enter('ground');
    assert.equal(a.pos.y,0);
    a.placeOnGround(a.pos.x,a.pos.z,a.yaw,a.pos.y);
    a.update(dt,{x:0,y:1},{});
    assert.equal(a.pos.y,0);
    assert.ok(a.walk>0);
  });
}


test('The stadium apron descends in four steps before meeting the terrain',()=>{
  const {ground}=createStadium({H:(_x,z)=>z<-185 ? 4 : 0,low:true});
  const east=r=>ground(466.6+(42+r)*4/Math.sqrt(17),-156.5+(42+r)/Math.sqrt(17));
  for(const r of [46.4,47.95,49.5])assert.ok(Math.abs(east(r)-east(r+1.55)-.22)<.02);
  assert.ok(east(51.05)>east(54) && east(54)>east(57));
  assert.equal(east(59),undefined);
});
