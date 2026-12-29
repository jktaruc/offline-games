// Atlas coordinates are native world pixels. Round each foot position before camera scaling.
function sprite(key,x,y){
 const [u,v,w,h,ax,ay]=FRAMES[key]||DETAILS[key];
 x=Math.round(x)-ax;y=Math.round(y)-ay;
 if(x+w<camera.x-1||y+h<camera.y-1||x>camera.x+vw/zoom+1||y>camera.y+vh/zoom+1)return;
 ctx.drawImage(DETAILS[key]?detail:atlas,u,v,w,h,x,y,w,h);
}
function icon(key){
 const cell='icon_'+(key.startsWith('seed_')?'seed':key);
 const [x,y]=FRAMES[cell]||DETAILS[cell];
 if(DETAILS[cell])return '<i class="pixel" aria-hidden="true" style="background-image:url(art/barrio.png);background-position:'+(-x*2)+'px '+(-y*2)+'px"></i>';
 return '<i class="pixel" aria-hidden="true" style="background-position:'+(-x*2)+'px '+(-y*2)+'px"></i>';
}
function drawPlot(p,i){
 const {x,y}=plots[i];
 sprite(!p.tilled?'rough':p.watered?'wet':'dry',x,y);
 if(!p.crop)return;
 // The crop exists from contact. This brief emergence is visual only.
 if(feedback?.kind==='plant'&&feedback.plot.index===i&&feedback.ms<225){
  const t=feedback.ms;
  sprite(t<50?'kernel':'unfurl_'+(t<105?0:t<165?1:2),x,y);
  return;
 }
 const tug=work?.kind==='harvest'&&work.plot.index===i&&!work.hit&&work.ms>120;
 const offset=tug?Math.round((work.ms-120)/25):0;
 sprite(p.growth>=crops[p.crop].days?'crop_'+p.crop:p.growth?'crop_green':'sprout',x,y-offset);
}
function shadow(x,y,r,h){
 oval(ctx,x+4,y+2,r,h,'#1a434a4d');
 oval(ctx,x,y+1,r*.65,h*.65,'#20384152');
}
function drawTree({x,y,type}){
 if(!inView(x,y,112))return;
 shadow(x,y,35,10);
 sprite(type+'Base',x,y);
 ctx.save();
 if((player.y<y&&player.y>y-96&&Math.abs(player.x-x)<53)||
   (inView(x,y,92)&&animatedResidents.some(id=>{
    const j=journeys[id];return j&&j.y<y&&j.y>y-96&&Math.abs(j.x-x)<53;
   })))ctx.globalAlpha=.32;
 const wind=sway(x,y);
 sprite(wind?type+'Wind'+wind:type,x,y);
 ctx.restore();
}
function behindBamboo(b){
 return player.y<b.y&&b.y-player.y<58&&Math.abs(player.x-b.x)<20;
}
function drawBamboo(b){
 const {x,y}=b;
 if(!inView(x,y,84))return;
 shadow(x,y,14,5);
 if(s.gathered[b.id]){sprite('cutBase',x,y);return}
 // Keep the hands legible when cutting from the far side.
 const behind=behindBamboo(b);
 if(behind)ctx.globalAlpha=.48;
 sprite('bamboo',x,y);
 if(behind)ctx.globalAlpha=1;
}
function drawBridge(){
 sprite(s.bridge?'restored':amt('bamboo')>=3?'supplies':'broken',780,328);
 if(!s.bridge||!s.binding||!inView(780,328,62))return;
 // Matching ties at each upright make the player's work visible from either bank.
 const tie='wrap_'+s.binding.cord+'4';
 for(const x of [756,772,790,809]){
  sprite(tie,x,314);sprite(tie,x,338);
 }
}
function drawWell(){shadow(445,290,20,6);sprite('well',445,290)}
function drawSign(x,y){sprite('sign',x,y)}
function drawFountain(){sprite('fountain',563,329)}
// A stride spans 32 world pixels. The stance foot moves back one pixel
// for each pixel walked. The hips and shoulders use eight broader poses.
const gait={distance:8,rest:0,settle:0};
function resetGait(){
 player.walk=false;
 gait.distance=8;gait.rest=0;gait.settle=0;
}
function stepGait(dx,dy,dt){
 const distance=Math.hypot(dx,dy);
 if(distance>1e-6){
  player.walk=true;
  player.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?-1:1):(dy<0?2:0);
  gait.distance=(gait.distance+distance)%32;
  gait.rest=0;gait.settle=0;
 }else{
  if(player.walk)gait.settle=90;
  player.walk=false;
  gait.settle=Math.max(0,gait.settle-dt*1000);
  if(!gait.settle){
   gait.distance=8;
   gait.rest=(gait.rest+dt*1000)%4600;
  }
 }
}
function idlePose(ms){
 // A slow breath, blink and short glance between breaths.
 if(ms>=1740&&ms<1860)return 11;
 if(ms>=3650&&ms<4100)return 12;
 const t=ms%2300;
 return t<650?8:t<940?9:t<1450?10:t<1730?9:8;
}
function carryPoint(dir){
 return {x:Math.abs(dir)===1?dir*15:dir===2?9:0,y:dir===2?-8:dir===0?-4:-6};
}
// The transaction happened at contact. Bring the existing pickup into
// the moving hands before showing the full tray, even on early stick input.
function transferTime(a){
 if(a?.kind==='harvest'||a?.kind==='cut')return 325;
 if(a?.kind==='reel'&&a.caught)return 540;
 return 0;
}
function intoHands(a,x,y){
 const end=transferTime(a);
 const t=clamp((a.ms-end+145)/145,0,1);
 const grip=carryPoint(player.dir),f=t*t*(3-2*t);
 const arc=Math.sin(t*Math.PI);
 return {x:x+(player.x+grip.x-x)*f+(player.dir===-1?-1:1)*arc*9,
  y:y+(player.y+grip.y-4-y)*f};
}
function drawFarmer(x,y){
 const end=transferTime(feedback);
 if(work&&(!end||feedback.ms<end-100)){
  if(work.kind==='cast'||work.kind==='reel')return rodFarmer(x,y,work);
  return workingFarmer(x,y);
 }
 const dir=player.dir,face=dir===0?'front':dir===2?'back':'east';
 const moving=player.walk||gait.settle>0;
 let phase=Math.round(gait.distance)%32;
 if(gait.settle){
  // Finish the passing step in place, then plant both feet.
  const pass=phase<16?8:24;
  phase=Math.round(pass+(phase-pass)*gait.settle/90);
 }
 const pose=moving?Math.floor((phase+2)/4)%8:idlePose(gait.rest);
 const item=s.carried;
 if(dir===-1){
  ctx.save();ctx.translate(Math.round(x)*2,0);ctx.scale(-1,1);
 }
 sprite('feet_'+face+'_'+(moving?phase:32),x,y);
 if(item){
  const point=carryPoint(dir);
  const u=x+Math.abs(point.x)+(moving&&face!=='east'?(pose<4?1:-1):0);
  const v=y+point.y+(moving?[0,1,1,0][pose%4]:pose===10?-1:0);
  const arrived=!end||feedback.ms>=end;
  if(arrived&&dir===2)sprite('load_'+item,u,v);
  sprite('hold_'+face+'_'+pose,x,y);
  if(arrived&&dir!==2)sprite('load_'+item,u,v);
  sprite('grip_'+face,u,v);
 }else sprite('body_'+face+'_'+pose,x,y);
 if(dir===-1)ctx.restore();
}
const lamps=[[473,323],[622,323],[472,366],[624,367]];
function lanterns(){
 for(const [x,y] of lamps)sprite('post',x,y);
 for(let j=0;j<4;j+=2){
  const [x,y]=lamps[j];
  for(let i=0;i<14;i++){
   const u=x+i*11,v=y-29+Math.round(7*Math.sin(i*Math.PI/13));
   line(ctx,u,v,u+11,v+Math.sign(6-i),'#5d393a');
   if(i<13)for(let k=0;k<7;k++)rect(ctx,u+2+Math.floor(k/2),v+k+1,7-2*Math.floor(k/2),1,
    ['#ef5443','#ffbe38','#218884','#ffedaf'][i%4]);
  }
 }
}
function warmLight(x,y){
 const glow=ctx.createRadialGradient(x,y,1,x,y,32);
 glow.addColorStop(0,'#ffcd5599');glow.addColorStop(1,'#ff7d2800');
 ctx.fillStyle=glow;ctx.fillRect(x-32,y-32,64,64);
 rect(ctx,x-2,y-2,4,5,'#fff7a5');
}
function evening(){
 ctx.save();
 ctx.setTransform(1,0,0,1,0,0);
 const dusk=clamp((s.time-960)/120,0,1),night=clamp((s.time-1080)/100,0,1);
 ctx.fillStyle='rgba(246,103,36,'+(.17*dusk*(1-night))+')';
 ctx.fillRect(0,0,vw,vh);
 ctx.fillStyle='rgba(47,34,103,'+(.31*dusk+.16*night)+')';
 ctx.fillRect(0,0,vw,vh);
 ctx.restore();
 if(s.time<1080)return;
 warmLight(292,227);warmLight(565,220);
 if(inView(seedPorch.x,seedPorch.y,72))warmLight(seedPorch.x+20,seedPorch.y-27);
 if(s.weather==='rain'&&inView(npcs[2].x,npcs[2].y,65))warmLight(npcs[2].x+11,npcs[2].y-36);
 if(s.weather==='rain'&&inView(npcs[3].x,npcs[3].y,75))warmLight(npcs[3].x-24,npcs[3].y-37);
 if(s.weather==='rain'&&inView(npcs[1].x,npcs[1].y,80))warmLight(npcs[1].x-18,npcs[1].y-38);
 if(inView(silong.x,silong.y,72))warmLight(silong.x+24,silong.y-30);
 if(s.donations>=3){
  lightHall();
  for(const [x,y] of lamps)warmLight(x,y-29);
 }
}

