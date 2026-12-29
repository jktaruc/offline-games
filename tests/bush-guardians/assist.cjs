'use strict';
const assert=require('node:assert/strict');
const storage=new Map();
const {fresh,newRun,createGuardianTrial,bank,readProfile,keyName,parseProgress,exportProgress,commitProgress,assign}=
 new Function('$','localStorage',require('./source.cjs')+`
 return {fresh,newRun,createGuardianTrial,bank,readProfile,keyName,parseProgress,exportProgress,commitProgress,assign:p=>profile=p}
 `)(()=>null,{getItem:k=>storage.get(k),setItem:(k,s)=>storage.set(k,s)});

const old=fresh();
delete old.assistLosses;
storage.set(keyName,JSON.stringify(old));
assert.equal(readProfile().assistLosses,0);
assert.equal(parseProgress(exportProgress(old)).assistLosses,0);
for(const invalid of [-1,3,1.5,null,'1']){
 const bad={...old,assistLosses:invalid};
 storage.set(keyName,JSON.stringify(bad));
 assert.equal(readProfile().assistLosses,0);
 assert.throws(()=>parseProgress(exportProgress(bad)));
}

let p=fresh();
function finish(mode,phase='lost'){
 assign(p);
 const r=p.run=mode==='trial'?createGuardianTrial(4):newRun(1,mode,p,123);
 r.phase=phase;r.seeds=19;r.kills=3;
 const {seeds,runs,kills}=p;
 const paid=bank(r);
 assert.equal(p.seeds,seeds+paid);
 assert.equal(p.runs,runs+(r.trial?0:1));
 assert.equal(p.kills,kills+(r.trial?0:3));
 assert.equal(p.run,null);
 const saved=storage.get(keyName);
 assert.equal(saved,JSON.stringify(p));
 assert.equal(bank(r),paid);
 assert.equal(JSON.stringify(p),saved);
 return !!r.offerAssist
}
for(const [first,second] of [['story','quick'],['quick','story'],['quick','quick'],['story','story']]){
 p=fresh();
 assert(!finish(first));
 assert.equal(p.assistLosses,1);
 const backup=exportProgress(readProfile());
 commitProgress(parseProgress(backup));
 p=readProfile();
 assert.equal(p.assistLosses,1);
 // Menu endings bank live runs without marking them as lost.
 for(const state of ['fight','evolve','gift','region'])assert(!finish('story',state));
 assert(!finish('quick','fight'));
 for(const mode of ['daily','weekly','wild','legend','endless','trial']){
  assert(!finish(mode));
  if(mode!=='endless')assert(!finish(mode,'won'));
  assert.equal(p.assistLosses,1);
 }
 assert(finish(second));
 assert.equal(p.settings.assist,false);
 assert.equal(readProfile().assistLosses,2); // Pending until the results card opens.
 p=fresh();
 assert(!finish(first));
 assert(!finish(second,'won'));
 assert.equal(readProfile().assistLosses,0);
 assert(!finish(first));
 p.settings.assist=true;
 assert(!finish(first,'won'));
 assert.equal(p.assistLosses,0);
 assert(!finish(first));assert(!finish(second));
 assert.equal(p.assistLosses,0);
}
console.log('Assist loss streaks, exclusions, transfers, reload, win resets and single payouts passed.');
