// Node 22+. Use this edition's current import stamp so the modules share one Three instance.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const read=path=>readFile(new URL('../'+path,import.meta.url));
const {build}=JSON.parse(await read('manifest.json'));
const load=path=>import('../js/'+path+'.js?v='+build);
const {readSkin}=await load('ronin-wildlife/skin');
const {portrait,companionFox}=await load('portrait');
const {chickHeads,attachPup}=await load('companions');
const {cockatoo}=await load('models/painted-cockatoo');
const skins={};
const ids=['cockatoo','flyingfox'];
for(const id of ids){
  const bytes=await read('wildlife/'+id+'.glb');
  skins[id]=await readSkin(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
}
const scene=new T.Scene(), grip={radius:.036,heading:0,slope:0};
function state(mode,time,extra) {
  const flying=mode==='fly';
  return {mode,time,dt:1/60,rest:!flying,first:false,wind:1,flapping:false,
    speed:flying ? 7 : 0,flare:0,roll:0,pitch:0,walk:0,call:0,feed:0,chew:0,
    look:0,climb:0,crawl:0,spread:+flying,flip:0,eta:Infinity,
    contact:mode==='perch'||mode==='hang'?grip:null,...extra};
}
function frames(m,mode,extra={},n=45) {
  for(let i=0;i<n;i++){
    m.time=(m.time||0)+1/60;
    const s=state(mode,m.time,extra);
    assert.ok(Number.isFinite(m.pose(s)));
  }
  m.root.updateMatrixWorld(true);
}
function inspect(m){
  m.root.traverse(o=>{
    assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name+' transform');
    if(!o.isMesh)return;
    const g=o.geometry;
    for(const a of [g.attributes.position,g.attributes.normal,...(g.morphAttributes.position||[])]){
      assert.ok(a.array.every(Number.isFinite),o.name+' finite buffer');
    }
    assert.ok((o.morphTargetInfluences||[]).every(Number.isFinite));
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
  });
}
function supports(m){
  const points=[];
  const v=new T.Vector3(), fox=!!m.spine;
  m.root.traverse(o=>{
    if(!o.isMesh || !(fox ? o.name==='patagium' : o.perchDigits))return;
    const p=o.geometry.attributes.position;
    // The last 5 x 13 x 6 vertices of each patagium are the five claws.
    let nearest=Infinity;
    for(let j=fox?p.count-390:0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);
      nearest=Math.min(nearest,Math.hypot(v.y+(fox?-1:1)*grip.radius,v.z)-grip.radius);
    }
    points.push(nearest);
  });
  return points;
}
for(const id of ids) {
  const fox=id==='flyingfox', rest=fox?'hang':'perch';
  const make=(skin=true)=>portrait(scene,{id},skin?skins:null);
  test(id+' • independent bones, fallback, grip on 36 mm radius, detail recovery',()=>{
    const a=make(), b=make(), c=make(false);
    assert.notEqual(a.skin.skeleton.bones[0],b.skin.skeleton.bones[0]);
    assert.notEqual(a.skin.geometry,b.skin.geometry);
    assert.equal(c.skin,undefined);
    const full=a.skin.geometry.index.count;
    for(const m of [a,c])frames(m,rest);
    const points=supports(a);
    assert.equal(points.length,2);
    assert.deepEqual(points,supports(c));
    for(const h of points)assert.ok(Math.abs(h)<.003,'gap/penetration '+h);
    a.detail(18,false);a.detail(18,false);
    assert.ok(a.skin.geometry.drawRange.count<full);
    assert.deepEqual(points,supports(a));
    a.detail(18,true);
    assert.equal(a.skin.geometry.drawRange.count,full);
    assert.equal(b.skin.geometry.drawRange.count,Infinity);
    a.exposure.apply(.8);assert.equal(b.exposure.read(),0);
    inspect(a);inspect(c);
    console.log(id,'nearest contact (mm)',points.map(x=>(x*1000).toFixed(3)));
  });
  test(id+' • launch, bank, glide, flare, catch, feed, call, rest, locomotion',()=>{
    const m=make();
    frames(m,rest);
    const inputs=[
      ['fly',{flapping:true,pitch:.28}],['fly',{flapping:true,roll:-.61}],
      ['fly',{speed:14}],['fly',{flare:1,eta:.04}],[rest,{}],
      [rest,{foodKind:fox?'fig':'gumnut',feed:fox?0:1,chew:fox?1:0}],
      [rest,{call:1}],[rest,{groom:1}],[rest,{resting:1}],[rest,{stretch:1}],
      ['ground',{walk:.72,crawl:.35}],fox?['climb',{climb:.37}]:[rest,{hop:.8,hopPhase:.36}],
    ];
    for(const [mode,opts] of inputs){
      frames(m,mode,opts);
      inspect(m);
      if(opts.foodKind) assert.ok(m.head.getObjectByName('Food · '+opts.foodKind).visible);
      if(opts.call && !fox)assert.ok(m.captureBend()>.9);
      if(opts.resting && fox)assert.ok(m.captureBend()[11]<-.8);
    }
    frames(m,rest,{first:true},1);assert.equal(m.root.visible,false);
    frames(m,rest);assert.equal(m.root.visible,true);
  });
  test(id+' • tour restores deformed vertices after leaving the recorded pose',()=>{
    const m=make();
    frames(m,fox?'fly':rest,{flapping:fox,call:fox?0:1,wind:4});
    const bend=m.captureBend(), claws=m.captureClaws();
    const mesh=fox?m.root.getObjectByName('patagium'):m.head.getObjectByName('Pip crest').children[0];
    const p=mesh.geometry.attributes.position;
    const ref=p.array.slice();
    frames(m,fox?rest:'fly');
    assert.ok(p.array.some((x,i)=>Math.abs(x-ref[i])>.003));
    m.showBend(bend,claws);
    assert.ok(p.array.every((x,i)=>Math.abs(x-ref[i])<.00001));
  });
}
test('Moonlight follows the player’s wing fold, including tour replay, without lighting the colony',()=>{
  const colony=companionFox(scene);
  const wing=m=>m.root.getObjectByName('patagium').material.uniforms.moonRim;
  for(const skin of [null,skins]){
    const fox=portrait(scene,{id:'flyingfox'},skin);
    frames(fox,'hang');
    assert.equal(wing(fox).value,0);
    frames(fox,'fly');
    assert.equal(wing(fox).value,1);
    assert.equal(wing(colony).value,0);
    const flight=fox.captureBend(), claws=fox.captureClaws();
    frames(fox,'hang');
    assert.equal(wing(fox).value,0);
    fox.showBend(flight,claws);
    assert.equal(wing(fox).value,1);
    assert.equal(wing(colony).value,0);
  }
});
test('Panning across the roost brings back both near and far sleepers in their original positions',async()=>{
  const {roostDetail}=await load('ronin-wildlife/roost');
  const world=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.05,80);
  const far=new T.InstancedMesh(new T.BoxGeometry(.2,.3,.2),new T.MeshBasicMaterial(),4);
  const sites=[-5,5,-25,25], mat=new T.Matrix4();
  sites.forEach((z,i)=>far.setMatrixAt(i,mat.makeTranslation(0,0,z)));
  const camp=roostDetail(world,far,4,2);
  camp.update(new T.Vector3(),4,0);
  for(const side of [-1,1,-1]){
    camera.lookAt(0,0,side);
    camera.updateMatrixWorld();
    camp.cull(camera);
    assert.equal(camp.near.count,1);
    assert.equal(far.count,1);
    assert.equal(camp.near.instanceMatrix.array[14],side*5);
    assert.equal(far.instanceMatrix.array[14],side*25);
  }
  camera.position.set(0,-.2,-4.5);
  camera.updateMatrixWorld();
  camp.cull(camera);
  assert.equal(camp.near.count,0);
  assert.equal(far.count,1);
  camp.cull(camera,new T.Vector3(0,0,-25));
  assert.equal(camp.near.count,1);
  assert.equal(camp.near.instanceMatrix.array[14],-25);
  assert.equal(far.count,0);
  camera.position.z=0;
  camera.updateMatrixWorld();
  camp.cull(camera);
  assert.equal(camp.near.instanceMatrix.array[14],-5);
  assert.equal(far.instanceMatrix.array[14],-25);
  camp.update(new T.Vector3(),0,1);
  camp.cull(camera);
  assert.equal(camp.near.count+far.count,0);
});
test('Cockatoo grips a narrow twig and releases onto level ground',()=>{
  const m=portrait(scene,{id:'cockatoo'},skins);
  const toes=[];
  m.root.traverse(o=>{if(o.perchDigits)toes.push(o.perchDigits)});
  frames(m,'perch',{contact:{...grip,radius:.012}});
  assert.equal(toes.length,2);
  for(const {state} of toes)assert.ok(Math.abs(state[0]-.012)<1e-6 && state[5]===1);
  frames(m,'ground');
  for(const {state} of toes)assert.equal(state[0],0);
  inspect(m);
});
test('Juvenile pose, chicks begging and attached pup during takeoff and roost',()=>{
  const young=cockatoo(scene,true,true);
  young.pose(1/60,1,true,false,0,0,0,false,false,1,{});
  inspect(young);
  const chicks=chickHeads(scene,{entrance:new T.Vector3(),yaw:.4});
  chicks.update(.14,true);
  assert.equal(chicks.group.children.length,2);
  assert.ok(chicks.group.children[0].position.y>0);
  chicks.dispose(); assert.equal(chicks.group.parent,null);
  const mother={model:portrait(scene,{id:'flyingfox'},skins),state:'hang'};
  const pup=attachPup(scene,mother,()=>companionFox(scene,true));
  for(const mode of ['hang','fly','hang']){
    mother.state=mode;frames(mother.model,mode);pup.update(.016,.7);
    assert.equal(pup.m.root.parent,mother.model.root);inspect(pup.m);
  }
  pup.dispose();assert.equal(pup.m.root.parent,null);
});
