'use strict';

// The garden owns the shared stroke clock. A cast stays active after its
// float lands, until a reel, a walk away or an interruption.
Object.assign(strokes,{
 cut: {energy:5,minutes:12,contact:240,end:585,poses:[55,110,160,205,240,310,425,520]},
 cast:{energy:0,minutes:0,contact:500,end:Infinity},
 reel:{energy:8,minutes:25,contact:190,end:750}
});
const landing={x:792,y:495};
const riverReach=28;
const readyToReel=()=>work?.kind==='cast'&&work.hit;
const onLine=p=>dist(p,landing)<18||dist(p,work.target)<18;
const inZone=pos=>pos>=35&&pos<=62;
const riverSpot=t=>t?.type==='bamboo'||t?.type==='fish';
const rightTool=t=>selected==='hand'||(t.type==='fish'&&selected==='rod');
function fieldHint(t){
 if(!rightTool(t))return t.type==='fish'?'Select Rod or Hand to fish':'Select Hand to gather bamboo';
 return t.type==='fish'?items[fishRun()].name+' · Cast · 8 energy':'Bamboo · Gather · 5 energy';
}
function fieldStart(t){
 if(work||uiOpen||!riverSpot(t)||dist(player,t)>riverReach||s.gathered[t.id])return;
 if(!rightTool(t)){notify(fieldHint(t));return}
 const fish=t.type==='fish',energy=fish?strokes.reel.energy:strokes.cut.energy;
 if(s.energy<energy){notify('You need '+energy+' energy. Rest at home or eat a meal.');return}
 const dx=t.x-player.x,dy=t.y-player.y;
 player.dir=fish?1:Math.abs(dx)>Math.abs(dy)?Math.sign(dx):dy<0?2:0;
 player.walk=false;
 if(!saveWarning)$('toast').classList.remove('show');
 focusPlot=null;feedback=null;pending=null;path=[];
 work={kind:fish?'cast':'cut',target:t,tool:selected,start:performance.now(),ms:0,
  hit:false,dir:player.dir,mirror:!fish&&dx<0,pos:0,species:fish?fishRun():null};
}
function reel(pos){
 if(!readyToReel()||uiOpen)return;
 // Use the visible marker sampled on press, not the later release frame.
 work={...work,kind:'reel',start:performance.now(),ms:0,hit:false,caught:inZone(pos)};
 showMeter(false);
}
function showMeter(visible){
 const meter=$('fishMeter');
 if(!visible){meter.hidden=true;return}
 if(meter.hidden)meter.hidden=false;
 const pos=pressedAction?.cast===work?pressedAction.pos:work.pos;
 $('needle').style.left=pos+'%';
 const bite=inZone(pos);
 meter.classList.toggle('bite',bite);
 const cue=bite?'Reel now!':'Reel in the green';
 if($('biteCue').textContent!==cue)$('biteCue').textContent=cue;
}
function advanceField(a,spec){
 if(!a.hit&&(dist(player,a.target)>riverReach||selected!==a.tool||!rightTool(a.target)||
    s.gathered[a.target.id]||s.energy<(a.kind==='cast'?strokes.reel.energy:spec.energy))){
  stopWork();return;
 }
 if(a.ms+1e-6<spec.contact)return;
 if(a.kind==='cast'){
  a.hit=true;
  // The green zone is constant. Hito hesitate, dalag turn faster.
  const age=a.ms-spec.contact;
  const angle=a.species==='hito'?Math.max(0,age-180)*.003:a.species==='dalag'?age*.0042:age*.0035;
  a.pos=(1-Math.cos(angle))*50;
  showMeter(true);
  return;
 }
 if(!a.hit){
  a.hit=true;
  const cut=a.kind==='cut';
  if(cut){s.gathered[a.target.id]=true;pickUp('bamboo')}
  else if(a.caught){pickUp(a.species);s.fishCaught++}
  // Publish the reward and the cost in one save, even for a missed hook.
  tick(spec.minutes,spec.energy);
  const ms=Math.max(0,a.ms-spec.contact);
  feedback=ms>=820?null:{...a,origin:{x:player.x,y:player.y},start:a.start+spec.contact,ms};
  $('gardenResult').textContent=cut?'Gathered bamboo.':a.caught?'Caught '+items[a.species].name+'.':'It got away. Try another cast.';
 }
 if(a.ms>=spec.end)work=null;
}
function fieldPrompt(t){
 if(!work){
  const fish=t.type==='fish';
  let label=fish?'Cast':'Gather',hint=fieldHint(t);
  if(!rightTool(t))label=fish?'Use Rod':'Use Hand';
  if(pressedAction&&dist(player,t)>riverReach){label='Too far';hint='Move closer'}
  else if(pending===t)label='Walking';
  return [label,fish?'rod':'hand',hint];
 }
 if(work.kind==='cut')return ['Cutting','bamboo','Gathering bamboo'];
 if(work.kind==='reel')return ['Pulling','rod',work.hit?(work.caught?items[work.species].name+'!':'It got away'):'Pulling the line'];
 return work.hit?['Reel!','rod','']:['Casting','rod','Casting for tilapia'];
}

