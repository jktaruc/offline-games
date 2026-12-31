const mod=(x,h)=>(x%h+h)%h;
// Each cell is registered to the shoulder (feet for a roosting animal).
// The four hand illustrated poses are never bent or tweened into one another.
const foxRects=[
 [140,0,360,625,315,22,595],
 [627,0,627,568,948,412,570],
 [0,704,627,398,368,929,619],
 [644,628,610,626,965,766,565]
];
const birdRects=[
 [0,0,400,400,198,350,272],
 [0,0,400,400,225,216,281],
 [0,0,400,400,225,216,281],
 [0,0,400,400,225,216,281]
];
export function flyer(c,art,night,x,y,size,perched,phase,tilt,flap,face=1){
  const cycle=mod(phase,1);
  const pose=perched?0:!flap?2:cycle<.24?1:cycle<.45?2:cycle<.70?3:2;
  const [sx,sy,w,h,ax,ay,ref]=(night?foxRects:birdRects)[pose];
  c.save();
  c.translate(x,y);c.scale(face,1);c.rotate(tilt);
  const scale=size/ref;
  c.scale(scale,scale);
  c.drawImage(night?art.fox:art.bird[pose],sx,sy,w,h,sx-ax,sy-ay,w,h);
  c.restore();
}
