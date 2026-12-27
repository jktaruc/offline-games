'use strict';
// Pixel frames shared by the arena, roster and journal. Four gait frames,
// a wind-up and a leap per animal. Build only the frames used in this session.
const hunterFrame=(()=>{
 const frames=new Map(),ink='#160e2a',gold='#ffbd45',eye='#ff3364',light='#ffefb7';
 // Belly shadow, fur, crest, moonlit edge, markings
 const coats=[
  ['#312052','#553482','#8f50c2','#e690ff','#ff659d'],
  ['#602541','#ac4342','#f27b38','#ffd466','#ffe1ad'],
  ['#251d4f','#414577','#538ccc','#9ceeff','#ffe9bc'],
  ['#113756','#086572','#18ac96','#90ffe4','#f4d052'],
  ['#42214d','#774577','#ae6c9a','#ffaded','#fff1bb'],
  ['#254146','#37705e','#81a84c','#cded77','#ffce55'],
  ['#211933','#382d4c','#704769','#de6784','#fff0dc'],
  ['#65204c','#b22f5a','#fa5643','#ffae62','#ffecca'],
  ['#362037','#703544','#bc6059','#ffa673','#ffdfa1'],
  ['#172d52','#365087','#389fb0','#75fff2','#ffe193']
 ];
 return function frame(i,f){
  const key=i*6+f;
  if(frames.has(key))return frames.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=52;canvas.height=42;
  const c=canvas.getContext('2d'),[dark,base,coat,rim,mark]=coats[i];
  const leap=f===5,ready=f===4,gait=[0,2,0,-2,-1,4][f],bob=[0,-1,0,1,3,-2][f];
  function box(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function oval(col,x,y,w,h){
   for(let j=-h;j<=h;j++){
    const r=Math.floor((w+.38)*Math.sqrt(1-(j/(h+.34))**2));
    box(col,x-r,y+j,2*r+1,1)
   }
  }
  // Fill a hard-edged triangle between a base and an offset tip.
  function tuft(col,x,y,width,dx,dy){
   for(let j=0;j<=Math.abs(dy);j++){
    const q=j/Math.abs(dy),w=Math.round(width*(1-q));
    box(col,Math.round(x+q*dx)-w,y+Math.sign(dy)*j,w*2+1,1)
   }
  }
  function glare(x,y){
   box(ink,x-2,y-2,8,6);box(eye,x-1,y,6,3);box(light,x+2,y,2,2);
   box(ink,x-3,y-2,4,3);box(ink,x,y-1,2,2);box(rim,x-3,y-3,4,1)
  }
  if(i===2||i===4){
   const owl=i===4,y=21+bob,wing=leap?3:[-16,-8,3,-8,-16][f];
   tuft(dark,24,y+4,6,-7,11);tuft(coat,23,y+7,3,-6,7);
   for(const dir of [-1,1]){
    c.save();c.translate(26,y);c.scale(dir,1);
    for(let k=3;k>=0;k--){
     const x=23-k*3,tip=wing+k*4;
     tuft(dark,8,6+k,5,x-8,tip-6-k||1);
     tuft(k%2?base:coat,8,4+k,5,x-8,tip-5-k||1)
    }
    for(let k=0;k<4;k++)oval(k===0?rim:coat,8+3*k,Math.round(wing*k/5),4-k%2,2);
    box(gold,3,11,4,4);box(light,6,14,2,2);c.restore()
   }
   oval(dark,26,y+4,9,10);oval(mark,27,y+6,7,7);
   for(let k=-1;k<2;k++){box(base,26+4*k,y+7,2,2);box(coat,25+4*k,y+10,2,1)}
   if(owl){
    for(const d of [-1,1])tuft(coat,26+7*d,y-8,4,5*d,-8);
    oval(base,26,y-4,12,10);oval(rim,26,y-6,10,7);
    for(const d of [-1,1]){
     oval(mark,26+5*d,y-3,6,7);oval(ink,26+5*d,y-4,5,5);oval(eye,26+5*d,y-4,3,3);
     box(light,25+5*d,y-6,2,3);tuft(dark,26+3*d,y-8,3,7*d,-3)
    }
    tuft(gold,26,y-2,2,0,5)
   }else{
    oval(base,30,y-4,10,9);oval(coat,31,y-6,9,6);
    oval(mark,31,y,8,5);tuft(dark,30,y-3,4,1,8);
    box(rim,29,y-12,7,2);glare(32,y-6);
    oval(gold,40,y-1,4,2);tuft(gold,43,y,1,-2,4);box(light,39,y-3,4,1)
   }
  }else if(i===3||i===5){
   const snake=i===3;
   // Coils rise into a neck. The goanna carries its weight low on four claws.
   if(!snake)for(const x of [16,30])for(const d of [-1,1]){
    const foot=x+d*(x===16?gait:-gait);
    oval(dark,foot,33,3,5);box(mark,foot-2,36,7,2);box(ink,foot+1,37,1,2)
   }
   for(let k=0;k<=28;k++){
    const w=Math.min(5,1+(k>>1)),neck=Math.max(0,k-19);
    const x=4+k+(snake?Math.round(5*Math.sin(k*.41+gait*.22)):0);
    const y=Math.round(30+Math.sin(k*.41+gait*.28)*3-(snake?neck*(leap?.6:1.85):neck*.92));
    oval(dark,x,y,w,w);oval(base,x,y-2,w,w-1);oval(k%5<2?mark:coat,x,y-4,2,1)
   }
   const y=(snake&&!leap?12:21)+bob;
   oval(base,33,y,9,7);oval(coat,37,y,9,5);oval(mark,38,y+4,9,3);
   box(ink,35,y+3,13,1);box(rim,30,y-7,9,2);glare(33,y-3);box(ink,43,y,2,2);
   if(f%2||ready){box(eye,45,y+4,5,1);box(eye,49,y+5,1,2)}
   if(snake)tuft(light,41,y+3,1,-1,4)
  }else{
   const fox=i===7,devil=i===6,ancient=i===9,dog=i===8;
   const y=24+bob,x=36+(leap?2:0)-(devil?2:0);
   for(let j=0;j<13;j++){
    const ty=y+Math.round(2*Math.sin(j*.45)-j*(fox?1.26:devil?.22:.78)+gait*j*.12);
    const w=fox?6:devil?2:4;
    oval(j>8?mark:base,16-j,ty,Math.min(w,14-j),w);box(j>8?light:coat,15-j,ty-w,3,2)
   }
   for(const dir of [-1,1])for(const fore of [false,true]){
    const step=fore?gait:-gait,foot=(fore?31:17)+dir*step+(leap?step:0);
    const ground=37-(dir*step>0?2:0)-(leap?4:0);
    oval(dir<0?dark:base,foot,ground-5,3,6);
    box(dir<0?dark:mark,foot-2,ground-2,6,3);box(ink,foot+1,ground,1,1)
   }
   oval(dark,24,y+1,14,devil?11:9);oval(base,24,y-1,14,8);oval(coat,23,y-4,12,4);
   box(rim,16,y-8,11,1);
   if(i===0||ancient)for(let k=0;k<3;k++)tuft(ancient?rim:mark,16+4*k,y-7,1,2,5-k);
   if(dog){oval(dark,21,y-3,6,5);box(mark,18,y-7,3,4)}
   oval(mark,32,y+1,6,8);tuft(mark,31,y+3,5,0,7);
   for(const dx of [-6,5]){
    if(devil){oval(coat,x+dx,y-13,5,5);oval(eye,x+dx,y-13,3,3)}
    else{
     const height=fox?11:ancient?10:8;
     tuft(base,x+dx,y-11,4,dx<0?-3:1,-height);
     tuft(dog?dark:mark,x+dx,y-11,2,dx<0?-2:1,3-height)
    }
   }
   if(ancient||i===0)for(let j=0;j<3;j++)tuft(j===1?rim:coat,x-7,y-7+j*4,3,-9,-6);
   oval(base,x,y-6,devil?11:9,9);oval(coat,x+1,y-8,8,6);box(rim,x-3,y-14,8,2);
   tuft(dark,x-5,y-4,5,-6,4);tuft(mark,x-4,y-1,4,-4,4);
   if(dog){oval(dark,x+5,y-9,4,4);oval(dark,x-7,y-8,4,7)}
   oval(mark,x+6,y-1,6,4);box(ink,x+9,y-4,4,3);
   box(ink,x+2,y,9,leap||ready||devil?4:2);box(light,x+4,y,2,3);
   if(leap||ready||devil)box(eye,x+6,y+2,4,2);
   glare(x+1,y-8);
   if(ancient){box(mark,x-4,y-10,2,6);box(mark,x-6,y-8,6,2)}
  }
  // One pixel of outline without antialiasing or a per-frame filter.
  const mask=c.getImageData(0,0,52,42).data;
  c.globalCompositeOperation='destination-over';
  for(let y=1;y<41;y++)for(let x=1;x<51;x++){
   const j=(y*52+x)*4+3;
   if(!mask[j]&&(mask[j-4]||mask[j+4]||mask[j-208]||mask[j+208]))box(ink,x,y,1,1)
  }
  frames.set(key,canvas);return canvas
 }
})();

function hunterWarning(e,x,y,arrows=false){
 const w=e.hunt.reach,h=e.r+6;
 ctx.save();ctx.translate(x,y);ctx.rotate(e.aim);
 if(!arrows){ctx.fillStyle='#c2174954';ctx.fillRect(0,-h,w,h*2);ctx.restore();return}
 ctx.fillStyle=e.warn<.25?'#fff1aa':'#ff817f';
 ctx.fillRect(0,-h,w,2);ctx.fillRect(0,h,w,2);
 for(let n=w-3;n>14;n-=26)for(let j=0;j<4;j++){
  ctx.fillRect(n-j*2,2*j,4,2);ctx.fillRect(n-j*2,-2*j-2,4,2)
 }
 ctx.restore()
}

function drawHunter(e,p,t,x,y){
 const i=hunterKinds.get(e.kind),h=e.hunt;
 const time=e.ice>0?0:t+e.id;
 const facing=e.warn>0||e.dash>0?Math.cos(e.aim):h.carrying?x-p.x:p.x-x;
 const frame=e.dash>0?5:e.warn>0?4:Math.floor(time*9)%4;
 const s=e.size/42;
 ctx.save();ctx.translate(x,y);ctx.scale(facing<0?-1:1,1);
 if(h.hidden){
  if(i===3){
   for(let j=0;j<2;j++){
    ctx.strokeStyle='#99ffeb';ctx.lineWidth=1.5;ctx.beginPath();
    ctx.ellipse(0,-3,10+j*6+3*Math.sin(time*9),3+j*2,0,0,TAU);ctx.stroke()
   }
  }else{
   ctx.fillStyle='#ffde85';ctx.fillRect(-5,-11,4,2);ctx.fillRect(4,-11,4,2)
  }
  ctx.globalAlpha*=.28
 }
 const lift=i===2||i===4?e.dash>0?0:e.warn>0?6:3+2*Math.sin(time*7):0;
 if(!fauna.draw(ctx,e,t,0,-lift,1))ctx.drawImage(hunterFrame(i,frame),Math.round(-26*s),Math.round(-38*s-lift),Math.round(52*s),Math.round(42*s));
 ctx.restore();
 if(e.elite){
  const top=y-Math.ceil(e.size)-8;
  ctx.fillStyle='#482042';ctx.fillRect(x-8,top-8,16,9);
  ctx.fillStyle='#ffd245';ctx.fillRect(x-7,top-3,14,3);
  for(let n=-1;n<=1;n++)ctx.fillRect(x+n*5-2,top-7+Math.abs(n),4,5);
  ctx.fillStyle='#fff6c1';ctx.fillRect(x-1,top-7,2,5)
 }else if(h.thief){
  const seedY=y-e.size-12;
  ellipse(x,seedY,5,6,'#5f293e');ellipse(x,seedY,3,4,h.carrying?'#ffdc59':'#ae763c');
  if(h.carrying)shine(x+3,seedY-2,4)
 }
}

function hunterPortrait(i){
 return '<canvas aria-hidden="true" width="52" height="42" data-hunter="'+i+'"></canvas>'
}
function paintHunters(root){
 for(const slot of root.querySelectorAll('[data-hunter]')){
  const i=Number(slot.dataset.hunter),c=slot.getContext('2d');
  fauna.draw(c,{kind:naturalRivals[i].key,id:i,size:33},0,26,37,1)
 }
}
function rivalBrief(i){
 return '<div class="huntPair">'+hunterPortrait(i)+'<span>Natural rival <b>'+naturalRivals[i].name+'</b></span></div>'
}
function rivalGuide(p){
 const cards=naturalRivals.map((v,i)=>{
  const log=p.rivalBook?.[v.key],run=p.run?.hero===i?p.run:null;
  const current=run?.wildRivals,regions=log?.regions|current?.regions;
  const faced=(log?.faced||0)+(current?.faced||0);
  const kills=(p.seen[v.key]||0)+(run?.seen[v.key]||0);
  const alphas=(log?.alphas||0)+(current?.alphas||0);
  const where=biomes.filter((_,n)=>regions&(1<<n)).map(b=>b.name);
  return '<article class="huntCard"><div class="huntPair">'+hunterPortrait(i)+
   '<div><small>'+guardianName(i)+'’s rival</small><h3>'+v.name+'</h3><small>'+v.home+'</small></div></div>'+
   '<p>'+v.tell+'</p><p><b>Counter</b> · '+v.counter+'</p><div class="huntRecord">'+
   (faced?faced+' faced · '+kills+' defeated · '+alphas+' alphas down<small>'+where.join(' · ')+'</small>':'No sightings yet')+
   '</div></article>'
 }).join('');
 return '<h3>Natural Rivals</h3><p class="atlasintro">From wave two, your guardian draws a particular shadow out of the bush. Step across the arrows to dodge its rush. Crowned alphas rally nearby rivals. Seed thieves drop their loot when defeated or after three seconds.</p><div class="huntGrid">'+cards+'</div>'
}
