/* Optional low-power Canvas driver. Same inputs, simulation, saves, fares and routes. */
window.UBeltCanvas=(canvas,W,read)=>{
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Canvas unavailable');
 const D=W.D,[x0,x1,z0,z1]=D.bounds,pad=18,ratio=.9,wx=x1-x0+2*pad,wz=z1-z0+2*pad;
 const cloth=document.createElement('canvas');cloth.width=Math.ceil(wx*ratio);cloth.height=Math.ceil(wz*ratio);
 const g=cloth.getContext('2d',{alpha:false});
 g.fillStyle='#a8a48b';g.fillRect(0,0,cloth.width,cloth.height);
 g.scale(ratio,ratio);g.translate(-x0+pad,-z0+pad);
 function path(c,ps,close){c.beginPath();ps.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z));if(close)c.closePath();}
 for(const ps of D.greens){path(g,ps,true);g.fillStyle='#73935d';g.fill();}
 for(const [,,w,ps] of D.roads){path(g,ps);g.strokeStyle='#c3bca8';g.lineWidth=w+3;g.lineJoin=g.lineCap='round';g.stroke();}
 for(const [name,h,w,ps] of D.roads){path(g,ps);g.strokeStyle=['primary','secondary'].includes(h)?'#515b63':'#657075';g.lineWidth=w;g.stroke();}
 const psCols=['#cbb7a1','#c4baa4','#b6ad9d','#c8bea9','#d2c5ab','#b2ac97'];
 for(const [h,i,ps] of D.footprints){path(g,ps,true);g.strokeStyle='#8e8778';g.lineWidth=.45;g.fillStyle=psCols[i%psCols.length];g.fill();g.stroke();}
 for(const [ps] of D.rail){path(g,ps);g.strokeStyle='#8a7864';g.lineWidth=6.3;g.stroke();g.strokeStyle='#dcd3bb';g.lineWidth=4.1;g.stroke();}
 const [sx,sz,sr]=window.UBeltTurns.seam;
 g.beginPath();g.arc(sx,sz,sr,0,Math.PI*2);g.fillStyle='#646b70';g.fill();
 for(const b of W.barriers){
  path(g,[[b.x-b.dx*b.length/2,b.z-b.dz*b.length/2],[b.x+b.dx*b.length/2,b.z+b.dz*b.length/2]]);
  g.lineCap='butt';g.strokeStyle='#333a38';g.lineWidth=1.35;g.stroke();g.strokeStyle='#f1d898';g.lineWidth=b.width;g.stroke();
 }
 for(const [id,pts] of Object.entries(D.heritage)){
  path(g,pts,true);g.fillStyle=id==='179246611'?'#bd8974':'#dcc9a3';
  g.strokeStyle='#776957';g.lineWidth=.78;g.fill();g.stroke();
 }
 const [arch,ust]=D.landmarks.map(l=>l[1]), aa=Math.atan2(arch[0]-ust[0],arch[1]-ust[1]);
 for(const [pt,w,h,color] of [[arch,12,4,'#c6ab75'],[ust,86,74,'#dacaa6']]){
  g.save();g.translate(...pt);g.rotate(-aa);
  g.fillStyle=color;g.strokeStyle='#736954';g.lineWidth=.75;g.fillRect(-w/2,-h/2,w,h);g.strokeRect(-w/2,-h/2,w,h);
  if(pt===ust){g.fillStyle='#7b8b65';for(const x of [-25,5])g.fillRect(x,-20,20,40);}
  g.restore();
 }

 let last=0, px=0,pz=0;
 return {domElement:canvas,info:{render:{calls:1}},shadowMap:{enabled:false},setPixelRatio(){},setSize(w,h){canvas.width=w;canvas.height=h;},render(){
  const n=performance.now();if(n-last<31)return;last=n;
  const {P,pax,npc,mode,started,paint,checkpoint}=read();const w=canvas.width,h=canvas.height;
  const meter=Math.min(w,h)/(started?(mode===2?182:mode===1?78:105):165);
  const aim=started?(mode===2?12:mode===1?24:18):19;
  px=P.x+Math.sin(P.h)*aim;pz=P.z+Math.cos(P.h)*aim;
  ctx.fillStyle='#b7ad93';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h*.5);ctx.scale(meter,meter);
  if(mode===1)ctx.rotate(Math.PI-P.h*-1);
  ctx.translate(-px,-pz);ctx.drawImage(cloth,x0-pad,z0-pad,wx,wz);
  path(ctx,W.route.map(p=>[p.x,p.z]),true);ctx.strokeStyle='#ffcf6c88';ctx.lineWidth=.85;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);
  ctx.setLineDash([1.24,1.05]);
  for(const guide of W.ROUTE.guides||[]){path(ctx,guide.points);ctx.strokeStyle='#81e4db';ctx.lineWidth=.55;ctx.stroke();}
  ctx.setLineDash([]);
  for(const q of W.zones){
    ctx.save();ctx.translate(q.lane.x,q.lane.z);ctx.rotate(-Math.atan2(q.dx,q.dz));
    ctx.fillStyle='#ffcf6c33';ctx.fillRect(-1.6,-9,3.2,18);
    ctx.strokeStyle='#ffcf6c';ctx.lineWidth=.45;ctx.strokeRect(-1.6,-9,3.2,18);ctx.restore();
  }
  for(const q of W.streetLife.breaks){
   ctx.save();ctx.translate(q.x,q.z);ctx.rotate(-q.h);ctx.strokeStyle='#7fcbb6';ctx.lineWidth=.42;ctx.strokeRect(-1.20,-4,2.40,8);ctx.restore();
  }
  const mark=(x,z,c,r)=>{ctx.beginPath();ctx.arc(x,z,r,0,7);ctx.fillStyle=c;ctx.fill();};
  // Draw small awnings and moving figures only at street zoom, distinct from rider dots.
  if(mode!==2&&meter>=2.3&&W.streetLife){
   const near=q=>Math.abs(q.x-px)<w/meter*.63&&Math.abs(q.z-pz)<h/meter*.63;
   for(const q of W.streetLife.places)if(q.food!=='TAHO'&&near(q)&&(W.streetHour==null||window.UBeltLife.open(q.food,W.streetHour))){
    ctx.save();ctx.translate(q.x,q.z);ctx.rotate(-q.face);
    ctx.fillStyle='#464340';ctx.fillRect(-1.08,-1.05,2.16,2.1);
    ctx.fillStyle=q.colors[0];ctx.fillRect(-1,-.96,2,1.91);
    ctx.fillStyle=q.colors[1];ctx.fillRect(-.72,-.84,.56,1.74);ctx.fillRect(.18,-.84,.56,1.74);ctx.restore();
   }
   for(const a of W.streetLife.people)if(near(a.p)&&window.UBeltQuality.show(a,W.streetDensity,true)&&(W.streetHour==null||window.UBeltLife.onDuty(a,W.streetHour))){
    const q=window.UBeltLife.pose(a,W.streetTime||0);
    if(!a.j&&a.p.food==='TAHO'){
     for(const side of [-1,1])mark(q.x+Math.cos(q.h)*side*.56,q.z-Math.sin(q.h)*side*.56,'#c4cbcb',.20);
    }
    mark(q.x,q.z,'#313734',.36);mark(q.x,q.z,a.j===1?'#d1b673':a.shirt,.24);
   }
  }
  if(checkpoint)for(let k=-6;k<=6;k+=3)mark(checkpoint.centreX+k*checkpoint.dx,checkpoint.centreZ+k*checkpoint.dz,'#ff8c39',.75);
  for(const k of pax.S.waiting)mark(k.x,k.z,'#fff6d5',.85);
  for(const q of pax.S.riders)mark(q.dest.x,q.dest.z,q.called?'#ed654b':'#ffcf6c',1.7);
  function vehicle(x,z,yaw,c,w,l){ctx.save();ctx.translate(x,z);ctx.rotate(-yaw);ctx.fillStyle=c;ctx.strokeStyle='#28352f';ctx.lineWidth=.34;ctx.beginPath();
   ctx.moveTo(-w/2,-l/2);ctx.lineTo(w/2,-l/2);ctx.lineTo(w/2,l*.28);ctx.lineTo(.0,l*.58);ctx.lineTo(-w/2,l*.28);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#b1c2bd';ctx.fillRect(-w*.36,l*.06,w*.72,l*.15);ctx.restore();}
  for(const o of [...npc.cars,...npc.rivals])if(o.active)vehicle(o.mesh.position.x,o.mesh.position.z,o.mesh.rotation.y,o.i===undefined?'#e6ab60':'#b6c4bd',o.wid,o.len);
  vehicle(P.x,P.z,P.h,paint?'#'+paint.toString(16).padStart(6,'0'):'#ed7552',2.45,7.4);
  ctx.restore();
  ctx.textAlign='center';ctx.font='600 12px system-ui';ctx.fillStyle='#eee8ce';
  const text=started?'LOW GRAPHICS · '+(mode===2?'WIDE MAP':mode===1?'HEADING UP':'MAP VIEW'):'LOW GRAPHICS · SAME DRIVING CONTROLS';
  const tw=ctx.measureText(text).width+18;ctx.fillStyle='#14271fe0';ctx.fillRect(w/2-tw/2,Math.max(94,h*.165),tw,24);ctx.fillStyle='#ffecb8';ctx.fillText(text,w/2,Math.max(110,h*.165+16));
 }};
};
