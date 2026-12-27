'use strict';
// Combat layers share the arena camera. Keep the tells visible over vegetation.
function showTerrain(r,t,q){
 for(let v of r.tiles){
  let {x,y,kind}=v,a=tidalRadius(r,v);
  ctx.save();ctx.translate(x,y);
  let c=['#dfac68',fightInk.danger,'#9ac665','#4ae0dc'][kind];
  if(!kind){
   ellipse(0,0,32,17,'#433328b0');ellipse(0,-4,29,14,'#8d5b35');ellipse(0,-6,24,11,'#c58a4a');ellipse(0,-3,20,10,'#452632');ellipse(0,0,15,7,'#140f23');
   for(let j=-1;j<2;j++)ctx.fillStyle='#ffd886',ctx.fillRect(-6+j*11,-15+j*j*2,7,3);
   if(dist(v,r.p)<32){circle(0,0,32,'#84ffbc');shine(0,-28)}
  }else{
   ellipse(0,0,a,a,['',fightInk.wine+'65','#1c4428aa','#188db97a'][kind]);
   ctx.lineWidth=1;ctx.setLineDash([4,6]);circle(0,0,a,c);ctx.setLineDash([]);
   for(let j=0;j<(q?16:8);j++){
    let x=Math.sin(j*79)*a*.7,y=Math.cos(j*91)*a*.62;ctx.fillStyle=c;
    if(kind===1){y-=((t*10+j*9)%21);ctx.fillRect(x,y,2,5);ctx.fillStyle=fightInk.rim;ctx.fillRect(x+2,y-1,2,3)}
    if(kind===2){ctx.fillRect(x,y,12,2);ctx.fillRect(x+8,y-4,4,4);ctx.fillStyle='#82b344';ctx.fillRect(x+5,y+1,3,4)}
    if(kind===3){ctx.fillRect(x+Math.sin(t*2+j)*4,y,j%3+4,2)}
   }
  }
  ctx.restore()
 }
 treasure.boxes(r,t,q);
 if(r.swirl){
  let {x,y}=r.swirl;for(let j=0;j<14;j++)ellipse(x+Math.sin(j*1.6+t*10)*j*1.5,y-j*4,6+j,4,j%2?'#f9c677c9':'#dcc69c73');
  circle(x,y,27,fightInk.danger,2)
 }
 for(let f of r.fields){
  let {x,y,rad,kind}=f,c=fightInk.teal;
  ellipse(x,y,rad,rad,c+'3d');circle(x,y,rad,c+'aa');
  if(kind==='star'){shine(x,y-155*f.t,9);circle(x,y,rad*(1-f.t),c,2)}
  for(let j=0;j<(q?13:7);j++){
   let a=t*4+j*2.39,b=rad*(j%9+1)/10,X=x+b*Math.cos(a),Y=y+b*Math.sin(a);
   if(kind==='vine'){ctx.fillStyle=c;ctx.fillRect(X,Y-8,3,11);ctx.fillRect(X+3,Y-6,3,3)}
   else if(kind==='fire'){shine(X,Y,3,fightInk.ice);shine(X,Y,1,fightInk.fire)}
   else shine(X,Y,2,c)
  }
 }
 if(r.buffs.friend){
  let n=r.buffs.friend+(r.buffs.regen?3:0);
  for(let j=0;j<n;j++){
   let {x,y}=spiritPos(r,j,n);if(q)glow(x,y,11,'#84fffaa1');
   ellipse(x,y,6,6,'#83f6df');ctx.fillStyle='#155965';ctx.fillRect(x-3,y-2,2,3);ctx.fillRect(x+1,y-2,2,3);shine(x,y+6,2)
  }
 }
}
function finisher(r,v){
 const p=r.finish||r.p,x=p.x,y=p.y-20;
 if(r.phase==='won'){
  // A golden, rising wreath around the winning guardian even in non-boss trials.
  const px=Math.round(r.p.x),py=Math.round(r.p.y-13);
  const d=1-(1-v)*(1-v);
  ctx.save();ctx.globalAlpha=Math.min(1,v*5);
  glow(px,py,96,'#ffdd666e');
  for(const side of [-1,1]){
   for(let j=0;j<9*d;j++){
    const a=-.52+j*.25;
    const lx=Math.round(px+side*(36+16*d)*Math.cos(a)),ly=Math.round(py-44*Math.sin(a)-8*d);
    ctx.save();ctx.translate(lx,ly);ctx.rotate(-side*(a-1.04));
    ctx.fillStyle='#6c3d24';ctx.fillRect(-4,-7,8,14);
    ctx.fillStyle=j%2?'#ffb83a':'#ffdc67';ctx.fillRect(-3,-6,6,12);
    ctx.fillStyle='#fff8b4';ctx.fillRect(-2,-5,2,9);ctx.restore()
   }
   for(let j=0;j<4;j++)shine(px+side*(17+15*j),py-37-45*d+Math.sin(j*9+v*7)*9,3,'#fff8ce')
  }
  shine(px,py-45-13*d,7,'#fff583');
  ctx.restore()
 }
 if(r.finish&&['scorpion','shade','serpent','stag'].includes(r.finish.kind)){
  if(v<.64){
   ctx.save();ctx.globalAlpha=1-v*.98;
   drawColossus(ctx,p.kind,x+Math.sin(v*71)*3,p.y,p.size*(1-v*.92),r.total+v,false,1,true,3);
   ctx.restore()
  }
  glow(x,y,86+30*v,'#ffdd749f');circle(x,y,v*165,'#ffe574',3);
  for(let j=0;j<31;j++){
   let a=j*2.4,d=(35+j*4)*v;
   shine(x+Math.cos(a)*d,y+Math.sin(a)*d-25*v+55*v*v,3+Math.sin(j+v*4),j%2?'#ffe16f':'#d9ff9a')
  }
 }else if(r.phase!=='won'){
  ctx.fillStyle='rgba(51,9,30,'+v*.46+')';ctx.fillRect(x-VW,y-VH,2*VW,2*VH)
 }
}
function portraitSprites(){
 for(let c of panel.querySelectorAll('canvas[data-form]')){
  let [h,k]=c.dataset.form.split(',').map(Number),g=c.getContext('2d');g.imageSmoothingEnabled=false;
  formSprite(g,h,k,56,68,40,.41,true,1,{swing:.12,skin:talentSkin(profile,h)});
 }
}
function showForm(h,k){return '<canvas aria-hidden="true" class="form" width="112" height="74" data-form="'+h+','+k+'"></canvas>'}

