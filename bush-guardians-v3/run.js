// Serialisable run state. All gameplay randomness uses the run seed.
// Mid-wave saves and the headless tests use exactly the same simulation.
function roll(r){r.seed=(Math.imul(1664525,r.seed)+1013904223)>>>0;return r.seed/4294967296}
function randomOf(r,list){return list[Math.floor(roll(r)*list.length)]}
function sound(name){if(typeof cue==='function')cue(name)}
function announce(r,text,life=2.3){r.note=text;r.noteTime=life}
function newRun(hero,mode,profile,seed=Date.now()>>>0){
 const d=today(),source=profile,week=mode==='weekly'?weeklyTrial():null;
 if(week){hero=week.hero;seed=week.seed;profile=fresh()}
 if(mode==='daily'){hero=d.hero;seed=d.seed;profile=fresh()}
 let h=heroes[hero],l=profile.levels,life=h.hp+l[0]+(profile.settings.assist?4:0);
 const r={missionDay:d.stamp,specials:0,dodges:0,day:mode==='daily'?d:null,hero,seed,mode,assist:profile.settings.assist,levels:l.slice(),wave:0,region:0,total:0,kills:0,seeds:0,pickups:0,rerolls:1+l[4],stats:{},seen:{},clears:[],evo:-1,pals:[],nextId:0,buffs:{},strikes:0,bossWins:0,choices:[],p:{x:W/2,y:H/2,hp:life,max:life,face:1,dx:1,dy:0},phase:'fight'};
 if(week)setupTrial(r,week);
 routeSetup(r,source);talentSetup(r,source);legacySetup(r,source);fusionSetup(r);
 if(['story','wild','endless','legend'].includes(mode))livingSetup(r);
 migrate(r);startWave(r);return r
}
function compute(r){
 let h=heroes[r.hero],e=r.evo,b=r.buffs,lv=r.levels;
 r.stats={power:h.power*(1+.03*(r.level-1))*(b.glass?1.42:1)*(1+.06*lv[1])*(1+.18*(b.might||0))*(r.assist?1.15:1),speed:h.speed*(b.heavy?.88:1)*(1+.12*(b.swift||0)),rate:h.rate*.87**(b.speed||0),
  cd:h.cd*.85**(b.focus||0)*(1-.05*lv[2])*(r.hero===7&&e===2?.5:1),
  range:h.range*(1+.16*(b.reach||0))+(r.hero===6&&e===1?22:0),
  dodge:3.2*.8**(b.moon||0)*(r.hero===1&&e===1?.5:1),
  crit:.06+.12*(b.crit||0)+(r.hero===6&&e===2?.25:0),
  orbit:(b.orbit||0)+(r.hero===7&&e===1?3:0),pull:42+(b.suck||0)*50};
 if(r.travel?.power)r.stats.power*=1.12;
 talentStats(r);
}
function waveNo(r){return r.wave%5+1}
function addSeed(r,n){r.seeds+=n}
function harvest(r){return Math.floor(r.seeds*(1+r.levels[3]*.15)*(r.mode==='legend'?3:r.mode==='wild'?2:1))-(r.spent||0)}
function heal(r,n,picked=false){let p=r.p,before=p.hp;p.hp=Math.min(p.max,p.hp+n);if(p.hp>before)effect(r,'heal',p,.65,{num:p.hp-before,picked})}
// Normal difficulty only. Campaign rows use region indices, Quick Hunt uses
// wave indices. Health and spawn intervals multiply the existing mode curves.
// Spacing larger packs leaves a route out without shortening hazard warnings.
const mobCap=36;
const difficulty={
 story: {reflect:[10,8,6,4],health:[1,1.15,1.30,1.45],extra:[0,1,1,2],recovery:0},
 quick: {health:[1,1,1.15,1.22,1.35],extra:[0,0,1,1,0]},
 wild:  {health:[1,1.10,1.18,1.25],recovery:1},
 legend:{health:[1,1.05,1.10,1.15]}
};
function tuning(r){
 // Leave the grove alone, including Wombat's original shield behaviour.
 if(r.assist||(r.mode==='quick'?r.wave<2:!r.region))return null;
 return difficulty[r.mode]
}
function fitsGroup(r,size=1){return !tuning(r)||r.mobs.length+size<=mobCap}
function curveIndex(r){return r.mode==='quick'?r.wave:r.region}
function healthScale(r){return tuning(r)?.health[curveIndex(r)]??1}
function startWave(r){
 const quick=miniRun(r);r.region=r.week?r.week.region:r.day?r.day.region:quick?(r.wave===4?3:0):Math.floor(r.wave/5)%4;
 Object.assign(r,{phase:'fight',clock:0,spawn:.45,tickNo:0,zoneCD:5.1,over:false,mobs:[],effects:[],bullets:[],drops:[],zones:[],pod:null,regen:0,quakes:[],note:'',noteTime:0,compTime:[1,2,8,2],activeBoss:!!r.week||waveNo(r)===5,duration:quick?18:32+waveNo(r),waveKills:0,shake:0});
 Object.assign(r.p,{x:W/2,y:H/2,inv:1.1,cd:0,at:0,dashCD:0,dash:0,flash:0,swing:0,rage:0,wards:r.buffs.ward||0,walk:false});
 prepareLand(r);
 if(r.activeBoss)spawnMob(r,biomes[r.region].boss,true);
 if(waveNo(r)===2&&!r.pals.includes(r.region))r.pod={x:W/2-116,y:H/2-78,id:r.region};
 announce(r,r.activeBoss?biomes[r.region].title+' approaches':r.pod?'Touch the golden cage to rescue a friend':r.wave===0?'Keep moving · Attacks are automatic':waveNo(r)===1?biomes[r.region].name:fieldNotes[r.region],2.5);
 routeStart(r);if(r.bush)livingWave(r);rivalWave(r)
}
function effect(r,kind,p,time,props={}){
 if(r.effects.length<110)r.effects.push({kind,x:p.x,y:p.y,t:time,max:time,...props})
}
function waveEnd(r){
 if(r.phase!=='fight')return;
 let boss=r.activeBoss;
 for(let e of r.mobs)if(e.hunt?.carrying)addSeed(r,1);
 for(let d of r.drops)if(d.kind==='seed')addSeed(r,1);
 r.drops=[];r.mobs=[];r.bullets=[];r.zones=[];r.pod=null;
 addSeed(r,boss?14:3);if(boss){r.bossWins++;r.clears.push(r.region)}
 if(r.week||r.mode!=='endless'&&r.wave===(miniRun(r)?4:19)){r.phase='won';sound('win');return}
 // Spring pays out on even waves. Assist keeps its full recovery.
 const restore=r.assist?(boss?6:2)+r.levels[5]:(boss?4:r.wave<4?2:1)+(r.wave%2?r.levels[5]:0);
 heal(r,restore+(tuning(r)?.recovery||0));r.phase=boss?'region':r.wave===2?'evolve':'gift';if(r.phase==='gift')deal(r);else if(r.phase==='region')prepareFork(r);sound('clear')
}
function deal(r){
 offer(r)
}
function takeChoice(r,i){
 if(r.phase==='gift'){
  let k=r.choices[i];if(!k)return;
  r.buffs[k]=(r.buffs[k]||0)+1;
  if(k==='life'){r.p.max+=3;heal(r,4)}
  if(k==='swift')heal(r,2);
  if(k==='resolve'){r.p.max++;heal(r,1)}
  if(k==='feast')heal(r,6);if(k==='bounty')addSeed(r,8);
  if(k==='glass'){r.p.max=Math.max(1,r.p.max-2);r.p.hp=Math.min(r.p.hp,r.p.max)}
  if(k==='heavy'){r.p.max+=6;heal(r,6)}
 }else if(r.phase==='evolve'){
  if(!heroes[r.hero].evos[i])return;
  r.evo=i;let add=evolved(r,0,0)?5:i===1?({4:3,5:6}[r.hero]||0):0;r.p.max+=add;heal(r,add)
 }else if(r.phase!=='region')return;
 let transform=r.phase==='evolve';r.wave++;compute(r);startWave(r);fusionCheck(r);
 if(transform){announce(r,heroes[r.hero].evos[i][0]+'!',2.3);effect(r,'ascend',r.p,1.1,{color:['#ffbb51','#7dffb1','#bca0ff'][i]});r.p.inv=2}
}
function spawnMob(r,kind,boss=false,alpha=false){
 let a=enemies[kind],index=miniRun(r)?0:r.region,f=r.mode==='legend'?1.49+r.region*.14:r.mode==='wild'?1.26+r.region*.1:r.mode==='endless'?1+r.wave*.044:1,stage=waveNo(r);
 let x=W/2,y=147;
 if(!boss){
  for(let i=0;i<12;i++){let angle=roll(r)*TAU,d=151+roll(r)*58;x=clamp(r.p.x+Math.cos(angle)*d,51,W-51);y=clamp(r.p.y+Math.sin(angle)*d,69,H-51);if(len(x-r.p.x,y-r.p.y)>133)break}
 }
 const hunter=hunterKinds.has(kind);
 let elite=hunter?alpha:!boss&&r.wave>2&&roll(r)<.045+index*(r.assist?.026:.039);
 let hp=(boss&&miniRun(r)?138:a[2])*(boss?1:1+index*.29+(stage-1)*.058)*(elite?1.9:1)*f;
 if(boss&&!r.assist&&miniRun(r))hp*=1.12;
 if(!miniRun(r)&&!r.assist)hp*=1+index*(boss?.116:.1)+(index===3?(boss?.15:.1):0);
 hp*=healthScale(r); // livingRole derives boss plates from the final maximum.
 let e={shell:kind==='beetle',stage:1,kind,x,y,boss,elite,hp,max:hp,v:a[3]*(1+index*(r.assist?.088:.135))*(r.mode==='legend'?1.2:r.mode==='wild'?1.12:r.mode==='endless'?1+Math.min(.94,r.wave*.018):1)*(r.assist?.87:1),size:a[4]*(elite?1.28:1),r:a[5]*(elite?1.2:1),arm:boss?.93:.57,id:r.nextId++,hurt:0,pushX:0,pushY:0,aim:0,cycle:0,warn:0,dash:0,cast:boss?1.4:1+roll(r)*1.6,t:0,chill:0,ice:0,poison:0,potency:0,ember:0,dot:.35,orbCD:0};
 if(r.week&&boss)e.hp=e.max=300;
 if(!hunter){eliteRole(r,e);if(r.bush)livingRole(r,e)}
 r.mobs.push(e);if(!(kind in r.seen))r.seen[kind]=0;return e
}
function enemiesFor(r){
 let stage=waveNo(r);
 let pool=['wisp','wisp','wisp'];
 if(stage>=2||r.region)pool.push('bat','bat');
 if(stage>=3||r.region)pool.push('thorn');
 if(r.region>=1||stage>=4)pool.push('moth');
 if(r.region>=2||stage===4)pool.push('snapper');
 if(stage>=2||r.region)pool.push(locals[r.region]);
 if(r.region===2)pool.push('snapper','moth');
 return pool
}
function area(r,x,y,rad,color='#ff5096',delay=1.23,ongoing=0){
 const z={x,y,rad,color,t:delay,max:delay,ongoing,hit:false};r.zones.push(z);return z
}
function hostile(r,e,angle,v=101){
 const heavy=e.boss&&!r.assist&&(e.stage===3||e.stage===2&&r.wave>=10);
 if(r.bullets.length<128)r.bullets.push({x:e.x,y:e.y-12,angle,v,age:0,life:4.5,bad:true,damage:heavy?2:1})
}
function hurt(r,n){
 let p=r.p;if(p.inv>0||p.hp<=0)return;
 if(p.wards){p.wards--;p.inv=1;sound('ward');effect(r,'ring',p,.35,{rad:46,color:'#78fff9'});return}
 p.hp=Math.max(0,p.hp-(r.assist?1:n));p.inv=r.assist?1.7:.93;p.flash=.22;r.shake=.13;
 if(r.buffs.thorn)shrapnel(r,10,3.5*r.buffs.thorn,'#eafe92');
 if(!p.hp&&evolved(r,2,2)&&!r.phoenix){r.phoenix=true;p.hp=Math.ceil(p.max*.5);p.inv=3;shock(r,p,185,14,'#ff991e');announce(r,'Solar Phoenix rises!')}
 else if(!p.hp&&r.buffs.emberheart&&!r.revived){r.revived=true;p.hp=Math.min(2,p.max);p.inv=2;announce(r,'Ember heart saved you!')}
 r.stop=.043;sound('hurt');effect(r,'burst',p,.26,{color:'#ff5569'})
}
function dropLoot(r,kind,at,side){
 // Spread pairs out without leaving unreachable items near the edges.
 const x=side?clamp(at.x,76,W-76)+16*side:at.x;
 const life=kind==='heart'?11:13;
 r.drops.push({kind,x,y:at.y,t:life,life})
}
function defeat(r,e){
 if(e.dead)return;e.dead=true;r.kills++;r.waveKills++;r.seen[e.kind]++;effect(r,'burst',e,.38,{defeated:true,color:e.boss?'#fff8b2':'#eb8aff'});
 earnXP(r,e);
 if(e.hunt)hunterFall(r,e);
 if(r.bush)livingDefeat(r,e);
 if(e.brute&&r.travel?.active?.id===e.id)completePath(r);
 if(e.kind==='ant')area(r,e.x,e.y,29,'#ff702e',.88,.72);
 if(e.boss){r.finish={x:e.x,y:e.y,kind:e.kind,size:e.size};r.over=true;return}
 const seed=!r.trial&&(r.kills%5===0||e.elite);
 const heart=r.kills%(r.mode==='legend'?26:r.mode==='wild'?22:18)===0||roll(r)<(r.mode==='legend'?.006:r.mode==='wild'?.009:.016);
 if(seed)dropLoot(r,'seed',e,heart?-1:0);
 if(heart)dropLoot(r,'heart',e,seed?1:0);
 if(r.hero===6&&r.evo===0&&r.kills%10===0)heal(r,1);
 if(r.buffs.blast&&r.kills%5===0)r.quakes.push({x:e.x,y:e.y,rad:r.buffs.reach?108:54,dmg:3*r.buffs.blast})
}
function dot(r,e,n){if(e.dead||e.dive>0)return;e.hp-=n;if(e.hp<=0)defeat(r,e)}
function hit(r,e,n,force=0,weapon=false){
 if(e.dead||e.arm>0||e.dive>0)return;
 if(e.armour>0){e.armour--;effect(r,'ring',e,.22,{rad:26,color:'#a3efff'});return}
 if(e.shell){e.shell=false;effect(r,'burst',e,.32,{color:'#ffda78'});return}
 let b=r.buffs,crit=weapon&&roll(r)<r.stats.crit;
 if(crit)n*=r.hero===6&&r.evo===2?3:2;
 if(r.bush&&(e.plates>0||e.role==='guard'||e.guardedBy!=null))n=guardImpact(r,e,n);
 if(force&&!e.boss){let a=Math.atan2(e.y-r.p.y,e.x-r.p.x);e.pushX+=Math.cos(a)*force;e.pushY+=Math.sin(a)*force}
 if(weapon){
  if(b.venom||r.hero===3){
   e.poison=2.45;e.potency=(.44*(b.venom||0)+(r.hero===3?r.evo===1?2.55:.85:0));
   if(crit&&b.venom)for(let m of r.mobs)if(dist(m,e)<81){m.poison=2.4;m.potency=e.potency}
  }
  if(evolved(r,0,1)||evolved(r,6,1))e.ember=2;
  if(crit&&b.frost){shock(r,e,59,2.6,'#8eefff');e.ice=e.boss?.06:.55}
  if(crit||e.hp<=n&&e.elite)r.stop=.032;
  if(weapon&&!e.boss)e.stagger=crit?.19:.058;
 }
 e.hurt=.09;effect(r,'hit',e,.26,{num:Math.round(n),crit,high:e.size*.65});dot(r,e,n)
}
function shock(r,o,rad,n,color,force=70){
 effect(r,'ring',o,.37,{rad,color});
 for(let e of r.mobs)if(dist(e,o)<rad+e.r)hit(r,e,n,force)
}
// Each spread can hit the same boss twice per pass. Returning boomerangs
// have a second pass. Keep the counts on the boss so a save resumes exactly.
function acceptsShot(e,s,pass){
 if(!e.boss||!s.group)return true;
 const book=e.volleys||(e.volleys={}),key=s.group+pass;
 if(!book[key]||book[key].tick!==s.tick)book[key]={tick:s.tick,hits:0};
 return ++book[key].hits<=2
}
function shoot(r,kind,a,v,range,power,color,pierce=false,group='basic'){
 let p=r.p;r.bullets.push({x:p.x,y:p.y-10,ox:p.x,oy:p.y-10,angle:a,v,life:range/v,age:0,kind,power,color,pierce,hit:{},group,tick:r.tickNo})
}
function chain(r,list,count,power,color,bounce=false){
 let prev={x:r.p.x,y:r.p.y-16},id=0;
 while(count-->0&&list.length){
  let e=list.shift();if(id&&dist(prev,e)>125)break;
  let next={x:e.x,y:e.y-12};
  effect(r,'bolt',prev,.22,{end:next,color,bounce});
  if(r.hero===2&&r.evo===1)e.chill=2;
  hit(r,e,power,52,true);
  if(!id&&r.evo===2&&r.hero===2)hit(r,e,power,12);
  id++;prev=next;list.sort((a,b)=>dist(a,e)-dist(b,e))
 }
}
function attack(r){
 const p=r.p,s=r.stats,h=r.hero,u=r.evo,c=heroes[h].color,b=r.buffs;
 let list=r.mobs.filter(e=>!e.dead&&e.arm<=0).sort((a,b)=>dist(a,p)-dist(b,p));
 let first=list[0];if(!first||dist(first,p)>s.range+first.r)return;
 const a=Math.atan2(first.y-p.y,first.x-p.x),n=s.power;
 p.face=first.x<p.x?-1:1;p.at=s.rate*(p.rage>0?.5:1);p.swing=.23;r.strikes++;smash(r,p,68,1);sound(h===0||h===6||h===9?'slash':'fire');
 if(b.frost&&r.strikes%4===0){
  for(let e of list)if(dist(e,p)<125)e.chill=1.65*b.frost;
  effect(r,'ring',p,.4,{rad:125,color:'#79eaff'})
 }
 if(h===0||h===6||h===9){
  if(h===9)effect(r,'arc',p,.18,{rad:s.range*.8,a:a-.21,color:'#e8fff8'});
  const full=h===6&&u===1;
  effect(r,'arc',p,.25,{rad:s.range,a,color:c,full});
  for(let m of list)if(dist(p,m)<s.range+m.r&&(full||(m.x-p.x)*Math.cos(a)+(m.y-p.y)*Math.sin(a)>-.27*dist(p,m)||dist(p,m)<27))hit(r,m,n,115,true);
  if(h===0&&u===2)for(let j=-1;j<=1;j++)shoot(r,'wind',a+j*.39,260,184,n*.61,'#ffd78b',true)
 }else if(h===1){
  if(u===0&&r.strikes%3===0)sparkStrike(r,first,n*1.5);
  shoot(r,'boom',a,265,s.range,n,c,true);if(u===0)shoot(r,'boom',a+.15,238,s.range,n*.86,c,true)
 }else if(h===2)chain(r,list,u===0?8:3,n,c);
 else if(h===3||h===4){
  let amount=h===3?(u===2?3:1):(u===0?4:2);
  for(let j=0;j<amount;j++){
   let t=list[j%list.length],dir=Math.atan2(t.y-p.y,t.x-p.x);
   shoot(r,h===3?'drop':'leaf',dir+(j>=list.length?(j%2?.085:-.085):0),258,s.range+16,n*(h===4?.76:1),c,h===4&&u===2)
  }
 }else if(h===5){
  let amount=u===0?16:8;
  for(let j=0;j<amount;j++)shoot(r,'quill',a+TAU*j/amount,275,s.range+18,n*(u===2?1.6:1),c,u===2)
 }else if(h===7)chain(r,list,u===0?6:2,n,c,true);
 else{
  shoot(r,'wind',a,302,s.range+18,n,c,true);
  if(u===0)shoot(r,'wind',a-.085,246,s.range+40,n*.85,'#fff7a3',true)
 }
}
function special(r){
 const p=r.p,s=r.stats,h=r.hero,u=r.evo,c=heroes[h].color,n=s.power;
 if(r.phase!=='fight'||p.cd>0||p.hp<=0)return;
 empowered(r);p.cd=s.cd;r.specials=(r.specials||0)+1;
 // Defensive specials can guard at most 30% of their own cooldown.
 let guard=.36;
 if(h===0||h===5)guard=Math.min(h===0?1.45:1.75,s.cd*.30);
 else if(h===6)guard=.85;
 else if(h===3||h===1)guard=.5;
 p.inv=Math.max(p.inv,guard);p.swing=.42;r.shake=.15;sound('burst');
 effect(r,'cast',p,.45,{hero:h,color:c});
 effect(r,'burst',p,.49,{color:c});
 if(!(r.bush?.notice>r.total))announce(r,heroes[h].skill+'!',.68);
 if(h===9)ghostStep(r,n);
 if(h===0)shock(r,p,154,n*2.6,c,410);
 if(h===1||h===5){
  let num=h===1?10:18;
  for(let i=0;i<num;i++)shoot(r,h===1?'boom':'quill',i*TAU/num,238,207,n*1.38,c,true,'special')
 }
 if(h===2){
  for(let m of r.mobs){
   effect(r,'bolt',{x:m.x+13,y:m.y-172},.36,{end:{x:m.x,y:m.y-8},color:c});
   hit(r,m,n*2.2,165);if(u===1)m.ice=m.boss?1.2:3
  }
 }
 if(h===3||h===4){
  if(h===4)heal(r,1);
  let size=h===3?207:155;
  for(let m of r.mobs)if(dist(m,p)<size){if(h===3)m.chill=4;else m.ice=m.boss?1:2.25}
  shock(r,p,size,n*2.1,c,220)
 }
 if(h===6){p.rage=u===2?5:3;shock(r,p,94,n,c,40)}
 if(h===7){
  if(u===2&&p.hp<p.max&&r.total>=(r.nextSwarmHeal||0)){heal(r,1);r.nextSwarmHeal=r.total+7}
  for(let d of r.drops){d.x=p.x;d.y=p.y}
  shock(r,p,165,n*2.4,c,155)
 }
 talentAction(r,'special');
 if(h===8){
  let num=u===1?18:9,closest=r.mobs.slice().sort((a,b)=>dist(p,a)-dist(p,b))[0],base=closest?Math.atan2(closest.y-p.y,closest.x-p.x):Math.atan2(p.dy,p.dx);
  for(let i=0;i<num;i++)shoot(r,'wind',base+(u===1?i*TAU/num:(i-4)*.165),244,192,n*.83,c,true,'special');
  shock(r,p,106,n*(u===1?2:1),c,155)
 }
}
function dodge(r,x,y){
 let p=r.p,b=r.buffs;if(r.phase!=='fight'||p.dashCD>0)return;
 if(len(x,y)<.07){x=p.dx;y=p.dy}
 let l=len(x,y)||1;p.vx=x/l;p.vy=y/l;p.dash=.19;r.dodges=(r.dodges||0)+1;p.dashCD=r.stats.dodge;p.inv=Math.max(p.inv,evolved(r,3,2)?1.05:.43);sound('dash');
 talentAction(r,'dodge');
 if(evolved(r,8,2))sparkStrike(r,r.mobs[0],8);
 if(b.moon&&b.swift)for(let j=0;j<8;j++)shoot(r,'quill',j*TAU/8,220,145,r.stats.power,'#ffa843',true,'dodge')
}
function orbitPos(r,i){let a=i*TAU/r.stats.orbit+r.total*3.28;return{x:r.p.x+Math.cos(a)*52,y:r.p.y+Math.sin(a)*52-9}}
function firePattern(r,e,count,spread,pace){
 for(let i=0;i<count;i++)hostile(r,e,e.aim+(i-(count-1)/2)*spread,pace)
}
function behavior(r,e,dt){
 let p=r.p,d=dist(e,p),a=Math.atan2(p.y-e.y,p.x-e.x),k=e.kind,wild=r.mode==='wild'||r.mode==='legend';
 let angry=e.boss&&e.hp<e.max*.43;
 if(e.ice>0)return;
 if(e.raider){raiderStep(r,e,dt);return}
 if(e.breach>0){e.breach-=dt;return}
 // After the grove, elites fire a telegraphed fan when in pursuit.
 if(e.sigil==='flare')eliteMove(r,e,dt);
 if(!e.hunt&&e.elite&&(!e.sigil||e.sigil==='fan')&&!r.assist&&!miniRun(r)&&r.region>0){
  if(e.fan>0){
   e.fan-=dt;
   if(e.fan<=0)for(let j=-1;j<=1;j++)hostile(r,e,e.fanAim+j*.47,128)
  }else if(e.t>=(e.nextFan||1.6)){
   e.fan=.72;e.fanAim=a;e.nextFan=e.t+4.6
  }
 }
 if(e.stagger>0){e.stagger-=dt;e.x=clamp(e.x+e.pushX*dt,48,W-48);e.y=clamp(e.y+e.pushY*dt,65,H-44);e.pushX*=.82;e.pushY*=.82;return}
 let speed=e.v*(e.chill>0?(e.boss?.78:.45):1)*(angry?1.23:1);
 if(e.boss){
  const elapsed=r.trial?e.t:r.clock;
  if(elapsed>24)speed*=1+clamp((elapsed-24)/16,0,2.6)
 }
 if(e.hunt)return moveEnemy(r,e,dt,d,...hunterMotion(r,e,dt,a,d,speed));
 if(localMoves(r,e,dt))return;
 if(k==='owl'&&d<125)a+=Math.PI*.66;
 if(k==="bat")a+=.67*Math.sin(e.t*6+e.id);
 if(k==='moth'){
  if(d<90)a+=Math.PI;else if(d<143)a+=Math.PI*.5;
 }
 if(e.role&&e.warn<=0&&e.dash<=0){
  a=livingAim(r,e,a,d,dt);
  if(e.retreat>0)speed*=1.27
 }
 if(e.dash>0){
  e.dash=Math.max(0,e.dash-dt);a=e.aim;speed=e.boss?388:289;
 }else if(e.warn>0){
  speed=0;e.warn-=dt;
  if(e.warn<=0){
   switch(e.move){
    case 'charge':e.dash=e.boss?.57:.42;sound('rumble');break;
    case 'volley':firePattern(r,e,k==='thorn'?3:k==='moth'?2:9,k==='thorn'?.48:.25,106);break;
    case 'root':for(let i=0;i<5;i++)area(r,p.x+(i-2)*70,p.y,33,'#fb678b',1.1);break;
    case 'venom':for(let i=0;i<4;i++)area(r,clamp(p.x+85*Math.sin(i*2),60,W-60),clamp(p.y+85*Math.cos(i*2),75,H-55),34,'#b28eff',1.25,3);area(r,p.x,p.y,32,'#b28eff',1.1,3);break;
    case 'ring':{let n=k==='stag'?14:10;firePattern(r,e,n,TAU/n,angry?167:116);break}
    case 'dive':e.dive=1.45;e.landX=p.x;e.landY=p.y;area(r,p.x,p.y,63,'#67eaff',1.4,.45);break;
    case 'summon':for(let j=0;j<2&&fitsGroup(r);j++)spawnMob(r,'bat');break;
    case 'spiral':e.storm=1.62;e.next=0;break;
   }
   e.cast=(e.boss?(angry?1.08:1.88):3.3)*(wild?.8:1)
  }
 }else if((e.boss||['moth','snapper','thorn'].includes(k))&&(e.cast-=dt)<=0){
  e.aim=a;e.cycle++;e.warn=e.boss?.86:.6;
  e.move=({shade:['root','charge','ring'],serpent:['dive','venom','spiral'],scorpion:['charge','volley','charge','ring'],stag:['root','ring','summon','spiral'],snapper:['charge']}[k]||['volley']);
  e.move=e.move[(e.cycle-1)%e.move.length];
 }
 if(e.storm>0){e.storm-=dt;e.next-=dt;if(e.next<=0){e.next=.12;hostile(r,e,e.t*4);hostile(r,e,e.t*4+Math.PI)}}
 moveEnemy(r,e,dt,d,a,speed)
}
function moveEnemy(r,e,dt,d,a,speed){
 const p=r.p;
 let vx=Math.cos(a)*speed,vy=Math.sin(a)*speed;
 if(!e.boss&&!e.dash)for(let m of r.mobs){
  if(m===e||m.dead)continue;
  let dx=e.x-m.x,dy=e.y-m.y,rad=e.r+m.r;
  if(Math.abs(dx)>rad||Math.abs(dy)>rad)continue;
  let n=Math.sqrt(dx*dx+dy*dy)||1;if(n<rad){let w=(rad-n)*6/n;vx+=dx*w;vy+=dy*w}
 }
 e.x=clamp(e.x+(vx+e.pushX)*dt,48,W-48);e.y=clamp(e.y+(vy+e.pushY)*dt,65,H-44);
 e.pushX*=Math.exp(-dt*9);e.pushY*=Math.exp(-dt*9);
 if(d<e.r+10&&p.inv<=0&&e.role!=='carrier'){
  if(evolved(r,0,0))hit(r,e,tuning(r)?.reflect?.[r.region]??10,175);
  else if(evolved(r,5,1)){hit(r,e,12,175);e.ice=e.boss?.4:1.6}
  if(!e.dead)hurt(r,p.rage>0?1:e.boss||e.elite?2:1)
 }
}
function shots(r,dt){
 for(let i=r.bullets.length-1;i>=0;i--){
  let s=r.bullets[i];s.age+=dt;
  let q=s.age/s.life,boom=s.kind==='boom';
  if(boom){
   let d=Math.sin(q*Math.PI)*s.v*s.life;
   s.x=s.ox+(r.p.x-s.ox)*q+Math.cos(s.angle)*d;s.y=s.oy+(r.p.y-10-s.oy)*q+Math.sin(s.angle)*d
  }else{s.x+=dt*s.v*Math.cos(s.angle);s.y+=dt*s.v*Math.sin(s.angle)}
  if(s.bad){
   if(evolved(r,7,1)&&[0,1,2].some(j=>dist(orbitPos(r,j),s)<14)){s.age=s.life;effect(r,'burst',s,.18,{color:'#ffe45e'})}
   else if(len(s.x-r.p.x,s.y-r.p.y+11)<14){hurt(r,s.damage||1);s.age=s.life}
  }else for(let e of r.mobs){
   let id=e.id+(boom&&q>.5?'R':'F');
   if(e.dead||s.hit[id]||e.arm>0||len(e.x-s.x,e.y-s.y-11)>e.r+(s.kind==='wind'?16:8))continue;
   s.hit[id]=1;
   if(!acceptsShot(e,s,boom&&q>.5?'R':'F')){if(!s.pierce){s.age=s.life;break}continue}
   if(s.blazing)e.ember=1.5;
   hit(r,e,s.power*(r.hero===8&&r.evo===2&&dist(r.p,e)<77?2:1),30,true);
   if(boom&&r.evo===2&&q>.5)shock(r,s,44,s.power,'#ffbf70',24);
   if((s.kind==='drop'&&r.evo===0)||(s.kind==='leaf'&&r.evo===2))shock(r,s,55,s.power*.66,'#abff9b',12);
   if(!s.pierce){s.age=s.life;break}
  }
  if(s.age>=s.life||s.bad&&(s.x<0||s.x>W||s.y<0||s.y>H))r.bullets.splice(i,1)
 }
}
function palPos(r,i){
 let a=r.total*1.6+i*TAU/Math.max(1,r.pals.length);return {x:r.p.x+31*Math.cos(a),y:r.p.y-16+Math.sin(a)*19}
}
function helpers(r,dt){
 let p=r.p;
 if(r.pod&&dist(r.pod,p)<30){
  const id=r.pod.id;r.pod=null;r.pals.push(id);addSeed(r,5);announce(r,pals[id][0]+' rescued!');sound('clear');effect(r,'ring',p,.45,{rad:75,color:pals[id][3]})
 }
 r.pals.forEach((id,i)=>{
  if((r.compTime[id]-=dt)>0)return;
  let a=palPos(r,i),c=pals[id][3];
  if(id===1){
   effect(r,'ring',a,.4,{rad:111,color:c});for(let e of r.mobs)if(dist(a,e)<111)e.chill=2.5
  }else if(id===2)heal(r,1);
  else{
   let target=null,d=238;
   for(let m of r.mobs)if(m.arm<=0&&!m.dead&&dist(a,m)<d){target=m;d=dist(a,m)}
   if(!target)return;
   effect(r,'bolt',a,.25,{end:{x:target.x,y:target.y-12},color:c,bounce:true});hit(r,target,id===3?7:2,28)
  }
  r.compTime[id]=[1.6,4,14,3][id]
 });
 for(let d of r.drops){
  d.t-=dt;d.pulling=false;let distance=dist(p,d);
  if(distance<r.stats.pull&&(d.kind==='seed'||p.hp<p.max)){
   if(distance<22){
    const heart=d.kind==='heart',before=heart?p.hp:harvest(r);
    if(heart)heal(r,r.assist||r.wave<4?2:1,true);
    else{
     addSeed(r,1);r.pickups++;
     if(r.buffs.suck&&r.buffs.regen&&r.pickups%6===0)heal(r,1)
    }
    // Group simultaneous drops of one kind into a single floating tally.
    const amount=(heart?p.hp:harvest(r))-before;
    const recent=r.effects.find(f=>f.kind==='loot'&&f.item===d.kind&&f.t>.41);
    if(recent){recent.num+=amount;recent.t=recent.max;recent.x=p.x;recent.y=p.y}
    else effect(r,'loot',p,.68,{item:d.kind,num:amount});
    sound(heart?'heal':'seed');d.t=0
   }else{
    let m=clamp(dt*305/distance,0,1);d.x+=(p.x-d.x)*m;d.y+=(p.y-d.y)*m;d.pulling=true
   }
  }
 }
 r.drops=r.drops.filter(d=>d.t>0);
}
function schedule(r){
 const q=miniRun(r),i=r.region,stage=waveNo(r);
 if(r.spawn<=0){
  if(r.activeBoss){
   if(!r.over&&!r.mobs.length)spawnMob(r,biomes[i].boss,true);
   if(r.clock>3&&r.mobs.length<6)spawnMob(r,randomOf(r,i>1?['wisp','bat','thorn',locals[i]]:['wisp','bat',locals[i]]));
   r.spawn=r.mode==='legend'?2.9-i*.19:r.mode==='wild'?3.3-i*.18:4.1-i*.28
  }else{
   let limit=2+Math.floor((stage-1)/2)+(r.mode==='legend'||r.mode==='wild'&&(i>=2||stage>=4)?1:0)+(i>1&&roll(r)<.48?1:0);
   if(r.clock<3&&i===0)limit=2;
   const curve=tuning(r),index=curveIndex(r);
   limit+=curve?.extra?.[index]||0;
   const rivals=spawnRivals(r,limit);
   for(let j=rivals;j<limit&&r.mobs.length<mobCap;j++)spawnMob(r,randomOf(r,enemiesFor(r)));
   r.spawn=Math.max(r.mode==='legend'?.82:.89,1.92-.115*stage-.1*i-(r.mode==='legend'?.21:r.mode==='wild'?.14:0)-(q?.1:0)-Math.min(.24,r.clock*.009))*(curve?.interval?.[index]||1)
  }
 }
 if(r.zoneCD<=0){
  let n=i===1?3:i===3&&r.mode!=='quick'?2:1;
  for(let j=0;j<n;j++){
   let x=r.p.x+(j===0?0:j===1?83:-83),y=r.p.y+(j===0?0:30);
   area(r,x,y,36+i*2,i===2?'#ef79ff':'#ff527d',r.assist?1.66:1.32,i===2&&!q?1.7:0)
  }
  if(r.wave===0&&r.clock<7)announce(r,'Leave the pink circle!',1.46);
  r.zoneCD=r.assist?5.5:(r.mode==='legend'?4.5:4.85)-.28*stage-.24*i
 }
}
function step(r,dt,x,y){
 if(r.phase!=='fight')return;
 if(r.stop>0){r.stop=Math.max(0,r.stop-dt);return}
 let p=r.p,s=r.stats,b=r.buffs;
 r.total+=dt;r.clock+=dt;r.spawn-=dt;r.zoneCD-=dt;r.noteTime-=dt;r.shake-=dt;r.tickNo++;
 for(let k of ['cd','at','dashCD','inv','flash','swing','rage'])p[k]=Math.max(0,p[k]-dt);
 let l=len(x,y);p.walk=l>.04;
 if(l>.04){p.dx=x/l;p.dy=y/l;if(Math.abs(x)>.03)p.face=Math.sign(x)}
 if(p.dash>0){
  let run=Math.min(p.dash,dt)*522;p.x+=p.vx*run;p.y+=p.vy*run;
  if(r.tickNo%2===0){
   effect(r,'echo',p,.18,{face:p.face,vx:p.vx,vy:p.vy});
   if(b.moon)for(let e of r.mobs)if(dist(p,e)<32)e.ember=1.45*b.moon
  }
  p.dash-=dt;if(p.dash<=0){if(evolved(r,1,1))shock(r,p,79,14,'#ffdf78',248);if(b.shale){shock(r,p,78,5*b.shale,'#ff984e');if(b.blast)ground(r,'fire',p,68,3.3,3)}}
 }else{let speed=s.speed*(r.region>1&&inTile(r)?.64:1);p.x+=x*speed*dt;p.y+=y*speed*dt}
 p.x=clamp(p.x,60,W-60);p.y=clamp(p.y,80,H-60);
 r.effects=r.effects.filter(f=>(f.t-=dt)>0);
 let recovery=(b.regen||0)/13+(r.hero===4&&r.evo===1?1/7:0);
 if((r.regen+=dt*recovery)>=1){r.regen-=1;heal(r,1)}
 if(!r.trial)schedule(r);
 if(r.bush)livingStep(r,dt);
 tickLand(r,dt);
 if(r.travel?.active)routeTick(r,dt);if(r.week)trialTick(r,dt);
 for(let z of r.zones){
  z.t-=dt;
  if(z.t<=0&&(!z.hit||z.ongoing>0)){
   if(dist(z,p)<z.rad&&!(z.branch&&inTile(r)))hurt(r,z.hit||z.fire?1:2);
   if(!z.hit){effect(r,'burst',z,.31,{color:z.color});z.hit=true}
  }
 }
 r.zones=r.zones.filter(z=>z.t>-.25-z.ongoing);
 for(let e of r.mobs){
  e.t+=dt;e.hurt-=dt;e.arm-=dt;e.chill-=dt;e.ice-=dt;e.orbCD-=dt;e.poison-=dt;e.ember-=dt;e.dot-=dt;
  if(e.dead||e.arm>0)continue;
  if(e.hunt?.carrying&&e.hunt.carrying<=r.clock)returnSeed(r,e);
  if(e.boss&&bossStages(r,e,dt))continue;
  if(e.dot<=0){e.dot=.4;let n=(e.poison>0?e.potency:0)+(e.ember>0?1.2:0);if(n)dot(r,e,n)}
  if(!e.dead)behavior(r,e,dt)
 }
 if(p.hp<=0){r.phase='lost';sound('lost');return}
 if(p.at<=0)attack(r);
 shots(r,dt);
 for(let i=0;i<s.orbit;i++){
  let a=orbitPos(r,i);
  for(let e of r.mobs)if(e.orbCD<=0&&dist(a,e)<e.r+11){
   hit(r,e,2.2,48);e.orbCD=.37;e.ember=.8;if(b.frost)e.ice=e.boss?.04:.66
  }
 }
 helpers(r,dt);legacyStep(r,dt);fusionStep(r,dt);
 let queued=r.quakes.splice(0);for(let a of queued)shock(r,a,a.rad,a.dmg,'#ff7d3c',55);
 r.mobs=r.mobs.filter(e=>!e.dead);
 if(p.hp<=0){r.phase='lost';sound('lost');return}
 if(r.trial){trialStep(r,dt);return}
 if(r.over||!r.activeBoss&&r.clock>=r.duration)waveEnd(r)
}
