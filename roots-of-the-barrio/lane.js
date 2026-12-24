// Atlas coordinates are native world pixels. Round each foot position before camera scaling.
function sprite(key,x,y){
 const [u,v,w,h,ax,ay]=FRAMES[key];
 x=Math.round(x)-ax;y=Math.round(y)-ay;
 if(x+w<camera.x-1||y+h<camera.y-1||x>camera.x+vw/zoom+1||y>camera.y+vh/zoom+1)return;
 ctx.drawImage(atlas,u,v,w,h,x,y,w,h);
}
function icon(key){
 const [x,y]=FRAMES['icon_'+(key.startsWith('seed_')?'seed':key)];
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
 shadow(x,y,35,10);
 sprite(type+'Base',x,y);
 ctx.save();
 if(player.y<y&&player.y>y-96&&Math.abs(player.x-x)<53)ctx.globalAlpha=.32;
 sprite(type,x,y);
 ctx.restore();
}
function behindBamboo(b){
 return player.y<b.y&&b.y-player.y<58&&Math.abs(player.x-b.x)<20;
}
function drawBamboo(b){
 const {x,y}=b;
 shadow(x,y,14,5);
 if(s.gathered[b.id]){sprite('cutBase',x,y);return}
 // Keep the hands legible when cutting from the far side.
 const behind=behindBamboo(b);
 if(behind)ctx.globalAlpha=.48;
 sprite('bamboo',x,y);
 if(behind)ctx.globalAlpha=1;
}
function drawBridge(){sprite(s.bridge?'restored':amt('bamboo')>=3?'supplies':'broken',780,328)}
function drawWell(){shadow(445,290,20,6);sprite('well',445,290)}
function drawSign(x,y){sprite('sign',x,y)}
function drawFountain(){sprite('fountain',563,329)}
function drawFarmer(x,y){
 if(work?.kind==='cast'||work?.kind==='reel')return rodFarmer(x,y,work);
 if(work)return workingFarmer(x,y);
 const face=({0:'front',1:'east','-1':'west',2:'back'})[player.dir];
 const frame=player.walk?[0,1,0,2][Math.floor(elapsed*14)%4]:0;
 sprite('player_'+face+'_'+frame,x,y);
}
const lamps=[[473,307],[622,307],[472,366],[624,367]];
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
 if(s.donations>=3)for(const [x,y] of lamps)warmLight(x,y-29);
}
