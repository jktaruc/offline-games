/* The archived fictional WORLD supplies shared materials/helpers; replace geometry and routing here. */
(() => {
const W=window.WORLD,D=window.UBELT_MAP,C=window.UBeltCore,K=C.clamp,Turns=window.UBeltTurns;
const surf=C.surfaceGrid(D.roads,D.bounds),camPoles=[];
const [arch,main,feu,ue]=D.landmarks.map(a=>a[1]);
const ROUTES=[
 C.buildRoute(D.paths[0],'España · Cubao–Remedios','CUBAO / REMEDIOS',0,D.landmarks,{surface:surf}),
 C.buildRoute(D.paths[1],'Morayta–Recto detour','MORAYTA / RECTO',1500,D.landmarks,{surface:surf}),
 C.buildRoute(D.paths[1],'University Belt Express','UBELT EXPRESS',3000,D.landmarks,{surface:surf,full:true,fareK:1.6}),
 C.buildRoute(D.paths[1],'Recto evening loop','RECTO / ESPAÑA',5000,D.landmarks,{surface:surf,full:true,fareK:1.8,noRivals:true}),
 C.buildRoute(D.paths[2],'España Side Streets','ESPAÑA / LOYOLA',0,D.landmarks,{surface:surf,practice:true})
];
Turns.attach(ROUTES,C);
const barriers=C.medianBarriers(D.barriers,D.roads);
const uses=[['school',-39,-24],['plaza',-63,-71],['palengke',-351,389],['church',-123,148],['court',-123,-42]];
const blocks=uses.map(([kind,x,z])=>({kind,x,z}));
const lights=[[-149,191],[-307,338],[212,-145],[-394,694]].map(([x,z],i)=>({x,z,off:i*6.1}));
const footprintBins=new Map(),cell=32;
for(const ps of [...D.footprints.map(d=>d[2]),...Object.values(D.heritage)]){
 const xs=ps.map(p=>p[0]),zs=ps.map(p=>p[1]);
 for(let x=Math.floor(Math.min(...xs)/cell);x<=Math.floor(Math.max(...xs)/cell);x++)for(let z=Math.floor(Math.min(...zs)/cell);z<=Math.floor(Math.max(...zs)/cell);z++){
  const k=x+':'+z;if(!footprintBins.has(k))footprintBins.set(k,[]);footprintBins.get(k).push(ps);
 }
}
function shapeHit(x,z,pts){let result=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){
 const a=pts[i],b=pts[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])result=!result;
}return result;}
function inBlock(x,z){let bucket=footprintBins.get(Math.floor(x/cell)+':'+Math.floor(z/cell));return bucket?.some(ps=>shapeHit(x,z,ps))?{kind:'houses'}:null;}
function crossing(x,z){return lights.some(p=>Math.hypot(x-p.x,z-p.z)<12);}
let cur=ROUTES[0];
const api=Object.assign(W,{geo:true,ROAD:12,LANE:2.5,CELL:67,SIZE:1240,HALF:620, camPoles, blocks, school:blocks[0],D, inBlock,
 routeNear:(x,z)=>C.routeNear(cur,x,z), navNear:(x,z,h,s)=>C.navMatch(cur,x,z,h,s),
 routePoint:s=>C.sample(cur,s), ahead:(a,b)=>((b-a)%cur.LEN+cur.LEN)%cur.LEN,
 setRoute(k){ cur=ROUTES[k]||ROUTES[0];Object.assign(api,{routeIndex:ROUTES.indexOf(cur),ROUTE:cur,route:cur.route,segs:cur.segs,ROUTE_LEN:cur.LEN,zones:cur.zones});},
 ROUTES, rightOf:C.rightOf, onRoad:(x,z)=>surf.onRoad(x,z)||Turns.onSeam(x,z), turnCue:(p,n)=>Turns.cue(cur,p,n,C), nearDrive:surf.nearest, barriers, barrierAt:(x,z)=>C.barrierAt(barriers,x,z), isCrossing:crossing,
 inSchoolZone:(x,z)=>Math.hypot(x-23,z-25)<64,
 lightAt:(x,z)=>lights.find(g=>Math.hypot(g.x-x,g.z-z)<6)||null,
 lights, enforcers:[{x:-151,z:203},{x:194,z:-130},{x:-391,z:703}], ONE_WAY:[],oneWayAt:()=>null,
 extraRoads:[],inExtra:()=>false,treeSpots:[],build});
api.setRoute(0);
api.streetLife=window.UBeltLife.plan(api);
const railMain=D.rail.filter(([pts,level])=>level===2&&pts.length>20).slice(0,2);
const railLine=railMain.map(([pts])=>C.segments(pts.map(p=>[p,'rail']),false));
const trips=railLine.map((segs,i)=>({segs,len:segs.at(-1).s0+segs.at(-1).len,t:0,phase:27+57*i}));
let sets=null;
const trainMats=new Map();
const box=(w,h,d,c,x=0,y=0,z=0)=>{
 if(!trainMats.has(c))trainMats.set(c,new THREE.MeshLambertMaterial({color:c}));
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),trainMats.get(c));
 m.position.set(x,y,z);return m;
};
function installVehicles(scene){
 sets=trips.map((t,i)=>{
  const g=new THREE.Group();
  for(let car=0;car<3;car++){
   const z=-car*13.3;
   g.add(box(2.52,2.65,12.8,0xddd4c1,0,1.43,z),box(2.56,.41,12.85,0x6d5488,0,1.05,z));
   for(const side of [-1,1])for(let j=-3;j<=3;j++)g.add(box(.035,.72,1.29,0x4a5e62,side*1.27,1.96,z+j*1.63));
   for(const side of [-1,1])g.add(box(.51,.41,10.1,0x696969,side*.69,.27,z));
  }
  g.add(box(1.84,.72,.065,0x536b68,0,2.03,6.438));
  const packed=new THREE.Group();W.mergeStatic(g,packed);scene.add(packed);return packed;
 });
}
function updateRail(dt,x,z){
 let nearest=Infinity;api.nearestTrain=null;
 for(let i=0;i<trips.length;i++){
  const t=trips[i];t.t+=dt;
  const g=sets?.[i];if(!g)continue;
  const span=t.len/12.5+21,elapsed=(t.t+t.phase)%span;
  if(elapsed*12.5>=t.len){g.visible=false;continue;}
  const s=elapsed*12.5,q=C.sample({segs:t.segs,LEN:t.len},s,0);
  const d=Math.hypot(q.x-x,q.z-z); if(d<nearest&&s>43){nearest=d;api.nearestTrain=q;}
  g.visible=d<450&&s>43; if(!g.visible)continue;
  g.position.set(q.x,12.02,q.z);g.rotation.y=Math.atan2(q.seg.dx,q.seg.dz);
 }
 return nearest;
}
api.updateRail=updateRail;
function build(scene){
 window.UBeltRender.build(scene,api); installVehicles(scene);
 api.updateStreet=window.UBeltLife.install(scene,api.streetLife);
 // Trees are built in the geographic mesh rather than swapping the base game's tree instancing.
 api.boxTrees=new THREE.Group();
}
})();
