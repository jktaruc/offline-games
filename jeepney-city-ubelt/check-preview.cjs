const A=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
const data=require('./ubelt-map.json'), C=require('./geo-core.js'), factory=require('./storage.js');
const road=C.surfaceGrid(data.roads,data.bounds);
A.ok(data.rail.length>=10); A.equal(data.stations.length,2); A.ok(data.crossings.length>=40&&data.peaceArch.length>=3);
A.equal(Object.keys(data.heritage).length,6);
for(const hull of Object.values(data.heritage))A.ok(hull.length>=4&&hull.every(p=>p.every(Number.isFinite)));
for(const [i,p] of data.paths.entries()){
 const r=C.buildRoute(p,'a','b',0,data.landmarks,{surface:road});
 for(let s=0;s<r.LEN;s+=1){const xy=C.sample(r,s);A.ok(road.onRoad(xy.x,xy.z));}
 A.ok(r.zones.length>10);
 const marks=C.turnMarks(r);if(i===2)A.ok(marks.length>=2);
 for(const m of marks){
  A.ok(road.onRoad(m.x,m.z));
  for(const z of r.zones)A.ok(Math.hypot(m.x-z.lane.x,m.z-z.lane.z)>=14,'turn arrow overlaps a stop');
 }
 for(const q of r.zones){
   const h=Math.atan2(q.dx,q.dz);
   A.ok(C.atStop({...q.lane,h},q));
   A.ok(!C.atStop({...q.lane,h:h+Math.PI},q));
   for(const side of [-1.2,1.2])for(const f of [-4.08,4.68]){
    A.ok(road.onRoad(q.lane.x+q.dz*side+q.dx*f,q.lane.z-q.dx*side+q.dz*f),'bay misses full jeep clearance');
   }
 }
 A.ok(r.LEN>(i===1?2100:i===0?1300:1000));
}
for(const path of data.paths){
 const r=C.buildRoute(path,'a','b',0,data.landmarks,{surface:road});
 let prev=null;
 for(let s=1;s<r.LEN;s+=1){
  const q=C.sample(r,s),h=Math.atan2(q.seg.dx,q.seg.dz),m=C.navMatch(r,q.x,q.z,h,prev);
  A.ok(Math.min(Math.abs(s-m.s),r.LEN-Math.abs(s-m.s))<1.6,'wrong parallel lane');
  A.ok(m.d<1.1&&m.align>.9);
  prev=m.s;
 }
}
const local=C.mapFrame(data.bounds,170,170,false,{x:30,z:45,h:0});
A.equal(local.tx+30*local.s,85);A.ok(local.tz+45*local.s<85);
const wide=C.mapFrame(data.bounds,170,170,true,{x:300,z:-900,h:0});
const other=C.mapFrame(data.bounds,170,170,true,{x:-450,z:720,h:1});
A.deepEqual(wide,other);
A.ok(wide.tx+data.bounds[0]*wide.s>0&&wide.tz+data.bounds[3]*wide.s<170);
A.equal(C.wheelInput(0,120),0);A.ok(C.wheelInput(75,120)<-.9);A.ok(C.wheelInput(-41,120,.7)>0);
const parked={v:-1.5,h:0,steer:0,stopT:1};
for(let i=0;i<90;i++)parked.h=C.controls(parked,{gas:true,brake:true,park:true},1/60);
A.equal(parked.v,0);A.equal(parked.stopT,0);
const p={v:0,h:0,steer:0,stopT:0};
for(let j=0;j<3*60;j++)p.h=C.controls(p,{gas:true,steer:0},1/60);
A.ok(p.v>10&&p.v<=16&&p.h===0);
for(let j=0;j<75;j++)p.h=C.controls(p,{brake:true,steer:0},1/60);
A.equal(p.v,0);
for(let j=0;j<34;j++)p.h=C.controls(p,{brake:true,steer:0},1/60);
A.ok(p.v<0);
const keys=new Map([['live/active','unchanged']]);const store=factory(()=>({getItem:k=>keys.get(k)??null,setItem:(k,v)=>keys.set(k,v)}),'ub/',()=>{});
A.ok(store.importFile(JSON.stringify({game:'jeepney-city',schema:1,career:{day:4},play:JSON.stringify({money:185})})));
A.equal(store.open(false).day,4);A.equal(store.data.play.money,185);A.equal(keys.get('live/active'),'unchanged');
const saved=keys.get('ub/active');A.equal(store.importFile('{"game":"other"}'),false);A.equal(keys.get('ub/active'),saved);
const build=require('./build.json');
for(const [f,sha] of Object.entries(build.assets))A.equal(crypto.createHash('sha256').update(fs.readFileSync(__dirname+'/'+f)).digest('hex'),sha);
const THREE=require('./lib/three.min.js');
const draw={scale(){},fillRect(){},strokeRect(){},fillText(){}};
const env={document:{createElement:()=>({getContext:()=>draw})}};env.window={THREE,UBELT_MAP:data};
vm.runInNewContext(fs.readFileSync(__dirname+'/ubelt-scene.js','utf8'),env);
const barriers=C.medianBarriers(data.barriers,data.roads);
A.ok(barriers.length>=10);
for(const b of barriers){A.ok(C.barrierAt(barriers,b.x,b.z));A.ok(road.onRoad(b.x,b.z));}
function laneFree(x,z,dx,dz,halfLength){
 for(const side of [-1.25,1.25])for(const t of [-halfLength,0,halfLength]){
  A.ok(!C.barrierAt(barriers,x-dz*side+dx*t,z+dx*side+dz*t),'barrier crosses a jeep lane');
 }
}
for(const [i,p] of data.paths.entries()){
 const r=C.buildRoute(p,'a','b',0,data.landmarks,{surface:road});
 for(let s=0;s<r.LEN;s+=.5){const v=C.sample(r,s);laneFree(v.x,v.z,v.seg.dx,v.seg.dz,5);}
 for(const q of r.zones)laneFree(q.lane.x,q.lane.z,q.dx,q.dz,5);
}
// At every 90-degree corner a full-size jeep has a steering-feasible arc without
// crossing the sidewalk or the concrete median. Search lane offsets, not teleports.
const challenge=C.buildRoute(data.paths[2],'Side Streets','',0,data.landmarks);
const cuts=challenge.segs.map((b,i)=>[challenge.segs.at(i-1),b]).filter(([a,b])=>a.dx*b.dx+a.dz*b.dz<.7);
A.equal(cuts.length,4);
const det=(a,b)=>a.x*b.z-a.z*b.x;
for(const [a,b] of cuts){
 const h0=Math.atan2(a.dx,a.dz),bend=C.delta(Math.atan2(b.dx,b.dz),h0);
 const da={x:a.dx,z:a.dz},db={x:b.dx,z:b.dz},ra=C.rightOf(a.dx,a.dz),rb=C.rightOf(b.dx,b.dz);
 const radius=7.8;
 // Keep 7.8 m within full-steering capability at low urban turning speed.
 const driver={v:4,steer:-1,h:h0,stopT:0};
 const h1=C.controls(driver,{steer:-1},1/60);
 A.ok(Math.abs((h1-h0)*60)>driver.v/radius);
 function clear(oo){
  const oi=2.5,k=det({x:oo*rb.x-oi*ra.x,z:oo*rb.z-oi*ra.z},db)/det(da,db);
  const f=k-radius*Math.tan(Math.abs(bend)/2),side=bend<0?1:-1;
  const cx=b.a.x+oi*ra.x+f*da.x+side*radius*ra.x,cz=b.a.z+oi*ra.z+f*da.z+side*radius*ra.z;
  for(let j=0;j<=32;j++){
   const h=h0+bend*j/32,sn=Math.sin(h),cs=Math.cos(h),x=cx+side*radius*cs,z=cz-side*radius*sn;
   for(const w of [-1.2,0,1.2])for(const l of [-3.4,0,3.9]){
    const X=x+cs*w+sn*l,Z=z-sn*w+cs*l;
    if(!road.onRoad(X,Z)||C.barrierAt(barriers,X,Z))return false;
   }
  }
  return true;
 }
 A.ok([2.5,2,1.5,.9,.4,0].some(clear),'no drivable low-speed corner at '+b.name);
}
env.window.WORLD={};env.window.UBeltCore=C;env.window.UBeltTurns=require('./ubelt-turns.js');
for(const f of ['ubelt-life.js','ubelt-world.js'])vm.runInNewContext(fs.readFileSync(__dirname+'/'+f,'utf8'),env);
vm.runInNewContext(fs.readFileSync(__dirname+'/ubelt-people.js','utf8'),env);
vm.runInNewContext(fs.readFileSync(__dirname+'/ubelt-quality.js','utf8'),env);
const life=env.window.WORLD.streetLife, Life=env.window.UBeltLife, Q=env.window.UBeltQuality;
A.ok(life.people.filter(a=>Q.show(a,'low',true)).length<life.people.filter(a=>Q.show(a,'high',false)).length);
A.ok(Q.vehicles(9,'low',true,true)<Q.vehicles(9,'high',true,false));
A.equal(Q.vehicles(14,'high',true,false),14);
A.equal(Q.load({getItem:()=>'{"graphics":"wrong","traffic":"low"}'}).value.traffic,'low');
A.equal(Q.load({getItem:()=>'{"graphics":"wrong"}'}).value.graphics,'auto');
A.equal(new Set(life.places.map(p=>p.food)).size,11);
A.ok(life.people.length>=life.places.length*3&&life.people.length<40);
A.equal(new Set(life.people.map(a=>a.role)).size,10);
for(const r of env.window.WORLD.ROUTES){
 const s=Life.schoolStop(r.zones);
 A.ok(s&&r.zones.includes(s)&&s.landmark==='UST · España');
}
for(const h of [6.5,12.5,15.5,20.5]) A.ok(life.places.some(a=>Life.open(a.food,h)));
A.ok(Life.open('TAHO',7)&&!Life.open('TAHO',19)&&Life.open('BALUT',19)&&!Life.open('BALUT',7));
A.ok(Life.onDuty(life.people.find(a=>a.role==='student'),15));
A.ok(!Life.onDuty(life.people.find(a=>a.role==='rider'),20));

