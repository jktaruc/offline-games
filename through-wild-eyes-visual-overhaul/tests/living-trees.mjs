import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { BranchMotion } from '../js/branch-motion.js';
import { habitatContact } from '../js/habitat-contact.js';
import { grassLayers, scatter } from '../js/ronin-vegetation/grass.js';
import { PRESETS } from '../js/ronin-vegetation/field.js';

function player(x=0, id='cockatoo') {
  const root=new T.Group(),pos=new T.Vector3(x,12,3);
  root.position.copy(pos);
  root.position.y+=.004;
  new T.Group().add(root);
  return {species:{id},pos,yaw:0,state:id==='cockatoo'?'perch':'hang',site:{tree:0,r:.02},model:{root}};
}
function setup() {
  const list=[{x:1,y:2,z:1,r:.75,s:1.03,t:0},{x:24,y:3,z:1,r:.64,s:1.23,t:0}];
  const g={animal:player(25),mode:'free',rig:{}};
  g.animal.site.tree=1;
  const motion=new BranchMotion({list,meshes:[[]]});
  return {motion,g};
}
test('Shared bough carries both residents and rebounds under the remaining bird',()=>{
  const {g,motion}=setup();
  const pair=g.birdLife={actors:[player(2),player(2.19)]};
  const [a,b]=pair.actors,lower=b.model.root.position.y;
  const [first,second]=motion.residents;
  const state=JSON.stringify(pair.actors.map(o=>[o.pos,o.site]));
  let draw=motion.begin(g,.05);
  assert.ok(first.offset<0 && second.offset<0);
  assert.ok(Math.abs(b.model.root.position.y-lower-first.offset-second.offset)<1e-10);
  assert.ok(Math.abs(g.animal.model.root.position.y-lower-motion.offset)<1e-10);
  draw.end();
  assert.equal(b.model.root.position.y,lower);
  a.state='fly';
  let bounced=false;
  for (let i=0;i<36;i++) {
    draw=motion.begin(g,.05);
    if(b.model.root.position.y>lower+second.offset)bounced=true;
    assert.equal(a.model.root.position.y,lower);
    draw.end();
  }
  assert.ok(bounced);
  assert.equal(first.slot,null);
  a.state='perch';
  motion.begin(g,.05).end();
  assert.ok(first.velocity<0);
  g.photo=true;
  const still=first.offset;
  motion.begin(g,.05).end();
  assert.equal(first.offset,still);
  assert.equal(JSON.stringify(pair.actors.map(o=>[o.pos,o.site])),state);
  g.rig.reduced=true;
  assert.equal(motion.begin(g,.05),undefined);
  for(const load of motion.loads)assert.equal(load.slots[0].stem.value.z,0);
});
test('The dipping fox lands on the riverbank, leaving the nursery and player intact',()=>{
  const {g,motion}=setup();
  g.animal=player(25,'flyingfox');
  g.animal.site.tree=1;
  const nest={site:{tree:0,r:.04},root:player(2).model.root};
  const root=new T.Group(),bat={root:new T.Group()};
  root.rotation.y=.8;
  root.position.set(10,5,7);
  root.add(bat.root);
  new T.Group().add(root);
  const point=new T.Vector3(4,13,1);
  bat.root.position.copy(root.worldToLocal(point.clone()));
  const river={root,film:{bat},perch:{point,site:{tree:0,r:.024}},flying:true};
  g.foxLife={nest,river};
  const draw=motion.begin(g,.033);
  assert.ok(nest.root.position.y<12);
  assert.ok(bat.root.getWorldPosition(new T.Vector3()).distanceTo(point)<1e-8);
  draw.end();
  river.flying=false;
  const moved=motion.begin(g,.05);
  const seat=bat.root.getWorldPosition(new T.Vector3());
  assert.ok(seat.y<point.y);
  assert.ok(motion.residents[1].velocity<0);
  moved.end();
  assert.ok(bat.root.getWorldPosition(seat).distanceTo(point)<1e-8);
  const nectar={site:nest.site,root:nest.root,focus:{}};
  g.foxLife.nectar=nectar;
  g.lens={shot:nectar.focus};
  motion.begin(g,.05).end();
  assert.ok(motion.residents[0].offset<motion.residents[0].sag*1.5);
  assert.equal(motion.residents[1].slot,null);
  const rest=motion.residents[0].offset;
  nectar.arms=[{sip:1},{sip:1}];
  motion.begin(g,.05).end();
  assert.ok(motion.residents[0].offset<rest);
  g.mode='tour';
  assert.equal(motion.begin(g,.05),undefined);
  assert.equal(motion.residents[0].slot,null);
});

