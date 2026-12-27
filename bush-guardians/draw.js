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
 z=Math.max(z*(profile.settings.quality===0?1.12:1),w/1010,h/855);VW=cv.width=Math.round(w/z);VH=cv.height=Math.round(h/z);ctx.imageSmoothingEnabled=false
}
// Combat cues only. Sprite palettes, world art and save data stay independent.
const fightInk=Object.freeze({
 danger:'#ff336b',rim:'#ff93a5',hot:'#fff2eb',wine:'#460d2c',shade:'#1a102a',
 teal:'#42e6de',deep:'#126074',ice:'#aafff4',white:'#f3fffc',fire:'#ff893b',
 gold:'#ffce46',lemon:'#fff4ab',mint:'#72ffce',brass:'#aa6322'
});
// Reuse the small radial lights. A canvas glow never filters the sprites.
const lightStamps=new Map();
function glow(x,y,rad,c){
 if(profile.settings.quality===0)return;
 let img=lightStamps.get(c);
 if(!img){
  if(lightStamps.size===32)lightStamps.delete(lightStamps.keys().next().value);
  img=document.createElement('canvas');img.width=img.height=64;
  const pen=img.getContext('2d'),g=pen.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');pen.fillStyle=g;pen.fillRect(0,0,64,64);
  lightStamps.set(c,img)
 }
 ctx.drawImage(img,Math.round(x-rad),Math.round(y-rad),rad*2,rad*2)
}
function ellipse(x,y,rx,ry,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x|0,y|0,rx,ry,0,0,TAU);ctx.fill()
}
function circle(x,y,rad,c,w=1.4){
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,Math.max(rad,.1),0,TAU);ctx.stroke()
}
function shine(x,y,size=3,c=fightInk.white){
 x=Math.round(x);y=Math.round(y);size=Math.round(size);ctx.fillStyle=c;ctx.fillRect(x-size,y,2*size+1,1);ctx.fillRect(x,y-size,1,2*size+1);if(size>3)ctx.fillRect(x-1,y-1,3,3)
}
// Stamps use the same native pixel grid as the battle canvas. Only the static
// portion is cached. Animated countdowns and hit checks remain independent.
function stampCanvas(w,h){
 const img=document.createElement('canvas');img.width=w;img.height=h;
 return img.getContext('2d')
}
const zoneStamps=new Map();
function zonePlate(rad,hit){
 const key=hit?-rad:rad;
 if(zoneStamps.has(key))return zoneStamps.get(key);
 const c=fightInk,r=Math.ceil(rad)+10,g=stampCanvas(2*r,2*r);
 g.translate(r,r);
 g.beginPath();g.arc(0,0,rad,0,TAU);g.fillStyle=hit?'#a21b4982':c.wine+'65';g.fill();
 g.strokeStyle=c.wine;g.lineWidth=3.5;g.stroke();
 g.strokeStyle=c.danger;g.lineWidth=2;g.stroke();
 if(!hit){
  g.fillStyle=c.hot;
  for(const side of [-1,1]){
   g.fillRect(side*rad-1,-3,3,7);g.fillRect(-3,side*rad-1,7,3)
  }
 }else{
  for(let i=0;i<7;i++){
   const a=i*2.4,X=Math.round(Math.cos(a)*rad*i*.134),Y=Math.round(Math.sin(a)*rad*i*.134);
   g.fillStyle=c.wine;g.beginPath();g.moveTo(X-6,Y);g.lineTo(X,Y-19);g.lineTo(X+6,Y);g.fill();
   g.fillStyle=c.danger;g.beginPath();g.moveTo(X-4,Y-2);g.lineTo(X,Y-16);g.lineTo(X+4,Y-2);g.fill();
   g.fillStyle=c.hot;g.fillRect(X-1,Y-15,2,7)
  }
 }
 if(zoneStamps.size>=24)zoneStamps.delete(zoneStamps.keys().next().value);
 const plate={image:g.canvas,offset:r};
 zoneStamps.set(key,plate);return plate
}
function zone(z,t){
 const {x,y,rad}=z,c=fightInk;
 if(z.fire&&z.hit){livingFire(z,t);return}
 if(z.branch&&z.t>0){ctx.fillStyle='#643444';ctx.fillRect(x-20,y-42*z.t,40,8);ctx.fillStyle=c.rim;ctx.fillRect(x-20,y-42*z.t,40,2)}
 if(rad>0&&rad<=128){
  const plate=zonePlate(rad,z.hit);
  ctx.drawImage(plate.image,Math.round(x)-plate.offset,Math.round(y)-plate.offset)
 }else if(rad>0){
  ellipse(x,y,rad,rad,c.wine+'65');circle(x,y,rad,c.danger,2)
 }
 if(!z.hit){
  circle(x,y,rad*z.t/z.max,c.hot,1);
  if(z.cross||z.nova||z.t<.55){
   ctx.fillStyle=c.wine;ctx.fillRect(x-4,y-10,9,19);
   ctx.fillStyle=c.hot;ctx.fillRect(x-2,y-8,5,10);ctx.fillRect(x-2,y+4,5,4)
  }
 }
}
// The lane uses the original warning length and direction. Draw its rails and
// arrowheads last so a pack, a swing or a loot beam cannot erase the tell.
function rushLane(e,front){
 const c=fightInk,w=e.hunt?e.hunt.reach:e.boss?220:123,h=e.r+(e.hunt?6:7);
 ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));ctx.rotate(e.aim);
 if(!front){
  ctx.fillStyle=c.danger+'44';ctx.fillRect(0,-h,w,h*2)
 }else{
  for(const side of [-1,1]){
   ctx.fillStyle=c.wine;ctx.fillRect(0,side*h-2,w,4);
   ctx.fillStyle=c.danger;ctx.fillRect(0,side*h-1,w,2);
   ctx.fillStyle=c.rim;ctx.fillRect(0,side*h,w,1)
  }
  ctx.beginPath();
  for(let n=w-4;n>e.r+8;n-=32){
   ctx.moveTo(n-6,-6);ctx.lineTo(n,0);ctx.lineTo(n-6,6)
  }
  ctx.lineWidth=5;ctx.strokeStyle=c.wine;ctx.stroke();
  ctx.lineWidth=2.5;ctx.strokeStyle=e.warn<.25?c.hot:c.rim;ctx.stroke()
 }
 ctx.restore()
}
function projectile(s,time){
 const c=fightInk;
 ctx.save();ctx.translate(s.x|0,s.y|0);
 if(s.bad){
  if(s.damage>1)circle(0,0,8,c.rim,2);
  ellipse(0,0,6,6,c.wine);ellipse(0,0,5,5,c.danger);
  ctx.fillStyle=c.hot;ctx.fillRect(-2,-2,4,4)
 }else{
  ctx.rotate(s.kind==='boom'?time*22:s.angle);ctx.fillStyle=c.teal;
  if(s.kind==='boom'){
   ctx.fillRect(-10,-3,13,6);ctx.fillRect(-3,-3,6,13);
   ctx.fillStyle=c.white;ctx.fillRect(-10,-3,13,2);ctx.fillRect(1,-3,2,13)
  }else if(s.kind==='wind'){
   ctx.beginPath();ctx.arc(-8,0,17,-1.05,1.05);ctx.lineWidth=4;ctx.strokeStyle=c.teal;ctx.stroke();ctx.lineWidth=1.5;ctx.strokeStyle=c.white;ctx.stroke()
  }else if(s.kind==='drop'){
   ellipse(0,0,6,6,c.deep);ellipse(0,0,5,5,c.teal);shine(2,-1,3,c.white)
  }else if(s.kind==='leaf'){
   ellipse(0,0,8,4,c.teal);ctx.fillStyle=c.white;ctx.fillRect(-5,-2,11,2)
  }else{ctx.fillRect(-8,-2,16,4);ctx.fillStyle=c.white;ctx.fillRect(1,-1,9,2)}
 }
 ctx.restore()
}
const contactShadows=new Map();
function contactShadow(x,y,r){
 if(!(r>0&&r<=100))return;
 let stamp=contactShadows.get(r);
 if(!stamp){
  const w=Math.ceil(r),g=stampCanvas(w*2,10);
  g.fillStyle='#130f30a0';g.beginPath();g.ellipse(w,5,r,5,0,0,TAU);g.fill();
  stamp=g.canvas;
  if(contactShadows.size>=32)contactShadows.delete(contactShadows.keys().next().value);
  contactShadows.set(r,stamp)
 }
 ctx.drawImage(stamp,x-stamp.width/2,y-5)
}
function drawMob(e,p,t){
 let x=e.x|0,y=e.y|0;
 const c=fightInk;
 if(e.dive>0){for(let i=0;i<3;i++)circle(x,y,10+i*5+e.dive*6,c.rim);return}
 if(e.arm>0){
  circle(x,y,8+e.arm*23,c.danger,1.5);shine(x,y,3,c.rim);return
 }
 if(e.fan>0){
  ctx.save();ctx.translate(x,y-12);ctx.rotate(e.fanAim);ctx.fillStyle=c.danger;
  for(let j=-1;j<=1;j++){ctx.save();ctx.rotate(.47*j);ctx.fillRect(e.r+2,-1.6,46-32*e.fan,3.2);ctx.restore()}
  ctx.restore()
 }
 if(e.warn>0&&!e.hunt&&e.move!=='charge'){
  circle(x,y-10,e.r+5+e.warn*12,c.danger,2);shine(x,y-e.size-7,5,c.rim)
 }
 contactShadow(x,y,e.r+4);
 if(e.hurt>0)ctx.globalAlpha=.61;
 if(e.shell)circle(x,y-12,18,'#c8c6eb',1.5);
 if(e.leap>0&&e.leap<.52)y-=Math.sin(e.leap/.52*Math.PI)*37;
 if(e.boss&&e.stage>1&&e.wildBoss)bossMantle(e,x,y,t);
 if(e.hunt)drawHunter(e,p,t,x,y);
 else if(e.rival)drawRival(e,p,t,x,y);else sprite(ctx,e.kind,x,y,e.size,t+e.id,e.ice<=0,p.x<x?-1:1,e.warn>0||e.dash>0?1:0,e.stage||1);
 ctx.globalAlpha=1;
 if(e.elite&&!e.hunt)eliteMark(e,x,y);
 if(e.role||e.wildBoss)livingInsignia(e,x,y,t);
 if(e.ice>0||e.chill>0)circle(x,y-9,e.r+1,e.ice>0?'#cefaff':'#68d8ed',e.ice>0?3:1);
 if(e.ember>0)shine(x+6,y-9+4*Math.cos(t*9),4,c.ice);
 if(e.poison>0)shine(x-6,y-14+4*Math.sin(t*7),3,c.teal);
 // Boss health already has a fixed HUD meter.
 if(!e.boss&&e.hp<e.max&&(e.elite||e.invader||e.brute||e.rival||e.role==='carrier')){
  ctx.fillStyle='#190e2d';ctx.fillRect(x-11,y-e.size-6,22,4);ctx.fillStyle='#cec3ee';ctx.fillRect(x-10,y-e.size-5,20*e.hp/e.max,2)
 }
}
function renderEffect(f,t,hero,settings){
 const u=f.t/f.max,{x,y,rad}=f,c=fightInk;
 ctx.save();ctx.globalAlpha=Math.min(1,u*2);
 if(f.kind==='loot')pickupEffect(f,settings);
 else if(f.kind==='ascend'){
  for(let j=0;j<12;j++){let a=j*TAU/12+t,d=29+76*(1-u);shine(x+d*Math.cos(a),y-20+d*Math.sin(a),3,c.ice)}
  circle(x,y-15,90*u,c.teal,2)
 }else if(f.kind==='text'){
  const reward=f.label.includes('seeds');
  ctx.font='bold 11px Nunito, sans-serif';ctx.textAlign='center';ctx.fillStyle=reward?c.gold:c.mint;ctx.strokeStyle=c.shade;ctx.lineWidth=3;
  ctx.strokeText(f.label,x,y-55-21*(1-u));ctx.fillText(f.label,x,y-55-21*(1-u))
 }else if(f.kind==='burst'){
  const colour=f.color==='#ffc863'?c.gold:f.color==='#ff5569'?c.rim:c.ice;
  for(let i=0;i<(settings.quality?6:3);i++){
   const a=i*2.399,d=(1-u)*(17+(i*23)%32);
   shine(x+Math.cos(a)*d,y-10+Math.sin(a)*d,1,colour)
  }
 }else if(f.kind==='ring'){
  circle(x,y-6,rad*(1-u),c.teal,2);circle(x,y-6,rad*(1-u)-2,c.ice,1)
 }else if(f.kind==='arc'){
  // The strike checks distance from the feet and dot > -.27. Keep the
  // outer edge at that reach while a short highlight sweeps inside it.
  const span=f.full?Math.PI:Math.acos(-.27),a=f.a-span,b=f.a+span;
  ctx.globalAlpha=Math.max(0,Math.min(1,(u-.19)*1.65))*.78;
  ctx.beginPath();ctx.arc(x,y,rad-1.5,a,b);
  ctx.lineWidth=3;ctx.strokeStyle=c.teal;ctx.stroke();
  ctx.lineWidth=1;ctx.strokeStyle=c.white;ctx.stroke();
  const tip=Math.min(b,a+2*span*(.13+1.2*(1-u)));
  ctx.beginPath();ctx.arc(x,y,rad-4,Math.max(a,tip-.94),tip);
  ctx.strokeStyle=hero.index===0?c.fire:c.ice;ctx.lineWidth=2;ctx.stroke()
 }else if(f.kind==='bolt'){
  ctx.beginPath();ctx.moveTo(x,y);
  for(let i=1;i<7;i++){
   let amt=1-i/7;ctx.lineTo(x*amt+f.end.x*(1-amt)+(f.bounce?0:Math.cos(i*2)*7),y*amt+f.end.y*(1-amt)+(f.bounce?Math.sin(amt*Math.PI)*-11:Math.sin(i*5)*6))
  }
  ctx.lineTo(f.end.x,f.end.y);ctx.strokeStyle=c.teal;ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle=c.white;ctx.lineWidth=1.2;ctx.stroke()
 }else if(f.kind==='hit'||f.kind==='heal'){
  const green=f.kind==='heal';
  if(settings.numbers||f.crit||green&&!f.picked){
   let yy=y-(f.high||25)-21*(1-u)-6;ctx.font='bold '+(green||f.crit?13:10)+'px Nunito, sans-serif';ctx.textAlign='center';ctx.fillStyle=green?c.mint:f.crit?c.ice:c.white;
   ctx.strokeStyle=c.shade;ctx.lineWidth=2.5;let text=(green?'+':'')+f.num;ctx.strokeText(text,x,yy);ctx.fillText(text,x,yy)
  }
 }else if(f.kind==='echo'){
  ctx.globalAlpha=u*.28;formSprite(ctx,hero.index,run?.evo??-1,x,y,sizes[hero.index],t,true,f.face,{swing:.12,skin:!!run?.skin})
 }
 combatAccent(f,t,hero,settings);
 ctx.restore()
}

