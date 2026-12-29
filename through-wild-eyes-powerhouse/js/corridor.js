import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import DATA, { routePoints } from './corridor-data.js?v=river1';
import { mergeStatic } from '../../through-wild-eyes-v3/js/perf.js?v=bd88f6d8a1';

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
export const RIVER_JOURNEY = {
  title: 'River to the City', id: 'jr_river_city', species: 'flyingfox', auto: true,
  blurb: 'Follow the river from the colony to the city. Steer to take over, or turn autopilot off.',
  h: g => g.clock.sunset - .14, scale: 0,
  setup(g) { g.placeAtStart(g.animal); const a = g.animal, [x,z] = routePoints[0]; a.yaw = Math.atan2(a.pos.x-x,a.pos.z-z); },
  route(g) { return routePoints.map(([x,z,h,caption])=>({kind:'air',p:new V(x,g.env.waterLevel+h,z),r:25,caption})); }
};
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
function strip(group,pts, width, yAt, material) {
  const vert=[],idx=[];
  for(let i=0;i<pts.length;i++){
    const [x,z]=pts[i], a=pts[Math.max(0,i-1)], b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,dz)||1;
    const ox=-dz/n*width/2,oz=dx/n*width/2;
    vert.push(x+ox,yAt(x+ox,z+oz),z+oz,x-ox,yAt(x-ox,z-oz),z-oz);
    if(i){const k=i*2;idx.push(k-2,k,k-1,k-1,k,k+1);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vert,3));g.setIndex(idx);g.computeVertexNormals();
  material.side=T.DoubleSide;group.add(new T.Mesh(g,material));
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
export function addCorridor(W) {
  const root=new T.Group();root.name='Riverfront corridor';W.scene.add(root);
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
  const mesh=new T.Mesh(terrain,mat(0xffffff,{vertexColors:true,map:W.tex('grass_d.jpg')}));
  const uv=terrain.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,at.getX(i)*.09,at.getZ(i)*.09);root.add(mesh);
  const baked=new T.Group();root.add(baked);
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
  mergeStatic(baked);
  // The map manifests carry the detailed river polygons already. No asset
  // request to OSM or the museum is needed at runtime.
  return root;
}
