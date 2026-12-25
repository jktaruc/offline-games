'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),keys=new Map(),storage={getItem:k=>keys.get(k),setItem:(k,v)=>keys.set(k,v)};
const {parseProgress,exportProgress,commitProgress,previousKey,keyName,newRun,fresh,createGuardianTrial,readProfile,step,save,bank,takeChoice,assign,legacyState,special,heroes}=new Function('$','localStorage',require('./source.cjs')+'\nreturn {parseProgress,exportProgress,commitProgress,previousKey,keyName,newRun,fresh,createGuardianTrial,readProfile,step,save,bank,takeChoice,assign:p=>profile=p,legacyState,special,heroes}')(()=>null,storage);
function compare(p){
 const data=exportProgress(p);
 const incoming=parseProgress(data);
 assert.deepEqual(incoming,JSON.parse(JSON.stringify(p)));
}
let p=fresh();assign(p);compare(p);
p.daily['2026-12-23']={score:2400,won:true};
p.board={day:'2026-12-23',progress:{kills:42},earned:1,evolved:[0]};
p.trials['2026-12-21']=48.7;
compare(p);
for(let id=0;id<10;id++){
 for(let mode of ['story','quick','wild','legend','endless','daily','weekly','trial']){
  if(mode==='trial'&&id<3)continue;
  const r=p.run=mode==='trial'?createGuardianTrial(id):newRun(id,mode,p,80);
  for(let i=1;i<700&&r.phase==='fight';i++){
   if(i%170===0)special(r);
   step(r,1/30,Math.sin(r.total),Math.cos(r.total));
   if(r.phase==='fight'&&i%131===1)compare(p)
  }
 }
}
keys.set(keyName,fs.readFileSync('tests/bush-guardians/legacy.json','utf8'));
p=readProfile();assign(p);compare(p);
const old=exportProgress(p),next=fresh();legacyState(next);next.seeds=220;next.forms.push(0);
commitProgress(next);assert.equal(keys.get(previousKey),old);assert.deepEqual(readProfile(),next);
commitProgress(parseProgress(old));assert.deepEqual(readProfile(),p);
const bad=raw=>assert.throws(()=>parseProgress(raw));
for(let v of [null,'',{},'{bad}',exportProgress({v:1}),exportProgress({...p,mode:'unknown'}),exportProgress({...p,settings:{...p.settings,assist:'false'}}),exportProgress({...p,unlocked:[0,1,47]}),exportProgress({...p,mode:'<script>'}),exportProgress({...p,settings:{}}),exportProgress({...p,run:{hero:1}})])bad(v);
const before=keys.get(keyName);storage.setItem=()=>{throw Error('quota')};assert.throws(()=>commitProgress(next));assert.equal(keys.get(keyName),before);
console.log('Save transfers passed for 77 guardian/mode runs, v1 migration, confirmation backup, undo, malformed data and unavailable storage.');
