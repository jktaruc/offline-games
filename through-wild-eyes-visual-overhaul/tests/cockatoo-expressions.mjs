// Check animation through the actual pose entry points. No renderer required.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const {build}=JSON.parse(await readFile(new URL('../manifest.json',import.meta.url)));
const {portrait}=await import('../js/portrait.js?v='+build);
const {cockatoo}=await import('../js/models/painted-cockatoo.js?v='+build);
const make=()=>portrait(new T.Scene(),{id:'cockatoo'},null);
const branch={radius:.036,heading:0,slope:0};

function pose(rig,i,extra={},hz=60) {
  const s={mode:'perch',dt:1/hz,time:i/hz,wind:0,wet:0,call:0,roll:0,pitch:0,flare:0,
    walk:0,look:0,feed:0,rest:true,contact:branch,...extra};
  const heave=rig.pose(s);
  assert.ok(Number.isFinite(heave));
  return heave;
}
function feathers(rig) {
  const wings=[];
  rig.root.traverse(part=>{
    if(part.morphTargetDictionary?.['Rachis twist']!==undefined)wings.push(part.morphTargetInfluences);
  });
  assert.equal(wings.length,2);
  return wings.flat();
}

test('Cockatoo closes the bill as the screech ends, then lowers its crest',()=>{
  for(const hz of [30,60,120]){
    const m=make(),jaw=m.head.getObjectByName('Lower mandible');
    for(let i=0;i<=hz*1.8;i++){
      pose(m,i,{call:Math.max(0,1-.8*i/hz)},hz);
      if(i===hz/5) assert.ok(jaw.rotation.x<-.24);
      if(i===hz*.6){
        assert.ok(Math.abs(jaw.rotation.x)<.01);
        assert.ok(m.captureBend()>.45);
      }
    }
    assert.ok(Math.abs(jaw.rotation.x)<.001);
  }
});

test('An alarm lifts the crest and neck without a call, displacement or lost grip',()=>{
  const m=make();
  for(let i=0;i<30;i++)pose(m,i);
  const grips=[];
  m.root.traverse(o=>{if(o.perchDigits)grips.push(o.perchDigits)});
  assert.equal(grips.length,2);
  const before=grips.map(g=>g.state.slice());
  const quiet=m.head.position.y;
  for(let i=30;i<45;i++)pose(m,i,{watch:1});
  assert.ok(m.captureBend()>.8);
  assert.ok(m.head.position.y>quiet+.004);
  assert.equal(Math.abs(m.head.getObjectByName('Lower mandible').rotation.x),0);
  assert.deepEqual(grips.map(g=>g.state.slice()),before);
  pose(m,45);
  assert.ok(m.captureBend()>.65);
  for(let i=46;i<100;i++)pose(m,i);
  assert.ok(m.captureBend()<.5);
  assert.equal(m.root.position.length(),0);
});

test('Wet primaries yield to wind with the same flight effort and replay channels',()=>{
  const dry=make(),wet=make(),calm=make();
  const fly={rest:false,mode:'fly',flapping:true,speed:13.5,contact:null};
  for(let i=0;i<105;i++){
    const force=pose(calm,i,fly);
    assert.equal(pose(dry,i,{...fly,wind:7}),force);
    assert.equal(pose(wet,i,{...fly,wind:7,wet:1}),force);
  }
  const a=feathers(calm),b=feathers(dry),c=feathers(wet);
  assert.equal(a.length,8);
  assert.equal(c.length,a.length);
  assert.ok(b.some((x,i)=>Math.abs(x-a[i])>.025));
  assert.ok(c.some((x,i)=>Math.abs(x-b[i])>.065));
  assert.ok(c.every(Number.isFinite));
  const ta=calm.root.getObjectByName('Rectrices').children[0];
  const tb=wet.root.getObjectByName('Rectrices').children[0];
  assert.ok(Math.abs(ta.morphTargetInfluences[0]-tb.morphTargetInfluences[0])>.04);
});

test('Juvenile preening alternates a short nip and release, then clears on alert',()=>{
  const young=cockatoo(new T.Scene(),true,true);
  const jaw=young.head.getObjectByName('Lower mandible');
  let open=0,shut=1;
  for(let i=0;i<90;i++){
    const t=i/60;
    const groom=i<65;
    young.pose(1/60,t,true,false,0,0,0,false,false,0,
      {dt:1/60,time:t,mode:'perch',groom,watch:groom?0:1,contact:branch});
    if(i>=24&&groom){
      open=Math.max(open,-jaw.rotation.x);
      shut=Math.min(shut,-jaw.rotation.x);
    }
  }
  assert.ok(open>.08&&shut<.01);
  assert.ok(Math.abs(jaw.rotation.x)<.001);
  assert.ok(young.captureBend()>.8);
});
