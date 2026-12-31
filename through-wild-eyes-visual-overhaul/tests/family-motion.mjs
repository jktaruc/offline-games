// Node 22+. Exercise actual family actors independently of WebGL and storage.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {portrait,companionFox,familyPortrait} from '../js/portrait.js';
import {chickHeads,attachPup} from '../js/companions.js';
import {clearGesture,offerGesture,sideOf,mealPose,sharedView} from '../js/ronin-wildlife/family-motion.js';
import {renderPortrait} from '../js/ronin-wildlife/portrait-lens.js';
import {CameraRig} from '../js/camera.js';
const v=(...args)=>new T.Vector3(...args);
const dt=1/60;
function actor(id,state,x,ai) {
  const scene=new T.Scene(), species={id};
  const model=ai ? familyPortrait(scene,species,true) : portrait(scene,species);
  if(ai)assert.equal(model.root.parent,null);
  return {pos:v(x,0,0),state,model,ai,yaw:0,species};
}
const pose=(mode,i,extras={})=>({dt,mode,time:i*dt,rest:mode!=='fly',eta:Infinity,
  roll:0,pitch:0,spread:+(mode==='fly'),flapping:mode==='fly',speed:7,
  first:false,wind:1,flare:0,walk:0,call:0,look:0,climb:0,crawl:0,...extras});

for (const [id,kind,state] of [['cockatoo','lawn','ground'],['flyingfox','blossom','hang']]) {
  test(id+' turns to offer, only the receiving jaw shows a portion, and the prop clears',()=>{
    const a=actor(id,state,0,false),b=actor(id,state,1,true);
    offerGesture(a,b,kind);
    const name='Food · '+kind;
    const prop=b.model.head.getObjectByName(name);
    const before=b.pos.clone();
    assert.equal(sideOf(a,b.pos),1);assert.equal(sideOf(b,a.pos),-1);
    for(let i=1;i<=124;i++){
      for(const o of [a,b]){
        const s=mealPose(o,dt);
        const bite=s?.bite || 0;
        o.model.pose(pose(state,i,{look:s?.look||0,nod:s?.nod,foodKind:s?.kind,feed:bite,chew:bite}));
      }
      if (i===18) assert.ok(a.gift.nod>.95 && a.gift.look<0 && b.gift.look>0);
      if(i>=28 && i<=72)assert.ok(prop.visible && prop.scale.x>0);
      if(i<10 || i>108)assert.ok(!prop.visible);
      assert.equal(a.model.head.getObjectByName(name).visible,false);
    }
    assert.equal(a.gift,null);assert.equal(b.gift,null);assert.ok(b.pos.equals(before));
    offerGesture(a,b,kind); b.state='fly';
    assert.equal(mealPose(b,dt),null);
    clearGesture(a);assert.equal(a.gift,null);
    assert.equal(sideOf(a,v(21,0,0)),0);
  });
}

test('A newborn stays ventral to the moving thorax around a full release and catch',()=>{
  const mother=actor('flyingfox','hang',0,false);
  const scene=new T.Scene(),pup=attachPup(scene,mother,()=>companionFox(scene,true));
  const chest=mother.model.spine,child=pup.m.root;
  let last,previous,priorTilt;
  for(let i=0;i<145;i++){
    const fly=i>=22&&i<106;
    mother.state=fly?'fly':'hang';
    mother.model.pose(pose(mother.state,i,{eta:fly&&i>=74?(106-i)*dt:Infinity}));
    pup.update(dt,i*dt);
    const inv=chest.quaternion.clone().invert();
    const loc=child.position.clone().sub(chest.position).applyQuaternion(inv);
    assert.ok(loc.y<-.02 && loc.y>-.11 && Math.abs(loc.x)<.01 && loc.z<0);
    const q=inv.multiply(child.quaternion);
    // The folded wing adds 24 mm of clearance and 0.09 rad of tilt.
    // Separate this intended motion from independent jitter at the grip.
    const tilt=new T.Euler().setFromQuaternion(q,'XYZ').x;
    if(last){
      assert.ok(q.angleTo(last)<Math.PI/120,'step above 1.5 degrees at 60 Hz');
      assert.ok(loc.distanceTo(previous)<.006,'grip jumped over 6 mm');
      const clearance=previous.y-loc.y;
      assert.ok(Math.abs(tilt-priorTilt-clearance*.09/.024)<.01,'uncommanded twist');
    }
    last=q;previous=loc;priorTilt=tilt;
  }
  pup.dispose();assert.equal(child.parent,null);
});

