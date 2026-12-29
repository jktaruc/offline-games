'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=require('./source.cjs');
const {
 heroes,fresh,newRun,step,special,dodge,compute,spawnMob,hostile,move,talentLabel,talentSkin,talentProgress,chooseTalent
}=new Function('$',src+'\nreturn {heroes,fresh,newRun,step,special,dodge,compute,spawnMob,hostile,move:talentAction,talentLabel,talentSkin,talentProgress,chooseTalent}')(()=>null);
const saved=o=>JSON.parse(JSON.stringify(o));
const valid=o=>{
 if(typeof o==='number')assert(Number.isFinite(o));
 else if(o&&typeof o==='object')Object.values(o).forEach(valid)
};
const p=fresh();
for(let id=0;id<heroes.length;id++){
 if(!p.unlocked.includes(id))p.unlocked.push(id);
 assert(!chooseTalent(p,id,'branch',1));
 assert(!chooseTalent(p,id,'skin'));
 p.forms.push(id*3);
 assert.equal(talentLabel(p,id),'Talents · 1 ready');
 assert(chooseTalent(p,id,'branch',1));
 assert(!chooseTalent(p,id,'leaf',1));
 p.forms.push(id*3+2);
 assert(chooseTalent(p,id,'leaf',1));
 assert.equal(talentLabel(p,id),'Talents');
 p.forms.push(id*3+1);
 assert(!chooseTalent(p,id,'skin'));
 p.masters.push(id);
 assert(chooseTalent(p,id,'skin'));assert(talentSkin(p,id));
 const first=newRun(id,'story',p,100);
 assert.equal(first.skin,true);assert.equal(first.talent.branch,1);assert.equal(first.talent.leaf,1);
 assert(chooseTalent(p,id,'branch',2));assert.equal(talentProgress(p,id).leaf,0);
 assert(chooseTalent(p,id,'skin'));
 assert.deepEqual(first.talent,{branch:1,leaf:1});assert.equal(first.skin,true);
 assert(chooseTalent(p,id,'branch',0));assert.equal(talentLabel(p,id),'Talents · 2 ready');
 assert(!chooseTalent(p,id,'leaf',1));
 const q=saved(p);q.unlocked=q.unlocked.filter(i=>i!==id);
 assert(!chooseTalent(q,id,'branch',1));assert(!chooseTalent(q,id,'skin'));
 const empty=newRun(id,'story',p,110);
 assert(!empty.talent);assert(!empty.skin);
 assert(chooseTalent(p,id,'skin'));
 for(const branch of [1,2]){
  assert(chooseTalent(p,id,'branch',branch));
  for(const leaf of [1,2]){
   assert(chooseTalent(p,id,'leaf',leaf));
   let r=newRun(id,'story',p,110);
   assert.deepEqual(r.talent,{branch,leaf});assert(r.skin);
   assert.notDeepEqual(r.stats,empty.stats);
   const a=saved(r.stats);compute(r);assert.deepEqual(a,r.stats);
   const enemy=spawnMob(r,'wisp');
   enemy.arm=0;enemy.x=r.p.x+33;enemy.y=r.p.y;enemy.hp=100;
   hostile(r,enemy,0);r.p.dashCD=2;r.p.cd=2;
   r.objects[0].x=r.p.x+180;r.objects[0].y=r.p.y;
   r.drops.push({kind:'seed',x:r.p.x+44,y:r.p.y,t:9,life:13});
   let triggerCount=0;
   for(const event of ['special','dodge']){
    const check=saved(r);move(check,event);
    if(JSON.stringify(check)!==JSON.stringify(r))triggerCount++;
    valid(check)
   }
   assert.equal(triggerCount,1,'trigger mismatch for '+id+'/'+branch+'/'+leaf);
   r.p.dashCD=r.p.cd=0;
   const resume=saved(r);
   for(const state of [r,resume]){
    for(let frame=0;frame<225;frame++){
     if(frame%70===23)dodge(state,1,-.5);
     if(frame%95===0)special(state);
     step(state,1/30,Math.cos(frame/30),Math.sin(frame/30))
    }
    valid(state)
   }
   assert.deepEqual(r,resume);
   assert.equal(r.skin,true)
  }
 }
}
assert.equal(p.seeds,0);
console.log('Guardian progression, fair respec, skin gates, '+heroes.length*4+' build effects and deterministic resumes passed.');
for(const mode of ['weekly','daily']){
 const original=fresh(),a=newRun(0,mode,original,44),b=newRun(1,mode,p,58);
 assert(b.skin&&!a.skin);assert(!b.talent);
 for(let t of [a,b]){
  dodge(t,.7,-.7);special(t);
  for(let n=0;n<210;n++)step(t,1/30,.52,.3)
 }
 b.skin=false;
 assert.deepEqual(a,b)
}
const old=fresh();delete old.talents;
const r=newRun(0,'story',old,22);
delete r.skin;delete r.talent;
compute(r);dodge(r,1,0);special(r);valid(r);
console.log('Daily and weekly parity, cosmetic-only rendering state and legacy saves passed.');
