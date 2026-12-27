'use strict';
// Combat layers share the arena camera. Keep the tells visible over vegetation.
function showTerrain(r,t,q){
 for(let v of r.tiles){
  let {x,y,kind}=v,a=tidalRadius(r,v);
  ctx.save();ctx.translate(x,y);
  let c=['#dfac68','#ff9d35','#9ac665','#4ae0dc'][kind];
  if(!kind){
   scenery.tunnel(0,0);
   if(dist(v,r.p)<32){circle(0,0,32,'#84ffbc');shine(0,-28)}
  }else{
   ellipse(0,0,a,a,['','#d35b1957','#1c4428aa','#188db97a'][kind]);
   ctx.lineWidth=1;ctx.setLineDash([4,6]);circle(0,0,a,c);ctx.setLineDash([]);
   for(let j=0;j<(q?16:8);j++){
    let x=Math.sin(j*79)*a*.7,y=Math.cos(j*91)*a*.62;ctx.fillStyle=c;
    if(kind===1){y-=((t*10+j*9)%21);ctx.fillRect(x,y,2,5);ctx.fillStyle='#ffcd8b';ctx.fillRect(x+2,y-1,2,3)}
    if(kind===2){ctx.fillRect(x,y,12,2);ctx.fillRect(x+8,y-4,4,4);ctx.fillStyle='#82b344';ctx.fillRect(x+5,y+1,3,4)}
    if(kind===3){ctx.fillRect(x+Math.sin(t*2+j)*4,y,j%3+4,2)}
   }
  }
  ctx.restore()
 }
 for(let v of r.objects){
  if(v.hp<=0)continue;
  let x=v.x|0,y=v.y|0;
  ellipse(x,y,17,6,'#0e142685');
  ctx.save();ctx.translate(x,y);
  let i=r.region,col=['#995134','#a44030','#437445','#57374c'][i],lit=['#f7be70','#f7995c','#8ece51','#bb7958'][i];
  const block=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  if(i===0)scenery.log(0,0);else{
  block(-12,-18,24,19,'#301926');block(-14,-13,28,9,'#301926');
  block(-10,-17,20,15,col);block(-12,-12,24,6,col);block(-8,-20,16,9,lit);
  block(-8,-12,4,9,'#642736');block(6,-13,3,11,'#562734');block(2,-8,6,2,'#f2a437');
  if(i===0){ellipse(0,-17,12,5,'#d97e38');ellipse(0,-18,10,4,'#ffd17e');ellipse(0,-18,5,2,'#a2523c')}
  if(i===3||i===2){block(-13,-20,4,12,'#79b652');block(9,-22,4,11,'#89ce52');block(-8,-23,9,6,'#408553');block(-7,-24,5,3,'#ffdb58')}
  }
  if(v.hp===1){block(-1,-18,4,8,'#3f2333');block(-4,-12,5,8,'#3c2134')}
  shine(0,-27+Math.sin(3*t+v.id)*2,3,'#ffe484');ctx.restore()
 }
 if(r.swirl){
  let {x,y}=r.swirl;for(let j=0;j<14;j++)ellipse(x+Math.sin(j*1.6+t*10)*j*1.5,y-j*4,6+j,4,j%2?'#f9c677c9':'#dcc69c73');
  circle(x,y,27,'#ff9157',2)
 }
 for(let f of r.fields){
  let {x,y,rad,kind}=f,c=({tide:r.buffs.spark?'#75fffa':'#52b9fb',fire:'#ff8236',vine:'#b8fa61',star:'#fff4a2'})[kind];
  ellipse(x,y,rad,rad,c+'3d');circle(x,y,rad,c+'aa');
  if(kind==='star'){shine(x,y-155*f.t,9);circle(x,y,rad*(1-f.t),c,2)}
  for(let j=0;j<(q?13:7);j++){
   let a=t*4+j*2.39,b=rad*(j%9+1)/10,X=x+b*Math.cos(a),Y=y+b*Math.sin(a);
   if(kind==='vine'){ctx.fillStyle=c;ctx.fillRect(X,Y-8,3,11);ctx.fillRect(X+3,Y-6,3,3)}
   else shine(X,Y,kind==='fire'?4:2,c)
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
   fauna.draw(ctx,{kind:p.kind,id:0,size:p.size*(1-v*.73),boss:true,stage:3},r.total+v,x+Math.sin(v*71)*3,p.y,1);
   for(let k=-2;k<=2;k++){
    const a=x+k*p.size*.24;
    ctx.fillStyle=biomes[r.region].color;ctx.fillRect(a,p.y-13-p.size*v,3,p.size*v)
   }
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
function combatAccent(f,t,h,settings){
 const u=f.t/f.max,v=1-u,q=settings.quality,x=Math.round(f.x),y=Math.round(f.y);
 if(f.kind==='hit'){
  const cy=Math.round(y-(f.high||22)*.5);
  if(f.crit){
   // Stepped, two-tone star with a short white core.
   const r=Math.round(3+10*u*u);
   ctx.fillStyle='#fe892a';ctx.fillRect(x-r-2,cy-2,r*2+5,5);ctx.fillRect(x-2,cy-r-1,5,r*2+3);
   ctx.fillStyle='#ffe97a';ctx.fillRect(x-r,cy-1,r*2+1,3);ctx.fillRect(x-1,cy-r,3,r*2+1);
   ctx.fillStyle='#fffee8';ctx.fillRect(x-2,cy-2,5,5);shine(x,cy,r-1,'#ffffff')
  }
  if(!q&&!f.crit)return;
  if(q&&u>.45){
   const streak=Math.round(12*(u-.45)),dir=(x+y)%2?1:-1;
   ctx.fillStyle=f.crit?'#fff396':'#ecfff8';
   for(let j=-streak;j<=streak;j+=2)ctx.fillRect(x+dir*j*2,cy-j,4,2)
  }
  const count=f.crit?6:3;
  for(let i=0;i<count;i++){
   const a=i*TAU/count+x*.2+y*.11,d=5+(1-u*u)*(f.crit?21:11);
   const dx=Math.cos(a),dy=Math.sin(a);
   ctx.fillStyle=f.crit?'#ff9b22':h.color;
   ctx.fillRect(Math.round(x+dx*d)-1,Math.round(cy+dy*d)-1,3,3);
   ctx.fillStyle='#fffee8';ctx.fillRect(Math.round(x+dx*(d+2)),Math.round(cy+dy*(d+2)),2,2)
  }
 }else if(f.kind==='echo'){
  const dx=f.vx??f.face,dy=f.vy??0;
  ctx.translate(x,y-12);ctx.rotate(Math.atan2(dy,dx));
  const r=Math.round(10+16*u);
  for(let i=-1;i<=1;i+=q?1:2){
   const px=-r-(i===0?7:0),py=i*10;
   ctx.fillStyle=h.color;ctx.fillRect(px,py-1,r,3);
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
 }else if(f.kind==='burst'&&f.defeated){
  // A defeated shadow disperses into angular motes that rise and disappear.
  for(let i=0;i<(q?6:3);i++){
   const a=i*2.4+x,r=7+(1-u*u)*(13+i*2);
   const px=Math.round(x+Math.cos(a)*r),py=Math.round(y-9+Math.sin(a)*r*.7-20*v);
   const k=Math.ceil(u*3);
   ctx.fillStyle='#492769';ctx.fillRect(px-k-1,py-k-1,k*2+2,k*2+2);
   ctx.fillStyle=f.color;ctx.fillRect(px-k,py-k,k*2,k*2);ctx.fillStyle='#fff6fb';ctx.fillRect(px-k,py-k,k,1)
  }
 }else if(f.kind==='arc'&&q){
  const a=f.a+(.5-u)*.65,span=f.full?Math.PI:1.79;
  const tip=a+(2*v-1)*span,r=f.rad*(1-.35*u);
  for(let j=0;j<(q===2?9:6);j++){
   const b=tip-j*.17,d=r+4+(j%3)*4;
   if(!f.full&&b<a-span)break;
   shine(x+d*Math.cos(b),y-9+d*Math.sin(b),j===0?5:2,j%2?f.color:'#fffde8')
  }
 }else if(f.kind==='cast'){
  if(f.hero!==0)castGlyphs(f,h,v,q)
 }else if(f.kind==='phase'){
  const c=['#ffbf75','#ff683d','#69ecff','#de88ff'][f.region]||f.color;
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
 const c=f.color||h.color,light='#fffbe3',u=1-v;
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
   ctx.fillStyle='#55132c';ctx.fillRect(x-2,y-2,5,5);
   ctx.fillStyle='#ff698d';ctx.fillRect(x-1,y-1,3,3)
  }
  if(!q)return
 }
 const c=s.bad?'#ff4384':s.kind==='boom'?'#ffad38':s.color;
 const alpha=ctx.globalAlpha;
 for(let i=0;i<(q===2?4:3);i++){
  const r=7+i*4,k=4-i;
  if(r>s.age*s.v*(s.kind==='boom'?2:1))break;
  ctx.globalAlpha=alpha*(.69-.17*i);ctx.fillStyle=c;
  ctx.fillRect(Math.round(s.x-dx*r-k*.5),Math.round(s.y-dy*r-k*.5),k,k)
 }
 ctx.globalAlpha=alpha
}
