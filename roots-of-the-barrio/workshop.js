'use strict';

// Milliseconds from the start of the 8 s wet-day shift. The workshop
// and the close-up share the foot pivot, rag, cord and contact frames.
const clothReady=2300,wrapStart=3000,turnMs=520,wrapAt=400,railKnotAt=2100;
const polishBeats=[
 // Pose, handle x/y, rag x/y, number of bright sections of steel
 [0,'listen'],[170,'wet_cloth',-7,-7,5,-9,0],[320,'wet_hold',-7,-11,3,-12,0],
 [460,'wet_rub0',-7,-12,0,-13,0],[570,'wet_rub1',-7,-12,3,-13,1],
 [680,'wet_rub2',-7,-12,6,-13,2],[790,'wet_rub3',-7,-12,9,-13,3],
 [920,'wet_rub2',-7,-12,6,-13,3],[1020,'wet_rub1',-7,-12,3,-13,3],
 [1110,'wet_rub0',-7,-12,0,-13,3],[1210,'wet_rub1',-7,-12,3,-13,3],
 [1290,'wet_rub2',-7,-12,6,-13,3],[1370,'wet_rub3',-7,-12,9,-13,3],
 [1460,'wet_edge',-7,-13,13,-15,3],[1610,'wet_check',-7,-14,11,-10,3],
 [1970,'wet_hold',-7,-11,3,-12,3],[2080,'wet_stow',-7,-9,9,-8,3],
 [2210,'wet_cloth',-7,-7,5,-9,3],[clothReady,'rest'],[2650,'pause'],[2780,'listen']
];
const railTurnBeats=[
 [0,'wet_twine',10,-14],[90,'wet_lead',15,-17],[180,'wet_over',19,-15],
 [255,'wet_round',21,-10],[330,'wet_tuck',18,-5],[wrapAt,'wet_under',13,-7],
 [470,'wet_draw',12,-14]
];
const railKnotBeats=[
 [1560,'wet_twine',10,-14],[1680,'wet_lead',15,-17],[1780,'wet_lock',18,-10],
 [1890,'wet_draw',12,-14],[1980,'wet_pull',9,-19],[railKnotAt,'wet_lock'],
 [2270,'wet_test'],[2420,'wet_draw'],[2580,'thumb'],[2920,'listen']
];
const stackBeats=[
 // Lift the bound rail onto the stack, then roll down the next length.
 [6000,'wet_draw',-11],[6150,'wet_lock',-11],[6300,'wet_over',-15],
 [6420,'wet_shelf',-18],[6550,'wet_store',-22],[6740,'wet_shelf',-17],
 [6880,'wet_over',-15],[7010,'wet_lock',-11],[7140,'wet_test',-11],
 [7300,'wet_draw',-11],[7460,'listen',-11],[7670,'pause',-11],[7800,'rest',-11]
];
function benchPose(ms,reaction,afterHours){
 if(reaction||afterHours)return {pose:reaction||beatAt(nestorRest,ms)[1],turns:4};
 if(ms<wrapStart){
  const beat=beatAt(polishBeats,ms);
  return {pose:beat[1],cloth:beat,shine:ms>=1610&&ms<1810};
 }
 if(ms>=6000){
  const [,pose,rail]=beatAt(stackBeats,ms);
  return {pose,rail,turns:ms<6740?4:0};
 }
 const t=ms-wrapStart;
 const beat=t<3*turnMs?beatAt(railTurnBeats,t%turnMs):beatAt(railKnotBeats,t);
 const turns=t>=railKnotAt?4:Math.min(3,Math.floor((t+turnMs-wrapAt)/turnMs));
 return {pose:beat[1],turns,grip:beat};
}
function wetBenchParts(a,put,cord){
 const rail=a.rail??-11;
 put('cane',24,-22);put('wrap_'+cord+'4',19,-22);
 put('cane',24,-17);
 put('railStand',24,0);
 put('cane',24,rail);
 if(a.turns)put('wrap_'+cord+a.turns,19,rail);
 const grip=a.grip;
 if(grip?.[2]!==undefined){
  // A short taut strand runs from the last wrap to the moving fist.
  const x=16+Math.min(2,a.turns)*3,y=grip[3]>-10?-8:-13;
  const dx=grip[2]-x,dy=grip[3]-y,n=Math.max(Math.abs(dx),Math.abs(dy),1);
  for(let i=0;i<n;i++)put('strand_'+cord,x+Math.round(dx*i/n),y+Math.round(dy*i/n));
 }
 put('nestor_'+a.pose,0,0);
 if(grip?.[2]!==undefined){
  put('cord_'+cord,grip[2],grip[3]);
  put('shopHand',grip[2]-2,grip[3]+1);
 }
 if(a.cloth?.[2]!==undefined){
  const [,,x,y,u,v,steel]=a.cloth;
  put('steel'+steel,x,y);
  put('shopHand',x,y);
  put('rag'+(steel%3),u,v);
  put('shopHand',u,v-1);
  if(a.shine)put('oilGlint',x+16,y-2);
 }
}
function drawWorkshop(){
 const {x,y}=npcs[1];
 if(!inView(x,y,90))return;
 const behind=player.y<y&&player.y>y-75&&player.x>x-36&&player.x<x+60;
 if(behind)ctx.globalAlpha=.33;
 sprite('workshop',x,y);
 if(!behind){
  const f=air.ms%810/810;
  sprite('bead',x+50,y-43+43*f*f);
  if(!lowEffects)sprite('bead',x-25,y-43+43*((f+.55)%1)**2);
 }
 ctx.globalAlpha=1;
}
function nestorLine(original){
 const tied=s.binding;
 if(s.weather!=='rain'){
  if(tied?.day!==s.day-1)return original;
  return (s.bridge?'Our '+tied.cord+' knots held through the night. ':
   'I’ve put our rail somewhere dry. ')+original;
 }
 if(tied?.day===s.day){
  const note=s.bridge?'Look for our '+tied.cord+' ties on the bridge. I can spot them from here.':
   'I’ll keep the rail with our '+tied.cord+' ties for the bridge. '+original;
  return note;
 }
 const rain=s.time>=1080?'A lamp, a dry bench and a little company. That’s a good evening. ':
  s.time>=720?'Hear the rain on the nipa? Almost keeps time with my mallet. ':
  'Come under the roof. My chisel likes the rain even less than my knees do. ';
 return rain+original;
}

