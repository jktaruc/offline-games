// The riverfront (Phase 10): the map continues east past the park, down the river to the city: the riverbank, paths and
// bridges, the city's buildings and the big white-lattice museum on the river. Built at runtime from OpenStreetMap data
// (riverfront-data.js; © OpenStreetMap contributors, ODbL; source ways and projection in the README, "Riverfront"). The
// shared park files are not changed. Adapted from the River to the City preview (../through-wild-eyes-powerhouse/); the
// two games keep separate copies. Ground heights past the park's terrain, bridge decks, facade details and the planting
// are simplified, not a survey.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import DATA from './riverfront-data.js?v=98007de9e2';
import { mergeStatic } from './perf.js?v=98007de9e2';

const { Vector3: V } = T;
const mat = (color, opts = {}) => new T.MeshStandardMaterial({color, roughness: .83, ...opts});
const trim = mat(0xe2dbce), panel = mat(0x8b8782), warm = mat(0xe1ba82, {emissive: 0x9c5e24, emissiveIntensity: .35});
const glass = mat(0x41545b, {roughness: .33, metalness: .18}), steel = mat(0xeee8d9, {roughness: .57});
const bridgeStone = mat(0x927d65), road = mat(0x626261), walk = mat(0xb4ab95), kerb = mat(0x9f9888);
const masses = [mat(0xb1ada3),mat(0x9c9285),mat(0x77888a),mat(0xbeaf9a),mat(0x71818a)];
const unit = new T.BoxGeometry(1,1,1);
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const partIds = [1415865381,1415865382,1415865383];
function inside(x,z,p) {
  let hit=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,az]=p[i],[bx,bz]=p[j];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;}
  return hit;
}
function edgeDist(x,z,rings) {
  let best=Infinity;
  for(const p of rings) for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[j],[c,d]=p[i], dx=c-a,dz=d-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
    best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2);
  }
  return Math.sqrt(best);
}
function box(to,m,x,y,z,w,h,d,yaw=0) {
  const b=new T.Mesh(unit,m); b.position.set(x,y,z); b.scale.set(w,h,d); b.rotation.y=yaw;to.add(b);return b;
}
function bar(to,m,a,b,width,depth=width) {
  const d=new V().subVectors(b,a), p=a.clone().add(b).multiplyScalar(.5);
  const o=box(to,m,p.x,p.y,p.z,width,d.length(),depth);o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return o;
}
function walls(to,p,y0,y1,m) {
  const shape=new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z)));
  const g=new T.ExtrudeGeometry(shape,{depth:y1-y0,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,y0,0);
  const mesh=new T.Mesh(g,m);to.add(mesh);
}
function cover(to,poly,y,h) {
  const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
  to.push({poly,top:y+h,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
}
// path, road and bridge-deck ribbons, collected per material and drawn as one mesh each (Phase 10: about 45 draw calls fewer)
const STRIPS=new Map();
function strip(group,pts, width, yAt, material) {
  let b=STRIPS.get(material); if(!b) STRIPS.set(material,b={group,vert:[],idx:[]});
  const base=b.vert.length/3;
  for(let i=0;i<pts.length;i++){
    const [x,z]=pts[i], a=pts[Math.max(0,i-1)], c=pts[Math.min(pts.length-1,i+1)],dx=c[0]-a[0],dz=c[1]-a[1],n=Math.hypot(dx,dz)||1;
    const ox=-dz/n*width/2,oz=dx/n*width/2;
    b.vert.push(x+ox,yAt(x+ox,z+oz),z+oz,x-ox,yAt(x-ox,z-oz),z-oz);
    if(i){const k=base+i*2;b.idx.push(k-2,k,k-1,k-1,k,k+1);}
  }
}
function flushStrips(){
  for(const [material,b] of STRIPS){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.vert,3));g.setIndex(b.idx);g.computeVertexNormals();
    material.side=T.DoubleSide;const m=new T.Mesh(g,material);m.name='riverfront ribbons';b.group.add(m);
  }
  STRIPS.clear();
}
function museum(group, poly, base, height) {
  walls(group,poly,base+6,base+height-1,glass);
  walls(group,poly,base+height-1,base+height,trim);
  const cx=poly.reduce((s,p)=>s+p[0],0)/poly.length, cz=poly.reduce((s,p)=>s+p[1],0)/poly.length;
  for(let e=0;e<poly.length;e++) {
    const [x,z]=poly[e], [bx,bz]=poly[(e+1)%poly.length],dx=bx-x,dz=bz-z, l=Math.hypot(dx,dz); if(l<.6)continue;
    const midX=(x+bx)/2, midZ=(z+bz)/2, nx0=-dz/l,nz0=dx/l;
    const sign=(midX-cx)*nx0+(midZ-cz)*nz0>0?1:-1,nx=nx0*sign,nz=nz0*sign;
    const pt=(t,h,push=.75)=>new V(x+dx*t+nx*push,base+h,z+dz*t+nz*push);
    const rows=Math.max(2,Math.round(height/14)),cols=Math.max(1,Math.round(l/12));
    for(let r=0;r<=rows;r++){
      const y=mix(6,height,r/rows);
      bar(group,steel,pt(0,y),pt(1,y),.58);
      if(r%2===1)bar(group,warm,pt(.05,y-.95,.38),pt(.95,y-.95,.38),.45,.18);
      if(!r)continue;
      for(let c=0;c<cols;c++){
        const a=c/cols,b=(c+1)/cols, lo=mix(6,height,(r-1)/rows);
        bar(group,steel,pt(a,lo),pt(b,y),.60);
        if((r+c)%3!==1)bar(group,steel,pt(b,lo),pt(a,y),.55);
      }
    }
    for(let i=0;i<=cols;i++) bar(group,steel,pt(i/cols,0),pt(i/cols,height),.78);
  }
}
// The two O'Connell Street carriageways overlap at the median. Lay a
// continuous asphalt surface above them, following the measured slope.
// All pieces join the existing static batches. Physics keeps its decks.
export function dressCrossing(bridges, water, baked) {
  const pair = bridges?.decks?.filter(d=>d.w===12 && d.ax>510 && d.ax<550 && d.bz>82 && d.bz<190);
  if (pair?.length !== 2) return;
  const ends = pair.map(({ax,az,bx,bz,yA,yB})=>{
    const a=new V(ax,yA,az), b=new V(bx,yB,bz);
    return az < bz ? [a,b] : [b,a];
  });
  const edge = (i) => {
    const p=ends[0][i], q=ends[1][i];
    return new V((p.x+q.x)/2,Math.max(p.y,q.y)+.20,(p.z+q.z)/2);
  };
  const a=edge(0), b=edge(1), axis=b.clone().sub(a);
  const side=new V(-axis.z,0,axis.x).normalize();
  const up=new V().crossVectors(side,axis).normalize();
  const rot=new T.Matrix4().makeBasis(axis.normalize(),up,side);
  function slab(material,offset,h,w,thickness,t=.5,length=a.distanceTo(b)) {
    const pos=a.clone().lerp(b,t).addScaledVector(side,offset).addScaledVector(up,h);
    box(baked,material,pos.x,pos.y,pos.z,length,thickness,w).quaternion.setFromRotationMatrix(rot);
  }
  slab(road,0,0,21.4,.12);
  slab(kerb,0,.29,.58,.55);
  for(const sign of [-1,1]) {
    slab(kerb,10.24*sign,.21,.84,.38);
    slab(trim,9.58*sign,.089,.15,.048);
    for(let i=0;i<14;i++)slab(trim,4.96*sign,.09,.18,.055,(i+.5)/14,3.5);
  }
  for (const t of [.23,.5,.77]) {
    const pt=a.clone().lerp(b,t);
    const base=water-1, top=pt.y-.2;
    box(baked,bridgeStone,pt.x,(top+base)/2,pt.z,2.1,top-base,20,Math.atan2(-axis.z,axis.x));
  }
}

