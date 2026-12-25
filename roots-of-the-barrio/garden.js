'use strict';

// Milliseconds from the beginning of the gesture, never a frame count.
// No plot, clock, inventory or energy changes during anticipation.
const strokes={
 water:  {icon:'water',verb:'Watering',energy:2,minutes:6,contact:230,end:570,poses:[55,105,150,405,490]},
 harvest:{icon:'hand',verb:'Picking',energy:3,minutes:12,contact:215,end:560,poses:[60,120,235,306,460]},
 till:   {icon:'hoe',verb:'Hoeing',energy:3,minutes:8,contact:260,end:570,poses:[50,110,173,215,260,335,425,510]},
 plant:  {icon:'seed',verb:'Planting',energy:2,minutes:8,contact:245,end:565,poses:[55,102,150,245,305,396,505]}
};
const reach=28;
// Approximate centres of the cutting edges in art/build.py, relative to
// the foot pivot. West-facing strokes reflect the entire grip and blade.
const edges=[{x:10,y:13},{x:19,y:2},{x:13,y:-17}];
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
 if(work)return work.target||work.plot;
 if(pressedAction)return pressedAction.target;
 if(pending?.type==='plot'||riverSpot(pending))return pending;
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

// Picking a seed confirms a stroke on this bed. The chooser is an ordinary
// scrolling panel, and dismissing it never starts work or reserves a seed.
function chooseSeed(plot){
 const available=Object.keys(crops).filter(id=>amt('seed_'+id)>0);
 const note=!available.length?'No seeds. Buy some from Aling Cora.':
  s.weather==='rain'?'The rain will water this bed.':'Water the new sprout before bed.';
 openPanel('<div class="eyebrow">GARDEN</div><h2>Choose a seed</h2><p>'+note+'</p>');
 focusPlot=plot;
 for(const id of available){
  const c=crops[id],count=amt('seed_'+id);
  const label=c.name+' · '+c.days+' day'+(c.days===1?'':'s')+' · '+count+' left';
  const choice=button(label,()=>{
   if(!uiOpen||choice.isConnected===false)return;
   closePanel();
   // Move focus out of the hidden dialog now. A deferred blur from the
   // chooser would otherwise reset input after the new stroke begins.
   actionButton.focus({preventScroll:true});
   doPlot(plot,id);
  },{primary:true,icon:id});
 }
 button('Cancel',closePanel);
}

function doPlot(plot,seed=null){
 if(work||uiOpen||dist(player,plot)>reach)return;
 const {kind,ok,hint,crop}=plotAction(plot);
 if(seed&&(kind!=='plant'||!crops[seed]||!amt('seed_'+seed)))return;
 focusPlot=plot;
 if(!ok){notify(hint);return}
 if(kind==='check'){notify('Already watered. Sleep to advance the day.');return}
 if(s.energy<strokes[kind].energy){notify('Too tired. Rest at home or eat a meal.');return}
 if(kind==='plant'&&!seed){chooseSeed(plot);return}
 const dx=plot.x-player.x,dy=plot.y-player.y;
 player.dir=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):dy<0?2:0;
 // On a diagonal or directly over a bed, choose the swing that lands
 // closest to its centre. This keeps the blade off the neighbouring bed.
 if(kind==='till'){
  const offset=edge=>Math.max(Math.abs(edge.x-Math.abs(dx)),Math.abs(edge.y-dy));
  let face=0;
  for(const dir of [1,2])if(offset(edges[dir])<offset(edges[face]))face=dir;
  player.dir=face===1&&dx<0?-1:face;
 }
 const mirror=player.dir===-1||(kind==='till'&&dx<0);
 player.walk=false;
 work={plot,crop,seed,kind,tool:selected,start:performance.now(),ms:0,hit:false,dir:player.dir,mirror};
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
 if(a.target){advanceField(a,spec);return}
 if(!a.hit&&a.ms+1e-6>=spec.contact){
  const check=plotAction(a.plot);
  if(dist(player,a.plot)>reach||selected!==a.tool||!check.ok||check.kind!==a.kind||
     check.crop!==a.crop||s.energy<spec.energy||(a.seed&&amt('seed_'+a.seed)<1)){work=null;return}
  a.hit=true;
  s.energy-=spec.energy;
  s.time=Math.min(1350,s.time+spec.minutes);
  const p=s.plots[a.plot.index];
  let result;
  switch(a.kind){
   case 'till':
    p.tilled=true;
    result='Soil prepared. Choose Seeds to plant.';
    break;
   case 'plant':
    add('seed_'+a.seed,-1);
    Object.assign(p,{crop:a.seed,growth:0,watered:s.weather==='rain',tilled:true});
    result=crops[a.seed].name+' planted. '+(p.watered?'Watered by rain.':'Water before bed.');
    break;
   case 'water':
    p.watered=true;
    result='Watered '+crops[a.crop].name+'.';
    break;
   case 'harvest':
    pickUp(a.crop);
    if(a.crop==='pechay')s.harvested++;
    Object.assign(p,{crop:null,growth:0,watered:false,tilled:true});
    result='Harvested '+crops[a.crop].name+'.';
    break;
  }
  const sinceContact=Math.max(0,a.ms-spec.contact);
  feedback=sinceContact>=820?null:{...a,origin:{x:player.x,y:player.y},
   start:a.start+spec.contact,ms:sinceContact};
  updateHUD();save();
  $('gardenResult').textContent=result;
 }
 if(a.ms>=spec.end)work=null;
}

