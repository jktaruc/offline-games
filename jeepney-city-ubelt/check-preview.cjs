const A=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
const data=require('./ubelt-map.json'), C=require('./geo-core.js'), factory=require('./storage.js');
const road=C.surfaceGrid(data.roads,data.bounds);
A.ok(data.rail.length>=6);
for(const [i,p] of data.paths.entries()){
 const r=C.buildRoute(p,'a','b',0,data.landmarks);
 for(let s=0;s<r.LEN;s+=1){const xy=C.sample(r,s);A.ok(road.onRoad(xy.x,xy.z));}
 A.ok(r.zones.length>10);
 for(const q of r.zones)A.ok(road.onRoad(q.lane.x,q.lane.z));
 A.ok(r.LEN>(i?2100:1300));
}
for(const path of data.paths){
 const r=C.buildRoute(path,'a','b',0,data.landmarks);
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
const draw={fillRect(){},strokeRect(){},fillText(){}};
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
 const r=C.buildRoute(p,'a','b',0,data.landmarks);
 for(let s=0;s<r.LEN;s+=.5){const v=C.sample(r,s);laneFree(v.x,v.z,v.seg.dx,v.seg.dz,5);}
 for(const q of r.zones)laneFree(q.lane.x,q.lane.z,q.dx,q.dz,5);
}
const scene=new THREE.Scene();env.window.UBeltRender.build(scene,{onRoad:road.onRoad,camPoles:[],barriers});
let tris=0;scene.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position.array;A.ok(a.every(Number.isFinite));tris+=o.geometry.index?o.geometry.index.count/3:a.length/9;}});
A.ok(tris>40000&&tris<350000);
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
 disconnected=true;let q;listeners.fetch({request:{method:'GET',url:scope+'?v=example',mode:'navigate'},respondWith:x=>q=x}); A.match(await (await q).text(),/ubelt-preview-03/);
 q=undefined;listeners.fetch({request:{method:'GET',url:scope+'game.js',mode:'cors'},respondWith:x=>q=x}); A.match(await (await q).text(),/function step/);
 q=undefined;listeners.fetch({request:{method:'GET',url:'https://example.test/offline-games/jeepney-city/',mode:'navigate'},respondWith:x=>q=x}); A.equal(q,undefined);
}
offline().then(()=>console.log('Passed: both drive lanes, stops, acceleration, braking, reverse, save import/isolation, all release hashes, '+tris+' finite 3D triangles and worker offline/scope checks.')).catch(e=>{console.error(e);process.exitCode=1;});
