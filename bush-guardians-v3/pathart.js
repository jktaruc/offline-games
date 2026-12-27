/* Miniature paintings for the Expedition forks. Independent of the run seed.
   All details are rasterised on the native pixel grid, once per destination. */
const drawPathArt=(()=>{
 'use strict';
 const W=132,H=76,scenes=new Map(),{round,floor,abs,max,min,sqrt}=Math;
 const ink=0x120f26,white=0xfffbe4,gold=0xffbf34,sun=0xffe876;
 function paint(data,kind){
  let seed=731925;
  function rand(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return floor(n*seed/4294967296)}
  function pick(a){return a[rand(a.length)]}
  function box(c,x,y,w=1,h=1){
   x=round(x);y=round(y);
   const x0=max(0,x),x1=min(W,x+round(w)),y1=min(H,y+round(h));
   for(let j=max(0,y);j<y1;j++)for(let p=4*(j*W+x0),end=4*(j*W+x1);p<end;p+=4){
    data[p]=(c>>16)&255;data[p+1]=(c>>8)&255;data[p+2]=c&255;data[p+3]=255
   }
  }
  function oval(c,x,y,w,h){
   for(let j=-h;j<=h;j++){
    const a=floor((w+.45)*sqrt(1-(j/(h+.3))**2));
    box(c,x-a,y+j,2*a+1)
   }
  }
  function line(c,...pts){
   for(let i=2;i<pts.length;i+=2){
    const x=pts[i-2],y=pts[i-1],dx=pts[i]-x,dy=pts[i+1]-y,n=max(abs(dx),abs(dy),1);
    for(let j=0;j<=n;j++)box(c,x+dx*j/n,y+dy*j/n)
   }
  }
  function poly(c,...p){
   for(let j=0;j<H;j++){
    const cuts=[];
    for(let a=0,b=p.length-2;a<p.length;b=a,a+=2){
     const u=p[a+1],v=p[b+1];
     if((u>j)!==(v>j))cuts.push(round(p[a]+(p[b]-p[a])*(j-u)/(v-u)))
    }
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i+=2)box(c,cuts[i-1],j,cuts[i]-cuts[i-1]+1)
   }
   line(c,...p,p[0],p[1])
  }
  function bands(...stops){
   for(let k=0;k<stops.length;k+=2)box(stops[k+1],0,stops[k],W,H-stops[k])
  }
  function flare(x,y,r,c,amount=.6){
   for(let j=max(0,y-r);j<min(H,y+r+1);j++)for(let i=max(0,x-r);i<min(W,x+r+1);i++){
    const f=1-((x-i)**2+(y-j)**2)/(r*r);
    if(f<=0)continue;
    const a=amount*f*f,p=4*(j*W+i);
    for(let z=0;z<3;z++)data[p+z]+=a*((c>>(16-z*8))&255)
   }
  }
  function star(x,y,r,c=white){
   box(c,x-r,y,r*2+1);box(c,x,y-r-1,1,r*2+3);
   if(r>2)box(c,x-1,y-1,3,3);
   box(white,x,y)
  }
  function chip(c,x,y,w,h){
   poly(c,x-w,y,x-w+2,y-h+1,x+1,y-h,x+w,y-h+2,x+w,y)
  }
  function gem(x,y,d,h,w,p){
   const a=x+d,b=y-h;
   poly(ink,x-w-1,y-1,a-w-1,b+8,a,b-1,a+w+1,b+6,x+w+1,y-2,x+1,y+2);
   poly(p[0],x-w,y-2,a-w,b+8,a,b,a+w,b+7,x+w,y-2,x+1,y+1);
   poly(p[1],a-w,b+8,a+1,b+11,x,y,x-w,y-3);
   poly(p[2],a-w,b+8,a,b,a+w,b+7,a+1,b+11);
   poly(p[3],a-w,b+8,a,b,a+1,b+11);
   line(p[3],a+1,b+11,x,y);line(white,a-w,b+8,a,b);
   box(white,a,b+3,1,2)
  }
  function cave(){
   const blue=[0x2551ab,0x147fcf,0x19d7f4,0x84fffc],purple=[0x522885,0xa34adc,0xd788ff,0xffc0f9];
   bands(0,ink,14,0x281844,26,0x402264,35,0x784078,43,0xc36366,54,0x3c2752,67,0x251d3d);
   poly(0x382364,0,43,0,0,75,0,51,10,49,22,44,16,40,24,38,17,29,35,25,51);
   poly(0x382364,132,47,132,0,86,0,98,17,90,13,88,30,83,17,80,30,76,20,73,1,53,0,86,0);
   for(let side of [-1,1]){
    for(let k=0;k<15;k++){
     const x=66+side*(rand(37)+24),y=4+rand(35);
     poly(0x231943,x-5,0,x+6,0,x+4,y-9,x,y,x-3,y-12);
     line(0x542c72,x,y,x-side*3,y-10)
    }
    poly(0x1e1737,66+side*70,0,66+side*39,0,66+side*32,9,66+side*38,18,66+side*34,35,66+side*41,55,66+side*70,61)
   }
   poly(0x613679,47,0,73,0,53,48,23,51);
   poly(0x834581,58,0,61,0,39,51,34,52);
   poly(0x613679,80,0,85,0,71,49,64,51);
   poly(0x251b45,0,66,0,41,20,34,44,54,57,49,75,52,94,41,116,39,132,46,132,70,97,62,70,68,32,63);
   for(let j=0;j<76;j++)box(pick([0x593665,0x402252,0x805173]),rand(W),55+rand(21),2+rand(10));
   for(let s of [-1,1]){
    const side=x=>66+s*x;
    for(let i=0;i<11;i++)chip(0x191537,side(39+rand(26)),50+rand(15),6+rand(6),5+rand(8));
    flare(side(39),40,28,s>0?0x9724ff:0x116cf9,.43);
    gem(side(38),51,s*6,32,6,s>0?purple:blue);
    gem(side(44),52,s*12,25,5,s>0?blue:purple);
    gem(side(33),52,-s*4,23,4,s>0?blue:purple);
    for(let i=0;i<6;i++)chip(0x171433,side(28+rand(28)),54+rand(6),6+rand(4),3+rand(6))
   }
   // The back lid sits in silhouette against a shaft of light.
   flare(63,38,37,0xff9b31,.65);
   oval(ink,65,62,33,5);
   poly(ink,44,43,42,25,46,21,84,21,88,25,86,43);
   poly(0xbf5424,46,42,44,26,47,23,83,23,86,26,84,42);
   box(gold,47,23,36,2);box(sun,46,24,21);
   box(0x6a2731,47,26,36,15);
   box(0x44182c,49,27,32,11);
   for(let j=0;j<4;j++)box(0x712839,49,28+j*3,32,1);
   for(let x of [44,83])box(gold,x,27,3,12);
   for(let j=0;j<66;j++){
    const x=48+rand(35),y=34+floor(abs(x-65)*.27)+rand(5);
    box(0xda7621,x-1,y,4,6);box(gold,x-1,y,4,2);box(sun,x,y,3)
   }
   gem(65,43,0,16,6,[0xf66a13,0xffaa24,0xffdb4c,0xfffbc1]);
   box(ink,42,42,46,6);box(ink,44,47,42,16);
   box(0x682234,46,47,38,14);
   for(let j=0;j<3;j++){
    box(0xaf4629,47,47+4*j,35,3);box(0xd06b2a,53,47+4*j,15+rand(10))
   }
   for(let x of [47,78]){
    box(0x411c32,x-1,46,7,15);box(0xd87825,x,46,5,15);box(gold,x,47,3,13);
    box(white,x,47,1,9);box(0x924123,x+2,56,2,2)
   }
   box(0xd87825,44,43,42,4);box(sun,44,43,42,2);box(white,44,43,21);
   box(ink,59,42,13,10);box(ink,61,50,9,5);
   box(gold,60,43,11,8);box(0xd57323,62,50,7,3);box(white,61,43,9);
   box(ink,64,45,3,3);box(ink,65,47,1,3);
   for(let i=0;i<80;i++){
    let x=28+rand(76),y=(x>46&&x<83?64:56)+rand(7);
    box(0x8d3629,x,y,4,2);box(gold,x,y,4);box(sun,x,y,2)
   }
   for(let s of [-1,1]){
    poly(ink,66+s*72,41,66+s*54,53,66+s*41,70,66+s*19,77,66+s*72,77);
    gem(66+s*59,73,-s*3,23,5,purple);
    gem(66+s*56,76,-s*11,18,4,blue);
    poly(ink,66+s*72,0,66+s*15,0,66+s*34,5,66+s*41,15,66+s*52,16,66+s*54,33,66+s*71,45)
   }
   flare(65,33,18,0xffbc31,.45);
   for(let [x,y,r] of [[25,21,2],[45,23,3],[52,32,1],[67,26,2],[79,39,2],[90,19,1],[106,27,2],[41,59,2],[67,63,1],[92,58,2]])star(x,y,r)
  }
  function forest(dusk){
   const b=dusk?[0x38215d,0x80376b,0xd95b6c,0xffb467,0xffd18a]:[0x1f737d,0x52b4a8,0x95deb0,0xf4f796,0xfff7be];
   const l=dusk?[0x201735,0x43234f,0x74344f,0xb14b57,0xfc945a]:[0x0e2637,0x104449,0x126452,0x35a25f,0xbce554];
   bands(0,b[0],8,b[1],18,b[2],27,b[3],36,b[4],48,l[1]);
   for(let i=0;i<12;i++){
    const x=rand(132),t=9+rand(18);
    poly(b[1],x-1,49,x+1,t,x-8,t-10,x+2,t-3,x+4,48);
    for(let j=0;j<7;j++)oval(b[0],x-12+rand(21),t-rand(12),3+rand(8),4)
   }
   for(let i=0;i<72;i++)oval(l[i%2+2],rand(133),37+rand(15),3+rand(8),2+rand(5));
   for(let i=0;i<35;i++)oval(l[1],rand(133),45+rand(9),3+rand(9),2+rand(5));
   for(let s of [-1,1]){
    const x=n=>66+n*s;
    poly(l[0],x(33),55,x(48),42,x(45),30,x(23),16,x(28),16,x(44),23,x(35),0,x(45),0,x(52),18,x(57),0,x(64),0,x(58),19,x(54),29,x(65),54);
    poly(l[2],x(34),54,x(48),41,x(45),27,x(41),24,x(47),26,x(38),0,x(43),0,x(50),27,x(52),44);
    line(l[4],x(42),48,x(48),41,x(47),30,x(46),29);
    for(let j=0;j<30;j++){
     const a=rand(46),y=rand(12)+a*.34,u=x(a+23);
     oval(l[2],u,y,5+rand(8),4);oval(l[3],u,y+2,5,2);
     for(let k=0;k<4;k++)line(l[3],u+k*2,y+2,u+k*2-s*3,y+3+rand(8))
    }
    for(let j=0;j<27;j++)oval(l[rand(2)],x(rand(59)+14),rand(10)+1,5+rand(8),6);
    for(let i=0;i<48;i++){
     const a=x(26+rand(40)),y=rand(15);
     line(l[2],a,y,a-s*4,y+6);box(l[3],a,y,1,2)
    }
   }
   oval(l[2],66,63,71,14);oval(l[3],66,63,51,10);
   for(let i=0;i<83;i++)box(pick(l.slice(1)),rand(133),52+rand(24),3+rand(10));
   for(let s of [-1,1]){
    for(let x=0;x<29;x++){
     const u=66+s*(x+38),y=77-x*.6;
     oval(l[0],u,y,8,4+rand(6));oval(l[1],u,y-6,5,3);
     line(l[2],u-1,y-6,u-4*s,y-10-rand(6));box(l[3],u-5*s,y-10,2);
     if(rand(4)===0)box(dusk?0xff9562:0xffdf74,u,y-12,2,2)
    }
   }
  }
  function rescue(){
   forest(false);
   flare(65,31,44,0xbcffd0,.63);
   oval(0x0d3039,65,63,28,5);oval(0x15614b,65,61,26,4);
   // Gilded dome and spring lock.
   for(let x=63;x<=69;x++)box(ink,x,0,1,23);
   for(let y=1;y<16;y+=5){box(0xb65a21,64,y,5,4);box(gold,64,y,2,4);box(ink,66,y+1,2,2)}
   oval(ink,66,18,7,7);oval(gold,66,18,5,5);oval(ink,66,18,3,3);
   box(white,64,13,4);
   oval(ink,66,39,22,21);box(ink,44,38,45,23);
   oval(0xf29228,66,39,20,19);oval(0x542343,66,39,17,16);
   box(0x542343,46,38,41,19);
   for(let x=52;x<=81;x+=7)box(0x8d3a36,x,38,2,19);
   for(let s of [-1,1]){
    const x=n=>66+n*s;
    line(sun,x(19),35,x(15),27,x(8),22,x(0),21);
    line(gold,x(11),35,x(8),26,x(1),21);line(white,x(10),35,x(7),26,x(0),21);
    box(gold,x(19)-1,36,3,22);box(white,x(19),37,1,17)
   }
   box(sun,65,22,3,12);
   flare(66,46,18,0x60cfff,.7);
   // Little blue wren peeking through a gap.
   poly(ink,58,47,52,40,55,48,61,54,69,54,73,48);
   oval(ink,65,48,9,7);oval(ink,68,44,7,7);
   oval(0x116ccd,65,48,7,6);oval(0x2ec5ff,68,44,6,5);
   oval(0xd7fffb,68,49,4,4);oval(0x1f378b,61,47,4,3);
   box(0x69efff,59,45,4);box(ink,69,42,3,4);box(white,69,42);box(gold,73,45,4,2);box(white,74,45);
   for(let x of [53,79]){box(ink,x-2,35,5,24);box(gold,x-1,35,3,24);box(sun,x-1,36,1,20)}
   for(let y of [33,56]){
    box(ink,41,y,51,7);box(0xc26526,43,y+1,47,5);box(gold,43,y+1,47,3);
    box(sun,43,y+1,41,2);box(white,45,y+1,27);
    for(let x of [46,54,78,86])box(0x98402b,x,y+3,2,2)
   }
   poly(ink,60,19,61,16,71,16,73,21,69,24,63,24,59,21);
   box(gold,61,18,11,4);box(sun,62,17,9,2);
   oval(ink,66,59,6,6);oval(gold,66,59,5,5);box(sun,63,55,6,2);box(ink,65,57,3,3);box(ink,66,59,1,3);
   for(let k=0;k<45;k++){
    const x=rand(132),y=7+rand(62);if(abs(x-65)>26){box(sun,x,y,2);flare(x,y,4,0xfffa64,.27)}
   }
   for(let [x,y,r] of [[50,20,2],[92,38,3],[39,50,2],[76,62,1],[26,33,1],[105,26,1]])star(x,y,r)
  }
  function lantern(x,y){
   box(ink,x-1,y-13,2,25);flare(x,y,17,0xf95324,.76);
   box(ink,x-4,y-8,9,16);box(0xed592d,x-3,y-6,7,12);box(gold,x-2,y-5,5,9);box(white,x-1,y-4,2,7);
   box(gold,x-2,y+6,5);flare(x,y,9,0xff881b,.5)
  }
  function market(){
   forest(true);
   oval(0x32162e,65,65,43,6);
   box(ink,35,28,62,37);box(0x5e2730,38,30,56,33);
   for(let x=41;x<92;x+=4)box(0x43152b,x,33,2,29);
   for(let x of [36,93]){
    box(ink,x,28,5,38);box(0xc66634,x+1,28,3,36);box(gold,x+1,28,1,36)
   }
   // Survey flag and alternating silk roof panels.
   box(ink,65,2,3,14);poly(ink,68,2,84,5,78,7,81,10,68,8);
   poly(0xff4c56,68,3,81,5,76,7,78,9,68,7);box(sun,68,3,4,2);
   poly(ink,27,33,38,19,64,8,69,8,94,18,106,32,104,38,28,38);
   for(let j=0;j<7;j++){
    const a=29+j*10.6,b=49+j*5,k=j%2;
    const bright=k?0xffefb9:0xfa5360,mid=k?0xffc474:0xc42c49,low=k?0xc37744:0x861632;
    poly(bright,b,16,b+5,16,a+11,31,a,31);
    poly(mid,b,16,a+5,31,a,31);
    poly(k?0xffd585:0xeb354d,66,10,b,16,b+5,16);
    oval(ink,round(a)+5,33,6,6);oval(low,round(a)+5,33,5,5);oval(mid,round(a)+5,32,5,4);
    box(bright,a+1,30,10,3)
   }
   box(gold,33,29,67,1);box(white,58,29,19);
   for(let x of [32,100])lantern(x,45);
   flare(65,45,29,0xff9d34,.4);
   // A red-scarfed shopkeeper behind the counter.
   oval(ink,66,53,12,8);oval(0xef4049,66,54,10,7);
   for(let x of [58,73]){oval(ink,x,42,5,5);oval(0xc07848,x,42,3,3);oval(0xfbaf6c,x,42,2,2)}
   oval(ink,66,46,10,8);oval(0xcf7438,66,46,8,7);oval(0xffb761,65,44,7,5);
   oval(0xffe4a3,66,49,5,3);box(ink,64,47,4,2);
   for(let x of [61,69]){box(ink,x,44,2,3);box(white,x,44)}
   box(ink,36,54,61,13);box(0x963d2a,38,56,56,9);box(0xe18742,38,56,56,3);
   box(sun,37,55,58);box(0x621e33,38,61,56);
   poly(ink,56,56,76,56,76,61,66,70,56,62);poly(0x13a38e,58,56,74,56,74,61,66,67,58,61);star(66,60,3,sun);
   for(let [x,y,c] of [[44,51,0x39d2fb],[52,51,0xe351a2],[82,51,0x8be562],[90,51,0xc489fc]]){
    box(ink,x-2,y-7,5,6);box(0xf7b140,x-1,y-6,3,4);
    oval(ink,x,y,4,4);oval(c,x,y,3,3);box(white,x-2,y-2,2,2)
   }
   for(let [x,y] of [[16,35],[117,38],[22,61],[106,60]])star(x,y,1,sun)
  }
  function hunt(){
   const wine=0x741f39,red=0xe63236,fire=0xff731d,coal=0x271429;
   bands(0,0x351330,7,0x631637,17,0xb02642,27,red,36,fire,53,0x812031,60,coal);
   oval(0xff5750,66,29,27,27);oval(0xff9d47,66,29,23,23);oval(0xffda78,66,29,19,19);
   for(let k=0;k<38;k++){
    let x=rand(135),y=rand(26);
    box(y<12?0x651335:0xad1e3a,x,y,rand(15)+5,1+rand(2))
   }
   for(let s of [-1,1]){
    const x=d=>66+s*d;
    poly(wine,x(0),56,x(0),41,x(25),21,x(30),25,x(41),8,x(43),23,x(66),7,x(66),55);
    poly(0x451831,x(11),58,x(24),30,x(37),40,x(47),16,x(57),32,x(69),24,x(69),55);
    poly(coal,x(13),56,x(22),44,x(28),18,x(36),41,x(57),22,x(58),9,x(68),4,x(68),56);
    poly(red,x(20),46,x(27),23,x(27),32,x(25),41,x(37),50,x(46),52,x(38),62);
    poly(fire,x(24),41,x(27),27,x(26),40,x(31),45);
    line(sun,x(27),32,x(25),40,x(29),44);
    poly(ink,x(0),66,x(5),42,x(21),37,x(26),47,x(42),30,x(38),49,x(57),41,x(62),26,x(69),27,x(69),65);
    for(let i=0;i<40;i++){
     const a=x(rand(65)),y=49+rand(12);
     box(pick([red,fire,gold]),a,y,1+rand(10))
    }
    poly(0x4a152d,x(0),77,x(0),64,x(36),57,x(31),65,x(67),53,x(67),77);
    poly(ink,x(10),77,x(22),63,x(20),70,x(44),61,x(54),43,x(54),54,x(69),43,x(69),77);
    for(let i=0;i<12;i++){
     const a=x(28+rand(20)),y=63+rand(10);
     chip(coal,a,y,3+rand(5),4+rand(9))
    }
    poly(0xaf2431,x(5),59,x(29),64,x(21),66,x(45),76,x(3),76);
    poly(fire,x(0),61,x(25),64,x(15),66,x(38),76,x(3),76);
    line(sun,x(7),62,x(20),64,x(10),66,x(29),75)
   }
   // Horned gate of volcanic stone with molten eyes.
   poly(ink,25,67,37,55,47,37,85,37,95,55,107,67);
   poly(wine,48,62,50,47,66,41,82,47,84,62);
   oval(red,66,60,12,15);oval(ink,66,61,10,13);box(ink,55,59,23,17);
   for(let s of [-1,1]){
    const x=d=>66+s*d;
    poly(ink,x(12),23,x(27),18,x(33),2,x(36),15,x(33),29,x(17),39);
    poly(0x9b4850,x(16),25,x(27),20,x(33),8,x(33),23,x(29),28,x(17),35);
    poly(0xe39872,x(17),25,x(28),20,x(33),9,x(31),23,x(19),30);
    line(sun,x(19),24,x(28),20,x(33),10)
   }
   function mask(c,d){
    poly(c,43+d,39,43+d,23,52+d,14+d,61,11+d,72,11+d,80-d,14+d,89-d,23,89-d,39,84-d,45,79-d,46,78-d,54-d,54+d,54-d,53+d,46,48+d,45)
   }
   mask(ink,0);mask(0x994450,2);mask(0xe08e6d,4);
   poly(0xffdc99,47,28,51,19,59,15,71,15,80,19,84,29,78,26,68,33,64,33,52,26);
   poly(0xffefbe,49,25,54,19,61,16,73,16,76,18,59,20);
   poly(ink,62,44,66,36,70,44,66,43);line(0xa54637,69,14,65,21,69,22,65,27);
   for(let s of [-1,1]){
    const x=d=>66+s*d;
    poly(ink,x(3),34,x(18),26,x(17),36,x(12),41,x(6),39);
    poly(red,x(5),34,x(16),30,x(14),36,x(10),38);
    line(sun,x(7),35,x(15),32);box(white,x(11),34,2,2);flare(x(10),34,12,0xff2600,.7);
    poly(ink,x(11),46,x(18),44,x(18),54,x(12),60);
    poly(0xffd399,x(12),46,x(16),45,x(16),52,x(13),56);
    line(0xe78756,x(16),46,x(16),52,x(13),56)
   }
   for(let x=56;x<78;x+=5){box(ink,x,47,1,7);box(0xffda94,x+1,46,3,6)}
   for(let i=0;i<102;i++){
    const x=rand(W),y=rand(73);if(abs(x-66)<22&&y<57)continue;
    box(pick([sun,red,fire]),x,y,1,1+rand(2))
   }
   for(let s of [-1,1]){
    const x=d=>66+s*d;
    poly(0xb4272d,x(19),55,x(41),52,x(47),53,x(61),48,x(47),57,x(38),55);
    line(fire,x(20),55,x(40),53,x(46),54,x(60),49);
    box(gold,x(40),53,4);box(0xf94b17,x(26),57,8);box(red,x(32),59,5);
    line(0x892238,x(55),44,x(51),56,x(41),63)
   }
   for(let x of [19,113])flare(x,54,23,0xf52310,.37)
  }
  if(kind==='cave')cave();
  else if(kind==='rescue')rescue();
  else if(kind==='market')market();
  else hunt()
 }
 return function drawPathArt(canvas,kind){
  canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d');
  if(!scenes.has(kind)){
   const img=c.createImageData(W,H);paint(img.data,kind);scenes.set(kind,img)
  }
  c.putImageData(scenes.get(kind),0,0)
 }
})();
