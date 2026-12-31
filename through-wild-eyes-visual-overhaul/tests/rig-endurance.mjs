// A deterministic virtual clock for pose stability. No GPU, real-time or thermal claims.
// node --expose-gc tests/rig-endurance.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const file=name=>readFile(new URL('../'+name,import.meta.url));
const {build}=JSON.parse(await file('manifest.json'));
const {portrait}=await import('../js/portrait.js?v='+build);
const {readSkin}=await import('../js/ronin-wildlife/skin.js?v='+build);
const scene=new T.Scene(), ids=['cockatoo','flyingfox'], models=[];
for(const id of ids) {
  const data=await file('wildlife/'+id+'.glb');
  models.push(portrait(scene,{id},{[id]:await readSkin(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))}));
}
const fps=30, seconds=1800, samples=[], memory=[], contact={slope:.12,heading:.16,radius:.029};
const budget=()=> {
  let nodes=0, vertices=0;
  scene.traverse(o=>{nodes++;if(o.isMesh)vertices+=o.geometry.attributes.position.count;});
  return {nodes,vertices};
};
const expected=budget();
for(let i=0;i<seconds*fps;i++) {
  const time=i/fps, n=Math.floor(time/30)%2, bat=n===1, m=models[n];
  const phase=time%30, fly=phase>6&&phase<16, land=fly&&phase>15.5;
  const move=phase>22&&phase<26;
  const mode=fly?'fly':move?(bat?'climb':'ground'):bat?'hang':'perch';
  const eat=+(phase>18&&phase<20), wet=phase>11&&phase<19 ? .85 : 0;
  const state={time,dt:1/fps,mode,contact:move||fly?null:contact,
    speed:fly?(bat?7:13):0,flapping:fly&&phase<13,spread:+fly,first:false,rest:!fly,
    eta:land?16-phase:Infinity,flare:land?2*(phase-15.5):0,flip:0,
    pitch:fly ? .22*Math.sin(time):0,roll:fly ? .56*Math.sin(time*2.2):0,wind:3.2,
    feed:bat?0:eat,chew:bat?eat:0,foodKind:bat?'fig':'gumnut',call:+(phase<1.2),
    resting:phase>2&&phase<5,walk:move ? .45 : 0,climb:move ? .44 : 0,look:0,wet};
  const start=performance.now();
  m.exposure.apply(wet);
  assert.ok(Number.isFinite(m.pose(state)));
  m.root.updateMatrixWorld(true);
  samples.push(performance.now()-start);
  if(i%fps===0) {
    m.detail(time%12<4?18:42,time%40<3);
    assert.deepEqual(budget(),expected);
    m.root.traverse(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite));
      if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
    });
  }
  if((i+1)%(300*fps)===0) {
    global.gc?.();
    memory.push(process.memoryUsage().heapUsed);
    console.log('Virtual seconds',time+1/fps,'heap bytes',memory.at(-1));
  }
}
samples.sort((a,b)=>a-b);
console.log(JSON.stringify({build,seconds,fps,frames:samples.length,expected,memory,
  medianPoseMs:samples[Math.floor(samples.length/2)],p95PoseMs:samples[Math.floor(samples.length*.95)]}));