test('Chicks alternate, take one bite, close the bill and release geometry',()=>{
  const scene=new T.Scene(),c=chickHeads(scene,{entrance:v(),yaw:.3});
  c.update(.14,true);
  assert.equal(c.group.getObjectByName('Hollow meal'),undefined);
  for(const n of [1,2,3]){
    c.receive(n); c.update(.3,false);
    const food=c.group.getObjectByName('Hollow meal');
    assert.equal(food.parent.parent,c.group.children[(n-1)%2]);
    assert.ok(food.visible);assert.ok(food.parent.rotation.x<-.5);
    c.update(.5,false);assert.ok(!food.visible);assert.ok(Math.abs(food.parent.rotation.x)<.01);
    c.update(.6,false);
  }
  c.dispose();assert.equal(c.group.parent,null);
});

test('Portrait sharing includes both birds and respects manual, photo and reduced motion views',()=>{
  const cam=new T.PerspectiveCamera(60,390/844,.1,100);
  const env={roofAt:()=>-Infinity,H:()=>0,floor:()=>0,overWater:()=>false,branches:{treesNear:()=>[]}};
  const rig=new CameraRig(cam,env);
  const a=actor('cockatoo','ground',0,false),b=actor('cockatoo','ground',1.36,true);
  a.species.camera={near:.94,dist:2.3,height:.5,fov:60};a.speed=0;
  offerGesture(a,b,'lawn');
  b.pos.z=.45;
  a.familyView=sharedView({},a,b);
  const input={lookX:0,lookY:0,zoom:1};
  for(let i=0;i<60;i++)rig.update(dt,a,input);
  cam.updateMatrixWorld();
  for(const bird of [a,b]){
    const ndc=bird.pos.clone().add(v(0,.3,0)).project(cam);
    assert.ok(Math.abs(ndc.x)<.8 && Math.abs(ndc.y)<.8,ndc.toArray().join(','));
  }
  rig.update(dt,a,{...input,looking:true});assert.equal(rig.sharing,0);
  rig.reduced=true;rig.update(dt,a,input);assert.equal(rig.sharing,0);
  rig.reduced=false;rig.set('photo');rig.update(dt,a,input);
  assert.equal(rig.sharing,0);assert.equal(rig.zoom,1);
});

test('The close lens leaves the composer clean on exit and bypasses absent depth',()=>{
  const cam=new T.PerspectiveCamera(), base=[{},{}],passes=base.slice();
  const composer={passes,insertPass:(p,i)=>passes.splice(i,0,p),removePass:p=>passes.splice(passes.indexOf(p),1)};
  const world={camera:cam,composer,render:()=>assert.deepEqual(passes,base)};
  const rig={mode:'photo',closeUp:1,headPoint:v(0,0,-1)};
  renderPortrait(world,rig,0);
  assert.ok(!rig.portraitLens);
  world.aoPass={enabled:true,depthTexture:new T.DepthTexture(16,16)};
  world.render=()=>{assert.equal(passes[1],rig.portraitLens);throw Error('interruption');};
  assert.throws(()=>renderPortrait(world,rig,0),/interruption/);
  assert.deepEqual(passes,base);
  rig.portraitLens.dispose();
});

test('The gumnut stays inside the raised foot from first appearance to the final bite',()=>{
  const m=actor('cockatoo','perch',0,false).model;
  const grip=m.root.getObjectByName('Left tarsus').getObjectByName('Zygodactyl grip');
  const nut=m.head.getObjectByName('Food · gumnut');
  for(const heading of [-.45,.32]){
    let seen=0,low=Infinity,high=-Infinity;
    for(let i=0;i<155;i++){
      const feed=i>=35 && i<140 ? Math.min(1,(i-35)/18,(140-i)/14) : 0;
      m.pose(pose('perch',i,{contact:{heading,radius:.036,slope:.08},foodKind:'gumnut',feed}));
      if(!nut.visible)continue;
      const point=nut.getWorldPosition(v());
      low=Math.min(low,point.y);high=Math.max(high,point.y);
      const p=grip.worldToLocal(point);
      assert.ok(Math.abs(p.x+.036)<.0001 && Math.abs(p.z)<.0001,'detached from foot at '+i);
      assert.ok(p.y<-.009 && p.y>-.023,'lost grip at '+i);
      seen++;
    }
    assert.ok(seen>55 && high-low>.06, 'visible throughout the lift');
    assert.ok(!nut.visible);
  }
});
