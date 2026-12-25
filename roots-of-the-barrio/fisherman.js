'use strict';

// A clear strip of bank between two creels. Position is measured in
// milliseconds along the same path in either direction, so a change of
// mind halfway along it never moves Jun to the other end.
const silong={x:708,y:416},walkBank=1600,showJetty=1450;
const bank={position:0,guide:false,point:0};
function resetBank(){
 bank.position=s.weather==='rain'?0:walkBank;
 bank.guide=false;
 bank.point=0;
}
function junPosition(){
 const t=bank.position/walkBank,open=npcs[4];
 return {x:silong.x+(open.x-silong.x)*t,y:silong.y+(open.y-silong.y)*t};
}
function walkingBank(){
 return bank.guide||bank.position!==(s.weather==='rain'?0:walkBank);
}
function guideToJetty(){
 if(s.weather!=='rain'||bank.guide)return;
 bank.guide=true;
 bank.point=showJetty;
}
function advanceBank(ms){
 if(s.weather!=='rain'){bank.guide=false;bank.point=0}
 if(!walkingBank())return ms;
 // Consume the entire interval, including a late frame crossing the
 // pointing gesture and the return walk. Resume casting at frame zero.
 neighbours.jun=0;
 if(bank.guide||s.weather!=='rain'){
  const travel=Math.min(walkBank-bank.position,ms);
  bank.position+=travel;
  ms-=travel;
  if(walkBank-bank.position<1e-6)bank.position=walkBank;
  if(!bank.guide)return ms;
  if(ms+1e-6<bank.point){bank.point-=ms;return 0}
  ms=Math.max(0,ms-bank.point);
  bank.guide=false;
  bank.point=0;
 }
 const back=Math.min(ms,bank.position);
 bank.position-=back;
 if(bank.position<1e-6)bank.position=0;
 return ms-back;
}
const directions=[[0,'listen'],[150,'show'],[280,'point'],[530,'tip'],
 [750,'point'],[1100,'show'],[1270,'listen']];
function bankPose(){
 if(bank.guide&&bank.position===walkBank){
  return {pose:beatAt(directions,showJetty-bank.point)[1],stage:'guide'};
 }
 const south=bank.guide||s.weather!=='rain';
 const travel=south?bank.position:walkBank-bank.position;
 const frame=Math.floor(travel*24/walkBank+1e-6)%8;
 return {pose:(south?'down':'up')+frame,stage:'walk'};
}
function atCreel(n,x,y){
 return x>=n.x+12&&x<=n.x+28&&y>=n.y-5&&y<=n.y+2;
}
function drawCreel(x,y,lid=0){
 shadow(x,y,10,3);
 sprite('jun_basket',x,y);
 sprite('jun_lid_'+lid,x,y);
}
function drawSpare(n,position){
 // The working basket is layered with Jun and the fish in his hand.
 if(!walkingBank()&&position===bank.position)return;
 drawCreel(n.x+20,n.y);
 sprite('jun_weave',n.x+20,n.y);
}
function drawSilong(){
 const {x,y}=silong;
 if(!inView(x,y,80))return;
 const behind=player.y<y-6&&player.y>y-72&&player.x>x-56&&player.x<x+42;
 if(behind)ctx.globalAlpha=.36;
 sprite('silongFrame',x,y);

 sprite('silongRoof',x,y);
 if(behind)ctx.globalAlpha=1;
 if(!air.rain)return;
 ctx.globalAlpha=air.rain;
 // Gutter outflow lands beside the deck. Keep drips clear of the rod.
 for(const side of [-1,1]){
  const age=(air.ms+(side<0?350:0))%820;
  const u=x+(side<0?-49:35);
  if(age<250){
   const v=y-45+Math.round(46*(age/250)**2);
   rect(ctx,u,v-2,1,3,'#e2fffb');
  }else if(age<440){
   const r=Math.floor((age-250)/40);
   rect(ctx,u-r,y+1,2*r+1,1,'#a8dddd');
   if(r<3)rect(ctx,u+2,y-r,1,1,'#fffed8');
  }
 }
 ctx.globalAlpha=1;
}

