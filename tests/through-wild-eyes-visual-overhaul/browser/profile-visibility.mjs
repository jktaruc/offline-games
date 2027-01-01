// CPU diagnostics only. Run from repository root with
// taskset -c 0 node tests/through-wild-eyes-visual-overhaul/browser/profile-visibility.mjs
// Optionally set BASELINE to a local commit hash for alternating comparisons.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fixture} from '../wild-fixture.mjs';
import * as T from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {Trees} from '../../../parramatta-park-v3/js/vegetation.js';
import {HeightField,buildParkTerrain,buildSliceTerrain} from '../../../parramatta-park-v3/js/world.js';
import {TREE_TYPES} from '../../../parramatta-park-v3/js/park.js';
import {fitGumSprays} from '../../../through-wild-eyes-visual-overhaul/js/ronin-vegetation/foliage.js';
import {Camp,CAMP} from '../../../through-wild-eyes-visual-overhaul/js/ambient.js';
import {roostDetail} from '../../../through-wild-eyes-visual-overhaul/js/ronin-wildlife/roost.js';
import * as candidate from '../../../through-wild-eyes-visual-overhaul/js/high-view.js';

const root=new URL('../../../',import.meta.url);
const versions={candidate:{...candidate,roostDetail}};
if(process.env.BASELINE) {
  async function original(file) {
    const name='through-wild-eyes-visual-overhaul/js/'+file;
    const base=execFileSync('git',['show',process.env.BASELINE+':'+name],{cwd:root,encoding:'utf8'});
    const code=base.replace(/from '([^']+)'/g,(_,path)=>"from '"+new URL(path,new URL(name,root)).href+"'");
    return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  }
  versions.baseline={...await original('high-view.js'),...await original('ronin-wildlife/roost.js')};
}