A.ok(life.breaks.length>=4,'expected at least four safe bays, got '+life.breaks.length);
for(const bay of life.breaks){
 const z=env.window.WORLD;
 A.ok(z.onRoad(bay.x,bay.z)&&!z.barrierAt(bay.x,bay.z));
 const hour=Array.from({length:24},(_,h)=>h).find(h=>Life.open(bay.food,h));
 const p={x:bay.x,z:bay.z,h:bay.h,v:0};
 A.equal(Life.breakOffer(life,p,hour,true),bay);
 A.equal(Life.breakOffer(life,{...p,v:1},hour,true),null);
 A.equal(Life.breakOffer(life,p,hour,false),null);
 A.equal(Life.breakOffer(life,p,hour,true,true),null);
}
for(const p of life.places){
 const c=Math.cos(p.face),s=Math.sin(p.face);
 for(const u of [-1.25,0,1.25])for(const v of [-1.15,0,1.11]){
  A.ok(life.clear(p.x+c*u+s*v,p.z-s*u+c*v),'stall overlaps road, building, crossing or bay');
 }
}
for(const a of life.people)for(let t=0;t<24;t+=.125){
 const p=Life.pose(a,t);A.ok(life.clear(p.x,p.z),'walker/vendor must stay clear of active bays and roads');
 if(a.j===1||a.j===2){
  const other=Life.pose(life.people.find(q=>q.i===a.i&&q.j===3-a.j),t);
  A.ok(Math.hypot(p.x-other.x,p.z-other.z)>1,'walkers should not overlap');
 }
}
const lifeScene=new THREE.Scene(), stepLife=Life.install(lifeScene,life);
const people=env.window.UBeltPeople;
const geometry=people.build({role:'student',skirt:true,extra:'pack',style:'bob'});
A.ok(geometry.index.count/3<2450&&geometry.index.count/3>600);
A.ok(geometry.attributes.position.array.every(Number.isFinite));
A.equal(geometry.attributes.position.count,geometry.attributes.skinWeight.count);
A.ok([...geometry.attributes.skinIndex.array].every(x=>x<8));
const rig=people.rig(geometry);
A.ok(rig.mesh.isSkinnedMesh&&rig.arms.length===2&&rig.legs.length===2);
A.equal(rig.mesh.skeleton.bones.length,8);
A.equal(people.studentPose(rig,0,{hail:false}),0);
A.ok(people.studentPose(rig,1.3,{hail:true})>.95);
A.ok(rig.arms[1].rotation.z>1&&rig.elbows[1].rotation.z>.35);
A.equal(people.studentPose(rig,2.9,{hail:true}),0);
const {skinIndex,skinWeight}=geometry.attributes;
A.ok(Array.from({length:skinIndex.count},(_,i)=>i).some(i=>skinIndex.getY(i)===6&&skinWeight.getY(i)>.5),'forearm weighted to elbow');

