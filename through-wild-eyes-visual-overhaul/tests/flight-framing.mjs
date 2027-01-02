import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {CameraRig} from '../js/camera.js';
import {SPECIES} from '../js/species.js';
import {LeafFX,WaterFX} from '../js/waterfx.js';

const dt=1/60, input={lookX:0,lookY:0,zoom:1};
function chase(id) {
  const env={H:()=>0,roofAt:()=>-Infinity,overWater:()=>false,branches:{treesNear:()=>[]}};
  env.floor=(x,z,y)=>Math.max(0,env.roofAt(x,z,y));
  const rig=new CameraRig(new T.PerspectiveCamera(65,.48,.045,1000),env);
  const a={species:SPECIES[id],state:'fly',speed:12,pos:new T.Vector3(0,6,0),yaw:0,pitch:0,roll:0};
  const step=()=>rig.update(dt,a,input);
  step();
  return {env,rig,a,step};
}

for(const id of ['cockatoo','flyingfox']) {
  test(id+' · a moving aerial descent settles without a jump, even at wide zoom',()=>{
    const {rig,a,step}=chase(id);
    rig.zoom=3;
    rig.set('aerial');
    step();
    rig.set('third');
    let r=rig.pos.distanceTo(rig.look);
    for(let i=0;i<25;i++) {
      a.pos.z-=a.speed*dt;
      step();
      const next=rig.pos.distanceTo(rig.look);
      if(i>=23)assert.ok(Math.abs(next-r)<.16);
      r=next;
    }
    assert.equal(rig.zoom,3);
  });
  test(id+' · opposite photo orbit comes back around the wings',()=>{
    const {rig,step}=chase(id);
    rig.set('photo');
    rig.yawOff=Math.PI;
    for(let i=0;i<30;i++)step();
    rig.set('third');
    for(let i=0;i<30;i++) {
      step();
      assert.ok(rig.pos.distanceTo(rig.look)>1.4);
    }
  });
  test(id+' · an adjacent tall wall never pulls the lens onto its roof',()=>{
    const {env,rig,step}=chase(id);
    env.roofAt=(x,z)=>z>.64?40:-Infinity;
    rig.zoom=4;
    step();
    assert.ok(rig.pos.z>.3 && rig.pos.z<.64);
    assert.ok(rig.pos.y<8);
    assert.equal(rig.zoom,4);
  });
}

test('Descending spray and leaves taper before contact without extra meshes',()=>{
  const scene=new T.Scene(),water=new WaterFX(scene,0),leaves=new LeafFX(scene,1);
  water.splash(0,0,1);
  water.dl[0].v.set(0,-1,0);
  leaves.burst(new T.Vector3(),1,0);
  leaves.L[0].p.y=.04;
  leaves.L[0].v.y=-.5;
  leaves.update(.01);water.update(.01);
  const matrix=new T.Matrix4();
  for(const mesh of [water.spray,leaves.mesh]){
    mesh.getMatrixAt(0,matrix);
    assert.ok(matrix.getMaxScaleOnAxis()>0 && matrix.getMaxScaleOnAxis()<.5);
  }
  assert.equal(scene.children.length,3);
});

for(const id of ['cockatoo','flyingfox']) {
  test(id+' · the first portrait protects both grips, then releases the second sightline',()=>{
    const {rig,a,env,step}=chase(id);
    const pairView={value:new T.Vector4(0,0,0,0)};
    env.branches.W={vegetation:{flow:{barkView:{value:new T.Vector2()},pairView}}};
    rig.pos=null;
    a.state=id==='cockatoo'?'perch':'hang';
    a.featherPair=id==='cockatoo';a.nightPair=!a.featherPair;
    a.familyView=a.pos.clone().add(new T.Vector3(.26,0,0));
    step();
    assert.equal(rig.sharing,1);
    assert.equal(rig.look.x,.13);
    assert.deepEqual(pairView.value.toArray(),[.13,0,0,.13]);
    a.familyView=null;a.featherPair=a.nightPair=false;
    step();
    assert.equal(pairView.value.w,0);
  });
}
