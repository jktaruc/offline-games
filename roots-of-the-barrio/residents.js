// Visual beats only. The sole, the hand and the object use the same atlas
// coordinates. A sample owns exactly one packet, even across a skipped frame.
const neighbours={lola:0,cora:0,nestor:0,lila:0,jun:0,mika:0,tomas:0,bea:0};
const animatedResidents=Object.keys(neighbours);
const pourAt=2000,dropTime=200,gripAt=1200,placeAt=3100;
const lolaBeats=[
 [0,'idle'],[350,'in'],[790,'blink'],[900,'look'],
 [1270,'dip'],[1410,'lift'],[1550,'reach'],[1690,'high'],
 [1850,'turn'],[pourAt,'tip'],[2190,'pour'],[2510,'soft'],[2620,'pour'],
 [2860,'tip'],[3020,'turn'],[3170,'high'],[3330,'reach'],[3470,'lower'],
 [3680,'smile'],[4000,'idle'],[4560,'in'],[5200,'idle'],
 [5810,'blink'],[5910,'smile'],[6230,'idle'],[6840,'in'],[7550,'idle']
];
// Once lifted, the packet's pivot is three pixels beyond Cora's fingers.
const coraBeats=[
 [0,'in'],[430,'idle'],[620,'blink'],[730,'look'],[950,'lean'],[1080,'reach'],
 [gripAt,'pick'],[1360,'pull',-17,-14],[1500,'lift',-16,-16],
 [1640,'read',-14,-19],[2030,'raise',-15,-21],[2270,'proud',-15,-21],
 [2520,'read',-14,-19],[2740,'lift',-16,-16],[2910,'pull',-17,-14],
 [placeAt,'put'],[3230,'withdraw'],[3360,'lean'],[3490,'look'],[3800,'smile'],
 [4180,'idle'],[4490,'in'],[5140,'idle'],[5520,'ease'],[5660,'rub'],
 [5780,'brush'],[6060,'rub'],[6160,'ease'],[6350,'idle'],[6810,'in'],
 [7210,'blink'],[7330,'idle']
];
// The two blows seat a dowel in the rail. Park the mallet to fit another.
// Offsets after a pose are the bottom of the dowel, relative to the boots.
const firstBlow=1800,secondBlow=2400;
const nestorBeats=[
 [0,'ready'],[290,'breathe'],[680,'blink'],[800,'study'],
 [1100,'lift'],[1300,'high'],[1460,'back'],[1650,'high'],[1710,'swing'],[1760,'down'],
 [firstBlow,'strike'],[1880,'kick'],[1960,'follow'],[2050,'lift'],[2160,'high'],
 [2260,'swing'],[2330,'down'],[2370,'follow'],[secondBlow,'drive'],
 [2510,'bounce'],[2590,'kick'],[2710,'lift'],[2890,'study'],[3100,'inspect'],
 [3490,'nod'],[3740,'lower'],[3900,'pouch'],[4130,'fetch',9,-7],
 [4290,'carry',13,-12],[4440,'reach',17,-13],[4570,'pin',20,-11],
 [4810,'reach'],[4930,'carry'],[5040,'fetch'],[5150,'pouch'],
 [5320,'lower'],[5490,'ready'],[5780,'sleeve'],[5920,'temple'],[6050,'wipe'],
 [6200,'wipe_in'],[6410,'wipe'],[6540,'temple'],[6670,'sleeve'],
 [6820,'blink'],[6940,'breathe'],[7390,'ready']
];
const nestorRest=[[0,'listen'],[850,'pause'],[960,'listen'],[1860,'rest'],
 [2650,'listen'],[3960,'pause'],[4070,'glance'],[4800,'listen'],[6000,'rest'],[6720,'listen']];
