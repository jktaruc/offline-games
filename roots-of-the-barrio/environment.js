// Visual time only. Never count drops, insects or tree poses in a save.
const air={ms:0,rain:0};
function advanceAir(ms){
 air.ms+=ms;
 const step=ms/1400;
 air.rain=s.weather==='rain'?Math.min(1,air.rain+step):Math.max(0,air.rain-step);
}
function inView(x,y,r){
 return x+r>=camera.x&&y+r>=camera.y&&x-r<=camera.x+vw/zoom&&y-r<=camera.y+vh/zoom;
}
// A gust crosses the bank before the trees behind it. Stronger lean in rain.
function sway(x,y){
 const t=air.ms-5*x-2*y;
 return Math.round((1.25+.35*air.rain)*Math.sin(t*.00185)+.42*Math.sin(t*.0047)+.24*air.rain);
}
const shallows=[[806,191],[765,284],[799,387],[788,526],[818,553],[778,623],[795,730]];
const puddles=[[136,309],[237,329],[381,336],[455,324],[517,297],[661,325],[536,549],[293,492]];
const streamX=y=>792+12*Math.sin(y*.015);
const fallMs=160,ringMs=64;
// Impact and splash share a pivot. At 160 ms the last streak is replaced
// by the crown. A long frame seeks straight to the current ring.
function drawDrop(x,y,age){
 if(age<fallMs){
  const h=(fallMs-age)*.30;
  sprite('drizzle2',x-h/3,y-h);
 }else if(age<fallMs+8*ringMs){
  sprite('rainRing'+Math.floor((age-fallMs)/ringMs),x,y);
 }
}
function drawWater(){
 const t=air.ms;
 if(air.rain>0){
  ctx.globalAlpha=air.rain;
  for(const [x,y] of puddles){
   if(!inView(x,y,54))continue;
   sprite('puddle',x,y);
   drawDrop(x,y,(t+x*21)%1490);
  }
  ctx.globalAlpha=1;
 }
 if(camera.x>875||camera.x+vw/zoom<710)return;
 for(let i=0;i<38;i+=lowEffects?2:1){
  const age=(t+i*677)%2100;
  const y=129+i*17+age*.009;
  if(age>=1500||!inView(792,y,46))continue;
  const x=streamX(y)+(i*17%35)-17;
  sprite('riffle'+Math.floor(age/250),x,y);
 }
 if(air.rain>0){
  ctx.globalAlpha=air.rain;
  for(let i=0;i<42;i++){
   const y=143+i*15;
   if(!inView(792,y,56)||Math.abs(y-328)<18)continue;
   const period=900+i%5*83,clock=t+i*337;
   const x=streamX(y)+((i*17+Math.floor(clock/period)*13)%33)-16;
   drawDrop(x,y,clock%period);
  }
  ctx.globalAlpha=1;
 }
 for(const [x,y] of shallows)sprite('pads'+(Math.floor((t+x*16)/510)%4),x,y);
 for(const [x,y] of BANKS){
  if(inView(x,y,28))sprite('rush'+sway(x,y),x,y);
 }
}

// Each habitat has its own small flight paths. Over open water the
// reflection follows the same pulse as the insect, just downstream.
const habitats=[[793,394],[838,447],[804,516],[762,553],[866,378],[800,252],
 [892,321],[850,260],[980,358],[1015,277],[894,224],[912,434],[782,660],
 [853,606],[786,730],[733,212],[343,282],[199,362],[390,443],[166,477],
 [428,211],[627,358],[102,308],[616,610],[496,424],[284,533]];
function drawFireflies(){
 if(s.time<=1040)return;
 const opacity=ctx.globalAlpha;
 ctx.globalAlpha=clamp((s.time-1040)/45,0,1)*(1-air.rain*.72);
 for(let i=0;i<habitats.length;i++){
  const [u,v]=habitats[i];
  if(!inView(u,v,48))continue;
  for(let j=0;j<(lowEffects?2:3);j++){
   const seed=i*17+j*4,phase=air.ms*.001;
   const a=phase*(.54+.06*(seed%5))+seed;
   const x=u+Math.sin(a)*23+Math.cos(a*2.3)*5;
   const y=v+Math.cos(a*1.34)*12+Math.sin(a*3.8)*3;
   const pulse=Math.round(1.5+2.5*Math.sin(seed*2+phase*(2.35+seed%4*.25)));
   if(pulse<0||Math.abs(player.x-x)<12&&Math.abs(player.y-16-y)<17)continue;
   if(Math.abs(streamX(y+12)-x)<23)sprite('gleam'+pulse,x,y+12);
   sprite('alitaptap'+pulse,x,y);
  }
 }
 ctx.globalAlpha=opacity;
}
function drawWeather(){
 if(air.rain>0){
  // A cool wash sits below fireflies and feedback. Anchor each curtain
  // to world cells so changing direction or rotating cannot drag the rain.
  ctx.globalAlpha=air.rain;
  ctx.fillStyle='#274e803d';
  ctx.fillRect(camera.x-1,camera.y-1,vw/zoom+2,vh/zoom+2);
  const size=lowEffects?45:34;
  const right=camera.x+vw/zoom,bottom=camera.y+vh/zoom;
  for(let row=Math.floor(camera.y/size)-1;row*size<bottom;row++){
   for(let col=Math.floor(camera.x/size)-1;col*size<right;col++){
    const seed=((col+42)*73856093^(row+39)*19349663)>>>0;
    const h=(air.ms*(.23+(seed>>>10)%5*.018)+(seed>>>5))%size;
    const x=col*size+seed%size+h/3,y=row*size+h;
    if(Math.abs(x-seedPorch.x)<37&&y>seedPorch.y-43&&y<=seedPorch.y+8)continue;
    if(x>457&&x<518&&y>238&&y<=291)continue;
    if(x>666&&x<722&&y>238&&y<=291)continue;
    if(x>402&&x<461&&y>475&&y<518)continue;
    if(x>568&&x<634&&y>342&&y<=390)continue;
    if(x>silong.x-49&&x<silong.x+35&&y>silong.y-40&&y<=silong.y+10)continue;
    sprite('drizzle'+(seed%3),x,y);
   }
  }
  ctx.globalAlpha=1;
 }
 drawFireflies();
}
