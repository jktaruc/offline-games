'use strict';
// Time is sampled from the simulation. Animation has no mutable game state.
const guardianArt=(()=>{
 const {cell,blit,ink,ivory,bronze,steel,flame,ruby,shade,jade,bark,honey,moon,ramp}=BushArt;
 const fur=ramp('2d1626 4b2529 6b3931 89503b a56846 c58659 e0a86b ffd793');
 const muzzle=ramp('412335 643134 86493b a46749 c18b5c dfa877 f5ce94 fff3ba');
 function sword(g,x,y,angle,f,fire){
  const {line,poly,tube,gem,ball}=g;
  const u=Math.sin(angle),v=-Math.cos(angle);
  const at=(l,d=0)=>[x+u*l-v*d,y+v*l+u*d];
  tube(bronze,4,...at(-8),...at(10));gem(ruby,...at(-7),2);
  poly(ink,...at(5,-5),...at(33,-4),...at(42),...at(33,4),...at(5,5));
  for(let j=0;j<5;j++){
   const k=(j*7+f*3)%12;
   poly(fire[2+j%2],...at(8+j*4,-3),...at(14+j*4+k,-6-j%3*2),...at(17+j*4,-2))
  }
  poly(fire[4],...at(7,-4),...at(32,-3),...at(41),...at(32,3),...at(7,4));
  poly(fire[6],...at(9,-2),...at(38),...at(9,3));line(ivory,2,...at(11,1),...at(34));
  tube(bronze,4,...at(9,-8),...at(7),...at(9,8));gem(ruby,...at(7),2);
  ball(fur,x,y,5,4);line(muzzle[6],1,x-3,y-2,x+2,y-2)
 }
 // A slab is split along its ridge. Keep the lit edge on the left even
 // when the stone leans away from the sun.
 function slab(g,p,x,y,dx,dy,w){
  const u=x+dx,v=y+dy,m=x+dx*.76;
  g.poly(ink,x-w,y,m-w*.78,v+8,u,v,m+w*.8,v+6,x+w,y);
  g.poly(p[3],x-w+1,y,m-w*.6,v+8,u,v+2,m+w*.6,v+7,x+w-1,y);
  g.poly(p[5],x-w+2,y,m-w*.56,v+8,u,v+2,x+1,y-1);
  g.line(p[7],1,m-w*.53,v+8,u,v+2,x+1,y-3)
 }
 function plume(g,x,y,h,w,sway){
  const {poly,line}=g,t=y-h;
  poly(flame[0],x-w,y,x-w*1.3,t+h*.33,x-w*.55,t+h*.48,x+sway,t,
   x+w*.33,t+h*.38,x+w*.92,t+h*.26,x+w,y-2,x,y+3);
  poly(flame[3],x-w+2,y-2,x-w,t+h*.41,x-w*.44,t+h*.6,x+sway,t+4,
   x+w*.3,t+h*.55,x+w*.72,t+h*.4,x+w-1,y-1);
  poly(flame[5],x-w*.65,y,x+sway*.35,t+h*.35,x+w*.5,y);
  line(flame[7],2,x,y-1,x+sway*.35,t+h*.59)
 }
 function wombatMantle(g,s,y){
  const {ball,line}=g,x=s.lean,wind=Math.round(Math.sin(s.phase)*3);
  if(s.evo===1){
   // The vent sits behind the scarf. Its flames curl back as the paw rises.
   for(let i=0;i<3;i++)plume(g,x-37+i*9,y+12,29+i*7+Math.round(3*Math.sin(s.phase+i)),9,-5+wind);
   for(let i=0;i<3;i++){
    const a=x-36+i*9;
    slab(g,steel,a,y+26,-8,-19-i*3,9);
    line(flame[4],2,a-5,y+10,a-2,y+16,a-3,y+21)
   }
  }else if(s.evo===2){
   // Three weathered monoliths rise from a single mossy shoulder guard.
   slab(g,steel,x-14,y+19,-15,-54,12);
   slab(g,steel,x-24,y+21,-21,-42,11);
   slab(g,steel,x-27,y+27,-27,-24,10);
   for(const [dx,dy] of [[-30,-24],[-44,-11],[-51,9]]){
    ball(fern,x+dx,y+dy,8,5,2);
    line(fern[3],3,x+dx-2,y+dy+1,x+dx+1,y+dy+8,x+dx+3,y+dy+5);
    line(fern[6],2,x+dx-4,y+dy,x+dx-1,y+dy-3,x+dx+4,y+dy-2)
   }
   line(moon[6],2,x-37,y-7,x-35,y+2,x-38,y+4,x-33,y+12)
  }
 }
 function bastion(g,s,y){
  const {poly,line,box,gem}=g,x=s.lean-28,p=s.metal;
  // A braced tower shield, with a solid boss and three squared merlons.
  poly(ink,x-16,y,x+15,y,x+15,y+27,x+7,y+35,x,y+39,x-14,y+30);
  poly(p[5],x-14,y+1,x+13,y+1,x+13,y+26,x+6,y+33,x,y+36,x-12,y+29);
  poly(p[1],x-11,y+3,x+10,y+3,x+10,y+25,x,y+33,x-10,y+27);
  poly(p[3],x-10,y+3,x,y+3,x,y+31,x-9,y+26);
  for(let i=-1;i<2;i++){
   const a=x+11*i;
   box(ink,a-4,y-10,8,12);box(p[4],a-3,y-9,6,11);box(p[6],a-3,y-9,6,3)
  }
  line(bronze[6],2,x-14,y+3,x+13,y+3);
  line(bronze[4],3,x,y+6,x,y+30);
  line(p[7],2,x-13,y+6,x-11,y+26,x,y+35);
  gem(moon,x,y+17,7);
  for(const d of [-1,1])box(bronze[6],x+9*d-1,y+8,3,3)
 }
 function rooMantle(g,s,y,ear){
  const {poly,line,ball,gem}=g,x=s.lean,p=s.metal;
  if(s.evo===0){
   // Forked, silver-backed lightning blades attached to the cross belt.
   for(const [dx,dy] of [[-5,-19],[-19,1]]){
    const u=x+dx,v=y+dy+ear;
    poly(ink,u+6,v+5,u-18,v,u-14,v-7,u-37,v-10,u-32,v-17,u-38,v-36,u-13,v-18,u-18,v-14,u+2,v-11);
    poly(p[4],u+4,v+3,u-15,v-2,u-11,v-8,u-34,v-11,u-30,v-17,u-34,v-31,u-16,v-18,u-21,v-13,u,v-10);
    line(p[7],3,u-30,v-26,u-23,v-16,u-26,v-12,u-7,v-8,u-9,v-4,u+1,v);
    line(bronze[5],2,u-10,v-10,u-15,v-1);
    line(blue[7],1,u-9,v-9,u-5,v-5,u+2,v+1)
   }
  }else if(s.evo===1){
   // Long silk pennants stitched to the collar. Each has a forked tip.
   for(let i=0;i<2;i++){
    const u=x-52+i*3,v=y-25+i*20+ear*2;
    poly(p[1],x,y+5,x-23,v+12,u+9,v+4,u,v-8,u-2,v+6,u+3,v+5,u+3,v+12,u+15,v+16,x-15,y+8);
    line(p[4],5,u+1,v+1,u+10,v+8,u+25,v+14,x-13,y+1);
    line(p[7],2,u,v-4,u+7,v+6,u+23,v+12,x-10,y);
    line(p[5],1,u+5,v+10,u+13,v+14,u+21,v+15)
   }
  }else if(s.evo===2){
   // Sun wheel strapped behind the shoulder, with eight cast rays.
   const u=x-26,v=y-15;
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
    const at=(l,d)=>[u+dx*l-dy*d,v+dy*l+dx*d];
    poly(bronze[2],...at(16,-6),...at(29,0),...at(16,6));
    poly(flame[5],...at(18,-4),...at(27,0),...at(18,0))
   }
   ball(ink,u,v,21);ball(bronze,u,v,19);ball(flame[1],u,v,16);ball(flame[4],u,v,14);
   ball(flame[6],u,v,11);ball(ivory,u-2,v-2,7);
   line(flame[7],2,u-16,v-8,u-10,v-15,u,v-18);gem(bronze,x-16,y+4,4)
  }
 }
 function flight(g,s,x,y,d){
  const {poly,line,ball}=g,p=s.metal;
  const lift=Math.round(6*Math.sin(s.phase)+s.atk*8);
  if(s.evo===0){
   // Storm pinions fan sideways, ending in two bolt-shaped tips.
   for(let j=1;j>=0;j--){
    const at=(u,v)=>[x+d*u,y+v-lift*u/48+12*j];
    poly(ink,...at(0,-7),...at(27,-18),...at(48,-15),...at(34,-6),...at(44,-4),...at(24,6),...at(5,9));
    poly(p[3],...at(1,-6),...at(27,-16),...at(45,-14),...at(31,-5),...at(40,-4),...at(23,4),...at(4,7));
    line(p[6],3,...at(5,-3),...at(25,-12),...at(41,-13),...at(26,-4),...at(33,-3),...at(19,4));
    line(ivory,1,...at(4,-5),...at(26,-14),...at(38,-14))
   }
  }else if(s.evo===1){
   // A swept V of long, faceted ice primaries, with gaps between tips.
   for(let j=0;j<4;j++){
    const u=20+j*8,v=47-j*11+lift,base=y+j*2+5;
    slab(g,moon,x+d*(6+j*3),base,d*(u-6-j*3),-v,9);
    line(blue[7],2,x+d*(6+j*3),base-2,x+d*(u-2),base-v+4)
   }
  }else{
   // Phoenix feathers curve upwards around an open centre. Two split
   // tail plumes follow the wing beat instead of covering the talons.
   const u=x+d*34,v=y-16-lift;
   poly(flame[0],x,y-6,x+d*22,y-8,u,v-14,u+d*8,v-20,u+d*4,v+5,x+d*24,y+15,x,y+9);
   for(let j=0;j<3;j++){
    const a=x+d*(16+j*9),b=y+14-j*6;
    plume(g,a,b,22+j*5+lift,9,d*(6+j*2));
    line(flame[6],2,x+d*5,y+5,a,b-3,a+d*3,b-14)
   }
   line(bronze[2],7,x,y+2,x+d*15,y+10,x+d*26,y+18-lift*.22);
   line(flame[5],4,x,y+1,x+d*15,y+9,x+d*25,y+17-lift*.22)
  }
  ball(p,x+d*6,y+2,10,8);
  line(bronze[6],2,x-d*2,y,x+d*5,y+5,x+d*13,y+1)
 }
 function wombat(g,s){
  const {ball,line,box,tube,poly,eye,gem}=g;
  const {f,b,step,lean,back,front,atk,down,blink,silk,metal,accent,skin,evo}=s;
  const y=-46+b,head=lean+(front||back?0:3),cl=step/2;
  wombatMantle(g,s,y);
  // Heavy boots and the two joined, wind-pulled folds of the scarf.
  for(let d of [-1,1]){
   const x=d*10+d*step*.6,heel=-5-Math.max(0,d*step*.45);
   tube(bark,11,d*9,-18+b*.45,x,heel);
   ball(ink,x+2,heel,9,5);ball(fur,x+2,heel-1,8,4,1);
   for(let j=0;j<3;j++)box(muzzle[5],x-1+3*j,heel,2,2)
  }
  const tailY=y+11+cl;
  poly(silk[1],lean,y+10,-19,tailY,-40,tailY-5,-33,tailY+3,-38,tailY+7,-14,y+22);
  line(silk[4],4,0,y+14,-16,tailY+6,-35,tailY-2);line(silk[6],1,-11,y+13,-27,tailY+1);
  ball(ink,lean,y+20,19,17);ball(metal,lean,y+19,18,16);
  for(let j=0;j<3;j++)line(metal[2],2,lean-12,y+19+j*4,lean,y+23+j*4,lean+13,y+18+j*4);
  line(bark[0],5,-12,y+29,2,y+32,13,y+28);gem(accent,4,y+31,3);
  const grip=front?15:18,handY=y+23-atk*5;
  tube(metal,10,lean+12,y+16,grip,handY);
  if(back)sword(g,grip,handY,s.angle,f,s.fire);
  ball(ink,-14+lean,y+18,11,11);ball(metal,-14+lean,y+17,10,10);
  line(metal[6],2,-23+lean,y+16,-18+lean,y+12,-10+lean,y+13,-6+lean,y+18);
  ball(fur,-16+lean,y+26,6,5,1);gem(accent,-15+lean,y+18,3);
  if(evo===0)bastion(g,s,y+2);
  ball(silk,lean,y+12,19,7);line(silk[5],2,-14,y+13,3,y+17,14,y+13);gem(bronze,lean+5,y+17,3);
  for(let d of [-1,1]){
   const x=head+15*d;
   ball(ink,x,y-10,7,8);ball(fur,x,y-11,6,7,1);ball(bark[2],x,y-10,4,5);line(muzzle[6],1,x-3,y-15,x+1,y-16)
  }
  ball(fur,head,y-1,19,15,2);
  for(let j=0;j<8;j++)line(fur[j%2?4:5],1,head-14+j*3,y-9-j%3,head-12+j*3,y-12-j%3);
  if(!back){
   const n=head+(front?0:6);
   for(const d of [-1,1]){
    const x=n+d*(front?10:9);
    ball(bark[2],x,y,4,4);
    eye(x,y,3,null,blink);line(muzzle[6],2,x-3,y-5,x+2,y-5)
   }
   ball(muzzle,n+1,y+6,11,7,1);ball(ink,n+2,y+4,7,5);
   ball('#543339',n+1,y+2,5,2);box('#e4b294',n-1,y+1,4,1);
   line(bark[1],1,n+2,y+9,n+2,y+10,n-2,y+11)
  }else line(silk[4],4,head-14,y+9,head,y+13,head+13,y+10);
  if(!back)sword(g,grip,handY,s.angle,f,s.fire);
  regalia(g,0,s,head,y-15);if(skin)gem(accent,head-2,y-12,3)
 }
 const snow=ramp('2d2135 594055 886f78 b19da1 d4c4bb f0e7cd fff7de ffffff');
 const blue=ramp('141329 1c214b 28357a 214eb6 2376d6 38a3eb 71e8ff c6ffff');
 const black=ramp('0f0c21 151124 211d32 32283d 47394d 645771 8c7990 b59ba0');
 const fern=ramp('15232d 163538 1e523b 41753e 7c9f3d adc552 e3eb7a fff49c');
 const coats=[fur,honey,snow,bark,steel,fur,black,muzzle,black,honey];
 const scarves=[ruby,jade,blue,moon,fern,ruby,ruby,fern,blue,jade];
 // Material and crest shape are independent. A skin keeps the equipped
 // evolution's profile and replaces only the trim.
 const crests=[[steel,flame,honey],[moon,jade,flame],[blue,moon,flame],
  [fern,moon,shade],[fern,shade,jade],[honey,moon,steel],[ruby,flame,shade],
  [jade,honey,fern],[moon,bronze,blue],[shade,jade,flame]];
 function starterCrest(g,id,s,x,y){
  const {box,ball,poly,line,gem}=g,p=s.metal;
  if(id===0){
   if(s.evo===0){
    ball(p,x,y+1,15,9);
    box(p[1],x-16,y+1,33,5);box(p[6],x-15,y+1,30,2);
    line(bronze[5],4,x,y-7,x,y+4);
    for(const d of [-1,1])box(bronze[6],x+d*10-1,y+3,2,2)
   }else if(s.evo===1){
    plume(g,x-4,y+2,24+2*Math.sin(s.phase),10,-6);
    line(steel[2],6,x-13,y+1,x,y+5,x+13,y+1);
    line(flame[5],2,x-11,y,x,y+3,x+11,y)
   }else{
    for(const d of [-1,1])slab(g,honey,x+d*12,y+6,d*17,-19,7);
    line(fern[4],5,x-12,y+2,x,y+5,x+12,y+2)
   }
  }else if(id===1){
   if(s.evo===0){
    line(steel[1],6,x-14,y-3,x,y+4,x+14,y-3);
    line(p[6],2,x-14,y-5,x,y+2,x+14,y-5)
   }else if(s.evo===1){
    for(let j=0;j<3;j++){
     poly(p[3],x-6,y+4,x-32+j*4,y-18+j*8,x-18,y+3);
     line(p[6],2,x-7,y+3,x-29+j*4,y-16+j*8)
    }
    line(p[4],4,x-14,y+2,x+13,y+2)
   }else{
    for(let d=-1;d<2;d++)slab(g,bronze,x+d*8,y+6,d*6,d?-11:-18,5);
    line(flame[5],3,x-12,y+3,x+12,y+3)
   }
  }else{
   if(s.evo===0){
    line(p[1],7,x-17,y-6,x-5,y+4,x+11,y+3);
    line(p[6],3,x-18,y-8,x-5,y+2,x+10,y+1)
   }else if(s.evo===1){
    for(let d=-1;d<2;d++)slab(g,moon,x+d*5,y+4,5*d,d?-14:-24,4)
   }else{
    plume(g,x-4,y+4,26,11,-7+Math.sin(s.phase)*3);
    line(bronze[5],4,x-13,y+3,x+11,y+3)
   }
  }
  gem(s.accent,x,y+3,3)
 }
 function regalia(g,id,s,x,y){
  const {line,poly,gem}=g,p=s.metal,a=s.accent;
  if(s.evo<0)return;
  if(id<3)return starterCrest(g,id,s,x,y);
  if(s.evo===0){
   // Riveted circlet with swept-back, hammered leaf guards.
   for(let d of [-1,1]){
    poly(p[2],x+d*6,y+4,x+d*19,y-8,x+d*15,y+3,x+d*10,y+5);
    line(p[6],2,x+d*6,y+3,x+d*17,y-6)
   }
   line(p[4],4,x-14,y+1,x,y+4,x+14,y+1)
  }else if(s.evo===1){
   for(let d=-1;d<2;d++){
    const n=x+d*8;
    poly(a[3],n-5,y+5,n+3*d,y-10+Math.abs(d)*4,n+5,y+5);
    poly(a[6],n-4,y+3,n+3*d,y-10+Math.abs(d)*4,n,y+3)
   }
   line(p[6],2,x-12,y+4,x+12,y+4)
  }else{
   for(let i=0;i<5;i++){
    const u=x-6-i*2,v=y+3-i*2;
    poly(a[3],u+4,v+3,u-16,v-5+i,u-5,v+5);
    line(a[6],2,u+2,v+3,u-12,v-3+i)
   }
   line(p[5],3,x-13,y+2,x+3,y+5,x+13,y+2)
  }
  gem(a,x,y+3,3)
 }
 function spikes(g,x,y,p,t){
  for(let j=0;j<21;j++){
   const a=1.09+j*.188,r=25+4*Math.sin(j*5)+t;
   const point=(l,k)=>[x+Math.cos(a)*l-Math.sin(a)*k,y+Math.sin(a)*l+Math.cos(a)*k];
   g.poly(ink,...point(10,-6),...point(r+2,0),...point(10,6));
   g.poly(p[3],...point(10,-5),...point(r,0),...point(10,5));
   g.line(p[6],2,...point(16,-1),...point(r,0));g.line(ivory,1,...point(r-4,0),...point(r,0))
  }
 }
 function wing(g,x,y,side,p,s){
  if(s.evo>=0)return flight(g,s,x,y,side);
  const lift=9*Math.sin(s.phase)+(s.atk*20)+s.down*20,d=side;
  for(let i=0;i<6;i++){
   const dx=x+d*(33-i*3),dy=y-lift+6*i-4;
   g.poly(ink,x,y-6,dx,dy-1,dx-5*d,dy+5,x,y+14);
   g.poly(p[6-i%3],x,y-5,dx-d,dy,dx-6*d,dy+4,x,y+11);
   g.line(p[7],1,x,y+i,dx-3*d,dy)
  }
  g.ball(s.silk,x+d*4,y,9,7);g.line(bronze[6],2,x-5*d,y,x+3*d,y+4,x+11*d,y+2)
 }
 // These pieces sit between the cape and the body. Their local origin is
 // the shoulder joint. Keep the face, grasping paw and feet in front.
 function leaf(g,p,x,y,u,v,w){
  const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
  const a=x+dx*.48,b=y+dy*.48,l=-dy*w/len,h=dx*w/len;
  g.poly(p[1],x,y,a+l,b+h,u,v,a-l,b-h);
  g.poly(p[4],x,y,a+l*.75,b+h*.75,u,v,a-l*.72,b-h*.72);
  g.poly(p[6],x,y,a-l*.7,b-h*.7,u,v);
  g.line(p[2],1,x,y,u,v)
 }
 function star(g,x,y,p,r){
  const points=[];
  for(let i=0;i<10;i++){
   const a=(i*2-5)*Math.PI/10,d=i%2?r*.48:r;
   points.push(x+Math.cos(a)*d,y+Math.sin(a)*d)
  }
  g.poly(p[5],...points);g.poly(p[7],...points.slice(0,6),x,y,...points.slice(-4));
  g.ball(ivory,x,y,2)
 }
 function platypusGear(g,s,x,y,w){
  const {ball,box,line,poly,gem}=g;
  if(s.evo===0){
   // A stoppered glass reservoir with two sprigs of venom leaves.
   const u=x-29,v=y-15;
   leaf(g,fern,u,v-17,u-18,v-37+w,7);leaf(g,jade,u,v-20,u+6,v-45+w,6);
   box(jade[2],u-8,v-24,16,14);box(bronze[3],u-10,v-27,20,6);box(bronze[6],u-9,v-27,18,2);
   ball(ink,u,v,17,18);ball(jade,u,v,15,16);ball(fern,u,v+3,13,11);
   line(fern[7],2,u-12,v,u-3,v-3,u+10,v-1);
   for(let j=0;j<3;j++)ball(fern[7],u-6+j*5,v+5+3*Math.sin(s.phase+j),2);
   line(blue[7],3,u-11,v-3,u-9,v-9,u-4,v-11);line(bronze[4],4,u-12,v+11,u,v+16,x,y+5)
  }else if(s.evo===1){
   // A curling, white-tipped wave runs from the paddle to the collar.
   const u=x-37,v=y-26+w;
   poly(blue[1],x,y+9,x-46,y+3,x-55,y-9,u-10,v-7,u,v-15,u+17,v-17,u+24,v-7,u+17,v-9,u+7,v-4,u+6,v+9,x,y-5);
   for(let j=0;j<3;j++)line(moon[3+j],5,x-14,y+4-j*4,u-8+j*5,y-4-j*5,u-11+j*6,v+1,u-6+j*5,v-9);
   line(moon[7],4,u-12,v+4,u-10,v-5,u-3,v-12,u+10,v-15,u+18,v-11,u+13,v-6);
   for(let j=0;j<3;j++)ball(moon[6],u-11+j*6,v-7-j*3,4);
   gem(bronze,x-26,y-4,5)
  }else{
   // Bat-like fins make a broad cowl, split into two trailing lobes.
   poly(shade[1],x-5,y+9,x-56,y-3,x-38,y-15,x-48,y-32,x-27,y-26,x-22,y-49,x+4,y-35,x+22,y-45,x+17,y-9);
   poly(shade[3],x-10,y+5,x-49,y-3,x-31,y-14,x-41,y-29,x-10,y-20);
   for(const d of [-1,1]){
    line(shade[5],4,x+d*20,y-43,x+d*17,y-26,x+d*12,y-12);
    line(moon[6],2,x+d*19,y-40,x+d*16,y-24)
   }
   line(shade[6],2,x-46,y-4,x-26,y-13,x-42,y-29);gem(moon,x-29,y-12,4)
  }
 }
 function koalaGear(g,s,x,y,w){
  const {tube,ball,line,gem}=g;
  if(s.evo===0){
   // Branches on the pack divide above the ears, leaving the muzzle clear.
   for(const d of [-1,1]){
    const u=x+32*d;
    tube(bark,6,x+12*d,y,u,y-31,u+3*d,y-54+w);
    tube(bark,4,u,y-30,u+12*d,y-37,u+14*d,y-47+w);
    leaf(g,fern,u,y-45,u-10*d,y-63+w,6);
    leaf(g,jade,u+10*d,y-37,u+22*d,y-52+w,5);
    for(let i=0;i<3;i++)ball(honey,u+d*(5+i*4),y-37-i%2*4,4)
   }
  }else if(s.evo===1){
   // Leave the inside of the crescent open, including against dark terrain.
   const u=x-32,v=y-16;
   g.poly(shade[3],u+12,v-32,u-4,v-27,u-17,v-15,u-21,v,u-16,v+15,u-4,v+24,u+19,v+25,u+12,v+14,u-4,v+5,u-7,v-9,u-2,v-20);
   line(moon[6],5,u+6,v-29,u-5,v-23,u-15,v-11,u-17,v+3,u-12,v+14,u-1,v+21,u+16,v+21);
   line(moon[7],2,u+8,v-30,u-8,v-22,u-17,v-10,u-19,v+5,u-13,v+16);
   star(g,u+2,v+w,moon,8);gem(shade,u-8,v+16,4)
  }else{
   const u=x-26;
   tube(bark,5,x,y,u,y-12,u-5,y-42);
   for(let j=0;j<4;j++){
    const v=y-36+j*11;
    leaf(g,j%2?fern:jade,u,v-5,x-54+w,v+15,10);
    ball(fern,u-6,v,5,4)
   }
   leaf(g,jade,u-4,y-30,x-48,y-51+w,8);
   line(bronze[6],2,u-5,y-28,u-3,y-11,x-14,y+2)
  }
 }
 function quillGear(g,s,x,y,w){
  const {line,ball,poly}=g;
  if(s.evo===0){
   for(let j=0;j<7;j++){
    const a=(1.01+j*.18)*Math.PI;
    const dx=Math.cos(a),dy=Math.sin(a),r=(j%2?44:54)+s.atk*3;
    const at=(n,d)=>[x+dx*n-dy*d,y+dy*n+dx*d];
    poly(bark[1],...at(12,-12),...at(r,0),...at(12,12));
    poly(honey[4],...at(15,-9),...at(r-3,0),...at(15,8));
    line(honey[7],3,...at(20,-4),...at(r-4,0));ball(fern,...at(20,0),6)
   }
  }else if(s.evo===1){
   for(const [n,dx,h] of [[-9,0,67],[-21,-12,54],[-31,-20,39]]){
    slab(g,moon,x+n,y,dx,-h+w,13);
    line(blue[7],2,x+n-5,y-h*.4,x+n+dx,y-h+6+w)
   }
   star(g,x-19,y-34,moon,7)
  }else{
   // Backward-facing sickles. The claws on the paw keep their normal sweep.
   for(const d of [-1,1]){
    const u=x+39*d,v=y-17;
    poly(ink,x+9*d,y+6,u+11*d,v+15,u+15*d,v-8,u+5*d,v-24,u-4*d,v-28,u+3*d,v-6,x+18*d,y-9);
    poly(steel[4],x+14*d,y+3,u+9*d,v+13,u+12*d,v-8,u+d,v-23,u+5*d,v-6,x+22*d,y-8);
    line(steel[7],2,u-d,v-25,u+10*d,v-13,u+13*d,v-3,u+9*d,v+13,x+15*d,y+4);
    g.gem(ruby,u,v+9,4)
   }
  }
 }
 function devilGear(g,s,x,y,w){
  const {line,ball,poly}=g;
  if(s.evo===0){
   const u=x-27,v=y-23;
   ball(ink,u,v,22);ball(bronze,u,v,21);ball(ruby,u,v,18);
   ball(shade[1],u+6,v-4,15);ball(ruby[2],u+6,v-3,12);
   for(let j=0;j<3;j++)line(ruby[7],2,u-12+j*5,v+8,u-5+j*5,v-7);
   line(bronze[4],4,u,v+19,x-11,y+7)
  }else if(s.evo===1){
   for(const d of [-1,1]){
    plume(g,x+25*d,y-8,39+d*w,11,10*d);
    slab(g,bark,x+15*d,y-21,d*11,-34,7);
    line(flame[5],2,x+12*d,y-28,x+24*d,y-46)
   }
   plume(g,x-4,y-29,33+w,10,-4)
  }else{
   // Both hooks extend away from the jaw, with sky between the barbs.
   for(const d of [-1,1]){
    const at=(u,v)=>[x+d*u,y+v+w*u/54];
    poly(shade[1],...at(9,6),...at(19,-20),...at(49,-40),...at(39,-15),...at(51,-18),...at(39,3),...at(28,-1),...at(20,7));
    poly(shade[4],...at(16,1),...at(21,-19),...at(46,-36),...at(33,-9),...at(46,-15),...at(37,0),...at(28,-5));
    line(shade[6],2,...at(18,-11),...at(26,-20),...at(45,-35),...at(31,-10));
    g.gem(shade,...at(26,-10),4)
   }
  }
 }
 function quokkaGear(g,s,x,y,w){
  const {tube,line,ball,box,gem}=g;
  if(s.evo===0){
   // A little shrine lantern hangs from a bent yoke on the pack.
   tube(bark,5,x-12,y+2,x-26,y-43,x-44,y-48);
   const u=x-40+w,v=y-23;
   line(bronze[6],2,x-40,y-46,u,v-12);
   ball(jade,u,v,11,14);ball(jade[6],u,v,8,11);ball(ivory,u-2,v-2,4,7);
   for(const d of [-1,1]){
    line(bronze[3],2,u+5*d,v-12,u+8*d,v,u+5*d,v+12);
    box(bronze[3],u-10,v+12*d-2,21,4);box(honey[6],u-8,v+12*d-2,16,1)
   }
   line(jade[5],3,u,v+13,u+w,v+21)
  }else if(s.evo===1){
   for(const d of [-1,1]){
    for(let i=0;i<4;i++){
     const u=x+d*(53-i*4),v=y-28+i*10+w;
     leaf(g,bronze,x+8*d,y+1,u,v,8);
     line(honey[7],2,x+14*d,y,u-d*4,v+1)
    }
    star(g,x+26*d,y-7,flame,9)
   }
   star(g,x,y-36,bronze,13)
  }else{
   const u=x-23;
   for(let j=0;j<2;j++){
    const v=y-3-j*7,dx=21-j*10,dy=22+j*16+w;
    ball(ink,u-dx,v-dy+6,12,12+j*5);
    ball(moon,u-dx,v-dy+6,10,10+j*5);
    line(moon[7],2,u,v,u-dx-3,v-dy)
   }
   for(let j=0;j<3;j++){
    const a=u-j*6,b=y-4+(j%2)*7;
    ball(bronze,a,b,8);ball(honey[2],a,b,5);ball(flame[5],a,b,3)
   }
  }
 }
 function cassowaryGear(g,s,x,y,w){
  const {poly,line,gem}=g;
  if(s.evo===0){
   for(let j=0;j<3;j++){
    const u=x-57+j*7,v=y-25+j*15+w;
    poly(steel[1],x,y-8,u,v,u+15,v+11,x-8,y+9);
    poly(moon[4],x-4,y-7,u+3,v+1,u+17,v+9,x-8,y+6);
    line(moon[7],2,u+3,v+2,u+19,v+10,x-9,y+4)
   }
   gem(moon,x-25,y-3,5)
  }else if(s.evo===1){
   for(let j=0;j<6;j++){
    const u=x-51+4*j,v=y-9-j*10+w;
    leaf(g,j%2?jade:fern,x-6,y,u,v,12);
    g.ball(honey,u+5,v+6,4)
   }
   line(bronze[5],4,x-39,y-13,x-25,y-17,x-14,y-30);
   star(g,x-23,y-19,honey,8)
  }else{
   const u=x-33,v=y-4;
   slab(g,moon,u,v,6,-42,9);
   poly(ink,u-18,v-13,u+2,v-25,u+18,v-12,u+12,v+12,u,v+24,u-15,v+10);
   poly(steel[4],u-16,v-12,u+2,v-22,u+16,v-11,u+10,v+11,u,v+21,u-13,v+9);
   poly(blue[2],u-12,v-10,u+1,v-18,u+12,v-10,u+8,v+8,u,v+16,u-9,v+7);
   poly(moon[6],u+3,v-14,u-8,v+1,u,v+1,u-3,v+13,u+9,v-4,u+1,v-4);
   line(ivory,2,u-14,v-11,u+1,v-20,u+12,v-12)
  }
 }
 function thylacineGear(g,s,x,y,w){
  const {poly,line,ball}=g;
  if(s.evo===0){
   // Split scarves follow the leap, separate from the striped tail.
   for(let j=0;j<2;j++){
    const u=x-55+j*7,v=y-35+j*25+w;
    poly(shade[1],x,y-8,u+16,v+8,u,v-4,u+5,v+14,u+18,v+22,x-6,y+5);
    line(shade[4],5,x-10,y-4,u+17,v+15,u+4,v+6);
    line(shade[6],2,x-8,y-9,u+17,v+10,u+4,v+1)
   }
   g.gem(moon,x-21,y-6,6)
  }else if(s.evo===1){
   // The second striped profile is a spectral echo cast into the mantle.
   const u=x-28,v=y-28+w;
   poly(jade[1],x-4,y+6,u-14,v+16,u-19,v-18,u-6,v-11,u+4,v-15,u+22,v-1,u+10,v+10);
   poly(jade[4],x-7,y,u-12,v+13,u-16,v-14,u-6,v-8,u+3,v-12,u+17,v,u+5,v+7);
   line(jade[7],2,u-16,v-15,u-8,v-10,u+2,v-13,u+17,v);
   ball(ivory,u+1,v-4,3,2);
   for(let j=0;j<4;j++)line(jade[6],3,u-13+j*3,v+j*6,u-23+j*3,v+j*6+3)
  }else{
   for(let j=0;j<7;j++){
    const a=(1+j*.158)*Math.PI,dx=Math.cos(a),dy=Math.sin(a),r=j%2?36:55;
    const at=(n,d)=>[x+dx*n-dy*d,y+dy*n+dx*d];
    poly(bronze[2],...at(13,-10),...at(r,0),...at(13,10));
    poly(flame[5],...at(17,-7),...at(r-3,0),...at(17,6));
    line(ivory,2,...at(20,-3),...at(r-5,0))
   }
  }
 }
 const mantles=[null,null,null,platypusGear,koalaGear,quillGear,devilGear,quokkaGear,cassowaryGear,thylacineGear];
 function animal(g,s,id){
  const {ball,line,box,poly,tube,gem,eye}=g;
  const {phase,action,front,back,atk,step,lean,metal,accent,silk,blink}=s;
  const roo=id===1,bird=id===2,cass=id===8,plat=id===3,koala=id===4,quill=id===5,devil=id===6,quokka=id===7,tiger=id===9;
  const fur=coats[id],walking=action==='run',sway=Math.sin(phase);
  const leap=walking?Math.max(0,sway)*(roo?10:quokka?4:0):0;
  const lift=bird?4+3*sway:leap;
  const b=s.b-lift,base=-24+b+(plat?4:cass?-4:0);
  const x=lean+(front||back?0:cass?9:plat?8:4),y=base-(cass?29:plat?15:18)+(bird?0:koala?1:0);
  const n=x+(front||back?0:5),ear=walking?sway*3:Math.sin(phase);
  if(quill&&action==='dodge'){
   spikes(g,0,-23,s.evo===1?moon:honey,1);ball(fur,0,-23,17,17);
   for(let i=0;i<4;i++)gem(silk,Math.cos(phase+i*1.57)*12,-23+Math.sin(phase+i*1.57)*12,3);
   return
  }
  // Independent tail joints. A hopping roo balances on its tail between landings.
  if(roo||tiger||devil||quokka){
   const v=base+10+ear*2;
   tube(fur,roo?11:6,0,base+4,-17,base+10,-30,v);
   tube(fur,roo?7:4,-28,v,-39,v-(roo?0:10),-48,v-(roo?6:13)-ear*2);
   line(fur[6],1,-12,base+6,-26,v-3,-38,v-(roo?2:11));
   if(tiger)for(let j=0;j<4;j++)line(black[1],3,-15-j*5,v-3,-13-j*5,v+2)
  }
  if(plat){
   tube(bark,13,-5,base+4,-30,base+7);ball(fur,-32,base+4+ear*2,18,10,2);
   for(let j=0;j<3;j++)line(bark[5],1,-47+j*3,base+3+ear*2,-33+j*3,base+ear*2)
  }
  if(id>=3&&s.evo>=0)mantles[id](g,s,lean,base,Math.round(2*sway));
  if(quill)spikes(g,-11,base-7,s.evo===1?moon:honey,s.atk*4);
  const leg=bird?bronze:cass?steel:fur;
  for(const d of [-1,1]){
   const kick=cass&&d===1?atk:0,stride=roo?sway*(walking?8:0):d*step*(cass?1.45:.77);
   const px=d*9+stride+kick*19,py=-5-lift-Math.max(0,stride*.57)-kick*14;
   tube(leg,cass?6:9,d*8,base+6,px-3,py-6,px,py);
   if(roo)ball(fur,px-4,py-8,7,9,1);
   ball(plat?bronze:leg,px+3,py,roo?11:7,4);
   for(let j=0;j<3;j++)line(cass?ivory:leg[6],2,px+j*3,py-1,px+2+j*3,py+2)
  }
  const wind=ear*2-5*atk;
  if(!bird&&!quill){
   poly(silk[1],lean,base-11,-15,base-8,-37,base+4+wind,-28,base+3+wind,-33,base+10+wind,lean,base+11);
   line(silk[4],4,-9,base-5,-22,base+2+wind,-30,base+4+wind);
   line(silk[6],1,-8,base-8,-26,base+wind)
  }
  if(roo&&s.evo>=0)rooMantle(g,s,base,ear);
  if(bird)wing(g,lean+9,base,1,fur,s);
  ball(fur,lean,base+2,plat?20:16,15,2);
  ball(back?silk:metal,lean,base+3,15,12);
  line(bark[1],5,lean-10,base-5,lean+9,base+12);
  line(bronze[6],1,lean-8,base-6,lean+11,base+10);
  if(devil)line(snow[5],4,-12,base-3,lean,base+6,13,base-4);
  if(tiger)for(let i=0;i<3;i++)line(black[2],3,-11+i*5,base-4,-8+i*5,base+7);
  if(quokka){ball(bark,-13,base+1,9,10);ball(bronze,-15,base-2,7,6);ball(bark,-15,base-2,4,4)}
  if(bird)wing(g,lean-9,base,-1,fur,s);
  else if(cass){
   for(let i=0;i<7;i++)poly(black[3+i%3],-2,base-9,-15-i*2,base+i*3,-8,base+9);
   tube(blue,12,lean,base-3,x,y);tube(ruby,5,x+2,y+5,x-4,base-6,x+2,base+2)
  }else{
   const hx=lean+16+atk*8,hy=base+6-atk*8;
   tube(metal,8,lean+11,base-5,hx,hy);ball(metal,lean-13,base-1,8,8);
   ball(fur,lean-14,base+7,5,5);gem(accent,lean-13,base-1,3);
   if(roo){
    const a=atk*1.48+step*.035;
    tube(bronze,6,hx+Math.sin(a)*17,hy-Math.cos(a)*17,hx,hy,hx+16*Math.cos(a),hy+16*Math.sin(a));
    line(ivory,2,hx+Math.sin(a)*15-1,hy-Math.cos(a)*15,hx-1,hy,hx+14*Math.cos(a),hy+14*Math.sin(a))
   }else if(koala||quokka){
    tube(bark,4,hx-4,base+18,hx+3,base-13,hx+8,base-21);
    gem(accent,hx+6,base-20,5);
    if(koala)for(let i=0;i<4;i++)poly(fern[4+i%3],hx+6,base-22,hx+1+i*5,base-38+i*3,hx+10,base-25);
    else for(let i=0;i<8;i++){let a=i*Math.PI/4+phase*.25;line(honey[6],2,hx+6+7*Math.cos(a),base-20+7*Math.sin(a),hx+6+11*Math.cos(a),base-20+11*Math.sin(a))}
   }else if(plat){
    ball(jade,hx+4,hy,7,8);box(jade[5],hx+1,hy-10,7,6);box(bronze[6],hx,hy-11,9,3);ball(snow[6],hx+2,hy-3,2)
   }else if(devil||tiger||quill){
    for(let i=-1;i<=1;i++)poly(tiger?jade[6]:ivory,hx,hy+4*i-3,hx+14+atk*5,hy+4*i-5,hx+5,hy+4*i+2)
   }
   ball(fur,hx,hy,5,4)
  }
  ball(silk,lean,base-5,17,6);line(silk[6],2,lean-13,base-5,lean+1,base-1,lean+13,base-5);gem(accent,lean+3,base,3);
  if(roo||tiger||devil||koala||quokka)for(let d of [-1,1]){
   const xx=x+d*(koala?16:11);
   if(roo||tiger){
    const top=y-(roo?29:17)+ear*d;
    poly(ink,xx-6,y-8,xx+5*d,top-3,xx+6,y-7);
    poly(fur[5],xx-5,y-7,xx+5*d,top,xx+5,y-6);
    line(bark[2],3,xx,y-7,xx+4*d,top+5)
   }else{
    ball(fur,xx,y-10,koala?11:7,koala?11:8,2);ball(devil?ruby:bark,xx,y-10,koala?7:4,koala?7:5);
    if(koala)for(let j=0;j<7;j++)line(snow[4+j%3],2,xx+d*7,y-15+2*j,xx+d*12,y-16+2*j)
   }
  }
  if(bird){
   for(let j=0;j<6;j++){
    const h=13+j*2+atk*6;
    poly(honey[3],x-8,y-5,x-24+j*5+ear,y-h-3,x-13+j*4,y-7);
    line(flame[6],3,x-6+j*2,y-8,x-13+j*3,y-13,x-23+j*5+ear,y-h)
   }
  }
  if(cass){
   poly(bark[2],x-12,y,x-9,y-24+ear,x,y-20,x+10,y-5);
   line(bronze[5],3,x-9,y-9,x-8,y-21+ear,x-3,y-18,x+8,y-5);
   line(bronze[7],1,x-6,y-17+ear,x-3,y-10)
  }
  const cheek=cass?blue:fur;
  ball(cheek,x,y,cass?12:quill?14:17,cass?10:14,1.6);
  if(tiger){
   for(let j=-1;j<=1;j++)poly(black[2],x+5*j-2,y-13,x+5*j+2,y-13,x+5*j,y-5);
   line(jade[6],2,x-12,y+3,x-7,y+5)
  }
  if(!back){
   if(!plat&&!bird&&!cass&&!quill&&!koala)ball(muzzle,n,y+6,11,6);
   for(let d of [-1,1]){
    if(!front&&d>0&&(cass||bird||quill))continue;
    let xx=n+d*(cass||bird?4:8);
    eye(xx,y-1,3,null,blink);
    line(devil?ruby[5]:cheek[6],2,xx-3,y-6-d,xx+3,y-6+d)
   }
   if(bird||cass){
    const end=n+(front?4:cass?19:13);
    poly(ink,n-2,y,n+5,y-4,end,y+4,end-3,y+(cass?5:11),n+1,y+6);
    line(steel[5],2,n,y,n+5,y-2,end-1,y+4);
    if(bird)ball(honey[6],n-10,y+4,4,2)
   }else if(plat){
    ball(bronze,n+4,y+6,16,6);line(ink,1,n-8,y+8,n+5,y+10,n+17,y+8);
    box(ink,n+8,y+3,2,1);box(ink,n+4,y+3,2,1)
   }else if(quill){
    tube(bark,6,n,y+2,n+(front?2:18),y+10);ball(ink,n+(front?2:18),y+10,3)
   }else{
    const snout=n+(front?0:roo||tiger?6:2);
    if(roo||tiger)ball(muzzle,snout,y+4,9,5);
    ball(ink,snout,y+3,koala?5:4,koala?8:3);box(steel[5],snout-2,y+(koala?-2:1),3,2);
    if(devil){ball(ink,snout,y+9,10,3+atk*2);for(let j of [-1,1])line(ivory,2,snout+6*j,y+6,snout+6*j,y+10)}
    if(quokka)line(ink,2,n-6,y+7,n+1,y+10,n+7,y+6)
   }
  }else line(cheek[5],2,x-9,y-4,x-4,y-9,x+4,y-7);
  if(quokka)for(let k=0;k<5;k++)ball(k%2?fern:honey,x-14+k*3,y-12+k%2,3);
  regalia(g,id,s,x,y-14)
 }

 const turns=new WeakMap();
 const cadence=[11,13,15,10,9,10,16,14,13,14];
 function state(id,t,walking,p){
  const dead=p.dead||0,cast=p.cast||0;
  const action=dead?'fall':p.won?'win':p.ascend?'rise':p.dash>0?'dodge':p.flash>.08?'hit':p.flash>0?'stagger':cast>0?'cast':p.swing>0?'strike':walking?'run':'idle';
  const speed=action==='idle'?3:cadence[id];
  const part={fall:dead,win:p.won,rise:1-p.ascend/1.1,dodge:1-p.dash/.19,hit:(.22-p.flash)/.14,stagger:1-p.flash/.08,cast:1-cast/.45,strike:1-p.swing/.23};
  let f=part[action]===undefined?Math.floor(t*speed)%8:clamp(Math.floor(part[action]*8),0,7);
  if(p.coarse)f&=6;
  const vertical=Math.abs(p.dy)>.76&&!['strike','cast'].includes(action);
  const facing=vertical?p.dy<0?'back':'front':'side';
  return {f,action,facing}
 }
 function pose(id,evo,skin,{f,action,facing}){
  const phase=f*Math.PI/4,step=action==='run'?Math.round(7*Math.sin(phase)):0;
  const atk=action==='strike'?Math.sin(Math.PI*(f+1)/9):action==='cast'?[.15,.45,.9,1,1,.84,.6,.3][f]:action==='win'?f/8:action==='rise'?Math.sin(Math.PI*f/7):0;
  const down=action==='fall'?f/7:0;
  const b=Math.round((action==='run'?-2*Math.abs(Math.sin(phase)):Math.sin(phase))+(action==='hit'?3:action==='dodge'?7:action==='cast'?f<2?4:-3:0)+down*12-(action==='rise'?atk*8:0));
  const lean=action==='hit'?-Math.max(2,6-f):action==='stagger'?Math.round(-2+2*f/7):action==='dodge'?6:action==='fall'?-6*down:Math.round(atk*(id===6?8:3));
  const angle=action==='strike'?[.15,.54,1.11,1.56,1.82,1.38,.87,.56][f]:action==='cast'?[-.08,-.08,1.71,1.85,1.63,1.17,.84,.62][f]:action==='win'?.1:.48+step*.019;
  const metal=skin?bronze:evo>=0?crests[id][evo]:[bronze,bark,blue,bark,fern,bronze,steel,honey,steel,steel][id];
  return {f,b,step,lean,atk,down,angle,action,phase,front:facing==='front',back:facing==='back',blink:action==='idle'&&f===7||down>.4,
   silk:skin?shade:evo>=0?metal:scarves[id],metal,accent:skin?jade:evo>=0?crests[id][evo]:scarves[id],evo,skin,fire:evo===2?moon:flame}
 }
 const painters=heroes.map((_,i)=>i?(g,s)=>animal(g,s,i):wombat);
 function frame(id,e,skin,a){
  const k=['hero',id,e,skin,a.f,a.facing,a.action].join('/');
  return cell(k,136,128,104,g=>painters[id](g,pose(id,e,skin,a)))
 }
 function draw(c,id,e,x,y,size,t,walk,dir,p={}){
  if(!painters[id])return false;
  const a=state(id,t,walk,p),skin=!!p.skin;
  if(p.anchor){
   const prior=turns.get(p.anchor);
   if(!prior||prior.dir!==dir||t<prior.time)turns.set(p.anchor,{time:t,dir,changed:!!prior});
   const now=turns.get(p.anchor);
   if(now.changed&&t-now.time<.068&&a.action==='run'&&a.facing==='side')a.facing='front'
  }
  const img=frame(id,e>=0&&e<3?e:-1,skin,a);
  c.save();
  if(p.dead)c.globalAlpha*=Math.min(1,(1-p.dead)*3);
  const z=size/[65,71,75,51,62,56,61,61,76,62][id];
  if(p.outline)battleArt.outlined(c,img,x,y,z,dir,p.flash,t);
  else blit(c,img,x,y,z,dir);
  c.restore();return true
 }
 return {draw,state,frame,cadence}
})();