// All tool and water effects are native world pixels. Connect integer samples
// along a quadratic curve so even a one-pixel line remains unbroken.
function filament(x,y,cx,cy,u,v,color,rod=false){
 const steps=Math.ceil(2*Math.max(Math.abs(cx-x),Math.abs(cy-y),Math.abs(u-cx),Math.abs(v-cy),1));
 for(let i=0;i<=steps;i++){
  const t=i/steps,h=1-t;
  const px=Math.round(h*h*x+2*h*t*cx+t*t*u),py=Math.round(h*h*y+2*h*t*cy+t*t*v);
  if(rod){
   const width=t<.55?3:2;
   ctx.fillStyle='#432c36';ctx.fillRect(px-1,py-1,width,width);
  }else{
   ctx.fillStyle=color;ctx.fillRect(px,py,1,1);
  }
 }
}
function splash(x,y,ms){
 if(ms<0||ms>490)return;
 const f=ms/490;
 for(let i=0;i<24;i++){
  const r=i*Math.PI/12;
  if(i%5===0||f>.65&&i%2===0)continue;
  rect(ctx,x+Math.cos(r)*(3+f*13),y+Math.sin(r)*(1+f*5),2,1,f<.58?'#efffdd':'#8ae8dc');
 }
 for(let i=0;i<10;i++){
  const k=(ms-i*6)/(186+(i%4)*36);
  if(k<0||k>=1)continue;
  const dx=(i%2?-1:1)*(3+i%4*3)*k;
  const dy=-(6+i%3*5)*4*k*(1-k);
  rect(ctx,x+dx,y+dy,2,3,'#27a9c3');
  rect(ctx,x+dx,y+dy-1,2,2,'#e8fffd');
 }
}
// Coordinates are offsets from the hands. Columns are key time, pose,
// tip x/y and bow x/y. The arm keys lead the flexible tip on each snap.
const castKeys=[
 [0,0,26,-13,12,-10],[65,1,20,-24,10,-16],[126,2,-4,-32,-7,-16],
 [186,3,-24,-22,-11,-15],[228,4,-9,-29,4,-18],[279,5,24,-18,18,-6],
 [335,6,32,-5,17,-1],[430,7,29,-13,16,-9],[500,7,29,-11,16,-9]
];
const reelKeys=[
 [0,8,29,-11,16,-9],[75,9,28,-7,12,-15],[151,10,24,-13,4,-19],
 [190,10,15,-24,-2,-19],[250,11,4,-32,-3,-16],[337,12,7,-31,0,-18],
 [424,11,10,-30,4,-17],[510,13,13,-27,9,-17],[630,12,14,-26,9,-16],[750,0,22,-19,9,-12]
];
function rodFarmer(x,y,a){
 const casting=a.kind==='cast',keys=casting?castKeys:reelKeys;
 let i=0;
 while(i<keys.length-1&&keys[i+1][0]<=a.ms)i++;
 const key=keys[i],next=keys[i+1]||key;
 const f=key===next?0:(a.ms-key[0])/(next[0]-key[0]);
 const at=n=>key[n]+(next[n]-key[n])*f;
 const pose=key[1],grip=ROD_GRIPS[pose],hx=x+grip[0],hy=y+grip[1];
 const afloat=a.ms-strokes.cast.contact;
 const bend=casting&&a.hit?Math.sin(afloat*.007)*1.4:0;
 const tx=hx+at(2),ty=hy+at(3)+bend,cx=hx+at(4),cy=hy+at(5);
 let u=landing.x,v=landing.y;
 if(casting){
  if(a.ms<230){u=tx+4;v=ty+11}
  else if(!a.hit){
   const t=(a.ms-230)/(strokes.cast.contact-230);
   u=x+5+(landing.x-x-5)*t;
   v=y-33+(landing.y-y+33)*t-22*Math.sin(Math.PI*t);
  }else{
   v+=Math.sin(a.ms*.009)+(inZone(pressedAction?.cast===a?pressedAction.pos:a.pos)?3:0);
   splash(u,landing.y,afloat<490?afloat:(afloat-490)%1050);
  }
 }else if(a.hit){
  const flight=catchPoint(feedback);
  u=flight.x;v=flight.y;
 }
 const sag=casting?(a.hit?6:3):0;
 if(casting&&!a.hit)filament(tx,ty+1,(tx+u)/2,(ty+v)/2+sag+1,u,v+1,'#456769');
 // The rod passes in front of the brim on the backswing.
 const raised=tx<hx+9;
 if(raised)sprite('rod_east_'+pose,x,y);
 filament(tx,ty,(tx+u)/2,(ty+v)/2+sag,u,v,'#f4ffe1');
 filament(hx,hy,cx,cy,tx,ty,'',true);
 filament(hx,hy,cx,cy,tx,ty,'#ffcb61');
 rect(ctx,tx-1,ty-1,3,3,'#bd3c33');rect(ctx,tx,ty-1,1,1,'#fff6b9');
 if(!raised)sprite('rod_east_'+pose,x,y);
 else rect(ctx,hx-1,hy-1,3,2,'#ffce83');
 if(!a.hit||casting)sprite('float',u,v);
}
function catchPoint(a){
 const t=clamp(a.ms/320,0,1),x=a.origin.x,y=a.origin.y;
 return {x:landing.x+(x+15-landing.x)*t,y:landing.y+(y-21-landing.y)*t-26*Math.sin(Math.PI*t)};
}
function fieldEffects(a){
 const t=a.ms,x=a.origin.x,y=a.origin.y;
 ctx.save();ctx.globalAlpha=clamp((820-t)/160,0,1);
 if(a.kind==='cut'){
  const f=clamp(t/315,0,1),b=a.target;
  for(let i=0;i<13;i++){
   const h=clamp((t-i*5)/(230+32*(i%5)),0,1);
   if(h<=0||h>=1)continue;
   const u=b.x+Math.cos(i*2.4)*(6+17*h),v=b.y-5-(i%3)*7-52*h*(1-h)+h*8;
   const chip=i%3===0;
   rect(ctx,u,v,4,2,chip?'#ffdf87':'#206338');
   rect(ctx,u+(i%2?-1:2),v-1,3,2,chip?'#fffcb0':'#c4e643');
  }
  // Carry the pickup outside the brim, even on a head-on cut.
  if(t<transferTime(a)){
   const lift=Math.sin(Math.PI*f),side=b.x<x?-1:1;
   const u=b.x+(x-b.x)*f+side*(Math.abs(x-b.x)<13?17:4)*lift;
   const p=intoHands(a,u,b.y-13+(y-b.y-25)*f-12*lift);
   sprite('bundle',p.x,p.y);
  }
 }else{
  splash(landing.x,landing.y,t);
  const u=catchPoint(a);
  if(a.caught&&t<transferTime(a)){
   const p=intoHands(a,u.x-7,u.y);
   sprite(a.species!=='fish'?'icon_'+a.species:'tilapia_'+(Math.floor(t/75)%2),p.x+7,p.y);
   if(t>270){sparkle(p.x-3,p.y-8);sparkle(p.x+8,p.y+4)}
  }else if(!a.caught&&t<560)sprite('float',u.x,u.y);
 }
 if(t>=330){
  const text=a.kind==='cut'?'+1 Bamboo':a.caught?'+1 '+items[a.species].name:'Got away';
  const xx=a.kind==='cut'?x:x+35;
  const yy=Math.min(y,player.y)-41-Math.round(t/100);
  ctx.font='bold 9px system-ui';ctx.textAlign='center';
  const w=Math.ceil(ctx.measureText(text).width/2)+5;
  rect(ctx,xx-w,yy-10,2*w,14,'#203933');
  rect(ctx,xx-w+1,yy-9,2*w-2,12,a.kind==='cut'?'#376443':'#164b63');
  ctx.fillStyle='#fff7c6';ctx.fillText(text,xx,yy);
 }
 ctx.restore();
}
