'use strict';
// Loaned guardians have their own, repeatable encounters. Keep all gameplay
// state (including rescue positions and the spawn cursor) on the saved run.
const guardianTrials={
 3:{name:'The poisoned bend',region:2,time:30,
  story:'A bitter current has reached the nursery. Platypus dives upstream to clear the springs.',
  goal:'Stay inside each of the three purple pools until its ring fills. Riptide pushes enemies away.',
  hint:'Stand in each purple pool for 2 seconds',win:'Clear water reaches the nursery. A small bill breaks the surface.'},
 4:{name:'Through the smoke',region:0,time:27,
  story:'Koala hears three joeys calling from the trees. A wall of fire is moving east.',
  goal:'Reach each joey before the fire does. Follow the gold arrows. Start on the left and use Bloom to hold back the shadows.',
  hint:'Touch all three joeys before the fire reaches them',win:'Three joeys cling to Koala as the first drops of rain fall.'},
 5:{name:'Burrow watch',region:1,time:45,
  story:'The puggles are asleep. Echidna feels tiny footsteps in the red earth.',
  goal:'Protect the burrow through three waves. Each shadow that reaches the entrance costs one heart. Stand on the burrow and use Bristle as they approach.',
  hint:'Defend the burrow through three waves',win:'The last footstep fades. A sleepy pink nose pokes out of the burrow.'},
 6:{name:'Night of teeth',region:3,time:30,
  story:'The moon slips behind the ridge. The devil hears shrieks on every side.',
  goal:'Survive until sunrise. Turn away from red lines and use Frenzy to fight through each ambush.',
  hint:'Survive the ambush until sunrise',win:'At dawn a familiar growl answers from the other side of the ridge.'},
 7:{name:'Home by starlight',region:3,time:40,
  story:'Two little wanderers have lost their way. Quokka knows a safe hollow across the vale.',
  goal:'Touch both lost animals and guide them to the lit arch on the right. Go back if you lose one. Use Daybreak to clear the path.',
  hint:'Gather both friends and lead them to the arch',win:'Two sets of tiny footprints lead home. A new trail is marked for tomorrow.'},
 8:{name:'The red crest',region:0,time:45,
  story:'A rival cassowary guards the only open pass. The two birds spread their feathers.',
  goal:'Defeat the red-crested rival before time runs out. Sidestep the charge, then move close and use Stampede.',
  hint:'Dodge the charge and defeat the rival',win:'The rival bows its crest and steps aside. The forest path opens again.'},
 9:{name:'Echoes of the last pack',region:3,time:75,
  story:'Four tracks lead to a moonlit clearing. Thylacine catches a scent lost for generations.',
  goal:'Dodge through three marks, defeat twelve shadows, then bring down the Hollow Gum King. Use Blink to strike through enemies.',
  hint:'Dodge through each blue paw mark',win:'Beyond the clearing, stripes flicker in the moonlight. The pack answers at last.'}
};
function showTrial(id,backFn=home){
 const info=guardianTrials[id],access=recruitStatus(profile,id);
 if(!info||!(access.owned||access.met)||profile.run)return backFn();
 const h=heroes[id];
 const art='<div class="trialScene zone'+info.region+'">'+showForm(id,-1)+'<div><b>'+h.name+'</b><small>'+biomes[info.region].name+' · '+info.time+'s</small></div></div>';
 const goal='<div class="trialGoal"><b>'+info.name+'</b><p>'+info.goal+'</p></div>';
 const terms=(access.owned?(profile.passedTrials?.includes(id)?'Practice run':'Earn a mark for the Seven trials badge'):access.needsTrial?'Win to recruit for '+h.cost+' seeds':'Trial passed · practice run')+' · Free retries';
 popup('guardiantrial','Guardian trial',stack(art+'<p>'+info.story+'</p>'+goal+
  '<p class="trialTerms">'+terms+'<br>Base guardian · Assist '+(profile.settings.assist?'on':'off')+'</p>'+primary('Start trial','start')),{
  start:()=>{
   if(profile.run)return continueMenu();
   const allowed=recruitStatus(profile,id);
   if(!allowed.met&&!allowed.owned)return backFn();
   run=createGuardianTrial(id,profile.settings.assist);
   profile.run=run;enterRun()
  }
 },backFn)
}
function retryTrial(r){showTrial(r.hero,()=>showMissions(0,home,r.hero))}
function trialHint(r){
 const a=r.trial;
 if(r.hero===9&&a.stage>1)return a.stage===2?'Defeat 12 shadows to call the king':'Defeat the Hollow Gum King';
 if(r.hero===7&&a.marks.every(m=>m.follow))return 'Guide both friends to the arch on the right';
 return guardianTrials[r.hero].hint
}
function trialStatus(r){
 const a=r.trial;
 switch(r.hero){
  case 3:return 'Springs '+a.done+'/3';
  case 4:return 'Joeys '+a.done+'/3';
  case 5:return 'Wave '+a.stage+'/3 · '+a.hp+' HP';
  case 6:return 'Survive';
  case 7:return a.marks.every(m=>m.follow)?'Home '+a.done+'/2':'Find '+a.marks.filter(m=>m.follow).length+'/2';
  case 8:return 'Rival '+Math.ceil(a.health*100)+'%';
  case 9:return ['','Marks '+a.done+'/3','Foes '+a.done+'/12','King '+Math.ceil(a.health*100)+'%'][a.stage]
 }
}
function trialBank(p,r){
 if(r.banked)return r.paid;
 const id=r.hero,won=r.phase==='won';
 r.paid=0;r.banked=true;r.trailRewards=[];r.awards=[];r.starsEarned=0;r.missionWins=[];
 const access=recruitStatus(p,id);
 if(won&&r.trial.complete&&(access.needsTrial||access.owned)&&!p.passedTrials?.includes(id)){
  (p.passedTrials??=[]).push(id);
  r.missionWins.push(heroes[id].name+' trial passed');
  if(!access.owned)p.target='hero'+id
 }
 return 0
}
function trialResults(r){
 const id=r.hero,h=heroes[id],info=guardianTrials[id],a=r.trial;
 const access=recruitStatus(profile,id),win=r.phase==='won';
 const next=access.owned?'Trial recorded · '+(profile.passedTrials?.length||0)+' / 7':access.can?'Open Missions to recruit '+h.name+' for '+h.cost+' seeds.':'Trial saved · Earn '+(h.cost-profile.seeds)+' more seeds to recruit.';
 const line=win?info.win:a.reason||'The shadows caught up with you.';
 return face(id,'medal')+'<div class="trialGoal"><b>'+info.name+'</b><p>'+line+'</p><small>'+(win?next:trialHint(r)+' · Free retry')+'</small></div>'
}
function createGuardianTrial(id,assist=false){
 const info=guardianTrials[id],loan=fresh();
 loan.settings.assist=assist;
 const r=newRun(id,'trial',loan,49549+id*47);
 r.region=info.region;r.duration=info.time;r.objects=[];r.tiles=[];r.terrain=9999;r.cross=9999;
 const a=r.trial={stage:1,done:0,marks:[],next:.9,alarm:4,health:1};
 const points=pairs=>pairs.map(([x,y])=>({x,y,held:0}));
 if(id===3)a.marks=points([[328,158],[476,298],[339,465]]);
 if(id===4){a.marks=points([[225,204],[428,461],[620,196]]);a.fire=44}
 if(id===5){a.home={x:410,y:315};a.hp=assist?6:4;a.launched=0;r.p.y=370}
 if(id===7){a.marks=points([[210,162],[195,458]]);a.home={x:634,y:320};r.p.x=302}
 if(id===8){
  const rival=spawnMob(r,'snapper');
  Object.assign(rival,{rival:true,x:410,y:151,hp:148,max:148,size:55,r:19,v:65,cast:1.24});
  r.p.y=393
 }
 if(id===9)a.marks=points([[278,223],[544,225],[410,445]]);
 announce(r,trialHint(r),3.5);
 return r
}
function settleTrial(r,won,reason){
 if(r.phase!=='fight')return;
 r.trial.complete=won;r.trial.reason=reason||'';
 r.phase=won?'won':'lost';sound(won?'win':'lost')
}
function markFound(r,m){
 r.trial.done++;m.safe=true;
 effect(r,'ring',m,.52,{color:'#72ffcf',rad:62});sound('clear')
}
// Burrow raiders spend their attack on the entrance. A breach removes one
// heart and never awards a kill, a drop or XP.
function raiderStep(r,e,dt){
 const a=r.trial,d=dist(e,a.home);
 if(d<22){
  a.hp=Math.max(0,a.hp-1);e.dead=true;sound('hurt');r.shake=.15;
  effect(r,'burst',a.home,.38,{color:'#ff7359'});return
 }
 const speed=e.v*(e.chill>0?.5:1);
 e.x+=((a.home.x-e.x)/d*speed+e.pushX)*dt;
 e.y+=((a.home.y-e.y)/d*speed+e.pushY)*dt;
 e.pushX*=Math.exp(-dt*10);e.pushY*=Math.exp(-dt*10)
}
function defendBurrow(r){
 const a=r.trial;
 if(!a.hp)return settleTrial(r,false,'The shadows breached the burrow.');
 const count=3+2*a.stage;
 if(a.launched<count&&r.clock>=a.next){
  const j=a.launched++,angle=j*2.4+a.stage*1.9;
  const e=spawnMob(r,j%4===3?'bat':'wisp');
  Object.assign(e,{x:410+206*Math.cos(angle),y:315+197*Math.sin(angle),raider:true,v:48+4*a.stage});
  e.hp=e.max=5+(a.stage===3&&j%3===0?2:0);
  a.next=r.clock+1.1-a.stage*.17;
  if(j===0)announce(r,'Burrow wave '+a.stage+' of 3',1.3)
 }
 if(a.launched===count&&!r.mobs.length){
  if(a.stage===3)return settleTrial(r,true);
  a.stage++;a.launched=0;a.next=r.clock+1.6;
  effect(r,'ring',a.home,.5,{rad:84,color:'#fff9c7'});sound('clear')
 }
}
function escortFamily(r,dt){
 const a=r.trial;
 for(let i=0;i<2;i++){
  const m=a.marks[i],d=dist(r.p,m);
  if(m.safe)continue;
  if(!m.follow&&d<36){
   m.follow=true;m.scared=false;sound('clear');effect(r,'ring',m,.42,{rad:50,color:'#ffcf5c'});
   announce(r,trialHint(r))
  }
  if(!m.follow)continue;
  if(d>26+i*13){
   const speed=Math.min(97,d/dt);
   m.x+=(r.p.x-m.x)/d*dt*speed;m.y+=(r.p.y-m.y)/d*dt*speed
  }
  if(dist(m,a.home)<58){markFound(r,m);continue}
  if(d>176){
   m.scared=true;m.follow=false;announce(r,'A friend is lost. Follow the pink arrow!')
  }
 }
 if(a.done===2)settleTrial(r,true)
}
function trialStep(r,dt){
 const a=r.trial,id=r.hero,p=r.p,now=r.clock;
 if(!a||r.phase!=='fight')return;
 if(id===5)defendBurrow(r);
 if(id===7){
  escortFamily(r,dt);
  if(!a.ambush&&a.marks.every(m=>m.follow)){
   a.ambush=true;
   for(let i=-2;i<3;i++)area(r,442,320+i*65,34,'#db6aef',1.65,1.2);
   for(let i of [-1,1])Object.assign(spawnMob(r,'thorn'),{x:526,y:320+i*120});
   announce(r,'Wait for the thorns to fade or go around!')
  }
 }
 if(id===4){
  a.fire=44+now*(620-44)/r.duration;
  if(p.x<a.fire)hurt(r,1)
 }
 if(!p.hp)return settleTrial(r,false);
 if(id===3||id===4||id===9&&a.stage===1){
  for(let m of a.marks){
   if(m.safe)continue;
   const d=dist(m,p);
   if(id===3){
    m.held=clamp(m.held+(d<42?dt:-dt*.38),0,2);
    if(m.held>=2)markFound(r,m)
   }else if(id===4){
    if(d<32)markFound(r,m);
    else if(m.x<a.fire)return settleTrial(r,false,'Smoke cut off a joey. Start with the one on the left.')
   }else if(d<34&&p.dash>0)markFound(r,m)
  }
  if(a.done===3){
   if(id!==9)return settleTrial(r,true);
   a.stage=2;a.done=0;a.next=now;a.before=r.kills;
   heal(r,2);announce(r,trialHint(r))
  }
 }
 if(id===9&&a.stage===2){
  a.done=Math.min(12,r.kills-a.before);
  if(a.done===12){
   a.stage=3;a.next=now+4;a.alarm=now+2.5;r.mobs=[];r.zones=[];r.bullets=[];
   const king=spawnMob(r,'stag',true);
   Object.assign(king,{x:clamp(p.x+(p.x<410?143:-143),100,720),y:clamp(p.y-86,135,485),hp:120,max:120});
   heal(r,6);p.wards=4;p.inv=1.5;p.cd=0;r.p.dashCD=0;
   announce(r,'Four shields! Defeat the Hollow Gum King');sound('rumble')
  }
 }
 if(id===8||id===9&&a.stage===3){
  const enemy=r.mobs.find(e=>e.rival||e.boss);
  a.health=enemy?enemy.hp/enemy.max:0;
  if(!enemy)return settleTrial(r,true);
  if(id===8){
   if(a.health<.55&&!a.enraged){a.enraged=true;enemy.v=91;enemy.cast=.15;announce(r,'The rival charges faster!')}
   if(now>=a.alarm){
    a.alarm=now+(a.health<.45?3.6:4.8);
    const angle=Math.atan2(p.y-enemy.y,p.x-enemy.x);
    for(let j=-2;j<=2;j++)hostile(r,enemy,angle+j*.38,124);
    if(a.health<.45)area(r,p.x,p.y,48,'#ff677a',1.15)
   }
  }
 }
 if(r.phase!=='fight')return;
 if(now>=r.duration)return settleTrial(r,id===6,id===6?'':'Time ran out.');
 if((id===6||id===8)&&!r.assist&&now>=(a.cut||2.4)){
  a.cut=now+3.2;
  const speed=p.walk?r.stats.speed*.8:0;
  for(let k=-2;k<3;k++)area(r,p.x+speed*p.dx-p.dy*k*43,p.y+speed*p.dy+p.dx*k*43,35,'#ff6a4d',1.08).cross=true;
  if(!a.warned){a.warned=true;announce(r,'Reverse or dodge past the red line!',1.7)}
 }
 if(id===5||id===8)return;
 if(now>=a.next&&r.mobs.length<16){
  const hard=id===6||id===9;
  const n=id===6?3+Math.floor(now/10):id===9?(a.stage===3?1:3):2;
  for(let j=0;j<n;j++){
   const e=spawnMob(r,randomOf(r,hard?['bat','wisp','bat','snapper','wisp','thorn']:['bat','wisp','wisp']));
   if(id===6)e.v*=1.18
  }
  a.next=now+(id===6?1.52:id===9?(a.stage===3?4:1.9):2.3)
 }
 if(now>=a.alarm){
  a.alarm=now+(id===6?2.35:4.3);
  area(r,p.x,p.y,id===6?54:37,id===3?'#c877ff':'#ff684f',1.44);
  if(id===6||id===9){
   for(let k=1;k<4;k++)area(r,p.x+35*p.dx*k,p.y+35*p.dy*k,30,'#ff6a4d',1.55).cross=true
  }
 }
}
// All decoration follows the run clock, with no gameplay random draws.
function drawRival(e,p,t,x,y){
 glow(x,y-20,44,'#ff412b80');
 formSprite(ctx,8,1,x,y,e.size,t,true,p.x<x?-1:1,{swing:e.warn>0?.2:0,dash:e.dash,skin:true});
 const top=y-e.size-4;
 ctx.fillStyle='#541d30';ctx.fillRect(x-9,top,18,5);
 for(let i=-1;i<=1;i++){
  ctx.fillStyle='#ff483d';ctx.fillRect(x+i*6-2,top-2,5,6);
  ctx.fillStyle='#ffe18c';ctx.fillRect(x+i*6-1,top-4,3,3)
 }
}
function trialDraw(r,t,cam){
 const a=r.trial,id=r.hero,p=r.p;
 const block=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
 const mint='#7bffda',gold='#ffde75',cyan='#7decff';
 function target(m,c){
  marker(m,p,cam,c);
  const x=Math.round(m.x),y=Math.round(m.y-42+Math.sin(t*4)*3);
  for(let k=0;k<4;k++){
   block(x-9+k*2,y+k*2,18-4*k,4,'#202137');block(x-7+k*2,y+1+k*2,14-4*k,2,c)
  }
 }
 function arch(m,lit){
  const x=m.x,y=m.y;
  ellipse(x,y,50,21,'#19132baf');ellipse(x,y,41,16,lit?'#ffd04675':'#b97541');
  for(let k=0;k<4;k++){
   const rad=37-k*4;
   block(x-rad,y-25+k*2,2*rad,26,['#3d2238','#b8673e','#f5b259','#513044'][k]);
   block(x-rad+7,y-31+k*2,2*rad-14,11,['#3d2238','#b8673e','#f5b259','#513044'][k])
  }
  ellipse(x,y-5,20,12,'#1c1b30');
  for(const s of [-1,1]){
   block(x+31*s-2,y-35,5,36,'#553327');
   block(x+31*s-6,y-36,13,11,'#8c4629');
   block(x+31*s-4,y-35,9,8,lit?'#fff6b1':'#80f6bb')
  }
  if(lit){glow(x,y-24,65,'#ffda6577');shine(x,y-33,6,gold)}
 }
 ctx.save();
 if(id===3){
  for(let y=36;y<H-32;y+=5){
   const x=409+76*Math.sin((y-223)*.021),dy=Math.sin(y*.26+t)*4;
   block(x-56+dy,y,112,5,'#181c38ac');block(x-53+dy,y,106,5,'#146581ac');
   block(x-46+dy,y,92,5,'#0daab44b');
   if((y-36)%20===0)block(x+Math.sin(y*.21+t)*32,y,16,2,'#92efff8a')
  }
 }
 if(id===4){
  const x=a.fire;
  block(0,40,Math.round(x),H-76,'#49112aaf');block(x-33,40,34,H-76,'#ff491085');
  for(let y=44;y<H-39;y+=10){
   const l=Math.floor(9+5*Math.sin(9*t+y)),f=x+2*Math.sin(y*7);
   block(f-5,y-l,8,l+10,'#ff5523');block(f-5,y,6,9,'#ffd05b');
   block(f-11-l%7,y-l*2,4,l+5,'#ff861c');block(f+4,y-l,3,4,'#fff799')
  }
 }
 if(id===5){
  const {x,y}=a.home;arch(a.home,false);marker(a.home,p,cam,mint);
  for(let j=0;j<(r.assist?6:4);j++){
   const left=x-((r.assist?6:4)*10)/2+j*10;
   block(left,y-48,10,8,'#25182d');block(left+1,y-47,8,6,j<a.hp?mint:'#63253b')
  }
  for(const e of r.mobs)marker(e,p,cam,'#ff886e')
 }
 if(id===6){
  const dark=Math.min(.57,(r.duration-t)*.105);
  ctx.fillStyle='rgba(11,9,46,'+Math.max(0,dark)+')';ctx.fillRect(cam.x,cam.y,VW,VH);
  glow(p.x,p.y-16,135,'#8575fd4b');
  for(let j=0;j<18;j++)shine((j*151)%W,(j*109)%H,1.7+.9*Math.sin(j+t*2),'#cab2ff')
 }
 if(id===7){
  arch(a.home,true);circle(a.home.x,a.home.y,58,'#fff0af');
  if(a.marks.some(m=>m.follow&&!m.safe))target(a.home,gold)
 }
 if(id===8||id===9&&a.stage===3){
  const rival=r.mobs.find(e=>e.rival||e.boss);
  if(rival)marker(rival,p,cam,'#ff6a72')
 }
 a.marks.forEach((m,j)=>{
  const {x,y}=m;
  if(id===3){
   const c=m.safe?mint:'#c570f8';
   ellipse(x,y,42,42,m.safe?'#44e6c68e':'#632668bf');circle(x,y,42,'#181730',5);circle(x,y,42,c,2);
   for(let i=0;i<5;i++)circle(x+Math.sin(5*i)*21,y+15*Math.cos(i)-((t*9+i*12)%16),2+(i%2),c,1.4);
   if(m.held>0){
    ctx.beginPath();ctx.arc(x,y,42,-Math.PI/2,Math.PI*m.held-Math.PI/2);
    ctx.strokeStyle=mint;ctx.lineWidth=5;ctx.stroke()
   }
   if(!m.safe)target(m,cyan)
  }else if(!m.safe){
   const color=m.scared?'#ff735a':m.follow?mint:id===9?cyan:gold;
   circle(x,y,m.follow?16:27,'#221931',4);circle(x,y,m.follow?16:27,color,2);
   glow(x,y-6,32,color+'66');
   if(id===9){
    ellipse(x,y+3,9,6,cyan);
    for(let i=-1;i<=1;i++)ellipse(x+8*i,y-10+4*Math.abs(i),3.5,4.5,cyan)
   }else{
    const animal=id===4?'koala':j?'wombat':'roo';
    sprite(ctx,animal,x,y+3,22,t+j,!!m.follow,p.x>x?1:-1)
   }
   if(!m.follow||m.scared)target(m,color)
  }
 });
 ctx.restore()
}
