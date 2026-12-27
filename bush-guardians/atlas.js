'use strict';
// Living Bush | integer raster workshop. Coordinates are relative to the feet.
// Each lazy atlas cell is a transparent canvas. Model space always faces east.
const BushArt=(()=>{
 const cells=new Map(),models={},limit=156;
 const ink='#1c1223',ivory='#fff4cd',spark='#fffddd',round=Math.round;
 // Local 32-bit colour lookup avoids thousands of Canvas state switches and
 // a GPU readback when baking new art. The palettes contain opaque sRGB only.
 const colours=new Map(),probe=new Uint32Array(1),rgba=new Uint8Array(probe.buffer);
 function pigment(col){
  if(!colours.has(col)){
   const v=parseInt(col.slice(1),16);
   rgba[0]=v>>16;rgba[1]=v>>8;rgba[2]=v;rgba[3]=255;colours.set(col,probe[0])
  }
  return colours.get(col)
 }
 const ramp=s=>s.split(' ').map(k=>'#'+k);
 const bronze=ramp('35182a 572933 8d4936 b96838 da9140 f2b752 ffe397 fff8d6');
 const steel=ramp('13152c 22233a 333653 565b76 7d89a4 abc4d5 e0f3f4 fffcd4');
 const flame=ramp('80182b b92222 ee351a ff6510 ff9d18 ffcd31 fff884 fffff1');
 const ruby=ramp('37152d 641830 90223c b22836 da3834 fe5c39 ff9961 ffdb86');
 const shade=ramp('140f28 241338 341c53 4f2a78 79429b a760d2 d396fa fbdcff');
 const jade=ramp('10192b 113043 134958 176667 21897c 45b69a 7beaaf d6ffd1');
 const bark=ramp('210e26 391731 572337 773932 9a523b c37948 e89f62 f6cb86');
 const honey=ramp('32152d 582136 893a26 b3562d cb7439 e89646 f9bf63 fff2bb');
 const moon=ramp('161329 252747 323a73 2c6184 498baa 63cde4 a3f6fc fffdff');
 function cell(key,w,h,foot,paint,edgeColour='#231326'){
  let a=cells.get(key);
  if(a){cells.delete(key);cells.set(key,a);return a}
  if(cells.size>=limit){
   const k=cells.keys().next().value;a=cells.get(k);cells.delete(k)
  }else a=document.createElement('canvas');
  a.width=w;a.height=h;a.foot=foot;
  const c=a.getContext('2d'),ox=w>>1;
  const pixels=new Uint32Array(w*h);
  function box(col,x,y,dx=1,dy=1){
   const left=ox+round(x),top=foot+round(y),right=Math.min(w,left+round(dx)),bottom=Math.min(h,top+round(dy));
   if(right<=0||left>=w)return;
   const tone=pigment(col);
   for(let row=Math.max(0,top);row<bottom;row++){
    for(let k=row*w+Math.max(0,left),end=row*w+right;k<end;k++)pixels[k]=tone
   }
  }
  function ball(col,x,y,rx,ry=rx,grain=0){
   x=round(x);y=round(y);rx=Math.max(1,round(rx));ry=Math.max(1,round(ry));
   for(let j=-ry;j<=ry;j++){
    const v=j/(ry+.34),q=Math.sqrt(1-v*v),span=Math.floor((rx+.39)*q);
    if(typeof col==='string'){box(col,x-span,y+j,span*2+1);continue}
    let prev=-1,start=-span;
    for(let i=-span;i<=span;i++){
     const u=i/(rx+.38),z=Math.sqrt(Math.max(0,q*q-u*u));
     const noise=grain?(((i*31+j*17+i*j*3)&15)/15-.5)*grain:0;
     const level=Math.max(0,Math.min(7,Math.floor(1+z*3.65-v*2.3-u*1.85+noise+(z<.38&&v<0?1.8:0))));
     if(level!==prev){
      if(prev>=0)box(col[prev],x+start,y+j,i-start);
      start=i;prev=level
     }
    }
    box(col[prev],x+start,y+j,span-start+1)
   }
  }
  function line(col,w,...xy){
   for(let i=2;i<xy.length;i+=2){
    const x=xy[i-2],y=xy[i-1],dx=xy[i]-x,dy=xy[i+1]-y,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
    for(let j=0;j<=n;j++)box(col,x+dx*j/n-(w>>1),y+dy*j/n-(w>>1),w,w)
   }
  }
  function poly(col,...xy){
   const ys=xy.filter((_,i)=>i%2);
   for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++){
    const row=[];
    for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
     if((xy[i+1]>y)!==(xy[j+1]>y))row.push(round(xy[i]+(xy[j]-xy[i])*(y-xy[i+1])/(xy[j+1]-xy[i+1])))
    }
    row.sort((a,b)=>a-b);
    for(let k=1;k<row.length;k+=2)box(col,row[k-1],y,row[k]-row[k-1]+1)
   }
  }
  function tube(p,w,...xy){
   line(ink,w+2,...xy);line(p[1],w,...xy);
   for(let n=0;n<2;n++)line(p[3+n*2],Math.max(1,round(w*(n?.23:.7))),...xy.map(v=>v-(n?w*.22:.08*w)))
  }
  function gem(p,x,y,n){
   ball(ink,x,y,n+2);ball(bronze,x,y,n+1);ball(p,x,y,n);box(spark,x-n*.45,y-n*.57,2,2)
  }
  function eye(x,y,size,colour,blink=false){
   if(blink){line(ink,2,x-size,y,x,y+1,x+size,y);return}
   ball(ink,x,y,size,size+1);
   if(colour)ball(colour,x,y,size-1,size);
   else box('#ca7543',x-1,y+size-1,3);
   box(ivory,x-1,y-size+1,2,2)
  }
  paint({box,ball,line,poly,tube,gem,eye});
  const edgeInk=pigment(edgeColour);
  // Fill an exterior keyline from the four-connected body mask in one pass.
  const edge=c.createImageData(w,h),raw=new Uint32Array(edge.data.buffer);
  for(let j=w+1;j<pixels.length-w-1;j++){
   if(pixels[j])raw[j]=pixels[j];
   else if(pixels[j-1]||pixels[j+1]||pixels[j-w]||pixels[j+w])raw[j]=edgeInk
  }
  c.putImageData(edge,0,0);a.modelKey=key;cells.set(key,a);return a
 }
 function blit(c,a,x,y,z,dir){
  const width=2*round(a.width*z/2),height=round(a.height*z);
  if(!c.imageSmoothingEnabled){
   const flip=dir<0;
   if(flip)c.scale(-1,1);
   c.drawImage(a,(flip?-round(x):round(x))-width/2,round(y)-round(a.foot*height/a.height),width,height);
   if(flip)c.scale(-1,1);
   return
  }
  c.save();c.imageSmoothingEnabled=false;c.translate(round(x),round(y));
  if(dir<0)c.scale(-1,1);
  c.drawImage(a,-width/2,-round(a.foot*height/a.height),width,height);c.restore()
 }
 return {cell,blit,models,ramp,ink,ivory,spark,bronze,steel,flame,ruby,shade,jade,bark,honey,moon,limit,cells}
})();