// Jun's upstream line is scenery. The player's jetty, meter, timing and
// rewards belong to river.js. Sample every part of this cast on one clock.
const junCast={land:1200,bite:3000,hook:3400,grasp:4000,release:5600,inside:5800};
const junBeats=[
 [0,'ready'],[190,'watch'],[360,'coil'],[470,'raise'],[560,'load'],
 [690,'spring'],[765,'snap'],[855,'reach'],[1010,'settle'],[1150,'wait'],
 [1660,'blink'],[1790,'wait'],[2040,'nibble'],[2220,'wait'],[2620,'nibble'],
 [2760,'wait'],[junCast.bite,'dip'],[3120,'hook'],[3240,'pull'],
 [junCast.hook,'heave'],[3620,'swing'],[3820,'open'],[junCast.grasp,'take'],
 [4170,'steady'],[4430,'proud'],[4800,'winkfish'],[5090,'turn'],[5320,'lower'],
 [5460,'tuck'],[junCast.release,'leave'],[junCast.inside,'pat'],[6030,'rise'],
 [6300,'rest'],[6780,'check'],[7110,'tie'],[7300,'check'],[7590,'ready']
];
// Tip and bend control point, relative to his feet. Bamboo follows the
// wrist with a short delay and flexes against the line on the hook set.
const junPole=[
 [0,34,-35,19,-27],[360,35,-30,22,-23],[470,21,-46,15,-34],
 [560,1,-52,0,-36],[679,-23,-41,-14,-36],[735,-4,-52,13,-39],
 [800,36,-41,30,-24],[880,49,-16,33,-8],[1020,43,-28,27,-24],
 [junCast.land,43,-22,28,-21],[1800,43,-24,27,-21],[2100,44,-20,29,-21],
 [2410,43,-24,28,-22],[2690,45,-19,30,-21],[2840,43,-23,27,-22],
 [junCast.bite,46,-15,33,-20],[3120,43,-13,28,-26],[3240,36,-20,16,-36],
 [junCast.hook,29,-34,12,-41],[3490,14,-51,5,-36],[3640,22,-46,8,-35],
 [3900,32,-41,15,-33],[junCast.grasp,31,-42,14,-34],[4430,35,-40,18,-34],
 [5050,36,-39,20,-33],[5500,40,-31,23,-28],[5800,40,-29,22,-28],
 [6300,32,-37,19,-30],[7000,35,-34,19,-31],[7600,34,-35,19,-27]
];
const junRest=[[0,'rest'],[850,'check'],[1690,'tie'],[1930,'check'],[2850,'ready'],
 [4120,'watch'],[4870,'ready'],[5210,'check'],[6150,'tie'],[6360,'check'],[7050,'rest']];
