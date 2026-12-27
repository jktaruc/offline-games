'use strict';
const assert=require('node:assert/strict');
const src=require('./source.cjs');
const {fresh,newRun,step,startWave,spawnMob,defeat,bushEvents,livingStep,livingStatus,livingAim,hit,harvest,legacyBank,waveEnd,bossStages}=
 new Function('$','localStorage',src+'\nreturn {fresh,newRun,step,startWave,spawnMob,defeat,bushEvents,livingStep,livingStatus,livingAim,hit,harvest,legacyBank,waveEnd,bossStages}')(()=>null,{});
function venture(wave,mode='story',seed=314){
 const r=newRun(0,mode,fresh(),seed);
 r.wave=wave;startWave(r);return r
}
for(const key of ['weekly','daily','trial','quick']){
 const r=newRun(2,key,fresh(),4);
 assert(!r.bush&&livingStatus(r)==='');
 assert(!spawnMob(r,'wisp').role)
}
for(let seed=0;seed<50;seed++){
 const r=newRun(1,'story',fresh(),seed);
 const order=[];
 for(let i=0;i<20;i++){
  r.wave=i;startWave(r);
  if(i%5===2||i%5===3){
   const a=r.bush.scene;
   assert(a.start>=7&&a.start<=14);assert.notEqual(order.at(-1),a.kind);
   order.push(a.kind)
  }else assert.equal(r.bush.scene,null)
 }
 assert.equal(order.length,8);assert.equal(new Set(order.slice(0,5)).size,5)
}
function begin(kind){
 const r=venture(7),a=r.bush.scene;
 Object.assign(a,{kind,left:bushEvents[kind][2],start:0});
 r.p.inv=0;r.knownFriends=[0,2];
 livingStep(r,1/30);
 assert.equal(a.phase,'live');
 assert(livingStatus(r).length>1);
 return [r,a]
}
for(const kind in bushEvents){
 const [r,a]=begin(kind);
 const resumed=JSON.parse(JSON.stringify(r));
 for(const t of [r,resumed]){
  for(let j=0;j<98;j++)step(t,1/30,Math.cos(j/37),Math.sin(j/37))
 }
 assert.deepEqual(r,resumed,kind+' resume diverged');
 assert(!JSON.stringify(r).includes('NaN'))
}
{
 const [r,a]=begin('rescue');
 assert.equal(a.pet,1);r.p.hp=3;
 Object.assign(r.p,{x:a.x,y:a.y});livingStep(r,.01);livingStep(r,.01);
 assert.equal(a.phase,'done');assert.equal(r.p.hp,5);
 assert.deepEqual(r.rareFriends,[1]);assert.equal(r.seeds,4);
 const p=fresh();legacyBank(p,r);assert.deepEqual(p.legacy.friends,[1]);
 assert(!livingStatus(r))
}
{
 const [r,a]=begin('fire');
 for(let i=0;i<176;i++)livingStep(r,1/30);
 assert(r.zones.filter(z=>z.fire).length>10);
 assert(r.zones.every(z=>z.t>=1.4&&z.ongoing>3&&z.rad<30));
 for(let i=0;i<190;i++)livingStep(r,1/30);
 assert.deepEqual(r.bushFinds,['fire']);assert.equal(r.seeds,3)
}
for(const gap of [false,true]){
 const [r,a]=begin('flood'),before=r.p.hp;
 if(gap)r.p.y=a.gap;
 for(let j=0;j<300;j++)livingStep(r,1/30);
 assert.equal(r.p.hp,before-(gap?0:1));assert.equal(r.seeds,gap?5:0)
}
{
 const [r,a]=begin('carrier'),m=r.mobs.find(e=>e.id===a.target);
 assert.equal(m.role,'carrier');defeat(r,m);defeat(r,m);
 assert.equal(r.seeds,12);assert.deepEqual(r.bushFinds,['carrier']);
 const [late,b]=begin('carrier');livingStep(late,14);
 assert.equal(late.seeds,0);assert.equal(b.phase,'expired');assert(late.mobs[0].dead)
}
{
 const [r,a]=begin('invasion');
 const invaders=r.mobs.filter(m=>m.invader);
 assert.equal(invaders.length,2);defeat(r,invaders[0]);assert.equal(r.seeds,0);
 defeat(r,invaders[1]);assert.equal(r.seeds,10);assert.equal(a.down,2)
}
console.log('Five event types, 50 route-safe decks, single payouts, rescues, misses and deterministic mid-event saves passed.');
{
 const r=venture(6);r.p.walk=true;
 for(let j=0;j<90;j++){
  r.p.dx=Math.cos(j/30);r.p.dy=Math.sin(j/30);livingStep(r,1/30)
 }
 assert(r.bush.spin>.85);r.p.dx=-r.p.dx;r.p.dy=-r.p.dy;livingStep(r,1/30);assert(!r.bush.spin);
 const a=spawnMob(r,'bat'),g=spawnMob(r,'thorn'),m=spawnMob(r,'wisp');
 for(const e of [a,g,m])Object.assign(e,{x:200,y:300,arm:0,hp:20,max:20,elite:false,armour:0});
 Object.assign(g,{role:'guard',shield:2});livingAim(r,g,0,155,.01);
 assert.equal(a.guardedBy,g.id);
 hit(r,a,5);assert.equal(a.hp,18);hit(r,g,5);assert.equal(g.shield,0);
 hit(r,a,5);assert.equal(a.hp,13);
 Object.assign(m,{role:'medic',mend:0});livingAim(r,m,0,126,.03);assert.equal(a.hp,16);
 Object.assign(a,{role:'flank',side:1,hp:5});assert.notEqual(livingAim(r,a,0,168,.03),0);
 livingAim(r,a,0,51,.02);assert(a.retreat>0)
}
{
 const basic=venture(19,'wild'),r=venture(19,'legend');
 r.seeds=10;assert.equal(harvest(r),30);
 const boss=r.mobs[0];assert(boss.plates>basic.mobs[0].plates&&boss.max>basic.mobs[0].max);
 boss.arm=0;const n=boss.plates*2;hit(r,boss,n);
 assert.equal(boss.plates,0);assert(boss.breach>0&&boss.hp<boss.max);
 boss.hp=boss.max*.63;bossStages(r,boss,.02);assert.equal(boss.stage,2);assert(boss.plates>0);
 defeat(r,boss);waveEnd(r);assert.equal(r.phase,'won')
}
console.log('Turn prediction, flanking, retreat, shield interceptions, healing, boss plates and Legendary completion passed.');
{
// Exercise each quality level on a mock canvas. Actual presentation still needs visual QA.
const fs=require('node:fs');
const drawSrc=['draw','fx','daylight'].map(k=>fs.readFileSync('bush-guardians/'+k+'.js','utf8')).join('\n');
let depth=0,count=0;
const proxy=new Proxy({},{
 get(o,k){if(k==='getContext'||k==='createRadialGradient')return ()=>proxy;
 if(k==='save')return ()=>depth++;
 if(k==='restore')return ()=>{assert(depth>0);depth--};
 return (...args)=>{count++;for(let x of args)if(typeof x==='number')assert(Number.isFinite(x),String(k)+' '+String(x))}},
 set(o,k,v){if(typeof v==='number')assert(Number.isFinite(v),String(k)+' '+String(v));return true}
});
const document={getElementById:()=>proxy,createElement:()=>proxy};
const code=`
VW=310;VH=675;profile=fresh();
const cam={x:200,y:0};
function expose(r){
 livingGround(r,r.total,cam,profile.settings.quality);
 for(let z of r.zones)zone(z,r.total);
 for(let e of r.mobs){
  if(e.role||e.wildBoss)livingInsignia(e,e.x,e.y,r.total);
  if(e.wildBoss&&e.stage>1)bossMantle(e,e.x,e.y,r.total)
 }
}
for(let q of [0,1,2]){
 profile.settings.quality=q;
 for(let kind in bushEvents){
  const r=newRun(0,'story',profile,334);
  r.wave=7;startWave(r);r.p.inv=1000;
  const a=r.bush.scene;Object.assign(a,{kind,left:bushEvents[kind][2],start:0});
  for(let i=0;i<460;i++){
   step(r,1/30,Math.sin(i/31),Math.cos(i/31));
   if(i%17===0)expose(r)
  }
  r.phase='won';finisher(r,.55)
 }
 for(let j=4;j<20;j+=5){
  const r=newRun(0,'legend',profile,225);r.wave=j;startWave(r);
  const e=r.mobs[0];e.hp=e.max*.6;bossStages(r,e,.01);e.t=1;expose(r);
  e.hp=e.max*.2;bossStages(r,e,.01);e.t=2;expose(r)
 }
}
`;
new Function('document','Image',drawSrc+'\n'+src+'\n'+code)(document,class {});
assert.equal(depth,0);assert(count>500);
console.log('Three graphics settings passed finite-coordinate and canvas-state checks.');
}
