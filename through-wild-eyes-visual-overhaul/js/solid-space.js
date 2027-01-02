import {objectSolids, crossesTrunk} from './park-solids.js?v=7f26312366';

// Static prisms share the roof polygons, including concave footprints. Keep
// detail out of roofAt: a lamp or rail is a barrier, not a landing surface.
const cell = x => Math.floor(x / 16);
const key = (x,z) => x*65536 + z;
const unit = t => Math.max(0,Math.min(1,t));

function distance2(x,z,ax,az,dx,dz) {
  x-=ax; z-=az;
  const t=unit((x*dx+z*dz)/(dx*dx+dz*dz || 1));
  return (x-dx*t)**2+(z-dz*t)**2;
}

// Clip to the height of the obstacle first. A diagonal descent through a
// thin deck can start above and finish underneath in one physics step.
function intersects(b,p,q,r,head) {
  const bottom=b.bottom-head;
  if(Math.min(p.y,q.y)>=b.top || Math.max(p.y,q.y)<bottom) return false;
  const dx=q.x-p.x, dz=q.z-p.z, dy=q.y-p.y;
  let t=0,u=1;
  if(dy) {
    const a=(bottom-p.y)/dy, c=(b.top-p.y)/dy;
    t=unit(Math.min(a,c)); u=unit(Math.max(a,c));
  }
  const x=p.x+dx*t,z=p.z+dz*t,vx=dx*(u-t),vz=dz*(u-t);
  const poly=b.poly;
  let inside=false, start=Infinity, end=Infinity, near=Infinity;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [ax,az]=poly[j], [bx,bz]=poly[i], ex=bx-ax, ez=bz-az;
    if((az>z)!==(bz>z) && x<(z-az)*ex/ez+ax) inside=!inside;
    const det=vx*ez-vz*ex;
    if(det) {
      const s=((ax-x)*ez-(az-z)*ex)/det, f=((ax-x)*vz-(az-z)*vx)/det;
      if(s>0 && s<=1 && f>=0 && f<=1) near=0;
    }
    start=Math.min(start,distance2(x,z,ax,az,ex,ez));
    end=Math.min(end,distance2(x+vx,z+vz,ax,az,ex,ez));
    near=Math.min(near,distance2(ax,az,x,z,vx,vz));
  }
  // A legacy save may be inside a newly solid footprint. Allow leaving it.
  if(t===0 && p.y<b.top && p.y>=bottom) {
    if(inside) return false;
    if(start<=r*r && Math.min(near,end)>=start-1e-10 && (near>0 || start===0)) return false;
  }
  return inside || Math.min(near,start,end)<=r*r;
}

export class SolidSpace {
  constructor(W,branches) {
    this.grid=new Map();
    this.branches=branches;
    this.count=0;
    for(const group of [W.airColliders, W.extraSolids, objectSolids(W)]) {
      if(!group) continue;
      for(const solid of group) {
        const {poly,top,bottom=-Infinity}=solid;
        let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
        for(const [x,z] of poly) {
          x0=Math.min(x,x0); x1=Math.max(x,x1);
          z0=Math.min(z,z0); z1=Math.max(z,z1);
        }
        const b={poly,top,bottom,x0,x1,z0,z1};
        this.count++;
        for(let i=cell(x0);i<=cell(x1);i++) for(let j=cell(z0);j<=cell(z1);j++) {
          const k=key(i,j);
          if(!this.grid.has(k)) this.grid.set(k,[]);
          this.grid.get(k).push(b);
        }
      }
    }
  }
  crosses(p,q,r=.12,head=r,wood=true,offset=0,endOffset=offset) {
    const x0=Math.min(p.x,q.x)-r, x1=Math.max(p.x,q.x)+r;
    const z0=Math.min(p.z,q.z)-r, z1=Math.max(p.z,q.z)+r;
    for(let i=cell(x0);i<=cell(x1);i++) for(let j=cell(z0);j<=cell(z1);j++) {
      const list=this.grid.get(key(i,j));
      if(!list) continue;
      for(const b of list) {
        if(x1<b.x0 || x0>b.x1 || z1<b.z0 || z0>b.z1) continue;
        if(intersects(b,p,q,r,head)) return true;
      }
    }
    return !!(wood && this.branches && crossesTrunk(this.branches,p,q,r,offset,endOffset));
  }
}
