import {Box3,Ray,Triangle,Vector3} from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// The riverfront and northern verge are drawn separately from the park's
// climbable trees. Give each trunk a core without blocking its whole crown.
export function sceneryStem(W,x,y,z,t,s) {
  const r=[.45,.35,.85,.35,.6][t]*s;
  const h=[27,15,15,11,21][t]*s;
  const poly=Array.from({length:8},(_,i)=>[x+r*Math.cos(i*Math.PI/4),z+r*Math.sin(i*Math.PI/4)]);
  (W.extraSolids??=[]).push({poly,bottom:y-.25,top:y+h*.58});
}

// Mirror buildFurniture in the shared park. Its walking circles omit ends
// of benches and signs and have no height information for a low fly-by.
function facing(paths, x, z) {
  let best = Infinity, dir = [1, 0];
  for (const {pts} of paths) for (let i = 1; i < pts.length; i++) {
    const [ax,az] = pts[i-1], dx = pts[i][0]-ax, dz = pts[i][1]-az;
    const length = dx*dx + dz*dz;
    if (!length) continue;
    const t = Math.max(0, Math.min(1, ((x-ax)*dx+(z-az)*dz)/length));
    const ox = ax+dx*t-x, oz = az+dz*t-z, d = ox*ox+oz*oz;
    if (d >= best) continue;
    best = d;
    const scale = (Math.sign(dx*oz-dz*ox) || 1) / Math.sqrt(length);
    dir = [dx*scale, dz*scale];
  }
  return dir;
}

export function objectSolids(W) {
  const out = [], F = W.data?.F || {}, H = W.H;
  function box(x,z,w,d,bottom,top,c=1,s=0) {
    const poly = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) =>
      [x+(u*c*w-v*s*d)*.5, z+(u*s*w+v*c*d)*.5]);
    out.push({poly, bottom, top});
  }
  function post(x,z,r,bottom,top) {
    const poly = Array.from({length: 12}, (_,i) =>
      [x+r*Math.cos(i*Math.PI/6), z+r*Math.sin(i*Math.PI/6)]);
    out.push({poly, bottom, top});
  }
  for (const {k,x,z} of F.points || []) {
    const y = H(x,z);
    if (k === 'bbq') box(x,z,1.6,.8,y,y+.85);
    if (k === 'tap') post(x,z,.1,y,y+.9);
    if (k === 'waste_basket') post(x,z,.3,y,y+1.01);
    if (k !== 'bench' && k !== 'info') continue;
    const [c,s] = facing(F.paths || [], x, z);
    if (k === 'bench') {
      box(x,z,1.8,.46,y+.43,y+.47,c,s);
      box(x+.28*s,z-.28*c,1.8,.1,y+.55,y+.91,c,s);
      for (const side of [-.75,.75]) {
        box(x+c*side+.05*s,z+s*side-.05*c,.06,.5,y,y+.45,c,s);
        box(x+c*side+.3*s,z+s*side-.3*c,.06,.06,y+.45,y+.93,c,s);
      }
    } else {
      box(x,z,1.4,.06,y+.775,y+1.725,c,s);
      for (const side of [-.62,.62]) box(x+c*side,z+s*side,.08,.08,y,y+1.7,c,s);
    }
  }
  // Pickets follow the slope. Sample every two metres or less so a long
  // fence does not become a solid wall as high as its crest at both ends.
  for (const {seg} of W.furn?.colliders || []) {
    if (!seg) continue;
    const [x,z,bx,bz] = seg, dx = bx-x, dz = bz-z, length = Math.hypot(dx,dz);
    const count = Math.ceil(length/2);
    if (!count) continue;
    // The two horizontal rails in buildFurniture stay at mid-span height,
    // so they can stand proud of the pickets on the downhill side.
    const mid = H(x+dx*.5,z+dz*.5);
    for (const h of [.12,.95]) box(x+dx*.5,z+dz*.5,length,.03,mid+h-.02,mid+h+.02,dx/length,dz/length);
    let a = H(x,z);
    for (let i = 1; i <= count; i++) {
      const b = H(x+dx*i/count,z+dz*i/count), u = (i-.5)/count;
      box(x+dx*u,z+dz*u,length/count,.04,Math.min(a,b),Math.max(a,b)+1.05,dx/length,dz/length);
      a = b;
    }
  }
  // The portico projects beyond the registered Old Government House roof.
  const columns = W.ogh?.colliders?.filter(p => p.r) || [];
  if (columns.length) {
    const a = columns[0], b = columns[columns.length-1], y = W.ogh.floor;
    for (const p of columns) post(p.x,p.z,p.r,y,y+3.55);
    const length = Math.hypot(b.x-a.x,b.z-a.z);
    if (length) box((a.x+b.x)/2,(a.z+b.z)/2,6.6,1.95,y+3.55,y+4.43,(b.x-a.x)/length,(b.z-a.z)/length);
  }
  // Include the gatehouse piers that protrude beyond the mapped footprint.
  // Preserve the gaps defined by the landmark's walkable arch geometry.
  for (const {poly} of W.gate?.colliders || []) {
    const y = Math.min(...poly.map(([x,z]) => H(x,z)));
    out.push({poly, bottom:y-.2, top:y+6.4});
  }
  return out;
}

