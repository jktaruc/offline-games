// Asset, deformation and contact invariants, in metres. No renderer needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { portrait } from '../../through-wild-eyes-definitive/js/portrait.js';
import { Animal } from '../../through-wild-eyes-definitive/js/movement.js';
import { SPECIES } from '../../through-wild-eyes-definitive/js/species.js';
import { readSkin } from '../../through-wild-eyes-definitive/js/ronin-wildlife/skin.js';

const skins={}, contact={radius:.026,heading:0,slope:0};
const make=id=>portrait(new Scene(),SPECIES[id],skins);
function pose(model,mode,time,dt,extras={}) {
  model.pose({time,dt,mode,contact,rest:mode!=='fly',speed:mode==='fly'?9:0,
    wind:4,flapping:mode==='fly',roll:.14,pitch:0,first:false,...extras});
  model.root.updateMatrixWorld(true);
}
for (const id of ['flyingfox','cockatoo']) {
  const bytes=readFileSync(new URL('../../through-wild-eyes-definitive/wildlife/'+id+'.glb',import.meta.url));
  skins[id]=await readSkin(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  const m=make(id), other=make(id);
  const mesh=m.skin, g=mesh.geometry, attr=g.attributes;
  assert.equal(mesh.skeleton.bones.length,8);
  assert.notEqual(mesh.skeleton.bones[0],other.skin.skeleton.bones[0]);
  for(const a of Object.values(attr)) assert(a.array.every(Number.isFinite));
  for(let i=0;i<attr.position.count;i++) {
    const w=attr.skinWeight;
    assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.001);
  }
  assert(attr.skinIndex.array.every(i=>i<8));
  const original=other.skin.skeleton.bones.map(b=>b.position.clone());
  const p=new Vector3(),q=new Vector3();
  let max=0,twist=0,pressure=0;
  const vanes=[];
  for(let j=0;j<100;j++){
    pose(m,'fly',j/60,1/60);
    if (!j) m.root.traverse(o=>{
      if(o.morphTargetDictionary?.['Rachis twist']!==undefined)vanes.push(o);
    });
    for (const hand of vanes) {
      const w=hand.morphTargetInfluences;
      assert(w.length===4 && w.every(v=>Number.isFinite(v)&&Math.abs(v)<1.5));
      twist=Math.max(twist,Math.abs(w[2]));
      const f=hand.geometry.morphAttributes.position;
      // The first row of every 11 by 5 vane stays fixed at the wrist.
      for(let i=0;i<10;i++)for(const a of f.slice(2))
        assert(Math.abs(a.getY(i*55))<1e-7);
    }
    if(id==='flyingfox') {
      const web=m.captureBend().web;
      assert(web.every(Number.isFinite));
      pressure=Math.max(pressure,...web.slice(0,8));
      assert(pressure<=.0181);
    }
    for(let i=0;i<attr.position.count;i+=11) {
      p.fromBufferAttribute(attr.position,i);
      mesh.getVertexPosition(i,q);
      max=Math.max(max,p.distanceTo(q));
    }
  }
  assert(max>.001 && max<.029);
  if(id==='flyingfox') assert(pressure>.001);
  else assert(vanes.length===2 && twist>.3);
  assert(other.skin.skeleton.bones.every((b,i)=>b.position.equals(original[i])));
  m.detail(18,false);
  m.detail(18,false);
  assert(g.drawRange.count<g.index.count && g.drawRange.count>=42*42*6);
  assert(other.skin.geometry.drawRange.count>=g.index.count);
  m.detail(18,true);
  assert.equal(g.drawRange.count,g.index.count);
  console.log(id,{max,twist,pressure,triangles:g.index.count/3});
}
const world=(mesh,i)=>mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()));
const tip=m=>m.head.localToWorld(new Vector3(0,-.0561,-.0582));
for(const hz of [30,60,120]){
  const m=make('flyingfox'), wing=m.spine.children.find(o=>o.name==='patagium');
  const peg=()=>world(wing,wing.geometry.attributes.position.count-3*78+18);
  let anchor,drift=0,scratch=1;
  for (const [k,action] of ['scratch','stretch','yawn','lick'].entries()) {
    let peak=0;
    for(let j=0;j<2*hz;j++){
      pose(m,'hang',k*2+j/hz,1/hz,{[action]:true,roll:0});
      if(j<hz/2) continue;
      anchor ||= peg();
      drift=Math.max(drift,peg().distanceTo(anchor));
      const bend=m.captureBend();
      peak=Math.max(peak,k===2 ? bend[15] : bend.web[[9,8,0,10][k]]);
      if(!k) {
        const thumb=world(wing,49*13+49*7+17*7*4+70);
        scratch=Math.min(scratch,m.head.worldToLocal(thumb).distanceTo(new Vector3(-.039,-.002,.004)));
      }
    }
    assert(peak>.7,action);
  }
  assert(scratch<.018 && drift<1e-5);
  for(let j=1;j<=hz;j++) pose(m,'fly',8+j/hz,1/hz);
  assert(m.captureBend().web.slice(8,11).every(x=>x<.001));

  const bird=make('cockatoo');
  const base={id:0,top:new Vector3(),r:.033,yaw:0,dir:new Vector3(1,0,0)};
  const target={...base,id:1,top:new Vector3(.26,.232,-.157)};
  const env={trees:[{t:0}],branches:{treesNear:()=>[0],local:[[{},{}]],site:(t,i)=>[base,target][i]}};
  const a=new Animal(SPECIES.cockatoo,env,{model:bird});
  a.placeOnSite(base);
  for(let i=0;i<hz;i++)pose(bird,'perch',i/hz,1/hz,{groom:true,roll:0});
  let gap=1;
  const bill=tip(bird);
  bird.root.traverseVisible(o=>{
    if(!o.isMesh || o.geometry.attributes.surface?.getZ(0)!==.4375) return;
    for(let j=0;j<o.geometry.attributes.position.count;j++) gap=Math.min(gap,bill.distanceTo(world(o,j)));
  });
  assert(gap<.015,'Bill must reach a folded covert');
  for(let i=0;i<hz;i++)pose(bird,'perch',1+i/hz,1/hz,{roll:0});
  assert(a.branch.clamber(a,env));
  assert(a.hop.anchor);
  const hold=a.hop.to.clone();
  let error=0,samples=0;
  for(let i=0;i<hz;i++) {
    a.t+=1/hz;
    a.branch.update(a,1/hz,{x:0,y:0},env);
    a.animatePose(1/hz,false);
    bird.root.updateMatrixWorld(true);
    if(a.hop?.anchor.weight===1) {
      error=Math.max(error,tip(bird).distanceTo(hold));
      samples++;
    }
  }
  assert(samples>0 && error<1e-5);
  assert.equal(a.site.id,target.id);
  assert(a.pos.distanceTo(hold)<1e-5);
  base.top.z=.25; // Put the lower branch within ordinary hopping range.
  assert(a.branch.clamber(a,env));
  assert(!a.hop.anchor,'Never grab a lower branch with the beak');
  console.log(hz,{drift,scratch,gap,samples,error});
}
