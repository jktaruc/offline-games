/* Route-following traffic for irregular OSM roads. Keeps the gameplay NPC interface. */
(() => {
const original=window.NPC;
window.NPC=api=>{
 const {W,P,scene,pax,makeJeep,rules}=api;
 if(!W.geo)return original(api);
 const C=window.UBeltCore,T=window.THREE,cars=[],rivals=[],peds=[],hw=[],stolen={n:0};
 let count=10,appeal=()=>0, t=0, ready=false, lastSteal=0, route=W.ROUTE;
 const type={kind:'car'}, wmat=new T.MeshLambertMaterial({color:0x2d4546});
 function material(c){return new T.MeshLambertMaterial({color:c});}
 function carMesh(i) {
  const g=new T.Group(),bus=i%7===5,bike=i%7===4;
  const base=new T.Mesh(new T.BoxGeometry(bus?2.27:bike?.63:1.9,bus?2.45:bike?.55:1.04,bus?7.4:bike?2.0:4.2),material([0xb65b38,0xd4d0c2,0x586e72,0x627149,0xba9955][i%5]));
  base.position.y=bus?1.48:bike?.49:.79;g.add(base);
  const cab=new T.Mesh(new T.BoxGeometry(bus?2.30:bike?.46:1.68,bus?.71:bike?.88:.65,bus?6.9:bike?.54:2.36),wmat);
  cab.position.set(0,bus?2.09:bike?1.08:1.51,bus?0:-.13);g.add(cab);
  return g;
 }
 function newCar(i){
  const mesh=carMesh(i);scene.add(mesh);
  return {mesh,type,len:i%7===5?7.4:i%7===4?2:4.2,wid:i%7===5?2.27:i%7===4?.68:1.9,v:0,s:0,lane:0,goal:8+i%4,i};
 }
 function setCount(n){count=Math.min(14,Math.max(5,Math.floor(n*.60)));}
 function useProps(){
  if(!window.PROPS)return;
  const models=[window.PROPS.hatch,window.PROPS.taxi,window.PROPS.wagon];
  for(const c of cars){if(c.i%7===5||c.i%7===4)continue;const m=models[c.i%3];if(m&&!c.model){c.mesh.clear();c.mesh.add(m.clone());c.model=true;}}
 }
 function place(o){
  const q=C.sample(route,o.s,o.lane); o.mesh.position.set(q.x,0,q.z); 
  const back=C.sample(route,o.s-1.5,o.lane),front=C.sample(route,o.s+1.5,o.lane);
  o.mesh.rotation.y=Math.atan2(front.x-back.x,front.z-back.z);
 }
 function initialize(){
  if(!cars.length){for(let i=0;i<14;i++)cars.push(newCar(i));useProps();}
  route=W.ROUTE;
  for(const o of cars){o.s=(56+o.i*route.LEN/cars.length)%route.LEN;o.lane=-1.45;o.v=o.goal;place(o);}
  ready=true;
 }
 function prepareDeparture(){initialize();lastSteal=t+24;}
 function resetRivals(n=1){
  for(const r of rivals)scene.remove(r.mesh);
  rivals.length=0;if(!n||W.ROUTE.noRivals)return;
  const mesh=makeJeep();mesh.userData.setSign(W.ROUTE.sign);scene.add(mesh);
  const r={mesh,type,len:7.35,wid:2.4,v:0,goal:9,s:Math.min(route.LEN-20,route.LEN*.55),lane:-1.45};
  rivals.push(r);place(r);
 }
 const angleAt=(R,s)=>{const p=C.sample(R,s),q=C.sample(R,s+7);return Math.abs(C.delta(Math.atan2(p.seg.dx,p.seg.dz),Math.atan2(q.seg.dx,q.seg.dz)));};
 function update(dt){
  if(!ready||route!==W.ROUTE)initialize();t+=dt;
  for(const o of [...cars,...rivals]){
   const localHour=W.streetHour;
   const rush=localHour!=null&&localHour>=14.5&&localHour<18;
   const want=o.i===undefined||o.i<window.UBeltQuality.vehicles(count,W.trafficDensity,rush,W.lowTraffic);
   const shown=o.active===undefined||Math.hypot(o.mesh.position.x-P.x,o.mesh.position.z-P.z)>82?want:o.active;
   o.active=shown;if(!shown){o.mesh.visible=false;continue;}if(!o.mesh.userData.camHid)o.mesh.visible=true;
   const a=angleAt(route,o.s);
   let target=Math.max(3.3,o.goal/(1+a*1.9)), q=C.sample(route,o.s,o.lane), h=Math.atan2(q.seg.dx,q.seg.dz);
   const dx=P.x-q.x,dz=P.z-q.z;const ahead=dx*q.seg.dx+dz*q.seg.dz,side=Math.abs(dx*q.seg.dz-dz*q.seg.dx);
   // Yield to the lane we are actually about to drive, not an infinite tangent
   // that points at the opposite side of a hairpin. Collision boxes still apply.
   if(ahead>0&&ahead<19&&side<2.45){
    let inPath=false;
    for(const d of [2,4,6,9,12,16,19]){
     const q1=C.sample(route,o.s+d,o.lane);
     if((q1.x-P.x)**2+(q1.z-P.z)**2<2.25**2){inPath=true;break;}
    }
    if(inPath)target=Math.min(target,Math.max(0,(ahead-6)*.8));
   }
   for(const other of [...cars,...rivals]){
    if(other===o||!other.active)continue;const gap=((other.s-o.s)%route.LEN+route.LEN)%route.LEN;
    if(gap>0&&gap<13)target=Math.min(target,Math.max(0,(gap-6.8)*.95));
   }
   const L=W.lights.find(l=>{const ax=l.x-q.x,az=l.z-q.z,f=ax*q.seg.dx+az*q.seg.dz;return f>3&&f<14&&Math.abs(ax*q.seg.dz-az*q.seg.dx)<8;});
   if(L&&W.lightState(L,rules.R.t,Math.abs(q.seg.dx)>Math.abs(q.seg.dz)?'x':'z')==='red')target=Math.min(target,2.4);
   o.v+=C.clamp(target-o.v,-11*dt,3.2*dt);o.s=(o.s+o.v*dt)%route.LEN;place(o);
  }
  if(rivals.length&&t>lastSteal){
   lastSteal=t+26+cityRandom()*16;
   const r=rivals[0],w=pax.S.waiting.find(w=>Math.hypot(w.x-r.mesh.position.x,w.z-r.mesh.position.z)<13);
   if(w&&cityRandom()>.55+appeal()*.06&&pax.S.waiting.length>2){
    const n=pax.S.waiting.indexOf(w);
    if(n>=0&&!w.guided&&!pax.S.noSteal){pax.S.waiting.splice(n,1);scene.remove(w.mesh);stolen.n++;}
   }
  }
 }
 function hitRect(x,z,h,w,l){
  const sx=Math.sin(h),sz=Math.cos(h);
  for(const o of [...cars,...rivals]){
   if(!o.active)continue;const p=o.mesh.position,dx=p.x-x,dz=p.z-z;
   if(Math.hypot(dx,dz)>l+o.len/2+2)continue;
   if(Math.abs(dx*sx+dz*sz)<l+o.len*.43&&Math.abs(dx*sz-dz*sx)<w+o.wid*.43)return 'car';
  }return null;
 }
 function drawMap(g,s,c){for(const o of [...cars,...rivals]){if(!o.active)continue;g.fillStyle=o.i===undefined?'#ef9c38':'#9fb1af';g.fillRect(c+o.mesh.position.x*s-1.2,c+o.mesh.position.z*s-1.2,2.4,2.4);}}
 return {prepareDeparture,resetRivals,useProps,update,setCount,hitRect,drawMap,setAppeal:f=>appeal=f,
  cars,hw,peds,rivals,stolen,honkedAt(){for(const c of cars)if(Math.hypot(c.mesh.position.x-P.x,c.mesh.position.z-P.z)<15)c.v=Math.max(2,c.v*.72);}};
};
})();
