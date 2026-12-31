import {ground} from './ground.js';
import {makeLife} from './life.js';
import {flyer} from './flock.js';
import {places,depth,clamp} from './places.js';
const {min,max,sin,cos,abs,PI,sqrt}=Math;
const tau=PI*2;
const buildings=[[42,72,533,495],[587,220,644,274],[45,666,533,514],[604,716,620,446]];
const trees=[[0,0,603,601],[607,0,647,591],[0,601,570,653],[577,603,677,651]];
const load=file=>new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error(file));img.src=file;
});
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'#ffd37700');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function circle(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function project(x,z,tx,ty,scale,w,h){
  const px=tx-scale*x,py=ty-scale*depth*z;
  const P=(u,v)=>[px+scale*u,py+scale*depth*v];
  P.w=w;P.h=h;P.scale=scale;
  P.toWorld=(u,v)=>[(u-px)/scale,(v-py)/(scale*depth)];
  return P;
}
// Cache small tree rasters. Reducing an entire 1.5 MP atlas for every
// distant tree is expensive on mobile browsers, particularly in WebKit.
function cut(sheet,[x,y,w,h],maxSize){
  const img=document.createElement('canvas');
  img.width=min(w,maxSize);img.height=Math.round(img.width*h/w);
  const c=img.getContext('2d');c.imageSmoothingQuality='high';
  c.drawImage(sheet,x,y,w,h,0,0,img.width,img.height);return img;
}
function drawObject(c,p,P,art,lights){
  const [x,y]=P(p.x,p.z),w=p.width*P.scale;
  if(x<-w||x>P.w+w||y<-2||y>P.h+w*1.33)return;
  const img=(p.tree?art.tree:art.house)[p.art], h=w*img.height/img.width;
  const offset=p.tree?[.34,.5,.178,.43][p.art]:.5;
  const base=y+h*(p.tree?.036:.042),top=base-h;
  const lean=(x-P.w*.5)/P.w*h*.083;
  c.save();c.translate(x,base);
  // Overhead perspective. Tall crowns move a little further than the ground.
  c.transform(p.flip?-1:1,0,-lean/h,1,0,0);
  if(p.tree)c.drawImage(img,-offset*w,-h,w,h);
  else{
    c.drawImage(img,-w*.5,-h,w,h);
    lights.push({x,base,w,h,lean,id:p.art});
  }
  c.restore();
}
function bridgeRails(c,data,P){
  for(const [a,b,span] of data.bridges){
    const [ax,ay]=P(...a),[bx,by]=P(...b);
    if(ax<-P.scale*100||ay<-P.scale*100||ax>P.w+P.scale*100||ay>P.h+P.scale*100)continue;
    const l=Math.hypot(a[0]-b[0],a[1]-b[1]);
    const dx=(a[1]-b[1])/l*P.scale*span*.82,dy=(b[0]-a[0])/l*P.scale*span*.82*depth;
    for(const side of [-1,1]){
      const x=ax+side*dx,y=ay+side*dy,top=P.scale*1.9;
      for(let i=0;i<l;i+=3.5){
        c.strokeStyle='#624c37';c.lineWidth=max(1,P.scale*.34);
        c.beginPath();c.moveTo(x+(bx-ax)*i/l,y+(by-ay)*i/l);
        c.lineTo(x+(bx-ax)*i/l,y+(by-ay)*i/l-top);c.stroke();
      }
      c.beginPath();c.moveTo(x,y-top);c.lineTo(x+bx-ax,y+by-ay-top);
      c.lineWidth=P.scale*.78;c.strokeStyle='#614a32';c.stroke();
      c.lineWidth=P.scale*.38;c.strokeStyle='#fff0be';c.stroke();
    }
  }
}
// Window centres are local to each painted building, in atlas fractions.
const windows=[
 [[.214,.339],[.477,.183],[.477,.39],[.666,.577],[.903,.577],[.669,.811],[.905,.811]],
 [[.085,.692],[.156,.692],[.309,.418],[.373,.418],[.468,.418],[.552,.418],[.617,.418],
  [.309,.71],[.373,.71],[.552,.71],[.617,.71],[.802,.70],[.875,.70]],
 [],
 [[.265,.715],[.666,.716],[.782,.716]]
];
function lightWindows(c,buildings){
  for(const {x,base,w,h,lean,id} of buildings){
    glow(c,x,base-h*.32,w*.53,'#ffa64752');
    for(const [dx,dy] of windows[id]){
      const u=x+w*(dx-.5)+(1-dy)*lean,v=base+h*(dy-1);
      const r=w*(id===1?.01:.022);
      glow(c,u,v,7*r,'#ffcc628c');
      c.fillStyle='#ffe398';
      c.fillRect(u-r,v-1.45*r,2*r,r*1.32);c.fillRect(u-r,v+.13*r,2*r,r*1.32);
    }
  }
}
function light(c,P,t,night,lights,low){
  const {w,h}=P;
  const screen=c.createLinearGradient(w*.1,0,w*.6,h);
  if(night){
    c.save();
    c.globalCompositeOperation='multiply';
    screen.addColorStop(0,'#ffbabd');screen.addColorStop(.50,'#8078bd');screen.addColorStop(1,'#325294');
    c.fillStyle=screen;c.fillRect(0,0,w,h);c.restore();
    c.fillStyle='#241e5848';c.fillRect(0,0,w,h);lightWindows(c,lights);
  }else{
    screen.addColorStop(0,'#ffed9e52');screen.addColorStop(.5,'#fffaf200');screen.addColorStop(1,'#05515242');
    c.fillStyle=screen;c.fillRect(0,0,w,h);
  }
  const count=low?32:65;
  for(let i=0;i<count;i++){
    const x=(i*217.1+w*3+t*6+sin(t+i)*9)%w,y=(h*2+i*528.37+cos(t*.65-i)*9)%h;
    const s=.5+.5*sin(i+2.5*t);
    if(night&&s>.6)glow(c,x,y,7*s,'#ffdf8d8c');
    circle(c,x,y,(night?1.72:1.28)*s,night?'#ffe597':'#fffbd196');
  }
}
function flock(c,art,P,g,t,menu,wide){
  const night=g.species==='fox',{w,h}=P;
  const size=menu?min(w*(wide?.16:.315),h*.246,228):clamp(P.scale*25,39,min(h*.164,w*.20,140));
  const [px,py]=P(g.x,g.z);
  // Bank in a shallow arc while observing a stop. Keep the player
  // and both companions clear of the central architecture.
  const altitude=min(h*.31,max(h*.20,63*P.scale));
  const x=menu?w*(wide?.28:.49)+sin(.5*t)*w*.012:px+sin(t*.92)*g.bank*size*.55;
  const y=menu?h*(wide?.248:.32)+cos(t*1.4)*8:py-altitude+sin(t*2.6)*size*.052+cos(t*.92)*g.bank*size*.13;
  const face=menu?1:g.face;
  for(let i=2;i>=0;i--){
    const u=size*(i===0?1:i===1?.60:.51);
    const ax=x+(i===0?0:i===1?-1.05:1.07)*size*(.93+.068*cos(t+i));
    const ay=y+(i===0?0:i===1?.26:-.27)*size+u*.089*sin(i+t*2.7);
    if(!menu){
      c.fillStyle='#0b272f42';c.beginPath();c.ellipse(ax+.15*u,ay+altitude*.96,.39*u,.108*u,0,0,tau);c.fill();
    }
    const s=night?2.04:2.61;
    const phase=(t+i*.207+.04*sin(t*.9))*s;
    const flap=sin(t*1.77+i*.58)>-.34;
    if(night)glow(c,ax,ay,u*.81,'#ffdabb4c');
    flyer(c,art,night,ax,ay+u*.021*sin(tau*phase),u,false,phase,.051*cos(t*2+i)+g.tilt,flap,face);
  }
}
function mark(c,P,g,t){
  const points=[];
  if(g.target&&!g.auto){
    const [a,b]=P(...g.target);
    c.beginPath();c.arc(a,b,10+sin(t*4)*3,0,tau);
    c.strokeStyle='#fff5ad';c.lineWidth=2.5;c.stroke();
  }
  if(g.auto)return points;
  for(const [i,p] of places.entries()){
    const [x,y]=P(p.x,p.z);
    if(x<15||x>P.w-15||y<80||y>P.h-52)continue;
    const v=y+8+sin(t*2+i)*1.7;
    const done=g.found.has(i);
    points.push({x,y:v,i});
    circle(c,x,v,15,'#082e37d9');
    c.strokeStyle=done?'#e8ffe4':'#ffda86';c.lineWidth=1.6;c.stroke();
    c.textAlign='center';c.textBaseline='middle';c.font='bold 14px system-ui';c.fillStyle=done?'#e8ffe4':'#ffda86';
    c.fillText(done?'✓':String(i+1),x,v);
  }
  return points;
}
function atlas(canvas,data,g){
  const w=canvas.width,h=canvas.height,c=canvas.getContext('2d'),S=.427;
  const A=([x,z])=>[w*.5+(x-117)*S,h*.5+(z+70)*S*.73];
  const plot=p=>{c.beginPath();for(const v of p)c.lineTo(...A(v));};
  c.fillStyle='#e4d7ac';c.fillRect(0,0,w,h);
  for(const p of data.park){plot(p);c.fillStyle='#98ac77';c.fill();}
  for(const [p] of data.roads){plot(p);c.strokeStyle='#fff3ce77';c.lineWidth=1.6;c.stroke();}
  plot(data.ring);c.strokeStyle='#f9eeca';c.lineWidth=4;c.stroke();
  for(const p of data.water){plot(p);c.fillStyle='#418b98';c.fill();}
  const spots=places.map(p=>A([p.x,p.z]));
  for(const [i,[x,y]] of spots.entries()){
    circle(c,x,y,16,g.found.has(i)?'#08796a':'#163f41');
    c.strokeStyle='#fbf1cc';c.lineWidth=2.5;c.stroke();c.fillStyle='#ffffff';
    c.font='bold 18px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i+1,x,y);
  }
  const [ax,ay]=A([g.x,g.z]);circle(c,ax,ay,6,'#f67844');c.lineWidth=2;c.strokeStyle='white';c.stroke();
  return spots;
}
export async function makeView(canvas){
  const low=(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||new URLSearchParams(location.search).get('q')==='low';
  const [data,b,t,fox,...bird]=await Promise.all([fetch('./map.json').then(r=>r.json()),...['buildings.webp','trees.webp','fox.webp',...[0,1,2,3].map(i=>'cockatoo-art'+i+'.webp')].map(load)]);
  const art={house:buildings.map(part=>cut(b,part,low?400:620)),tree:trees.map(part=>cut(t,part,low?151:270)),fox,bird};
  const terrain=ground(data,low),life=makeLife(data);
  let w,h,P,pins=[];
  const c=canvas.getContext('2d',{alpha:false});
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    const ratio=min(low?1.23:2,devicePixelRatio||1,sqrt((low?920000:1970000)/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0);
  }
  resize();
  function render(g){
    const menu=g.phase==='menu',wide=w>h*1.22,t=g.time,night=g.species==='fox';
    const initial=clamp(sqrt(w*h)/228,2.04,5.9);
    let scale=menu?min(w*(wide?.00417:.0069),h*(wide?.008:.0054)):initial*g.zoom*g.approach;
    scale=max(scale,w/1050,h/957);
    const camX=menu?220+sin(t*.18)*8:g.x,camZ=menu?236+cos(t*.21)*5:g.z;
    const tx=w*(menu&&wide?.275:.5);
    const ty=h*(menu?(wide?.727:.55):wide?.612:.58);
    P=project(camX,camZ,clamp(tx,w-(968-camX)*scale,(camX+628)*scale),
      clamp(ty,h-(1048-camZ)*scale*depth,(camZ+1038)*scale*depth),scale,w,h);
    terrain.draw(c,P,t,night);bridgeRails(c,data,P);life(c,t,P,night,low);
    const lights=[];
    for(const p of terrain.objects)drawObject(c,p,P,art,lights);
    light(c,P,t,night,lights,low);
    pins=menu?[]:mark(c,P,g,t);
    flock(c,art,P,g,t,menu,wide);
  }
  function select(x,y){
    const p=pins.find(pin=>Math.hypot(x-pin.x,y-pin.y)<26);
    return p?[places[p.i].x,places[p.i].z]:P.toWorld(x,y);
  }
  return {resize,render,select,low,atlas:(canvas,g)=>atlas(canvas,data,g)};
}
