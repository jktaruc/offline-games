'use strict';

// The sample parol belongs to Tomas. Handling it in the plaza never
// changes the project or the player's inventory.
const parolBeats=[
 [0,'idle'],[440,'blink'],[570,'idle'],[760,'lean'],[980,'thread'],
 [1120,'guide'],[1300,'loop'],[1500,'knot'],[1740,'pull'],[1950,'taut'],
 [2260,'pull'],[2380,'press'],[2700,'grip'],[3120,'brace'],
 [3400,'raise'],[3500,'rise'],[3600,'high'],[3800,'light'],
 [4120,'show'],[4560,'tilt'],[4960,'show'],[5430,'high'],
 [5600,'rise'],[5740,'lower'],[5900,'raise'],[6000,'rest'],
 [6270,'grip'],[6460,'release'],[6710,'admire'],[7140,'nod'],[7330,'admire'],[7720,'idle']
];
const parolRest=[[0,'idle'],[1200,'blink'],[1320,'idle'],[3000,'admire'],
 [3430,'nod'],[3600,'admire'],[4210,'idle'],[6910,'blink'],[7030,'idle']];
function tomasPose(ms,reaction){
 const resting=s.weather==='rain'||s.time>=1140;
 return {pose:reaction||beatAt(resting?parolRest:parolBeats,ms)[1],ms};
}
function parolParts(put,pose,stage,ms){
 const [x,y]=PAROL_GRIPS[pose]||[26,-20];
 const sway=y<-20&&stage>=3?[0,1,0,-1][Math.floor(ms/180)%4]:0;
 put('parol_stand',26,0);
 put('parol_'+stage+'_'+sway,x,y);
 put('tomas_'+pose,0,0);
}
function drawTomas(x,y,a){
 shadow(x+26,y+1,20,4);
 parolParts((key,u,v)=>sprite(key,x+u,y+v),a.pose,s.time>=1080?4:3,a.ms);
}
// Relight the paper after the evening wash, but leave the entire hall
// translucent if the farmer is passing behind it.
function lightHall(){
 const h=houses.find(h=>h.id==='hall');
 if(behindHouse(h,FRAMES.hall)||Math.abs(camera.x+vw/(2*zoom)-h.x)>vw/(2*zoom)+82||
    Math.abs(camera.y+vh/(2*zoom)-h.y)>vh/(2*zoom)+82)return;
 hallParols(h.x,h.y);
 warmLight(h.x,h.y-48);
 for(const dx of [-48,48])warmLight(h.x+dx,h.y-7);
}
function hallParols(x,y){
 const stage=stageNumber();
 if(stage===0)return;
 const lit=stage===3&&s.time>=1080;
 sprite('parol_'+(lit?4:stage)+'_0',x,y-48);
 if(stage===3){
  const wind=[0,1,0,-1][Math.floor(neighbours.tomas/430)%4];
  for(const offset of [-48,48])sprite('parol_'+(lit?4:3)+'_'+wind,x+offset,y-7);
 }
}

// Use the resident poses in the porch close-up too. A donation lands on
// the first knot. Closing the panel before that point discards the stroke.
let porch=null;
const knotAt=800;
const knotBeats=[[0,'lean'],[170,'thread'],[340,'guide'],[560,'loop'],[knotAt,'knot'],
 [970,'pull'],[1100,'taut'],[1280,'pull'],[1390,'press'],[1500,'grip'],[1600,'release']];
const lastKnot=[[1500,'grip'],[1620,'brace'],[1760,'raise'],[1840,'rise'],[1920,'high'],
 [2030,'light'],[2180,'show'],[2630,'tilt'],[2780,'rise'],[2880,'lower'],
 [3000,'rest'],[3160,'release'],[3300,'admire']];