// Two reusable, native-resolution masks work with the existing form renderer,
// including mirrored, sheared and skinned frames. No sprite readback or blur.
const focusSprite=(()=>{
 let pose,edge,pool,previous;
 function surface(w,h){
  const a=document.createElement('canvas');a.width=w;a.height=h;
  const g=a.getContext('2d');g.imageSmoothingEnabled=false;return g
 }
 return function(r,h,t,x,y){
  const p=r.p,c=fightInk;
  if(!pose){
   pose=surface(144,108);edge=surface(144,108);pool=surface(76,36);
   pool.scale(1,.47);
   const g=pool.createRadialGradient(38,38,0,38,38,38);
   g.addColorStop(0,c.white+'d0');g.addColorStop(.42,c.teal+'80');g.addColorStop(1,c.teal+'00');
   pool.fillStyle=g;pool.fillRect(0,0,76,76)
  }
  ctx.drawImage(pool.canvas,x-38,y-19);
  ellipse(x,y,15,4,'#101c32a0');
  if(p.wards){
   // The pointed shield and the moving invulnerability dashes can coexist.
   ctx.beginPath();ctx.moveTo(x,y-43);
   for(const [dx,dy] of [[23,-35],[22,-12],[16,-3],[0,6],[-16,-3],[-22,-12],[-23,-35]])ctx.lineTo(x+dx,y+dy);
   ctx.closePath();ctx.fillStyle=c.teal+'28';ctx.fill();
   ctx.strokeStyle=c.teal;ctx.lineWidth=2;ctx.stroke()
  }
  if(p.inv>0){
   ctx.save();ctx.setLineDash([9,5]);ctx.lineDashOffset=-t*25;
   circle(x,y-16,27,c.white,1.8);ctx.restore()
  }
  // Reuse the last outlined pose between animation frames. Include both
  // blink thresholds, the movement clock and every input to formSprite.
  const tick=t*3,blink=tick%10;
  const key=[h.index,r.evo,r.skin,p.walk,p.face,p.swing,p.dash>0,p.rage>0,p.hp<4,
   Math.floor(t*13),Math.floor(tick),blink>9.65,blink>=9.7,p.flash>0?(Math.sin(t*55)>0?1:2):0].join('/');
  if(key!==previous){
   pose.clearRect(0,0,144,108);
   formSprite(pose,h.index,r.evo,72,84,sizes[h.index],t,p.walk,p.face,
    {skin:r.skin,swing:p.swing,dash:p.dash,rage:p.rage,low:p.hp<4});
   edge.clearRect(0,0,144,108);
   edge.drawImage(pose.canvas,-1,0);edge.drawImage(pose.canvas,1,0);
   edge.drawImage(pose.canvas,0,-1);edge.drawImage(pose.canvas,0,1);
   edge.globalCompositeOperation='source-in';edge.fillStyle=c.white;edge.fillRect(0,0,144,108);
   edge.globalCompositeOperation='source-over';
   if(p.flash>0){
    pose.globalCompositeOperation='source-atop';
    pose.fillStyle=Math.sin(t*55)>0?'#ffffffa6':c.rim+'80';pose.fillRect(0,0,144,108);
    pose.globalCompositeOperation='source-over'
   }
   previous=key
  }
  ctx.drawImage(edge.canvas,x-72,y-84);ctx.drawImage(pose.canvas,x-72,y-84)
 }
})();
function actor(r,h,t){
 const p=r.p,x=Math.round(p.x),y=Math.round(p.y),dir=p.face,c=fightInk;
 if(r.phase==='lost'){
  formSprite(ctx,h.index,r.evo,x,y,sizes[h.index],t,p.walk,dir,{skin:r.skin,dead:finishProgress});return
 }
 for(let i=0;i<r.stats.orbit;i++){let a=orbitPos(r,i);glow(a.x,a.y,13,c.teal+'80');ellipse(a.x,a.y,5,5,c.teal);shine(a.x,a.y,4)}
 focusSprite(r,h,t,x,y);
 if(h.id==='wombat'){
  ctx.save();ctx.translate(x+10*dir,y-12);ctx.scale(dir,1);ctx.rotate(p.swing>0?1.12-p.swing*4:.59+Math.sin(t*4)*.07);
  ctx.fillStyle=c.white;ctx.fillRect(-3,-26,6,25);
  ctx.fillStyle=c.fire;ctx.fillRect(-2,-25,4,21);
  ctx.fillStyle=c.white;ctx.fillRect(-1,-24,2,19);
  ctx.fillStyle=c.deep;ctx.fillRect(-6,-5,12,4);
  ctx.fillStyle=c.ice;ctx.fillRect(-6,-5,12,2);ctx.restore()
 }
}
function companions(r,t){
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
 if(biome!==r.region||!arena||arena.route!==route){arena=null;biome=r.region;arena=makeArena(biome,W,H,route)}
 let marginX=clamp(157*VW/innerWidth-48,28,142),marginY=clamp(185*VH/innerHeight-44,40,140);
 let cam={x:Math.round(clamp(p.x-VW/2,-marginX,Math.max(-marginX,W-VW+marginX))),y:Math.round(clamp(p.y-VH*.51,-marginY,Math.max(-marginY,H-VH+marginY)))};
 if(VW>W+2*marginX)cam.x=(W-VW)>>1;
 if(VH>H+2*marginY)cam.y=(H-VH)>>1;
 if(settings.shake&&r.shake>0){cam.x+=Math.round(Math.sin(t*86)*2);cam.y+=Math.round(Math.cos(t*70)*2)}
 ctx.save();ctx.translate(-cam.x,-cam.y);ctx.drawImage(arena.canvas,-arena.pad,-arena.pad);if(settings.quality)arena.decor(ctx,t,cam,VW,VH);
 biomeLife(ctx,r.region,cam,VW,VH,t,settings.quality,false);showTerrain(r,t,settings.quality);
 if(r.bush)livingGround(r,t,cam,settings.quality);
 if(r.trial)trialDraw(r,t,cam);
 drawTrail(ctx,r,settings.trail,settings.quality);
 const c=fightInk;
 for(const d of r.drops)if(inView(d,cam,42))dropGround(d,t,settings);
 drawObjectives(r,t,cam);
 if(r.pod){
  const {x,y,id}=r.pod;
  glow(x,y-10,29,c.gold+'78');circle(x,y-9,21+Math.sin(t*5)*2,c.lemon);
  treasure.cage(x,y,id,false,t);marker(r.pod,p,cam,c.gold)
 }
 legacyDraw(r,t,cam);fusionDraw(r,t,cam);companions(r,t);
 for(const z of r.zones)if(inView(z,cam,z.rad+48))zone(z,t);
 for(const e of r.mobs)if(e.warn>0&&(e.hunt||e.move==='charge'))rushLane(e,false);
 for(const e of r.mobs){
  if(e.boss)marker(e,p,cam,c.danger);
  if(inView(e,cam,e.boss?110:62)||e.warn>0)drawMob(e,p,t)
 }
 biomeLife(ctx,r.region,cam,VW,VH,t,settings.quality,true);
 for(const s of r.bullets)if(!s.bad&&inView(s,cam,35)){projectileTrail(s,t,settings);projectile(s,t)}
 let departures=settings.quality?5:2,chain;
 for(const f of r.effects){
  if(f.defeated){
   if(departures&&inView(f,cam,48)&&f.t/f.max>.26){fadeLeaves(f,settings.quality);departures--}
  }else if(f.kind==='text'&&f.label.includes(' chain '))chain=f;
  else renderEffect(f,t,h,settings)
 }
 dropSigns(r,t,settings,cam);
 // Redraw warning edges without obscuring either the guardian or incoming shots.
 for(const z of r.zones)if((!z.hit||z.ongoing>0)&&inView(z,cam,z.rad+4)){
  circle(z.x,z.y,z.rad,c.danger,1.6);
  if(!z.hit&&z.t<.55)circle(z.x,z.y,z.rad-2,c.hot,1)
 }
 for(const e of r.mobs)if(e.warn>0&&(e.hunt||e.move==='charge'))rushLane(e,true);
 if(chain){
  // The level HUD already shows the streak. Pin the small reward below it.
  const x=cam.x+(innerWidth<600?VW-37:36),y=cam.y+(innerWidth<600?119:87)*VH/innerHeight;
  ctx.save();ctx.globalAlpha=Math.min(1,chain.t*4);
  ctx.font='bold 10px Nunito, sans-serif';ctx.textAlign='center';ctx.lineWidth=3;
  ctx.strokeStyle=c.shade;ctx.fillStyle=c.gold;ctx.strokeText(chain.label,x,y);ctx.fillText(chain.label,x,y);ctx.restore()
 }
 actor(r,h,t);
 for(const s of r.bullets)if(s.bad&&inView(s,cam,30)){projectileTrail(s,t,settings);projectile(s,t)}
 if(finishProgress)finisher(r,finishProgress);
 ctx.restore();
 if(p.flash>0){ctx.strokeStyle=c.danger+'ad';ctx.lineWidth=10;ctx.strokeRect(0,0,VW,VH)}
}
function inView(a,cam,pad){
 return a.x>cam.x-pad&&a.x<cam.x+VW+pad&&a.y>cam.y-pad&&a.y<cam.y+VH+pad
}