const g=fixture('cockatoo','high'),{W,env}=g;
const data=name=>readFileSync(new URL('parramatta-park-v3/data/'+name,root));
const heights=name=>new HeightField(W.data.F.terrain[name],Uint8Array.from(data('terrain_'+name+'.bin')).buffer);
const slice=heights('slice'),park=heights('park'),tex=()=>new T.Texture();
const ground=[
  buildSliceTerrain(slice,tex(),tex,W.P,tex()),
  buildParkTerrain(park,slice,tex(),JSON.parse(data('ground_park.json')),tex,W.P)
];
const camp=new Camp(env,g.scene,700);
const origin=new T.Vector3(CAMP.x,env.H(CAMP.x,CAMP.z)+12,CAMP.z);
const home=camp.sites.filter(s=>s.height>6 && s.r>.025).sort((a,b)=>a.top.distanceToSquared(origin)-b.top.distanceToSquared(origin))[0];
const sections=TREE_TYPES.map((type,i)=>['','_lo'].map(suffix=>{
  const parts={};
  W.gltfs[type+suffix].scene.traverse(o=>{
    if(!o.isMesh) return;
    if(o.name==='bark') parts.bark=o.geometry; // already in world units in wild-fixture
    else {
      const geo=parts.leaves=new T.BufferGeometry();
      for(const key of ['position','normal','uv']){
        const a=o.geometry.attributes[key],n=a.itemSize;
        geo.setAttribute(key,new T.BufferAttribute(Float32Array.from({length:n*a.count},
          (_,k)=>a.getComponent(Math.floor(k/n),k%n)),n));
      }
      geo.setIndex(Array.from(o.geometry.index.array));
      geo.applyMatrix4(o.matrixWorld);
    }
  });
  if([0,1,4].includes(i))parts.leaves=fitGumSprays(T,parts.leaves,parts.bark)||parts.leaves;
  return parts;
}));
const camera=new T.PerspectiveCamera(60,844/390,.04,2300);
const sun=new T.DirectionalLight();
const R=W.P.shadowRange;
Object.assign(sun.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:900});
sun.shadow.camera.updateProjectionMatrix();
const projection=new T.Matrix4(),frustum=new T.Frustum(),aim=new T.Vector3();
const cases={
  perch:{pos:g.animal.pos,yaw:g.animal.yaw+1.95,fov:66},
  colony:{pos:home.bottom,yaw:home.yaw+.61,fov:60},
  portrait:{pos:home.bottom,yaw:home.yaw,fov:35,turn:.12},
  flight:{pos:new T.Vector3(95,28,-85),yaw:-2.9,fov:72,turn:.62}
};
function view(scene,t) {
  const {pos,yaw,fov,turn}=cases[scene];
  const angle=yaw+(turn||0)*Math.sin(t);
  aim.copy(pos);
  if(scene==='flight'){aim.x+=13*sin(t);aim.z-=15*cos(t);}
  camera.position.set(aim.x+1.3*Math.sin(angle),aim.y+(scene==='colony'?-.2:.22),aim.z+1.3*Math.cos(angle));
  camera.fov=fov;
  camera.lookAt(aim);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(projection);
  sun.target.position.copy(aim);
  sun.position.set(aim.x+280,aim.y+253,aim.z-132);
  sun.updateMatrixWorld();sun.target.updateMatrixWorld();sun.shadow.updateMatrices(sun);
}
const {sin,cos}=Math;
function prepare(module) {
  const bins=sections.map(levels=>levels.map(({bark,leaves})=>({
    bark:new T.InstancedMesh(bark,undefined,500),leaves:new T.InstancedMesh(leaves,undefined,500),cap:500
  })));
  const trees={list:env.trees,meshes:bins,preset:W.P,m4:new T.Matrix4(),v:new T.Vector3(),sc:new T.Vector3(),
    q:new T.Quaternion(),pm:new T.Matrix4(),sphere:new T.Sphere(),frustum:new T.Frustum(),acc:1,
    imp:new T.InstancedMesh(new T.PlaneGeometry(),undefined,env.trees.length),
    impSize:sections.map(()=>({w:10,h:20,bottom:0})),impCell:new T.InstancedBufferAttribute(new Float32Array(env.trees.length),1)};
  const groups=bins.flat().flatMap(({bark,leaves})=>[bark,leaves]);
  const terrain=ground.map(m=>m.clone());
  const tiles=terrain.map(m=>{m.geometry=m.geometry.clone();return module.terrainView(m);});
  const partitions=groups.map(m=>module.treeCasters(m,sun.shadow));
  const far=camp.roost.clone(), detail=module.roostDetail(g.scene,far,camp.N,10);
  return {
    detail,far,
    load:()=>Trees.prototype.update.call(trees,camera,0,true),
    terrain:()=>{for(const filter of tiles)filter(projection);},
    trees:refresh=>{for(const filter of partitions)filter(frustum,refresh);},
    measure(refresh){
      const draws={terrain:0,eye:0,shadow:0,uploadBytes:0,roost:0};
      for(const m of terrain) {
        const {index,drawRange}=m.geometry;
        draws.terrain+=Math.min(drawRange.count,index.count)/3;
        for(const range of index.updateRanges)draws.uploadBytes+=range.count*index.array.BYTES_PER_ELEMENT;
        index.clearUpdateRanges();
      }
      if(far.visible)for(const m of [far,detail.near])draws.roost+=m.count*m.geometry.index.count/3;
      for(const m of groups){
        m.onBeforeRender();
        draws.eye+=m.count*m.geometry.index.count/3;
        m.onAfterRender();
        if(refresh) {
          m.onBeforeShadow(null,null,camera,sun.shadow.camera);
          draws.shadow+=m.count*m.geometry.index.count/3;
          m.onAfterShadow();
        }
      }
      return draws;
    }
  };
}
const tests=Object.fromEntries(Object.entries(versions).map(([k,m])=>[k,prepare(m)]));
const now=()=>Math.round(performance.now()*1000);
const frames=180,raw=[];
for(let pass=-1;pass<7;pass++){
  for(const scene of Object.keys(cases)) {
    const order=Object.keys(tests);
    if(pass%2) order.reverse();
    for(const version of order) {
      const m=tests[version];
      const micros=[];
      let trees=0,terrain=0,roost=0,total={terrain:0,eye:0,shadow:0,uploadBytes:0,roost:0};
      for(let i=0;i<frames;i++) {
        view(scene,i/30);
        if(i===0 || cases[scene].turn && i%9===0)m.load();
        m.far.visible=Math.hypot(aim.x-CAMP.x,aim.z-CAMP.z)<420;
        const refresh=!!cases[scene].turn||i%3===0;
        const a=now();m.trees(refresh);const b=now();m.terrain();const c=now();
        m.detail.update(aim,700,i/30);
        m.detail.cull(camera,scene==='portrait'?aim:undefined);
        const d=now();
        micros.push([b-a,c-b,d-c]);
        trees+=b-a;terrain+=c-b;roost+=d-c;
        const counts=m.measure(refresh);
        for(const k in counts)total[k]+=counts[k];
      }
      if(pass>=0)raw.push({pass,version,scene,frames,trees,terrain,roost,total,micros});
    }
  }
}
console.log(JSON.stringify({backend:'Node '+process.version,units:'Wall microseconds of CPU-only work. No renderer or display. micros contains [tree partition, terrain, roost] per frame, including scheduling and GC.',base:process.env.BASELINE,clock:'performance.now',raw}));
