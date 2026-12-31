import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {CameraRig} from '../../through-wild-eyes-visual-overhaul/js/camera.js';
import {SPECIES} from '../../through-wild-eyes-visual-overhaul/js/species.js';
import {cockatoo} from '../../through-wild-eyes-visual-overhaul/js/models/painted-cockatoo.js';
import {fitSkin,readSkin} from '../../through-wild-eyes-visual-overhaul/js/ronin-wildlife/skin.js';

const idle={lookX:0,lookY:0,zoom:1};
function view(id,aspect) {
  const barkView={value:new T.Vector2()};
  const env={floor:()=>0,H:()=>0,roofAt:()=>-Infinity,overWater:()=>false,
    branches:{treesNear:()=>[],W:{vegetation:{flow:{barkView}}}}};
  const rig=new CameraRig(new T.PerspectiveCamera(65,aspect,.045,1000),env);
  const a={species:SPECIES[id],state:id==='cockatoo'?'perch':'hang',
    pos:new T.Vector3(0,8,0),speed:0,yaw:0,roll:0,pitch:0};
  function step(n,input=idle) {
    for(let i=0;i<n;i++)rig.update(1/60,a,input);
    rig.cam.updateMatrixWorld();
  }
  const project=(x,y,z=0)=>new T.Vector3(x,y,z).add(a.pos).project(rig.cam);
  return {a,rig,step,project,bark:barkView.value};
}

for (const id of ['cockatoo','flyingfox']) {
  const bird=id==='cockatoo';
  test(id+' · grip and head are visible at rest, both wings fit after takeoff',()=>{
    for (const aspect of [320/740,390/844,1024/768]) {
      const {a,rig,step,project}=view(id,aspect);
      step(60);
      const head=bird?project(0,.32,-.11):project(0,-.32);
      const grip=project(0,0);
      assert.ok(Math.abs(Math.sin(rig.chase))>.45);
      assert.ok(bird?rig.cam.position.y>a.pos.y:rig.cam.position.y<a.pos.y);
      for (const p of [head,grip]) assert.ok(Math.abs(p.x)<.85 && Math.abs(p.y)<.65 && Math.abs(p.z)<1);
      assert.ok(bird?grip.y<head.y:grip.y>head.y);
      const start=rig.cam.position.clone();
      a.state='fly';a.speed=bird?13.5:6.7;
      step(1);
      assert.ok(start.distanceTo(rig.cam.position)<.35);
      step(119);
      assert.ok(Math.abs(rig.chase)<.01);
      for (const x of [-.5,.5]) {
        const p=project(x,bird?.17:0);
        assert.ok(Math.abs(p.x)<.88 && p.y<0 && p.y>-.45 && Math.abs(p.z)<1);
      }
      a.state='ground';a.speed=0;a.pos.y=0;
      step(120);
      assert.ok(Math.abs(rig.seatAngle)<.01, 'keep the path ahead in frame on the ground');
      assert.ok(rig.cam.position.y>=.25);
      assert.ok(Math.abs(project(0,.1).y)<.4);
    }
  });
  test(id+' · orbit input, reduced motion and first-person views keep control',()=>{
    const {a,rig,step,bark}=view(id,390/844);
    step(60);
    assert.ok(bark.y>0 && (bird?bark.x>0:bark.x<0));
    step(1,{lookX:42,lookY:11,looking:true,zoom:.88});
    const yaw=rig.chase+rig.yawOff,pitch=rig.pitch;
    step(100);
    assert.ok(Math.abs(rig.chase+rig.yawOff-yaw)<1e-5);
    assert.equal(rig.pitch,pitch);
    assert.equal(rig.zoom,.88);
    for(const mode of ['first','aerial','cinematic']) {
      rig.set(mode);step(1);
      assert.equal(bark.y>0,mode==='cinematic');
    }
    rig.zoom=1;rig.reduced=true;rig.set('third');step(60);
    assert.equal(rig.chase,a.yaw);
  });
}

test('Cockatoo breast proportions hold across painted and skinned bodies without scaling the shoulders',async()=>{
  const body=young=>cockatoo(new T.Scene(),young);
  const chest=m=>m.root.getObjectByName('Pip chest');
  const mesh=m=>chest(m).children.find(o=>o.isMesh);
  const size=m=>new T.Box3().setFromObject(mesh(m)).getSize(new T.Vector3());
  const adult=body(false),width=size(adult);
  assert.ok(width.x<width.z*.48 && width.y<width.z*.5);
  assert.ok(size(body(true)).x>width.x);
  const scale=mesh(adult).scale.clone();
  const bytes=await readFile(new URL('../../through-wild-eyes-visual-overhaul/wildlife/cockatoo.glb',import.meta.url));
  const template=await readSkin(Uint8Array.from(bytes).buffer);
  fitSkin(adult,template);
  assert.ok(chest(adult).children.some(child=>child.scale.equals(scale) && child.getObjectByName(adult.skin.name)));
  assert.ok(chest(adult).scale.equals(new T.Vector3(1,1,1)));
  assert.ok(template.scene.scale.equals(new T.Vector3(1,1,1)));
});
