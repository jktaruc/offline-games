'use strict';
const daylight=(()=>{
 const names=['grove.webp','range.webp','marsh.webp','vale.webp'],images=[],lights=new Map();
 const retryAt=[],warming=new WeakSet();
 function load(index){
  if(!names[index])return;
  if(!images[index]||retryAt[index]&&performance.now()>=retryAt[index]){
   const img=images[index]=new Image();
   retryAt[index]=0;
   img.onerror=()=>{retryAt[index]=performance.now()+5000};
   img.src=names[index]
  }
  return images[index]
 }
 // Header dimensions can arrive long before the last pixels. Never bake
 // an incomplete WebP into the opaque terrain cache.
 function ready(img){return img?.complete&&img.naturalWidth>0}
 function prepare(index){
  const img=load(index);
  if(!img||warming.has(img))return;
  warming.add(img);
  // Older browsers can finish through the ordinary image load path.
  if(img.decode)img.decode().catch(()=>{})
 }
 function ground(index,route){
  const img=load(index);
  if(!ready(img))return makeArena(index,W,H,route);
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
  // Plant static borders once on the existing arena canvas. Light, wind,
  // reflections and the fading foreground stay on their live layers.
  const pen=floor.canvas.getContext('2d');
  pen.save();pen.setTransform(1,0,0,1,floor.pad,floor.pad);
  biomeLife(pen,index,{x:-floor.pad,y:-floor.pad},floor.canvas.width,floor.canvas.height,0,1);
  pen.restore();
  floor.painted=true;floor.trees=scenery.trees(index);return floor
 }
 // Pan over pre-scaled opaque terrain on phones. Leave a 64 px margin
 // for footsteps and camera shake. No interactive objects enter this cache.
 let backdrop,lastX,lastY;
 function base(arena,cam){
  const sx=cv.width/VW,sy=cv.height/VH;
  if(!arena.painted||sx===1||cv.width*cv.height>700000){
   backdrop=null;ctx.drawImage(arena.canvas,-arena.pad,-arena.pad);return
  }
  const pad=64,w=cv.width+2*pad,h=cv.height+2*pad;
  if(!backdrop||backdrop.width!==w||backdrop.height!==h){
   backdrop=document.createElement('canvas');backdrop.width=w;backdrop.height=h
  }
  const x=Math.round(cam.x*sx),y=Math.round(cam.y*sy);
  if(arena.backdrop!==backdrop||Math.abs(x-lastX)>pad||Math.abs(y-lastY)>pad){
   const pen=backdrop.getContext('2d',{alpha:false});
   pen.imageSmoothingEnabled=false;
   pen.drawImage(arena.canvas,pad-x-Math.round(arena.pad*sx),pad-y-Math.round(arena.pad*sy),
    Math.round(arena.canvas.width*sx),Math.round(arena.canvas.height*sy));
   lastX=x;lastY=y;arena.backdrop=backdrop
  }
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.drawImage(backdrop,lastX-x-pad,lastY-y-pad);ctx.restore()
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
 // Geometry is stable for a given radius. Compose the penumbra, contact
 // strip and directional shadow once, including the directionless Low tier.
 const shadows=new Map();
 function shadow(x,y,w,h,out=ctx){
  const light=profile.settings.quality>0;
  const key=w*64+h*2+Number(light);
  let stamp=shadows.get(key);
  if(!stamp){
   const a=Math.ceil(w*1.3+1),b=Math.ceil(h*1.3+w*.46+2);
   const pen=stampCanvas(2*a+Math.ceil(.65*w),2*b);
   pen.translate(a,b);
   const disc=(rx,ry,color)=>{
    pen.beginPath();pen.ellipse(0,0,rx,ry,0,0,TAU);pen.fillStyle=color;pen.fill()
   };
   if(light){
    pen.save();pen.transform(1,.35,-.32,1,w*.56,1);
    disc(w*1.13,h*1.17,'#0a173654');pen.restore()
   }
   disc(w,h,'#0b11289e');disc(w*.68,h*.64,'#0b0a19ad');
   stamp={img:pen.canvas,a,b};
   if(shadows.size>=36)shadows.delete(shadows.keys().next().value);
   shadows.set(key,stamp)
  }
  out.drawImage(stamp.img,Math.round(x)-stamp.a,Math.round(y)-stamp.b)
 }
 return {load,prepare,ready,base,ground,shadow,pool}
})();