function stageNumber(){
 return Math.min(3,Math.floor(s.donations));
}
function paintPorch(p){
 const t=Math.floor((p.job?p.job.ms:p.idle)+1e-6);
 const stage=stageNumber();
 const track=p.job?(stage===3&&t>=1500?lastKnot:knotBeats):parolRest;
 const pose=beatAt(track,t)[1],light=stage===3&&(s.time>=1080||p.job&&t>=2030);
 const frame=light?4:stage;
 const flutter=frame>=3&&PAROL_GRIPS[pose]?Math.floor(t/180):0;
 if(p.pose===pose&&p.frame===frame&&p.flutter===flutter)return;
 p.pose=pose;p.frame=frame;p.flutter=flutter;
 function put(key,x,y){
  const [u,v,w,h,ax,ay]=FRAMES[key];
  p.ctx.drawImage(atlas,u,v,w,h,57+x-ax,51+y-ay,w,h);
 }
 put('parol_porch',-57,-51);
 parolParts(put,pose,frame,t);
}
const parolNotes=[
 '“One more rib and we can tie the last point.”',
 '“That knot will hold. Now for the paper.”',
 '“I saved the longest ribbons for the tails.”',
 '“Salamat! Come see the hall and plaza light up at six.”'
];
function porchStatus(p){
 const stage=stageNumber(),stock=amt('bamboo');
 const guide=stage<3&&!stock&&!p.job;
 $('parolCount').textContent=stage+' / 3 · '+['Split bamboo','Frame tied','Paper fitted','Lanterns complete'][stage];
 $('parolStock').textContent='Bamboo in bag · '+stock;
 $('parolTip').textContent=p.job&&!p.job.tied?'Tying the knot… Close now to cancel.':parolNotes[stage];
 if(guide)$('parolTip').textContent=p.grove?'Use Hand to gather bamboo. I’ll keep your spot.':'Let the bamboo rest. New shoots will be ready tomorrow.';
 p.walk.hidden=!guide||!p.grove;
 p.give.hidden=!p.walk.hidden;
 p.give.textContent=stage===3?'Village lanterns complete':p.job?(p.job.tied?'Bamboo received':'Tying…'):'Donate 1 bamboo · 10 min';
 p.give.disabled=!!p.job||stage===3||!stock;
}
function advancePorch(ms,now){
 const p=porch,j=p.job;
 if(j){
  if(now!==undefined)ms=Math.min(ms,Math.max(0,now-j.start-j.ms));
  j.ms+=ms;
  if(!j.tied&&j.ms+1e-6>=knotAt){
   // Validate again on contact. Debit, progress and the milestone share one save.
   if(j.stage===s.donations&&s.donations<3&&amt('bamboo')>0){
    j.tied=true;
    add('bamboo',-1);s.donations++;
    if(s.donations===3){s.projects++;thankResident('tomas')}
    tick(10);
   }else p.job=null;
   porchStatus(p);
  }
  const end=j.stage===2?3600:1740;
  if(p.job&&j.ms+1e-6>=end){
   p.job=null;p.idle=(j.ms-end)%8000;porchStatus(p);
  }
 }else p.idle=(p.idle+ms)%8000;
 paintPorch(p);
}
function community(){
 const bridge=s.bridge?'Restored':(!gardenReady()?'Pick two pechay first. ':'')+'Bring Mang Nestor 3 bamboo and ₱60.';
 openPanel('<div class="eyebrow">Bayanihan · Barangay hall</div><h2>Village lanterns</h2>'+
  '<canvas id="parolArt" width="144" height="58" aria-hidden="true"></canvas>'+
  '<div id="parolInfo"><strong id="parolCount" aria-live="polite"></strong><span id="parolStock"></span></div>'+
  '<p id="parolTip"></p><div id="parolActions"></div><div id="bridgeNote"><b>River bridge</b> · '+bridge+'</div>');
 const p={ctx:$('parolArt').getContext('2d'),idle:0,job:null};
 porch=p;
 p.give=button('',()=>{
  if(porch!==p||p.job||s.donations>=3||!amt('bamboo'))return;
  p.job={start:performance.now(),ms:0,stage:s.donations,tied:false};
  porchStatus(p);paintPorch(p);
 },{primary:true});
 p.grove=bamboos.filter(t=>!s.gathered[t.id]).sort((a,b)=>dist(player,a)-dist(player,b))[0];
 p.walk=button('Walk to bamboo',()=>{
  if(porch!==p||p.job||!p.grove||p.walk.hidden||s.gathered[p.grove.id])return;
  closePanel();moveTo(p.grove,null);
 },{primary:true});
 $('parolActions').append(p.give,p.walk,button('Close',closePanel));
 button('Barangay notices & visits',bulletin);
 addProjectLinks();
 porchStatus(p);paintPorch(p);
}
