'use strict';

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
function junLine({ms,pose,stage},tx,ty){
 const {land,bite,hook,grasp,release,inside}=junCast;
 const free=JUN_HANDS[pose][1];
 if(stage==='cast'&&ms>=690){
  const t=(ms-690)/(land-690);
  return [-25+99*t,-29+21*t-29*4*t*(1-t)];
 }
 if(stage==='wait'||stage==='bite'){
  const tug=Math.max(0,1-Math.abs(ms-2100)/110,1-Math.abs(ms-2690)/100);
  return [74,-8+Math.sin((ms-land)*.009)+3*tug+clamp((ms-bite)/65,0,1)*5];
 }
 if(stage==='flight'){
  const t=(ms-hook)/(grasp-hook),[hx,hy]=JUN_HANDS.take[1];
  return [74+(hx-74)*t,-8+(hy+8)*t-32*4*t*(1-t)];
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
 const {ms,stage,pose}=a,grip=JUN_HANDS[pose][0];
 const holding=stage==='held',caught=holding||stage==='flight'||stage==='drop';
 const basketX=x+20;
 shadow(basketX,y,10,3);
 sprite('jun_basket',basketX,y);
 const lid=stage==='rest'||ms<5200||ms>=6030?0:ms<5400||ms>=5910?1:2;
 sprite('jun_lid_'+lid,basketX,y);
 // Cast over the far shoulder. The cap masks the pole until it clears.
 const behind=stage==='cast'&&ms>=450&&ms<765;
 if(!behind)sprite('jun_'+pose,x,y);
 if(grip){
  const [tx,ty,cx,cy]=poleAt(stage==='rest'?0:ms);
  const [u,v]=junLine(a,tx,ty);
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
