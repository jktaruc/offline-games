'use strict';
// Feet in model space stay at zero through the gait and the anticipation.
const fauna=(()=>{
 const {cell,blit,ink,ivory,bronze,steel,flame,ruby,shade,jade,bark,honey,moon,ramp}=BushArt;
 const violet=ramp('15112c 271942 39244f 543672 80479e aa65bd ed84e9 ffe6f5');
 function hound(g,{f,ready,rush,phase}){
  const {ball,line,box,tube,poly,eye}=g,p=violet;
  const stride=rush?7:ready?0:Math.round(4*Math.sin(phase));
  const y=-21+(ready?5:rush?-3:Math.round(2*Math.cos(phase*2)));
  const x=rush?21:17;
  tube(p,8,-11,y,-25,y+2,-32,y-7+stride*.45,-35,y-12+stride*.45);
  poly(p[5],-31,y-8,-42,y-17,-31,y-13,-21,y+2);
  for(const d of [-1,1])for(const a of [-1,1]){
   const n=d*12+(rush?d*stride:a*d*stride),k=-3-(a>0?2:0)-Math.max(0,a*d*stride);
   tube(d*a>0?p:shade,5,d*12,y+2,n-2,y+10,n,k);ball(p,n+1,k,4,2);box(p[6],n+2,k-1,3,1)
  }
  ball(p,0,y,20,9,1);ball(p,10,y-3,10,12,1);
  for(let i=-1;i<=1;i++){
   const m=i*6-6;
   poly(p[6],m,y-8,m+3,y-8,m+6,y-2,m+3,y-4,m+2,y+1)
  }
  const top=y-10+(ready?4:0);
  for(let j=0;j<3;j++)poly(p[4+j%2],x-6,top+j*4,x-17,top-7+j*4,x-14,top+j*4,x-9,top+4+j*4);
  for(let d of [-1,1]){
   poly(ink,x+d*5-5,top-2,x+d*10,top-17,x+d*5+6,top-2);
   poly(p[5],x+d*5-4,top-2,x+d*10,top-14,x+d*5+4,top-2);
   line(p[1],2,x+d*8,top-9,x+d*6,top-4)
  }
  ball(p,x,top,12,10,1);ball(p[3],x+8,top+4,10,4);
  poly(p[6],x-6,top+4,x+3,top+2,x+16,top+4,x+9,top+8,x-2,top+7);
  ball(ink,x+16,top+2,3,2);line(ink,2,x+5,top+6,x+15,top+6);
  eye(x+5,top-2,4,'#ff204f');line(ink,2,x-2,top-7,x+5,top-4);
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
 function frame(e,t){
  const kind=e.kind,ready=e.warn>0,rush=e.dash>0,stage=e.stage||1;
  const f=Math.floor((e.ice>0?0:t+e.id)*(ready?13:e.boss?7:11))%8;
  const state={kind,stage,ready,rush,f,phase:f*Math.PI/4};
  const paint=kind==='stag'?king:kind==='shadowDingo'?hound:null;
  if(!paint)return;
  return cell([kind,stage,f,ready,rush].join('/'),e.boss?192:96,e.boss?176:80,e.boss?164:73,g=>paint(g,state))
 }
 function draw(c,e,t,x,y,dir){
  const a=frame(e,t);if(!a)return false;
  blit(c,a,x,y,e.size/(e.boss?125:54),dir);return true
 }
 return {draw,frame}
})();
