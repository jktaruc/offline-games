const assert=require('node:assert/strict');
const {fresh,newRun,modeOpen,recipes,heroes,spawnMob,startWave,fusionStep,fusionCheck,fusionHint,fusionLine,step,deal,takeChoice,compute,bank,assign}=new Function('$','localStorage',require('./source.cjs')+'\nreturn {fresh,newRun,modeOpen,recipes,heroes,spawnMob,startWave,fusionStep,fusionCheck,fusionHint,fusionLine,step,deal,takeChoice,compute,bank,assign:p=>profile=p}')(()=>null,{setItem(){}});
const p=fresh();assign(p);
assert(!modeOpen(p,'trial'));assert(!modeOpen(p,'wild'));assert(!modeOpen(p,'legend'));
p.wins=1;assert(modeOpen(p,'wild'));p.wild=1;assert(modeOpen(p,'legend'));
for(const mode of ['quick','daily','weekly','trial']){
 const r=newRun(0,mode,p,503);assert(!r.fusion);
 for(let i=0;i<30;i++){deal(r);assert(!r.choices.includes('returner'))}
}
for(const [i,d] of recipes.entries()){
 const r=newRun(9,'legend',p,42+i);r.wave=2;r.phase='evolve';
 r.buffs[d.parts[0]]=1;
 assert.equal(fusionHint(r,d.parts[1]),'');assert.equal(fusionLine(r),'');
 const evolved=JSON.parse(JSON.stringify(r));takeChoice(evolved,0);
 assert(fusionHint(evolved,d.parts[1]).includes(d.name));
 assert(fusionLine(evolved).includes(d.name));
 r.buffs[d.parts[1]]=1;fusionCheck(r);assert(!r.fusion.active.length);
 assert.equal(fusionHint(r,null,true),'');assert.equal(fusionLine(r),'');
 takeChoice(r,1);
 assert.deepEqual(r.fusion.active,[i]);fusionCheck(r);assert.equal(r.fusion.active.length,1);
 const e=spawnMob(r,'wisp');Object.assign(e,{arm:0,x:r.p.x+60,y:r.p.y,hp:500,ice:0,ember:0});
 r.fusion.cd[0]=0;fusionStep(r,.02);
 const {shots}=new Function('$',require('./source.cjs')+'\nreturn {shots}')(()=>null);
 for(let j=0;j<14;j++){shots(r,1/60);fusionStep(r,1/60)}
 assert(e.hp<500,d.name);
 if(i===2)assert(e.ember>0);if(i===1)assert(e.poison>0);if(i===3)assert(e.ice>0);
 const copy=JSON.parse(JSON.stringify(r));
 for(const t of [copy,r])for(let j=0;j<120;j++)step(t,1/30,.6,-.3);
 assert.deepEqual(JSON.parse(JSON.stringify(r)),JSON.parse(JSON.stringify(copy)));
 r.phase='lost';bank(r);assert(p.forged.includes(i));
 for(const j of [0,1])if(d.native[j]!=null){
  const x=newRun(d.native[j],'story',p,18);x.evo=0;x.buffs[d.parts[1-j]]=1;fusionCheck(x);assert(x.fusion.active.includes(i))
 }
}
assert(p.achieved.includes(16));
let r=newRun(0,'story',p,66);r.evo=0;for(const d of recipes)for(const part of d.parts)r.buffs[part]=1;
fusionCheck(r);assert.equal(r.fusion.active.length,2);
console.log('Weapon recipes, native abilities, combat damage, burns, poison, freeze, awards, two slots and reload passed.');
