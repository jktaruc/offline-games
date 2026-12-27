'use strict';
const $=id=>document.getElementById(id),cv=$('game'),ctx=cv.getContext('2d',{alpha:false});
let VW,VH,arena,biome=-1;
const sizes=[37,45,40,35,39,40,38,38,43,39];
let finishProgress=0;
const original=new Set(['roo','wombat','cockatoo','platypus','wisp','bat','thorn','stag']);
function sprite(c,k,...args){if(locals.includes(k))paintLocal(c,k,...args);else if(['shade','scorpion','serpent','stag'].includes(k))drawColossus(c,k,...args);else (original.has(k)?critter:beasts)(c,k,...args)}
function resize(){
 const w=innerWidth,h=innerHeight;
 let z=clamp(Math.min(w/308,h/265,Math.max(w/708,h/489)),1,Math.max(4,w/910,h/830));
 z=Math.max(z*(profile.settings.quality===0?1.12:1),w/1010,h/855);VW=Math.round(w/z);VH=Math.round(h/z);
 const scale=profile.settings.quality===0?1:Math.min(2,Math.max(1.25,z),Math.sqrt(1700000/(VW*VH)));
 cv.width=Math.round(VW*scale);cv.height=Math.round(VH*scale);
 ctx.setTransform(cv.width/VW,0,0,cv.height/VH,0,0);ctx.imageSmoothingEnabled=false
}
function glow(x,y,rad,c){
 if(profile.settings.quality===0)return;
 daylight.pool(ctx,x,y,rad,c)
}
function ellipse(x,y,rx,ry,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x|0,y|0,rx,ry,0,0,TAU);ctx.fill()
}
function circle(x,y,rad,c,w=1.4){
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,Math.max(rad,.1),0,TAU);ctx.stroke()
}
function shine(x,y,size=3,c='#fff3a2'){
 x=Math.round(x);y=Math.round(y);size=Math.round(size);ctx.fillStyle=c;ctx.fillRect(x-size,y,2*size+1,1);ctx.fillRect(x,y-size,1,2*size+1);if(size>3)ctx.fillRect(x-1,y-1,3,3)
}
function zone(z,t){
 const {x,y,rad,color}=z;
 if(z.fire&&z.hit){livingFire(z,t);return}
 if(z.branch&&z.t>0){ctx.fillStyle='#8a523a';ctx.fillRect(x-20,y-42*z.t,40,8);ctx.fillStyle='#fcc275';ctx.fillRect(x-20,y-42*z.t,40,2)}
 ellipse(x,y,rad,rad,z.hit?color+'90':'#5d092c84');circle(x,y,rad,color,2);
 if(!z.hit){
  circle(x,y,rad*(z.t/z.max),'#ffe9cd',1);
  if(z.cross||z.nova){
   ctx.fillStyle='#56172b';ctx.fillRect(x-4,y-10,9,19);
   ctx.fillStyle='#ffecbf';ctx.fillRect(x-2,y-8,5,10);ctx.fillRect(x-2,y+4,5,4)
  }
  for(let i=0;i<8;i++){let a=i*TAU/8+t*1.25;shine(x+Math.cos(a)*rad,y+Math.sin(a)*rad,2,'#ffddb5')}
 }else for(let i=0;i<10;i++){
  let a=i*2.4,X=x+Math.cos(a)*rad*(i+1)*.09,Y=y+Math.sin(a)*rad*(i+1)*.09;
  ctx.fillStyle='#731253';ctx.beginPath();ctx.moveTo(X-6,Y);ctx.lineTo(X+3,Y-22);ctx.lineTo(X+7,Y);ctx.fill();ctx.fillStyle='#fface9';ctx.fillRect(X,Y-19,3,10)
 }
}
function projectile(s,time){
 ctx.save();ctx.translate(s.x|0,s.y|0);
 if(s.bad){
  if(s.damage>1)circle(0,0,7,'#ffae82',2);
  ellipse(0,0,6,6,'#531736');ellipse(0,0,5,5,'#ff3380');ellipse(0,0,3,3,'#ffcf96');ctx.fillStyle='#fff';ctx.fillRect(-2,-2,2,2)
 }else{
  ctx.rotate(s.kind==='boom'?time*22:s.angle);ctx.fillStyle=s.color;
  if(s.kind==='boom'){
   ctx.fillStyle='#ee772c';ctx.fillRect(-10,-3,13,6);ctx.fillRect(-3,-3,6,13);
   ctx.fillStyle='#fff893';ctx.fillRect(-10,-3,13,2);ctx.fillRect(1,-3,2,13)
  }else if(s.kind==='wind'){
   ctx.beginPath();ctx.arc(-8,0,17,-1.05,1.05);ctx.lineWidth=5;ctx.strokeStyle=s.color;ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke()
  }else if(s.kind==='drop'){
   ellipse(0,0,6,6,'#035567');ellipse(0,0,5,5,'#32deb9');shine(2,-1,3,'#f4fff3')
  }else if(s.kind==='leaf'){
   ellipse(0,0,8,4,'#56a548');ctx.fillStyle='#c7fc6c';ctx.fillRect(-5,-2,11,2)
  }else{ctx.fillRect(-8,-2,16,4);ctx.fillStyle='#fff7bb';ctx.fillRect(1,-1,9,2)}
 }
 ctx.restore()
}
function drawMob(e,p,t){
 let x=e.x|0,y=e.y|0;
 if(e.dive>0){for(let i=0;i<3;i++)circle(x,y,10+i*5+e.dive*6,'#67eaff');return}
 if(e.boss&&e.arm>0){battleArt.entrance(e,x,y,t);return}
 if(e.arm>0){
  circle(x,y,8+e.arm*23,'#f1a1fa',1.5);glow(x,y,24,'#f36adf99');shine(x,y,4,'#ffc6ff');return
 }
 if(e.fan>0){
  ctx.save();ctx.translate(x,y-12);ctx.rotate(e.fanAim);ctx.fillStyle='#ff927d';
  for(let j=-1;j<=1;j++){ctx.save();ctx.rotate(.47*j);ctx.fillRect(e.r+2,-1.6,46-32*e.fan,3.2);ctx.restore()}
  ctx.restore()
 }
 if(e.warn>0&&!e.hunt){
  if(e.move==='charge'){
   ctx.save();ctx.translate(x,y);ctx.rotate(e.aim);
   let w=e.boss?220:123,h=e.r+7;ctx.fillStyle='#ff376259';ctx.fillRect(0,-h,w,h*2);
   ctx.fillStyle='#ff9a86';ctx.fillRect(0,-h,w,2);ctx.fillRect(0,h,w,2);ctx.restore()
  }else{
   circle(x,y-10,e.r+5+e.warn*12,'#ff74b1',2);shine(x,y-e.size-7,5,'#ffeb7f')
  }
 }
 daylight.shadow(x,y,e.r+4,e.boss?9:5);
 // Hostile chevrons point in at the feet. Drops have a level gold or mint base.
 const offset=Math.ceil(e.r*.68)+3;
 for(const side of [-1,1]){
  const base=x+side*offset;
  ctx.fillStyle='#49142c';ctx.fillRect(base-4,y-2,9,5);
  ctx.fillStyle=e.elite||e.boss?'#ff7044':'#ff486a';
  ctx.fillRect(base-3,y-1,7,3);ctx.fillRect(base+side*3-1,y-3,3,7);
  ctx.fillStyle='#ffcccc';ctx.fillRect(base+side*3,y-2,1,3)
 }
 if(e.boss||e.elite)glow(x,y-e.size*.43,e.size*.92,e.boss?'#c941f182':'#ff742598');
 if(e.hurt>0)ctx.globalAlpha=.61;
 if(e.shell)circle(x,y-12,18,'#ffdb6f',2);
 if(e.leap>0&&e.leap<.52)y-=Math.sin(e.leap/.52*Math.PI)*37;
 if(e.boss&&e.stage>1&&e.wildBoss)bossMantle(e,x,y,t);
 if(e.hunt)drawHunter(e,p,t,x,y);
 else if(e.boss)fauna.draw(ctx,e,t,x,y,p.x<x?-1:1)||sprite(ctx,e.kind,x,y,e.size,t+e.id,e.ice<=0,p.x<x?-1:1,e.warn>0||e.dash>0?1:0,e.stage||1);
 else if(e.rival)drawRival(e,p,t,x,y);else fauna.draw(ctx,e,t,x,y,p.x<x?-1:1)||sprite(ctx,e.kind,x,y,e.size,t+e.id,e.ice<=0,p.x<x?-1:1,e.warn>0||e.dash>0?1:0,e.stage||1);
 ctx.globalAlpha=1;
 if(e.elite&&!e.hunt)eliteMark(e,x,y);
 if(e.role||e.wildBoss)livingInsignia(e,x,y,t);
 if(e.ice>0||e.chill>0)circle(x,y-9,e.r+1,e.ice>0?'#cefaff':'#68d8ed',e.ice>0?3:1);
 if(e.ember>0)shine(x+6,y-9+4*Math.cos(t*9),4,'#ff8f3e');
 if(e.poison>0)shine(x-6,y-14+4*Math.sin(t*7),3,'#b1ff74');
 if(!e.boss&&e.hp<e.max){
  ctx.fillStyle='#190e2d';ctx.fillRect(x-11,y-e.size-6,22,4);ctx.fillStyle=e.elite?'#ffa348':'#ff6b9c';ctx.fillRect(x-10,y-e.size-5,20*e.hp/e.max,2)
 }
}
function renderEffect(f,t,hero,settings){
 let u=f.t/f.max,{x,y,color,rad}=f;ctx.save();ctx.globalAlpha=Math.min(1,u*2);
 if(f.kind==='loot'){pickupEffect(f,settings)}else if(f.kind==='ascend'){
  for(let j=0;j<21;j++){let a=j*TAU/21+t,d=29+76*(1-u);shine(x+d*Math.cos(a),y-20+d*Math.sin(a),4,color)}
  circle(x,y-15,90*u,color,3)
 }else if(f.kind==='text'){
  ctx.font='bold 13px Nunito, sans-serif';ctx.textAlign='center';ctx.fillStyle=color;ctx.strokeStyle='#211427';ctx.lineWidth=3;
  ctx.strokeText(f.label,x,y-54-21*(1-u));ctx.fillText(f.label,x,y-54-21*(1-u))
 }else if(f.kind==='burst'){
  for(let i=0;i<[4,9,14][settings.quality];i++){
   let a=i*2.399,d=(1-u)*(17+(i*23)%32);ctx.fillStyle=i%4?color:'#fff6ae';ctx.fillRect(x+Math.cos(a)*d|0,y-10+Math.sin(a)*d|0,i%3+1,i%3+1)
  }
 }else if(f.kind==='ring'){
  circle(x,y-6,rad*(1-u),color,3);circle(x,y-6,rad*(1-u)*.8,'#fff5ce',1)
 }else if(f.kind==='arc'&&hero.index===0){
  swordWake(f,u)
 }else if(f.kind==='arc'){
  let a=f.a+(.5-u)*.65,r=rad*(1-.35*u),span=f.full?Math.PI:1.79;
  ctx.beginPath();ctx.moveTo(x,y-9);ctx.arc(x,y-9,r,a-span,a+span);ctx.fillStyle=color+'59';ctx.fill();
  ctx.beginPath();ctx.arc(x,y-9,r,a-span,a+span);ctx.lineWidth=6;ctx.strokeStyle=color;ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#fff8b4';ctx.stroke()
 }else if(f.kind==='bolt'){
  ctx.beginPath();ctx.moveTo(x,y);
  for(let i=1;i<7;i++){
   let amt=1-i/7;ctx.lineTo(x*amt+f.end.x*(1-amt)+(f.bounce?0:Math.cos(i*2)*7),y*amt+f.end.y*(1-amt)+(f.bounce?Math.sin(amt*Math.PI)*-11:Math.sin(i*5)*6))
  }
  ctx.lineTo(f.end.x,f.end.y);ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#fffce6';ctx.lineWidth=1.6;ctx.stroke()
 }else if(f.kind==='hit'||f.kind==='heal'){
  let green=f.kind==='heal';
  if(settings.numbers||f.crit||green&&!f.picked){
   let yy=y-(f.high||25)-(f.crit?29:21)*(1-u)-6;ctx.font='bold '+(green||f.crit?15:11)+'px Nunito, sans-serif';ctx.textAlign='center';ctx.fillStyle=green?'#7affbf':f.crit?'#ffe463':'#fff';
   ctx.strokeStyle='#110f28';ctx.lineWidth=2.5;let text=(green?'+':'')+f.num;ctx.strokeText(text,x,yy);ctx.fillText(text,x,yy)
  }
  if(!green){shine(x,y-f.high*.62,f.crit?7:3);if(f.crit)for(let j=0;j<6;j++)shine(x+Math.cos(j)*22*(1-u),y-12+Math.sin(j)*22*(1-u),2,'#ffb339')}
 }else if(f.kind==='echo'){
  ctx.globalAlpha=u*.55;formSprite(ctx,hero.index,run?.evo??-1,x,y,sizes[hero.index],t,true,f.face,{swing:.12,skin:!!run?.skin})
 }
 combatAccent(f,t,hero,settings)
 ctx.restore()
}
function actor(r,h,t){
 let p=r.p,x=Math.round(p.x),y=Math.round(p.y),s=sizes[h.index],dir=p.face;
 daylight.shadow(x,y,17,6);glow(x,y-12,31,h.color+'5d');
 if(p.inv>0||p.wards)circle(x,y-14,24,p.inv>0?'#fff3a7':'#98edff97',p.inv>.5?2:1);
 if(p.flash>0&&Math.sin(t*60)>0)ctx.globalAlpha=.42;
 const cast=r.effects.find(f=>f.kind==='cast'),rise=r.effects.find(f=>f.kind==='ascend');
 formSprite(ctx,h.index,r.evo,x,y,s,t,p.walk,dir,{anchor:p,dy:p.dy,coarse:!profile.settings.quality,cast:cast?.t,ascend:rise?.t,flash:p.flash,won:r.phase==='won'?finishProgress:0,skin:r.skin,swing:p.swing,dash:p.dash,rage:p.rage,dead:r.phase==='lost'?finishProgress:0,low:p.hp<4});
 ctx.globalAlpha=1;
 if(r.evo>=0){
  let c=['#ffaa41','#87f8bf','#bcacff'][r.evo];for(let i=0;i<3;i++)shine(x+Math.sin(t*3+i*2)*15,y-6-(t*13+i*9)%25,2,c);
  if(r.evo===0)glow(x,y-2,15,'#ffa44370')
 }
 if(h.index===0&&r.phase!=='lost')glow(x+dir*17,y-25,22,'#ff84254a');
 for(let i=0;i<r.stats.orbit;i++){let a=orbitPos(r,i);glow(a.x,a.y,13,'#ff8112');ellipse(a.x,a.y,5,5,r.buffs.frost?'#8cfff9':'#ffb34a');shine(a.x,a.y,4)}
 r.pals.forEach((id,i)=>{
  let a=palPos(r,i),x=a.x|0,y=a.y|0,k=pals[id][3],v=Math.round(Math.sin(t*15)*3);
  if(id===3){glow(x,y,11,k+'90');shine(x,y,4);return}
  ctx.fillStyle='#1c1829';ctx.fillRect(x-5,y-5,10,9);ctx.fillStyle=k;ctx.fillRect(x-4,y-4,8,7);
  for(let z of [-1,1]){
   ctx.fillStyle=id===1?'#1778a1':'#874b4d';ctx.fillRect(x+z*5-2,y-3+v,5,4);
   if(id!==1)ctx.fillRect(x+z*3-1,y-6,3,3);
   ctx.fillStyle='#291a2a';ctx.fillRect(x+z*2-1,y-2,2,2)
  }
  if(id===2){ctx.fillStyle='#fcdfad';ctx.fillRect(x-1,y,3,3)}
 })
}
function marker(m,p,cam,color){
 let dx=m.x-p.x,dy=m.y-p.y;
 if(m.x>cam.x+18&&m.x<cam.x+VW-18&&m.y>cam.y+70&&m.y<cam.y+VH-43)return;
 let a=Math.atan2(dy,dx);ctx.save();ctx.translate(p.x+Math.cos(a)*68,p.y-10+Math.sin(a)*68);ctx.rotate(a);ctx.fillStyle=color;ctx.strokeStyle='#261528';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-4,6);ctx.lineTo(-2,0);ctx.lineTo(-4,-6);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
}
function draw(r,settings){
 let t=r.total,p=r.p,h=heroes[r.hero];
 const route=r.travel?.active?.kind;
 if(biome!==r.region||!arena||arena.route!==route){arena=null;biome=r.region;arena=daylight.ground(biome,route)}
 if(!arena.painted&&daylight.load(biome)?.naturalWidth)arena=daylight.ground(biome,route);
 let marginX=clamp(157*VW/innerWidth-48,28,142),marginY=clamp(185*VH/innerHeight-44,40,140);
 let cam={x:Math.round(clamp(p.x-VW/2,-marginX,Math.max(-marginX,W-VW+marginX))),y:Math.round(clamp(p.y-VH*.51,-marginY,Math.max(-marginY,H-VH+marginY)))};
 const boss=r.activeBoss&&r.mobs.find(e=>e.boss);
 if(boss&&boss.y<p.y){
  // Give the crown a little headroom below the two HUD rows. Limit the
  // shift so that a distant boss cannot push the hero into the thumb zone.
  const safeTop=(innerHeight<=500?85:innerWidth<600?168:145)*VH/innerHeight;
  const crown=boss.y-boss.size*1.08-safeTop;
  const aim=cam.y-(p.y-boss.y)*.67;
  cam.y=Math.round(clamp(Math.max(cam.y-VH*.24,Math.min(aim,crown)),-marginY,H-VH+marginY))
 }
 if(VW>W+2*marginX)cam.x=(W-VW)>>1;
 if(VH>H+2*marginY)cam.y=(H-VH)>>1;
 if(settings.shake&&r.shake>0){cam.x+=Math.round(Math.sin(t*86)*2);cam.y+=Math.round(Math.cos(t*70)*2)}
 ctx.save();ctx.translate(-cam.x,-cam.y);daylight.base(arena);if(settings.quality)arena.decor(ctx,t,cam,VW,VH);
 biomeLife(ctx,r.region,cam,VW,VH,t,settings.quality,false);showTerrain(r,t,settings.quality);
 scenery.atmosphere(r,t,settings.quality,cam,arena.trees);
 if(r.bush)livingGround(r,t,cam,settings.quality);
 if(r.trial)trialDraw(r,t,cam);
 drawTrail(ctx,r,settings.trail,settings.quality);
 for(const f of r.effects)if(f.kind==='cast'&&f.hero===0)quakeDust(f,settings.quality);
 for(let z of r.zones)zone(z,t);
 for(let d of r.drops)dropGround(d,t,settings);
 drawObjectives(r,t,cam);
 if(r.pod){
  let {x,y,id}=r.pod;glow(x,y-7,31,'#ffde62bf');circle(x,y-7,20+Math.sin(t*5)*2,'#fff8a6');
  ctx.fillStyle='#422e27';ctx.fillRect(x-11,y-18,22,20);ctx.fillStyle='#ffbf43';ctx.fillRect(x-12,y-19,24,3);ctx.fillRect(x-12,y,24,3);ellipse(x,y-9,7,6,pals[id][3]);
  for(let j=-10;j<=10;j+=5)ctx.fillRect(x+j,y-16,1,16);shine(x,y-28,6);marker(r.pod,p,cam,'#ffe041')
 }
 legacyDraw(r,t,cam);fusionDraw(r,t,cam);
 for(const e of r.mobs)if(e.hunt&&e.warn>0)hunterWarning(e,e.x,e.y);
 battleArt.departures(r,t,settings.quality);
 const layers=r.mobs.concat(p,arena.trees||[]).sort((a,b)=>a.y-b.y);
 for(const e of layers){
  if(e===p){actor(r,h,t);continue}
  if(e.boss)marker(e,p,cam,'#ff638f');
  if(e.x>cam.x-110&&e.x<cam.x+VW+110&&e.y>cam.y-90&&e.y<cam.y+VH+145||e.warn>0){
   if(e.tree)scenery.draw(e,r,t,settings.quality);
   else drawMob(e,p,t)
  }
 }
 biomeLife(ctx,r.region,cam,VW,VH,t,settings.quality,true);
 battleArt.focus(r,t,settings.quality);
 for(const s of r.bullets)if(!s.bad){projectileTrail(s,t,settings);projectile(s,t)}
 for(const f of r.effects)renderEffect(f,t,h,settings);
 dropSigns(r,t,settings,cam);
 battleArt.indicators(r,t);
 for(const s of r.bullets)if(s.bad){projectileTrail(s,t,settings);projectile(s,t)}
 if(finishProgress)finisher(r,finishProgress);
 ctx.restore();
 if(p.flash>0){ctx.strokeStyle='#ff50769d';ctx.lineWidth=10;ctx.strokeRect(0,0,VW,VH)}
}

