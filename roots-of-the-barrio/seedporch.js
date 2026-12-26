'use strict';

// Walk up the open end of the porch, then behind the seed table.
// The cursor measures travelled time, so even consecutive sleeps reverse
// the walk from its current position. A loaded save starts at its destination.
const seedPorch={x:355,y:276},cornerMs=1600,porchMs=2400;
const porchGoal=()=>s.weather==='rain'?porchMs:0;
let lolaTravel=0,seedLesson=null;
function resetLola(){lolaTravel=porchGoal()}
function lolaPosition(){
 const lane=npcs[0],corner=seedPorch.x+26;
 if(lolaTravel>=cornerMs)return {x:corner-26*(lolaTravel-cornerMs)/(porchMs-cornerMs),y:seedPorch.y};
 const f=lolaTravel/cornerMs;
 return {x:lane.x+(corner-lane.x)*f,y:lane.y+(seedPorch.y-lane.y)*f};
}
function advanceLola(ms){
 const gap=porchGoal()-lolaTravel;
 if(!gap)return ms;
 neighbours.lola=0;
 if(ms+1e-6<Math.abs(gap)){
  lolaTravel+=Math.sign(gap)*ms;
  return 0;
 }
 resetLola();
 return Math.max(0,ms-Math.abs(gap));
}
function atSeedTable(x,y){
 return Math.abs(x-seedPorch.x)<=23&&y>=seedPorch.y+1&&y<=seedPorch.y+8;
}
function drawSeedPorch(){
 const {x,y}=seedPorch;
 if(!inView(x,y,72))return;
 const behind=player.y<y&&player.y>y-64&&Math.abs(player.x-x)<46;
 if(behind)ctx.globalAlpha=.38;
 sprite('seedPorch',x,y);
 if(!behind&&air.rain>0){
  const age=(air.ms%920)/920;
  sprite('bead',x+39,y-41+49*age*age);
  if(!lowEffects)sprite('bead',x-38,y-41+49*((age+.4)%1)**2);
 }
 ctx.globalAlpha=1;
}

// One four-second pass per variety. The large seed sits on the bilao,
// follows the atlas grip, then falls into the bowl. No reward in the world.
const seedLift=1000,seedRelease=2400,seedContact=2600;
const sortBeats=[[0,'listen'],[320,'say'],[520,'seek'],[820,'bend'],
 [seedLift,'pinch'],[1080,'take'],[1170,'raise'],[1280,'turn'],[1460,'check'],
 [1760,'squint'],[1880,'check'],[2110,'show'],[2280,'reach'],
 [seedRelease,'open'],[2650,'back'],[2860,'dear'],[3310,'listen'],
 [3590,'pause'],[3700,'listen']];
function sortPose(ms,right){
 const key=beatAt(sortBeats,ms)[1];
 const pose=key==='listen'||key==='say'||key==='dear'||key==='pause'?key:'seed_'+(right?'right_':'left_')+key;
 return {pose,ms,right};
}
function lolaPose(ms,reaction){
 if(reaction)return {pose:reaction,ms:0};
 if(lolaTravel!==porchGoal()){
  const going=s.weather==='rain',across=lolaTravel>=cornerMs;
  const stride=Math.floor((lolaTravel+1e-6)/100)%6;
  return {pose:'walk_'+(across?'across':going?'up':'down')+stride,mirror:across&&!going};
 }
 if(s.weather==='rain')return sortPose(ms%4000,ms>=4000);
 return {pose:beatAt(lolaBeats,ms)[1],ms};
}
function seedTableParts(a,put){
 put('seedTable',0,0);
 if(a.right===undefined||a.ms>=seedContact+180)return;
 let x=0,y=-6;
 if(a.ms>=seedRelease){
  const f=Math.min(1,(a.ms-seedRelease)/(seedContact-seedRelease));
  x=(a.right?1:-1)*(16+f);
  y=-15+7*f*f;
 }else if(a.ms>=seedLift)[x,y]=SEED_GRIPS[a.pose];
 put(a.right?'sort_squash':'sort_bean',Math.round(x),Math.round(y));
}
function drawSeedTable(){
 const {x,y}=seedPorch;
 if(!inView(x,y,26))return;
 if(player.y<y+7&&player.y>y-12&&Math.abs(player.x-x)<30)ctx.globalAlpha=.45;
 seedTableParts(residentPose('lola'),(key,u,v)=>sprite(key,x+u,y+v));
 ctx.globalAlpha=1;
}