// Draw-time help only. Repainting a drop never spends a second label and
// discarded runs and drops retain no references in the renderer.
const lootHints=new WeakMap();
function allowLabel(r,d){
 let hints=lootHints.get(r);
 if(!hints){hints={seed:0,heart:0,shown:new WeakSet()};lootHints.set(r,hints)}
 if(hints.shown.has(d))return true;
 if(hints[d.kind]>=3)return false;
 hints[d.kind]++;hints.shown.add(d);return true
}
function dropGround(d,t,settings){
 const x=Math.round(d.x),y=Math.round(d.y),heart=d.kind==='heart';
 const tint=heart?fightInk.mint:fightInk.gold;
 ellipse(x,y,11,4,'#181325bf');
 ctx.fillStyle=tint;
 ctx.fillRect(x-6,y+1,13,2);ctx.fillRect(x-3,y+3,7,1);
 if(!settings.quality||d.pulling)return;
 glow(x,y-12,20,tint+'76');
 const height=Math.round(17+3*Math.sin(t*3.5+y*.16));
 ctx.fillStyle=tint+'36';ctx.fillRect(x-3,y-height,7,height);
 ctx.fillStyle=tint;ctx.fillRect(x-1,y-1-Math.floor((t*17+y)%height),2,2)
}
function dropSigns(r,t,settings,cam){
 const labels=[],marks=[];
 for(let d of r.drops){
  let x=Math.round(d.x),y=Math.round(d.y);
  if(x<cam.x-15||x>cam.x+VW+15||y<cam.y-5||y>cam.y+VH+80)continue;
  const heart=d.kind==='heart',c=heart?fightInk.mint:fightInk.gold;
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
  if(d.pulling&&settings.quality){
   const a=Math.atan2(d.y-r.p.y,d.x-r.p.x);
   ctx.fillStyle=c+'92';
   for(let i=1;i<=3;i++)ctx.fillRect(x+Math.round(Math.cos(a)*(8+i*4)),cy+Math.round(Math.sin(a)*(8+i*4)),4-i,4-i)
  }
  ctx.drawImage(treasure.item(d.kind),x-12,cy-12);
  ctx.globalAlpha=1;
  if(settings.quality&&!d.pulling){
   const phase=(t*1.2+y*.18)%1;
   shine(x+10,cy-6-Math.round(phase*7),1+Math.sin(phase*Math.PI)*3,c)
  }
  marks.push({d,x,cy,near,age,heart,c,pulling:d.pulling})
 }
 if(!settings.lootLabels)return;
 // Lay labels out after all sprites. Keep the closest few and give
 // priority to wounded players' hearts. Danger marks always win.
 const w=settings.large?38:32,h=settings.large?15:13;
 const order=m=>m.near-(m.heart&&r.p.hp<r.p.max?64:0);
 marks.sort((a,b)=>order(a)-order(b));
 for(let {d,x,cy,near,age,heart,c,pulling} of marks){
  if(labels.length===3)break;
  if(pulling||near<30||(age>2.1&&near>127))continue;
  const sy=cy-22;
  if(marks.some(m=>Math.abs(m.x-x)<w/2+11&&Math.abs(m.cy-sy)<h/2+12))continue;
  if(r.zones.some(z=>!z.hit&&Math.abs(z.x-x)<w/2+10&&Math.abs(z.y-sy)<h/2+10))continue;
  if(r.bullets.some(s=>s.bad&&Math.abs(s.x-x)<w/2+10&&Math.abs(s.y-sy)<h/2+8))continue;
  if(labels.some(l=>Math.abs(l.x-x)<w+1&&Math.abs(l.y-sy)<h+2))continue;
  if(r.mobs.some(e=>Math.abs(e.x-x)<e.r+w/2&&sy>e.y-e.size-4&&sy<e.y+5))continue;
  if(Math.abs(r.p.x-x)<31&&sy>r.p.y-48&&sy<r.p.y+4)continue;
  if(!allowLabel(r,d))continue;
  labels.push({x,y:sy});
  ctx.fillStyle='#0b142aef';ctx.fillRect(x-w/2,sy-6,w,h);
  ctx.fillStyle=c;ctx.fillRect(x-w/2,sy-6,2,h);
  ctx.textAlign='center';ctx.font='900 '+(settings.large?11:9)+'px Nunito, sans-serif';
  ctx.fillText(heart?'HEAL':'SEED',x+1,sy+(settings.large?5:4))
 }
}
function pickupEffect(f,settings){
 const v=1-f.t/f.max,heart=f.item==='heart',c=heart?fightInk.mint:fightInk.gold;
 const x=Math.round(f.x)+(heart?-22:22),y=Math.round(f.y-33-v*34);
 ctx.drawImage(treasure.item(f.item),x-13,y-9,16,16);
 ctx.font='900 '+(settings.large?15:13)+'px Nunito, sans-serif';
 ctx.textAlign='left';ctx.lineWidth=3;ctx.strokeStyle='#171027';ctx.fillStyle=c;
 ctx.strokeText('+'+f.num,x+3,y+4);ctx.fillText('+'+f.num,x+3,y+4);
 if(settings.quality)for(let j=0;j<5;j++){
  const a=TAU*j/5+.33,r=10+19*v;
  shine(f.x+Math.cos(a)*r,f.y-9-11*v+Math.sin(a)*r*.65,3-2*v,c)
 }
}
