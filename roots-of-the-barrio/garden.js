'use strict';

// Milliseconds from the beginning of the gesture, never a frame count.
// No plot, clock, inventory or energy changes during anticipation.
const strokes={
 water:  {energy:2,minutes:6,contact:230,end:570,poses:[55,105,150,405,490]},
 harvest:{energy:3,minutes:12,contact:215,end:560,poses:[60,120,235,306,460]}
};
const reach=28;
let work=null, feedback=null, focusPlot=null, pressedAction=null;

function plotAction(plot){
 const p=s.plots[plot.index], crop=crops[p.crop];
 let kind,tool,label;
 if(!crop){
  [kind,tool,label]=p.tilled?['plant','seed','Plant']:['till','hoe','Till'];
 }else if(p.growth>=crop.days){
  [kind,tool,label]=['harvest','hand','Harvest'];
 }else if(p.watered){
  [kind,tool,label]=['check','water','Check'];
 }else{
  [kind,tool,label]=['water','water','Water'];
 }
 const ok=kind==='check'||selected==='hand'||selected===tool;
 const item=crop?.name||(p.tilled?'Prepared soil':'Untilled soil');
 const needed=tools.find(([id])=>id===tool)[1];
 const hint=ok?item+' · '+(kind==='check'?'Watered':label+(strokes[kind]?' · '+strokes[kind].energy+' energy':''))
              :item+' · Select '+needed+' to '+label.toLowerCase();
 return {kind,tool,label:ok?label:'Use '+needed,ok,hint,crop:p.crop};
}

function gardenTarget(){
 if(work)return work.plot;
 if(pressedAction)return pressedAction.target;
 if(pending?.type==='plot')return pending;
 if(focusPlot&&dist(player,focusPlot)<=reach)return focusPlot;
 return near(38);
}

// Approach a free spot beside a tapped crop, so the hat doesn't cover the plant.
// Only the destination changes. The existing grid solver handles the walk there.
function plotApproach(plot){
 const spots=[[-20,0],[20,0],[0,-20],[0,22]]
  .map(([x,y])=>({x:plot.x+x,y:plot.y+y}))
  .filter(t=>passable(t.x,t.y));
 return spots.sort((a,b)=>dist(player,a)-dist(player,b))[0]||plot;
}

function doPlot(plot){
 if(work||uiOpen||dist(player,plot)>reach)return;
 const action=plotAction(plot);
 const {kind,ok,hint,crop}=action;
 focusPlot=plot;
 if(!ok){notify(hint);return}
 if(kind==='check'){notify('Already watered. Sleep to advance the day.');return}
 if(kind==='plant'){plant(plot);return}
 if(kind==='till'){
  if(!tick(8,3))return;
  s.plots[plot.index].tilled=true;save();notify('Soil prepared. Plant a seed.');return;
 }
 if(s.energy<strokes[kind].energy){notify('Too tired. Rest at home or eat a meal.');return}
 const dx=plot.x-player.x,dy=plot.y-player.y;
 player.dir=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):dy<0?2:0;
 player.walk=false;
 work={plot,crop,kind,tool:selected,start:performance.now(),ms:0,hit:false,dir:player.dir};
 feedback=null;
}

// One durable write per contact. A restart can see either side of the
// transaction, never a paid action without its crop or wet soil.
function advanceWork(dt,now){
 if(feedback){
  feedback.ms=now===undefined?feedback.ms+dt*1000:Math.max(feedback.ms,now-feedback.start);
  if(feedback.ms>=820)feedback=null;
 }
 if(!work)return;
 const a=work, spec=strokes[a.kind];
 a.ms=now===undefined?a.ms+dt*1000:Math.max(a.ms,now-a.start);
 if(!a.hit&&a.ms+1e-6>=spec.contact){
  const check=plotAction(a.plot);
  if(dist(player,a.plot)>reach||selected!==a.tool||!check.ok||check.kind!==a.kind||
     check.crop!==a.crop||s.energy<spec.energy){work=null;return}
  a.hit=true;
  s.energy-=spec.energy;
  s.time=Math.min(1350,s.time+spec.minutes);
  const p=s.plots[a.plot.index];
  if(a.kind==='water')p.watered=true;
  else{
   add(a.crop);
   if(a.crop==='pechay')s.harvested++;
   Object.assign(p,{crop:null,growth:0,watered:false,tilled:true});
  }
  const sinceContact=Math.max(0,a.ms-spec.contact);
  feedback=sinceContact>=820?null:{...a,origin:{x:player.x,y:player.y},
   start:a.start+spec.contact,ms:sinceContact};
  updateHUD();save();
  $('gardenResult').textContent=(a.kind==='water'?'Watered ':'Harvested ')+crops[a.crop].name+'.';
 }
 if(a.ms>=spec.end)work=null;
}