// All particles derive from the existing effect clock. They don't consume run
// randomness, add timers, or survive longer than the event that produced them.
// At most five recent defeats (two on Low). Each leaf follows a short
// curved path derived entirely from the existing effect clock.
function fadeLeaves(f,q){
 const u=f.t/f.max,v=1-u;
 ctx.save();ctx.globalAlpha=Math.max(0,(u-.26)*1.3);
 for(let j=0;j<(q?3:2);j++){
  const dir=j%2?1:-1;
  const x=Math.round(f.x+dir*(3+v*(12+10*j))+3*Math.sin(v*8+j));
  const y=Math.round(f.y-6-v*(24+11*j));
  ctx.fillStyle='#418a88';ctx.fillRect(x-2,y,5,2);
  ctx.fillStyle='#bcead5';ctx.fillRect(x-1,y-1,3,2);ctx.fillRect(x+2*dir,y-2,2,1)
 }
 ctx.restore()
}
function combatAccent(f,t,h,settings){
 const u=f.t/f.max,v=1-u,q=settings.quality,x=Math.round(f.x),y=Math.round(f.y),ink=fightInk;
 if(f.kind==='hit'){
  if(u<.46)return;
  const cy=Math.round(y-(f.high||22)*.5);
  if(f.crit){
   const d=Math.round(3+6*u*u);
   shine(x,cy,d,ink.teal);shine(x,cy,d-2,ink.white)
  }else if(q)shine(x,cy,2,ink.ice)
 }else if(f.kind==='echo'){
  const dx=f.vx??f.face,dy=f.vy??0;
  ctx.translate(x,y-12);ctx.rotate(Math.atan2(dy,dx));
  const r=Math.round(10+16*u);
  for(let i=-1;i<=1;i+=q?1:2){
   const px=-r-(i===0?7:0),py=i*10;
   ctx.fillStyle=ink.teal;ctx.fillRect(px,py-1,r,3);
   ctx.fillStyle='#ecfff9';ctx.fillRect(px+4,py,r-1,1);ctx.fillRect(px-4,py,2,1)
  }
 }else if(f.kind==='heal'){
  for(let i=0;i<(q?4:2);i++){
   const px=Math.round(x+(i%2?1:-1)*(14+5*Math.sin(v*4+i)));
   const py=Math.round(y-6-29*v-(i<2?0:13)-i%2*5);
   ctx.fillStyle='#0d6347';ctx.fillRect(px-4,py-2,9,5);ctx.fillRect(px-2,py-4,5,9);
   ctx.fillStyle='#63ffb9';ctx.fillRect(px-3,py-1,7,3);ctx.fillRect(px-1,py-3,3,7);
   ctx.fillStyle='#f1ffdb';ctx.fillRect(px-1,py-2,2,3)
  }
 }else if(f.kind==='cast'){
  castGlyphs(f,h,v,q)
 }else if(f.kind==='phase'){
  const c=ink.rim;
  // Break apart on both sides of the boss, leaving the ground warning clear.
  for(let i=0;i<(q?12:6);i++){
   const px=Math.round(x+(i%2?1:-1)*(20+(1-u*u)*(18+i*3)));
   const py=Math.round(y-25-(54+i%5*10)*v-18*Math.sin(v*Math.PI)+i%3*8);
   const k=Math.ceil(3*u);
   ctx.fillStyle=c;ctx.fillRect(px-k,py-k,k*2,k*3);ctx.fillRect(px-1,py-k*2,2,k*5);
   ctx.fillStyle='#fff7df';ctx.fillRect(px-1,py-k,2,k*2)
  }
 }
}

