'use strict';
function swordWake(f,u){
 const radius=f.rad*(1-.35*u),arc=f.full?Math.PI:1.79;
 ctx.save();ctx.translate(f.x,f.y-9);
 for(let j=0;j<15;j++){
  const a=f.a+(.5-u)*.65-arc+arc*2*j/15;
  const width=1+Math.sin(Math.PI*j/15)*6;
  for(let k=0;k<3;k++){
   ctx.beginPath();ctx.arc(0,0,radius-k*2,a,a+arc*2/15+.01);
   ctx.strokeStyle=['#9b2712','#ff842a','#fff7a4'][k];ctx.lineWidth=width*(1-k*.32);ctx.stroke()
  }
 }
 ctx.restore()
}
function quakeDust(f,q){
 const time=1-f.t/f.max;
 if(time<.14){
  const d=29-13*time/.14;circle(f.x,f.y,d,'#ffe49c',2);glow(f.x,f.y-8,d,'#ffaa43a0');return
 }
 const v=(time-.14)/.86,d=154*Math.sqrt(v);
 ctx.save();ctx.translate(f.x,f.y);
 ctx.globalAlpha*=Math.min(1,(1-v)*3);
 for(let i=0;i<(q?11:6);i++){
  const a=i*2.4,dx=Math.cos(a),dy=Math.sin(a);
  ctx.beginPath();ctx.moveTo(0,0);
  for(let j=1;j<6;j++){
   const z=d*j/6*(.7+.19*Math.sin(i)),k=Math.sin(i+j*4)*5;
   ctx.lineTo(dx*z+dy*k,dy*z-dx*k)
  }
  ctx.strokeStyle='#421922';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle='#ffc560';ctx.lineWidth=1;ctx.stroke();
  const x=Math.round(dx*d),y=Math.round(dy*d);
  ellipse(x,y,10,6,'#ebae6480');ellipse(x-3,y-4,6,4,'#ffe4a893');
  ctx.fillStyle='#733335';ctx.fillRect(x,y-21*Math.sin(v*Math.PI),4,5)
 }
 circle(0,0,d,'#f8802c',5);circle(0,0,Math.max(0,d-1),'#fff3ae',2);
 if(v<.34)glow(0,-9,49,'#ffcb6390');
 ctx.restore()
}
// Debris and vanishing sprites belong to the renderer only. Recycle a bounded
// set of entries and sample the run clock, even during pauses and slow frames.
const battleArt=(()=>{
 const motes=Array.from({length:48},()=>({until:-1}));
 const previous=[];
 let last=null,cursor=0,wave=-1;
 function departures(r,t,q){
  if(last!==r.p||wave!==r.wave){
   previous.length=0;wave=r.wave;last=r.p;
   for(const part of motes)part.until=-1
  }
  const budget=[8,24,48][q];
  for(const e of previous)if(e.dead&&!e.boss){
   const part=motes[cursor++%budget];
   part.until=t+.25;part.x=e.x;part.y=e.y;part.dir=e.x<r.p.x?1:-1;
   part.art=fauna.frame(e,t);part.z=e.size/(e.hunt?55:47)
  }
  previous.length=0;
  for(const e of r.mobs)if(e.arm<=0&&!e.rival&&!e.hunt?.hidden)previous.push(e);
  for(let i=0;i<budget;i++){
   const part=motes[i],u=(part.until-t)*4;
   if(u<=0||!part.art)continue;
   const {x,y,z,dir,art}=part;
   ctx.save();ctx.globalAlpha=.7*u;
   ctx.translate(Math.round(x-dir*10*(1-u)),Math.round(y-7*Math.sin(Math.PI*u)));ctx.scale(dir,1);
   for(let j=0;j<4;j++){
    const sx=j*art.width/4;
    ctx.drawImage(art,sx,0,art.width/4,art.height,
     Math.round((sx-art.width/2)*z+(j-1.5)*(1-u)*10),-Math.round(art.foot*z+(j%2)*6*(1-u)),Math.ceil(art.width*z*.25),Math.round(art.height*z))
   }
   ctx.restore()
  }
 }
 function entrance(e,x,y,t){
  const u=clamp(1-e.arm/.93,0,1),p=['#ffaa79','#ff793e','#70ffe2','#db98ff'][e.aspect]||'#f3a6fd';
  daylight.shadow(x,y,e.r+10,10);glow(x,y-25,65,p+'75');
  circle(x,y,e.r*(1.6-u*.5),p,2);
  ctx.save();ctx.globalAlpha=.15+.85*u;
  fauna.draw(ctx,e,t,x,y-18*(1-u)*(1-u),1);
  ctx.restore();
  for(let j=0;j<9;j++){
   const a=j*TAU/9+u*.84;
   shine(x+Math.cos(a)*e.r*1.5,y+Math.sin(a)*e.r*.56-56*u,3,p)
  }
 }
 function focus(r,t,q){
  const p=r.p;
  if(q){
   const cast=r.effects.find(f=>f.kind==='cast');
   if(cast)glow(cast.x,cast.y-12,65+48*cast.t/cast.max,cast.color+'43');
   for(const e of r.mobs)if(e.warn>0)glow(e.x,e.y-9,e.size*.9,'#ff48274c')
  }
  if(!r.hero&&p.inv>0&&p.cd>0&&p.swing>0){
   ctx.save();ctx.globalAlpha=Math.min(1,p.swing*6);ctx.strokeStyle='#fee289';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(p.x,p.y-14,25,t*3,t*3+1.65);ctx.stroke();ctx.restore()
  }
 }
 function indicators(r,t){
  // Preserve the warning fill under the hero. Only the bright edge and arrow
  // heads use the final pass. Keep a small aperture around the head.
  const p=r.p;
  ctx.save();ctx.beginPath();ctx.rect(-180,-180,W+360,H+360);
  ctx.moveTo(Math.round(p.x)+3*p.face+10,p.y-sizes[r.hero]*.72);ctx.arc(Math.round(p.x)+3*p.face,p.y-sizes[r.hero]*.72,10,0,TAU);ctx.clip('evenodd');
  for(const z of r.zones)if(!z.hit){
   const urgent=z.t<.55;
   circle(z.x,z.y,z.rad,'#57122e98',urgent?3:2);
   circle(z.x,z.y,z.rad,urgent?'#ffaf90':'#f96d89',urgent?1.6:1);
   if((z.cross||z.nova)&&urgent){
    ctx.fillStyle='#411929';ctx.fillRect(z.x-3,z.y-8,6,16);
    ctx.fillStyle='#ffecbb';ctx.fillRect(z.x-1,z.y-7,3,9);ctx.fillRect(z.x-1,z.y+4,3,3)
   }
  }
  for(const e of r.mobs){
   if(e.warn>0&&e.hunt)hunterWarning(e,e.x,e.y,true);
   else if(e.warn>0&&e.move==='charge'){
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim);ctx.fillStyle=e.warn<.25?'#fff3ae':'#ff9781';
    for(const d of [-1,1])ctx.fillRect(0,d*(e.r+7),e.boss?220:123,2);
    ctx.restore()
   }else if(e.warn>0)shine(e.x,e.y-e.size-7,5,'#ffc87f');
   if(e.fan>0){
    ctx.save();ctx.translate(e.x,e.y-12);ctx.rotate(e.fanAim);
    for(let j=-1;j<=1;j++){
     ctx.save();ctx.rotate(.47*j);ctx.fillStyle='#ffb784';ctx.fillRect(e.r+2,-1,46-32*e.fan,2);ctx.restore()
    }
    ctx.restore()
   }
  }
  ctx.restore()
 }
 return {departures,entrance,focus,indicators}
})();
