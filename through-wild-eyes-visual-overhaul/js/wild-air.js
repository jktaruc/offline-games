// Wild Skies. All distances are in park metres and winds are velocities
// towards +x (east) and +z (south). Strengths are tuned for this game.
import {TREE_H,CROWN_R} from './movement.js?v=98007de9e2';
import {manual,supported} from './wild-memory.js?v=98007de9e2';

// Open centres surveyed against this park's terrain and crowns. Keep them
// fixed so returning animals can learn a crossing, even as food changes.
// Validate the centres once for the actual trees, bridges and roofs loaded.
const clearings=[
  [292,252],[-44,508],[244,-124],[428,-204],[132,732],[524,-356],
  [452,396],[-228,-308],[-124,-500],[-164,84],[228,548],[380,12],
  [588,-140],[60,-724],[-68,708],[44,-508],[260,-548],[76,364],
  [-364,-76],[-60,-308],[-116,-124]
];
const reaches=[
  [412,-508],[108,-924],[220,-796],[612,164],[764,84],
  [380,-708],[100,-156],[220,108],[236,-292],[444,140]
];
const fields=new WeakMap();
const readings=new WeakMap();
function cores(g) {
  const e=g.env;
  let list=fields.get(e);
  if(list)return list;
  list=[];
  function add([x,z],wet) {
    if(e.center && Math.hypot(x-e.center.x,z-e.center.z)>e.radius-50)return;
    if(e.overWater(x,z)!==wet || e.roofAt(x,z)>-Infinity)return;
    if(!wet && g.W?.inPark && !g.W.inPark(x,z))return;
    const base=wet ? e.waterLevel : e.floor(x,z);
    if(!Number.isFinite(base) || (wet && e.floor(x,z)>base))return;
    let gap=50;
    for(const i of e.branches.treesNear(x,z,58)) {
      const t=e.trees[i];
      gap=Math.min(gap,Math.hypot(x-t.x,z-t.z)-CROWN_R[t.t]*t.s);
    }
    if(gap<8)return;
    list.push({x,z,y:base+17,r:Math.min(41,24+gap*.45),kind:wet?'river':'thermal'});
  }
  for(const p of clearings)add(p,false);
  for(const p of reaches)add(p,true);
  fields.set(e,list);
  return list;
}
function smooth(a,b,v) {
  const x=Math.min(1,Math.max(0,(v-a)/(b-a)));
  return x*x*(3-2*x);
}

// Dry clearings warm up after sunrise. River gaps still give a useful
// updraft as the land cools towards evening. Storms break up both.
function peak(g,core) {
  const c=g.clock,storm=g.eco?.weather?.storm||0;
  const sun=smooth(-.65,1.1,Math.min(c.h-c.sunrise,c.sunset-c.h));
  const speed=core.kind==='river'?2.5-.4*sun:.55+2.2*sun+.55*c.heat;
  return speed*(1-.86*smooth(.15,.8,storm));
}

// The guide can be opened while paused. It only offers a column that
// would actually overcome the current animal's neutral glide sink.
export function liftAvailable(g,p) {
  return peak(g,p)>(g.animal.F||g.animal.species.flight).sink+.25;
}
export function findLift(g) {
  const a=g.animal;
  if(!a || a.ai || !supported(a.species.id) || (g.mode!=='free' && g.mode!=='survival'))return null;
  let nearest=null,best=Infinity;
  for(const p of cores(g)) {
    const d=(p.x-a.pos.x)**2+(p.z-a.pos.z)**2;
    if(d<best && liftAvailable(g,p)){best=d;nearest=p;}
  }
  return nearest;
}

// A crown blocks the wind inside and below it. Its wake also extends a
// short distance downwind, narrowing and weakening at the edges. Cache the
// broad-phase query, then resolve the player's actual position each step.
function lee(e,p,b,dx,dz) {
  if(!b.near || (p.x-b.x)**2+(p.z-b.z)**2>64) {
    b.x=p.x;b.z=p.z;
    b.near=e.branches.treesNear(p.x,p.z,50);
  }
  let best=0;
  for(const i of b.near) {
    const t=e.trees[i],h=TREE_H[t.t]*t.s,r=CROWN_R[t.t]*t.s;
    const rel=(p.y-t.y)/h;
    if(rel>=1.07)continue;
    const x=p.x-t.x,z=p.z-t.z;
    const along=dx*x+dz*z;
    const reach=Math.min(29,h*1.25);
    const wake=Math.max(0,Math.min(along,reach));
    const lateral=(x-dx*wake)**2+(z-dz*wake)**2;
    const width=r*1.3+.13*wake;
    if(lateral>=width*width)continue;
    const cover=(1-smooth(.68,1.07,rel))*(1-smooth(.08,1,lateral/(width*width)));
    best=Math.max(best,cover*(1-smooth(0,reach,wake)));
  }
  return best;
}

export function sampleAir(g,dt) {
  const a=g.animal;
  if(!a || a.ai || !supported(a.species.id) || !manual(g))return null;
  let b=readings.get(a);
  if(!b){b={air:{}};readings.set(a,b);}
  const e=g.env,p=a.pos,out=b.air,w=e.wind,speed=Math.hypot(w.x,w.z);
  const dx=speed>0?w.x/speed:0,dz=speed>0?w.z/speed:0;
  const base=e.overWater(p.x,p.z)?e.waterLevel:e.floor(p.x,p.z);
  const height=out.height=Math.max(0,p.y-base);
  const shelter=out.shelter=lee(e,p,b,dx,dz);
  const F=a.F||a.species.flight;
  // Exposure grows above the surrounding trees. Even a strong headwind
  // leaves steering authority and forward progress at normal glide speed.
  const exposed=smooth(2,27,height);
  const drift=Math.min(F.glide*.58,speed*(.55+.42*exposed))*(1-.85*shelter);
  out.windX=dx*drift;out.windZ=dz*drift;
  const cos=Math.cos(a.yaw),sin=Math.sin(a.yaw);
  out.cross=cos*out.windX-sin*out.windZ;
  out.tail=-sin*out.windX-cos*out.windZ;
  let lift=0;
  for(const c of cores(g)) {
    const d2=(p.x-c.x)**2+(p.z-c.z)**2;
    if(d2>=c.r*c.r)continue;
    const radius=Math.sqrt(d2)/c.r;
    const profile=(1-smooth(.3,1,radius))*(1-smooth(31,65,p.y-c.y+17));
    lift=Math.max(lift,profile*peak(g,c));
  }
  out.lift=lift*smooth(2,8,height)*(1-shelter);
  out.glideSaving=.65*smooth(.2,1.3,out.lift/F.sink);
  return out;
}