export function addRiverfront(W) {
  const root=new T.Group();root.name='riverfront';W.scene.add(root);
  const H0=W.H, water=W.waterLevel;
  // V3 terrain ends at x=895. Extend the last edge gently to an OSM-shaped
  // riverbank at x=1235; the new elevations are illustrative, not survey data.
  const rings=DATA.water;
  const H=(x,z)=>{
    if(x<=895)return H0(x,z);
    const wet= W.overWater(x,z), d=edgeDist(x,z,rings);
    const target=wet?water-2.2:mix(water+.25,water+7.0,smooth(0,60,d));
    return mix(H0(895,z),target,smooth(895,932,x));
  };
  W.H=H;
  const terrain=new T.PlaneGeometry(340,605,57,100);terrain.rotateX(-Math.PI/2);terrain.translate(1065,0,142.5);
  const at=terrain.attributes.position, colours=[], colour=new T.Color();
  for(let i=0;i<at.count;i++){
    const x=at.getX(i),z=at.getZ(i);at.setY(i,H(x,z)-.025);
    const d=edgeDist(x,z,rings);
    colour.setHex(d<20?0x607256:d<55?0x7b8270:0x8e8b80).multiplyScalar(1.0+Math.sin(x*.14+z*.17)*.035);colours.push(colour.r,colour.g,colour.b);
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colours,3));terrain.computeVertexNormals();
  const mesh=new T.Mesh(terrain,mat(0xffffff,{vertexColors:true,map:W.tex('grass_d.jpg'),emissive:0x2d382d,emissiveIntensity:.42}));
  const uv=terrain.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,at.getX(i)*.09,at.getZ(i)*.09);root.add(mesh);
  const baked=new T.Group();root.add(baked);
  dressCrossing(W.bridges,water,baked);
  const oldBuildings=new Set(W.data.F.buildings.map(b=>b.id));
  for(const [id,h,p] of DATA.buildings) {
    if(id===907626857 || oldBuildings.has(id))continue;
    const y=Math.min(...p.map(q=>H(...q)));
    if(partIds.includes(id)){
      museum(baked,p,y,h);cover(W.airColliders,p,y,h);
    }else{
      walls(baked,p,y-1,y+h,masses[id%masses.length]);cover(W.airColliders,p,y,h);
      for(let j=0;j<p.length;j++){
        const [x,z]=p[j], [bx,bz]=p[(j+1)%p.length],l=Math.hypot(x-bx,z-bz);
        if(l<8)continue;
        for(let row=3;row<h-1;row+=h>50?7:4){
          const a=new V(mix(x,bx,.08),y+row,mix(z,bz,.08)), b=new V(mix(x,bx,.92),y+row,mix(z,bz,.92));
          bar(baked,row%3===0?glass:panel,a,b,.45);
        }
      }
    }
  }
  for (const [,w,p] of DATA.paths) strip(root,p,w,(x,z)=>H(x,z)+.11,w<=3?walk:road);
  for(const [id,p] of DATA.bridges){
    const ww=id===186428858?10:id===902937989?4:11;
    const y=id===902937989?water+.65:water+(id===186428858?7:8.8);
    strip(root,p,ww,()=>y,id===186428858||id===902937989?bridgeStone:road);
    for(let k=1;k<p.length;k++){
      const [x,z]=p[k-1], [bx,bz]=p[k],l=Math.hypot(bx-x,bz-z), nx=-(bz-z)/l,nz=(bx-x)/l;
      const n=Math.max(1,Math.ceil(l/15));
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,px=mix(x,bx,t),pz=mix(z,bz,t);
        if(id!==902937989)box(baked,bridgeStone,px,(y+water-2)/2,pz,id===186428858?4:1.5,y-water+2,3);
      }
      for(const side of [-1,1]) bar(baked,id===186428858?bridgeStone:kerb,new V(x+nx*ww*.47*side,y+.55,z+nz*ww*.47*side),new V(bx+nx*ww*.47*side,y+.55,bz+nz*ww*.47*side),.38,.45);
      const q=[[x+nx*ww/2,z+nz*ww/2],[bx+nx*ww/2,bz+nz*ww/2],[bx-nx*ww/2,bz-nz*ww/2],[x-nx*ww/2,z-nz*ww/2]];
      cover(W.airColliders,q,y,id===902937989?0:1.1);
    }
  }
  // A warm, human-scale forecourt surrounds the mapped large architecture.
  // These plaza materials and planting are illustrative, not additional OSM features.
  const promenade=[[977,156],[1003,168],[1025,180],[1049,194],[1070,207],[1100,230]];
  strip(root,promenade,4,(x,z)=>H(x,z)+.15,walk);
  const plazas=[
    [[977,181],[1021,195],[1010,228],[969,215]],
    [[1025,211],[1077,227],[1097,263],[1040,244]],
  ];
  for(const p of plazas) {
    const g=new T.ShapeGeometry(new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z))));
    g.rotateX(-Math.PI/2);
    const a=g.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,H(a.getX(i),a.getZ(i))+.08);
    g.computeVertexNormals();root.add(new T.Mesh(g,walk));
  }
  const lamps=mat(0xf2c58f,{emissive:0xbf7535,emissiveIntensity:.8});
  for(let i=0;i<promenade.length;i++){
    const [x,z]=promenade[i]; const y=H(x,z);
    box(baked,panel,x,y+1.45,z,.13,2.9,.13);
    box(baked,lamps,x,y+2.94,z,.38,.18,.38);
    if(i%2===0){box(baked,bridgeStone,x+2,y+.35,z+.25,2.4,.7,.6,.29);box(baked,trim,x+2,y+.76,z+.25,2.5,.2,.76,.29);}
  }
  // Reuse the park's low-LOD gum model for a few planted groups, at two draws
  // each regardless of tree count, without loading new textures or meshes.
  const trees=[[955,136,1.08],[963,148,.9],[983,161,.76],[1005,178,.69],[1024,191,.85],[1045,203,.91],[1074,220,.8],[1085,226,1.0],[1100,246,.7],[1110,252,.8],[937,77,.85],[970,78,.75],[1016,101,.9],[1044,119,.82],[1067,129,.69]];
  const gums=W.gltfs.gum_med_lo?.scene;
  if(gums) gums.traverse(o=>{
    if(!o.isMesh)return;
    const m=W.trees.meshes[1][1][o.name.startsWith('leaves')?'leaves':'bark'].material;
    const inst=new T.InstancedMesh(o.geometry,m,trees.length), tr=new T.Object3D();
    trees.forEach(([x,z,s],i)=>{tr.position.set(x,H(x,z),z);tr.rotation.y=(i*1.73)%6.28;tr.scale.setScalar(s);tr.updateMatrix();inst.setMatrixAt(i,tr.matrix);});
    inst.computeBoundingSphere();root.add(inst);
  });
  flushStrips();
  mergeStatic(baked);
  // The map manifests carry the detailed river polygons already. No asset
  // request to OSM or the museum is needed at runtime.
  root.userData.data=DATA;   // the minimap draws the riverfront's river and buildings from this
  return root;
}