// The trunk is the first connected tube in each park bark mesh. Sample it
// once per prototype, excluding the separate limbs and foliage. Fitting to
// the *whole* bark at crown height would block legitimate perches.
const stems = new WeakMap();
function profile(geometry) {
  if (stems.has(geometry)) return stems.get(geometry);
  const p = geometry.attributes.position, indices = geometry.index.array;
  const parent = Int32Array.from({length:p.count}, (_,i) => i);
  function root(i) {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  }
  for (let i=0; i<indices.length; i+=3) {
    const a = root(indices[i]);
    parent[root(indices[i+1])] = parent[root(indices[i+2])] = a;
  }
  const axis = root(0), bands = [], tubes=new Map();
  // Include both ends of every edge that spans a band, interpolating at
  // band boundaries so that a leaning gum keeps its actual offset.
  for (let i=0; i<indices.length; i+=3) {
    const part=root(indices[i]);
    if (part !== axis) {
      if(!tubes.has(part)) tubes.set(part,{box:new Box3(), faces:[], area:0});
      const limb=tubes.get(part);
      readFace(geometry,i);
      limb.box.expandByPoint(face.a).expandByPoint(face.b).expandByPoint(face.c);
      limb.area+=face.getArea();
      limb.faces.push(i);
      continue;
    }
    for (let j=0;j<3;j++) {
      let a = indices[i+j], b = indices[i+(j+1)%3];
      if (p.getY(a) > p.getY(b)) [a,b] = [b,a];
      const lo = p.getY(a), hi = p.getY(b);
      for (let k=Math.max(0,Math.floor(2*lo)); k<=Math.floor(2*hi); k++) {
        const band = bands[k] ||= {x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity};
        for (const h of [Math.max(lo,k*.5), Math.min(hi,(k+1)*.5)]) {
          const t = (h-lo)/(hi-lo || 1);
          const x = p.getX(a)+(p.getX(b)-p.getX(a))*t, z = p.getZ(a)+(p.getZ(b)-p.getZ(a))*t;
          band.x0 = Math.min(x,band.x0); band.x1 = Math.max(x,band.x1);
          band.z0 = Math.min(z,band.z0); band.z1 = Math.max(z,band.z1);
        }
      }
    }
  }
  // Some fig buttresses meet the terrain below the first trunk ring.
  const first = bands.find(Boolean);
  for (let i=0;i<bands.length;i++) {
    const b = bands[i] || first;
    bands[i] = {x:(b.x0+b.x1)*.5,z:(b.z0+b.z1)*.5,r:Math.max(b.x1-b.x0,b.z1-b.z0)*.5};
  }
  // Surface area / length estimates circumference. Keep the substantial
  // limbs and allow thin flexible twigs to give way in a brush with a wing.
  const limbs=[...tubes.values()].filter(t=>t.area>.25*t.box.getSize(size).length());
  const result={bands,limbs};
  stems.set(geometry,result);
  return result;
}

