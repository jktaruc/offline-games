// Bush Guardians • regalia for nine guardians, painted and animated at native
// sprite resolution. Only used poses are cached. The oldest strip is recycled
// when the 24-strip budget (about 4.4 MiB) fills.
(function () {
'use strict';
const W=88,H=68,X=43,Y=60,N=W*H,stripLimit=24;
const heights=[26,36,32,26,32,32,27,30,36];
const panels=new Map();
let scratch, pen;
const lookup=new Uint32Array(32), fill=new Uint32Array(N), edge=new Uint8Array(N);
const rgba=h=>{const n=parseInt(h,16);return ((n>>16)+((n>>8&255)<<8)+((n&255)<<16)+0xff000000)>>>0};
const ink=rgba('19142b'), white=rgba('fffce3'), gold=rgba('ffc13b'), lemon=rgba('fff190'), rose=rgba('ff4745'), green=rgba('5ad08e');
const palettes=[
 ['510f30 96233c d72b3d ff6c42 ffce70','112443 254774 4486b0 95e5ff e8ffff','3a1730 702239 e55021 ff9826 fff375','243133 425548 50923d abdb56 fdf399'],
 ['06364c 03616f 03ab97 6df4c6 e2ffb6','333058 794123 e08a18 ffd828 fffff0','123e61 0c7278 12be96 75ffcf ecffeb','531639 932541 e45328 ffa524 fff483'],
 ['152448 23477b 3d81c3 81daef fde9a0','241844 472c8d 8d62e5 e79fff fff6c1','183566 1560a9 16ade3 87fcff f4ffff','7a1340 b9262c f76717 ffc01a fff692'],
 ['073853 076068 1cb488 95ffba e5ffcc','221545 493178 7c38be aeec41 ecff8c','143560 105e96 08b4c8 56fcf6 f4ffda','131435 343175 72269e c23bfd 9dfffc'],
 ['093136 155550 188268 46dda4 ddff8b','352835 79432b 498221 97c941 efffb0','201749 392c83 615cd8 b9a2ff fff6c0','103649 126466 14a193 78efb7 e3ffb0'],
 ['162844 214787 2881c3 76e6fa fff2bd','302631 354f37 668911 add527 ffe780','211953 353ea4 145fe9 4ae6ff ffffea','3c1530 8d1a42 e53c43 fbb058 fffdcf'],
 ['44152b 8e1231 ee3e33 ff7e4d ffe09c','41062e 87102d d41040 ff5254 ffe6b5','481532 8a2121 db4717 ff9012 ffee50','180f37 33226a 7344cf aa84fd d8ffff'],
 ['594122 66851f 99c529 ffd439 ffff88','11384e 0e6c80 07b4b0 58f8c9 e1fff2','5c2e2d a15c22 fc9c17 ffd73b fffbb6','481938 893928 d5780f ffcc20 fff7a3'],
 ['15366f 1e6294 1b95d2 4fe4f9 c1feff','102643 394c6a 717fc1 b4caff eefff6','0d3741 026358 0caa74 8adb44 ffff7d','172049 32367a 4c5bd3 66d6ff ebfdff']
].map(row=>row.map(s=>s.split(' ').map(rgba)));
// Primary fabric and trim are re-dyed at the loom. Keep skin, eyes, snouts and
// white markings in the original species colours for readability at small sizes.
const fabrics=[
 '8a2344 c62641 f34d42 ff8564',
 '0b4556 097777 00b1a1 55e7bc b9ffcf',
 '594964 786981 abc8d1 def3ee fffff0',
 '0b4556 097777 00b1a1 55e7bc b9ffcf',
 '10404b 166364 15877a 56f4ce a4dc4c',
 '102d53 174e96 1c82de 4eb7fa 88ebff',
 '711e42 a02c3f de363a ff6852 f79790',
 '10404b 25623e 559830 a4dc4c eeff92',
 '102d53 174e96 1c82de 4eb7fa 88ebff'
].map(s=>s.split(' ').map(rgba));
// The mastery dye changes equipment and its embroidery. Preserve an animal's
// eye, muzzle and fur colours. The form keeps its original weapon silhouette.
const rareDyes=[
 '111f50 2b497b 078eae 5eefd9 dcfff2', // Opal Knight
 '44153d 881b43 d13a39 ff9431 fff198', // Red Desert
 '171337 282358 5146a5 9987ff e3dcff', // Midnight Wing
 '48204e 93255b db4765 ff9b6f fff5ab', // Sunlit Reef
 '491b3a 96274c df476e ff98be fff2c1', // Rose Gum
 '283859 506598 9fbaca ccebdd ffffe3', // Pearl Guard
 '112857 205288 1baad3 85e7ff f2ffff', // Winter Fang
 '2a1950 6b297d a146c2 f180e4 ffffaf', // Dusklight
 '0c3042 0a5c5c 0baf80 73eba9 e9ff81'  // Emerald Gale
].map(s=>s.split(' ').map(rgba));
let D,S,M,L,B;
function dot(c,x,y){const k=(y+Y)*W+x+X;if(k<0||k>=N)return;fill[k]=c;edge[k]=1}
function box(c,x,y,w,h){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(c,x+i,y+j)}
function oval(c,x,y,w,h=w){
 for(let j=-h;j<=h;j++){
  let r=Math.floor((w+.36)*Math.sqrt(1-(j/(h+.32))**2));box(c,x-r,y+j,2*r+1,1)
 }
}
function line(c,x,y,...points){
 dot(c,x,y);
 for(let i=0;i<points.length;i+=2){
  const a=points[i],b=points[i+1],dx=a-x,dy=b-y,r=Math.max(Math.abs(dx),Math.abs(dy));
  for(let j=1;j<=r;j++)dot(c,x+Math.round(j*dx/r),y+Math.round(j*dy/r));
  x=a;y=b;
 }
}
function poly(c,...pts){
 let lo=64,hi=-64;
 for(let i=1;i<pts.length;i+=2){lo=Math.min(lo,pts[i]);hi=Math.max(hi,pts[i])}
 for(let y=lo;y<hi;y++){
  let cuts=[];
  for(let a=0,b=pts.length-2;a<pts.length;b=a,a+=2){
   const y0=pts[a+1],y1=pts[b+1];
   if((y0>y)!==(y1>y))cuts.push(Math.round(pts[a]+(y-y0)*(pts[b]-pts[a])/(y1-y0)))
  }
  cuts.sort((a,b)=>a-b);
  for(let j=0;j<cuts.length;j+=2)box(c,cuts[j],y,cuts[j+1]-cuts[j]+1,1)
 }
 line(c,...pts,pts[0],pts[1])
}
function star(x,y,r=2,c=B){box(c,x-r,y,2*r+1,1);box(c,x,y-r,1,2*r+1);dot(white,x,y)}
function gem(x,y,r=3,c=L){
 poly(ink,x-r,y,x,y-r-1,x+r,y,x,y+r+1);
 poly(c,x-r+1,y,x,y-r,x+r-1,y,x,y+r);
 line(white,x-r+2,y,x,y-r+1);dot(white,x,y)
}
function ribbon(x,y,w,v){
 let a=x-w;
 poly(D,x,y,x-6,y-2,a+5,y+v-1,a,y+v-4,a+2,y+v,a,y+v+2,a+7,y+v+4,x-5,y+3,x,y+4);
 poly(M,x,y,x-6,y-1,a+5,y+v,a+1,y+v-2,a+4,y+v+1,a+2,y+v+2,a+7,y+v+2,x-4,y+2);
 line(L,x-2,y,x-6,y-1,a+4,y+v,a+1,y+v-2);line(S,a+4,y+v+2,a+9,y+v+2,x-5,y+2);
 oval(D,x,y+1,2);box(L,x-1,y-1,2,2)
}
function shield(x,y,r=6){
 poly(ink,x-r,y-4,x,y-7,x+r,y-4,x+r-1,y+3,x,y+8,x-r+1,y+3);
 poly(gold,x-r+1,y-3,x,y-6,x+r-1,y-3,x+r-2,y+3,x,y+7,x-r+2,y+3);
 poly(D,x-r+2,y-2,x,y-5,x+r-2,y-2,x+r-3,y+3,x,y+5,x-r+3,y+3);
 poly(M,x-r+2,y-2,x,y-5,x,y+4,x-r+3,y+3);
 line(lemon,x-r+1,y-4,x,y-6,x+3,y-5);gem(x,y,3,B)
}
function leaf(x,y,dx,dy,c=M){
 let u=x+(dx>>1),v=y+(dy>>1),end=x+dx,tip=y+dy;
 poly(D,x,y,u-1,v-3,end,tip,u+1,v+3);
 poly(c,x,y,u-1,v-2,end,tip,u+1,v+1);line(L,x,y,u,v-1,end,tip);dot(B,end,tip)
}
function flame(x,y,n,v){
 poly(S,x-4,y-2,x-4,y-n+6,x-2,y-5,x+v,y-n,x+2,y-6,x+4,y-9,x+3,y-2,x,y);
 poly(M,x-3,y-3,x-3,y-6,x-1,y-4,x+v,y-n+2,x+2,y-5,x+3,y-7,x+2,y-2,x,y-1);
 poly(L,x-2,y-2,x+1,y-8,x+2,y-2,x,y);line(B,x,y-1,x,y-4);dot(L,x+v-2,y-n-2)
}
function wing(x,y,d,v,spread=0){
 for(let j=2;j>=0;j--){
  let a=x+d*(20-j*3+spread),b=y-13+v+j*6;
  poly(D,x,y+j,a,b,a-3*d,b+6,x+d*6,y+3+j*2,x,y+j+2);
  poly(M,x,y+j,a,b,a-4*d,b+4,x+6*d,y+2+j*2);
  line(L,x+d,y+j,x+d*6,y-3+j*2,a,b);
  line(B,a,b,a-4*d,b+3)
 }
}
function crown(x,y,r=7){
 poly(ink,x-r,y,x-r-1,y-7,x-4,y-4,x,y-10,x+4,y-4,x+r+1,y-7,x+r,y,x,y+2);
 poly(gold,x-r+1,y,x-r,y-5,x-3,y-2,x,y-8,x+3,y-2,x+r,y-5,x+r-1,y,x,y+1);
 line(lemon,x-r+1,y-4,x-3,y-2,x,y-7,x+2,y-3);
 line(lemon,x-r+1,y,x,y+1,x+r-1,y);gem(x,y-2,2,M)
}
function shard(x,y,dx,dy,r){
 let a=x+dx,b=y+dy;
 poly(D,x-r,y,a,b,x+r,y,x,y+4);poly(M,x-r+1,y,a,b,x+r-1,y,x,y+2);
 poly(L,x-r+1,y,a,b,x,y-1);line(B,x-r+1,y-2,a,b);dot(white,x,y)
}
function bolt(x,y,d,n){
 const a=x+d*5,b=y-n;
 poly(D,x,y,x+2*d,y-7,x-2*d,y-6,a,b,a-d,y-10,a+3*d,y-11);
 line(L,x,y,x+4*d,y-9,x,y-8,a,b);
 line(B,x+d,y-1,x+5*d,y-10,x+d,y-9,a,b);dot(white,a,b)
}
function moon(x,y,r){
 // Hollow crescent with preserved transparency.
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
  const l=i*i+j*j,k=(i-3)**2+(j+2)**2;
  if(l<=r*r&&k>(r-1)**2)dot(l>(r-1)**2?D:k>r*r?L:B,x+i,y+j)
 }
 dot(white,x-r+1,y);star(x+3,y-3,2)
}
function sun(x,y,r,t){
 for(let j=0;j<12;j++){
  let a=j*Math.PI/6+t*.15,dx=Math.cos(a),dy=Math.sin(a);
  const v=r+(j%2?3:5);
  line(L,x+Math.round(dx*r),y+Math.round(dy*r),x+Math.round(dx*v),y+Math.round(dy*v))
 }
 oval(D,x,y,r+1);oval(L,x,y,r);oval(M,x,y,r-2);oval(B,x,y,r-4)
}
function cap(x,y,v){
 ribbon(x-3,y-2,10,v);
 poly(ink,x-11,y+3,x-10,y-3,x-6,y-7,x+1,y-9,x+6,y-7,x+9,y-2,x+9,y,x+3,y+1,x-4,y+1,x-8,y+5);
 poly(S,x-10,y+2,x-9,y-3,x-5,y-7,x,y-8,x+5,y-6,x+8,y-2,x+8,y-1,x-5,y,x-8,y+3);
 poly(M,x-9,y,x-8,y-4,x-3,y-6,x,y-7,x+4,y-5,x+7,y-2,x-4,y-2,x-7,y+1);
 line(L,x-8,y-3,x-5,y-6,x,y-7,x+3,y-6);line(B,x-6,y-5,x-3,y-6);
 line(gold,x-8,y+3,x-4,y,x+4,y,x+9,y-1);gem(x+1,y-1,3)
}
function wisp(x,y,v){
 poly(S,x-3,y,x-5,y-6+v,x+1,y-4,x+3,y,x+2,y+3,x-2,y+3);
 oval(L,x,y,3);line(B,x-4,y-5+v,x-2,y-2,x+1,y-2);dot(D,x-1,y);dot(D,x+2,y)
}
function bee(x,y,v){
 oval(B,x-1,y-2-v,1,2);oval(white,x+2,y-2+v,1,2);
 oval(ink,x,y,4,2);box(gold,x-2,y-1,2,3);box(L,x+1,y-1,2,3);dot(white,x+2,y-1)
}
const bobSeq=[0,1,2,1,0,1,2,1],wagSeq=[0,1,1,0,-1,-1,0,0],hopSeq=[0,1,3,4,4,3,1,0];
// Bespoke accessories sit outside each face and move with the body. They
// are baked into the strip, so equipping a skin adds no draw calls per frame.
function regalia(id,dy,t,v,w,s){
 switch(id){
  case 0:
   // Faceted opal pauldron, scalloped gold edging.
   shield(-12,dy-11,6);
   for(let j=0;j<3;j++)shard(-16+j*3,dy-16,-5+j,-6-j+v,2);
   gem(-12,dy-11,4,L);break;
  case 1:
   // Flowing pennants on the far shoulder.
   ribbon(-4,dy-22,23,w-3);ribbon(-5,dy-18,17,w+3);
   line(gold,-22,dy-22+w,-17,dy-21+w,-12,dy-22);
   gem(-5,dy-19,3);break;
  case 2:
   moon(-18,dy-22+w,6);
   line(gold,-6,dy-14,0,dy-10,7,dy-13);
   gem(1,dy-10,3);star(-14,dy-30+v,2);break;
  case 3:
   // A coral branch growing up the rear guard.
   for(let i=0;i<3;i++){
    let x=-13-i*3,y=dy-15-i*2;
    line(D,x+2,y+4,x,y-1,x,y-7+v);
    line(M,x+1,y+4,x-1,y-1,x-1,y-8+v);
    line(L,x-1,y-3,x-4,y-6+v,x-4,y-8+v);
    oval(B,x-1,y-8+v,1)
   }
   gem(-11,dy-14,3);break;
  case 4:
   for(let d of [-1,1]){
    let x=12*d+s,y=t-24;
    leaf(x,y,d*7,-6+v,green);
    for(let [a,b] of [[3,0],[-3,0],[0,-3],[0,3]])oval(M,x+a,y+b,2);
    oval(L,x,y,3);oval(gold,x,y,1);dot(white,x-1,y-1)
   }
   break;
  case 5:
   for(let i=0;i<4;i++)shard(-10+i*3,dy-17,-8+i,-7-i,2);
   shield(-5+s,dy-9+s,6);gem(-5+s,dy-9+s,3,B);
   line(L,5+s,t-23+s,1+s,t-29+s,-7,t-31+w);break;
  case 6:
   for(let j=0;j<3;j++)shard(-9+j*3,dy-17,-8+j,-8-j+w,3);
   line(gold,-10,dy-14,-7,dy-12,-4,dy-13);
   gem(-6,dy-13,3);break;
  case 7:
   for(let j=-1;j<=1;j++)leaf(j*4,t-23,j*5,-6+v-Math.abs(j));
   gem(0,t-23,3,gold);star(-15,t-17+w);break;
  case 8:
   for(let j=0;j<3;j++)leaf(-5,dy-14+j*2,-16-j,-10+j*5+w);
   gem(-7,dy-14,3);line(gold,-9,dy-12,-6,dy-10,0,dy-13);
   shard(4+s,t-32+s,-5,-9+v,3);break
 }
}
function paint(id,e,frame,run,atk,source,skin){
 fill.fill(0);edge.fill(0);
 const dyes=skin?rareDyes[id]:palettes[id][e+1];
 [D,S,M,L,B]=dyes;
 const v=wagSeq[frame],w=run?v*2:v,f=frame*.785398,s=atk;
 const idle=!run&&frame>1&&frame<5?-1:0;
 let dy=run?-bobSeq[frame]:0;
 if(id===0&&run)dy=-Math.min(1,bobSeq[frame]);
 if(id===1)dy=-(run?hopSeq[frame]:0)-s;
 if(id===2)dy=run||s?-(4+[-1,-2,-1,0,1,2,1,0][frame]+(s?2:0)):0;
 if(id===7)dy=-(run?[2,1,0,1,2,1,0,1][frame]:0)-s;
 const t=dy+idle;
 // Behind the figure. These shapes carry most of the silhouette at thumbnail size.
 switch(id){
  case 0:
   ribbon(-4,-12+dy,20,-3+w);
   if(e===0){
    for(let i=0;i<3;i++)shard(-13+i*4,-14+dy,-6+i,-10-i,4)
   }else if(e===1){
    for(let i=0;i<4;i++)flame(-15+4*i,-13+dy,13+(i%2?5:0)+v,1+w)
   }else if(e===2){
    shard(-13,-14+dy,-7,-17,6);shard(-9,-16+dy,-2,-20,5);
    for(let d of [-1,1])shard(7+d*6,-19+dy,6*d,-12,3)
   }
   break;
  case 1:
   if(e===0){
    bolt(-9,-15+dy,-1,18+w);bolt(-18,-8+dy,-1,14-v);
   }else if(e===1){
    wing(-4,-16+dy,-1,w*2,s+3);ribbon(-4,-12+dy,17,3+w)
   }else if(e===2){
    sun(-9,-25+dy,8,f*.6);ribbon(1,-18+dy,22,w)
   }
   if(e!==2)ribbon(1,-18+dy,e===-1?17:21,w-2);
   break;
  case 2:
   if(e===0){
    for(let d of [-1,1]){bolt(d*14,-16+dy,d,17+w);bolt(d*16,-10+dy,d,11-w)}
   }else if(e===1){
    for(let d of [-1,1])for(let i=0;i<3;i++)shard(4*d,-8+dy, d*(9+i*6),-22+i*7+w,4)
   }else if(e===2){
    sun(1,-20+dy,15,f);
    for(let d of [-1,1])wing(4*d,-12+dy,d,2*w,2+s);
    for(let j=0;j<3;j++)flame(-17+j*5,-6+dy,12+w+j,w)
   }
   if(e!==2)ribbon(-1,-14+dy,16,w-1);
   break;
  case 3:
   if(e===0){
    for(let i=0;i<3;i++)shard(-10+4*i,-10+dy,-9+i*2,-19+3*i+v,5)
   }else if(e===1){
    for(let j=0;j<3;j++){
     let x=-23+6*j,y=-14+dy+w-4*j;
     poly(S,x,y+7,x-1,y+1,x+1,y-4,x+6,y-6,x+9,y-3,x+5,y-3,x+6,y+3,x+10,y+7);
     line(L,x,y+4,x,y,x+3,y-4,x+6,y-5,x+8,y-3);dot(B,x+6,y-4)
    }
   }else if(e===2){
    for(let j=0;j<3;j++){
     let y=-10+dy-j*3,x=-23+4*j-v;
     line(D,-4,y,x+3,y-9,x,y-16+w,x+4,y-13+v);
     line(L,-4,y-1,x+4,y-9,x+1,y-15+w);star(x+3,y-15+w,2)
    }
   }
   ribbon(-4,-17+dy,13,w);
   break;
  case 4:
   if(e===0){
    for(let d of [-1,1]){
     const x=11*d,y=t-28;
     for(let i=-1;i<=1;i++)line(i===0?gold:D,x+i,y+6,x+d*5+i,y-5,x+d*5+i,y-10);
     line(gold,x+d*5,y-5,x+d*10,y-8,x+d*10,y-11);
     leaf(x+d*4,y-8,-d*6,-5+v);leaf(x+d*8,y-7,d*6,-2+v)
    }
   }else if(e===1){
    moon(-7,t-26,14);star(-21,t-33+v,3)
   }else if(e===2){
    for(let k=0;k<4;k++)leaf(-6,-10+dy,-16-k*2,-18+6*k+w,k%2?S:M)
   }
   ribbon(-5,dy-11,16,w+2);break;
  case 5:
   if(e!==-1)for(let j=0;j<5;j++){
    let x=-13+5*j,y=dy-13;
    let dx=j*5-14,ty=(e===2?-31:-27)+Math.abs(2-j)*5-s*2;
    shard(x,y,dx,ty,e===1?6:e===2?3:5);
    if(e===0)leaf(x+dx,y+ty+5,6,-6+v)
   }
   if(e===-1)ribbon(-3,-12+dy,16,w+1);
   break;
  case 6:
   if(e===0){
    sun(-9,-20+dy,12,f);oval(D,-7,-20+dy,10);oval(S,-8,-19+dy,8);
    moon(-10,-22+dy,11);star(-9,-27+dy,3);
   }
   if(e===1){
    for(let j=0;j<4;j++)flame(-14+j*4,dy-11,14+v+s*2+(j%2)*6,2+w)
   }else if(e===2){
    wing(-5,-14+dy,-1,2*w,s);
    shard(-6,-10+dy,-17,-7-w,3)
   }
   ribbon(-2,-15+dy,15,w+2);break;
  case 7:
   if(e===0)for(let d of [-1,1])wing(d*5,-12+dy,d,w*2,s);
   if(e===1)sun(0,t-20,16,f);
   if(e===2)for(let j=0;j<4;j++){
    const x=-13-(j%2)*5,y=t-22+Math.floor(j/2)*9+(j%2)*4;
    poly(S,x-5,y,x-3,y-4,x+2,y-4,x+5,y,x+2,y+4,x-3,y+4);
    line(gold,x-5,y,x-3,y-4,x+2,y-4,x+5,y,x+2,y+4,x-3,y+4,x-5,y)
   }
   ribbon(-6,-11+dy,12,w+1);break;
  case 8:
   if(e===0){
    for(let j=0;j<3;j++)shard(-2,-15+dy,-21+j*2,-14+j*6+v,4);
   }else if(e===1){
    for(let j=0;j<4;j++)leaf(-3,-17+dy,-11-3*j,-18+6*j+w,j%2?green:M)
   }else if(e===2){
    wing(-4,-16+dy,-1,2*w,2+s);bolt(-12,-18+dy,-1,18+w);
    bolt(-7,-19+dy,-1,21-w)
   }
   ribbon(1,-20+dy,18,w);break;
 }
 // Silhouette, with palette swaps restricted to the outfit.
 const srcPalette=fabrics[id],accent=id===2;
 if(e>=0||skin)for(let j=0;j<srcPalette.length;j++)lookup[j]=dyes[j];
 for(let j=0;j<N;j++)if(source[j]){
  let p=source[j];
  if(e>=0||skin){
   let k=srcPalette.indexOf(p);
   if(k>=0&&(!accent||j%W<X-4||j>W*(Y-14+dy)))p=lookup[k];
   if(id===5&&j<W*(Y-13+dy)&&j%W<X+5){
    if(p===0xff30ccff)p=L;else if(p===0xff7bf1ff)p=B;
   }
  }
  fill[j]=p;edge[j]=0
 }
 // Foreground gear follows each species’ individual pose.
 switch(id){
  case 0:{
   const a=5+s,b=-19+t+Math.min(s,2);
   if(e===0){
    cap(a,b,v);shield(-10,-10+dy,8);
    line(B,a-8,b+2,a-6,b,a-3,b)
   }else if(e===1){
    flame(a-3,b-2,13,w);flame(a+2,b-3,10,-v);
    line(D,a-8,b,a-1,b+1,a+6,b);line(gold,a-7,b-1,a-1,b,a+6,b-1);gem(a,b,3);
    for(let j=0;j<3;j++)shard(-13+j*3,-9+dy,-4,-6-j,3)
   }else if(e===2){
    poly(D,a-10,b,a-5,b-5,a+2,b-6,a+8,b-3,a+10,b,a,b+2);line(L,a-8,b,a-3,b-4,a+2,b-5,a+7,b-2);
    for(let d of [-1,1])leaf(a+d,b-1,7*d,-6+w);
    gem(a,b-1,4);shield(-9,-10+dy,8);
    for(let j=0;j<2;j++)leaf(-8-j*5,dy-14,-7,-6+j)
   }else{
    poly(D,-14,dy-14,-9,dy-17,-5,dy-14,-8,dy-8,-13,dy-10);
    line(gold,-14,dy-14,-9,dy-16,-6,dy-14);gem(-10,dy-12,2)
   }
   break
  }
  case 1:{
   let dx=run?2:0,z=7+dx,b=t-27;
   if(e===0){
    bolt(z-7,b,-1,10-v);line(D,z-8,b+2,z-4,b-2,z+1,b-2);
    line(gold,z-8,b+1,z-4,b-3,z+1,b-3);gem(z-6,b,2)
    bolt(-9,-5+dy,-1,12+w);star(-13,-22+dy+v,2);
    gem(-3,-10+dy,3);line(B,-6,-10+dy,-8,-8+dy,-6,-8+dy,-7,-6+dy)
   }else if(e===1){
    for(let j=0;j<2;j++)leaf(z-7,b+j*3,-10+j*2,-7+v);
    gem(z-7,b+2,2);
    for(let i=0;i<2;i++)leaf(-3,-7+dy-i*3,-11-i*3,-4+w);
    gem(-3,-8+dy,2,gold)
   }else if(e===2){
    crown(z-4,b-1,5);shield(-3,-11+dy,5)
   }
   // A short curved returning blade held over the front paw.
   let x=5+s+(run?1:0),y=-12+dy;
   poly(D,x-1,y,x+5,y-3-s,x+9,y-s,x+11,y+4-s,x+6,y+1-s,x,y+3);
   line(gold,x-1,y+1,x+5,y-2-s,x+9,y-s,x+10,y+3-s);line(B,x+3,y-s,x+6,y-1-s);dot(M,x+7,y-s);
   if(s)star(x+13,y-s,1+s);break
  }
  case 2:{
   let y=-15+dy;
   if(e===0){
    bolt(-6,y,-1,18+v);line(M,-4,y-10,2,y-12,7,y-10);gem(1,y-11,2)
   }else if(e===1){
    for(let j=0;j<3;j++)shard(2-j*2,y-10,-3-j*2,-11+j*3,3);
    star(-15,y-6+w,3);
   }else if(e===2){
    flame(0,y-9,14+v,w-1);flame(-6,y-7,11-v,-1);
    line(gold,-4,y-10,4,y-12,8,y-10);gem(3,y-11,2);
   }
   line(D,-4,y,0,y+3,7,y+1);line(L,-3,y,0,y+2,7,y);gem(3,y+3,2,e===-1?gold:L);
   if(s)star(17,y-8,1+s);
   break
  }
  case 3:{
   let x=2+s,y=-20+t+s;
   if(e===0){
    for(let j=0;j<3;j++)shard(x+j*3,y-1,-7+3*j,-8-Math.abs(1-j)*2,3);
    for(let j=0;j<3;j++)oval(L,-16+j*4,-8-j*2+dy,1);
   }else if(e===1){
    crown(x+3,y-2,8);shield(-7,-8+dy,6)
   }else if(e===2){
    cap(x+2,y-1,v);moon(-17,-9+dy,6);star(-10,-28+v,2)
   }
   gem(x-5,y+2,3,e===-1?gold:L);
   for(let j=0;j<(s?3:1);j++){
    let px=18+j*3,py=dy-20+v-j*4;
    oval(S,px,py,2);oval(L,px,py,1);dot(white,px-1,py-1)
   }
   break
  }
  case 4:{
   let x=s,y=t-27,tx=21+s,ty=-25+dy-2*s;
   if(e===0){
    for(let d of [-1,1]){
     leaf(x+2*d,y,10*d,-6+w);leaf(x+4*d,y,10*d,-2-v);
     oval(rose,x+d*5,y,1)
    }
    gem(x,y-1,4);leaf(tx,ty,8,-7+w)
   }else if(e===1){
    line(gold,x-9,y+2,x,y-2,x+9,y+2);gem(x,y-1,3);
    moon(tx-1,ty-3,7);
   }else if(e===2){
    poly(D,x-14,y+1,x-8,y-4,x-13,y-12,x-3,y-11,x+7,y-7,x+10,y-2,x+16,y+1,x,y+3);
    poly(S,x-10,y-10,x-4,y-9,x+6,y-6,x+9,y-1,x-6,y-1,x-7,y-6);
    line(L,x-10,y-10,x-2,y-9,x+5,y-6,x+8,y-3);
    line(gold,x-13,y+1,x+1,y,x+12,y+1);gem(x+1,y,3);
    for(let d of [-1,1])leaf(tx,ty,7*d,-6+v)
   }else{
    leaf(x-9,y+4,-8,-5+w);oval(gold,x-9,y+3,2);dot(white,x-10,y+2)
   }
   if(s)star(tx+1,ty,2+s);
   break
  }
  case 5:{
   const x=6+s,y=-22+t+s;
   if(e===0){
    for(let i=0;i<4;i++)leaf(-5-i*2,dy-14+i,-9,-9+i*3+w);
    leaf(x,y,-11,-5);leaf(x,y,-3,-8)
   }else if(e===1){
    shard(x,y,1,-12,4);
    for(let j=0;j<3;j++)shard(-7-j*2,-12+dy,-9+j*4,-9-j*3,4)
   }else if(e===2){
    for(let i=0;i<3;i++)shard(-8,-11+dy,-15-i,-15+i*6,3);
    line(rose,x+2,y-1,x-4,y-6,x-12,y-7-v);
    line(B,x-4,y-7,x-12,y-8-v)
   }
   if(e>=0)gem(x-1,-10+dy+s,4);
   if(s)star(-19-s*2,dy-18-v,2);
   break
  }
  case 6:{
   let x=s+9,y=t-20+s;
   if(e===0){
    line(D,x-6,y,x,y-3,x+7,y);line(L,x-5,y,x,y-2,x+6,y);gem(x,y-2,3);
    for(let j=0;j<3;j++)line(L,-12+j*3,dy-15,-14+j*3,dy-11)
   }else if(e===1){
    for(let d of [-1,1])shard(x+4*d,y-2,6*d,-10,4);
    flame(x,y-2,11+w,-1);
    line(L,x-4,y-2,x,y,x+4,y-2)
   }else if(e===2){
    for(let d of [-1,1])leaf(x+5*d,y,9*d,-8-v);
    gem(x,y-2,3);moon(-8,-13+dy,5)
   }else{
    gem(-3,-14+dy,2,gold)
   }
   if(s)for(let i=0;i<3;i++)line(B,17+i*3,y+11,21+i*3,y+6,22+i*3,y+2);
   break
  }
  case 7:{
   let y=-24+t;
   if(e===0){
    wisp(-16+v,y-5+w,v);wisp(16+v,y-10-w,-v);
    gem(0,y,3);star(0,y-6+v,2)
   }else if(e===1){
    crown(0,y,9);shield(-6,-8+dy,5);star(15,dy-17-s*2,2+s)
   }else if(e===2){
    bee(-18+v,y-6+w,v);bee(15-v,y-8-w,-v);bee(19+w,-12+dy+v,v);
    for(let d of [-1,1]){
     line(D,d*2,y,d*4,y-5,d*7,y-8+v);oval(gold,d*7,y-9+v,2);dot(white,d*7,y-10+v)
    }
    gem(0,y,3,L)
   }
   if(s)star(18+s,y+5-s,3);break
  }
  case 8:{
   let x=5+s,y=t-32+s;
   const step=run?[-2,-1,0,1,2,1,0,-1][frame]:0;
   const ankle=3+step+s*4,heel= -2-(run&&v>0?3:0)-s*4;
   poly(D,0,-12,4,-12,ankle+1,heel-2,ankle+5,heel-1,ankle-1,heel-1);
   line(M,3,-11,ankle,heel-3,ankle+4,heel-1);line(L,ankle-1,heel-4,ankle+2,heel-4);
   poly(D,-10,-17+dy,-5,-21+dy,1,-20+dy,0,-14+dy,-6,-12+dy,-9,-14+dy);
   poly(M,-9,-17+dy,-5,-20+dy,0,-19+dy,-3,-16+dy,-7,-15+dy);
   line(B,-9,-17+dy,-5,-19+dy,-2,-19+dy);
   line(gold,-8,-14+dy,-6,-13+dy,-1,-15+dy);
   if(e===0){
    shard(x,y,-10,-8,4);line(B,x-5,y-3,x,y,x+4,y);
    for(let j=0;j<3;j++)shard(-3,dy-16+j*2,-14-j*2,-4-j,2);
    line(B,ankle+3,heel-1,ankle+10,heel-2,ankle+13,heel-5)
   }else if(e===1){
    for(let d of [-1,1])leaf(x+d*2,y,8*d,-7+w);
    crown(x,y,6);
    for(let j=0;j<3;j++)leaf(1,-16+dy,-12-j*2,-3+j*3,green);
    leaf(ankle-1,heel-3,-5,-4)
   }else if(e===2){
    bolt(x-3,y,-1,11-w);gem(x,y-2,3);star(-14,-26+dy+w,3);
    bolt(ankle-3,heel-3,-1,11+w)
   }
   gem(1,-18+dy,2,e===-1?gold:L);
   if(s)line(B,7+s*5,-2-s*4,10+s*5,-4-s*4,13+s*5,-8-s*4);
   break
  }
 }
 if(skin)regalia(id,dy,t,v,w,s);
 // Add a hand-width outline to the front and back layers only.
 for(let i=W;i<N-W;i++)if(!fill[i]&&(edge[i-1]||edge[i+1]||edge[i-W]||edge[i+W]))fill[i]=ink;
}
function bake(panel,id,e,run,s,frame,skin){
 if(!scratch){
  scratch=document.createElement('canvas');scratch.width=W;scratch.height=H;
  pen=scratch.getContext('2d',{willReadFrequently:true})
 }
 const name=heroes[id].id;
 pen.clearRect(0,0,W,H);
 const time=run?(frame+.1)/13:frame===7?3.27:(frame+.1)/3;
 sprite(pen,name,X,Y,heights[id],time,run,1,s/(id<4?3:2));
 const data=pen.getImageData(0,0,W,H),raw=new Uint32Array(data.data.buffer);
 paint(id,e,frame,run,s,raw,skin);
 raw.set(fill);panel.ctx.putImageData(data,W*frame,0);panel.done|=1<<frame
}
function draw(c,id,e,x,y,size,t,walking,dir,state={}){
 if(typeof guardianArt!=='undefined'&&guardianArt.draw(c,id,e,x,y,size,t,walking,dir,state))return;
 if(id===9)return drawTiger(c,e,x,y,size,t,walking,dir,state);
 if(!(size>0)||!heights[id])return;
 if(!(e>=0&&e<3))e=-1;
 const dead=Math.max(0,Math.min(state.dead||0,1)),dash=(state.dash||0)>0;
 const swing=state.swing||0;
 const s=dead?0:Math.min(id<4?3:2,swing>.115?3:swing>.055?2:swing>0||state.rage>0||dash?1:0);
 const run=!dead&&(walking||dash||id===2&&s>0);
 t=Math.abs(t||0);
 const frame=dead?7:run?Math.floor(t*13)&7:t*3%10>=9.7?7:Math.floor(t*3)%7;
 let key=(((id*4+e+1)*4+s)*2)+(run?1:0)+(state.skin?512:0),panel=panels.get(key);
 if(!panel){
  if(panels.size>=stripLimit){
   const old=panels.keys().next().value;
   panel=panels.get(old);panels.delete(old);panel.done=0
  }else{
   const canvas=document.createElement('canvas');canvas.width=8*W;canvas.height=H;
   panel={canvas,ctx:canvas.getContext('2d'),done:0}
  }
 }else panels.delete(key);
 panels.set(key,panel);
 if(!(panel.done&(1<<frame)))bake(panel,id,e,run,s,frame,state.skin);
 const z=size/heights[id];
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(x),Math.round(y));if(dir<0)c.scale(-1,1);
 if(dead){
  const u=Math.min(1,dead*1.4);
  c.translate(-size*.21*u,-Math.sin(u*Math.PI)*size*.24-size*.11*u);
  c.rotate(-u*(id===2?1.13:id===1||id===8?.94:.45));
  c.scale(1,.99-u*.2);c.globalAlpha*=Math.min(1,(1-dead)*3)
 }else if(dash){
  c.transform(1,0,-.2,.9,0,0)
 }else if(s){
  c.translate(Math.round([2,-1,0,-1,1,2,3,1,3][id]*s*z*.7),0);
  if(id===6||id===0||id===8)c.transform(1,0,-.035*s,1,0,0)
 }
 c.drawImage(panel.canvas,W*frame,0,W,H,-X*z,-Y*z,W*z,H*z);
 c.restore()
}
window.formSprite=draw
})();