// Small guardian-specific signatures, each confined to a few animated marks.
function castGlyphs(f,h,v,q){
 const id=Number.isInteger(f.hero)?f.hero:h.index,n=q===2?10:q?8:5;
 const c=fightInk.teal,light=fightInk.white,u=1-v;
 for(let i=0;i<n;i++){
  const a=i*TAU/n+.3+(id===1||id===4||id===8?v*1.6:0);
  const dx=Math.cos(a),dy=Math.sin(a),r=17+(1-u*u)*(31+i%3*7);
  const x=Math.round(f.x+dx*r),y=Math.round(f.y-13+dy*r*.76);
  ctx.fillStyle=c;
  if(id===0){
   const py=Math.round(f.y+dy*r*.43-18*Math.sin(v*Math.PI));
   ctx.fillStyle='#8a4332';ctx.fillRect(x-3,py-3,7,7);ctx.fillStyle=c;ctx.fillRect(x-4,py-4,7,5);
   ctx.fillStyle=light;ctx.fillRect(x-3,py-4,4,2)
  }else if(id===1){
   const side=i%2?1:-1;
   ctx.fillRect(x-1,y-1,9*side,3);ctx.fillRect(x-1,y+1,3,-8*side);ctx.fillStyle=light;
   ctx.fillRect(x,y,7*side,1);ctx.fillRect(x,y,1,-6*side)
  }else if(id===2){
   ctx.fillRect(x,y-10,4,5);ctx.fillRect(x-2,y-6,4,4);ctx.fillRect(x-4,y-3,9,3);
   ctx.fillRect(x,y,3,4);ctx.fillRect(x-2,y+3,3,4);ctx.fillStyle=light;ctx.fillRect(x-3,y-2,7,1)
  }else if(id===3){
   const py=y-Math.round(15*Math.sin(v*Math.PI));
   ctx.fillRect(x-3,py-2,7,5);ctx.fillRect(x-2,py-3,5,7);ctx.fillRect(x-1,py-6,3,5);
   ctx.fillStyle=light;ctx.fillRect(x-2,py-2,2,2);ctx.fillRect(x+3,py+5,2,2)
  }else if(id===4){
   const px=dx>0?1:-1;
   ctx.fillStyle='#269961';ctx.fillRect(x-3,y-3,7,7);ctx.fillStyle=c;
   for(let j=-2;j<=2;j++)ctx.fillRect(x+j*2*px-1,y-j*2-2,3,5);
   ctx.fillStyle=light;ctx.fillRect(x-1,y-1,3,3)
  }else if(id===5){
   for(let j=0;j<6;j++){
    ctx.fillStyle=j<3?c:light;
    ctx.fillRect(Math.round(x+dx*j*2)-1,Math.round(y+dy*j*2)-1,3,3)
   }
  }else if(id===6){
   for(let j=-1;j<=1;j++){
    ctx.fillRect(x+j*4-2,y+1,2,5);ctx.fillRect(x+j*4,y-4,2,6);
    ctx.fillStyle=light;ctx.fillRect(x+j*4+2,y-6,2,3);ctx.fillStyle=c
   }
  }else if(id===7){
   ctx.fillRect(x-3,y-3,7,7);ctx.fillRect(x-1,y-7,3,15);ctx.fillRect(x-6,y-1,13,3);
   shine(x,y,5,light)
  }else{
   for(let j=0;j<5;j++){
    const b=a-j*.062;
    ctx.fillStyle=j===0?light:c;
    ctx.fillRect(Math.round(f.x+Math.cos(b)*r),Math.round(f.y-13+Math.sin(b)*r*.76),4,j<3?3:2)
   }
  }
 }
}

function projectileTrail(s,time,settings){
 const q=settings.quality;
 if(!q&&!s.bad)return;
 const sign=s.kind==='boom'&&s.age>s.life*.5?-1:1;
 const dx=Math.cos(s.angle)*sign,dy=Math.sin(s.angle)*sign;
 if(s.bad){
  // A short dark-edged arrowhead always points along the incoming vector.
  for(let i=-2;i<=2;i++){
   const k=10-Math.abs(i)*2,x=Math.round(s.x+dx*k-dy*i*2),y=Math.round(s.y+dy*k+dx*i*2);
   ctx.fillStyle=fightInk.wine;ctx.fillRect(x-2,y-2,5,5);
   ctx.fillStyle=fightInk.rim;ctx.fillRect(x-1,y-1,3,3)
  }
  if(!q)return
 }
 const c=s.bad?fightInk.danger:fightInk.teal;
 const alpha=ctx.globalAlpha;
 for(let i=0;i<(q===2?4:3);i++){
  const r=7+i*4,k=4-i;
  if(r>s.age*s.v*(s.kind==='boom'?2:1))break;
  ctx.globalAlpha=alpha*(.69-.17*i);ctx.fillStyle=c;
  ctx.fillRect(Math.round(s.x-dx*r-k*.5),Math.round(s.y-dy*r-k*.5),k,k)
 }
 ctx.globalAlpha=alpha
}
