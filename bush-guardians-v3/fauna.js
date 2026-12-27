'use strict';
// Feet in model space stay at zero through the gait and the anticipation.
const fauna=(()=>{
 const {cell,blit,ink,ivory,bronze,steel,flame,ruby,shade,jade,bark,honey,moon,ramp}=BushArt;
 const violet=ramp('15112c 271942 39244f 543672 80479e aa65bd ed84e9 ffe6f5');
 function hound(g,{kind,f,ready,rush,phase}){
  const {ball,line,box,tube,poly,eye}=g,p=({dingoPack:honey,feralPack:steel,phantomFox:rust,rivalDevil:midnight,ancientDingo:jade})[kind]||violet;
  const ancient=kind==='ancientDingo',devil=kind==='rivalDevil',fox=kind==='phantomFox';
  const stride=rush?7:ready?0:Math.round(4*Math.sin(phase));
  const y=-21+(ready?5:rush?-3:Math.round(2*Math.cos(phase*2)));
  const x=(rush?21:17)-(devil?5:0);
  if(fox){
   tube(p,15,-10,y,-26,y-5,-33,y-18+stride*.45);
   tube(steel,9,-34,y-18+stride*.45,-38,y-25+stride*.45)
  }
  tube(p,8,-11,y,-25,y+2,-32,y-7+stride*.45,-35,y-12+stride*.45);
  poly(p[5],-31,y-8,-42,y-17,-31,y-13,-21,y+2);
  for(const d of [-1,1])for(const a of [-1,1]){
   const n=d*12+(rush?d*stride:a*d*stride),k=-3-(a>0?2:0)-Math.max(0,a*d*stride);
   tube(d*a>0?p:shade,5,d*12,y+2,n-2,y+10,n,k);ball(p,n+1,k,4,2);box(p[6],n+2,k-1,3,1)
  }
  ball(p,0,y,20,devil?13:9,1);ball(p,10,y-3,10,12,1);
  for(let i=-1;i<=1;i++){
   const m=i*6-6;
   poly(p[6],m,y-8,m+3,y-8,m+6,y-2,m+3,y-4,m+2,y+1)
  }
  const top=y-10+(ready?4:0);
  for(let j=0;j<3;j++)poly(p[4+j%2],x-6,top+j*4,x-17,top-7+j*4,x-14,top+j*4,x-9,top+4+j*4);
  for(let d of [-1,1]){
   if(devil){ball(ruby,x+d*7,top-8,6,7);continue}
   if(kind==='feralPack'){tube(p,6,x+d*7,top-6,x+d*14,top);continue}
   poly(ink,x+d*5-5,top-2,x+d*10,top-17,x+d*5+6,top-2);
   poly(p[5],x+d*5-4,top-2,x+d*10,top-14,x+d*5+4,top-2);
   line(p[1],2,x+d*8,top-9,x+d*6,top-4)
  }
  ball(p,x,top,12,10,1);ball(p[3],x+8,top+4,10,4);
  poly(p[6],x-6,top+4,x+3,top+2,x+16,top+4,x+9,top+8,x-2,top+7);
  ball(ink,x+16,top+2,3,2);line(ink,2,x+5,top+6,x+15,top+6);
  eye(x+5,top-2,4,'#ff204f');line(ink,2,x-2,top-7,x+5,top-4);
  if(ancient){
   line(moon[6],3,-6,top-7,-2,top+4,4,top+13);g.gem(moon,x-3,top-6,3);
   for(let j=0;j<3;j++)poly(jade[6],-9-j*5,y+2,-25-j*5,y-18,-15-j*4,y-6)
  }
  if(devil){line(ivory,3,-5,y-3,6,y+7,12,y+4);line(ivory,2,x+13,top+6,x+13,top+10)}
  if(kind==='feralPack')line(bronze[5],4,x-10,top+5,x-2,top+12);
  if(kind==='dingoPack')line(ivory,3,-32,y-8+stride*.45,-36,y-13+stride*.45);
  box(ivory,x+9,top+6,2,3);box(p[7],x-8,top+2,5,1)
 }
 const wood=ramp('1e102a 32152e 4e233d 70384a 974f53 b87860 e0a66b f9de8b');
 function king(g,{f,phase,stage,ready,rush}){
  const {ball,line,box,tube,poly,gem}=g;
  const beat=Math.round(2*Math.sin(phase)),p=stage===3?flame:stage===2?ruby:shade;
  const y=-68+beat+(ready?6:0);
  for(const d of [-1,1]){
   const reach=ready?-16:rush?6:beat*d;
   // Branches and bronze leaf litter, staggered to break bilateral symmetry.
   tube(wood,12,0,y+4,d*26,y-11,d*49,y-22,d*60,y-43);
   for(let i=0;i<5;i++){
    const x=d*(15+i*11),v=y-21-i*3+(i%2?5:0)+d*2;
    tube(wood,5,x,v+11,x-4*d,v-10,x+d*6,v-20);
    for(let j=0;j<4;j++){
     const dx=x+(j%2?6:-6),dy=v-8-(j>>1)*8;
     ball(jade,dx,dy,11,8,2);line(jade[5],1,dx-8,dy-3,dx-4,dy-6,dx+2,dy-6);
     poly(j%2?jade[4]:jade[6],dx-4,dy+3,dx+6,dy,dx+3+d*beat,dy+11)
    }
    box(bronze[6],x+2,v,3,2);
   }
   for(let i=0;i<4;i++){
    const dx=d*(10+i*9),v=-3-i*4;
    tube(wood,10,d*10,y+26,dx-4*d,v-7,dx+7*d,v);
    line(wood[5],2,d*10,y+23,dx-5*d,v-10,dx+8*d,v-3)
   }
   const hand=d*56,h=y+35+reach;
   tube(wood,24,d*18,y+11,d*43,y+12+reach*.45,hand,h-2);
   ball(wood,hand,h,14,16,2);gem(p,hand,h-3,7);
   for(let k=-1;k<=1;k++){
    const x=hand+k*8;
    tube(wood,5,x,h+9,x+d*3,h+16,x-d*2,h+22-k*3);
    line(bronze[6],2,x+d*3,h+16,x-d*2,h+22-k*3)
   }
  }
  ball(wood,0,y+18,29,36,2);
  for(let d of [-1,1])for(let i=0;i<3;i++){
   let x=d*(13+6*i);
   tube(wood,6,x+d*6,y-14,x,y+9,x-d*8,y+22,x,y+46)
  }
  poly(ink,-20,y-12,20,y-12,18,y+9,0,y+24,-18,y+9);
  for(let d of [-1,1]){
   poly(p[5],d*20,y-5,d*4,y+1,d*7,y+8,d*16,y+4);
   line(ivory,3,d*7,y+3,d*15,y);
   tube(wood,6,d*2,y-4,d*18,y-10,d*26,y-20);
   for(let i=0;i<3;i++)line(p[5],2,d*(13+i*4),y+6,d*(9+i*4),y+14,d*(12+i*3),y+19);
   for(let j=0;j<2;j++)poly(bronze[4],d*(6+j*10),y-13,d*(12+j*12),y-34+j*6,d*(18+j*7),y-15)
  }
  poly(bronze[5],-9,y-12,0,y-42,9,y-12);
  line(ivory,2,0,y-40,-6,y-16);gem(p,0,y-18,7);gem(p,0,y+30,9+beat);
  for(let j=-2;j<=2;j++)line(wood[5],2,j*4,y+13,j*4,y+20-Math.abs(j)*2)
 }
 const mint=ramp('0b1728 102a38 12434b 115e67 17857d 42b699 8df3ac dfffc7');
 const midnight=ramp('110e21 17122b 211d38 342947 564769 85669a bda3ce f3e3ee');
 const rust=ramp('201124 371433 681d40 982e37 be4633 dd713d f7bd6d ffeeba');
 function raptor(g,s){
  const {kind,phase,ready,rush}=s,{line,poly,ball,eye,gem}=g;
  const owl=kind==='shadowOwl'||kind==='owl',falcon=kind==='peregrine',bat=kind==='bat',moth=kind==='moth';
  const p=falcon?steel:moth?shade:owl?midnight:violet;
  const y=-25+Math.round(3*Math.sin(phase))+(ready?5:0);
  for(let d of [-1,1]){
   const v=rush?-6:ready?-26:Math.round(14*Math.sin(phase))-5;
   if(moth){
    ball(shade,19*d,y-5+v*.4,13,16,1);ball(violet,14*d,y+10+v*.2,10,8);
    gem(moon,d*22,y-6+v*.4,5);line(mint[6],2,0,y-10,d*9,y-22,d*13,y-23)
   }else for(let k=0;k<6;k++){
    const a=d*(42-k*4-(owl?6:0)),b=y+v+3*k;
    poly(ink,0,y-8,a,b,a-d*5,b+7,0,y+11);
    poly(p[3+k%3],0,y-7,a-d,b+1,a-d*5,b+5,0,y+10);
    line(bat?ruby[4]:p[6],2,d*8,y-2+k,a-d*3,b+2);
    if(bat)poly(p[2],a,b+1,a-d*6,b+4,a-d*4,b+7)
   }
   line(bronze[6],2,d*4,y+9,d*8,y+18,d*5,y+18)
  }
  ball(p,0,y+3,moth?6:12,13);ball(owl?bronze:steel,1,y+6,moth?4:8,8);
  if(owl)gem(kind==='owl'?mint:shade,1,y+10,4);
  const x=falcon?7:0;
  if(!moth)for(let d of [-1,1])poly(p[3],x+d*3,y-11,x+d*14,y-(bat?27:21),x+d*12,y-8);
  ball(p,x,y-7,owl?14:10,owl?12:9);
  for(let d of [-1,1]){
   if(owl)ball(p[5],x+d*6,y-6,6,7);
   eye(x+d*(owl?6:5),y-6,owl?4:3,kind==='owl'?'#7bff9c':'#ff3455');
   line(ink,2,x+d*2,y-9,x+d*9,y-13)
  }
  if(falcon||owl)poly(bronze[6],x-3,y-6,x+5,y-6,x+(owl?0:11),y-1,x+2,y+2);
  if(bat)for(let d of [-1,1])line(ivory,2,d*3,y-1,d*3,y+3)
 }
 function crawler(g,s){
  const {line,poly,ball,tube,eye,gem}=g,{kind,phase,rush,ready}=s;
  const frog=kind==='frog',ant=kind==='ant',thorn=kind==='thorn',beetle=kind==='beetle';
  const p=ant?rust:frog?mint:thorn?violet:bronze,y=-17+(ready?4:Math.round(Math.cos(2*phase)*2));
  if(frog){
   for(let d of [-1,1]){
    tube(p,10,d*9,y+3,d*20,y,d*16,-4);
    line(mint[6],2,d*24,-3,d*12,-3);
    ball(p,d*11,y-10,7,9);eye(d*11,y-11,5,'#fca328')
   }
   ball(p,0,y,19,12,2);ball(mint[6],0,y+4,12,6);line(ink,2,-14,y,-3,y+2,13,y)
  }else{
   for(let d of [-1,1])for(let j=-1;j<=1;j++){
    let a=d*20+j*7,b=Math.sin(phase+j*2)*4;
    tube(p,4,d*10,y,a,y-2,a+d*(rush?12:7)+b,-6+b*.4)
   }
   if(ant){
    ball(rust,-17,y-4,12,13);line(flame[6],3,-21,y-15,-23,y+3);
    ball(rust,0,y,10,7);ball(flame,15,y-2,12,10,1);
    for(let d of [-1,1])line(bronze[6],2,17,y-7,22,y-19,22+d*7,y-24);
    eye(17,y-3,4,'#f2294a');line(ink,3,22,y,31,y+4,32,y)
   }else{
    if(thorn)for(let i=-4;i<=4;i++){
     const x=i*8,z=y-33+Math.abs(i)*5+(ready?-6:0);
     poly(p[4],i*4-6,y,x,z,i*4+6,y);line(ruby[6],2,x,z,i*4,y-10)
    }
    ball(p,0,y-4,21,16,2);
    if(beetle){
     line(bark[2],3,0,y-19,0,y-5);line(bronze[6],2,-16,y-12,-9,y-17,-4,y-17);
     if(s.shell)gem(flame,0,y-10,5)
    }
    ball(midnight,4,y+4,13,8);
    for(let d of [-1,1]){
     eye(4+d*6,y+3,3,'#fa3470');
     line(ivory,2,4+d*9,y+9,4+d*6,y+14,4+d*4,y+11)
    }
   }
  }
 }
 function spirit(g,s){
  const {ball,poly,eye,line}=g;
  const y=-25+Math.sin(s.phase)*4;
  for(let j=-2;j<=2;j++){
   const x=j*6;
   poly(violet[3+j%2],x-6,y,x+4,y,x+6*Math.sin(s.phase+j),y+21-Math.abs(x)*.5)
  }
  ball(violet,0,y-3,16,14,1);ball(midnight,3,y-1,13,9);
  for(let d of [-1,1]){
   poly(shade[4],d*7,y-14,d*15,y-25+2*Math.sin(s.phase),d*14,y-9);
   eye(3+d*6,y-2,3,'#ff2755');line(violet[6],2,3+d*4,y-6,3+d*11,y-10)
  }
 }
 function reptile(g,s){
  const {line,ball,tube,poly,eye}=g,{kind,phase,ready,rush}=s;
  const snake=kind==='waterPython',p=snake?mint:kind==='giantGoanna'?bronze:jade;
  const y=ready?-11:rush?-15:-18+Math.sin(phase)*2;
  if(snake){
   ball(p,-6,-9,24,8,2);ball(ink,-5,-10,16,3);
   tube(p,10,-15,-6,-22,-17,4,-19,-5,y-13,13,y-18);
   for(let j=-2;j<=2;j++)line(honey[6],2,j*6-6,-7,j*6-8,-3)
  }else{
   tube(p,8,-5,y,-21,y+4,-34,y-3+3*Math.sin(phase),-41,y-9);
   for(let d of [-1,1])for(let k of [-1,1]){
    let x=k*13+d*k*Math.sin(phase)*6;
    tube(p,5,k*12,y,x-4,y+6,x,-5+d*2);line(ivory,2,x,-5+d*2,x+5,-5+d*2)
   }
   ball(p,0,y,21,10,2);
   for(let j=-3;j<=2;j++)poly(p[6],j*5,y-5,j*5-4,y-15,j*5+5,y-5)
  }
  const v=y-(snake?18:4);
  ball(p,16,v,13,9,1);ball(p,28,v+3,10,5);
  line(ink,2,17,v+5,37,v+5);eye(17,v-2,4,'#ef2d40');
  for(let j=0;j<4;j++)poly(ivory,20+j*4,v+5,23+j*4,v+5,21+j*4,v+9);
  if(snake)line(ruby[5],1,34,v+5,42,v+6,44,v+3)
 }
 function giant(g,s){
  const {tube,ball,gem,line,poly,eye}=g,{kind,phase,ready,rush,stage}=s;
  const mammal=kind==='shade',fire=kind==='scorpion',p=mammal?midnight:fire?rust:jade;
  const glow=stage===3?flame:stage===2?ruby:fire?flame:mammal?shade:moon;
  const bob=Math.round(Math.sin(phase)*3),y=(mammal?-59:-46)+bob+(ready?9:0),grit=2;
  if(!mammal){
   tube(p,18,-28,y,-58,y+9,-75,y,-80,y-23+bob*3);
   for(let j=0;j<4;j++)line(glow[5],3,-39-j*8,y-3,-43-j*8,y+9)
  }
  for(let d of [-1,1])for(let k of [-1,1]){
   const x=d*30+k*11+(rush?10:Math.round(7*Math.sin(phase)*k*d)),v=-10-(k>0?0:8)-Math.max(0,bob*d*2);
   tube(p,19,29*d,y+6,x-8,v-18,x,v);
   ball(p,x,v-1,14,8,grit);
   for(let i=-1;i<=1;i++)poly(ivory,x+i*7-3,v,x+i*7+2,v-3,x+i*7+6,v+6)
  }
  if(!fire&&!mammal){
   for(let i=-3;i<=2;i++){
    let a=i*12,z=y-24+Math.abs(i)*3;
    poly(moon[2],a-13,z+14,a-17,z-31,a+6,z+8);
    line(moon[5],2,a-11,z+6,a-15,z-27);line(mint[6],2,a-8,z+8,a-6,z-9)
   }
  }
  for(let j=-4;j<=3;j++){
   const x=j*12,z=y-(mammal?37:32)-stage*6+j*j*1.5+Math.sin(j+phase)*3;
   poly(glow[2],x-11,y,x-9,z,x+12,y);
   poly(glow[5],x-4,y-13,x-9,z+1,x+7,y-13);
   line(glow[7],2,x-8,z+5,x-2,y-19)
  }
  ball(p,-6,y,51,mammal?34:24,grit);
  for(let j=-3;j<=1;j++){
   const a=j*11,v=y-24+j*j*.9;
   tube(p,8,a,v,a+4,v+13,a+1,v+26);
   line(glow[5],2,a-1,v,a+3,v+11,a+2,v+18)
  }
  let x=29+(rush?8:0),v=y-(mammal?18:9)+(ready?6:0);
  if(mammal){
   for(let d of [-1,1]){ball(p,x+d*21,v-19,12,14);ball(shade,x+d*21,v-19,7,8)}
   ball(p,x,v,34,29,grit);
   ball(steel,x+6,v+13,24,15,1);ball(ink,x+10,v+10,14,9);line(steel[4],3,x+3,v+5,x+13,v+5);
   for(let d of [-1,1]){
    poly(ivory,x+6+d*10,v+21,x+6+d*19,v+18,x+6+d*16,v+35+(ready?4:0));
    eye(x+4+d*15,v-3,6,glow[5]);line(ink,5,x+3+d*8,v-10,x+3+d*24,v-18)
   }
   gem(glow,x,v-19,7)
  }else{
   const jaw=ready?14:rush?0:4+Math.round(2*Math.sin(phase));
   ball(p,x,v,26,20,2);
   tube(p,14,x+9,v+9,x+42,v+9+jaw);
   for(let j=0;j<6;j++){
    const a=x+11+j*6;
    poly(ivory,a,v+2,a+5,v+2,a+2,v+10+j%2*3);
    poly(ivory,a,v+10+jaw,a+5,v+10+jaw,a+2,v+3+jaw)
   }
   tube(p,fire?12:18,x+3,v,x+38,v-3,x+44,v);
   if(!fire){
    ball(jade,x+39,v-7,11,7,1);ball(ink,x+42,v-10,3,2);
    for(let j=0;j<3;j++)line(mint[6],2,x+17+j*5,v-7,x+14+j*5,v-2)
   }else line(flame[6],2,x+23,v-5,x+37,v-7,x+46,v-4);
   eye(x+6,v-9,6,glow[5]);line(ink,4,x-5,v-17,x+15,v-13);
   if(fire)for(let j=0;j<5;j++){
    const a=x-7+j*6;
    poly(flame[3+j%3],a-3,v-14,a-8,v-30+6*Math.sin(j+phase),a+6,v-16)
   }else{
    for(let d of [-1,1])poly(moon[4],x-6,v-8,x-23,v-33+18*d,x-25,v+4);
    line(moon[6],3,x-9,v-13,x-18,v-27);gem(moon,x-12,v+6,6)
   }
   gem(glow,-27,y,7)
  }
 }
 const species={
  stag:king,shade:giant,serpent:giant,scorpion:giant,
  bat:raptor,moth:raptor,owl:raptor,peregrine:raptor,shadowOwl:raptor,
  wisp:spirit,ant:crawler,beetle:crawler,thorn:crawler,frog:crawler,
  snapper:reptile,giantGoanna:reptile,waterPython:reptile,
  shadowDingo:hound,dingoPack:hound,feralPack:hound,phantomFox:hound,rivalDevil:hound,ancientDingo:hound
 };

 // Replace the one-pixel ink on dark species in the Vale. Keep the
 // journal and all other regions on their normal atlas entries.
 const darkSpecies=new Set(['bat','wisp','thorn','moth','owl','shadowOwl','shadowDingo','rivalDevil','stag']);
 function phaseIndex(e,t){
  const f=Math.floor((e.ice>0?0:t+e.id)*(e.warn>0||e.fan>0?13:e.boss?7:11));
  return f&(profile?.settings.quality?7:6)
 }
 function frame(e,t,vale=false){
  const kind=e.kind,ready=e.warn>0||e.fan>0,rush=e.dash>0,stage=e.stage||1,paint=species[kind];
  if(!paint)return;
  const f=phaseIndex(e,t);
  // Pack the fixed state bits. Only allocate a paint state on cache misses.
  const shell=!!e.shell,code=f+(ready?8:0)+(rush?16:0)+(shell?32:0)+64*stage;
  const lit=vale&&darkSpecies.has(kind);
  return cell(kind+'/'+(lit?code+512:code),e.boss?192:104,e.boss?176:88,e.boss?164:74,
   g=>paint(g,{kind,stage,ready,rush,f,shell,phase:f*Math.PI/4}),lit?'#94afdd':undefined)
 }
 function draw(c,e,t,x,y,dir){
  const a=frame(e,t,c===ctx&&biome===3);if(!a)return false;
  const recoil=e.hurt>0&&!e.boss?Math.min(3,Math.round(e.hurt*30)):0;
  const aim=e.dash>0||e.warn>0?Math.sign(Math.cos(e.aim))||dir:dir;
  blit(c,a,x-recoil*dir,y-recoil,e.size/(e.boss?119:e.hunt?55:47),e.hunt?dir:aim);return true
 }
 // Reuse a rasterised actor and its cast shadow for ordinary walking
 // enemies. Recoil, airborne bodies, elites and ambushers use separate
 // layers so the shadow stays planted. Never retain a recyclable atlas cell.
 // Each ordinary species has 64 possible gait, facing and lighting states.
 // Keep dimensions on the tile so a variant cannot inherit the wrong scale.
 const poseBase=new Map(Object.keys(species).map((kind,i)=>[kind,i*64]));
 const poses=new Map();
 let sx,sy,quality;
 function beginLayer(xScale,yScale,q){
  if(sx!==xScale||sy!==yScale||quality!==q){
   poses.clear();sx=xScale;sy=yScale;quality=q
  }
 }
 function walking(e,x,y,t,dir){
  // These tiles own their final pixels, independent of atlas recycling.
  const lit=biome===3&&darkSpecies.has(e.kind);
  const pose=phaseIndex(e,t)+(dir<0?8:0)+(lit?16:0)+(e.fan>0?32:0);
  const base=poseBase.get(e.kind);
  if(base===undefined)return false;
  const key=base+pose;
  let tile=poses.get(key);
  if(!tile||tile.size!==e.size||tile.r!==e.r||tile.stage!==e.stage){
   const a=frame(e,t,lit);
   if(!a)return false;
   const z=e.size/47,w=2*Math.round(a.width*z*sx/2),h=Math.round(a.height*z*sy);
   const left=Math.max(w/2,Math.ceil((e.r+4)*sx*1.85));
   const up=Math.round(a.foot*h/a.height),down=Math.max(h-up,Math.ceil(((e.r+4)*.46+9)*sy));
   const pen=stampCanvas(left*2,up+down);
   pen.imageSmoothingEnabled=false;pen.translate(left,up);
   pen.save();pen.scale(sx,sy);daylight.shadow(0,0,e.r+4,5,pen);pen.restore();
   pen.scale(dir,1);pen.drawImage(a,-w/2,-up,w,h);
   tile={img:pen.canvas,size:e.size,r:e.r,stage:e.stage,
    left:left/sx,up:up/sy,w:pen.canvas.width/sx,h:pen.canvas.height/sy};
   if(poses.size>=96&&!poses.has(key))poses.delete(poses.keys().next().value);
   poses.set(key,tile)
  }
  ctx.drawImage(tile.img,x-tile.left,y-tile.up,tile.w,tile.h);
  return true
 }
 return {draw,frame,species,beginLayer,walking}
})();
