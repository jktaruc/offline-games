import {places,depth} from './places.js';
const {cos,sin,hypot,PI}=Math;
const tau=2*PI;
const x0=-640,z0=-1050, mw=1620,mh=2110;
function line(c,points,fill){
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  if(fill)c.closePath();
}
function stroke(c,color,w){c.lineWidth=w;c.strokeStyle=color;c.stroke();}
function spot(c,x,y,r,b,col){
  c.beginPath();c.ellipse(x,y,r,b,0,0,tau);c.fillStyle=col;c.fill();
}
function path(c,data,color,border,w){
  c.beginPath();
  for(const [points,width] of data)if(width===w){
    c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  }
  stroke(c,border,w+1.3);stroke(c,color,w);
}
function field(c,x,z,r,a,b) {
  const g=c.createRadialGradient(x,z,0,x,z,r);
  g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;
  c.fillRect(x-r,z-r,2*r,2*r);
}
// Spacing only. Tests use the original world paths even on the low preset.
function inside(x,z,poly){
  let found=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[u,v]=poly[j];
    if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)found=!found;
  }
  return found;
}
function garden(c,random){
  // Raised beds and clipped hedges in the garden south of the house.
  c.save();c.translate(218,483);c.rotate(.29);
  c.fillStyle='#708f55';c.fillRect(-29,-40,58,79);
  c.fillStyle='#efd5a6';c.fillRect(-27,-38,54,75);
  for(const x of [-18,-7,7,18])for(const z of [-33,-16,5,22]){
    c.fillStyle='#345f45';c.fillRect(x-4,z+1,9,13);
    c.fillStyle='#699450';c.fillRect(x-5,z,9,13);
    const cols=random()<.6?['#a42c42','#e75350','#ff9071','#ffd6a8']:['#be5376','#ec819d','#f7caba','#fff8ca'];
    for(let i=0;i<56;i++){
      const bx=x+random()*8-4.5, by=z+random()*12;
      spot(c,bx,by,.75,.86,cols[i%4]);
    }
  }
  spot(c,0,0,6,6,'#65744d');spot(c,0,-.5,5.4,5.4,'#f8ecc8');
  spot(c,0,-.6,4,4,'#55a9aa');spot(c,0,-1.5,1.7,1.7,'#fff6d5');c.restore();
}
function bridge(c,a,b,w){
  const length=hypot(b[0]-a[0],b[1]-a[1]);
  c.save();c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
  c.fillStyle='#143d496b';c.fillRect(3,-w*.5-2,length,w+1.7);
  c.fillStyle='#594736';c.fillRect(0,-w*.5-.55,length,w+1.1);
  for(let i=0;i<length;i+=1.2){
    c.fillStyle=i%3<1.5?'#ceaa7a':'#e0bf8e';c.fillRect(i,-w*.5,1.12,w);
  }
  for(const o of [-w*.5,w*.5]){
    c.fillStyle='#fff1cc';c.fillRect(0,o-.33,length,.68);
    for(let i=0;i<=length;i+=4){
      c.fillStyle='#5b4539';c.fillRect(i,o-.42,.84,.9);
    }
  }
  c.restore();
}
export function ground(data,low) {
  let seed=452817;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const scale=low?1.15:1.87;
  const sheet=document.createElement('canvas');
  sheet.width=Math.ceil(mw*scale);sheet.height=Math.ceil(mh*scale*depth);
  const c=sheet.getContext('2d',{alpha:false,willReadFrequently:true});
  c.scale(scale,scale*depth);c.translate(-x0,-z0);
  c.lineCap='round';c.lineJoin='round';
  c.fillStyle='#779569';c.fillRect(x0,z0,mw,mh);
  for(const p of data.park){line(c,p,true);c.fillStyle='#aac46f';c.fill();}
  for(let i=0;i<440;i++){
    const x=x0+rand()*mw,z=z0+rand()*mh;
    field(c,x,z,33+rand()*210,rand()<.55?'#f8df795e':'#326f5d63','#b7cf7600');
  }
  for(const [x,z] of [[76,101],[220,240],[220,483],[480,305],[164,-375],[298,257]]){
    field(c,x,z,142,'#e4e286c2','#feda7100');
  }
  // Stippled grass, painterly streaks and small patches of wildflowers.
  const palette=['#fcf9b629','#ffed9d49','#e7ed9240','#68955828','#36654520'];
  for(let i=0;i<(low?21000:49000);i++){
    const x=x0+rand()*mw,z=z0+rand()*mh;
    spot(c,x,z,.25+rand()*6,.3+rand()*2.5,palette[i%5]);
    if(i%5===0)for(let j=0;j<9;j++)spot(c,x+rand()*9,z+rand()*7,.3+rand()*.65,.55,j%3?'#ffffd354':'#16695333');
  }
  for(let i=0;i<6;i++){
    c.beginPath();c.ellipse(98,80,74+i*6,51+i*7,-.14,.81,3.47);
    stroke(c,'#59875053',2.3);stroke(c,'#f3e292ac',.94);
  }
  for(const w of [9,8,6,3])path(c,data.roads,w>6?'#c8bc9d':w===6?'#ddc798':'#f4dda2','#715c3d33',w);
  line(c,data.ring);stroke(c,'#a79475',8.8);stroke(c,'#d1bea0',7.6);stroke(c,'#f1d7a8',5.7);
  line(c,data.creek);stroke(c,'#5e7954',6.5);stroke(c,'#57a8a1',4.8);
  const waterSpots=[];
  for(const p of data.water){
    line(c,p,true);stroke(c,'#47745099',9);stroke(c,'#b79063',5.1);stroke(c,'#f9d99c',3.2);
    const water=c.createLinearGradient(130,-250,350,170);
    water.addColorStop(0,'#3b938e');water.addColorStop(.54,'#328fa4');water.addColorStop(1,'#50a9b2');
    c.fillStyle=water;c.fill();
    c.save();c.clip();stroke(c,'#6ccabc',14);stroke(c,'#a3d9b0',6);stroke(c,'#dbedbc',2.3);
    const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]),lx=Math.min(...xs),lz=Math.min(...zs),rw=Math.max(...xs)-lx,rh=Math.max(...zs)-lz;
    for(let i=0;i<rw*rh*.084;i++){
      const x=lx+rand()*rw,z=lz+rand()*rh;
      if(!inside(x,z,p))continue;
      spot(c,x,z,.4+rand()*4,.1+rand()*.42,i%3?'#c7faf33d':'#0b576d33');
      if(i%4===1)waterSpots.push([x,z,rand()]);
    }
    c.restore();
  }
  for(const [a,b,w] of data.bridges)bridge(c,a,b,w*1.72);
  garden(c,rand);
  // Keep trunks away from the paths and clear sightlines to all seven sights.
  const occupied=new Set(),key=(x,z)=>Math.round(x/4)*5000+Math.round(z/4);
  for(const [p] of data.roads.concat([[data.ring]]))for(let j=1;j<p.length;j++){
    const [x,z]=p[j-1],dx=p[j][0]-x,dz=p[j][1]-z,steps=Math.ceil(hypot(dx,dz)/3);
    for(let k=0;k<steps;k++)occupied.add(key(x+dx*k/steps,z+dz*k/steps));
  }
  const objects=[];
  function tree(x,z,size,kind){
    if(occupied.has(key(x,z))||data.water.some(p=>inside(x,z,p)))return;
    if(places.some(p=>hypot((p.x-x)/(p.width?p.width*.59+size*.46:37),(p.z+15-z)/(p.width?47+size*.55:43))<1))return;
    if(hypot(x-76,(z-101)*1.5)<69)return;
    const r=kind===undefined?rand():kind;
    const art=r<.36?0:r<.60?1:r<.954?2:3;
    objects.push({x,z,art,width:size,flip:rand()<.45,tree:true});
    // Layered grounding and shadows fall away from the high left sun.
    spot(c,x+size*.3,z+size*.46,size*.48,size*.39,'#23493d35');
    spot(c,x+size*.21,z+size*.30,size*.43,size*.32,'#24463c2d');
    spot(c,x+size*.09,z+size*.14,size*.26,size*.22,'#14433538');
    spot(c,x,z,size*.14,size*.09,'#17423657');
  }
  for(let i=0;i<2500;i++){
    const x=x0+rand()*mw,z=z0+rand()*mh;
    const park=data.park.some(p=>inside(x,z,p));
    if(park&&rand()<.57)continue;
    const size=17+rand()*26;tree(x,z,size);
    if(!park||rand()<.32)for(let j=0;j<3;j++)tree(x+rand()*62-31,z+rand()*68-34,13+rand()*19);
  }
  for(const [x,z] of data.water[0])if(rand()<.81)tree(x+rand()*24-12,z+rand()*28-14,17+rand()*21);
  for(let x=286;x<440;x+=26){
    const z=236+(x-220)*.265;
    tree(x,z-19,24+rand()*11,.62);tree(x,z+19,19+rand()*8,.23);
  }
  for(const p of places)if(p.art!==undefined){
    objects.push(p);
    const {x,z,width:w}=p;
    spot(c,x+.085*w,z,w*.55,w*.19,'#203e414d');spot(c,x,z,w*.50,w*.105,'#192e364d');
    if(p.art===1){
      for(const f of [-1,1])for(let i=0;i<12;i++){
        const u=x+f*(11+i*3.5),v=z+6+Math.sin(i*.28)*3;
        spot(c,u,v,2.7,2.2,'#426644');spot(c,u-.5,v-.9,2,1.7,'#79a150');
      }
    }
  }
  objects.sort((a,b)=>a.z-b.z);
  function draw(ctx,P,t,night){
    const [u,v]=P(x0,z0);
    ctx.drawImage(sheet,u,v,sheet.width*P.scale/scale,sheet.height*P.scale/scale);
    for(const [x,z,k] of waterSpots){
      const [a,b]=P(x,z);if(a<0||b<0||a>P.w||b>P.h)continue;
      const q=Math.max(0,sin(t*1.5+z*.6+k*5));
      if(q>.3)spot(ctx,a+cos(t*1.4+k)*P.scale,b,P.scale*q*(.4+k*1.6),.25+.13*P.scale,night?'#e8e0ffbd':'#feffedcb');
    }
  }
  return {draw,objects};
}
