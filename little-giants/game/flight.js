import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const V=T.Vector3,clamp=T.MathUtils.clamp,up=new V(0,1,0);
export const picnic={x:134,z:171};
export const gates=[0,-9,8,12,-5,-13,0,10,-8,11,-10,0];
export function fly(map,bird,kids,events){
 const {camera,scene}=map;
 const stadium=map.landmarks.find(p=>p.id==='stadium'),house=map.landmarks.find(p=>p.id==='powerhouse');
 // Climb from the Crescent to a protected flight corridor over the park and river.
 // Its height follows the larger-scale terrain and the riverfront roof envelopes.
 const from=new V(picnic.x,map.heightAt(picnic.x,picnic.z)+2,picnic.z);
 const points=[from,new V(144,41,142),new V(194,55,94),new V(298,69,20),
   new V(stadium.x-114,91,stadium.z+57),new V(stadium.x,102,stadium.z-18),
   new V(578,92,-121),new V(629,84,-22),new V(647,77,110),
   new V(710,82,219),new V(820,91,250),new V(931,109,262),
   new V(house.x,115,house.z),new V(1060,106,148),new V(1023,96,80),
   new V(950,92,51),new V(853,92,53)];
 const path=new T.CatmullRomCurve3(points);path.arcLengthDivisions=900;
 const length=path.getLength(),finish=length-92;
 function point(s,n=0){
   let u=clamp(s/length,0,1),pos=path.getPointAt(u),dir=path.getTangentAt(u);
   let right=new V().crossVectors(dir,up).normalize();
   return {pos:pos.addScaledVector(right,n),dir,right}
 }
 const arches=new T.Group();scene.add(arches);
 const rim=new T.MeshBasicMaterial({color:0xffb000,toneMapped:false});
 const edge=new T.MeshBasicMaterial({color:0xfff6ab,toneMapped:false});
 const haze=new T.MeshBasicMaterial({color:0xffd643,opacity:.14,transparent:true,depthWrite:false,side:T.DoubleSide});
 const hoop=new T.TorusGeometry(6,.32,8,64),outline=new T.TorusGeometry(5.74,.12,6,64);
 const jewels=new T.OctahedronGeometry(.67);
 const rings=gates.map((n,i)=>{
  const dist=99+i*(finish-156)/(gates.length-1),{pos,dir}=point(dist,n);
  const o=new T.Group();o.position.copy(pos);o.lookAt(pos.clone().add(dir));arches.add(o);
  o.add(new T.Mesh(hoop,rim),new T.Mesh(outline,edge),new T.Mesh(new T.CircleGeometry(6,48),haze));
  for(let k=0;k<8;k++){let a=k*Math.PI/4;const m=new T.Mesh(jewels,edge);m.position.set(6*Math.cos(a),6*Math.sin(a),0);o.add(m)}
  return {o,dist,n}
 });
 let s,n,speed,score,done,bank,boost,hit,wait;
 const flightRoot=new T.Group();scene.add(flightRoot);
 function begin(){
   s=0;n=0;speed=0;score=0;bank=0;boost=0;hit=0;wait=0;done=false;
   arches.visible=true;flightRoot.visible=true;
   for(const g of rings){g.o.visible=true;g.passed=false}
   flightRoot.add(bird.root);bird.root.scale.setScalar(.12);bird.root.position.set(0,-.303,0);
   bird.root.rotation.set(0,0,0);
   kids.forEach(({root},i)=>{bird.saddle.add(root);root.position.set(i?.27:-.27,-.22,-.06);root.rotation.set(0,0,0)});
   camera.near=.032;camera.far=5700;camera.updateProjectionMatrix();
 }
 function dash(){if(!done&&s>28&&wait<=0){boost=1.36;wait=2.3;events('boost')}}
 function update(dt,t,axis){
   if(done)return;
   boost=Math.max(0,boost-dt);hit=Math.max(0,hit-dt);wait=Math.max(0,wait-dt);
   const ease=1-Math.exp(-dt*7);
   const bounds=16*T.MathUtils.smoothstep(s,3,50);
   speed+=(axis*18-speed)*ease;
   n=clamp(n+speed*dt,-bounds,bounds);bank+=(axis*.49-bank)*ease;
   s+=dt*((boost?45:26)*(.38+.62*T.MathUtils.smoothstep(s,0,26)));
   const progress=Math.min(1,s/finish);
   const {pos,dir,right}=point(s,n);
   flightRoot.position.copy(pos);flightRoot.position.y+=Math.sin(t*3.7)*.096;
   flightRoot.lookAt(pos.clone().addScaledVector(dir,12).addScaledVector(right,bank*3));
   flightRoot.rotateZ(-bank);
   bird.update(dt,t,1,false);kids.forEach(k=>k.update(dt,t,0,false,'ride'));
   const portrait=camera.aspect<.93;
   camera.fov=(portrait?68:55)+6*boost;
   camera.updateProjectionMatrix();
   const back=portrait?1.24/camera.aspect:1.42;
   // Lead the bend while keeping the upcoming ring in view on a narrow phone.
   const forward=rings.find(g=>g.dist>s);
   const until=forward?forward.dist-s:0;
   const lead=forward?Math.min(110,until):68;
   const heading=point(s+lead,n).pos.sub(pos).normalize().lerp(dir,.12).normalize();
   if(until<25)heading.lerp(dir,1-T.MathUtils.smoothstep(until,0,25)).normalize();
   if(until>108)heading.lerp(dir,T.MathUtils.smoothstep(until,108,130)).normalize();
   camera.position.copy(pos).addScaledVector(heading,-back).addScaledVector(up,back*.55);
   camera.lookAt(pos.clone().addScaledVector(heading,back*.54).addScaledVector(up,back*.19));
   camera.rotateZ(-bank*.11);
   let next;
   for(const g of rings){
     const d=g.dist-s;
     if(d<=0&&!g.passed){
       g.passed=true;
       if(Math.abs(n-g.n)<6.18){score++;hit=.5;events('hit',score)}else events('miss',score);
     }
     g.o.visible=d>0&&d<166;
     if(g.o.visible){g.o.rotation.z+=dt*.37;if(!next)next=g}
   }
   map.update(dt,pos);
   let where=s<138?'The Crescent':s<270?'Parramatta River':s<580?'CommBank Stadium':s<784?'North bank':s<1240?'Parramatta River':'Powerhouse Parramatta';
   if(progress>=1){done=true;events('finish',score)}
   return {progress,score,where,wait,hit,n,next,dist:next?next.dist-s:0}
 }
 function leave(){arches.visible=false;flightRoot.visible=false}
 leave();
 return {begin,update,dash,leave,point,rings,finish}
}
