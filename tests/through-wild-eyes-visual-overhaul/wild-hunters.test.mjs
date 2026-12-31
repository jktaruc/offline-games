import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {createHunter} from '../../through-wild-eyes-visual-overhaul/js/wild-hunters.js';

const sync=(m,t,p)=>{
  m.animate(t,p);
  m.root.updateMatrixWorld(true);
  m.root.skeleton.update();
};
const joint=(m,name)=>m.root.skeleton.getBoneByName(name);
const point=(m,name)=>joint(m,name).getWorldPosition(new T.Vector3());
const shape=m=>{
  m.root.computeBoundingBox();
  return m.root.boundingBox.getSize(new T.Vector3());
};

for(const kind of ['raptor','cat'])test(kind+' · one bounded animal draw with independent soft contact shadow at both detail levels',()=>{
  const scene=new T.Scene();
  for(const low of [true,false]){
    const m=createHunter(kind,low),{root,shadow}=m;
    assert.ok(root.isSkinnedMesh);
    scene.add(root,shadow);
    let draws=0;
    scene.traverse(o=>{if(o.isMesh)draws++;});
    assert.equal(draws,2);
    assert.ok(root.geometry.index.count/3<=(low?3300:9600));
    assert.equal(shadow.geometry.index.count,6);
    const a=root.geometry.attributes;
    for(const k of ['position','normal','color','skinWeight','skinIndex'])
      assert.ok(a[k].array.every(Number.isFinite),k);
    assert.ok(a.skinIndex.array.every(i=>i<root.skeleton.bones.length));
    for(let i=0;i<a.skinWeight.count;i++) {
      const t=a.skinWeight;
      assert.ok(Math.abs(t.getX(i)+t.getY(i)+t.getZ(i)+t.getW(i)-1)<1e-6);
    }
    sync(m,0,{});
    const size=shape(m);
    if(kind==='raptor')assert.ok(size.x>1.5 && size.x<1.65 && size.z>.55);
    else assert.ok(size.y>.3 && size.y<.35 && size.z>.73);
    const {width,data}=shadow.material.map.image;
    assert.ok(shadow.material.transparent && !shadow.material.depthWrite);
    assert.equal(data[3],0);
    assert.ok(data[(width+1)*width*2+3]>200);
    assert.ok(shadow.geometry.attributes.position.array.every((v,i)=>i%3!==1||Math.abs(v)<1e-6));
    const freed=new Set();
    root.skeleton.computeBoneTexture();
    for(const res of [root.geometry,root.material,root.skeleton.boneTexture,shadow.geometry,shadow.material,shadow.material.map])
      res.addEventListener('dispose',()=>freed.add(res));
    m.dispose();
    assert.equal(scene.children.length,0);
    assert.equal(freed.size,6);
  }
});

test('Raptor · the wrist folds into the dive, the tail fans on exit, the head stabilises in a bank',()=>{
  const m=createHunter('raptor',true);
  sync(m,0,{});
  const span=shape(m).x;
  sync(m,.5,{dive:1});
  const tucked=joint(m,'Tail fan').scale.x;
  assert.ok(shape(m).x<span-.19);
  sync(m,.6,{bank:.54,flare:1});
  assert.ok(joint(m,'Tail fan').scale.x>tucked*2);
  assert.ok(point(m,'Right wrist').y-point(m,'Left wrist').y>.29);
  assert.ok(Math.abs(joint(m,'Brow').getWorldQuaternion(new T.Quaternion()).z)<.11);
  sync(m,.65,{flap:1});
  const z=joint(m,'Right wrist').rotation.z;
  sync(m,.65,{flap:1,reduced:true});
  assert.ok(Math.abs(joint(m,'Right wrist').rotation.z)<Math.abs(z));
  m.dispose();
});

test('Tabby · crouching lowers the belly, and feet stay planted through a stalking stride',()=>{
  const m=createHunter('cat',true),a=m.root.geometry.attributes.position;
  sync(m,0,{});
  const standing=point(m,'Head').y;
  sync(m,0,{crouch:.9});
  assert.ok(point(m,'Head').y<standing-.042);
  const toe=joint(m,'Right fore paw');
  const dt=1/60,speed=.57;
  let planted=0,airborne=0;
  for(let i=1;i<90;i++){
    m.root.position.z=-i*speed*dt;
    sync(m,i*dt,{speed,crouch:.9});
    const p=toe.getWorldPosition(new T.Vector3());
    assert.ok(p.y>=.016-1e-6);
    if(p.y>.0161)airborne++;
    else if(i<6){
      assert.ok(Math.abs(p.z+.142+(.121-.023*.9)/2)<1e-5);
      planted++;
    }
    if(i%10===0){
      let floor=Infinity;
      const v=new T.Vector3();
      for(let j=0;j<a.count;j++)floor=Math.min(floor,m.root.getVertexPosition(j,v).y);
      assert.ok(Math.abs(floor)<1e-5,'paw height '+floor);
    }
  }
  assert.ok(airborne>=20 && planted===5);
  const end=joint(m,'Tail 5').rotation.y;
  sync(m,1.55,{speed:3.8,crouch:.1});
  assert.notEqual(end,joint(m,'Tail 5').rotation.y);
  sync(m,0,{});
  assert.ok(Math.abs(point(m,'Right fore paw').y-.016)<1e-6);
  m.dispose();
});
