// Thylacine. Integer art is baked once per pose. Effects and gait run from the
// animation clock only so a drawing operation cannot change combat or a save.
'use strict';
const {drawTiger,tigerPortrait}=(()=>{
 const W=90,H=58,X=45,Y=49,scale=31,tiles=new Map(),portraits=new Map();
 const dye=s=>s.split(' ').map(hex=>0xff000000|parseInt(hex.slice(4),16)<<16|parseInt(hex.slice(2,4),16)<<8|parseInt(hex.slice(0,2),16));
 const [ink,black,brown,rose,honey,butter,white]=dye('19172a 100f1b 61332e e78565 f4a341 ffe590 fffbdc');
 const mantle=[
  '133042 125058 007974 0db9a4 56f5ce adfff4',
  '211642 382057 64339c 9750cd d794ff f9d3ff',
  '0c2644 134267 127f9d 05bea9 2cffe6 a4ffdb',
  '481736 971f31 d63a21 f4740e ffcb30 fff989'
 ].map(dye);
 const coats=[
  '322034 79402d ae5b34 da8137 f4ae4e ffd282 ffefad',
  '221937 573669 93576e bf7367 e29b6c f9bf84 ffe4bd',
  '132240 664238 97542d c57a32 f2a445 ffce6c fff0b5',
  '3b1a28 7c3025 b94a22 e97c26 ffaf36 ffd657 fff3ad',
  '181542 274477 547da7 86a6c9 bfddeb e6f7fa fffff3'
 ].map(dye);
 function canvas(w,h){
  const node=document.createElement('canvas');node.width=w;node.height=h;
  return node
 }
 function painter(ctx,w,h,x=0,y=0){
  const image=ctx.createImageData(w,h),buf=new Uint32Array(image.data.buffer);
  let ox=x,oy=y;
  function at(dx,dy){ox=x+dx;oy=y+dy}
  function dot(c,a,b){a+=ox;b+=oy;if(a>=0&&a<w&&b>=0&&b<h)buf[b*w+a]=c}
  function bar(c,a,b,n=1,m=1){
   a+=ox;b+=oy;
   for(let j=Math.max(0,b);j<Math.min(b+m,h);j++)buf.fill(c,j*w+Math.max(a,0),j*w+Math.min(w,a+n))
  }
  function line(c,...pts){
   let i=pts[0],j=pts[1];dot(c,i,j);
   for(let k=2;k<pts.length;k+=2){
    let u=pts[k],v=pts[k+1],dx=Math.abs(i-u),dy=Math.abs(j-v),n=Math.max(dx,dy);
    for(let q=1;q<=n;q++)dot(c,Math.round(i+(u-i)*q/n),Math.round(j+(v-j)*q/n));
    i=u;j=v
   }
  }
  function poly(c,...pts){
   let top=999,bottom=-999;
   for(let k=1;k<pts.length;k+=2){top=Math.min(top,pts[k]);bottom=Math.max(bottom,pts[k])}
   for(let j=top;j<bottom;j++){
    let cuts=[];
    for(let a=0,b=pts.length-2;a<pts.length;b=a,a+=2){
     const u=pts[a+1],v=pts[b+1];
     if((u>j)!==(v>j))cuts.push(Math.round(pts[a]+(j-u)*(pts[b]-pts[a])/(v-u)))
    }
    cuts.sort((a,b)=>a-b);
    for(let k=0;k<cuts.length;k+=2)bar(c,cuts[k],j,cuts[k+1]-cuts[k]+1)
   }
   line(c,...pts,pts[0],pts[1])
  }
  function oval(c,a,b,rx,ry=rx){
   for(let j=-ry;j<=ry;j++){
    const n=Math.floor((rx+.35)*Math.sqrt(1-j*j/((ry+.35)*(ry+.35))));
    bar(c,a-n,b+j,2*n+1)
   }
  }
  function inkEdge(){
   const edge=buf.slice();
   for(let i=w;i<buf.length-w;i++)if(!edge[i]&&(edge[i-1]||edge[i+1]||edge[i-w]||edge[i+w]))buf[i]=ink
  }
  return {bar,dot,line,poly,oval,at,inkEdge,buf,send:(u=0)=>ctx.putImageData(image,u,0)}
 }
 const pulse=[0,-1,-2,-1,0,1,2,1];
 function pose(ctx,e,skin,walk,f,strike,dying){
  const p=painter(ctx,W,H,X,Y),{dot,bar,line,poly,oval,at}=p;
  const [dark,shade,clay,tan,sun,lit,cream]=coats[skin?4:e+1];
  const [night,deep,mid,silk,mint,ice]=mantle[e+1];
  const wag=dying?3:pulse[f],wind=walk?2:1;
  const bob=dying?6:walk?[0,-1,-2,-1,0,-1,-2,-1][f]:f>1&&f<5?-1:0;
  const reach=dying?0:strike*2;
  const neck=bob+(strike?1:0),head=neck+(dying?4:0)+(walk&&f%4===3?1:0);
  // Each paw plants during the backwards half-stride. Diagonal pairs
  // alternate, the near shoulder extends separately for a claw strike.
  function foot(front,near){
   const phase=(f+(front===near?0:4))%8;
   const step=walk?[-4,-2,2,5,4,2,0,-2][phase]:0;
   const up=walk?[0,3,4,2,0,0,0,0][phase]:0;
   const attack=front&&near&&strike;
   const sx=front?(near?5:10):(near?-11:-7);
   let x=sx+step+(front?2:-3),y=-up+(near?0:-1);
   if(attack){x=13+reach*2;y=-6-reach}
   if(dying){x=front?sx+6:sx+2;y=near?0:-1}
   const kx=front?sx+Math.floor((x-sx)*.45)-1:x+1,ky=Math.min(-3,y-4);
   const frame=near?shade:ink,light=near?sun:clay;
   if(front){
    poly(frame,sx-3,-13+bob,sx+3,-14+bob,kx+2,ky,x+1,y-2,x+3,y-1,x+3,y,x-2,y,x-2,y-3,kx-2,ky);
    poly(light,sx-2,-13+bob,sx+1,-12+bob,kx+1,ky,x,y-2,x-1,y-2,kx-1,ky);
    line(near?lit:tan,sx+1,-11+bob,kx+1,ky,x,y-2)
   }else{
    poly(frame,sx-3,-13+bob,sx+3,-13+bob,sx+3,-8+bob,kx+1,ky,x,y-2,x+3,y-1,x+3,y,x-2,y,kx-3,ky,sx-1,-9+bob);
    poly(light,sx-1,-12+bob,sx+2,-9+bob,kx,ky+1,x-1,y-2,kx-2,ky,sx,-8+bob)
   }
   bar(near?deep:dark,x-2,y-3,4,2);bar(near?mint:mid,x-1,y-3,3);
   bar(near?cream:tan,x-1,y-1,4);dot(near?white:sun,x+2,y);
   if(near&&e>=0)dot(ice,x-1,y-3)
  }
  foot(false,false);foot(true,false);
  // Tapered, low-slung tail with a luminous flame attached to the tip.
  const tip=-10+wag*wind+(dying?7:0);
  poly(shade,-11,-18+bob,-18,-16+bob,-25,-11+bob,-31,tip,-36,tip-2,-32,tip+2,-25,-8+bob,-17,-11+bob,-12,-12+bob);
  line(sun,-14,-16+bob,-18,-15+bob,-25,-10+bob,-31,tip+1,-36,tip-2);
  line(lit,-15,-17+bob,-20,-15+bob,-25,-11+bob);
  for(let n=0;n<3;n++)line(dark,-17-3*n,-17+bob+2*n,-16-3*n,-13+bob+2*n);
  poly(silk,-30,tip+1,-36,tip-1,-39,tip-5,-35,tip-3,-35,tip-6,-32,tip-1);
  line(ice,-31,tip,-35,tip-2,-37,tip-4);
  at(0,bob);
  poly(shade,-16,-16,-12,-19,-2,-18,6,-21,13,-19,13,-12,9,-7,4,-6,-2,-9,-7,-10,-9,-6,-13,-6,-16,-10);
  poly(tan,-16,-16,-11,-19,-2,-18,7,-21,11,-17,7,-9,2,-9,-5,-12,-10,-9,-14,-8,-16,-11);
  poly(sun,-15,-16,-11,-18,-3,-17,5,-20,8,-15,4,-11,-5,-14,-12,-12,-15,-10);
  poly(cream,-8,-12,-1,-11,9,-10,10,-8,6,-7,-1,-9);
  line(lit,-15,-16,-12,-19,-3,-18,4,-20);
  // Irregular wedge stripes, strongest at the rear.
  for(let j=0;j<7;j++){
   const x=-15+j*3,y=[-16,-18,-18,-18,-17,-18,-19][j],n=[4,7,6,5,4,4,3][j];
   poly(dark,x,y,x+1,y,x+2,y+3,x+1,y+n,x+1,y+3);
   dot(skin?honey:clay,x+1,y)
  }
  if(e===0){
   for(let j=0;j<3;j++){
    const x=2-6*j,y=-19+j,h=8-j*2;
    poly(deep,x-2,y+1,x-8,y-h,x,y-4,x+2,y+1);
    line(mint,x-7,y-h+1,x-1,y-4,x+2,y);line(silk,x-4,y-3,x,y)
   }
  }
  if(e===2){
   oval(deep,12,-26,13);oval(mint,12,-26,12);oval(silk,12,-26,11);oval(night,12,-26,10);
   for(let i=0;i<7;i++){
    const a=i*Math.PI/6,u=Math.round(12-16*Math.cos(a)),v=Math.round(-26-16*Math.sin(a));
    line(mint,Math.round(12-11*Math.cos(a)),Math.round(-26-11*Math.sin(a)),u,v);dot(ice,u,v)
   }
  }
  at(0,0);foot(false,true);foot(true,true);
  at(reach,neck);
  // Loose silk pennants and a brooch change colour with each evolution.
  const y=-23+wag;
  poly(deep,10,-20,1,-20,-8,y,-17,y+1,-20,y-3,-12,y-3,-4,y-4,3,-22,12,-23);
  poly(silk,5,-21,-6,y-1,-15,y,-18,y-2,-8,y-3,1,-23);
  line(mint,-19,y-3,-12,y-3,-6,y-4,3,-22);
  if(skin){
   line(honey,-17,y-2,-11,y-2,-6,y-3,2,-22);
   for(const [u,v] of [[-9,-4],[-6,-3],[-13,-2],[-9,0],[-11,-1]])dot(white,u,y+v)
  }
  if(e===1){
   line(silk,2,-21,-12,y-5,-21,y-3,-26,y+1,-31,y+2);
   line(ice,0,-23,-12,y-7,-21,y-5,-29,y);
   for(let i=0;i<3;i++){
    const x=-10-i*7,t=y-7+pulse[(f+2*i)&7];
    poly(mid,x,t-4,x-2,t,x,t+2,x+2,t);
    line(ice,x,t-3,x-1,t,x,t+1)
   }
  }
  poly(night,1,-19,5,-22,12,-23,17,-19,15,-13,11,-8,5,-11,1,-15);
  poly(mid,1,-20,9,-21,16,-18,14,-13,11,-10,5,-12,2,-16);
  poly(silk,3,-18,7,-19,16,-17,13,-14,10,-13,6,-15);
  line(mint,1,-19,3,-16,7,-14,11,-14,15,-16);
  line(e===2?ice:honey,3,-14,8,-11,11,-10,14,-13);
  oval(brown,6,-15,3);oval(honey,6,-15,2);bar(deep,5,-16,3,3);bar(mint,5,-16,2,2);dot(white,5,-16);
  at(12+reach,head);
  // Far ear, angular skull and the long, cream-coloured thylacine jaw.
  const twitch=f===5?1:0;
  poly(shade,1,-25,5,-31+twitch,6,-29,6,-23);
  line(lit,3,-26,5,-30+twitch,6,-27);
  poly(dark,-7,-22,-4,-26,3,-27,7,-24,9,-21,15,-20,14,-17,9,-14,3,-14,-4,-17,-8,-16,-6,-19,-9,-19);
  poly(tan,-7,-22,-3,-26,3,-27,7,-24,8,-21,13,-20,13,-18,6,-15,1,-16,-4,-18,-7,-17,-5,-20,-8,-20);
  poly(sun,-4,-24,0,-27,4,-26,7,-23,10,-20,5,-19,0,-20,-3,-19);
  line(lit,-1,-26,3,-27,6,-25,9,-21,13,-20);
  poly(cream,-4,-18,0,-20,5,-18,9,-19,14,-19,12,-17,7,-15,3,-15);
  line(dark,5,-17,7,-16,10,-16,14,-18);
  bar(black,13,-20,3,3);bar(shade,13,-20,2);dot(cream,13,-20);
  dot(white,10,-18);dot(clay,8,-18);
  line(shade,-3,-23,1,-21,-2,-20);
  if(f===7&&!walk||dying)line(ink,2,-20,5,-21);
  else{
   oval(ink,4,-21,2);bar(mint,3,-22,3,3);bar(black,5,-22,1,2);dot(white,3,-22);
   line(dark,1,-23,4,-23,6,-22);line(cream,2,-24,5,-24)
  }
  poly(dark,-6,-23,-8-twitch,-31+twitch,-6,-32+twitch,-2,-29,1,-24,-4,-22);
  poly(lit,-6,-24,-7-twitch,-31+twitch,-4,-30+twitch,-1,-26,-3,-24);
  poly(shade,-5,-24,-6-twitch,-29+twitch,-2,-26,-2,-24);
  line(rose,-5,-26,-4,-25,-4,-24);dot(honey,-6,-23);
  if(e===0){
   poly(deep,-3,-25,-6,-33,-2,-29,2,-27,6,-25,5,-23,0,-24,-2,-21);
   line(mint,-5,-31,0,-26,5,-24);line(ice,0,-27,2,-26);
   oval(silk,-16,-32,5);oval(ice,-16,-32,4);oval(night,-14,-34,4)
  }else if(e===1){
   for(let i=0;i<3;i++){
    const x=i*3-3,v=-33-([0,4,-1][i]);
    poly(deep,x-3,v,x+2,-26,x,-24,x-2,-27);
    line(mint,x-3,v,x,-27,x,-25);line(ice,x-2,v+1,x+1,-27)
   }
  }else if(e===2){
   poly(deep,-5,-25,-10,-30,-4,-28,0,-33,1,-28,5,-30,5,-25,2,-24);
   line(mint,-9,-29,-4,-27,0,-32,1,-27,5,-29,4,-26);
   line(ice,-4,-25,1,-26,5,-25)
  }
  if(e>=0||skin){oval(honey,0,-25,2);oval(silk,0,-25,1);dot(white,0,-26)}
  at(0,0);
  p.inkEdge();
  if(strike)for(let i=0;i<3;i++){
   const x=21+reach+i*3,y=-5-i*2;
   line(silk,x-5,y+2,x,y,x+4,y-5,x+5,y-9);
   line(ice,x-4,y+2,x+1,y-1,x+4,y-6)
  }
  if(!dying)for(let j=0;j<(skin?6:3);j++){
   const x=-32+j*4+f,y=-18-(f*3+j*7)%16;
   dot(j%2?ice:mint,x,y);
   if((j+f)%3===0){line(mint,x-1,y,x+1,y);line(mint,x,y-1,x,y+1);dot(white,x,y)}
  }
  p.send(f*W)
 }
 function drawTiger(c,e,x,y,size,t,walking,dir,state={}){
  if(!(size>0))return;
  if(!Number.isInteger(e)||e<0||e>2)e=-1;
  const dead=Math.max(0,Math.min(1,state.dead||0)),dash=!!(state.dash>0);
  const walk=!dead&&!!(walking||dash),swing=state.swing||0;
  const strike=dead?0:swing>.105?2:swing>0||dash?1:0,skin=!!state.skin;
  t=Math.abs(t||0);
  const f=dead?7:walk?Math.floor(t*13)&7:t*3%10>9.65?7:Math.floor(t*3)%7;
  const k=[e,skin,walk,strike,!!dead].join('.');
  let row=tiles.get(k);
  if(!row){
   if(tiles.size>=12){
    let old=tiles.keys().next().value;row=tiles.get(old);row.mask=0;tiles.delete(old)
   }else row={canvas:canvas(W*8,H),mask:0}
  }else tiles.delete(k);
  tiles.set(k,row);
  if(!(row.mask&(1<<f))){
   pose(row.canvas.getContext('2d'),e,skin,walk,f,strike,!!dead);
   row.mask|=1<<f
  }
  const z=size/scale;
  c.save();c.imageSmoothingEnabled=false;
  c.translate(Math.round(x),Math.round(y));if(dir<0)c.scale(-1,1);
  if(dead)c.globalAlpha*=Math.min(1,(1-dead)*3);
  c.drawImage(row.canvas,W*f,0,W,H,-X*z,-Y*z,W*z,H*z);
  c.restore()
 }
 // Hand-painted profile at a higher resolution than the battle silhouette.
 // Left lighting is cool moonlight. The muzzle picks up a warm edge.
 function portrait(ctx,e,skin){
  const p=painter(ctx,96,96),{dot,bar,line,poly,oval}=p;
  const [dark,shade,clay,tan,sun,lit,cream]=coats[skin?4:e+1];
  const [night,deep,mid,silk,mint,ice]=mantle[e+1];
  let seed=9865;
  const rnd=n=>(seed=(1664525*seed+1013904223)>>>0)%n;
  const sky=dye('10112d 151d3a 183451 1c4a5b 175e65 297777 3aa995 8ce4ae');
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
   const ray=x+Math.round(6*Math.sin(y*.08)+3*Math.cos(x*.5));
   const light=Math.max(0,1-Math.abs(ray-77)/18)+Math.max(0,.7-Math.abs(ray-21)/12);
   dot(sky[Math.min(7,Math.floor(y*.06+light*2+(rnd(47)/47)*.83))],x,y)
  }
  oval(mint,74,23,15);oval(ice,74,23,14);oval(white,74,23,12);
  for(let i=0;i<22;i++)dot(ice,67+rnd(15),16+rnd(14));
  for(let i=0;i<75;i++)dot(i%3?mint:white,rnd(96),rnd(58));
  for(const [x,y,r] of [[38,10,3],[87,31,2],[19,3,2],[7,22,2],[93,11,3]]){
   line(ice,x-r+1,y,x+r-1,y);line(ice,x,y-r,x,y+r);dot(white,x,y)
  }
  const tree=(x,y,h,c)=>{
   line(c,x,y,x-2,y+h,x+2,y+h*2);bar(c,x-1,y+1,2,h+3);
   for(let i=0;i<13;i++){
    const a=x+rnd(17)-8,b=y+rnd(9)-5;
    line(c,x,y+10,a,b);oval(c,a,b,3+rnd(4),1+rnd(3));
    for(let j=0;j<7;j++)bar(c,a+rnd(15)-7,b+rnd(9)-4,1+rnd(3))
   }
  };
  tree(89,47,34,sky[2]);tree(91,58,30,sky[1]);tree(4,39,29,sky[1]);tree(10,46,25,night);
  // Far ear and ruff.
  poly(ink,35,27,46,12,57,5,62,7,63,18,60,33);
  poly(tan,38,28,46,14,56,7,61,8,61,18,57,30);
  poly(shade,42,25,52,14,59,10,58,23,54,29);
  line(cream,46,14,56,7,60,7,61,10,61,17);
  line(sun,46,16,57,8,59,8);line(rose,52,22,55,16,58,14,56,21);
  poly(ink,-2,82,8,74,15,62,11,63,16,51,12,53,17,37,19,32,17,22,13,8,16,4,25,5,35,11,41,18,50,18,60,21,68,29,70,37,73,43,88,48,90,54,86,60,80,63,69,65,63,69,61,84,74,96,0,96);
  poly(shade,0,82,11,70,19,57,14,60,21,48,15,50,20,35,22,28,32,21,45,19,55,20,64,26,68,32,69,41,73,46,86,48,88,55,82,61,64,66,57,77,51,92,0,96);
  poly(clay,23,24,42,20,56,21,64,27,66,36,65,46,53,53,48,63,37,68,27,60,18,64,26,49,16,49,23,36);
  poly(tan,28,26,46,19,55,21,64,27,68,35,66,40,72,45,83,51,80,58,57,59,47,52,36,49,26,54,34,45,26,47,31,39);
  poly(sun,34,27,45,20,56,22,63,27,67,35,69,43,85,50,80,54,64,53,53,45,43,44,39,38);
  poly(lit,40,25,48,20,58,23,65,29,68,38,71,44,85,48,80,50,66,46,62,35,52,29);
  // Cheek and cream-coloured chin.
  poly(lit,25,54,33,47,33,50,42,45,41,49,49,45,54,46,60,52,56,62,47,65,43,62,37,65,37,60,26,62,30,57);
  poly(cream,31,54,41,49,40,52,51,46,62,55,60,65,52,66,49,63,41,65,43,60,31,60,36,57);
  poly(shade,48,54,57,51,62,48,67,47,84,51,86,56,82,61,73,64,64,65,58,63);
  poly(lit,50,55,59,50,65,48,82,50,85,56,80,61,67,64,59,62);
  poly(cream,50,55,58,51,66,48,82,50,83,56,78,60,64,62,54,59);
  poly(white,50,54,62,52,73,50,80,50,82,55,72,57,60,57);
  // The line of the mouth rises slightly under the muzzle.
  line(shade,56,55,61,59,68,60,79,58,84,55);
  line(ink,56,55,61,58,68,59,78,57,84,54);
  line(white,63,61,69,61,76,60);
  for(const [x,y] of [[68,54],[70,52],[74,54],[76,52],[72,55],[77,55]])dot(clay,x,y);
  poly(black,78,49,81,46,88,46,91,49,90,54,86,57,83,56,80,53);
  poly(ink,79,49,82,47,88,47,90,49,89,52,84,53);
  line(shade,79,49,83,47,87,47,89,49);
  line(lit,81,48,85,47,88,48);bar(white,83,47,3);
  oval(black,83,51,2,1);dot(lit,80,50);
  line(cream,66,34,69,41,72,44,80,47);
  // Dark eye socket, two-tone jade iris and reflections.
  poly(shade,43,37,47,35,55,35,62,38,63,41,59,46,51,46,45,43);
  poly(dark,46,37,54,36,61,38,62,41,59,45,53,45,49,42);
  poly(black,46,36,53,36,61,39,60,42,58,44,53,44,49,41);
  oval(deep,55,40,4);oval(silk,55,40,3,4);oval(black,56,39,2,4);
  bar(mint,53,43,4);bar(ice,54,43,2);bar(white,53,37,2,2);dot(white,55,38);dot(white,58,42);
  line(dark,43,34,48,35,53,35,60,37,62,39);
  line(sun,43,35,49,36,56,37);line(cream,42,33,49,31,55,32,61,35);
  line(lit,44,34,49,32,56,33,61,36);line(white,45,33,51,32,55,33);
  line(cream,49,44,53,46,58,46);line(brown,51,46,54,47,57,47);
  // Sparse tufts on the brow and ruff break up the larger colour planes.
  for(let i=0;i<135;i++){
   const x=22+rnd(22),y=33+rnd(25);
   if(x<26&&y>46||x>37&&y<44||y>51&&x<30)continue;
   const color=y>49?rnd(2)?lit:white:rnd(3)?tan:clay;
   line(color,x,y,x-1-rnd(3),y+1)
  }
  for(let i=0;i<36;i++){
   const x=43+rnd(18),y=22+rnd(7);
   line(rnd(2)?sun:lit,x,y,x-2,y-1)
  }
  line(cream,39,20,46,18,54,19,61,22,67,29,69,38);line(butter,49,18,54,18,61,21);
  line(lit,38,24,43,22,47,22,53,24);
  for(let j=0;j<3;j++){
   const x=39+j*5;poly(clay,x,21,x+2,20,x+5,24,x+4,29-j,x+2,24);
  }
  // Near ear. A thin gold ring and jade bead catch the light.
  poly(dark,20,34,16,22,13,10,15,5,21,4,30,7,37,13,43,25,38,33,31,36);
  poly(tan,21,35,17,23,14,11,16,6,21,5,31,9,38,17,40,25,35,31,27,34);
  poly(shade,22,33,17,17,17,10,21,9,29,13,36,22,36,28,28,33);
  poly(brown,23,31,19,20,19,13,25,14,32,21,33,28);
  poly(dark,24,30,22,21,23,17,28,20,31,26);
  poly(rose,21,22,21,15,26,17,30,22,25,19,24,27);
  line(lit,21,33,17,21,15,10,17,6,24,6,33,11,39,19);
  line(cream,17,22,14,10,16,6,21,5,28,7,36,13);
  line(sun,18,18,17,10,20,8,28,12,35,20,38,27);
  for(let i=0;i<5;i++){
   const x=24+i*2,y=33-Math.floor(i*.6);
   line(i%2?tan:sun,x,y,x-2,y-4);
  }
  oval(ink,19,32,3,4);oval(honey,19,32,2,3);oval(dark,19,32,1,2);
  line(butter,17,30,17,33,19,35);dot(white,17,31);
  oval(ink,19,37,2,3);oval(silk,19,37,1,2);dot(ice,19,36);
  // Shoulder stripes left exposed under the trailing scarf.
  poly(clay,0,80,12,70,29,68,45,85,48,96,0,96);
  poly(sun,0,84,9,76,21,73,36,79,40,88,27,85,13,88,0,96);
  for(let j=0;j<4;j++){
   const x=4+8*j;
   poly(dark,x,73,x+5,73,x+3,81,x+5,87,x+11,94,x+4,92,x-2,85,x-2,79);
   line(tan,x,74,x-2,80,x,86,x+4,91);
  }
  // Layered scarf and gold piping.
  poly(ink,2,77,12,60,17,58,25,59,41,65,59,68,65,65,70,68,69,77,78,84,87,96,35,96,28,84,18,77,11,75);
  poly(night,4,75,12,61,18,59,29,61,38,65,55,69,67,67,69,69,67,76,77,84,85,96,38,96,29,84,19,77,11,74);
  poly(mid,5,73,14,60,20,60,35,65,51,71,66,68,68,70,60,75,46,75,29,71,16,68);
  poly(silk,8,68,15,61,21,61,38,67,50,71,62,70,54,73,42,72,23,66,14,66);
  line(mint,10,65,15,61,21,61,39,67,49,69);line(ice,12,63,17,60,23,61);
  poly(deep,10,73,18,68,31,72,48,78,66,73,60,81,72,83,83,95,55,95,43,88,32,80,23,75);
  poly(mid,34,75,49,79,65,74,59,79,50,82,40,81);
  poly(mid,56,86,70,83,83,95,76,94,66,89);
  line(silk,43,79,51,80,61,77);line(silk,17,70,29,73,33,75);
  line(honey,6,74,14,72,21,74,29,78,37,86,42,95);line(butter,9,73,15,72,23,75,31,80);
  line(mint,57,87,66,84,72,86,81,94);line(ice,63,85,67,84,72,86);
  oval(ink,39,79,12);oval(brown,39,79,11);oval(honey,39,78,10);
  oval(night,39,78,8);oval(deep,39,78,7);
  line(butter,29,78,31,72,37,68,42,68,47,71);line(white,32,71,38,68);
  poly(honey,39,70,42,75,46,78,42,81,39,86,36,81,32,78,36,75);
  poly(mid,39,72,44,78,39,84,34,78);poly(mint,39,73,40,79,39,83,35,78);
  line(ice,36,78,39,73,42,77);dot(white,38,75);
  for(let j=0;j<14;j++){
   const x=rnd(96),y=62+rnd(33);
   if(x<29||x>62)dot(j%2?ice:mint,x,y)
  }
  p.send()
 }
 function tigerPortrait(c,e=-1,skin=false){
  if(!Number.isInteger(e)||e<0||e>2)e=-1;
  const k=e+(skin?4:0);
  if(!portraits.has(k)){
   const node=canvas(96,96);
   portrait(node.getContext('2d'),e,skin);portraits.set(k,node)
  }
  c.save();c.imageSmoothingEnabled=false;c.drawImage(portraits.get(k),0,0,c.canvas.width,c.canvas.height);c.restore()
 }
 return {drawTiger,tigerPortrait}
})();
if(typeof window!=='undefined')Object.assign(window,{drawTiger,tigerPortrait});
