'use strict';
// Campaign events use a separate seeded deck so routing and gift draws remain independent.
const bushEvents={
 carrier:['Carrier','Defeat the shadow with the satchel',13],
 rescue:['Wild rescue','Touch the animal inside the green circle',14],
 fire:['Bushfire','Stay clear of spreading flames',11],
 flood:['Flash flood','Find the gap in the wave or dodge through',9],
 invasion:['Elite raid','Defeat both marked invaders',14]
};
function bushRoll(b){
 b.deckSeed=(Math.imul(b.deckSeed,22695477)+1)>>>0;
 return b.deckSeed/4294967296
}
function livingSetup(r){
 r.bush={deckSeed:r.seed^0x8baec42d,deck:[],previous:'',scene:null};
 r.bushFinds=[];r.rareFriends=[]
}
function livingWave(r){
 const b=r.bush;
 b.scene=null;b.notice=0;b.turn=0;b.spin=0;b.direction=0;b.tracking=false;
 // The first two waves have the tutorial and companion cage, the fifth a boss.
 // Route objectives always get their own wave.
 if(waveNo(r)<3||r.activeBoss||r.travel?.active)return;
 if(!b.deck.length)b.deck=Object.keys(bushEvents);
 const pool=b.deck.filter(k=>k!==b.previous&&(r.wave!==2||k!=='invasion'));
 const k=pool.length?pool[Math.floor(bushRoll(b)*pool.length)]:b.deck[0];
 b.previous=k;b.deck.splice(b.deck.indexOf(k),1);
 b.scene={kind:k,start:7+Math.round(7*bushRoll(b)),phase:'wait',left:bushEvents[k][2]}
}
function livingStatus(r){
 const a=r.bush?.scene;
 if(!a||a.phase!=='live')return '';
 return (a.kind==='invasion'?'Elite raid '+a.down+'/2':bushEvents[a.kind][0])+' · '+Math.ceil(a.left)+'s'
}
function livingRole(r,e){
 if(e.boss){
  e.wildBoss=true;e.aspect=r.region;
  if(!r.assist)e.plates=e.maxPlates=Math.ceil(e.max*(r.mode==='legend'?.08:.046));
  return
 }
 if(r.assist||e.elite||r.wave<2)return;
 if(e.kind==='snapper'&&r.clock===0&&r.travel?.active?.kind==='hunt')return;
 // Support roles are deliberately scarce. Their silhouettes retain their original attack.
 if(e.kind==='owl'){e.role='medic';return}
 if(e.kind==='frog')return;
 if(r.wave>=5&&e.id%13===4&&!r.mobs.some(m=>m.role==='medic')){
  e.role='medic';e.mend=1.6;return
 }
 if(r.wave>=3&&e.id%10===3){
  e.role='guard';e.shield=2;e.v*=.91;return
 }
 if((e.kind==='bat'||e.kind==='wisp'||e.kind==='ant')&&e.id%3!==0){
  e.role='flank';e.side=e.id%2?-1:1
 }
}
function livingAim(r,e,a,d,dt){
 const id=e.role,p=r.p;
 if(id==='flank'){
  if(d>58){
   const side=e.side*clamp((d-58)*.65,0,68);
   return Math.atan2(p.y-e.y+Math.cos(a)*side+(p.walk?p.dy*37:0),p.x-e.x-Math.sin(a)*side+(p.walk?p.dx*37:0))
  }
 }else if(id==='carrier'){
  // Steal away from the player but steer back into view at the wall.
  const phase=e.t*1.8+e.id;
  const ax=-Math.cos(a)+Math.sin(phase)*.62+(e.x<104?1.7:e.x>W-104?-1.7:0);
  const ay=-Math.sin(a)+Math.cos(phase)*.62+(e.y<113?1.7:e.y>H-93?-1.7:0);
  return Math.atan2(ay,ax)
 }else if(id==='guard'){
  if(e.shield>0&&e.t>=(e.escortAt||0)){
   e.escortAt=e.t+.4;
   const ally=r.mobs.find(m=>m!==e&&!m.boss&&!m.dead&&m.role!=='guard'&&!m.brute&&dist(m,e)<95);
   if(ally){ally.guardedBy=e.id;e.escort=ally.id}
  }
 }else if(id==='medic'){
  if(e.kind!=='owl'&&(e.mend-=dt)<=0){
   let best=null;
   for(const m of r.mobs)if(m!==e&&!m.dead&&m.hp<m.max&&dist(m,e)<157&&(!best||m.hp/m.max<best.hp/best.max))best=m;
   if(best){
    const n=Math.min(best.max-best.hp,best.boss?4:3);
    best.hp+=n;e.mend=3.8;
    effect(r,'bolt',{x:e.x,y:e.y-12},.38,{color:'#41ff96',end:{x:best.x,y:best.y-14}});
    effect(r,'text',best,.6,{label:'+'+Math.ceil(n),color:'#86ffad'})
   }else e.mend=.45
  }
  if(d<96)return a+Math.PI;
  if(d<142)return a+(e.id%2?1:-1)*1.42
 }
 if(e.hp<e.max*.45&&!e.fled&&d<77){
  e.fled=true;e.retreat=.76
 }
 if(e.retreat>0){
  e.retreat-=dt;return a+Math.PI+.38
 }
 return a
}
function guardImpact(r,e,n){
 if(e.plates>0){
  // Damage still gets through, even on the very first strike.
  const absorbed=Math.min(e.plates,n*.66);
  e.plates-=absorbed;
  if(e.plates<=0){
   e.breach=.55;e.cast=Math.max(1,e.cast);
   effect(r,'burst',e,.41,{color:'#b0fbff'});
   effect(r,'text',e,.8,{color:'#adf7ff',label:'Armour broken'});
   sound('ward')
  }
  return n-absorbed
 }
 const guard=e.role==='guard'?e:r.mobs.find(g=>g.id===e.guardedBy&&!g.dead&&g.escort===e.id&&g.arm<=0&&dist(e,g)<96);
 if(guard?.shield>0){
  guard.shield--;
  effect(r,'ring',guard,.31,{color:'#7eddff',rad:29});
  if(guard!==e)effect(r,'bolt',guard,.23,{color:'#66ddff',end:{x:e.x,y:e.y-8}});
  if(!guard.shield)effect(r,'burst',guard,.36,{color:'#adf7ff'});
  return n*.4
 }
 if(e!==guard)delete e.guardedBy;
 return n
}
function livingPhase(r,e){
 e.morph=e.t; // Grow a mantle over the next half second.
 if(r.mode==='legend'&&e.stage===2&&!r.assist){
  e.plates=e.maxPlates=Math.ceil(e.max*.054);
  announce(r,'Armour restored · Break the blue plates')
 }
}
function livingComplete(r,a,bounty,caption){
 if(a.phase!=='live')return;
 a.phase='done';r.bushFinds.push(a.kind);
 const before=harvest(r);
 addSeed(r,bounty);
 r.bush.notice=r.total+2.5;
 announce(r,caption+(bounty?' · +'+(harvest(r)-before)+' seeds':''),2.5);
 effect(r,'ring',r.p,.46,{rad:66,color:'#8affc3'});sound('clear')
}
function livingDefeat(r,e){
 const a=r.bush.scene;
 if(!a||a.phase!=='live')return;
 if(a.kind==='carrier'&&e.id===a.target)livingComplete(r,a,12,'Treasure recovered');
 if(a.kind==='invasion'&&e.invader&&++a.down===2)livingComplete(r,a,10,'Raid repelled')
}
function livingStart(r,a){
 const b=r.bush,p=r.p;
 a.phase='live';a.age=0;
 const side=p.x<W/2?1:-1;
 if(a.kind==='carrier'){
  const e=spawnMob(r,'wisp');
  e.x=p.x+130*side;e.y=clamp(p.y+43,91,H-79);e.role='carrier';e.hp=e.max=(16+r.region*6)*healthScale(r);
  e.elite=false;e.armour=0;e.sigil='';e.v=81;e.size=29;e.r=13;
  a.target=e.id
 }else if(a.kind==='rescue'){
  a.x=p.x+side*145;a.y=p.y+(p.y<H/2?1:-1)*105;
  const options=[0,1,2].filter(i=>!r.rareFriends.includes(i)&&!r.knownFriends?.includes(i));
  a.pet=options.length?options[Math.floor(bushRoll(b)*options.length)]:Math.floor(bushRoll(b)*3)
 }else if(a.kind==='fire'){
  a.front=0;a.x=p.x;a.y=p.y;a.dx=side;a.dy=p.y<H/2?1:-1;
  // The front fans out from one ignition. Every spot has its own warning.
  a.horizontal=bushRoll(b)>.5
 }else if(a.kind==='flood'){
  a.dx=side;a.x=a.from=p.x-side*220;
  a.gap=clamp(p.y+(p.y<H/2?95:-95),150,H-138);a.safe=68;a.wait=1.65;a.failed=false
 }else if(a.kind==='invasion'){
  a.down=0;
  for(const k of ['bat','thorn']){
   const e=spawnMob(r,k);
   e.role='';e.elite=true;e.invader=true;e.arm=1.23;e.sigil=k==='bat'?'fan':'guard';e.armour=k==='bat'?0:1;
   e.size=35;e.r=15;e.hp=e.max=(k==='bat'?10:15)*(1+.36*r.region)*healthScale(r)
  }
 }
 b.notice=r.total+3.1;announce(r,bushEvents[a.kind][1],3.1)
}
function livingStep(r,dt){
 const b=r.bush,p=r.p,a=b.scene;
 // Smooth angular velocity in radians per second. Abrupt reversals clear it.
 if(p.walk&&p.dash<=0){
  const angle=Math.atan2(p.dy,p.dx),delta=angle-b.direction;
  const spin=Math.atan2(Math.sin(delta),Math.cos(delta))/dt;
  b.turn=b.tracking&&Math.abs(spin)<3.4?b.turn+(spin-b.turn)*Math.min(1,dt*2.1):0;
  b.direction=angle;b.tracking=true;b.spin=Math.abs(b.turn)>.65?clamp(b.turn,-1.45,1.45):0
 }else{b.tracking=false;b.turn=b.spin=0}
 if(!a||a.phase==='done'||a.phase==='expired')return;
 if(a.phase==='wait'){
  // Don't start an event timer until the whole group fits after schedule().
  const slots=a.kind==='invasion'?2:a.kind==='carrier'?1:0;
  if(r.clock>=a.start&&fitsGroup(r,slots))livingStart(r,a);
  return
 }
 a.left-=dt;a.age+=dt;
 if(a.kind==='rescue'&&dist(p,a)<30){
  if(!r.rareFriends.includes(a.pet))r.rareFriends.push(a.pet);
  heal(r,2);livingComplete(r,a,4,['Bilby','Numbat','Sugar glider'][a.pet]+' rescued')
 }else if(a.kind==='fire'&&a.front<5&&a.age>=a.front*1.32){
  const i=a.front++;
  for(let j=-Math.min(2,i);j<=Math.min(2,i);j++){
   const depth=(i-1)*46,across=j*42;
   const x=a.x+a.dx*(a.horizontal?depth:across),y=a.y+a.dy*(a.horizontal?across:depth);
   if(x>34&&x<W-34&&y>51&&y<H-36)area(r,x,y,26,'#ff803c',r.assist?1.85:1.44,3.9).fire=true
  }
 }else if(a.kind==='flood'){
  if(a.age>a.wait){
   a.x=a.from+a.dx*143*(a.age-a.wait);
   if(!a.failed&&Math.abs(a.x-p.x)<16&&Math.abs(p.y-a.gap)>a.safe&&p.inv<=0){
    const before=p.hp;hurt(r,1);a.failed=true;
    if(p.hp<before)p.x=clamp(p.x+a.dx*28,60,W-60)
   }
  }
 }
 if(a.phase==='live'&&a.left<=0){
  if(a.kind==='fire')livingComplete(r,a,3,'Fire passed');
  else if(a.kind==='flood'&&!a.failed)livingComplete(r,a,5,'Flood escaped');
  else{
   a.phase='expired';
   if(a.kind==='carrier'){
    const e=r.mobs.find(m=>m.id===a.target);
    if(e){e.dead=true;effect(r,'burst',e,.34,{color:'#ffdb62'})}
   }
   announce(r,({carrier:'The carrier slipped away',rescue:'The animal fled',invasion:'Raid reward expired',flood:'Flood receded'})[a.kind],1.75)
  }
 }
}
// Palette overlays cover the terrain alone. Enemy tells, loot and actors retain full contrast.
function livingGround(r,t,cam,q){
 const dusk=.5-.5*Math.cos(t*TAU/96);
 ctx.save();ctx.globalAlpha=.37*dusk;
 ctx.fillStyle='#13144f';ctx.fillRect(cam.x,cam.y,VW,VH);
 if(q&&dusk>.4){
  ctx.globalAlpha=.75*dusk;
  for(let i=0;i<31;i++){
   const x=(i*307+19*Math.cos(t*.68+i))%W,y=(i*199+6*Math.sin(t*1.8+i))%H;
   if(x>cam.x&&x<cam.x+VW&&y>cam.y&&y<cam.y+VH)shine(x,y,1.5+Math.sin(i+t*3),'#d2ff85')
  }
 }
 ctx.restore();
 const a=r.bush.scene;
 if(!a||a.phase!=='live')return;
 if(a.kind==='rescue'){
  const {x,y,pet}=a;
  glow(x,y-8,38,'#1df6a0a4');circle(x,y-5,25+2*Math.sin(t*5),'#85ffbf',2);
  ellipse(x,y,17,5,'#122842bf');legacyAnimal(ctx,pet,x,y,22,t,r.p.x<x?-1:1);
  for(let i=0;i<4;i++){
   const th=i*TAU/4+t;shine(x+Math.cos(th)*25,y-5+Math.sin(th)*25,3,'#e3ff97')
  }
  marker(a,r.p,cam,'#8affba')
 }else if(a.kind==='carrier'||a.kind==='invasion'){
  for(const e of r.mobs)if(e.invader||e.id===a.target)marker(e,r.p,cam,e.invader?fightInk.danger:fightInk.gold)
 }else if(a.kind==='flood')livingFlood(a,cam,t,q)
}
function livingFlood(a,cam,t,q){
 const wait=a.age<a.wait;
 ctx.save();
 for(let part of [-1,1]){
  const bottom=a.gap+part*a.safe;
  const top=part<0?Math.max(cam.y,0):bottom;
  const end=part<0?bottom:Math.min(cam.y+VH,H);
  ctx.fillStyle='#309eea48';
  if(end<=top)continue;
  ctx.fillRect(a.x-92*a.dx,top,92*a.dx,end-top);
  ctx.fillStyle=wait?fightInk.rim:fightInk.danger;ctx.fillRect(a.x+14*a.dx,top,4,end-top);
  for(let y=top;y<end;y+=8){
   const x=Math.round(a.x+5*Math.sin(y/13+t*6));
   ctx.fillStyle='#16499199';ctx.fillRect(x,Math.floor(y),-43*a.dx,8);
   ctx.fillStyle='#3fd2ec';ctx.fillRect(x,Math.floor(y),-15*a.dx,8);
   ctx.fillStyle='#d8fbff';ctx.fillRect(x,Math.floor(y),-5*a.dx,8);
   if(q)ctx.fillRect(x-30*a.dx,Math.floor(y+3),-8*a.dx,2)
  }
  // A dotted cyan path shows the safe gap even before the wave enters the camera.
  ctx.strokeStyle='#75ffe4';ctx.lineWidth=2;ctx.setLineDash([4,6]);ctx.beginPath();
  ctx.moveTo(a.x,bottom);ctx.lineTo(a.x+420*a.dx,bottom);ctx.stroke();
  const x=cam.x+(a.dx>0?42:VW-42);
  if(wait)for(let i=0;i<3;i++){
   const y=bottom+part*(38+i*49);
   ctx.fillStyle=fightInk.hot;for(let j=-2;j<=2;j++)ctx.fillRect(x-Math.abs(j)*3*a.dx,y+3*j,5,3)
  }
 }
 ctx.restore()
}
function livingFire(z,t,soft){
 ellipse(z.x,z.y,z.rad,z.rad,fightInk.wine+(soft?'38':'8c'));circle(z.x,z.y,z.rad,fightInk.danger,1.5);
 const count=profile.settings.quality?7:3;
 for(let i=0;i<count;i++){
  const x=Math.round(z.x+Math.cos(i*2.4)*z.rad*.63),y=Math.round(z.y+Math.sin(i*2.4)*z.rad*.6);
  const h=Math.round(14+Math.cos(i+t*9)*6);
  ctx.fillStyle=fightInk.wine;ctx.fillRect(x-6,y-h+3,13,h);ctx.fillRect(x-3,y-h-3,6,7);
  ctx.fillStyle=fightInk.danger;ctx.fillRect(x-4,y-h+6,9,h-3);ctx.fillRect(x+1,y-h,4,7);
  ctx.fillStyle=fightInk.rim;ctx.fillRect(x-2,y-5,5,7);ctx.fillRect(x-2,y-h-10,2,3)
 }
}
// Phase II spreads four spines. The final phase doubles the crown and adds
// rotating, region-specific projections. All pixels remain behind the body.
function bossMantle(e,x,y,t){
 const i=e.aspect,high=e.stage===3,ink=['#7c3b21','#b02725','#263788','#702564'][i];
 const mid=['#e49549','#ff621d','#158dd2','#c556be'][i],lit=['#fff3ab','#ffdc62','#85fff0','#ff97f3'][i];
 const stretch=clamp((e.t-(e.morph||0))*2.1,0,1);
 if(stretch<=0)return;
 ctx.save();ctx.translate(x,y-e.size*.45);ctx.scale(stretch,stretch);
 const step=high?5:3;
 for(let j=0;j<step;j++)for(let s of [-1,1]){
  ctx.save();ctx.rotate(s*(.38+j*.42+Math.sin(t*3+j)*.07));
  const reach=Math.floor(e.size*(high?.59:.50)+5*Math.cos(j*1.4+t*3));
  ctx.fillStyle=ink;ctx.fillRect(-8,-reach,16,reach);ctx.fillRect(-5,-reach-6,10,8);
  ctx.fillStyle=mid;ctx.fillRect(-5,-reach,10,reach);ctx.fillRect(-3,-reach-5,6,9);
  ctx.fillStyle=lit;ctx.fillRect(-2,-reach-5,4,16);
  if(i===0){
   ctx.fillStyle='#713023';ctx.fillRect(-7,-reach+11,8,4);ctx.fillRect(1,-reach+15,6,4)
  }else if(i===1){
   ctx.fillStyle='#ffb437';ctx.fillRect(-3,-reach-10,5,14);ctx.fillRect(1,-reach-15-j%3,4,7);
   shine(4,-reach-21+Math.sin(j+t*9)*4,2,lit)
  }else if(i===2){
   circle(2,-reach-12,4+Math.cos(t*5+j),lit,2);shine(-2,-reach-10,2,lit)
  }else{
   ctx.fillRect(2,-reach,9,5);ctx.fillRect(8,-reach-6,4,6);ctx.fillRect(-11,-reach+6,12,4);
   ctx.fillStyle='#ffd8ea';ctx.fillRect(-10,-reach+2,5,7)
  }
  ctx.restore()
 }
 if(high&&profile.settings.quality){
  for(let n=0;n<9;n++){
   const a=t*1.4+TAU*n/9;
   shine(Math.cos(a)*e.size*.84,Math.sin(a)*e.size*.63,3+Math.sin(t*6+n),lit)
  }
 }
 ctx.restore()
}
function livingInsignia(e,x,y,t){
 const base=y-e.size;
 if(e.plates>0){
  const count=Math.ceil(e.plates/e.maxPlates*6);
  for(let i=0;i<count;i++){
   const px=x-21+i*8,py=base-4;
   ctx.fillStyle='#111631';ctx.fillRect(px-3,py-4,9,10);
   ctx.fillStyle='#4cafff';ctx.fillRect(px-2,py-3,7,7);ctx.fillRect(px,py+3,3,2);
   ctx.fillStyle='#caffff';ctx.fillRect(px-2,py-3,7,2);ctx.fillRect(px,py-1,2,4)
  }
 }else if(e.breach>0){
  for(let j=0;j<3;j++)shine(x+19*Math.cos(j*2.09+t*7),base-3+4*Math.sin(j*2.09+t*7),4,fightInk.ice)
 }
 if(e.role==='carrier'){
  const bx=x+Math.round(Math.sin(t*4)*4),by=y-12;
  // A soft leather pouch with a cinched neck, gold coins and a brass catch.
  ctx.save();ctx.translate(bx,by);
  const patch=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)};
  patch(-8,-8,17,16,fightInk.shade);patch(-10,-4,21,9,fightInk.shade);
  patch(-6,-13,13,8,fightInk.shade);patch(-4,-15,6,5,fightInk.brass);
  patch(-3,-15,4,3,fightInk.lemon);patch(1,-13,5,3,fightInk.gold);
  patch(-5,-10,12,5,'#a65329');patch(-7,-6,14,12,'#9a4026');patch(-8,-3,17,8,'#a95a2e');
  patch(-6,-4,10,7,'#d67c33');patch(-6,-4,2,5,'#ffac59');patch(4,-3,2,7,'#693239');
  patch(-6,-8,13,2,fightInk.gold);patch(-6,-8,7,1,fightInk.lemon);
  patch(-3,-3,7,7,fightInk.shade);patch(-2,-2,5,5,fightInk.gold);patch(-1,-1,3,3,fightInk.brass);
  shine(6,-12,3,fightInk.lemon);ctx.restore()
 }else if(e.role==='medic'){
  const yy=base-13;
  ellipse(x,yy,8,8,'#2a1539');ellipse(x,yy,6.5,6.5,'#1a7754');
  ctx.fillStyle='#c8ff91';ctx.fillRect(x-1,yy-5,3,10);ctx.fillRect(x-5,yy-1,10,3)
 }else if(e.role==='guard'&&e.shield>0){
  const px=x+11,py=y-15;
  ctx.fillStyle='#192244';ctx.fillRect(px-9,py-10,19,20);ctx.fillRect(px-5,py+10,11,3);
  ctx.fillStyle='#72c8ee';ctx.fillRect(px-7,py-8,15,16);ctx.fillRect(px-4,py+6,9,5);
  ctx.fillStyle='#29629d';ctx.fillRect(px-5,py-6,11,12);ctx.fillRect(px-2,py+4,5,4);
  ctx.fillStyle='#fffaff';ctx.fillRect(px-1,py-4,3,9);if(e.shield>1)ctx.fillRect(px-4,py-1,9,3)
 }
 if(e.invader){
  for(let j=0;j<4;j++){
   const a=j*TAU/4+t*2;
   shine(x+21*Math.cos(a),y-14+21*Math.sin(a),3,fightInk.rim)
  }
 }
}
