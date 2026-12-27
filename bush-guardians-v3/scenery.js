'use strict';
// Trunk anchors, canopy clearance and leaf shadows use world coordinates.
// The art generator has its own seed and never receives the run's RNG.
const scenery=(()=>{
 const {cell,blit,ramp,bark,honey,jade,moon,steel,ivory,ink,shade}=BushArt;
 const leaf=ramp('10202b 123135 134738 206249 388353 64a654 a7cc5c e3ee83');
 const gum=ramp('201b29 4f3437 7b5041 a37155 c69d72 e3c495 f7e1ad fff3d4');
 function stream(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
 function frond(g,x,y,size,p=leaf){
  const {line,poly}=g;
  for(let j=-4;j<=4;j++){
   const dx=j*size*.36,dy=-size*(1.42-Math.abs(j)*.21);
   line(p[1],2,x,y,x+dx*.57,y+dy,x+dx,y+dy*.74);
   line(p[5],1,x,y,x+dx*.58,y+dy-1,x+dx,y+dy*.74-1);
   for(let i=1;i<6;i++){
    const xx=x+dx*i/6,yy=y+dy*Math.sin(i*.38);
    poly(p[3+(i+j+8)%4],xx,yy,xx+size*.27,yy-3,xx+1,yy+3,xx-size*.28,yy+1)
   }
  }
 }
 function eucalypt(g,n,region){
  const {tube,ball,poly,line,box}=g,random=stream(370255+n*769),p=region===3?shade:region===2?jade:leaf;
  const wood=region===3?bark:gum;
  for(let d of [-1,1]){
   for(let j=0;j<3;j++)tube(wood,6,0,-19,d*(7+j*5),-6,d*(14+j*7),-4+j);
   tube(wood,8,0,-32,24*d,-58,35*d,-65,45*d,-88);
   tube(wood,3,28*d,-61,53*d,-63,61*d,-74)
  }
  tube(wood,16,-1,-7,5,-24,-4,-50,0,-65,-13,-84,-10,-103);
  for(let i=0;i<7;i++){
   const x=i*2-7;
   line(wood[2+i%5],i%2+1,x,-8,x+5,-25,x-4,-46,x,-68)
  }
  ball(wood[1],-3,-44,4,7);line(wood[6],2,-8,-44,-6,-51,-2,-53);
  for(let i=0;i<21;i++){
   const x=Math.sin(i*2.4)*(24+random()*34),y=-105+Math.abs(x)*.44+random()*17;
   ball(p,x,y,18,11,2);
   for(let j=0;j<22;j++){
    let a=x+random()*32-16,b=y+random()*18-11,dx=random()*13-6;
    poly(p[2+Math.floor(random()*4)],a,b,a+dx,b+8+random()*10,a+4,b+2);
    line(p[4+j%3],1,a,b,a+dx*.6,b+7)
   }
   if(region===0&&i%3===0)for(let j=0;j<15;j++)ball(honey[4+j%4],x+random()*19-10,y+random()*13-4,j%2+1);
  }
  frond(g,9,-3,12,p);frond(g,-17,-1,8,p)
 }
 function burrow(g){
  const {ball,box,line}=g;
  for(let j=0;j<21;j++){
   const a=j*2.4;
   ball(bark,Math.cos(a)*34,Math.sin(a)*16-16,10,6,2)
  }
  ball(ink,0,-16,32,14);ball('#120f1e',2,-14,26,11);
  for(let j=-4;j<=4;j++){
   let x=8*j,y=-28+j*j*.55;
   line(bark[5+j%2],2,x-3,y+1,x+3,y);box(honey[6],x-1,y-1,3,1)
  }
  frond(g,-32,-19,8);frond(g,29,-3,6);
 }
 function stump(g){
  const {tube,ball,line,box}=g;
  for(let d of [-1,1])tube(bark,8,d*9,-18,d*12,-6,d*19,-3);
  ball(bark,0,-8,17,7);tube(bark,32,0,-18,0,-20);
  for(let i=-7;i<=7;i++)line(bark[2+(i+9)%4],2,2*i,-21,2*i,-12,2*i+Math.sign(i)*3,-6);
  for(let j=0;j<5;j++)ball([ink,honey[4],gum[6],honey[4],gum[5]][j],0,-28,17-j*3,8-j);
  line(bark[2],1,3,-28,8,-29,12,-34);frond(g,11,-2,5);box(leaf[5],-16,-21,6,3)
 }
 function tunnel(x,y){
  const img=cell('tunnel',120,74,66,burrow);blit(ctx,img,x,y+11,.72,1)
 }
 function log(x,y){blit(ctx,cell('log',72,56,49,stump),x,y,.65,1)}
 const sites=[[119,242,112],[163,441,87],[309,547,119],[479,168,85],[673,229,119],[714,413,104],[570,563,97],[52,542,133],[779,351,101],[249,146,97]];
 function trees(region){
  return sites.map(([x,y,h],i)=>({x,y,h,n:i,tree:true,region}))
 }
 function occlusion(tree,r){
  const {x,y,h}=tree;
  let a=1;
  function fade(px,py,radius){
   const dx=Math.abs(x-px)-h*.62-radius,dy=Math.abs(y-h*.49-py)-h*.5-radius;
   a=Math.min(a,clamp(Math.max(dx,dy)/28,0,1))
  }
  fade(r.p.x,r.p.y-14,22);
  for(const m of r.mobs)if(!m.dead)fade(m.x,m.y-m.size*.43,m.size*.6);
  for(const m of r.drops)fade(m.x,m.y,13);
  for(const m of r.zones)fade(m.x,m.y,m.rad);
  if(r.pod)fade(r.pod.x,r.pod.y,25);
  return a
 }
 function draw(tree,r,t,q){
  const {x,y,h,n,region}=tree;
  const a=occlusion(tree,r);
  ctx.save();ctx.globalAlpha=.11+.89*a;
  const img=cell('tree/'+region+'/'+n%4,192,160,150,g=>eucalypt(g,n%4,region));
  blit(ctx,img,x,y,h/130,n%2?1:-1);
  if(q){
   const s=Math.sin(t*2+n);
   for(let j=0;j<6;j++){
    const dx=x+Math.sin(j*7+n)*h*.4,dy=y-h*.73+9*Math.cos(j*7);
    ctx.fillStyle=j%2?'#e0da74':'#8cbd65';
    ctx.fillRect(Math.round(dx+s*2),Math.round(dy+s),3,2)
   }
  }
  ctx.restore()
 }
 function bed(c,region){
  if(region!==0)return;
  const rand=stream(621);
  for(const [x,y,h] of sites){
   const g=c.createRadialGradient(x+18,y-14,3,x+18,y-14,h*.94);
   g.addColorStop(0,'#0b2435a6');g.addColorStop(1,'#05182c00');
   c.fillStyle=g;c.fillRect(x-h,y-h-20,h*2+20,h*2);
   for(let i=0;i<13;i++){
    const dx=x+rand()*108-54,dy=y+rand()*48-18;
    flora(c,['rock','fern','bush','flowers'][i%4],dx,dy,Math.round(10+rand()*21),i)
   }
  }
 }
 return {trees,draw,occlusion,bed,tunnel,log}
})();
