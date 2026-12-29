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

// The main build must not write the fallback profile over an unreadable record,
// or reserve the undo slot for an import reviewed against a stale snapshot.
{
 const raw=new Map([[previousKey,'keep my undo slot']]);
 const device={getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,v)};
 const open=()=>new Function('$','localStorage',require('./source.cjs')+
  '\nprofile=readProfile();return {save,commitProgress,profile}')(()=>null,device);
 for(const invalid of ['{truncated',JSON.stringify({v:9}),JSON.stringify({...fresh(),run:{hero:0}})]){
  raw.set(keyName,invalid);
  const tab=open();tab.save();
  assert.throws(()=>tab.commitProgress(fresh()));
  assert.equal(raw.get(keyName),invalid);assert.equal(raw.get(previousKey),'keep my undo slot')
 }
 raw.set(keyName,JSON.stringify(fresh()));
 const first=open(),second=open();
 first.profile.seeds=523;first.save();
 assert.throws(()=>second.commitProgress(next),/Newer save/);
 assert.equal(raw.get(keyName),JSON.stringify(first.profile));
 assert.equal(raw.get(previousKey),'keep my undo slot');
 console.log('Unreadable saves, stale imports and the existing undo slot protected.')
}
