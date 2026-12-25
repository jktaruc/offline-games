'use strict';

// Follow the same arc with the butterfly and the two nested paper tubes.
// The work loop is visual only. In rain the spyglass stays in her bag.
const beaBeats=[
 [0,'idle'],[350,'breath'],[660,'blink'],[780,'notice'],[1020,'watch'],
 [1350,'dip'],[1500,'fetch'],[1650,'hold'],[1830,'slide'],[2000,'open'],
 [2210,'lift'],[2350,'aim'],[2500,'low'],[2780,'level'],[3100,'rise'],
 [3300,'focus'],[3700,'high'],[3990,'tip'],[4330,'high'],[4550,'focus'],
 [4760,'surprise'],[5080,'lower'],[5230,'shut'],[5380,'hold'],[5510,'tuck'],
 [5660,'dip'],[5810,'notice'],[5990,'ready'],[6130,'reach'],[6300,'point'],
 [6840,'reach'],[6980,'ready'],[7130,'smile'],[7540,'breath'],[7810,'idle']
];
const beaRest=[[0,'idle'],[690,'blink'],[810,'notice'],[1820,'watch'],[2570,'notice'],
 [2910,'idle'],[4210,'breath'],[4900,'idle'],[5800,'blink'],[5920,'idle'],[7060,'breath']];
function beaPose(ms,reaction){
 const dry=s.weather!=='rain';
 return {pose:reaction||beatAt(dry?beaBeats:beaRest,ms)[1],ms,tracking:dry&&!reaction};
}
const flight=[[0,66,-38],[1200,40,-29],[2400,41,-18],[3100,47,-26],
 [3630,44,-33],[4170,39,-45],[4780,46,-33],[5620,37,-30],
 [6540,32,-47],[7600,58,-48],[8000,66,-38]];
function drawBea(x,y,{pose,ms,tracking}){
 sprite('bea_'+pose,x,y);
 if(!tracking)return;
 if(ms>=3400&&ms<3550)sprite('glint',x+27,y-31);
 const start=beatAt(flight,ms);
 const [t,u,v]=start,[end,a,b]=flight[flight.indexOf(start)+1];
 const f=(ms-t)/(end-t);
 sprite(s.time>=1080?'mote'+Math.floor(ms/160)%3:'flutter'+[0,1,2,1][Math.floor(ms/80)%4],
  x+u+(a-u)*f,y+v+(b-v)*f+Math.sin(ms*Math.PI/400)*1.5);
}

function drawBalete(){
 const x=943,y=310;
 if(camera.x+vw/zoom<x-82||camera.y+vh/zoom<y-118||camera.y>y+22)return;
 shadow(x,y+4,54,13);
 ctx.save();
 if(player.y<y&&player.y>y-118&&Math.abs(player.x-x)<90)ctx.globalAlpha=.36;
 sprite('baleteBase',x,y);
 sprite('baleteCrown',x,y);
 if(s.time>=1080||s.spirit){
  const phase=elapsed*Math.PI;
  for(let i=0;i<(lowEffects?4:8);i++){
   const a=i*2.4+phase*.17;
   sprite('mote'+(i%2),x+Math.sin(a)*(33+i*2),y-33+Math.cos(a*1.2)*16);
  }
  if(s.spirit&&s.time>=1080)rootGuardian(x,y);
  else sprite('mote'+(s.beaLight?2:Math.round(1+Math.sin(phase))),x,y-19);
 }
 ctx.restore();
}