function paintMap(){
 $('panelContent').insertAdjacentHTML('afterbegin','<canvas class="village-map" id="plan" width="544" height="320" role="img" aria-label="Village map. Gold ring marks you. White dots are neighbours."></canvas>');
 const c=$('plan').getContext('2d');
 c.imageSmoothingEnabled=false;
 c.drawImage(ground,0,160,W,640,0,0,544,320);
 const put=(key,x,y)=>{
  const [u,v,w,d,a,b]=FRAMES[key]||DETAILS[key];
  c.drawImage(DETAILS[key]?detail:atlas,u,v,w,d,(x-a)/2,(y-160-b)/2,w/2,d/2);
 };
 for(const t of treeProps){put(t.type+'Base',t.x,t.y);put(t.type,t.x,t.y)}
 for(const h of houses)put(h.id,h.x,h.y);
 for(const p of plots)put('dry',p.x,p.y);
 if(s.bridge)put('market'+stage('market'),592,658);
 if(s.spirit)put(stage('echo')===3?'spring1':'spring0',925,514);
 put('baleteBase',943,310);put('baleteCrown',943,310);
 put(s.bridge?'restored':'broken',780,328);put('jetty',734,488);
 for(const [name,x,y] of [['Home',139,55],['Shop',262,53],['Lila',330,53],['Garden',136,127],['Hall',279,190],['Jetty',364,179],['Balete',478,74]]){
  c.font='bold 14px system-ui';c.textAlign='center';
  c.fillStyle='#213d38';c.fillRect(x-30,y-14,60,18);c.fillStyle='#fff3be';c.fillText(name,x,y);
 }
 for(const n of npcs){
  const {x,y}=npcPosition(n);
  oval(c,x/2,(y-160)/2,5,5,'#21493c');oval(c,x/2,(y-160)/2,3,3,'#fff');
 }
 const x=player.x/2,y=clamp((player.y-160)/2,10,310);
 oval(c,x,y,9,9,'#613536');oval(c,x,y,7,7,'#ffcf47');oval(c,x,y,4,4,'#b93f35');
}