// Work in prototype space. Only nearby limbs need an exact bark test.
// Check entry faces so a drop can leave its contact point freely. A ray
// terminating at the bark is a valid grip, one going through it is not.
const face=new Triangle(), ray=new Ray(), path=new Box3(), size=new Vector3(), hit=new Vector3();
function readFace(bark,i) {
  const index=bark.index.array, p=bark.attributes.position;
  face.a.fromBufferAttribute(p,index[i]);
  face.b.fromBufferAttribute(p,index[i+1]);
  face.c.fromBufferAttribute(p,index[i+2]);
}

function crossesLimb(limbs,bark,tree,c,s,p,dx,dy,dz,offset) {
  const x=p.x-tree.x,z=p.z-tree.z;
  ray.origin.set(c*x-s*z,p.y+offset-tree.y,s*x+c*z).divideScalar(tree.s);
  ray.direction.set(c*dx-s*dz,dy,s*dx+c*dz).divideScalar(tree.s);
  const len=ray.direction.length();
  if(len<1e-6) return false;
  path.makeEmpty().expandByPoint(ray.origin).expandByPoint(size.addVectors(ray.origin,ray.direction));
  ray.direction.divideScalar(len);
  for(const limb of limbs) {
    if(!path.intersectsBox(limb.box)) continue;
    for(const i of limb.faces) {
      readFace(bark,i);
      if(!ray.intersectTriangle(face.a,face.b,face.c,true,hit)) continue;
      const d=ray.origin.distanceTo(hit);
      if(d>1e-5 && d<len-1e-5) return true;
    }
  }
  return false;
}

// Sweep the body centre through each overlapping half-metre trunk section.
// Existing saves and a drop from a tight grip can start in shallow contact.
// Allow separating motion, never a shortcut through the opposite side.
export function crossesTrunk(branches, from, to, radius=.12, offset=0, endOffset=offset) {
  if (!branches?.treesNear || !branches.trees) return false;
  const dx=to.x-from.x, dy=to.y-from.y, dz=to.z-from.z, len2=dx*dx+dz*dz;
  const near=branches.treesNear(from.x+dx*.5,from.z+dz*.5,Math.sqrt(len2)*.5+14+radius);
  for (const ti of near) {
    const t=branches.trees[ti], bark=branches.bark?.[t.t];
    if (!bark) continue;
    const {bands,limbs}=profile(bark), scale=t.s, c=Math.cos(t.r), s=Math.sin(t.r);
    if(limbs.length && crossesLimb(limbs,bark,t,c,s,from,dx,dy+endOffset-offset,dz,offset)) return true;
    const lo=Math.max(0, Math.floor((Math.min(from.y,to.y)-radius-t.y)*2/scale));
    const hi=Math.min(bands.length-1, Math.floor((Math.max(from.y,to.y)+radius-t.y)*2/scale));
    for (let k=lo;k<=hi;k++) {
      const b=bands[k], r=b.r*scale+radius;
      const x=from.x-t.x-(c*b.x+s*b.z)*scale, z=from.z-t.z-(-s*b.x+c*b.z)*scale;
      const side=x*dx+z*dz;
      let a=0,end=1;
      if (dy) {
        const low=(t.y+k*.5*scale-radius-from.y)/dy, high=(t.y+(k+1)*.5*scale+radius-from.y)/dy;
        a=Math.max(0,Math.min(low,high)); end=Math.min(1,Math.max(low,high));
      }
      if (a>end || (a===0 && side>=0)) continue;
      const u=Math.max(a,Math.min(end,-side/(len2 || 1)));
      if ((x+dx*u)**2 + (z+dz*u)**2 < r*r) return true;
    }
  }
  return false;
}
