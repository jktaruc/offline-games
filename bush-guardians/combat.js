'use strict';
function quakeDust(f,q){
 const time=1-f.t/f.max,c=fightInk;
 if(time<.14){
  const d=29-13*time/.14;circle(f.x,f.y,d,c.ice,2);glow(f.x,f.y-8,d,c.teal+'a0');return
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
  ctx.strokeStyle='#421922';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle=c.ice;ctx.lineWidth=1;ctx.stroke();
  const x=Math.round(dx*d),y=Math.round(dy*d);
  ellipse(x,y,10,6,'#ebae6480');ellipse(x-3,y-4,6,4,'#ffe4a893');
  ctx.fillStyle='#733335';ctx.fillRect(x,y-21*Math.sin(v*Math.PI),4,5)
 }
 circle(0,0,d,c.teal,3);circle(0,0,Math.max(0,d-1),c.white,1);
 if(v<.34)glow(0,-9,49,c.ice+'90');
 ctx.restore()
}
const battleArt=(()=>{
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
 // Reuse a single outlined pose. The atlas recycles canvases so cache by
 // the frame's model key as well as its final raster size and hit tint.
 let mask,body,previous,pool;
 function outlined(c,img,x,y,z,dir,flash,t){
  const sx=cv.width/VW,sy=cv.height/VH;
  const w=2*Math.round(img.width*z*sx/2),h=Math.round(img.height*z*sy);
  const hit=flash>0?(Math.sin(t*55)>0?1:2):0;
  const key=img.modelKey+'|'+w+'|'+h+'|'+hit;
  if(!mask){mask=stampCanvas(224,224);body=stampCanvas(224,224);body.imageSmoothingEnabled=false}
  const line=Math.round(sx),width=w+line*2,height=h+line*2;
  if(previous!==key){
   body.clearRect(0,0,width,height);
   body.drawImage(img,line,line,w,h);
   mask.clearRect(0,0,width,height);
   for(const [dx,dy] of [[0,line],[0,-line],[line,0],[-line,0]]){
    mask.drawImage(body.canvas,line,line,w,h,line+dx,line+dy,w,h)
   }
   mask.globalCompositeOperation='source-in';mask.fillStyle=fightInk.white;
   mask.fillRect(0,0,width,height);mask.globalCompositeOperation='source-over';
   if(hit){
    body.globalCompositeOperation='source-atop';
    // Keep facial contrast. Recoil and the red frame flash still signal
    // damage, while the outer keyline remains independently opaque.
    body.fillStyle=hit===1?'#ffffff3d':fightInk.rim+'38';
    body.fillRect(0,0,width,height);body.globalCompositeOperation='source-over'
   }
   mask.drawImage(body.canvas,0,0,width,height,0,0,width,height);previous=key
  }
  c.translate(x,y);c.scale(dir<0?-1/sx:1/sx,1/sy);
  c.drawImage(mask.canvas,0,0,width,height,-width/2,-Math.round(img.foot*h/img.height)-line,width,height)
 }
 function focus(r,t,x,y){
  const p=r.p,c=fightInk;
  if(!pool){
   pool=stampCanvas(76,36);pool.scale(1,.47);
   const g=pool.createRadialGradient(38,38,0,38,38,38);
   g.addColorStop(0,c.white+'d0');g.addColorStop(.42,c.teal+'80');g.addColorStop(1,c.teal+'00');
   pool.fillStyle=g;pool.fillRect(0,0,76,76)
  }
  ctx.drawImage(pool.canvas,x-38,y-19);
  daylight.shadow(x,y,16,5);
  if(!r.hero)glow(x+p.face*17,y-25,22,c.fire+'4a');
  if(p.wards||(!r.hero&&p.inv>0&&r.effects.some(f=>f.kind==='cast'))){
   ctx.beginPath();ctx.moveTo(x,y-43);
   for(const [dx,dy] of [[23,-35],[22,-12],[16,-3],[0,6],[-16,-3],[-22,-12],[-23,-35]])ctx.lineTo(x+dx,y+dy);
   ctx.closePath();ctx.fillStyle=c.teal+'28';ctx.fill();
   ctx.strokeStyle=c.teal;ctx.lineWidth=2;ctx.stroke()
  }
  if(p.inv>0){
   ctx.save();ctx.setLineDash([9,5]);ctx.lineDashOffset=-t*25;
   circle(x,y-16,27,c.white,1.8);ctx.restore()
  }
 }
 function indicators(r,cam,warnings){
  const c=fightInk,p=r.p;
  // Do not paint over the face, including transparent gaps in the model.
  ctx.save();ctx.beginPath();ctx.rect(-180,-180,W+360,H+360);
  const x=Math.round(p.x)+3*p.face,y=p.y-sizes[r.hero]*.72;
  ctx.moveTo(x+10,y);ctx.arc(x,y,10,0,TAU);ctx.clip('evenodd');
  if(warnings)ctx.drawImage(warnings.edge,warnings.left,warnings.top);
  else for(const z of r.zones)if(!z.hit||z.ongoing>0){
   if(cam&&!inView(z,cam,z.rad+10))continue;
   if(z.rad>0&&z.rad<=128){
    const plate=zonePlate(z.rad,z.hit);
    const rim=z.t<.55&&plate.urgent?plate.urgent:plate.rim;
    ctx.drawImage(rim,Math.round(z.x)-plate.offset,Math.round(z.y)-plate.offset)
   }else{
    circle(z.x,z.y,z.rad,c.danger,1.6);
    if(!z.hit&&z.t<.55)circle(z.x,z.y,z.rad-2,c.hot,1)
   }
  }
  for(const e of r.mobs){
   if(e.warn>0&&(e.hunt||e.move==='charge'))rushLane(e,true);
   else if(e.warn>0)shine(e.x,e.y-e.size-7,5,c.rim);
   if(e.fan>0){
    ctx.save();ctx.translate(e.x,e.y-12);ctx.rotate(e.fanAim);
    for(let j=-1;j<=1;j++){
     ctx.save();ctx.rotate(.47*j);ctx.fillStyle=c.rim;ctx.fillRect(e.r+2,-1,46-32*e.fan,2);ctx.restore()
    }
    ctx.restore()
   }
  }
  ctx.restore()
 }
 return {entrance,focus,outlined,indicators}
})();