// Bea's remembered view is available all day. It never moves the clock
// forward, opens the bridge, or grants the guardian's reward.
let sighting=null;
const focusAt=600;
function paintSight(p){
 const c=p.ctx,t=p.ms/1000,j=p.job;
 function put(key,x,y){
  const [u,v,w,h,a,b]=FRAMES[key];
  c.drawImage(atlas,u,v,w,h,Math.round(x)-a,Math.round(y)-b,w,h);
 }
 put('bea_view',0,0);
 for(let i=0;i<3;i++){
  const x=[23+11*Math.sin(t*2),72,120+8*Math.cos(t*2)][i];
  const y=[45+5*Math.sin(t*3),36,22+8*Math.sin(t*2.2)][i];
  const selected=j?j.index===i:p.solved&&i===1;
  put('mote'+Math.floor(t*5+i)%3,x,y);
  if(!selected)continue;
  const f=j?Math.min(1,j.ms/focusAt):1;
  const r=7+Math.round(10*(1-f)*(1-f));
  c.fillStyle=f<1?'#fff6b8':i===1?'#97ffcc':'#ffac84';
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const a=Math.round(x)+dx*r,b=Math.round(y)+dy*r;
   c.fillRect(a,b,1,-3*dy);c.fillRect(a,b,-3*dx,1);
  }
  if(j?.hit&&i===1&&j.ms<900){
   put('glint',x-10,y-9);put('glint',x+10,y+6);
  }
 }
}
function advanceSight(ms,now){
 const p=sighting,j=p.job;
 p.ms+=ms;
 if(j){
  if(now!==undefined)ms=Math.min(ms,Math.max(0,now-j.start-j.ms));
  j.ms+=ms;
  if(!j.hit&&j.ms+1e-6>=focusAt){
   j.hit=true;
   if(j.index===1){
    if(!s.beaLight&&!s.spirit){
     s.beaLight=true;
     s.trust.bea=Math.min(10,(s.trust.bea||0)+1);
     thankResident('bea');save();updateHUD();
    }
    revealSight(p);
   }else{
    p.note.textContent=j.index===0?'“That one skimmed the river. Try another light.”':'“Up it went, right past the leaves! Try another.”';
    for(const b of p.choices)b.setAttribute('aria-disabled','false');
   }
  }
  if(j.ms>=1000)p.job=null;
 }
 // Limit the small canvas to 20 Hz while idle, but always paint contact.
 const frame=Math.floor(p.ms/50);
 if(j||frame!==p.frame){p.frame=frame;paintSight(p)}
}
function revealSight(p){
 p.solved=true;
 for(const b of p.choices)b.setAttribute('aria-disabled','true');
 p.choices[1].classList.add('found');
 p.note.textContent=s.spirit?'“You heard her too! Tomorrow I’ll draw the tree with a little space for her.”':
  '“Between the roots! Cross the bridge after 6 PM. I think it’s waiting for someone.”';
 p.walk.hidden=false;
}
function openSight(){
 openPanel('<div class="eyebrow">Bea’s sighting · 6 PM</div><h2>Among the fireflies</h2>'+
  '<p id="sightNote" aria-live="polite">“Two lights drifted in the wind. Which one stayed still?”</p>'+
  '<div id="sight"><canvas id="sightArt" width="144" height="72" aria-hidden="true"></canvas><div id="lights"></div></div>');
 const p={ms:0,ctx:$('sightArt').getContext('2d'),choices:[],note:$('sightNote'),solved:false};
 sighting=p;
 for(const [index,name] of ['Reeds','Roots','Leaves'].entries()){
  const b=button(name,()=>{
   if(sighting!==p||p.solved||p.job&&!p.job.hit)return;
   p.job={index,start:performance.now(),ms:0,hit:false};
   for(const el of p.choices)el.setAttribute('aria-disabled','true');
   paintSight(p);
  });
  b.innerHTML='<span>'+name+'</span>';
  b.setAttribute('aria-label',name+[' · skimming the water',' · glowing in one spot',' · rising and falling'][index]);
  $('lights').append(b);p.choices.push(b);
 }
 const tree=s.bridge;
 // Stand beside the arch so the hat leaves the light and target visible.
 const guide=s.harvested>=2?npcs[1]:npcs[0];
 const target=tree?{x:specials[2].x-23,y:specials[2].y+17}:{...guide,...npcPosition(guide),type:'npc'};
 p.walk=button('Walk to '+(tree?'the balete':target.name),()=>{
  if(sighting!==p||!p.solved)return;
  closePanel();moveTo(target,tree?null:target);
 },{primary:true});
 p.walk.hidden=true;
 if(s.beaLight||s.spirit)revealSight(p);
 paintSight(p);
}
