'use strict';
// Second-season rules. All mutable arena state lives on the run for exact resumes.
Object.assign(gifts,{
 gust:['Gale feather','wing','Push foes away every 6 seconds.',2],
 tide:['Rain stone','frost','Your special leaves a slowing pool.',2],
 spark:['Storm spark','bolt','Call lightning on a foe every 4 seconds.',2],
 thorn:['Barbed bark','claw','Fire a ring of quills when struck.',2],
 shale:['Cracked earth','shield','A dodge ends in a shockwave.',2],
 friend:['Spirit bell','wing','Call a spirit that shoots alongside you.',2],
 glass:['Sunstone','sun','Deal 42% more damage but lose 2 max HP.',1],
 heavy:['Mountain oath','crown','Gain 6 max HP, but move 12% slower.',1],
 comet:['Starfall','star','Your special calls down three falling stars.',1],
 emberheart:['Ember heart','ember','Once per wave, survive a fatal hit with 2 HP.',1],
 feast:['Bush tucker','heart','Heal up to 6 HP now.',999999],
 bounty:['Seed cache','seed','Bank 8 extra seeds for this run.',999999],
 resolve:['Resolve','shield','Gain 1 max HP for the rest of the run.',999999]
});
combos.push(['orbit','gust','Fire twister','Each gust leaves a burning vortex.'],
 ['tide','spark','Live current','Lightning surges through your pools.'],
 ['venom','thorn','Toxic spines','Launch poisonous quills every 4 seconds.'],
 ['shale','blast','Volcanic rift','Dodges leave erupting fissures.'],
 ['frost','crit','Shatter','Critical hits shatter into ice splinters.'],
 ['regen','friend','Spirit army','Summon three extra spirits.']);