// Unlike creatures, drops stay above a small shining plinth. The two marks
// share the pixels used in the inventory and remain distinct without colour.
const lootCache={};
function dropIcon(kind){
 if(!lootCache[kind])lootCache[kind]=relic.pickup(kind);
 return lootCache[kind]
}
function dropGround(d,t,settings){
 const x=Math.round(d.x),y=Math.round(d.y),heart=d.kind==='heart';
 const tint=heart?'#8affd4':'#ffe26c';
 ellipse(x,y,11,4,'#181325bf');
 ctx.fillStyle=tint;
 ctx.fillRect(x-6,y+1,13,2);ctx.fillRect(x-3,y+3,7,1);
 if(!settings.quality||d.pulling)return;
 const phase=t*3.5+d.y*.16;
 glow(x,y-13,23,tint+'85');
 for(let j=0;j<3;j++){
  let h=24+Math.round((j===1?10:0)+3*Math.sin(phase+j));
  ctx.fillStyle=tint+(j===1?'45':'20');ctx.fillRect(x-6+j*5,y-h,3,h);
  ctx.fillStyle=tint;ctx.fillRect(x-6+j*5,y-Math.round((t*19+11*j)%h),2,2)
 }
}
function dropSigns(r,t,settings,cam){
 const labels=[],marks=[];
 for(let d of r.drops){
  let x=Math.round(d.x),y=Math.round(d.y);
  if(x<cam.x-15||x>cam.x+VW+15||y<cam.y-5||y>cam.y+VH+80)continue;
  const heart=d.kind==='heart',c=heart?'#8affd4':'#ffe26c';
  const age=(d.life||(heart?11:13))-d.t,near=dist(r.p,d);
  // Lift a drop over a nearby creature, leaving the feet and its tell visible.
  let lift=0;
  if(!d.pulling){
   for(let e of r.mobs)if(e.arm<=0&&!e.dive&&Math.abs(x-e.x)<e.r+10&&Math.abs(y-e.y)<e.size*.7+15)
    lift=Math.max(lift,Math.min(43,y-e.y+e.size*.87));
   if(near<30)lift=Math.max(lift,34)
  }
  let bounce=age<.32?Math.sin(age*9.8)*9:0;
  let cy=y-13-Math.round(2*Math.sin(t*3.5+y*.16)+bounce+lift);
  // Stagger overlapping loot, keeping a dotted line to the pickup position.
  if(!d.pulling)for(let shift=0;shift<2;shift++){
   if(marks.some(m=>Math.abs(m.x-x)<19&&Math.abs(m.cy-cy)<18)){cy-=19;lift+=19}
   else break
  }
  if(lift>8){
   ctx.fillStyle=c+'c4';
   for(let j=cy+12;j<y-2;j+=5)ctx.fillRect(x-1,j,2,2)
  }
  if(near<22&&!d.pulling&&heart&&r.p.hp===r.p.max)ctx.globalAlpha=.65;
  if(lift>8||d.t<3){
   ellipse(x,cy,12,12,'#102035e0');
   if(d.t<3){
    ctx.beginPath();ctx.arc(x,cy,12,-Math.PI/2,-Math.PI/2+TAU*d.t/3);
    ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke()
   }
  }
  ctx.drawImage(dropIcon(d.kind),x-12,cy-12);
  ctx.globalAlpha=1;
  if(settings.quality&&!d.pulling){
   const phase=(t*1.2+y*.18)%1;
   shine(x+10,cy-6-Math.round(phase*7),1+Math.sin(phase*Math.PI)*3,c)
  }
  marks.push({x,cy,near,age,heart,c,pulling:d.pulling})
 }
 if(!settings.lootLabels)return;
 // Lay labels out after all sprites. Keep the closest few and give
 // priority to wounded players' hearts. Danger marks always win.
 const w=settings.large?38:32,h=settings.large?15:13;
 const order=m=>m.near-(m.heart&&r.p.hp<r.p.max?64:0);
 marks.sort((a,b)=>order(a)-order(b));
 for(let {x,cy,near,age,heart,c,pulling} of marks){
  if(labels.length===3)break;
  if(pulling||near<30||(age>2.1&&near>127))continue;
  const sy=cy-22;
  if(marks.some(m=>Math.abs(m.x-x)<w/2+11&&Math.abs(m.cy-sy)<h/2+12))continue;
  if(r.zones.some(z=>!z.hit&&Math.abs(z.x-x)<w/2+10&&Math.abs(z.y-sy)<h/2+10))continue;
  if(r.bullets.some(s=>s.bad&&Math.abs(s.x-x)<w/2+10&&Math.abs(s.y-sy)<h/2+8))continue;
  if(labels.some(l=>Math.abs(l.x-x)<w+1&&Math.abs(l.y-sy)<h+2))continue;
  if(r.mobs.some(e=>Math.abs(e.x-x)<e.r+w/2&&sy>e.y-e.size-4&&sy<e.y+5))continue;
  if(Math.abs(r.p.x-x)<31&&sy>r.p.y-48&&sy<r.p.y+4)continue;
  labels.push({x,y:sy});
  ctx.fillStyle='#0b142aef';ctx.fillRect(x-w/2,sy-6,w,h);
  ctx.fillStyle=c;ctx.fillRect(x-w/2,sy-6,2,h);
  ctx.textAlign='center';ctx.font='900 '+(settings.large?11:9)+'px Nunito, sans-serif';
  ctx.fillText(heart?'HEAL':'SEED',x+1,sy+(settings.large?5:4))
 }
}
function pickupEffect(f,settings){
 const v=1-f.t/f.max,heart=f.item==='heart',c=heart?'#8affd4':'#ffe16e';
 const x=Math.round(f.x)+(heart?-22:22),y=Math.round(f.y-33-v*34);
 ctx.drawImage(dropIcon(f.item),x-13,y-9,16,16);
 ctx.font='900 '+(settings.large?15:13)+'px Nunito, sans-serif';
 ctx.textAlign='left';ctx.lineWidth=3;ctx.strokeStyle='#171027';ctx.fillStyle=c;
 ctx.strokeText('+'+f.num,x+3,y+4);ctx.fillText('+'+f.num,x+3,y+4);
 if(settings.quality)for(let j=0;j<5;j++){
  const a=TAU*j/5+.33,r=10+19*v;
  shine(f.x+Math.cos(a)*r,f.y-9-11*v+Math.sin(a)*r*.65,3-2*v,c)
 }
}
