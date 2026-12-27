'use strict';
const daylight=(()=>{
 const names=['grove.webp','range.webp','marsh.webp','vale.webp'],images=[],lights=new Map();
 function load(index){
  if(!names[index])return;
  if(!images[index]){
   const img=new Image();img.src=names[index];images[index]=img
  }
  return images[index]
 }
 load(0);
 function ground(index,route){
  const img=load(index);
  if(!img?.naturalWidth)return makeArena(index,W,H,route);
  // Keep the illustrated frame in reach of the camera. Continue the outer
  // pixels by reflection on both axes to cover full tablet overscan.
  const floor=makeArena(index,W,H,route,pen=>{
   const w=W+98,h=H+92;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    pen.save();pen.translate(-49+(i>0?2*w:0),-46+(j>0?2*h:0));
    pen.scale(i?-1:1,j?-1:1);pen.drawImage(img,0,0,w,h);pen.restore()
   }
   scenery.bed(pen,index)
  });
  floor.painted=true;floor.trees=scenery.trees(index);return floor
 }
 function base(arena){
  if(arena.painted)ctx.drawImage(arena.canvas,-148,-148,W+296,H+296);
  else ctx.drawImage(arena.canvas,-arena.pad,-arena.pad)
 }
 function pool(c,x,y,size,colour){
  let a=lights.get(colour);
  if(!a){
   a=document.createElement('canvas');a.width=a.height=64;
   const pen=a.getContext('2d'),g=pen.createRadialGradient(32,32,0,32,32,32);
   g.addColorStop(0,colour);g.addColorStop(1,colour.slice(0,7)+'00');pen.fillStyle=g;pen.fillRect(0,0,64,64);
   if(lights.size>=48)lights.delete(lights.keys().next().value);
   lights.set(colour,a)
  }
  c.drawImage(a,Math.round(x-size),Math.round(y-size),2*size,2*size)
 }
 function shadow(x,y,w,h){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  if(profile.settings.quality){
   ctx.save();ctx.transform(1,.35,-.32,1,w*.56,1);
   ellipse(0,0,w*1.13,h*1.17,'#0a173654');ctx.restore()
  }
  ellipse(0,0,w,h,'#0b11289e');ellipse(0,0,w*.68,h*.64,'#0b0a19ad');ctx.restore()
 }
 return {load,base,ground,shadow,pool}
})();