const bridgeThanks=[[0,'listen'],[120,'greet'],[280,'thumb'],[870,'greet'],[1030,'thanks']];
const greeting={
 bea:[[0,'greet'],[130,'wave'],[350,'greet'],[530,'wink'],[900,'listen']],
 tomas:[[0,'greet'],[130,'wave'],[350,'greet'],[530,'wink'],[900,'listen']],
 mika:[[0,'greet'],[130,'wave'],[350,'greet'],[530,'wink'],[900,'listen']],
 jun:[[0,'greet'],[130,'wave'],[350,'greet'],[530,'wink'],[900,'listen']],
 lila:[[0,'greet'],[130,'wave'],[350,'greet'],[550,'wink'],[880,'listen']],
 nestor:[[0,'greet'],[130,'wave'],[320,'greet'],[510,'thumb'],[880,'listen']],
 lola:[[0,'greet'],[130,'wave'],[330,'greet'],[540,'dear'],[880,'listen']],
 cora:[[0,'greet'],[130,'wave'],[300,'curl'],[480,'wave'],[640,'wink'],[880,'listen']]
};
const response=[[0,'say'],[200,'listen'],[350,'say'],[640,'listen'],[1560,'pause'],[1660,'listen']];
const thanks={
 bea:[[0,'listen'],[110,'thanks'],[270,'bow'],[600,'thanks'],[970,'wink']],
 tomas:[[0,'listen'],[110,'thanks'],[270,'bow'],[600,'thanks'],[970,'wink']],
 mika:[[0,'listen'],[110,'thanks'],[270,'bow'],[600,'thanks'],[970,'wink']],
 jun:[[0,'listen'],[110,'thanks'],[270,'bow'],[600,'thanks'],[970,'wink']],
 lila:[[0,'listen'],[110,'thanks'],[260,'bow'],[610,'thanks'],[940,'wave']],
 nestor:[[0,'listen'],[130,'thanks'],[270,'bow'],[560,'thanks'],[900,'thumb']],
 lola:[[0,'listen'],[130,'dear'],[340,'bow'],[680,'dear'],[980,'thanks']],
 cora:[[0,'thanks'],[160,'bow'],[430,'thanks'],[630,'greet'],[800,'wave'],[960,'wink']]
};
let conversation=null,gratitude=null,lastChoreFrame;