function lolaLine(original){
 if(s.weather!=='rain'){
  if(s.seedDay===s.day-1)return 'The sun’s back, anak. I’ve put the bowls out to dry. '+original;
  return original;
 }
 if(!gardenReady())return 'Come in out of the rain, anak! Your lola planted those first pechay. Pick two with Hand. The rain’s done the watering for us.';
 if(lolaTravel!==porchMs)return 'Quick, under the eaves! I’ve got a whole tray of seeds to keep dry.';
 if(s.seedDay===s.day)return 'Your lola always saved a handful for the next garden. That sitaw seed was your share.';
 if(!s.bridge)return 'Hear the rain on the roof? Your lola and I used to sort seeds to that beat. When you’re ready, find Mang Nestor about the bridge.';
 if(s.time>=1080)return s.spirit?'Hear that little knock between the raindrops? Your lola used to knock back. I think you know who’s listening.':
  'The rain makes the balete roots shine. Cross the bridge at dusk and look for a light that stays still.';
 return s.time<720?'Leave the watering can here, anak. The garden’s had a good drink. Help me sort these before the wind blows them off the tray?':
  'Your lola could sort these with her eyes closed. Me? I once planted a whole row of squash under the bean poles.';
}

// Reuse the exact inspection, release and landing in the scrollable panel.
// Only the last landing can publish the gift and day stamp in one v1 save.
const lessonStart=1460,lessonEnd=2900;
function paintSeeds(p){
 const a=sortPose(Math.floor(p.ms+1e-6),p.right);
 const frame=a.pose+(p.ms>=seedRelease&&p.ms<seedContact+200?Math.floor(p.ms/20):'');
 if(p.frame===frame)return;
 p.frame=frame;
 const c=p.context;
 c.clearRect(0,0,74,62);
 const put=(key,x,y)=>{
  const [u,v,w,h,ax,ay]=FRAMES[key];
  c.drawImage(atlas,u,v,w,h,37+x-ax,51+y-ay,w,h);
 };
 put('seedPorch',0,0);
 put('lola_'+a.pose,0,0);
 seedTableParts(a,put);
}
function seedQuestion(p){
 $('seedNote').textContent=p.right?'“This flat, pale one came from a squash. Which bowl, anak?”':
  '“This little brown one came from a long bean pod. Where does it go?”';
 for(const b of p.choices)b.disabled=false;
}
function sortWithLola(){
 if(conversation?.id!=='lola'||s.weather!=='rain'||s.seedDay===s.day)return;
 openPanel('<div class="eyebrow">LOLA’S PORCH</div><h2>Sort the seeds</h2>'+
  '<canvas id="seedArt" width="74" height="62" aria-hidden="true"></canvas>'+
  '<p id="seedNote" role="status"></p>');
 const p=seedLesson={context:$('seedArt').getContext('2d'),day:s.day,right:true,ms:lessonStart,choices:[],moving:false};
 for(const right of [false,true]){
  p.choices.push(button(right?'Blue bowl · Kalabasa':'Red bowl · Sitaw',()=>{
   if(seedLesson!==p||p.moving||p.done)return;
   if(right!==p.right){
    $('seedNote').textContent=p.right?'“That’s the bean bowl. Try the blue one for this flat squash seed.”':
     '“The squash is in there already. Try the red one for the bean.”';
    return;
   }
   p.moving=true;p.start=performance.now();
   for(const b of p.choices)b.disabled=true;
  }));
 }
 seedQuestion(p);paintSeeds(p);
}
function advanceSeeds(ms,now){
 const p=seedLesson;
 if(!p.moving)return;
 if(now!==undefined)ms=Math.min(ms,Math.max(0,now-p.start-(p.ms-lessonStart)));
 p.ms=Math.min(lessonEnd,p.ms+ms);
 if(p.ms+1e-6>=seedContact&&!p.right&&!p.done){
  if(s.day!==p.day||s.weather!=='rain'||s.seedDay===p.day){closePanel();return}
  p.done=true;
  s.seedDay=p.day;add('seed_sitaw');save();
  $('seedNote').textContent='“Salamat, anak. Plant this one by the fence so it can climb.” +1 sitaw seed';
  for(const b of p.choices)b.hidden=true;
  button('Thank Lola',()=>{if(seedLesson===p){thankResident('lola');closePanel()}},{primary:true}).focus({preventScroll:true});
 }
 if(p.ms+1e-6>=lessonEnd){
  p.moving=false;
  if(p.right){
   p.right=false;p.ms=lessonStart;
   seedQuestion(p);
  }
 }
 paintSeeds(p);
}
