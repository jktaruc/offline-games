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
 const v=1-f.t/f.max,d=154*Math.sqrt(v);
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