function beatAt(beats,ms){
 for(let i=beats.length-1;i>=0;i--)if(ms>=beats[i][0])return beats[i];
}
function residentPose(id){
 const clock=Math.floor(neighbours[id]+1e-6)%16000,ms=clock%8000;
 const reaction=gratitude?.id===id?beatAt(gratitude.bridge?bridgeThanks:thanks[id],gratitude.ms)[1]:null;
 if(id==='bea')return beaPose(ms,reaction);
 if(id==='tomas')return tomasPose(ms,reaction);
 if(id==='mika')return mikaPose(ms,reaction);
 if(id==='jun')return junPose(ms,reaction);
 if(id==='lila')return s.weather==='rain'?lugawPose(ms,reaction,todayGarnish()):reaction?{pose:reaction}:lilaPose(ms);
 if(id==='nestor'){
  if(s.weather==='rain')return benchPose(ms,reaction,s.time>=1140);
  if(reaction||s.time>=1140)return {pose:reaction||beatAt(nestorRest,ms)[1]};
  const [,pose,x,y]=beatAt(nestorBeats,ms);
  const age=ms-(ms>=secondBlow?secondBlow:firstBlow);
  if(x!==undefined)return {pose,x,y};
  // Once flush the pin is hidden by the top of the rail.
  const pin=ms<secondBlow||ms>=4810;
  return {pose,age,x:pin?20:undefined,y:ms>=firstBlow&&ms<secondBlow?-9:-11};
 }
 if(id==='lola')return lolaPose(ms,reaction);
 if(s.weather==='rain')return stockPose(clock,reaction);
 const reverse=clock>=8000;
 const [start,pose,x,y]=beatAt(coraBeats,ms);
 const near=(start<placeAt)!==reverse;
 let frame=pose;
 if(pose==='pick'||pose==='put')frame=near?'near':'far';
 if(pose==='reach'||pose==='withdraw')frame=near?'lean':'extend';
 return {pose:reaction||frame,x:x??(near?-14:-20),y:y??-10,hand:ms>=gripAt&&ms<placeAt};
}
function thankResident(id,bridge=false){
 if(!owns(neighbours,id))return;
 // Set down a held packet during the dialogue cut. Begin the next
 // inspection on the side where it was placed. Nothing enters the bag.
 const far=id==='cora'&&residentPose(id).x===-20;
 neighbours[id]=far?8000:0;
 gratitude={id,ms:0,bridge};
}
function advanceResidents(dt,now){
 // On a slow frame sample the full elapsed interval, independently of
 // movement's collision step limit. Discard gaps across app interruptions.
 const ms=now===undefined||lastChoreFrame===undefined?dt*1000:Math.max(0,now-lastChoreFrame);
 lastChoreFrame=document.hidden?undefined:now;
 if(document.hidden)return;
 if(uiOpen){
  if(feast)paintFeast(ms);
  if(parcel)advanceParcel(ms,now);
  if(lugaw)advanceLugaw(ms,now);
  if(drainLesson)advanceDrain(ms,now);
  if(workshop)advanceWorkshop(ms,now);
  if(seedLesson)advanceSeeds(ms,now);
  if(vigil)advanceVigil(ms,now);
  if(sighting)advanceSight(ms,now);
  if(porch)advancePorch(ms,now);
  if(fieldbook)advanceBook(ms,now);
  if(kitchen?.context)advanceKitchen(ms,now);
  if(conversation){conversation.ms+=ms;paintPortrait()}
  return;
 }
 advanceAir(ms);
 for(const id of animatedResidents){
  let active=ms;
  if(gratitude?.id===id){
   gratitude.ms+=ms;
   if(gratitude.ms<1250-1e-6)continue;
   active=Math.max(0,gratitude.ms-1250);
   gratitude=null;
  }
  if(id==='lola')active=advanceLola(active);
  if(id==='jun')active=advanceBank(active);
  neighbours[id]=(neighbours[id]+active)%(id==='cora'?16000:8000);
 }
}
function branchPose(ms){
 const t=ms-pourAt-dropTime;
 // The first splash depresses the branch, followed by a small rebound.
 if(t<0||t>=900)return 0;
 if(t<150||t>=460&&t<630)return 1;
 return t<310||t>=720?2:0;
}
function drawLola(x,y,{pose,ms,mirror}){
 const pot=npcs[0],pouring=s.weather!=='rain'&&!lolaTravel;
 shadow(pot.x+25,pot.y+3,10,3);
 sprite('sampaguita_'+(pouring?branchPose(ms):0),pot.x+25,pot.y+3);
 if(mirror){
  ctx.save();ctx.translate(2*Math.round(x),0);ctx.scale(-1,1);
  sprite('lola_'+pose,x,y);ctx.restore();
 }else sprite('lola_'+pose,x,y);
 if(!pouring)return;
 for(let i=0;i<4;i++){
  const age=ms-pourAt-i*230;
  if(age<0||age>=dropTime+170)continue;
  if(age<dropTime){
   const f=age/dropTime;
   sprite('bead',x+20+4*f,y-20+6*f*f);
  }else{
   const f=(age-dropTime)/170;
   for(const side of [-1,1])sprite('splash',x+24+side*(2+4*f),y-14-4*Math.sin(f*Math.PI));
  }
 }
}
function drawCora(x,y,a){
 if(s.weather==='rain')return drawRainStock(x,y,a);
 shadow(x-18,y,11,3);
 sprite('bilao',x-18,y);
 if(!a.hand)sprite('sachet',x+a.x,y+a.y);
 sprite('bilao_rim',x-18,y);
 sprite('cora_'+a.pose,x,y);
 if(a.hand){
  sprite('sachet',x+a.x,y+a.y);
  sprite('pinch',x+a.x+3,y+a.y);
 }
}
function drawNestor(x,y,a){
 shadow(x+24,y+2,15,3);
 if(s.weather==='rain'){
  if(inView(x,y,50))wetBenchParts(a,(key,u,v)=>sprite(key,x+u,y+v),s.binding?.cord||'blue');
  return;
 }
 if(a.x!==undefined)sprite('dowel',x+a.x,y+a.y);
 sprite('bench',x+24,y);
 sprite('nestor_'+a.pose,x,y);
 // Small, short-lived shavings follow the hit, including on a slow frame.
 if(a.age>=0&&a.age<220){
  const t=a.age/220;
  sprite('shaving',x+23+t*7,y-12-Math.sin(t*Math.PI)*5+t*3);
  sprite('shaving',x+23+t*4,y-11-Math.sin(t*Math.PI)*3+t*4);
 }
}
function drawNeighbour({id,x,y}){
 const pose=residentPose(id);
 if(id==='lola')drawLola(x,y,pose);
 else if(id==='bea')drawBea(x,y,pose);
 else if(id==='tomas')drawTomas(x,y,pose);
 else if(id==='mika')drawMika(x,y,pose);
 else if(id==='jun')drawJun(x,y,pose);
 else if(id==='lila')drawLila(x,y,pose);
 else if(id==='nestor')drawNestor(x,y,pose);
 else drawCora(x,y,pose);
 if(gratitude?.id===id&&gratitude.ms<1000){
  sprite('icon_heart',x+(id==='cora'||id==='lila'||id==='mika'||id==='tomas'||id==='bea'?-21:24),y-19-Math.round(gratitude.ms/135));
 }
}
function residentHit(n,x,y){
 const dx=x-n.x,dy=y-n.y;
 if(Math.abs(dx)<13&&dy>-33&&dy<8)return true;
 if(journeys[n.id])return false;
 if(n.id==='bea'){
  const frame=FRAMES['bea_'+residentPose('bea').pose];
  return dx>=-frame[4]&&dx<frame[2]-frame[4]&&dy>=-frame[5]&&dy<=0;
 }
 if(n.id==='tomas')return dx>=10&&dx<=46&&dy<=4&&dy>=(dx<39?-44:-21);
 if(n.id==='mika')return dx>=12&&dx<=37&&dy>=-31&&dy<=4;
 if(n.id==='jun'){
  // Both baskets lead to the person, including while he is walking.
  return [npcs[4],silong].some(p=>x>=p.x+10&&x<=p.x+30&&y>=p.y-16&&y<=p.y+3);
 }
 if(n.id==='lila')return dx>=9&&dx<=29&&dy>=(s.weather==='rain'?-35:-20)&&dy<=4;
 if(n.id==='nestor')return dx>=9&&dx<=39&&dy<=4&&dy>=(s.weather==='rain'?-28:dx<=23?-24:-13);
 if(n.id==='lola'){
  const pot=npcs[0];
  return x>=pot.x+13&&x<=pot.x+36&&y>=pot.y-22&&y<=pot.y+4||
   (s.weather==='rain'||lolaTravel>0)&&Math.abs(x-seedPorch.x)<=24&&y>=seedPorch.y-12&&y<=seedPorch.y+8;
 }
 if(n.id==='cora'){
  if(s.weather==='rain')return dx>=-37&&dx<=-12&&dy>=-33&&dy<=3||
   dx>=12&&dx<18&&dy>=-18&&dy<=3;
  return dx<=-13&&dx>=-30&&dy>=-26&&dy<=2;
 }
 return false;
}

// Keep the dialogue in the native, scrollable panel. The portrait has its
// own greeting clock so conversation pauses a chore even between two drops.
function startPortrait(id){
 conversation={id,canvas:$('portrait'),ms:0};
 paintPortrait();
}
function paintPortrait(){
 const p=conversation;
 const pose=p.ms<1000?beatAt(greeting[p.id],p.ms)[1]:beatAt(response,(p.ms-1000)%3400)[1];
 if(p.pose===pose)return;
 p.pose=pose;
 const c=p.canvas.getContext('2d');
 const [u,v,w,h,ax,ay]=FRAMES[p.id+'_'+pose];
 c.clearRect(0,0,32,32);
 c.drawImage(atlas,u,v,w,h,15-ax,36-ay,w,h);
}