// No charge for this lesson. Normal bridge costs and flags remain
// independent. A binding can be made before the crossing is restored.
let workshop=null;
function paintWorkshop(p){
 const ms=Math.floor(p.ms+1e-6);
 const a=benchPose(ms);
 if(p.pose===a.pose&&p.turns===a.turns&&p.shine===a.shine)return;
 p.pose=a.pose;p.turns=a.turns;p.shine=a.shine;
 const put=(key,x,y)=>{
  const [u,v,w,h,ax,ay]=FRAMES[key];
  p.ctx.drawImage(atlas,u,v,w,h,26+x-ax,44+y-ay,w,h);
 };
 p.ctx.clearRect(0,0,76,50);
 put('workshop',0,17);
 wetBenchParts(a,put,p.cord);
}
function helpNestor(){
 if(conversation?.id!=='nestor'||s.weather!=='rain'||s.binding?.day===s.day)return;
 openPanel('<div class="eyebrow">Mang Nestor · Workshop</div><h2>A bamboo handrail</h2>'+
  '<canvas id="benchArt" width="76" height="50" aria-hidden="true"></canvas>'+
  '<p id="bindingNote" role="status">“Pass me the oilcloth for this chisel. Then we’ll bind that split bamboo. I’ve got all we need.”</p>');
 const p=workshop={ctx:$('benchArt').getContext('2d'),day:s.day,ms:0,cord:s.binding?.cord||'blue',stage:'ready'};
 p.wipe=button('Pass the oilcloth',()=>{
  if(workshop!==p||p.stage!=='ready')return;
  p.stage='wipe';p.start=performance.now();
  p.wipe.disabled=true;p.wipe.textContent='Cleaning the chisel…';
 },{primary:true});
 function choose(cord){
  if(workshop!==p||p.stage!=='choose')return;
  p.stage='bind';p.ms=wrapStart;p.start=performance.now();p.cord=cord;
  p.blue.disabled=p.red.disabled=true;
  $('bindingNote').textContent='“Hold that '+cord+' cord. Three turns, then pull it snug.”';
  paintWorkshop(p);
 }
 p.blue=button('Bind with blue cord',()=>choose('blue'));
 p.red=button('Bind with red cord',()=>choose('red'));
 p.blue.hidden=p.red.hidden=true;
 paintWorkshop(p);
}
function advanceWorkshop(ms,now){
 const p=workshop;
 if(p.stage==='ready'||p.stage==='choose'||p.ms>=wrapStart+2850)return;
 const base=p.stage==='wipe'?0:wrapStart;
 if(now!==undefined)ms=Math.min(ms,Math.max(0,now-p.start-(p.ms-base)));
 p.ms+=ms;
 if(p.stage==='wipe'&&p.ms+1e-6>=clothReady){
  p.ms=clothReady;p.stage='choose';
  $('bindingNote').textContent='“Good as new. Which colour shall we use on the bridge rails?”';
  p.wipe.hidden=true;p.blue.hidden=p.red.hidden=false;
 }
 if(p.stage==='bind'&&p.ms+1e-6>=wrapStart+railKnotAt){
  if(s.weather!=='rain'||s.day!==p.day||s.binding?.day===p.day){closePanel();return}
  p.stage='done';
  s.binding={day:p.day,cord:p.cord};
  const trust=s.trust.nestor||0;
  s.trust.nestor=Math.min(10,trust+1);
  save();
  $('bindingNote').textContent=(s.bridge?'“There. Look for our '+p.cord+' knots on the bridge.” ':
   '“I’ll save our rail for the day we rebuild the bridge.” ')+(trust<10?'+1 friendship':'Friendship 10/10');
  p.blue.hidden=p.red.hidden=true;
  button('Back to the plaza',()=>{
   if(workshop===p){thankResident('nestor');closePanel()}
  },{primary:true});
 }
 p.ms=Math.min(p.ms,wrapStart+2850);
 paintWorkshop(p);
}
