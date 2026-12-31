// Shorebirds use the same local metre coordinates as the river and ring.
// With an orthographic camera we can paint these tiny figures at world scale.
const {sin,cos,abs,PI}=Math;
const ink='#27383c', ivory='#fff4d4', gold='#ffbf4f', shade='#1b33434d';

function spot(c,x,y,rx,ry,fill,angle=0,edge=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*PI);
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=ink;c.lineWidth=edge;c.stroke();}
}
function line(c,col,w,x,y,...pts){
  c.beginPath();c.moveTo(x,y);
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function duck(c,t,small){
  const dip=Math.pow(Math.max(0,sin(t*.8)),16);
  const wave=t*.85-Math.floor(t*.85);
  spot(c,-.22,.03,1.29,.31,shade);
  for(let i=0;i<2;i++){
    const v=(wave+i)/2;
    const start=-.43-v*1.8;
    line(c,'rgba(242,255,220,'+(.82-v*.77)+')',.13,
      start-.65,.45+v*.52,start,.22+v*.39,start+.1,.1,start-.65,-.28-v*.52);
  }
  // Tip up for a mouthful and leave a little ring on the water.
  c.rotate(dip*.65);
  spot(c,-.13,-.29,.98,.44,small?'#d39039':'#664537',-.05,.12);
  spot(c,-.31,-.42,.64,.22,small?gold:'#997554',-.17);
  if(!small)line(c,'#67b4aa',.17,-.8,-.29,-.28,-.34);
  if(dip<.82){
    const b=-.99+.69*dip+.07*sin(t*4);
    spot(c,.58,b+.24,.3,.43,'#604a35');
    spot(c,.72,b,.47,.42,small?'#ffe18b':'#40302d',0,.1);
    line(c,ivory,.26,.45,b-.06,.9,b-.07,1.04,b+.09);
    spot(c,1.26,b+.07,.3,.11,small?gold:ink,.16);
    spot(c,.86,b-.06,.098,.1,ink);
  }
}

function ibis(c,t){
  const peck=Math.pow(Math.max(0,cos(t*1.7)),4);
  spot(c,.1,0,1.29,.34,shade);
  for(const s of [-1,1]){
    const d=.46*s*sin(t*3);
    line(c,'#824a40',.138,0,-1.39,-.24+d*.35,-.64,d,0,d+.27,0);
  }
  spot(c,-.3,-1.45,1.03,.49,ink,-.21);
  spot(c,-.05,-1.54,.96,.5,ivory,-.28,.085);
  spot(c,.48,-1.84+.23*peck,.35,.63,'#f1e2c0',.29+peck);
  const y=-2.22+1.31*peck;
  line(c,ivory,.46,.58,-1.79,1.02,y);
  spot(c,1.02,y,.31,.33,ink);
  c.beginPath();c.moveTo(1.12,y);c.quadraticCurveTo(1.91,y+.24,1.91,y+.91);
  c.lineWidth=.14;c.strokeStyle=ink;c.stroke();
}

function visitor(c,t,bike,jacket,skin){
  const stride=sin(t), h=bike?-1.91:-2.1-.19*abs(stride);
  spot(c,.52,0,bike?2.32:1.16,.38,shade);
  if(bike){
    for(const x of [-1.4,1.4]){
      spot(c,x,-.84,.84,.84,null,0,.16);
      const r=cos(t*2.5)*.76,s=sin(t*2.5)*.76;
      line(c,'#fff3cfad',.07,x-r,-.84-s,x+r,-.84+s);
    }
    line(c,gold,.17,-1.4,-.84,0,-.81,1,-1.84,-.46,-1.84,-1.4,-.84);
    line(c,ink,.17,1.4,-.84,1,-2.17,1.39,-2.17);
    line(c,ink,.24,-.69,-2.06,-.39,-2.06);
  }
  for(const side of [-1,1]){
    const dx=side*stride;
    const x=bike?dx*.49:dx*1.15;
    const y=bike?-.8+side*.46*cos(t):-.15-.45*(1-abs(dx));
    const knee=bike?.36+.4*dx:.2+.71*dx;
    line(c,skin,.31,bike?-.41:0,h,knee,h+.89,x,y);
    line(c,'#263549',.53,bike?-.41:0,h,knee,h+.76);
    line(c,ivory,.23,x,y,x+.33,y+.01);
  }
  const x=bike?.66:.27;
  line(c,ink,1.02,bike?-.41:0,h-.18,x,h-1.05);
  line(c,jacket,.85,bike?-.41:0,h-.18,x,h-1.05);
  const elbow=bike?.77:-.18-.65*stride;
  line(c,skin,.3,x,h-1,elbow,h-.46,bike?1.34:elbow+.62,bike?-2.18:h-.94);
  line(c,jacket,.43,x,h-1,(x+elbow)*.5,h-.76);
  spot(c,x+.11,h-1.59,.42,.51,skin,0,.1);
  spot(c,x+.07,h-1.92,.52,.28,bike?gold:ivory,-.08,.08);
  line(c,bike?gold:'#ef6847',.14,x+.1,h-1.85,x+.8,h-1.87);
}

// Short elliptical swims in open reaches keep ducklings clear of bridge decks.
// Each row specifies centre, half-length, bearing, and brood size.
const families=[
  [191,84,15,.53,3],[260,118,20,.39,2],[356,139,31,0,1],
  [452,144,23,-.05,3],[134,25,15,1.06,2],[98,-86,27,1.47,2],
  [150,-227,17,-.89,3],[264,-305,20,-.49,1],[369,-401,16,-.97,2]
];
const flocks=[[266,218],[87,114],[88,105],[180,185],[38,212],
  [325,250],[166,-352],[52,-116],[365,181],[222,455],[-93,-234]];

export function makeLife({ring}){
  const track=[];
  let length=0;
  for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1],dx=ring[i][0]-x,dz=ring[i][1]-z;
    const d=Math.hypot(dx,dz);
    if(!d)continue;
    track.push({x,z,dx:dx/d,dz:dz/d,start:length});
    length+=d;
  }
  const coats=['#f04c32','#159999','#fff2cc','#de6832','#3c74a9'];
  return function(c,t,project,night,low){
    const k=project.scale;
    if(k<.78)return;
    c.save();
    c.lineCap='round';c.lineJoin='round';
    function place(x,z,facing,size){
      const [u,v]=project(x,z),s=k*size,m=5*s;
      if(u< -m||v< -m||u>project.w+m||v>project.h+m)return false;
      c.save();c.translate(u,v);c.scale(facing*s,s);
      return true;
    }
    for(let i=0;i<families.length;i++){
      const [x,z,r,a,n]=families[i];
      for(let j=0;j<=(low?Math.min(n,2):n);j++){
        const u=(t*1.72-j*3.27)/r+i*2.2;
        const along=r*sin(u),across=6*cos(u)+sin(u*6+j)*.57;
        const face=r*cos(u)*cos(a)+6*sin(u)*sin(a);
        if(place(x+along*cos(a)-across*sin(a),z+along*sin(a)+across*cos(a),face>0?1:-1,j?.68:1)){
          duck(c,t+i+j*.9,j);c.restore();
        }
      }
    }
    for(let i=0;i<flocks.length;i++){
      if((night||low)&&i%2)continue;
      const [x,z]=flocks[i],u=t*.12+i;
      if(place(x+3.5*sin(u),z+cos(u),cos(u)>0?1:-1,1)){
        ibis(c,t+i);c.restore();
      }
    }
    const count=night?11:low?20:30;
    let seg=0;
    for(let i=0;i<count;i++){
      const bike=i%3===0, speed=bike?6.8:3.21;
      const d=(i*length/count+t*speed+12*sin(i*7))%length;
      if(track[seg].start>d)seg=0;
      while(seg+1<track.length&&track[seg+1].start<=d)seg++;
      const {x,z,dx,dz,start}=track[seg],lane=bike?-.95:.95;
      if(place(x+(d-start)*dx-lane*dz,z+(d-start)*dz+lane*dx,dx>=0?1:-1,1)){
        visitor(c,t*(bike?5.7:10.1)+i,bike,coats[i%coats.length],i%2?'#bf764b':'#edb077');
        c.restore();
      }
    }
    c.restore();
  };
}
