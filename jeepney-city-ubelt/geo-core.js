/* Small pure route, surface and driving helpers; usable by Node tests. */
((root,make)=>{const a=make();if(typeof module==='object')module.exports=a;else root.UBeltCore=a;})(globalThis,()=>{
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const rightOf=(dx,dz)=>({x:-dz,z:dx});
 const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 function projection(x,z,sg){
  const t=clamp((x-sg.a.x)*sg.dx+(z-sg.a.z)*sg.dz,0,sg.len), px=sg.a.x+sg.dx*t,pz=sg.a.z+sg.dz*t;
  return {d2:(x-px)**2+(z-pz)**2,t,x:px,z:pz,seg:sg};
 }
 function segments(path,closed){
  let s0=0;const out=[];
  for(let i=0;i<path.length-(closed?0:1);i++){
   const [x,z]=path[i][0],[X,Z]=path[(i+1)%path.length][0],len=Math.hypot(X-x,Z-z);
   if(len<.08)continue;
   out.push({a:{x,z},b:{x:X,z:Z},len,s0,dx:(X-x)/len,dz:(Z-z)/len,name:path[i][1]});
   s0+=len;
  }
  return out;
 }
 function buildRoute(raw,name,sign,cost,landmarks,extra={}){
  const segs=segments(raw,true),LEN=segs.reduce((a,s)=>a+s.len,0),zones=[];
  for(const g of segs){
   const hit=extra.surface?.nearest((g.a.x+g.b.x)*.5,(g.a.z+g.b.z)*.5);
   if(hit&&hit.d2<4){
    g.lane=clamp(hit.seg.r-1.72,1.05,2.5);g.curb=clamp(hit.seg.r+.55,3.76,6.4);
   }else {g.lane=2.5;g.curb=6.4;}
  }
  function nearest(x,z){return segs.reduce((a,g)=>{const p=projection(x,z,g);return p.d2<a.d2?p:a;},{d2:Infinity});}
  const candidates=landmarks.map(([n,p])=>{
   const a=nearest(...p);return [n,a.seg,a.t,a.d2];
  });
  function zone(g,t,title){
   const r=rightOf(g.dx,g.dz),x=g.a.x+g.dx*t,z=g.a.z+g.dz*t,s=g.s0+t;
   if(zones.some(q=>Math.min(Math.abs(q.s-s),LEN-Math.abs(q.s-s))<32))return;
   const lane={x:x+r.x*g.lane,z:z+r.z*g.lane};
   const curb={x:x+r.x*g.curb,z:z+r.z*g.curb};
   zones.push({s,dx:g.dx,dz:g.dz,lane,curb,face:Math.atan2(-r.x,-r.z),landmark:title});
  }
  for(const [n,g,t,d2] of candidates)if(d2<155**2&&g.len>=18&&n!=='UST Main Building')zone(g,clamp(t,8,g.len-8),n==='Arch of the Centuries'?'UST · España':n);
  for(const g of segs){
   if(g.len<34)continue;
   const cut=g.len>99?[.32,.68]:[.5];
   for(const q of cut)zone(g,g.len*q,g.name||'University Belt');
  }
  zones.sort((a,b)=>a.s-b.s);
  return {name,sign,cost,segs,LEN,zones,route:segs.map(g=>g.a),fareK:1,...extra};
 }
 function surfaceGrid(roads,bounds){
  const bins=new Map(),S=30,at=(x,z)=>Math.floor(x/S)+':'+Math.floor(z/S);
  for(const [name,h,w,ps] of roads)for(const g of segments(ps.map(p=>[p,name]),false)){
   g.r=w/2+.58;
   if(![g.a.x,g.b.x].some(x=>x>=bounds[0]-130&&x<=bounds[1]+130)||![g.a.z,g.b.z].some(z=>z>=bounds[2]-130&&z<=bounds[3]+130))continue;
   const x0=Math.floor((Math.min(g.a.x,g.b.x)-g.r-12)/S),x1=Math.floor((Math.max(g.a.x,g.b.x)+g.r+12)/S);
   const z0=Math.floor((Math.min(g.a.z,g.b.z)-g.r-12)/S),z1=Math.floor((Math.max(g.a.z,g.b.z)+g.r+12)/S);
   for(let X=x0;X<=x1;X++)for(let Z=z0;Z<=z1;Z++){
    const k=X+':'+Z;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(g);
   }
  }
  function nearest(x,z){let best=null;for(const g of bins.get(at(x,z))||[]){const p=projection(x,z,g);if(!best||p.d2<best.d2)best=p;}return best;}
  function onRoad(x,z){
   if(x<bounds[0]+4||x>bounds[1]-4||z<bounds[2]+4||z>bounds[3]-4)return false;
   return (bins.get(at(x,z))||[]).some(g=>projection(x,z,g).d2<=g.r*g.r);
  }
  return {nearest,onRoad};
 }
 function sample(R,s,lane){
  s=((s%R.LEN)+R.LEN)%R.LEN;const g=R.segs.find(t=>s<t.s0+t.len)||R.segs[0],p=s-g.s0,r=rightOf(g.dx,g.dz);
  lane=lane??g.lane??2.5;
  return {x:g.a.x+g.dx*p+r.x*lane,z:g.a.z+g.dz*p+r.z*lane,seg:g};
 }
 function routeNear(R,x,z){let best=null;for(const sg of R.segs){const p=projection(x,z,sg);if(!best||p.d2<best.d2)best=p;}return {d:Math.sqrt(best.d2),s:best.seg.s0+best.t,seg:best.seg};}
 // Match the curb lane rather than jumping to the opposite carriageway at a junction.
 function navMatch(R,x,z,h,previous){
  const fx=Math.sin(h),fz=Math.cos(h);
  let best=null;
  for(const g of R.segs){
   const side=rightOf(g.dx,g.dz);
   const lane=g.lane??2.5, q=projection(x-side.x*lane,z-side.z*lane,g);
   const s=g.s0+q.t, align=fx*g.dx+fz*g.dz;
   const jump=Number.isFinite(previous)?Math.abs(((s-previous+1.5*R.LEN)%R.LEN)-R.LEN*.5):0;
   const score=q.d2+9*(1-align)**2+Math.min(12,jump*.08);
   if(!best||score<best.score)best={s,seg:g,d:Math.sqrt(q.d2),align,score};
  }
  return best;
 }
 function atStop(p,z){
  if(!z)return false;
  const dx=p.x-z.lane.x,dz=p.z-z.lane.z;
  return Math.abs(dx*z.dx+dz*z.dz)<=12.2&&Math.abs(-dx*z.dz+dz*z.dx)<=2.75&&
   Math.sin(p.h)*z.dx+Math.cos(p.h)*z.dz>.42;
 }
 function turnMarks(R){
  const marks=[];
  for(let i=0;i<R.segs.length;i++){
   const a=R.segs[i],b=R.segs[(i+1)%R.segs.length];
   const h=Math.atan2(a.dx,a.dz), other=Math.atan2(b.dx,b.dz),bend=delta(other,h);
   if(Math.abs(bend)<.52||Math.abs(bend)>2.48||R.guides?.some(g=>Math.abs(g.s-b.s0)<1))continue;
   for(const ahead of [14,22,30,38]){
    const q=sample(R,a.s0+a.len-ahead);
    if(Math.abs(delta(Math.atan2(q.seg.dx,q.seg.dz),h))>.29)continue;
    // Conservative separation beyond both rectangles, also across adjacent streets.
    if(R.zones.some(z=>Math.hypot(q.x-z.lane.x,q.z-z.lane.z)<14)||
       marks.some(m=>Math.hypot(m.x-q.x,m.z-q.z)<12))continue;
    marks.push({x:q.x,z:q.z,h:Math.atan2(q.seg.dx,q.seg.dz),kind:bend>0?'left':'right'});
    break;
   }
  }
  return marks;
 }
 function mapFrame(bounds,w,h,overview,pose){
  const [minX,maxX,minZ,maxZ]=bounds;
  const s=overview?Math.min(w/(maxX-minX),h/(maxZ-minZ))*.94:Math.min(w,h)/240;
  const cx=overview?(minX+maxX)/2:pose.x+32*Math.sin(pose.h);
  const cz=overview?(minZ+maxZ)/2:pose.z+32*Math.cos(pose.h);
  return {s,tx:w/2-cx*s,tz:h/2-cz*s};
 }
 // Snap mapped barriers to the median *between* opposing España carriageways, not onto a lane.
 function medianBarriers(mapped,roads){
  const carriageways=roads.filter(([name,h])=>name==='España Boulevard'&&h==='primary')
    .flatMap(([name,,,ps])=>segments(ps.map(p=>[p,name]),false));
  const blocks=[];
  for(const g of mapped.flatMap(ps=>segments(ps.map(p=>[p]),false))){
   for(let t=1.7;t<g.len-1.3;t+=3.1){
    const x=g.a.x+g.dx*t,z=g.a.z+g.dz*t;
    const nearby=carriageways.map(s=>projection(x,z,s)).filter(p=>
     p.d2<=12**2&&Math.abs(g.dx*p.seg.dx+g.dz*p.seg.dz)>.94);
    const along=nearby.filter(p=>g.dx*p.seg.dx+g.dz*p.seg.dz>0).sort((a,b)=>a.d2-b.d2)[0];
    const across=nearby.filter(p=>g.dx*p.seg.dx+g.dz*p.seg.dz<0).sort((a,b)=>a.d2-b.d2)[0];
    if(!along||!across)continue;
    const gap=Math.hypot(along.x-across.x,along.z-across.z);
    if(gap<9||gap>19||Math.abs((along.x-across.x)*g.dx+(along.z-across.z)*g.dz)>2)continue;
    const bx=(along.x+across.x)/2,bz=(along.z+across.z)/2;
    if(blocks.some(p=>Math.hypot(p.x-bx,p.z-bz)<3.0))continue;
    blocks.push({x:bx,z:bz,dx:g.dx,dz:g.dz,length:2.8,width:.68});
   }
  }
  return blocks;
 }
 function barrierAt(blocks,x,z){
  return blocks.some(b=>{
   const u=x-b.x,v=z-b.z;
   return Math.abs(u*b.dx+v*b.dz)<=b.length/2+.1&&Math.abs(-u*b.dz+v*b.dx)<=b.width/2+.1;
  });
 }
 // Exact player footprint, shared with the route driving test.
 const playerHull=[[-1.2,3.9],[1.2,3.9],[-1.2,-3.4],[1.2,-3.4],[-1.2,.3],[1.2,.3]];
 function hullBlocked(x,z,h,length,onRoad,barrier){
  const sn=Math.sin(h),cs=Math.cos(h);
  for(const [a,b] of playerHull){
   const X=x+a*cs+b*length*sn,Z=z-a*sn+b*length*cs;
   if(!onRoad(X,Z)||barrier(X,Z))return true;
  }
  return false;
 }
 function steerResponse(q,sensitivity=1){
  // Sensitivity changes thumb travel near centre, never the remaining steering lock.
  q=clamp(q,0,1);
  return Math.pow(q,1/clamp(sensitivity,.65,1.45));
 }
 function wheelInput(delta,span,sensitivity=1){
  const q=clamp((Math.abs(delta)-5)/(Math.max(20,span*.43-5)),0,1);
  return q?-Math.sign(delta)*steerResponse(.61*q+.39*q*q,sensitivity):0;
 }
 function controls(p,inp,dt,weather=1){
  const cap=16,rev=4.2,brake=(12+Math.min(Math.abs(p.v),12)*.36)*weather;
  if(!inp.brake||inp.gas||p.v>.02)p.stopT=0;
  const gasTarget=inp.gas&&!inp.brake&&!inp.noFuel&&!inp.park?1:0;
  p.throttle=(p.throttle||0)+(gasTarget-(p.throttle||0))*(1-Math.exp(-dt*(gasTarget?3.8:8.5)));
  p.brakeLoad=(p.brakeLoad||0)+((inp.park||inp.brake?1:0)-(p.brakeLoad||0))*(1-Math.exp(-dt*17));
  if(inp.park){p.v-=Math.sign(p.v)*Math.min(Math.abs(p.v),(6.5+9.5*p.brakeLoad)*dt);p.stopT=0;}
  else if(inp.brake){
   if(p.v>0)p.v=Math.max(0,p.v-brake*(.46+.54*p.brakeLoad)*dt);
   else if(!inp.gas&&(p.stopT+=dt)>.78)p.v-=3.3*dt;
  }else if(gasTarget){
   p.v=Math.min(cap,p.v+(p.v<0?Math.min(-p.v/Math.max(dt,.001),10):7.4*p.throttle*(1-.62*p.v/cap))*dt);
  }else p.v-=Math.sign(p.v)*Math.min(Math.abs(p.v),(1.2+.012*p.v*p.v)*dt);
  p.v=clamp(p.v,-rev,cap);
  const target=clamp(inp.steer??0,-1,1), speed=Math.abs(p.v), fast=speed/cap;
  p.steer+=(target-p.steer)*(1-Math.exp(-dt*(target?11-4*fast:13)));
  const steerAngle=p.steer*.46/(1+.85*fast*fast);
  const turn=clamp(p.v/3.4*Math.tan(steerAngle),-.94,.94)*(1-(1-weather)*fast*.3);
  return p.h+turn*dt;
 }
 return {clamp,delta,projection,segments,buildRoute,surfaceGrid,sample,routeNear,navMatch,atStop,turnMarks,mapFrame,medianBarriers,barrierAt,hullBlocked,wheelInput,steerResponse,controls,rightOf};
});