function stopWork(keepTarget=false){
 if(work?.kind==='cast')showMeter(false);
 work=null;feedback=null;pressedAction=null;
 if(!keepTarget)focusPlot=null;
 if(pending?.type==='plot'||riverSpot(pending)){pending=null;path=[]}
}

function workPose(a){
 const pose=strokes[a.kind].poses.findIndex(ms=>a.ms+1e-6<ms);
 return pose===-1?0:pose;
}

function workingFarmer(x,y){
 const face=work.dir===0?'front':work.dir===2?'back':'east';
 const id=work.kind+'_'+face+'_'+workPose(work);
 if(!work.mirror){sprite(id,x,y);return}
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
// North-facing tools and particles are drawn before the farmer's silhouette.
function toolEffects(a){
 if(a.kind==='water'){pour(a);return}
 if(a.kind==='till'&&a.dir!==0&&a.ms>=173&&a.ms<260){
  // Catch a little light behind the blade as it sweeps down.
  const sign=a.mirror?-1:1;
  const first=a.ms<215?0:4;
  for(let i=first;i<first+6;i++){
   const r=i*.112+.26;
   const x=player.x+sign*(5+Math.round(Math.sin(r)*24));
   const y=player.y-10-Math.round(Math.cos(r)*24);
   rect(ctx,x,y,2,2,i===first?'#ffdf7780':'#fff8c8d0');
  }
 }
 if(a.kind!=='plant'||a.hit)return;
 const start=strokes.plant.poses[2];
 const f=(a.ms-start)/(strokes.plant.contact-start);
 if(f<0)return;
 const back=a.dir===2,front=a.dir===0;
 const x=player.x+(back?13:front?7:16*a.dir),y=player.y-(back?21:front?7:11);
 const arc=Math.sin(Math.PI*f);
 const u=x+(a.plot.x-x)*f+(back?7*arc:0);
 const v=y+(a.plot.y-y)*f-(back?17:5)*arc;
 sprite('kernel',u,v);
}

function scatter(a){
 const {x,y}=a.plot,wet=a.kind==='water',t=a.ms;
 if(a.kind==='plant'||a.kind==='till'){
  const hoe=a.kind==='till';
  // Begin at the cutting edge, draw crumbs back towards the farmer.
  const sign=a.mirror?-1:1;
  const edge=edges[Math.abs(a.dir)];
  const u=hoe?clamp(a.origin.x+sign*edge.x,x-12,x+12):x;
  const v=hoe?clamp(a.origin.y+edge.y,y-12,y+12):y;
  for(let i=0;i<(hoe?12:6);i++){
   const f=(t-i*6)/(hoe?165+(i%4)*31:130);
   if(f<0||f>=1)continue;
   const dx=(i%2?1:-1)*(hoe?7+i%4*3:3+i);
   const px=u+(x-u+dx)*f,py=v+(y-v+4-i%6)*f-4*(hoe?6+i%5*2:3+i%3)*f*(1-f);
   const size=hoe?(i%3===0?5:3):2;
   rect(ctx,px-1,py-1,size,size,'#663333');
   rect(ctx,px-1,py-1,size-1,size-1,i%3?'#ffd173':'#cd7541');
   if(size===5)rect(ctx,px,py-1,2,1,'#ffcf86');
  }
  return;
 }
 // Leaf flecks and splashes follow short, staggered ballistic paths.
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
 if(work&&!work.target&&work.dir!==2)toolEffects(work);
 const a=feedback;
 if(!a)return;
 if(a.target){fieldEffects(a);return}
 const {x,y}=a.plot,wet=a.kind==='water',t=a.ms;
 ctx.save();
 ctx.globalAlpha=clamp((820-t)/180,0,1);
 if(a.dir!==2)scatter(a);
 if(a.kind==='harvest'){
  // Pull free, sweep through the hands, then lift over the brim.
  const f=clamp(t/110,0,1),g=clamp((t-110)/185,0,1);
  const gripX=a.origin.x+(Math.abs(a.dir)===1?a.dir*12:0);
  const gripY=a.origin.y-(a.dir===2?25:12);
  const u=x+(gripX-x)*f+(x-gripX)*g;
  const v=y-3+(gripY-y+3)*f+(y-43-gripY)*g-6*Math.sin(Math.PI*g);
  if(t<transferTime(a)){
   const p=intoHands(a,u,v);
   sprite('icon_'+a.crop,p.x,p.y+4);
  }
  if(t>105&&t<410){
   sparkle(u-11,v-5);sparkle(u+10,v+1);
  }
 }else if(a.kind!=='till'&&t>130&&t<435){
  sparkle(x-11,y-2);sparkle(x+10,y+1);
 }
 if(t>=(a.kind==='harvest'?295:185)){
  const yy=Math.min(y-35,a.origin.y-40,player.y-40)-Math.round(t/100);
  const text=wet?'Watered':a.kind==='till'?'Soil ready':
   a.kind==='plant'?crops[a.seed].name+' planted':'+1 '+crops[a.crop].name;
  ctx.font='bold 9px system-ui';ctx.textAlign='center';
  const w=Math.ceil(ctx.measureText(text).width/2)+5;
  rect(ctx,x-w,yy-10,w*2,14,'#203933');
  rect(ctx,x-w+1,yy-9,w*2-2,12,wet?'#164b63':'#376443');
  ctx.fillStyle='#fff7c6';ctx.fillText(text,x,yy);
 }
 ctx.restore();
}
