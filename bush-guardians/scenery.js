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
  for(const m of r.mobs)if(!m.dead){fade(m.x,m.y-m.size*.43,m.size*.6);if(!a)return 0}
  for(const m of r.drops)fade(m.x,m.y,13);
  for(const m of r.zones)fade(m.x,m.y,m.rad);
  if(r.pod)fade(r.pod.x,r.pod.y,25);
  const path=r.travel?.active;
  if(path?.status==='open'){
   for(const mark of path.marks||[])fade(mark.x,mark.y-9,24);
   if(path.cage)fade(path.cage.x,path.cage.y,29)
  }
  if(r.bush?.scene?.phase==='live'&&r.bush.scene.kind==='rescue')fade(r.bush.scene.x,r.bush.scene.y,28);
  for(const v of r.objects)if(v.hp>0)fade(v.x,v.y-6,15);
  return a
 }
 function draw(tree,r,t,q){
  const {x,y,h,n,region}=tree;
  const a=occlusion(tree,r);
  if(!a)return;
  ctx.save();ctx.globalAlpha=a;
  const img=treeCell(n,region);
  blit(ctx,img,x,y,h/130,n%2?1:-1);
  if(q&&region!==1){
   const s=Math.sin(t*2+n);
   for(let j=0;j<6;j++){
    const dx=x+Math.sin(j*7+n)*h*.4,dy=y-h*.73+9*Math.cos(j*7);
    ctx.fillStyle=region===3?'#af8bea':j%2?'#e0da74':'#8cbd65';
    ctx.fillRect(Math.round(dx+s*2),Math.round(dy+s),3,2)
   }
  }
  ctx.restore()
 }
 function bed(c,region){

  const rand=stream(621);
  for(const [x,y,h] of sites){
   const g=c.createRadialGradient(x+18,y-14,3,x+18,y-14,h*.94);
   g.addColorStop(0,'#0b2435a6');g.addColorStop(1,'#05182c00');
   c.fillStyle=g;c.fillRect(x-h,y-h-20,h*2+20,h*2);
   for(let i=0;i<13;i++){
    const dx=x+rand()*108-54,dy=y+rand()*48-18;
    if(region===0||region===2)flora(c,['rock','fern','bush','flowers'][i%4],dx,dy,Math.round(10+rand()*21),i);
    else if(region===1){
     for(let j=-4;j<=4;j++){
      c.fillStyle=j%2?'#d8a33c':'#945c27';c.fillRect(dx+j*1.5,dy-11+Math.abs(j)*2,2,12-Math.abs(j)*2)
     }
    }else{
     c.fillStyle='#523279';c.fillRect(dx,dy-6,2,6);c.fillStyle='#995bea';c.fillRect(dx-2,dy-7,6,3)
    }
   }
  }
 }
 function landmark(g,n,i){
  const {box,line,poly,ball,tube}=g;
  if(i===1){
   const sandstone=['#471d32','#742637','#993735','#ae4934','#dc6931','#ff9651','#ffbe6b'];
   for(let j=0;j<3;j++){
    let x=[-21,22,2][j],y=[-9,-5,-2][j];
    const tiers=[5,3,7][j]+n%2;
    for(let k=0;k<tiers;k++){
     const w=25-k*1.7+2*Math.sin(k*7+n+j),h=10+(k+j)%4,a=x+3*Math.sin(k*1.4);
     poly(sandstone[1],a-w,y-h,a+w,y-h-3,a+w+3,y,a-w-3,y+2);
     poly(sandstone[3+k%2],a-w,y-h,a+4,y-h-1,a-3,y,a-w-2,y);
     poly(sandstone[2],a+3,y-h,a+w-6,y-h,a+w-4,y,a-4,y);
     line(sandstone[5],2,a-w,y-h+2,a,y-h,a+w-3,y-h+1);
     for(let l=0;l<3;l++)box(sandstone[4],a-w+4+l*7,y-h+l%2*3,5,2);
     y-=h
    }
    ball(sandstone[4],x,y,14,5);line(sandstone[6],2,x-13,y-1,x-3,y-4,x+8,y-2)
   }
   for(let d of [-1,1])for(let j=-9;j<=9;j++)line(j%2?honey[5]:leaf[5],2,d*32,-2,d*32+j*2,-22+Math.abs(j)*2+Math.sin(j)*5);
   return
  }
  if(i!==3||n%2===0)eucalypt(g,n,i);
  if(i===2){
   for(let k=0;k<18;k++)line(gum[5+k%3],2,Math.sin(k)*6,-11-k*3,Math.sin(k)*6+5,-13-k*3);
   for(let j=0;j<5;j++)ball(jade,24+j*5,-(j%3)*4,8,3);
   return
  }
  if(i!==3)return;
  if(n%2){
   for(let d of [-1,1]){
    tube(steel,11,0,-8,11*d,-41,2,-56,d*36,-85,d*28,-106,d*48,-129);
    tube(steel,6,d*22,-73,d*46,-75,d*64,-106);
    tube(shade,4,d*42,-76,d*57,-67,d*73,-80);
    line(shade[6],2,0,-10,11*d,-41,2,-56,d*36,-85,d*28,-106)
   }
   tube(steel,15,-7,-8,6,-48,-2,-67,11,-85,5,-111,-7,-121);
   ball(ink,2,-55,7,11);ball(shade,1,-56,3,5)
  }
  for(let d of [-1,1]){
   tube(shade,5,0,-8,20*d,-2,38*d,-11,62*d,-5);
   for(let k=0;k<3;k++){
    const x=d*(18+k*7),h=25+(n+k*5)%3*8;
    poly(ink,x-6,-9,x-4,-h+8,x+5*d,-h,x+6,-8);
    poly(shade[4],x-4,-10,x-3,-h+8,x+5*d,-h+1,x+1,-10);
    line(shade[7],1,x-3,-h+9,x+5*d,-h)
   }
   for(let k=0;k<4;k++){
    const x=d*(42+k*5),h=11+k%2*5;
    line(moon[5],2,x,-5,x+1,-h);ball(shade,x,-h,5,3);box(ivory,x-2,-h-2,2)
   }
  }
 }
 function atmosphere(r,t,q,cam,trees){
  if(!q||!trees)return;
  const region=r.region;
  for(const {x,y,n,h} of trees){
   if(x<cam.x-100||x>cam.x+VW+100||y<cam.y-20||y>cam.y+VH+150)continue;
   const u=t*.78+n*7;
   if(region===0){
    daylight.pool(ctx,x-30,y-3,57+8*Math.sin(u),'#fede742d');
    // Small blue wrens hop low around the fern beds.
    if(!(n%3)){
     const a=Math.round(x+42+15*Math.cos(u)),b=Math.round(y+11-9*Math.max(0,Math.sin(u*5)));
     ellipse(a,b,4,3,'#172438');ellipse(a-2,b-3,3,3,'#26b5e9');
     ctx.fillStyle='#bff9ec';ctx.fillRect(a-3,b-4,1,1);ctx.fillStyle='#223450';ctx.fillRect(a+2,b-3,6,2)
    }
   }else if(region===1){
    for(let j=0;j<4*q;j++){
     ctx.fillStyle=j%2?'#ffedb540':'#923c232b';
     ctx.fillRect(Math.round(x-36+18*Math.sin(u+j)),Math.round(y+4+2*Math.sin(u*4+j)+j*2),18+j*4,1)
    }
   }else if(region===2){
    if(q===2){
     ctx.save();ctx.translate(x,y);ctx.scale(1,-.43);ctx.globalAlpha=.19;
     blit(ctx,treeCell(n,region),0,0,h/130,n%2?1:-1);ctx.restore()
    }
    for(let j=0;j<12;j++){
     const a=x+21+j*2.5,b=y-12-10*Math.sin(j*5)-6;
     ctx.fillStyle=j%2?'#50874b':'#94b84d';
     for(let k=0;k<6;k++)ctx.fillRect(Math.round(a+k*.7*Math.sin(u+j*.2)),Math.round(y+(b-y)*k/6),2,5)
    }
    ctx.save();ctx.strokeStyle='#acf8e49a';ctx.beginPath();ctx.ellipse(x,y+6,28+6*Math.cos(u),5+Math.cos(u),0,.12,2.88);ctx.stroke();ctx.restore()
   }else{
    daylight.pool(ctx,x+16,y-15,43+6*Math.cos(u),'#b042ee54');
    for(let j=0;j<6;j++){
     const d=6+j*6;
     ctx.fillStyle=j%2?'#a64deb':'#eac1ff';ctx.fillRect(x+d,Math.round(y+10*Math.sin(n+d*.15+u*.25)),3,1)
    }
   }
  }
  if(q===2&&(region===2||region===3)){
   ctx.save();ctx.globalAlpha=.4;ctx.scale(1,.26);
   for(let j=0;j<5;j++)daylight.pool(ctx,(j*217+t*10)%(W+200)-100,260+j*407,138,region===2?'#d2f6ff45':'#9d9eff38');
   ctx.restore()
  }
 }
 function treeCell(n,region){return cell('tree/'+region+'/'+n%4,192,160,150,g=>landmark(g,n%4,region))}

 return {trees,draw,occlusion,bed,tunnel,log,atmosphere,treeCell}
})();
