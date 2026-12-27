// Compare main v3 with the tagged v2.11 simulation, independently of the live preview.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=source=>new Function('$','localStorage',source+
 '\nreturn {fresh,newRun,compute,startWave,special,dodge,step,exportProgress,parseProgress,keyName,previousKey}')(()=>null,{setItem(){}});
const {tree,source}=require('../bush-guardians/baseline.js');
const original=tree(),live=load(source(original)),main=load(require('../bush-guardians/source.cjs'));
const separate=load(require('./source.cjs'));
assert.equal(main.keyName,live.keyName);
assert.equal(main.previousKey,live.previousKey);
assert.notEqual(separate.keyName,main.keyName);
assert.notEqual(separate.previousKey,main.previousKey);
for(const f of ['rivals','run','wild','data','talents','recruit','legacy']){
 const read=dir=>fs.readFileSync(dir+'/'+f+'.js','utf8');
 assert.equal(read(original),read('bush-guardians'),f+' differs from tagged v2.11');
 assert.equal(read('bush-guardians-v3'),read('bush-guardians'),f+' differs from separate game')
}
let count=0,frames=0;
for(let id=0;id<10;id++)for(let region=0;region<4;region++){
 const seed=90001+id+region*10;
 const states=[live,main,separate].map(api=>{
  const p=api.fresh();p.seeds=381;p.levels=[1,2,0,0,0,0];p.unlocked=[0,1,2,3,4,5,6,7,8,9];
  const r=p.run=api.newRun(id,'story',p,seed);
  r.wave=region*5+1;r.evo=region-1;api.compute(r);api.startWave(r);
  for(let j=0;j<720&&r.phase==='fight';j++){
   if(j===286)api.special(r);
   if(j===410)api.dodge(r,1,0);
   api.step(r,1/60,Math.cos(j/60),Math.sin(j/60));frames++
  }
  return p
 });
 assert.deepEqual(states[0].run,states[1].run);
 assert.deepEqual(states[0].run,states[2].run);
 const copy=main.parseProgress(live.exportProgress(states[0]));
 assert.deepEqual(copy.run,states[0].run);
 assert.deepEqual(live.parseProgress(main.exportProgress(copy)).run,states[0].run);
 count++
}
console.log(count,'three-way encounters matched across ten guardians and four regions,',frames,'total simulation steps, bidirectional save transfers passed.');
