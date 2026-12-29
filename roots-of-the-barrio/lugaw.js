'use strict';

// One 8 s rain shift. The hand takes the lid by the knob and parks it
// face out, then reverses these same beats after the bowl is handed over.
const lidBeats=[
 [0,0,0,17,-13],[230,1,0,17,-13],[360,2,0,17,-13],[470,3,0,17,-13],
 [640,4,0,17,-15],[760,5,1,17,-17],[860,6,1,18,-19],
 [970,7,2,19,-24],[1100,8,3,20,-27],[1290,9,3,20,-27],
 [1420,10,3,20,-27],[1530,11,3,20,-27]
];
const lugawStart=2400,sprinkleAt=1950,seasonAt=2090,offerAt=3100,serveUntil=3350;
const garnishBeats=[
 // ms from first stir, pose, left bowl x/y, right pinch x/y
 [1350,'free',-5,-8],[1450,'reach',-5,-8],[1560,'pluck',-6,-8],
 [1700,'raise',-5,-8,8,-11],[1780,'cross',-4,-8,4,-15],
 [1870,'pinch',-3,-8,0,-17],[sprinkleAt,'dust',-3,-8],
 [seasonAt,'pat',-3,-8],[2220,'show',-4,-9],[2570,'pass',-8,-8],
 [2710,'serve',-12,-7],[3140,'collect']
];
const riceLadle={scoop:[16,-12],lift:[15,-15],turn:[10,-14],across:[5,-15],
 over:[-1,-15],tip:[-4,-16],pour:[-4,-16]};
// Spring onions sit in the farther tin, so the wrist has farther to go.
const onionLift=[1640,'green_lift',-6,-8,13,-9];
function todayGarnish(){
 return s.lugaw?.day===s.day?s.lugaw.topping:null;
}
function lugawPose(ms,reaction,kind){
 const heat=Math.floor(ms/150)%4;
 if(reaction)return {pose:reaction,heat,lid:lidBeats[0]};
 if(ms<1600||ms>=6400){
  const lid=beatAt(lidBeats,ms<1600?ms:7999-ms);
  return {pose:'lid'+lid[1],heat,lid};
 }
 const t=ms-lugawStart;
 if(t<0)return {pose:'stir'+Math.floor((ms-1600)/100),heat};
 if(t<1350)return {pose:beatAt(servingBeats,t)[1],heat,t};
 if(t<serveUntil){
  const garnish=kind==='onion'&&t>=onionLift[0]&&t<1700?onionLift:beatAt(garnishBeats,t);
  return {pose:'rice_'+garnish[1],heat,t,garnish};
 }
 return {pose:'lid11',heat};
}
function lugawParts(a,put,kind){
 const {pose,heat,t,lid,garnish}=a;
 put('kalan_'+heat,17,0);
 put('ricePot',17,-10);
 const open=!lid||lid[1]>=4;
 if(!lid||lid[1]>=8)put('takip3',20,-27);
 if(garnish||pose==='lid11')put('restLadle',16,-10);
 if(lid||garnish)put('pot_lip',17,-7);
 if(lid&&lid[1]<8)put('takip'+lid[2],lid[3],lid[4]);
 if(pose==='rice_pluck')put('tin_'+kind,kind==='onion'?17:8,2);
 put('lila_'+(pose==='rice_pluck'&&kind==='onion'?'rice_green':pose),0,0);
 if(!lid&&!garnish){
  // Repeat the front rim after the stirring hand, hiding the submerged tip.
  put('pot_lip',17,-7);
  if(owns(riceLadle,pose))put('riceCup',...riceLadle[pose]);
  if(t>=880&&t<1110){
   for(let i=0;i<3;i++){
    const age=t-880-50*i;
    if(age>=0&&age<120)put('riceDrop',-5,-14+Math.floor(6*(age/120)**2));
   }
  }
 }
 if(open){
  put('aroma_'+heat,18,-15);
  if(!lowEffects)put('aroma_'+((heat+2)%4),23,-16);
 }
 if(t>=soupContact&&pose!=='rice_collect'){
  const x=garnish?garnish[2]:pose==='back'||pose==='lower'?-4:-5;
  const y=garnish?garnish[3]:pose==='lower'?-9:-8;
  put('riceBowl',x,y);
  if(t>=seasonAt)put('pinch_'+kind,x,y-2);
  if(t>=2220)put('aroma_'+((heat+1)%4),x-1,y-5);
 }
 // Keep the tins in front of the stove, under the fingers at pickup.
 if(pose!=='rice_pluck'||kind!=='garlic')put('tin_garlic',8,2);
 if(pose!=='rice_pluck'||kind!=='onion')put('tin_onion',17,2);
 put('tinRack',13,3);
 if(garnish&&garnish[4]!=null)put('pinch_'+kind,garnish[4],garnish[5]);
 if(t>=sprinkleAt&&t<seasonAt){
  const fall=(t-sprinkleAt)/(seasonAt-sprinkleAt);
  for(let i=-1;i<=1;i++)put('flake_'+kind,-2+Math.round((i*3-1)*fall),-16+Math.floor(6*fall*fall));
 }
}
function drawLugawRoof(){
 const {x,y}=npcs[3];
 if(!inView(x,y,80))return;
 const behind=player.y<y&&player.y>y-75&&player.x>x-35&&player.x<x+48;
 if(behind)ctx.globalAlpha=.36;
 sprite('lugawRoof',x,y);
 if(!behind){
  const f=air.ms%910/910;
  sprite('bead',x+37,y-48+48*f*f);
 }
 ctx.globalAlpha=1;
}
function lilaLine(original){
 const garlic=s.lugaw?.topping==='garlic';
 if(s.weather!=='rain'){
  if(s.lugaw?.day!==s.day-1)return original;
  return (garlic?'I could still smell that toasted garlic on my apron this morning. ':
   'I stood the onion roots in a glass last night. Look, a green tip already! ')+original;
 }
 if(todayGarnish())return garlic?
  'Hear that crunch? You picked the garlic just in time. Another minute in the pan and I’d have had to start again.':
  'See those little green rings? You picked spring onions and now every bowl has a tiny garden.';
 if(s.time>=1080)return 'I leave the lamp on until the last tricycle comes by. There’s still lugaw in the pot if you want to help.';
 if(s.time>=720)return 'That patter on the roof sounds just like garlic hitting hot oil. Help me finish the lugaw?';
 return 'Silong muna! Come in out of the rain. I’ve been stirring this rice porridge since dawn. You choose the topping today.';
}