function junPose(ms,reaction){
 if(!reaction&&walkingBank())return bankPose();
 const fishing=!reaction&&s.time<1140;
 const pose=reaction||beatAt(fishing?junBeats:junRest,ms)[1];
 const {land,bite,hook,grasp,release,inside}=junCast;
 const stage=!fishing?'rest':ms<land?'cast':ms<bite?'wait':ms<hook?'bite':
  ms<grasp?'flight':ms<release?'held':ms<inside?'drop':'basket';
 return {pose,stage,ms};
}
function poleAt(ms){
 let i=0;
 while(i+1<junPole.length&&junPole[i+1][0]<=ms)i++;
 const a=junPole[i],b=junPole[i+1]||a;
 const t=b===a?0:(ms-a[0])/(b[0]-a[0]);
 const mix=j=>Math.round(a[j]+(b[j]-a[j])*t);
 return [mix(1),mix(2),mix(3),mix(4)];
}
// Coordinates of the line end relative to Jun. The fish's mouth arrives
// at the open palm, follows the carrying hand and drops behind the rim.
function junLine({ms,pose,stage},tx,ty,covered=false){
 const {land,bite,hook,grasp,release,inside}=junCast;
 const free=JUN_HANDS[pose][1];
 if(stage==='cast'&&ms>=690){
  const t=(ms-690)/(land-690);
  return [-25+99*t,-29+21*t-(covered?11:29)*4*t*(1-t)];
 }
 if(stage==='wait'||stage==='bite'){
  const tug=Math.max(0,1-Math.abs(ms-2100)/110,1-Math.abs(ms-2690)/100);
  return [74,-8+Math.sin((ms-land)*.009)+3*tug+clamp((ms-bite)/65,0,1)*5];
 }
 if(stage==='flight'){
  const t=(ms-hook)/(grasp-hook),[hx,hy]=JUN_HANDS.take[1];
  return [74+(hx-74)*t,-8+(hy+8)*t-(covered?19:32)*4*t*(1-t)];
 }
 if(stage==='held')return free;
 if(stage==='drop'){
  const t=(ms-release)/(inside-release);
  return [free[0]+2*t,free[1]+8*t*t];
 }
 return [tx+(tx<0?-4:2),ty+12];
}
function drawJun(x,y,a){
 // Most frames are elsewhere in the village. Skip the curved line work.
 if(x+94<camera.x||x-34>camera.x+vw/zoom||y+8<camera.y||y-62>camera.y+vh/zoom)return;
 const {ms,stage,pose}=a;
 if(walkingBank()){
  sprite('jun_'+pose,x,y);
  return;
 }
 const grip=JUN_HANDS[pose][0],covered=bank.position===0;
 const holding=stage==='held',caught=holding||stage==='flight'||stage==='drop';
 const basketX=x+20;
 const lid=stage==='rest'||ms<5200||ms>=6030?0:ms<5400||ms>=5910?1:2;
 drawCreel(basketX,y,lid);
 // Cast over the far shoulder. The cap masks the pole until it clears.
 const behind=stage==='cast'&&ms>=450&&ms<765;
 if(!behind)sprite('jun_'+pose,x,y);
 if(grip){
  let [tx,ty,cx,cy]=poleAt(stage==='rest'?0:ms);
  // Side cast under the eaves. Preserve grip, landing and hook times.
  if(covered){ty=Math.max(ty,-35);cy=Math.max(cy,-33)}
  const [u,v]=junLine(a,tx,ty,covered);
  const hx=x+grip[0],hy=y+grip[1];
  const tug=stage==='bite'||stage==='flight';
  const sag=tug?0:stage==='wait'?6:2;
  const unhook=stage==='rest'?0:clamp((ms-4250)/240,0,1);
  const endX=x+u+(tx+2-u)*unhook,endY=y+v+(ty+12-v)*unhook;
  if(stage==='wait'||stage==='bite'){
   if(ms>=1780){
    const near=clamp((ms-1780)/1220,0,1);
    const alpha=ctx.globalAlpha;
    ctx.globalAlpha=alpha*Math.min(1,near*4)*.74;
    sprite('jun_shoal_'+(Math.floor(ms/110)%2),x+92-18*near,y+6-14*near);
    ctx.globalAlpha=alpha;
   }
   if(ms-junCast.land<490)splash(x+74,y-8,ms-junCast.land);
   const r=3+Math.floor((ms-junCast.land)%540/54);
   for(const side of [-1,1])rect(ctx,x+74+side*r-2,y-7,4,1,'#a1f6de');
  }
  if(stage==='flight')splash(x+74,y-8,ms-junCast.hook);
  filament(x+tx,y+ty,(x+tx+endX)/2,(y+ty+endY)/2+sag,endX,endY,'#fff6c8');
  filament(hx,hy,x+cx,y+cy,x+tx,y+ty,'',true);
  filament(hx,hy,x+cx,y+cy,x+tx,y+ty,'#ffcd5e');
  rect(ctx,x+tx-1,y+ty-1,3,3,'#803538');
  rect(ctx,x+tx,y+ty-1,1,1,'#fff7b1');
  if(behind)sprite('jun_'+pose,x,y);
  sprite('jun_fingers',hx,hy);
  if(stage==='bite'){
   // Only the tip remains above the water as the line goes taut.
   ctx.save();ctx.beginPath();ctx.rect(x+68,y-23,13,16);ctx.clip();
   sprite('jun_bob',endX,endY);
   ctx.restore();
   rect(ctx,x+71,y-8,7,1,'#ebffdb');
  }else if(!caught||unhook>0)sprite('jun_bob',endX,endY);
  if(caught){
   const fin=Math.floor((ms-junCast.hook)/(holding?115:70))%4;
   sprite('jun_catch_'+(fin===3?1:fin),x+u,y+v);
   if(holding)sprite('jun_fingers',x+u,y+v);
   if(!lowEffects&&ms>=4430&&ms<4770)sparkle(x+u+14,y+v-5);
  }
 }
 sprite('jun_weave',basketX,y);
}
