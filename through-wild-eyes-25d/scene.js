// The player plane, banks, water, near leaves and two wingmates all have
// different depths. Use CSS pixels for the film and a capped backing store.
import {drawBranch, drawSpray, drawFood} from './gum.js';

const TAU = Math.PI*2;
const {sin,cos,abs,min,max}=Math;
const clamp=(v,lo=0,hi=1)=>min(hi,max(lo,v));
const smooth=v=>{ v=clamp(v); return v*v*(3-2*v); };
const mix=(a,b,t)=>a+(b-a)*t;
const rand=n=>{let v=sin(n*31.8671+83)*7631.73;return v-Math.floor(v);};
const mod=(x,h)=>(x%h+h)%h;
function load(src){
  return new Promise((resolve,reject)=>{
    const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Cannot open '+src));img.src=src;
  });
}
function dot(c,x,y,r,col){
  c.beginPath(); c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill();
}
function glow(c,x,y,r,core,edge){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,core);g.addColorStop(1,edge);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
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
function flyer(c,art,night,x,y,size,perched,phase,tilt,flap,face=1){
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
function star(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.18,y-r*.2);
  c.lineTo(x+r*.66,y);c.lineTo(x+r*.18,y+r*.2);c.lineTo(x,y+r);c.lineTo(x-r*.18,y+r*.2);
  c.lineTo(x-r*.66,y);c.lineTo(x-r*.18,y-r*.2);c.closePath();c.fill();
}
function landscape(c,sky,w,h,night,pan,time,bob,low,menu){
  const sourceY=night?445:1;
  const horiz=h*.58+bob;
  const margin=max(1,w/h);
  const wide=max(w*1.48,h*(w<h?2.66:3.6));
  const drift=(wide-w)*(.12+.80*pan);
  const sx=drift*sky.width/wide, sw=w*sky.width/wide;
  // Far ridge moves only a little with the tracking camera.
  c.drawImage(sky,sx,sourceY,sw,341,0,0,w,horiz+1);
  const top=horiz, depth=h-top;
  c.drawImage(sky,sx,sourceY+340,sw,99,0,top,w,depth);
  // Small independent bands of refracted river reflections.
  const rows=low?13:29;
  for(let i=0;i<rows;i++){
    const z=(i+.4)/rows;
    const shift=sin(time*1.2+i*5)*z*sw*.012;
    c.drawImage(sky,clamp(sx+shift,0,sky.width-sw),sourceY+342+z*92,sw,1.2,
      0,top+depth*z,w,max(1,depth*.008*(1+z)));
  }
  const shade=c.createLinearGradient(0,top,0,h);
  shade.addColorStop(0,'#04253b00');shade.addColorStop(1,night?'#0b1a3eaa':'#003d4d9c');
  c.fillStyle=shade;c.fillRect(0,top,w,depth);
  const sunX=menu ? (w/h>=1.2?w*.392:w*.817) : w*(.78-.53*pan);
  const sunY=h*(menu?.212:(night?.249:.26))+bob;
  const radius=min(h,w)*(night?.046:.042);
  glow(c,sunX,sunY,radius*4,night?'#fff7dc7d':'#ffdc7eac','#ffe5b900');
  dot(c,sunX,sunY,radius,night?'#fff2d9':'#fff9df');
  if(night){
    for(let i=0;i<16;i++){
      const a=i*8, rr=rand(i)*radius*.8;
      dot(c,sunX+cos(a)*rr,sunY+sin(a)*rr,radius*rand(i+21)*.17,'#dba69c29');
    }
  }else{
    glow(c,sunX,sunY,radius*2,'#ffffeef5','#fff0a200');
  }
  c.fillStyle=night?'#f7e7d4':'#fff9d6';
  for(let i=1;i<=(low?58:122)*margin;i++){
    const z=rand(i+52),color=(sin(i*23+time*(1+z))*0.5+0.5);
    const x=i%3===0 ? sunX+(rand(i+9)-.5)*w*(.12+.6*z) : mod(rand(i+23)*w-pan*w*(1+z),w);
    c.globalAlpha=(i%3===0?.68:.4)*color;
    c.fillRect(x,top+depth*z,1+rand(i+6)*(6+z*21),.55+z);
  }
  c.globalAlpha=1;
}
// A passing flock in the distant air gives scale to the bridge.
function farFlight(c,w,h,night,t,d){
  c.save();c.lineCap='round';c.strokeStyle=night?'#2c294d':'#285767';c.globalAlpha=.53;
  for(let i=0;i<7;i++){
    let x=mod(w*1.22-d*.215-i*22,w*1.5)-60;
    const y=h*(.33+.023*sin(t*.45))+abs(i-3)*6+sin(i*9+t*2)*2;
    const z=(sin(t*6+i*.88)*.52+.2),size=3+rand(i)*4;
    c.lineWidth=size*.22;
    c.beginPath();c.moveTo(x-size,y-size*z);
    c.quadraticCurveTo(x-size*.37,y-size*(z+.33),x,y);
    c.quadraticCurveTo(x+size*.37,y-size*(z+.33),x+size,y-size*z);c.stroke();
  }
  c.restore();
}
function reeds(c,w,h,d,t,night,low){
  // Perspective makes the nearest reeds pass faster than the riverbank.
  const stride=clamp(h*.38,120,360),speed=1.55;
  const first=Math.floor(d*speed/stride);
  for(let i=first-1;i<=first+Math.ceil(w/stride)+1;i++){
    const x=i*stride-d*speed;
    const y0=h*(1.01+rand(i+9)*.02);
    const sz=h*(.12+.11*rand(i+12));
    for(let k=0;k<(low?13:29);k++){
      const n=k+i*37;
      const side=rand(n)*2-1;
      const bx=x+side*stride*.65;
      const tx=bx+sz*(sin(n)*.43+.06*sin(t*2+n));
      const ty=y0-sz*rand(n+5);
      const mid=bx+(tx-bx)*.25;
      c.fillStyle=(night?['#0a243a','#122e45','#152d48','#193d4d']:['#214737','#34603a','#698039','#98a04e'])[k%4];
      c.beginPath();c.moveTo(bx-4,y0);c.quadraticCurveTo(mid-6,ty+4,tx,ty);
      c.quadraticCurveTo(mid+3,ty+10,bx+6,y0);c.closePath();c.fill();
    }
  }
}
function canopy(c,w,h,night,t,dist,menu){
  const radius=clamp(min(w,h)*.30,73,224);
  const stride=radius*1.38;
  const first=Math.floor(dist/stride);
  for(let k=first-1;k<=first+Math.ceil(w/stride)+1;k++){
    const x=k*stride-dist;
    const length=radius*(.6+rand(k)*.6)*(menu?1:.7);
    if (menu && x>0 && x<w-radius*.32)continue;
    drawSpray(c,x,-.10*length,length,(rand(k+9)-.45)*1.14,night,t);
    drawSpray(c,x-10,-.24*length,length*.85,.83,night,t+1.9);
  }
  if(menu)drawSpray(c,w,-4,radius,.88,night,t+.4);
}
function flecks(c,w,h,night,t,d){
  for(let i=0;i<27;i++){
    const a=rand(i),k=i*2.3;
    const x=mod(rand(i+39)*w-d*(.18+rand(i)*.65)+cos(t*.6+k)*21,w);
    const y=h*(.16+.67*a)+sin(t*.85+k)*16;
    const r=.8+rand(i+12)*1.6;
    c.globalAlpha=.36+.34*sin(t*1.8+k);
    if(night)glow(c,x,y,r*4,'#ffd976d9','#ffc38900');
    dot(c,x,y,r,night?'#fff4b0':'#fff7d3');
  }
  c.globalAlpha=1;
}
// Hand-registered branch poses and individually timed wing beats.
function perch(c,a,night,gripX,gripY,branchSize,size,t,side,near=true,show=true){
  drawBranch(c,gripX,gripY,branchSize,side,near?'home':(night?'flower':'seed'),night,t);
  if(!show)return;
  const u=t+(near?0:1.52);
  const bend=night?sin(u*1.5)*.055:.022*sin(u*2)+Math.pow(max(0,sin(u*1.11)),12)*.145;
  flyer(c,a,night,gripX,gripY,size,true,0,bend,false,side);
}
function menuScene(c,a,w,h,n,t){
  const wide=w/h>=1.2;
  const unit=min(w,h);
  const size=min(h*.35,unit*(wide?.38:.55));
  const x=wide?w*.268:w*.45;
  const y=wide?(n?.29:.67)*h:(n?.303:.565)*h;
  const len=max(x*1.1,size*1.08);
  // Perched pair, held away from the title and primary animal.
  const small=size*.38;
  const bx=wide?x+size*.43:w*.82;
  const by=wide?h*(n?.24:.54):h*(n?.34:.478);
  c.save();c.globalAlpha=.86;
  if(!wide)perch(c,a,n,bx,by,w-bx+26,small,t,-1,false);
  c.restore();
  perch(c,a,n,x,y,len,size,t,1);
}
// The collectors sit on a second riverbank. The trunk continues past
// the player after the food has been taken, behind the flight plane.
function feedingTree(c,tx,ty,l,h,n,t,index){
  const span=l*(.35+.11*rand(index+6)),bx=tx+span*1.23;
  const height=ty+.025*l;
  c.save();
  c.globalAlpha=.92;
  c.translate(bx,height);
  const w=span*.135;
  const top=-height-w;
  const bottom=h-height+w;
  const slope=(index%2===0?.28:-.38)*span;
  const trunk=new Path2D();
  trunk.moveTo(-w*1.3,bottom);
  trunk.quadraticCurveTo(w*1.6,bottom*.52,-w*.85,0);
  trunk.bezierCurveTo(-w*1.6,-height*.25,slope*.95,-height*.4,slope-w*.34,top);
  trunk.lineTo(slope+w*.78,top);
  trunk.bezierCurveTo(slope+w*.85,-height*.4,w*.43,-height*.32,w*.74,0);
  trunk.quadraticCurveTo(w*3,bottom*.64,w*1.18,bottom);
  trunk.closePath();
  const bark=c.createLinearGradient(-w,0,w*1.8,0);
  const tones=n?['#332841','#8c6470','#5e4253','#302339','#231f34']:['#815646','#ebc197','#bf9269','#725345','#62453e'];
  tones.forEach((v,i)=>bark.addColorStop(i*.25,v));
  c.fillStyle=bark;c.fill(trunk);
  c.save();c.clip(trunk);
  for(let i=1;i<35;i++){
    const x=(rand(11*i+5)-.4)*w*4;
    const y=rand(i*13)*h-height;
    c.fillStyle=tones[i%tones.length];c.globalAlpha=.37;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-w*.5,y+w*2,x+w*.21,y+w*4);
    c.lineTo(x+w*.08,y+w*1.4);c.closePath();c.fill();
  }
  c.restore();
  for(let i=0;i<5;i++){
    const y=-height*.48-i*span*.31;
    const x=mix(0,slope,clamp(-y/height));
    drawSpray(c,x,y,span*(.76+rand(i+index)*.53),i%2?1.38:-1.4,n,t+i);
  }
  drawSpray(c,0,w*1.6,span*.85,-1.3,n,t+2);
  c.restore();
  drawBranch(c,tx+span*.305,ty+l*.027,span,-1,'home',n,t);
}
function labels(c,x,y,text,s){
  c.save();c.textAlign='center';c.font='bold '+s+'px system-ui,sans-serif';
  c.lineJoin='round';c.lineWidth=3.5;c.strokeStyle='#102333cc';c.strokeText(text,x,y);c.fillStyle='#fff6ce';c.fillText(text,x,y);c.restore();
}
export async function createScene(canvas){
  const [sky,fox,...bird]=await Promise.all(['river.webp','fox.webp',...[0,1,2,3].map(i=>'cockatoo-art'+i+'.webp')].map(load));
  const art={sky,fox,bird};
  const c=canvas.getContext('2d',{alpha:false});
  const low=!!(navigator.deviceMemory && navigator.deviceMemory<=4)||!!(navigator.hardwareConcurrency && navigator.hardwareConcurrency<=4)||new URLSearchParams(location.search).get('q')==='low';
  let w,h,ratio;
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    ratio=min(low?1.25:2,devicePixelRatio||1,Math.sqrt((low?950000:1850000)/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0);
  }
  resize();
  function render(g) {
    const n=g.species==='fox',t=g.sceneTime,menu=g.phase==='menu',p=g.time/g.duration;
    const u=min(w,h),l=min(630,max(290,u));
    const start=smooth((g.time-1)/1.55),end=smooth((g.time-44.4)/2.45);
    const world=clamp((g.time-1.0)/45.8);
    const altitude=g.y;
    const d=menu?0:l*world*11.5;
    const bob=menu?0:(.48-altitude)*h*.11*(1-end)*start;
    const pan=menu?.23+.026*sin(t*.15):world;
    landscape(c,sky,w,h,n,pan,t,bob,low,menu);
    farFlight(c,w,h,n,t,d);
    if(menu){
      menuScene(c,art,w,h,n,t);
    }else{
      const hand=g.time<1 || g.time>=46.85;
      const size=clamp(u*.292,77,182);
      const x=w*(w<h?.404:.35);
      const x0=x+l*.04, x1=w*(w<h?.614:.635);
      const px=mix(mix(x0,x,start),x1,end);
      const mid=h*(n?.412:.542);
      const rootY=mid+(n?-.12:.28)*size;
      const py=mix(mix(mid,h*altitude+bob,start),mid,end);
      const speed=l*.315;
      const from=x0-speed*max(0,g.time-1);
      const to=x1+speed*max(0,46.85-g.time);
      // Different depth on the banks. Sweep below the active path.
      for(let i=0;i<8;i++){
        let bx=(i+.34)*l*1.94-d*.94;
        if(bx<-.6*l||bx>w+.6*l)continue;
        const by=h*(.93+rand(i)*.09);
        drawSpray(c,bx,by,l*.305,2.4+rand(i)*1.1,n,t+i);
      }
      if(from>-.5*l)perch(c,art,n,from,rootY,max(x0*1.2,l*.5),size*.95,t,1,true,hand&&g.time<1);
      if(to<w+.5*l)perch(c,art,n,to,rootY,max((w-x1)*1.23,l*.5),size*.95,t,-1,true,hand&&g.time>45);
      g.targets.forEach((v,i)=>{
        const tx=x+(v.at-g.time)*speed;
        if(tx<w+l*.12&&tx>-l*1.23)feedingTree(c,tx,v.y*h+bob,l,h,n,t,i);
      });
      const target=g.targets.find(v=>!v.passed);
      const kind=n?'flower':'seed';
      if(target){
        const ahead=target.at-g.time,tx=x+ahead*speed,ty=target.y*h+bob;
        const foodSize=clamp(l*.145,40,73);
        if(ahead<5.9 && tx>w-foodSize*.74){
          const ex=w-23;
          c.globalAlpha=clamp(6-ahead);
          drawFood(c,ex,ty,foodSize*.57,kind,n,t);
          c.globalAlpha=1;
        }
        if(tx<w+foodSize*.7&&ahead>=-.035){
          if(g.vision){
            glow(c,tx,ty,foodSize*1.7,'#fff199b2','#fce68300');
            for(let i=1;i<9;i++){
              const f=i/9;
              const dy=mix(py,ty,smooth(f));
              dot(c,mix(x,tx,f),dy,2.3,'#fff5a8');
            }
          }
          drawFood(c,tx,ty,foodSize,kind,n,t);
        }
      }
      // Two wingmates on a deeper plane, with separate glide cycles.
      for(let i=0;i<2;i++){
        const up=i===0;
        // One member arcs over the player at a greater depth.
        const farPass=up?smooth((g.time-13)/4)*smooth((23-g.time)/4):0;
        const dy=(up?-.172:.152)*l;
        const slot=up?-.208:-.276;
        const distance=l*(slot+.035*sin(t*1.2+i*2)+farPass*.46);
        const sy=clamp(py+dy+sin(t*2.35+i)*l*.029,.17*h,.758*h);
        const sx=px+distance*min(1,w/l);
        const otherSize=size*(up?.64:.54)*(1-.23*farPass+.05*sin(t*.68+i));
        const flight=g.time>.58+i*.17&&g.time<46.65+i*.15;
        const grip=up?-.33:-.62;
        const off=grip*min(l*.51,max(x0*.97,l*.41));
        if(!flight){
          const rest=g.time<1?from:to;
          const direction=g.time<1?1:-1;
          const gx=rest+off*direction;
          const gy=rootY+size*(up?.035:.084);
          flyer(c,art,n,gx,gy,otherSize,true,0,sin(t*3+i)*.071,false,direction);
        } else {
          const depart=smooth((g.time-.58-i*.17)/1.32),arrive=smooth((g.time-45.18)/1.47);
          const aX=mix(mix(x0+off,sx,depart),x1-off,arrive);
          const aY=mix(mix(mid,sy,depart),mid,arrive);
          flyer(c,art,n,aX,aY,otherSize,false,t*(n?2.58:2.9)+i*.44,g.tilt*.58,sin(t*2+i)>-.45);
        }
      }
      if(!hand){
        const rising=g.v<-.026,flapping=rising||g.held>0||start<1||end>.05||sin(t*2.2)>.34;
        const flapPhase=t*(n?2.28:2.77);
        const lift=(flapping?sin(TAU*flapPhase)*.019:sin(t*2.7)*.025)*size;
        const water=h*.827+bob;
        const over=clamp((altitude-.59)*7)*start*(1-end);
        if(over>.02){
          c.save();c.globalAlpha=over*.75;c.strokeStyle='#defdff';c.lineWidth=1.7;
          for(let k=0;k<5;k++){
            const tail=mod(t*2.6+k*.2,1);
            c.beginPath();c.ellipse(px-tail*l*.35,water+tail*4,tail*l*.09+3,1+tail*l*.014,0,0,TAU);c.stroke();
          }
          c.restore();
          if(altitude>.688&&g.time>3&&g.time<44.4)star(c,px-size*.6,water-size*.085,6,'#fff8c4');
        }
        // Oblique water reflection and a separate contact shadow.
        c.save();c.globalAlpha=.15*over;c.translate(0,water*2);c.scale(1,-1);
        flyer(c,art,n,px,py+lift,size,false,flapPhase,g.tilt,flapping);c.restore();
        flyer(c,art,n,px,py+lift,size,false,flapPhase,g.tilt,flapping);
      }
      const burst=g.time-g.hit;
      if(burst>=0&&burst<.87){
        c.save();c.globalAlpha=1-burst/.87;
        for(let i=0;i<11;i++){
          const a=i*TAU/11,rr=size*(.18+burst*.84);
          star(c,x+cos(a)*rr,py+sin(a)*rr,5+rand(i)*6,'#fff3a9');
        }
        labels(c,x+size*.4,py-size*(.31+burst*.45),'+1',20);
        c.restore();
      }
    }
    reeds(c,w,h,d,t,n,low);
    canopy(c,w,h,n,t,d*1.16,menu);
    flecks(c,w,h,n,t,d);
    if(!menu&&g.vision){
      const glow=c.createRadialGradient(w*.46,h*.48,.18*u,w*.46,h*.48,max(w,h)*.67);
      glow.addColorStop(0,'#ffffff00');glow.addColorStop(1,n?'#5646d293':'#ead14776');c.fillStyle=glow;c.fillRect(0,0,w,h);
    }
  }
  return {render,resize,low};
}