const tiers=['Common','Rare','Epic','Legendary'],grades={
 orbit:1,crit:1,ward:1,venom:1,moon:1,blast:1,thorn:1,shale:1,regen:1,
 friend:2,glass:2,heavy:2,tide:1,spark:2,comet:3,emberheart:3
};
const rarity=k=>grades[k]||0;
const miniRun=r=>r.mode==='trial'||r.mode==='quick'||r.mode==='daily'||r.mode==='weekly';
function waveLabel(r){if(r.week)return 'Weekly';return 'Wave '+(r.wave+1)+(r.mode==='endless'?'':miniRun(r)?'/5':'/20')}
function today(){
 const day=Math.floor(Date.now()/86400000),seed=Math.imul(day,1664525)>>>0;
 return {stamp:new Date(day*86400000).toISOString().slice(0,10),seed,hero:(day*5+3)%9,region:day%4}
}
const clearedWaves=r=>r.wave+(['won','gift','region','evolve'].includes(r.phase)?1:0);
const dailyScore=r=>r.kills*10+Math.min(4,clearedWaves(r))*200+(r.phase==='won'?500+20*r.p.hp:0)+r.bestChain*5;
function migrate(r){
 if(!r||r.edition===2)return r;
 if(r.hero===0&&r.evo!==-1&&r.evo<2)r.evo=1-r.evo;
 Object.assign(r,{edition:2,chain:0,bestChain:0,chainTime:0,level:1,xp:0,objects:[],tiles:[],fields:[],timers:{},broken:0,stop:0,terrain:7,cross:8,phoenix:false,drums:0,revived:false});
 for(let e of r.mobs||[])if(e.boss){e.stage=1;e.size=enemies[e.kind][4]}
 compute(r);return r
}
const fieldNotes=[
 'Shelter in a burrow when branches fall.',
 'Dodge across the hot sand. Watch for dust devils.',
 'Vines slow you. Avoid the poison blooms.',
 'Watch the tide. Move to solid ground.'
];
function prepareLand(r){
 const i=r.region;
 r.fields=[];r.timers={};r.terrain=6;r.revived=false;r.stop=0;r.chain=0;r.chainTime=0;
 const corners=[[183,151],[638,180],[190,470],[606,459],[435,412]];
 r.objects=corners.map(([x,y],n)=>({x:x+(roll(r)-.5)*42,y:y+(roll(r)-.5)*45,id:n,hp:2,type:['stump','stone','vine','reed'][i]}));
 r.tiles=[{x:241,y:337},{x:532,y:216},{x:471,y:480}].map((a,n)=>({...a,kind:i,rad:i===0?32:i===1?36:48,offset:n*1.9}));
 r.swirl=null;
 r.cross=r.week?2.3:r.activeBoss?4:8+(r.wave%3);
}
function offer(r){
 let all=Object.keys(gifts).filter(k=>(k!=='returner'||r.fusion)&&(r.buffs[k]||0)<gifts[k][3]&&k!=='feast'&&k!=='bounty'&&k!=='resolve'&&(k!=='glass'||r.p.max>3));
 if(all.length<3)all.push('feast','bounty','resolve');
 const fresh=all.filter(k=>!r.choices.includes(k));if(fresh.length>=3)all=fresh;
 r.choices=[];
 while(r.choices.length<3&&all.length){
  let weights=all.map(k=>{
   let w=[11,7,4,1.4][rarity(k)];
   if(r.wave>=5&&rarity(k)>1)w*=1.7;
   if(!r.buffs[k]&&combos.some(([a,b])=>(a===k&&r.buffs[b])||(b===k&&r.buffs[a])))w*=1.8;
   return w
  });
  let value=roll(r)*weights.reduce((a,b)=>a+b,0),idx=weights.findIndex(w=>(value-=w)<=0);
  r.choices.push(all.splice(idx,1)[0])
 }
 fusionOffer(r)
}
function evolved(r,hero,branch){return r.hero===hero&&r.evo===branch}
function pulse(r,name,interval,dt){
 const t=r.timers;t[name]=(t[name]??interval)-dt;
 if(t[name]<=0){t[name]+=interval;return true}return false
}
function ground(r,kind,p,rad,life,power){
 if(r.fields.length<20)r.fields.push({kind,x:p.x,y:p.y,rad,t:life,max:life,cd:0,power})
}
function sparkStrike(r,target,power){
 if(!target)return;
 effect(r,'bolt',{x:target.x+19,y:target.y-139},.27,{color:'#9ef6ff',end:{x:target.x,y:target.y-10}});hit(r,target,power,70)
}
function shrapnel(r,n,dmg,c){
 for(let i=0;i<n;i++)shoot(r,'quill',i*TAU/n,220,166,dmg,c,true,'spines')
}
function empowered(r){
 let p=r.p,b=r.buffs,s=r.stats;
 // Timers are serialised mid-wave and reset in prepareLand.
 if(evolved(r,0,0)&&(!r.timers.fortress||!tuning(r))){
  if(tuning(r))r.timers.fortress=1;
  p.wards=Math.min((b.ward||0)+1,p.wards+1)
 }
 if(b.tide||evolved(r,3,1))ground(r,'tide',p,85,4.2,1.5*(b.tide||1));
 if(evolved(r,4,0)||evolved(r,5,0))ground(r,'vine',p,95,4,3.1);
 if(evolved(r,7,2))shrapnel(r,13,s.power,'#ffe567');
 if(b.comet)for(let i=0;i<3;i++){
  let t=r.mobs[i]||p;ground(r,'star',t,67,.82,12)
 }
 smash(r,p,148,2)
}
function smash(r,p,rad,n){
 for(let a of r.objects){
  if(a.hp<=0||dist(a,p)>rad)continue;
  a.hp-=n;effect(r,'burst',a,.31,{color:'#ffc863'});
  if(a.hp<=0){
   r.broken++;sound('seed');
   dropLoot(r,'seed',a,-1);dropLoot(r,a.id%2===0?'heart':'seed',a,1)
  }
 }
}
function earnXP(r,e){
 r.chainTime=2.7;r.chain++;r.bestChain=Math.max(r.bestChain,r.chain);
 r.xp+=e.boss?8:e.elite?4:1;
 if(!r.trial&&r.chain%10===0){addSeed(r,2);effect(r,'text',r.p,.83,{label:r.chain+' chain  +2',color:'#ffe587'})}
 if(r.xp>=xpNeed(r)){
  r.xp-=xpNeed(r);r.level++;compute(r);effect(r,'ring',r.p,.4,{rad:67,color:'#83ffc2'});
  effect(r,'text',r.p,.87,{label:'Lv '+r.level+'  +3% power',color:'#90ffb8'});sound('clear')
 }
}
function xpNeed(r){return 14+6*r.level}
function tidalRadius(r,a){return a.rad+(a.kind===3?Math.sin(r.clock*1.25+a.offset)*23:0)}
function inTile(r){return r.tiles.some(v=>dist(r.p,v)<tidalRadius(r,v))}
function tickLand(r,dt){
 const b=r.buffs,p=r.p,s=r.stats,i=r.region;
 r.chainTime-=dt;if(r.chainTime<=0)r.chain=0;
 r.terrain-=dt;
 // A fixed, telegraphed line across the path. Once it appears the
 // player can stop, turn away, go round the end or dodge through.
 const wild=r.mode==='wild'||r.mode==='legend';
 if(!r.assist&&(r.week||r.wave>=4||wild&&r.wave>=2)&&(r.cross-=dt)<=0){
  r.cross=r.week?5.7:r.mode==='legend'?7.5-i*.7:r.activeBoss?9-i:wild?10-i:14-i*1.3;
  const delay=1.08,lead=p.walk?s.speed*.94:0;
  const turn=r.bush?.spin||0;
  // Aim at the arc of a repeated turn. Once the warning appears the line stays fixed.
  const angle=turn?Math.atan2(p.dy,p.dx)+turn*.48:0;
  const dx=turn?Math.cos(angle):p.dx,dy=turn?Math.sin(angle):p.dy;
  const x=p.x+dx*lead,y=p.y+dy*lead;
  for(let j=-2;j<=2;j++)area(r,x-dy*j*43,y+dx*j*43,30,'#ff704e',delay).cross=true;
  if(!r.warnedLine){announce(r,'Turn or dodge past the red line!',1.5);r.warnedLine=true}
 }
 if(r.terrain<=0){
  r.terrain=r.assist?10:8;
  if(i===0){
   let horizontal=Math.floor(r.clock/8)%2===0;
   for(let j=-2;j<=2;j++){
    let q=area(r,p.x+(horizontal?j*44:0),p.y+(horizontal?0:j*44),23,'#ff9666',1.58);
    q.branch=true
   }
  }
  if(i===1)r.swirl={x:p.x>W/2?W-64:64,y:p.y,dx:p.x>W/2?-120:120,t:6};
  if(i===2)for(let v of r.tiles)area(r,v.x,v.y,61,'#d291fb',1.66,2.2);
  if(i===3)for(let v of r.tiles)area(r,v.x,v.y,64,'#ff79ad',1.4);
 }
 if(r.swirl){
  let a=r.swirl;a.x+=a.dx*dt;a.t-=dt;
  if(dist(p,a)<28)hurt(r,1);
  if(a.t<=0)r.swirl=null
 }
 if(i===1&&inTile(r)&&pulse(r,'sand',1.2,dt))hurt(r,1);
 if(p.dash>0){
  smash(r,p,40,2);
  if(evolved(r,0,1)&&pulse(r,'magma',.052,dt))ground(r,'fire',p,35,2.2,2.2)
 }
 if(b.gust&&pulse(r,'gust',6,dt)){
  shock(r,p,116,2*b.gust,'#9affe8',390);
  if(b.orbit)ground(r,'fire',p,93,3.2,3.5)
 }
 if(b.spark&&pulse(r,'spark',4,dt))sparkStrike(r,r.mobs.find(e=>e.arm<=0),7*b.spark);
 if(b.thorn&&b.venom&&pulse(r,'toxic',4,dt))shrapnel(r,9,2.7,'#ddee63');
 if(b.friend&&pulse(r,'friend',1.7,dt)){
  let n=b.friend+(b.regen?3:0);
  for(let j=0;j<n;j++){
   let a=spiritPos(r,j,n),m=r.mobs[j%r.mobs.length];
   if(m&&dist(a,m)<248){effect(r,'bolt',a,.21,{end:{x:m.x,y:m.y-12},color:'#8fffee',bounce:true});hit(r,m,2.1)}
  }
 }
 for(let f of r.fields){
  f.t-=dt;f.cd-=dt;
  if(f.cd>0)continue;
  if(f.kind==='star'){if(f.t<=.07){shock(r,f,f.rad,f.power,'#ffcf5f');f.t=0}continue}
  f.cd=.49;
  let charged=f.kind==='tide'&&b.spark;
  for(let e of r.mobs)if(dist(e,f)<f.rad+e.r){
   if(f.kind==='tide'||f.kind==='vine')e.chill=1;
   if(f.kind==='fire')e.ember=.8;
   if(charged)sparkStrike(r,e,3);
   hit(r,e,f.power)
  }
 }
 r.fields=r.fields.filter(f=>f.t>0)
}
function spiritPos(r,i,n){let a=r.total*2+i*TAU/n;return{x:r.p.x+42*Math.cos(a),y:r.p.y-20+26*Math.sin(a)}}
function bossStages(r,e,dt){
 let i=r.region,stage=e.hp/e.max<.28?3:e.hp/e.max<.65?2:1;
 if(stage>(e.stage||1)){
  e.stage=stage;e.cast=.3;r.shake=.15;sound('rumble');
  announce(r,['','Awakening','Phase II','Last stand'][stage]+' · '+['Earthquake','Wildfire','Rising flood','Root storm'][i],1.6);
  if(r.bush)livingPhase(r,e);
  effect(r,'phase',e,.7,{region:i,color:'#ff9bda'});
  if(r.week||i>0&&!r.assist&&!miniRun(r)){
   // Telegraph an eruption centred on the boss. The circle is fixed.
   area(r,e.x,e.y,76+10*i,'#ff4569',1.42).nova=true;
   e.nova=1.42;e.novaX=e.x;e.novaY=e.y
  }
  if(i===0){
   for(let v of r.objects)if(v.hp>0){area(r,v.x,v.y,50,'#ffa04c',1.4);smash(r,v,4,2)}
  }else if(i===1)for(let j=-2;j<=2;j++)area(r,r.p.x+65*j,r.p.y,29,'#ff7443',1.36,1.35);
  else if(i===2)for(let v of r.tiles)v.rad+=14;
  else for(let j=0;j<stage&&fitsGroup(r);j++)spawnMob(r,stage===2?'bat':'thorn');
 }
 if(e.nova>0){
  e.nova-=dt;
  if(e.nova<=0){
   const count=i===3?16:12;
   const origin={x:e.novaX,y:e.novaY,boss:true,stage:e.stage};
   for(let j=0;j<count;j++)hostile(r,origin,TAU*j/count,135)
  }
 }
 if(i===1&&e.dash>0&&pulse(r,'trail',.085,dt))area(r,e.x,e.y,23,'#ff8234',.64,1.5);
 if(e.dive>0){
  e.dive-=dt;if(e.dive<=0){e.x=e.landX;e.y=e.landY;e.arm=0;e.cast=1.1;effect(r,'burst',e,.58,{color:'#97f6ff'})}
  return true
 }
 return false
}
