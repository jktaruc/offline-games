import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { portrait } from '../js/portrait.js';
import { eyelid } from '../js/ronin-wildlife/quiet-motion.js';

const contact={radius:.03,heading:0,slope:0};
function still(model,time,mode,extra={}) {
  model.pose({time,dt:1/30,mode,contact,rest:true,wind:0,look:0,call:0,feed:0,chew:0,
    pitch:0,roll:0,walk:0,speed:0,flare:0,...extra});
}

test('The eyelids come together at 30 Hz and open more slowly than they close',()=>{
  for(let offset=0;offset<1/30;offset+=.001)
    assert.ok(Math.min(eyelid(offset),eyelid(offset-1/30))<.05);
  assert.ok(eyelid(.058)<eyelid(-.058));
  assert.equal(eyelid(.13),1);
});

test('A resting cockatoo lifts the upper then lower coverts while its feet stay put',()=>{
  const bird=portrait(new Scene(),{id:'cockatoo'},null);
  let cover;
  bird.root.traverse(o=>{if(o.morphTargetDictionary?.['Lower coverts']===1)cover=o});
  const grip=bird.root.getObjectByName('Pip grip');
  const eyes=bird.root.getObjectByName('Pip eyes');
  const mesh=bird.root.getObjectByName('Pip chest').children.find(o=>o.isMesh);
  const heights=[],upper=[],lower=[];
  let shut=false;
  for(let i=0;i<180;i++) {
    still(bird,i/30,'perch');
    assert.equal(grip.position.length(),0);
    heights.push(mesh.scale.y);
    upper.push(cover.morphTargetInfluences[0]);
    lower.push(cover.morphTargetInfluences[1]);
    if(eyes.scale.y<.08)shut=true;
  }
  assert.ok(shut && Math.max(...heights)-Math.min(...heights)>.03);
  assert.ok(Math.max(...upper)>.95 && Math.max(...lower)>.95);
  assert.ok(upper.indexOf(Math.max(...upper))+6<lower.indexOf(Math.max(...lower)));
  for(const m of cover.geometry.morphAttributes.position)
    assert.equal(m.count,cover.geometry.attributes.position.count);
  for(let i=180;i<410;i++) {
    still(bird,i/30,'perch',{reduced:true});
    assert.deepEqual(cover.morphTargetInfluences,[0,0]);
  }
});

test('A hanging fox breathes and flicks an ear without rebuilding either quiet membrane',()=>{
  const fox=portrait(new Scene(),{id:'flyingfox'},null);
  const membranes=fox.spine.children.filter(o=>o.name==='patagium');
  const versions=()=>membranes.map(o=>o.geometry.attributes.position.version);
  assert.equal(membranes.length,2);
  // First let the claws settle to the branch radius.
  for(let i=0;i<20;i++)still(fox,i/30,'hang');
  const start=versions(),throat=[],ears=[];
  let shut=false;
  for(let i=20;i<135;i++) {
    still(fox,i/30,'hang');
    const frame=fox.captureBend();
    ears.push(Math.abs(frame[14]));
    throat.push(frame[16]);
    if(frame[13]<.05)shut=true;
    assert.ok(frame[17]>=0 && frame[17]<=.42);
  }
  assert.ok(shut && Math.max(...throat)-Math.min(...throat)>1.9);
  assert.ok(Math.max(...ears)>.35);
  assert.deepEqual(versions(),start);
  still(fox,4.5,'hang',{reduced:true});
  assert.equal(fox.captureBend()[17],0);
});
