// Exercise production rules, terrain, branches and models without a renderer. No real profiles.
import { readFileSync } from 'node:fs';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { HeightField, makeHeight } from '../../parramatta-park-v3/js/world.js';
import { pip } from '../../parramatta-park-v3/js/player.js';
import { TREE_TYPES, GRAPHICS } from '../../parramatta-park-v3/js/park.js';
import { BranchIndex } from '../../through-wild-eyes-visual-overhaul/js/sites.js';
import { Resources } from '../../through-wild-eyes-visual-overhaul/js/resources.js';
import { Flock, CAMP } from '../../through-wild-eyes-visual-overhaul/js/ambient.js';
import { Kit } from '../../through-wild-eyes-visual-overhaul/js/kit.js';
import { Dynamic } from '../../through-wild-eyes-visual-overhaul/js/dynamic.js';
import { SPECIES } from '../../through-wild-eyes-visual-overhaul/js/species.js';
import { Animal } from '../../through-wild-eyes-visual-overhaul/js/movement.js';
import { migrate, speciesRecord } from '../../through-wild-eyes-visual-overhaul/js/save.js';
import { Clock } from '../../through-wild-eyes-visual-overhaul/js/clock.js';
import { Needs } from '../../through-wild-eyes-visual-overhaul/js/needs.js';
const read = path => readFileSync(new URL('../../parramatta-park-v3/'+path, import.meta.url));
const data = key => JSON.parse(read('data/'+key+'.json'));
const buffer = path => Uint8Array.from(read(path)).buffer;
const F = data('features'), park = data('park_v1').park;
const H = makeHeight(...['slice','park'].map(k => new HeightField(F.terrain[k],buffer('data/terrain_'+k+'.bin'))));
const trees = data('trees').trees.map(([x,z,t,s,r]) => ({x,z,t,s,r,y:H(x,z)-0.15}));
const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
const gltfs = {};
for (const name of TREE_TYPES.flatMap(k => [k,k+'_lo'])) gltfs[name] = await loader.parseAsync(buffer('assets/trees/'+name+'.glb'),'');
// Mirror loadPark's dequantisation before extracting branch sites.
for (const {scene} of Object.values(gltfs)) {
  scene.updateMatrixWorld(true);
  scene.traverse(m=>{
    if (!m.isMesh) return;
    m.name = (m.material?.name || m.name || '').toLowerCase().includes('lea') ? 'leaves' : 'bark';
    if (m.name !== 'bark') return;
    const geometry = new T.BufferGeometry();
    for(const key of ['position','normal']){
      const a=m.geometry.attributes[key];
      const raw=Float32Array.from({length:a.count*3},(_,i)=>a.getComponent(Math.floor(i/3),i%3));
      geometry.setAttribute(key,new T.BufferAttribute(raw,3));
    }
    geometry.setIndex(Array.from(m.geometry.index.array));
    m.geometry=geometry.applyMatrix4(m.matrixWorld);
  });
}
export function fixture(sp, preset='low') {
  const scene = new T.Scene();
  // Building and riverfront colliders, input, UI and audio require separate browser checks.
  const W = { trees:{list:trees}, P:GRAPHICS[preset], gltfs, data:{F}, H, roofAt:()=>-Infinity, airColliders:[],
    inPark:(x,z)=>park.some(r=>pip(x,z,r)), overWater:(x,z)=>F.river.some(r=>pip(x,z,r)) };
  const branches = new BranchIndex(W), closed = branches.closed = new Set();
  const env = { H, floor:H, trees, branches, wind:new T.Vector3(), overWater:W.overWater, waterLevel:F.terrain.water, roofAt:W.roofAt };
  const animal = new Animal(SPECIES[sp],env,{detail:0.6});
  const camp = {sites:branches.treesNear(CAMP.x,CAMP.z,CAMP.r).flatMap(tree=>branches.siblings({tree,id:-1})).filter(s=>s.height>3)};
  const flock = new Flock(env,scene,SPECIES.cockatoo,2,{x:290,z:236},91);
  const res = new Resources(env,scene,W,camp);
  res.buildVisuals=()=>{}; res.refreshGlow=()=>{};
  const anchors = {cockatoo:{x:340,z:262},flyingfox:CAMP};
  res.place(1234,anchors);
  const events = [], g={ W, env, branches, animal, scene, res, camp, flock, landmarks:[], mode:'free', replay:0,
    needs:new Needs(), clock:new Clock(), save:migrate(null), t:100, events, anchors:()=>anchors,
    eco:{ closed,mode:'full',weather:{phase:'clear'},heat:0,threats:[],humans:{clear(){}} },
    hud:{toast:t=>events.push(t)}, voices:{grip(){}}, addXP:(k,n)=>events.push([k,n]),applyMods(){},applyLighting(){},
    rec(){return speciesRecord(this.save,this.animal.species.id)}, persist(){}, autopilot:{on:false} };
  g.kit=new Kit(g);g.kit.reset();g.dyn=new Dynamic(g);
  animal.placeOnSite(sp==='cockatoo'?branches.nearest(new T.Vector3(300,15,244),0,50,'top',0.02):camp.sites[2]);
  return g;
}