function stopWork(){
 work=null;feedback=null;focusPlot=null;pressedAction=null;
 if(pending?.type==='plot'){pending=null;path=[]}
}

function workPose(a){
 const pose=strokes[a.kind].poses.findIndex(ms=>a.ms<ms);
 return pose===-1?0:pose;
}

function workingFarmer(x,y){
 const face=work.dir===0?'front':work.dir===2?'back':'east';
 const id=work.kind+'_'+face+'_'+workPose(work);
 if(work.dir!==-1){sprite(id,x,y);return}
 // Reflect around the feet, including the tool. Culling still uses world coordinates.
 ctx.save();ctx.translate(Math.round(x)*2,0);ctx.scale(-1,1);
 sprite(id,x,y);ctx.restore();
}

function markPlot(plot){
 const color=work?'#fffbd7':plotAction(plot).ok?'#fff4a1':'#ffac78';
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const x=plot.x+dx*15,y=plot.y+dy*14;
  rect(ctx,x-(dx===1?6:1),y-1,8,4,'#683823');
  rect(ctx,x-1,y-(dy===1?5:1),4,7,'#683823');
  rect(ctx,x-(dx===1?5:0),y,6,2,color);
  rect(ctx,x,y-(dy===1?4:0),2,6,color);
 }
}

function drop(x,y){
 rect(ctx,x-1,y-1,3,4,'#207da8');
 rect(ctx,x-1,y-2,2,4,'#67e8fc');
 rect(ctx,x-1,y-2,1,2,'#fffdef');
}
function pour(a){
 // World offsets of the brass rose at full tilt. Back-facing drops pass behind the hat.
 const dx=a.dir===0?16:a.dir===2?21:21*a.dir,dy=a.dir===2?-15:a.dir===0?-1:-5;
 const x=player.x+dx,y=player.y+dy;
 for(let i=0;i<15;i++){
  const f=(a.ms-150-i*15)/80;
  if(f<0||f>1)continue;
  const u=a.plot.x+(i*7%13)-6+(a.dir===2?5:0),v=a.plot.y+3+(i%3)*2;
  drop(x+(u-x)*f,y+(v-y)*f-3*Math.sin(Math.PI*f));
 }
}
function sparkle(x,y){
 rect(ctx,x-2,y,5,1,'#ffda4a');rect(ctx,x,y-2,1,5,'#fff9b0');
 rect(ctx,x,y,1,1,'#ffffff');
}
function scatter(a){
 const {x,y}=a.plot,wet=a.kind==='water',t=a.ms;
 // Seeds of earth and splashes follow short, staggered ballistic paths.
 for(let i=0;i<10;i++){
  const f=(t-i*(wet?20:7))/(175+(i%3)*35);
  if(f<0||f>1)continue;
  const u=x+(i%2?-1:1)*(2+(7+i%4*3)*f),v=y+4+i%3-4*(7+i%4*2)*f*(1-f);
  if(wet)drop(u,v);
  else{
   rect(ctx,u-1,v-1,3,3,'#71372c');
   rect(ctx,u-1,v-1,2,2,i%3?'#ffbd5c':'#aeec55');
  }
 }
}
function gardenEffects(){
 if(work?.kind==='water'&&work.dir!==2)pour(work);
 const a=feedback;
 if(!a)return;
 const {x,y}=a.plot,wet=a.kind==='water',t=a.ms;
 ctx.save();
 ctx.globalAlpha=clamp((820-t)/180,0,1);
 if(a.dir!==2)scatter(a);
 if(!wet){
  // Pull free, sweep through the hands, then lift over the brim.
  const f=clamp(t/110,0,1),g=clamp((t-110)/185,0,1);
  const gripX=a.origin.x+(Math.abs(a.dir)===1?a.dir*12:0);
  const gripY=a.origin.y-(a.dir===2?25:12);
  const u=x+(gripX-x)*f+(x-gripX)*g;
  const v=y-3+(gripY-y+3)*f+(y-43-gripY)*g-6*Math.sin(Math.PI*g);
  if(t<295)sprite('icon_'+a.crop,u,v);
  if(t>105&&t<410){
   sparkle(u-11,v-5);sparkle(u+10,v+1);
  }
 }else if(t>130&&t<435){
  sparkle(x-11,y-2);sparkle(x+10,y+1);
 }
 if(t>=(wet?185:295)){
  const yy=Math.min(y-35,a.origin.y-40)-Math.round(t/100);
  const text=wet?'Watered':'+1 '+crops[a.crop].name;
  ctx.font='bold 9px system-ui';ctx.textAlign='center';
  const w=Math.ceil(ctx.measureText(text).width/2)+5;
  rect(ctx,x-w,yy-10,w*2,14,'#203933');
  rect(ctx,x-w+1,yy-9,w*2-2,12,wet?'#164b63':'#376443');
  ctx.fillStyle='#fff7c6';ctx.fillText(text,x,yy);
 }
 ctx.restore();
}
