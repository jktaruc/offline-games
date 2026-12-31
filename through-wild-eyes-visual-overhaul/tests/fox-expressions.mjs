// Exercise the 3D rig in local metres, with a fixed support and no camera.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const {build}=JSON.parse(await readFile(new URL('../manifest.json',import.meta.url)));
const {flyingFox}=await import('../js/models/painted-flying-fox.js?v='+build);
const grip={radius:.036,slope:0,heading:0};
const face=m=>m.head.children.find(o=>o.isMesh).geometry.attributes;
function pose(m,i,extra={}) {
  const beat=m.pose({time:i/60,dt:1/60,mode:'hang',contact:grip,flapping:false,
    wind:0,roll:0,pitch:0,speed:0,eta:Infinity,...extra});
  assert.ok(Number.isFinite(beat));
}
function tips(m) {
  const {position:p,surface}=face(m), pair=[-1,-1];
  for(let i=0;i<p.count;i++){
    if(surface.getZ(i)!==3.25)continue;
    const side=+(p.getX(i)>0);
    if(pair[side]<0||p.getY(i)>p.getY(pair[side]))pair[side]=i;
  }
  assert.ok(pair.every(i=>i>=0));
  return pair;
}

test('A nearby companion turns the nearer ear first and tour playback restores both pinnae',()=>{
  for(const companion of [false,true]){
    const m=flyingFox(new T.Scene(),companion,companion);
    const [left,right]=tips(m),{position:p,normal:n}=face(m);
    const z=p.getZ(right);
    for(let i=0;i<18;i++)pose(m,i,{listen:1});
    const bend=m.captureBend(), claws=m.captureClaws();
    assert.equal(bend.length,18);
    assert.equal(bend.web.length,12);
    assert.ok(p.getZ(right)<z-.006);
    assert.ok(p.getZ(left)>p.getZ(right)+.004);
    const pos=p.array.slice(), normals=n.array.slice();
    for(let i=18;i<39;i++)pose(m,i,{listen:-1});
    assert.ok(p.getZ(right)>p.getZ(left)+.004);
    m.showBend(bend,claws);
    assert.deepEqual(p.array,pos);
    assert.deepEqual(n.array,normals);
  }
});

test('Fruit chewing moves the lower muzzle sideways and closes the jaw between bites',()=>{
  const m=flyingFox(new T.Scene()),{position:p,surface}=face(m);
  let lower=-1;
  for(let i=0;i<p.count;i++){
    if(surface.getZ(i)===1.125&&p.getZ(i)<-.048&&(lower<0||p.getY(i)<p.getY(lower)))lower=i;
  }
  assert.ok(lower>=0);
  const x=p.getX(lower), sideways=[], open=[];
  for(let i=0;i<=60;i++){
    pose(m,i,{chew:1});
    if(i>=30){
      sideways.push(p.getX(lower)-x);
      open.push(m.captureBend()[15]);
    }
  }
  assert.ok(Math.min(...sideways)<-.0008 && Math.max(...sideways)>.0008);
  assert.ok(Math.min(...open)<.4 && Math.max(...open)>.8);
  const bite=m.captureBend(), reference=p.array.slice();
  for(let i=61;i<92;i++)pose(m,i,{call:1});
  m.showBend(bite);
  assert.deepEqual(p.array,reference);
});

test('A wrapped sleeper folds its ears back and ignores a passing sound',()=>{
  const m=flyingFox(new T.Scene()),{position:p}=face(m);
  const [left,right]=tips(m), z=p.getZ(left);
  for(let i=0;i<98;i++)pose(m,i,{resting:true,listen:1});
  const bend=m.captureBend();
  assert.ok(bend[11]<-.95 && bend[13]<.08);
  assert.equal(bend[14],0);
  assert.ok(p.getZ(left)>z+.007 && p.getZ(right)>z+.007);
});

test('The chin leads then follows the flip without an abrupt turn on release or catch',()=>{
  const m=flyingFox(new T.Scene()), last=new T.Quaternion(), q=new T.Quaternion();
  let launch=0, landing=0;
  for(let i=0;i<=239;i++){
    const fly=i>=60&&i<210;
    pose(m,i,fly?{mode:'fly',contact:null,flapping:i<151,speed:7,
      eta:i>=177?(210-i)/60:Infinity,flare:i>=183?(i-183)/27:0}:{});
    m.head.getWorldQuaternion(q);
    const angle=q.angleTo(last)*180/Math.PI;
    assert.ok(Number.isFinite(angle));
    if(i===60||i===210)assert.ok(angle<3);
    if(i>=59&&i<=97)launch=Math.max(launch,angle);
    if(i>=179)landing=Math.max(landing,angle);
    last.copy(q);
  }
  // Regressions relative to the recorded 18.42° and 17.29° steps at 60 Hz.
  assert.ok(launch>5 && launch<18, 'launch step '+launch);
  assert.ok(landing>5 && landing<17, 'landing step '+landing);
});
