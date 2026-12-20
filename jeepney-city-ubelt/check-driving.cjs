/* Integrate real controls with the game's complete collision hull through each preview route.
   This deterministic road-geometry test omits other vehicles and riders. */
const A=require('node:assert/strict'), C=require('./geo-core.js'), D=require('./ubelt-map.json'), T=require('./ubelt-turns.js');
const surface=C.surfaceGrid(D.roads,D.bounds),blocks=C.medianBarriers(D.barriers,D.roads);
const onRoad=(x,z)=>surface.onRoad(x,z)||T.onSeam(x,z), barrier=(x,z)=>C.barrierAt(blocks,x,z);
const routes=[0,1,1,1,2].map(n=>C.buildRoute(D.paths[n],'','',0,D.landmarks,{surface}));
T.attach(routes,C);

for(const sense of [.65,.8,1,1.45]){
 A.equal(C.wheelInput(-84,120,sense),1);
 A.equal(C.wheelInput(84,120,sense),-1);
 A.equal(C.steerResponse(1,sense),1);
 const response=[0,.1,.25,.5,.75,1].map(q=>C.steerResponse(q,sense));
 A.ok(response.every((v,i)=>!i||v>response[i-1]));
}
A.ok(Math.abs(C.wheelInput(25,120,.65))<Math.abs(C.wheelInput(25,120,1)));
for(const [i,R] of routes.entries())for(const g of R.guides||[]){
 const incoming=C.sample(R,g.entry-30),h=Math.atan2(incoming.seg.dx,incoming.seg.dz);
 const m=C.navMatch(R,incoming.x,incoming.z,h,g.entry-30);
 const turn=T.cue(R,{...incoming,h},m,C);
 A.equal(turn.name,g.name);
 A.ok(!turn.inside&&turn.metres>=27&&turn.metres<=32);
 const exit= C.sample(R,g.s+46);
 A.equal(T.cue(R,{...exit,h:Math.atan2(exit.seg.dx,exit.seg.dz)},C.navMatch(R,exit.x,exit.z,h),C),null);
 for(const [x,z] of g.points){
  A.ok(onRoad(x,z)&&!barrier(x,z));
  A.ok(R.zones.every(q=>Math.hypot(q.lane.x-x,q.lane.z-z)>12),'route guide overlaps loading bay');
 }
}
function lap(R,i,length,wet,sense){
 const dt=1/60, weather=wet?.65:1;
 const s0=Math.max(3,(R.zones[0]?.s||25)-15), start=C.sample(R,s0);
 const p={x:start.x,z:start.z,h:Math.atan2(start.seg.dx,start.seg.dz),v:0,steer:0,stopT:0};
 let s=s0,peak=s0,progress=0,metres=0,hits=0,n=0;
 for(;n<60*500;n++){
  const m=C.navMatch(R,p.x,p.z,p.h,((s%R.LEN)+R.LEN)%R.LEN);
  const delta=C.delta((m.s-s)*2*Math.PI/R.LEN,0)*R.LEN/(2*Math.PI);
  if(Math.abs(delta)<9){s+=delta;if(s>peak+.12){peak=s;progress=n;}}
  if(peak>=s0+R.LEN-1||n-progress>7*60)break;
  const look=C.sample(R,s+Math.max(i===4?8.8:4.7,p.v*(i===4?.62:.73)));
  const error=C.delta(Math.atan2(look.x-p.x,look.z-p.z),p.h);
  const ahead=C.sample(R,s+Math.max(10,p.v*1.5));
  const bend=Math.abs(C.delta(Math.atan2(ahead.seg.dx,ahead.seg.dz),Math.atan2(m.seg.dx,m.seg.dz)));
  const speed=(i===0?4.8:i===4?3.9:6.1)+3.6*(1-C.clamp((Math.max(Math.abs(error),bend)-.12)/.6,0,1));
  const target=C.clamp(error*2.65,-1,1);
  // Model thumb position through the same wheel sensitivity response, not an injected steering lock.
  const desired=Math.pow(Math.abs(target),sense),q=(-.61+Math.sqrt(.61**2+4*.39*desired))/(2*.39);
  const drift=-Math.sign(target)*(5+q*(120*.43-5));
  const steer=target===0?0:C.wheelInput(drift,120,sense);
  const h=C.controls(p,{gas:p.v<speed-.2,brake:p.v>speed+1,steer},dt,weather);
  const x=p.x+Math.sin(h)*p.v*dt,z=p.z+Math.cos(h)*p.v*dt;
  if(!C.hullBlocked(x,z,h,length,onRoad,barrier)){p.x=x;p.z=z;p.h=h;metres+=Math.abs(p.v*dt);}
  else{if(!C.hullBlocked(p.x,p.z,h,length,onRoad,barrier))p.h=h;p.v*=-.25;hits++;}
 }
 A.ok(peak>=s0+R.LEN-1,`route ${i}, long=${length}, wet=${wet}, wheel=${sense}: ${Math.round(peak-s0)}/${Math.round(R.LEN)} m`);
 A.equal(hits,0,`route ${i}, long=${length}, wet=${wet}, wheel=${sense}: contacts`);
 return [Math.round(metres),Math.round(n/60)];
}
for(const i of [0,1,4]){
 let runs=0,result;
 for(const l of [1,1.2])for(const wet of [false,true])for(const sense of [.65,1.45]){result=lap(routes[i],i,l,wet,sense);runs++;}
 console.log(`Route ${i}: ${runs} full laps, no curb/median contacts; last lap ${result[0]} m / ${result[1]} s`);
}
