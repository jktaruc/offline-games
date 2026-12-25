// Visual beats only. The sole, the hand and the object use the same atlas
// coordinates. A sample owns exactly one packet, even across a skipped frame.
const neighbours={lola:0,cora:0};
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
const greeting={
 lola:[[0,'greet'],[130,'wave'],[330,'greet'],[540,'dear'],[880,'listen']],
 cora:[[0,'greet'],[130,'wave'],[300,'curl'],[480,'wave'],[640,'wink'],[880,'listen']]
};
const response=[[0,'say'],[200,'listen'],[350,'say'],[640,'listen'],[1560,'pause'],[1660,'listen']];
const thanks={
 lola:[[0,'listen'],[130,'dear'],[340,'bow'],[680,'dear'],[980,'thanks']],
 cora:[[0,'thanks'],[160,'bow'],[430,'thanks'],[630,'greet'],[800,'wave'],[960,'wink']]
};
let conversation=null,gratitude=null,lastChoreFrame;

function beatAt(beats,ms){
 for(let i=beats.length-1;i>=0;i--)if(ms>=beats[i][0])return beats[i];
}
function residentPose(id){
 const clock=Math.floor(neighbours[id]+1e-6)%16000,ms=clock%8000;
 const reaction=gratitude?.id===id?beatAt(thanks[id],gratitude.ms)[1]:null;
 if(id==='lola'){
  // Rain does the watering. Keep breathing and glancing at the flowers.
  const t=s.weather==='rain'&&ms>=1270&&ms<4000?ms+4000:ms;
  return {pose:reaction||beatAt(lolaBeats,t)[1],ms:reaction?0:t};
 }
 const reverse=clock>=8000;
 const [start,pose,x,y]=beatAt(coraBeats,ms);
 const near=(start<placeAt)!==reverse;
 let frame=pose;
 if(pose==='pick'||pose==='put')frame=near?'near':'far';
 if(pose==='reach'||pose==='withdraw')frame=near?'lean':'extend';
 return {pose:reaction||frame,x:x??(near?-14:-20),y:y??-10,hand:ms>=gripAt&&ms<placeAt};
}
function thankResident(id){
 if(!Object.hasOwn(neighbours,id))return;
 // Set down a held packet during the dialogue cut. Begin the next
 // inspection on the side where it was placed. Nothing enters the bag.
 const far=id==='cora'&&residentPose(id).x===-20;
 neighbours[id]=far?8000:0;
 gratitude={id,ms:0};
}
function advanceResidents(dt,now){
 // On a slow frame sample the full elapsed interval, independently of
 // movement's collision step limit. Discard gaps across app interruptions.
 const ms=now===undefined||lastChoreFrame===undefined?dt*1000:Math.max(0,now-lastChoreFrame);
 lastChoreFrame=document.hidden?undefined:now;
 if(document.hidden)return;
 if(uiOpen){
  if(conversation){conversation.ms+=ms;paintPortrait()}
  return;
 }
 for(const id of ['lola','cora']){
  if(gratitude?.id===id){
   gratitude.ms+=ms;
   if(gratitude.ms<1250-1e-6)continue;
   neighbours[id]+=Math.max(0,gratitude.ms-1250);
   gratitude=null;
  }else neighbours[id]=(neighbours[id]+ms)%(id==='lola'?8000:16000);
 }
}
function branchPose(ms){
 const t=ms-pourAt-dropTime;
 // The first splash depresses the branch, followed by a small rebound.
 if(t<0||t>=900)return 0;
 if(t<150||t>=460&&t<630)return 1;
 return t<310||t>=720?2:0;
}
function drawLola(x,y,{pose,ms}){
 const bend=branchPose(ms);
 shadow(x+25,y+3,10,3);
 sprite('sampaguita_'+bend,x+25,y+3);
 sprite('lola_'+pose,x,y);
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
function drawNeighbour({id,x,y}){
 const pose=residentPose(id);
 if(id==='lola')drawLola(x,y,pose);
 else drawCora(x,y,pose);
 if(gratitude?.id===id&&gratitude.ms<1000){
  sprite('icon_heart',x+(id==='lola'?24:-21),y-19-Math.round(gratitude.ms/135));
 }
}
function residentHit(n,x,y){
 const dx=x-n.x,dy=y-n.y;
 if(Math.abs(dx)<13&&dy>-33&&dy<8)return true;
 if(n.id==='lola')return dx>=13&&dx<=36&&dy>=-22&&dy<=4;
 if(n.id==='cora')return dx<=-13&&dx>=-30&&dy>=-26&&dy<=2;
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
