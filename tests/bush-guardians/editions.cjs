// The v2.10 candidate never went to main. Its fixture is a synthetic export
// saved using its own code (seed 90001, Kangaroo, wave 2, 310 steps).
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {tree,source,tag}=require('./baseline.js');
function api(code){
 return new Function('$','localStorage',code+'\nreturn {fresh,newRun,step,exportProgress,parseProgress}')(()=>null,{})
}
const main=api(require('./source.cjs'));
const versions={'2.4':'a1965b4','2.5':'45de5e0','2.6':'05782d7','2.7':'85c2ee9','2.8':'382dbb9','2.9':'d5e76f8','2.10':null,'2.11':tag,'3.0':tag};
for(const [version,rev] of Object.entries(versions)){
 let text;
 if(!rev)text=fs.readFileSync('tests/bush-guardians/v210.json','utf8');
 else{
  const old=api(source(tree(rev,version==='3.0'?'bush-guardians-v3':'bush-guardians')));
  const p=old.fresh();p.levels[0]=2;p.seeds=301;p.guide=false;
  const r=p.run=old.newRun(0,'story',p,90001);
  for(let i=0;i<310;i++)old.step(r,1/60,.1,0);
  text=old.exportProgress(p)
 }
 const expected=JSON.parse(text).profile;
 if(expected.assistLosses===undefined)expected.assistLosses=0;
 const incoming=main.parseProgress(text);
 assert.deepEqual(incoming,expected,version+' transfer mismatch');
 assert.deepEqual(main.parseProgress(main.exportProgress(incoming)),expected);
 console.log(version==='3.0'?'Preview 9':'v'+version,'complete mid-wave import and re-export match')
}