// The choice shares the street animation, sampled at its native contacts.
// The warm-up stir costs nothing. Only the first falling garnish can save.
let lugaw=null;
function paintLugaw(p){
 const ms=Math.floor(p.ms+1e-6),a=lugawPose(ms,null,p.kind);
 const detail=a.t>=880&&a.t<1110||a.t>=sprinkleAt&&a.t<seasonAt?Math.floor(ms/16):0;
 if(a.pose===p.pose&&a.heat===p.heat&&detail===p.detail)return;
 p.pose=a.pose;p.heat=a.heat;p.detail=detail;
 const put=(key,x,y)=>{
  const [u,v,w,h,ax,ay]=FRAMES[key];
  p.ctx.drawImage(atlas,u,v,w,h,29+x-ax,40+y-ay,w,h);
 };
 put('kitchen_window',-29,-40);
 put('lugawRoof',0,13);
 lugawParts(a,put,p.kind);
}
function chooseGarnish(){
 if(conversation?.id!=='lila'||s.weather!=='rain'||todayGarnish())return;
 openPanel('<div class="eyebrow">Kusina ni Lila</div><h2>Rainy-day lugaw</h2>'+
  '<canvas id="riceArt" width="72" height="46" aria-hidden="true"></canvas>'+
  '<p id="riceNote" role="status">“What goes on today’s rice porridge? The ingredients are on me.”</p>');
 const p=lugaw={ctx:$('riceArt').getContext('2d'),day:s.day,ms:1600,kind:null,done:false};
 function pick(kind){
  if(lugaw!==p||p.kind)return;
  p.kind=kind;p.ms=lugawStart;p.start=performance.now();
  p.garlic.disabled=p.onion.disabled=true;
  $('riceNote').textContent=kind==='garlic'?'“Toasted garlic! Listen for the crunch.”':'“Spring onions! I cut them fine for Lola.”';
  paintLugaw(p);
 }
 p.garlic=button('Toasted garlic',()=>pick('garlic'));
 p.onion=button('Spring onions',()=>pick('onion'));
 paintLugaw(p);
}
function advanceLugaw(ms,now){
 const p=lugaw;
 if(p.done&&p.ms===lugawStart+offerAt)return;
 if(!p.kind){
  p.ms=1600+(p.ms-1600+ms)%800;
 }else{
  if(!p.done&&now!==undefined)ms=Math.min(ms,Math.max(0,now-p.start-(p.ms-lugawStart)));
  p.ms=Math.min(lugawStart+offerAt,p.ms+ms);
  if(!p.done&&p.ms+1e-6>=lugawStart+seasonAt){
   if(s.weather!=='rain'||p.day!==s.day||todayGarnish()){closePanel();return}
   p.done=true;
   s.lugaw={day:p.day,topping:p.kind};
   const trust=s.trust.lila||0;
   s.trust.lila=Math.min(10,trust+1);
   save();
   $('riceNote').textContent='“That’s how I’ll serve it all day. Salamat!” '+(trust<10?'+1 friendship':'Friendship 10/10');
   p.garlic.hidden=p.onion.hidden=true;
   button('Back to the carinderia',()=>{
    if(lugaw===p){thankResident('lila');closePanel()}
   },{primary:true});
  }
 }
 paintLugaw(p);
}
