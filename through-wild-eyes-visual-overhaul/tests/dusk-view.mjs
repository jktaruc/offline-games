import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { CameraRig } from '../js/camera.js';
import { dressCrossing } from '../js/riverfront.js';

test('The O’Connell Street surfacing clears both sloping carriageways without changing collision decks',()=>{
  const decks=[
    {ax:545.69,az:92.18,bx:523.71,bz:181.18,yA:8.64,yB:7.87,w:12},
    {ax:514.70,az:178.39,bx:536.95,bz:90.27,yA:7.76,yB:8.43,w:12}
  ];
  const before=JSON.stringify(decks), baked=new T.Group();
  dressCrossing({decks},4.45,baked);
  baked.updateMatrixWorld(true);
  const surface=baked.children[0];
  for(const d of decks) for(const u of [.03,.5,.97]){
    const at=new T.Vector3(d.ax+(d.bx-d.ax)*u,30,d.az+(d.bz-d.az)*u);
    const ray=new T.Raycaster(at,new T.Vector3(0,-1,0));
    const top=ray.intersectObject(surface)[0].point.y;
    const gap=top-(d.yA+(d.yB-d.yA)*u+.125);
    assert.ok(gap>.06 && gap<.4);
  }
  assert.equal(JSON.stringify(decks),before);
});

test('Blossom feeding frames a side view while hanging and yields to manual controls',()=>{
  const cam=new T.PerspectiveCamera(60,844/390,.045,100);
  const env={roofAt:()=>-Infinity,H:()=>0,floor:()=>0,overWater:()=>false,branches:{treesNear:()=>[]}};
  const rig=new CameraRig(cam,env);
  const a={state:'hang',species:{id:'flyingfox',camera:{near:1,dist:2.3,height:.5,fov:60}},
    pos:new T.Vector3(0,10,0),yaw:0,feedT:2,model:{foodKind:'blossom'}};
  const input={lookX:0,lookY:0,zoom:1};
  function tick(){for(let i=0;i<60;i++)rig.update(1/30,a,input)}
  tick();
  assert.ok(rig.seatAngle>.97 && cam.fov<36);
  assert.equal(rig.zoom,1);
  rig.update(1/30,a,{...input,looking:true,lookX:12});
  const offset=rig.yawOff;
  tick();
  assert.equal(rig.yawOff,offset);
  assert.ok(cam.fov>59);
  rig.manualView=false;
  rig.reduced=true;
  tick();
  assert.equal(rig.nectarView,0);
  assert.ok(cam.fov>59);
});

test('The flowering twig meets the mouth and stays attached to the moving grip',async()=>{
  const {nectarBranch}=await import('../js/dusk.js');
  const scene=new T.Scene(),root=new T.Group(),head=new T.Group(),brush=new T.Group();
  scene.add(root);root.add(head);head.add(brush);
  brush.name='Food · blossom';
  const model={root,head,foodKind:'blossom'};
  const g={scene,dusk:{},animal:{model,feedT:2,state:'hang'},rig:{mode:'third'}};
  let first;
  for(const u of [.15,.25,.44]) {
    root.position.set(324,16+u,-277);
    root.rotation.y=1+u;
    head.position.set(.011,-.29-u*.03,.13);
    brush.position.set(.008,.005,.012);
    nectarBranch(g);
    const twig=g.nectarTwig;
    first ||= twig;
    assert.equal(twig,first);
    const grip=twig.localToWorld(new T.Vector3(.13,.34,0));
    assert.ok(grip.distanceTo(root.position)<.00001);
    assert.ok(twig.getWorldPosition(new T.Vector3()).distanceTo(brush.getWorldPosition(new T.Vector3()))<.00001);
  }
  g.rig.mode='first';nectarBranch(g);assert.ok(!first.visible);
  g.rig.mode='third';nectarBranch(g);assert.ok(first.visible);
  g.dusk=null;nectarBranch(g);assert.ok(!first.visible);
});
