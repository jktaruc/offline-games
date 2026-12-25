'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
let cache=fs.readFileSync('tests/bush-guardians/legacy.json','utf8');
const storage={getItem(){return cache},setItem(key,v){cache=v}};
const {fresh,readProfile,newRun,legacyBank,legacyRank,legacyCraft,legacyPlace,legacyState,legacyEquip,legacyWeek,
       legacyResults,legacyStep,bank,legacyLine,save,assign,guardianTales,legacyAnimal,legacyCrown,step}=
 new Function('$','localStorage',require('./source.cjs')+'\nreturn {fresh,readProfile,newRun,legacyBank,legacyRank,legacyCraft,legacyPlace,legacyState,legacyEquip,legacyWeek,legacyResults,legacyStep,bank,legacyLine,save,assign(p){profile=p},guardianTales,legacyAnimal,legacyCrown,step}')(()=>null,storage);
let p=readProfile(),r=p.run;
assert(!p.legacy);
const saved=JSON.stringify(r);
legacyState(p);legacyStep(r,.01);
assert.equal(JSON.stringify(r),saved);
assign(p);save();p=readProfile();assert.deepEqual(p.legacy.craft,[]);
p.seeds=580;
assert(!legacyCraft(p,1));assert(!legacyCraft(p,9));assert(!legacyCraft(p,-1));
for(let k=0;k<4;k++){
 assert(legacyCraft(p,k));assert(!legacyCraft(p,k));
 if(k){assert(legacyPlace(p,k));assert(p.legacy.hidden.includes(k));assert(legacyPlace(p,k));assert(!p.legacy.hidden.includes(k))}
}
assert.equal(p.seeds,0);assert(!legacyPlace(p,0));
console.log('Old profile and suspended run, terrace building costs and placement passed.');
p=fresh();p.unlocked=[0,1,2,3,4,5,6,7,8,9];
for(let i=0;i<10;i++){
 const sample=()=>Object.assign(newRun(i,'wild',p,i),{phase:'won',wave:19,specials:30,dodges:24,pals:[0,1,2,3],broken:9,pickups:52,seen:{shade:2,bat:35,serpent:1,thorn:28},bestChain:57,travel:{found:['cave','hunt']}});
 r=sample();const preview=JSON.stringify(p);assert(legacyLine(r,p).includes('Chapter clear'));
 assert.equal(JSON.stringify(p),preview);
 const before=p.seeds,bonus=legacyBank(p,r);
 assert.equal(p.seeds,before+bonus);assert(legacyResults(r).includes(guardianTales[i][0]));
 const checkpoint=JSON.stringify(p);
 assert.equal(legacyBank(p,r),0);assert.equal(checkpoint,JSON.stringify(p));
 assert.equal(p.legacy.tales[i].part,1);
 if(i===6){
  legacyBank(p,{...sample(),bestChain:29});legacyBank(p,{...sample(),bestChain:40});
  assert.equal(p.legacy.tales[i].part,1);assert.equal(p.legacy.tales[i].n,40)
 }
 legacyBank(p,sample());
 if(i===8){assert.equal(p.legacy.tales[i].n,2);legacyBank(p,sample())}
 assert.equal(p.legacy.tales[i].part,2);
 assert.equal(legacyBank(p,sample()),0);assert.equal(legacyLine(sample(),p),'')
}
console.log('All 20 chapters, cumulative goals, chain records and single story rewards passed.');
p=fresh();r=newRun(0,'story',p,29);r.missionDay='2026-12-27';r.phase='lost';r.wave=14;r.travel.found=['hunt','cave','market'];
assert.equal(legacyWeek(r).stamp,'2026-12-21');
assert.equal(legacyBank(p,r),25);
r=newRun(0,'story',p,30);r.missionDay='2026-12-27';r.phase='won';r.wave=19;r.travel.found=['cave'];
assert.equal(legacyBank(p,r),125);
assert.equal(legacyBank(p,{...r,legacyPaid:false}),0);
assert.equal(legacyBank(p,{...r,legacyPaid:false,missionDay:'2026-12-28'}),100);
assert.equal(p.seeds,250);
for(let i=0;i<10;i++){
 p.unlocked.push(i);r=newRun(i,'legend',p,i);r.phase='won';r.wave=19;
 legacyBank(p,r);legacyBank(p,{...r,legacyPaid:false});
 assert.equal(p.legacy.champions.length,i+1);
 assert.equal(legacyRank(p.legacy),[1,1,2,2,2,3,3,3,3,4][i]);
}
assert.equal(newRun(0,'story',p,9).prestige,4);
console.log('Weeks follow start date, including Sunday rollover. Prestige ranks require distinct champions.');
assert(!legacyEquip(p,0));
r=newRun(0,'endless',p,190);r.rareFriends=[0,1,2,1];legacyBank(p,r);
assert.deepEqual(p.legacy.friends,[0,1,2]);
for(let i=0;i<3;i++){
 assert(legacyEquip(p,i));
 r=newRun(0,'story',p,25);
 assert.equal(r.buddy.id,i);assert.deepEqual(r.knownFriends,[0,1,2]);
 r.p.dashCD=2.2;
 r.mobs=[{x:r.p.x,y:r.p.y,boss:false,chill:0},{x:r.p.x,y:r.p.y,boss:true,chill:0}];
 legacyStep(r,23);
 if(i===0)assert.equal(r.seeds,2);
 if(i===1){assert.equal(r.mobs[0].chill,2);assert.equal(r.mobs[1].chill,0)}
 if(i===2)assert(Math.abs(r.p.dashCD-1.2)<1e-6);
 r=newRun(0,'story',p,71);const copy=JSON.parse(JSON.stringify(r));
 for(let state of [r,copy])for(let j=0;j<880;j++)step(state,1/30,Math.cos(j*.041),Math.sin(j*.041));
 assert.deepEqual(r,copy)
}
for(const mode of ['quick','weekly','daily','trial']){
 r=newRun(0,mode,p,4);assert(!r.buddy);assert(!r.prestige);
 const snapshot=JSON.stringify(p);assert.equal(legacyBank(p,r),0);assert.equal(JSON.stringify(p),snapshot)
}
assert(legacyEquip(p,2));assert.equal(p.legacy.equipped,-1);
console.log('Rescues, three combat helpers, deterministic resume, fixed challenges and trial exclusions passed.');
p=fresh();assign(p);r=newRun(0,'story',p,78);r.seeds=123;r.broken=8;r.wave=14;r.phase='lost';
assert.equal(bank(r),160);assert.equal(p.seeds,160);assert.equal(bank(r),160);assert.equal(p.seeds,160);
assert.equal(readProfile().legacy.tales[0].part,1);
console.log('Pause previews and complete banking with simultaneous weekly and chapter rewards passed.');
// Exercise the actual terrace navigation grid and visibility constraints with all
// decorations in place. Start at home, cross the bridge and walk back to town.
const village=fs.readFileSync('bush-guardians/village.js','utf8');
const grid=village.slice(village.indexOf(' const blocks='),village.indexOf(' const actors='));
const navigation=new Function('player','lots','dist',`
 const round=Math.round,extent=[79,481,99,484],terrace=true,shown=()=>true;
 ${grid}
 return {route,blocked}
`);
const plots=[[280,134,41],[395,146,31],[160,147,29],[152,343,29],[118,243,20],[442,244,27],[373,345,23]].map(([x,y,r],id)=>({id,x,y,r}));
const player={x:280,y:265},{route,blocked}=navigation(player,plots,(a,b)=>Math.hypot(a.x-b.x,a.y-b.y));
for(const [x,y] of [[280,467],[205,478],[349,475],[227,155],[280,467],[400,273],[280,251]]){
 const moves=route(x,y);
 for(const next of moves){
  const n=Math.ceil(Math.hypot(next.x-player.x,next.y-player.y));
  for(let j=1;j<=n;j++)assert(!blocked(player.x+(next.x-player.x)*j/n,player.y+(next.y-player.y)*j/n));
  Object.assign(player,next)
 }
 assert.deepEqual(player,{x,y})
}
console.log('Village footpaths, creek bridge and decorated terrace are navigable.');
// Use the shipping UI builders without a canvas or timers. Each screen's
// controls should be connected, including postgame states and locked tales.
const panelMock={querySelectorAll(){return []},scrollTop:0};
const menu=new Function('$','localStorage','relic',require('./source.cjs')+`
 let view;
 popup=(kind,name,body,actions)=>{view={kind,name,body,actions}};
 return (p,tab,id)=>{profile=p;showLegacy(()=>{},tab,id);return view}
`)(()=>panelMock,storage,k=>'<span>'+k+'</span>');
for(const state of [fresh(),p]){
 for(let t=0;t<=3;t++)for(let id=0;id<(t===0?10:1);id++){
  const {body,actions}=menu(state,t,id);
  assert(!/NaN|undefined|\[object Object\]/.test(body));
  for(const [,k] of body.matchAll(/data-do="([^"]+)"/g))assert.equal(typeof actions[k],'function')
 }
}
console.log('Legacy navigation, 10 guardian views and locked state button bindings passed.');