stepLife(4,life.places[0].x,life.places[0].z,true);
A.equal(lifeScene.children.filter(o=>o.isInstancedMesh).length,5);
const detail=lifeScene.children.filter(o=>o.isSkinnedMesh&&o.visible);
A.ok(detail.length>0&&detail.length<=3);
for(const o of lifeScene.children.filter(o=>o.isInstancedMesh)){
 A.ok(o.count>=0&&o.count<=o.instanceMatrix.count);A.ok(o.instanceMatrix.array.every(Number.isFinite));
}
stepLife(9,-3000,3000,true);
A.ok(lifeScene.children.every(o=>o.isInstancedMesh?o.count===0:!o.visible),'crowd outside render range should not draw');
const scene=new THREE.Scene(), perfW={onRoad:road.onRoad,camPoles:[],barriers,streetLife:life};
env.window.UBeltRender.build(scene,perfW);
const chunks=scene.children.filter(o=>o.name.startsWith('ubelt-'));
A.ok(chunks.length>35);
const close=chunks.filter(o=>o.name.startsWith('ubelt-detail-')).length;
perfW.drawDetail(-210,255,true);
A.ok(chunks.filter(o=>o.name.startsWith('ubelt-detail-')&&o.visible).length<close);
perfW.drawDetail(20,500,false);
let tris=0;scene.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position.array;A.ok(a.every(Number.isFinite));tris+=o.geometry.index?o.geometry.index.count/3:a.length/9;}});
A.ok(tris>100000&&tris<275000);
async function offline(){
 const listeners={},saved=new Map(), prefix='jc-preview/university-belt/';
 const cache={put:async(k,r)=>saved.set(k,r),match:async(k)=>saved.get(k)};
 let disconnected=false;const deleted=[];
 const scope='https://example.test/offline-games/jeepney-city-ubelt/';
 const env={self:{registration:{scope},addEventListener:(k,f)=>listeners[k]=f,clients:{claim:async()=>{}}},caches:{open:async()=>cache,delete:async k=>deleted.push(k),keys:async()=>['old-game',prefix+encodeURIComponent(scope)+'/free/old']}, fetch:async u=>{if(disconnected)throw Error('offline');return new Response(fs.readFileSync(__dirname+'/'+new URL(u).pathname.replace('/offline-games/jeepney-city-ubelt/','')));},crypto:crypto.webcrypto,AbortController,setTimeout,clearTimeout,URL,Response};
 vm.runInNewContext(fs.readFileSync(__dirname+'/sw.js','utf8'),env);
 for(const e of ['install','activate']){let p;listeners[e]({waitUntil:x=>p=x});await p;}
 A.equal(saved.size,Object.keys(build.assets).length);
 A.equal(deleted.length,1);A.ok(deleted[0].startsWith(prefix));
 disconnected=true;let q;listeners.fetch({request:{method:'GET',url:scope+'?v=example',mode:'navigate'},respondWith:x=>q=x}); A.match(await (await q).text(),new RegExp(build.build));
 q=undefined;listeners.fetch({request:{method:'GET',url:scope+'game.js',mode:'cors'},respondWith:x=>q=x}); A.match(await (await q).text(),/function step/);
 q=undefined;listeners.fetch({request:{method:'GET',url:'https://example.test/offline-games/jeepney-city/',mode:'navigate'},respondWith:x=>q=x}); A.equal(q,undefined);
}
offline().then(()=>console.log('Passed: eleven vendor pockets, ambient people, three drive loops, four challenge turns, stops, acceleration, braking, reverse, save import/isolation, all release hashes, '+tris+' finite 3D triangles and worker offline/scope checks.')).catch(e=>{console.error(e);process.exitCode=1;});