test('A parent and its young share the player’s tree in ordinary flight view',()=>{
  const {g,motion}=setup();
  const adult=player(25.2),young=player(24.8);
  adult.site.tree=young.site.tree=1;
  young.model.root.scale.setScalar(.7);
  g.neighbours={adult,young};
  const before=g.animal.model.root.position.y;
  const frame=motion.begin(g,.05);
  const [parent,chick]=motion.residents;
  assert.ok(parent.offset<chick.offset && chick.offset<0);
  const drop=motion.offset+parent.offset+chick.offset;
  assert.ok(Math.abs(g.animal.model.root.position.y-before-drop)<1e-10);
  frame.end();
  assert.equal(g.animal.model.root.position.y,before);
});

test('Feeding bends grass under the bird, freezes in photos, then releases after lift-off',()=>{
  const {flow}=habitatContact({});
  const g={animal:player(),mode:'free',rig:{},birdLife:{actors:[player(3),player(4)]}};
  const [a,b]=g.birdLife.actors;
  a.state='ground';b.state='ground';a.feedAnim=1;
  const [self,first,next]=flow.presses.value;
  flow.contact.value.set(12,8,9,.5);
  for(let step=0;step<10;step++)flow.pressGrass(g,.05,{});
  assert.equal(self.w,0);
  assert.ok(first.w>next.w && next.w>.78);
  assert.ok(first.z<next.z);
  assert.equal(flow.turfContact.value.w,0);
  assert.equal(flow.contact.value.w,.5);
  a.state='fly';
  flow.pressGrass(g,.05);
  const dent=first.w;
  assert.ok(dent>.6 && dent<.9);
  g.paused=true;
  flow.pressGrass(g,.05);
  assert.equal(first.w,dent);
  g.paused=false;
  for(let i=0;i<36;i++)flow.pressGrass(g,.05);
  assert.equal(first.w,0);
  b.model.root.removeFromParent();
  g.rig.reduced=true;
  flow.pressGrass(g,.05);
  assert.equal(next.w,0);
  g.mode='tour';
  const stage={birds:[a.model,b.model],root:new T.Group()};
  stage.root.position.set(2,8,4);
  flow.pressGrass(g,0,{kind:'graze',stage});
  assert.equal(first.x,5);
  assert.equal(next.x,6);
  flow.pressGrass(g,0,{kind:'preen',stage});
  assert.equal(next.w,0);
  g.mode='lesson';
  g.animal.state='ground';
  flow.pressGrass(g,.03);
  assert.equal(flow.turfContact.value.w,.5);
});

for (const preset of ['low','high'])test('Living turf in an existing '+preset+' batch respects water and paths',()=>{
  const {flow}=habitatContact({});
  const zone=new Uint8Array(12*12).fill(1);
  const field={map:{x0:-6,z0:-6,width:12,height:12,zones:zone,ground:new Uint8Array(12*12*2)},
    height:x=>x<0?0:5,water:1,mask:(_,z)=>[0,z<0?1:0]};
  const profile={...PRESETS[preset],density:.25,herbs:0,debris:0};
  const layers=grassLayers(T,profile,flow), [,,limit]=layers.tussock;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.01,100);
  camera.position.set(1,6,3);camera.lookAt(0,5,0);camera.updateMatrixWorld();
  const cover=scatter(T,{scene,field,profile,layers,wind:flow});
  cover.update(camera);
  const batch=cover.batches.tussock, start=batch.count;
  flow.lawn=[{state:'ground',pos:new T.Vector3(0,5,0)}];
  cover.update(camera);
  assert.ok(batch.count>start && batch.count<=limit);
  const version=batch.instanceMatrix.version;
  for(let i=0;i<batch.count-start;i++) {
    const point=new T.Vector3().setFromMatrixPosition(new T.Matrix4().fromArray(batch.instanceMatrix.array,16*i));
    assert.ok(point.x>=0 && point.z>=0);
  }
  cover.update(camera);
  assert.equal(batch.instanceMatrix.version,version);
  cover.dispose();
});
