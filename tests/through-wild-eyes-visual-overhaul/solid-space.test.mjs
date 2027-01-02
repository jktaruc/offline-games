import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {Animal} from '../../through-wild-eyes-visual-overhaul/js/movement.js';
import {SPECIES} from '../../through-wild-eyes-visual-overhaul/js/species.js';
import {SolidSpace} from '../../through-wild-eyes-visual-overhaul/js/solid-space.js';

const prism={poly:[[-2,-.015],[2,-.015],[2,.015],[-2,.015]],top:6,bottom:1};
function space(shape=prism) {
  return new SolidSpace({data:{F:{}},airColliders:[shape]});
}
test('Thin faces, corners, gaps and ends of overhead slabs use the whole path',()=>{
  const s=space();
  const hit=(a,b)=>s.crosses(new V(...a),new V(...b));
  assert.ok(hit([0,2,1],[0,2,-1]));
  assert.ok(hit([0,2,-1],[0,2,1]));
  assert.ok(hit([2.1,2,-1],[2.1,2,1]));
  assert.ok(!hit([2.14,2,-1],[2.14,2,1]));
  assert.ok(!hit([0,6,1],[0,6,-1]));
  assert.ok(!hit([0,.7,1],[0,.7,-1]));
  assert.ok(hit([0,8,0],[0,.7,0]));
  assert.ok(hit([0,.7,0],[0,8,0]));
  assert.ok(!hit([0,.7,0],[0,.7,1]));
  assert.ok(!hit([0,2,.10],[0,2,.3]));
  assert.ok(hit([0,2,.10],[0,2,-.3]));
  assert.ok(!hit([0,2,0],[0,2,.4]),'exit a legacy position');
  assert.ok(!hit([0,8,1],[0,5,-1]),'clear face before descending');
});
test('Concave building returns keep a courtyard open across a cell boundary',()=>{
  const s=space({poly:[[-19,0],[-15,0],[-15,3],[-16,3],[-16,1],[-19,1]],top:9});
  assert.ok(!s.crosses(new V(-18,1,5),new V(-18,1,2)));
  assert.ok(s.crosses(new V(-18,1,2),new V(-14,1,2)));
});

for(const id of ['flyingfox','cockatoo']) {
  const make=()=>{
    const env={solidSpace:space({...prism,bottom:0}), center:{x:0,z:0},wind:{x:0,z:0},
      branches:{treesNear:()=>[]},waterLevel:-3,overWater:()=>false,col:{resolve:()=>{}},
      roofAt:()=>-Infinity, floor:()=>0,radius:200};
    const a=new Animal(SPECIES[id],env,{model:{}});
    a.state='fly';a.pos.set(0,2,.19);a.speed=15;
    return a;
  };
  test(id+' · a rail between frames deflects flight, blocks walking and interrupts a landing',()=>{
    const a=make(),input={x:0,y:0};
    a.update(1/30,input,{assist:false});
    assert.ok(a.events.includes('bump'));
    assert.ok(a.pos.z>.13);
    a.placeOnGround(0,.19,0);
    for(let i=0;i<25;i++) a.update(1/30,{x:0,y:1},{});
    assert.ok(a.pos.z>.13);
    const b=make();
    b.pos.z=1;
    assert.ok(b.act('landAt',{pos:new V(0,0,-1)}));
    for(let i=0;i<100 && b.state==='approach';i++) b.update(1/30,input,{});
    assert.equal(b.state,'fly');
    assert.ok(b.pos.z>.12);
    assert.equal(b.approach,null);
  });
}
