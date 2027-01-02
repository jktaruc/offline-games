// The riverfront (Phase 10): the map continues east past the park, down the river to the city: the riverbank, paths and
// bridges, the city's buildings and the big white-lattice museum on the river. Built at runtime from OpenStreetMap data
// (riverfront-data.js; © OpenStreetMap contributors, ODbL; source ways and projection in the README, "Riverfront"). The
// shared park files are not changed. Adapted from the River to the City preview (../through-wild-eyes-powerhouse/); the
// two games keep separate copies. Ground heights past the park's terrain, bridge decks, facade details and the planting
// are simplified, not a survey.
import {sceneryStem} from './park-solids.js?v=7f26312366';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import DATA from './riverfront-data.js?v=7f26312366';
import { mergeStatic } from './perf.js?v=7f26312366';

const { Vector3: V } = T;
const mat = (color, opts = {}) => new T.MeshStandardMaterial({color, roughness: .83, ...opts});
const trim = mat(0xe2dbce), panel = mat(0x8b8782), warm = mat(0xe1ba82, {emissive: 0x9c5e24, emissiveIntensity: .35});
const steel = mat(0xf5f1e7, {roughness: .53, emissive: 0xb5b8b8, emissiveIntensity: .23});
const bridgeStone = mat(0x927d65), road = mat(0x626261), walk = mat(0xc3b7a0,{emissive:0x352d21,emissiveIntensity:.7}), kerb = mat(0x9f9888);
const masses = [0xd3c9b5,0xbc9881,0x8c9e9f,0xcbbaa3,0x9cabb7];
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

// Project a sloping solid onto short horizontal prisms. Keep the underside
// open, especially over the river and under the stadium's roof supports.
export function solidBeam(solids,a,b,width,height,cap=0,step=.28,maxPieces=24) {
  const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2], len=Math.hypot(dx,dz);
  const ux=len>1e-6?dx/len:1, uz=len>1e-6?dz/len:0;
  const n=Math.max(1,Math.ceil(Math.min(maxPieces,Math.abs(dy)/step,len/.55)));
  const along=cap*ux, across=cap*uz, ox=-uz*width*.5, oz=ux*width*.5;
  for(let i=0;i<n;i++) {
    const x=a[0]+dx*i/n-along, z=a[2]+dz*i/n-across;
    const u=a[0]+dx*(i+1)/n+along, v=a[2]+dz*(i+1)/n+across;
    const y=a[1]+dy*i/n, end=a[1]+dy*(i+1)/n;
    solids.push({poly:[[x+ox,z+oz],[u+ox,v+oz],[u-ox,v-oz],[x-ox,z-oz]],
      bottom:Math.min(y,end)-height*.5,top:Math.max(y,end)+height*.5});
  }
}

// The park owns these decks and their balustrades but has no flight
// surfaces for them. Read the slope before their draw meshes are merged.
function bridgeSpans(decks,solids) {
  for(const {ax,az,bx,bz,yA,yB,w} of decks || []) {
    const len=Math.hypot(bx-ax,bz-az);
    if (!len) continue;
    solidBeam(solids,[ax,yA,az],[bx,yB,bz],w,.25,.015,.1);
    for(const sign of [-1,1]) {
      const x=sign*(az-bz)*w/(len*2), z=sign*(bx-ax)*w/(len*2);
      solidBeam(solids,[ax+x,yA+.55,az+z],[bx+x,yB+.55,bz+z],.06,1.1,.03,.1);
    }
  }
}

// Capture the finished transform before batching. This includes the museum
// lattice outside the glass, real piers, bridge kerbs, lamps and seats.
function solidBoxes(group,solids) {
  const axes=[new V(),new V(),new V()], a=new V(), b=new V();
  for(const mesh of group.children) {
    if(mesh.geometry!==unit)continue;
    mesh.updateMatrix();
    for(let i=0;i<3;i++)axes[i].setFromMatrixColumn(mesh.matrix,i);
    const major=axes.reduce((u,v)=>v.lengthSq()>u.lengthSq()?v:u);
    const len=Math.hypot(major.x,major.z);
    const ux=len>1e-6 ? major.x/len : 1, uz=len>1e-6 ? major.z/len : 0;
    let w=0,h=0,d=0;
    for(const v of axes) if(v!==major) {
      w+=Math.abs(v.z*ux-v.x*uz);
      h+=Math.abs(v.y);
      d+=Math.abs(v.x*ux+v.z*uz);
    }
    a.copy(mesh.position).addScaledVector(major,-.5);
    b.copy(mesh.position).addScaledVector(major,.5);
    // Braces against a solid facade only need a few sections. The long
    // street crossing, by contrast, needs close clearance under its deck.
    solidBeam(solids,a.toArray(),b.toArray(),w,h,d*.5,Math.min(.85,Math.max(.08,h)),major===axes[1]?4:24);
  }
}
// Build a single envelope batch. One quad per wall carries whole bays and
// floors, so window details cost no extra geometry, images or shadow draws.
export function district(W, root, baked) {
  const position=[], colour=[], uv=[], layout=[], index=[];
  function add(p,y,h,id) {
    const hall=partIds.includes(id), tall=h>39;
    const courses=Math.max(1,Math.round(h/(hall?4.6:3.55)));
    const finish=new T.Color(hall?0xccd6d6:masses[id%masses.length]);
    const backs=T.ShapeUtils.isClockWise(p.map(([x,z])=>new T.Vector2(x,z)));
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i], [a,b]=p[(i+1)%p.length];
      const width=Math.hypot(x-a,z-b);
      if(width<.01) continue;
      const bays=Math.max(1,Math.round(width/(hall?2.2:tall?2.75:3.6)));
      const k=position.length/3;
      position.push(x,y-1,z, a,y-1,b, a,y+h,b, x,y+h,z);
      uv.push(0,-courses/h, bays,-courses/h, bays,courses, 0,courses);
      const seed=(id%89)*.39+i;
      for(let j=0;j<4;j++){
        layout.push(hall?2:tall?1:0,seed);
        colour.push(finish.r,finish.g,finish.b);
      }
      if(backs)index.push(k,k+1,k+2,k,k+2,k+3);
      else index.push(k,k+2,k+1,k,k+3,k+2);
    }
    const roof=new T.ShapeGeometry(new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z))));
    roof.rotateX(-Math.PI/2);roof.translate(0,y+h,0);
    baked.add(new T.Mesh(roof,hall?trim:panel));
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setAttribute('layoutData',new T.Float32BufferAttribute(layout,2));
    geometry.setIndex(index);geometry.computeVertexNormals();
    const facade=mat(0xffffff,{vertexColors:true});
    facade.onBeforeCompile=shader=>{
      shader.uniforms.solar=W.atmo.sky.material.uniforms.sunPosition;
      shader.uniforms.hazeTint={value:W.scene.fog.color};
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nattribute vec2 layoutData; varying vec4 vBay;')
        .replace('#include <uv_vertex>','#include <uv_vertex>\nvBay=vec4(uv, layoutData);');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nuniform vec3 solar, hazeTint; varying vec4 vBay;')
        .replace('#include <opaque_fragment>',`
          // Reflect the sky gradient about the actual wall normal. Use the
          // sky sun, since the directional light doubles as a moon at night.
          vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float day=smoothstep(-.13,.22,solar.y);
          float gold=1.-smoothstep(.025,.25,abs(solar.y));
          float west=max(0.,dot(ray,solar));
          float hall=step(1.5,vBay.z);
          float tower=step(.5,vBay.z);
          vec2 fw=max(vec2(.001),fwidth(vBay.xy));
          vec2 pane=fract(vBay.xy);
          vec2 bay=floor(vBay.xy);
          float fade=1.-smoothstep(.22,.88,max(fw.x,fw.y));
          vec2 edge=min(pane,1.-pane);
          vec2 border=mix(vec2(.12,.15),vec2(.047,.082),tower)-hall*vec2(.021,.031);
          vec2 clearPane=smoothstep(border-.48*fw,border+.48*fw,edge);
          float glass=mix(.52+.23*tower+.10*hall,clearPane.x*clearPane.y,fade);
          float blind=fract(52.982*fract(dot(bay,vec2(.06711,.00584))+vBay.w));
          // Adjacent offices tend to share lights and blinds. Keep
          // high-rise interiors quieter than the gallery across the water.
          float suite=fract(47.16*fract(dot(floor(bay/vec2(3.,1.)),vec2(.031,.103))+vBay.w));
          // Retain a subdued average glow as individual window bays
          // fall below a pixel. This avoids dark blocks on a long approach.
          float lit=mix(.068,smoothstep(.72,.96,mix(suite,blind,.32)),fade);
          float shadeLine=mix(.86,.48,suite);
          float shadeDown=smoothstep(shadeLine-.08,shadeLine+.08,pane.y)*fade*tower*(1.-hall);
          float high=smoothstep(-.16,.31,ray.y+.025*fade*blind);
          vec3 zenith=mix(vec3(.014,.032,.058),vec3(.077,.20,.26),day);
          vec3 sky=mix(vec3(.009,.018,.027)+.015*day,zenith,high);
          float band=1.-smoothstep(.0,.22,abs(ray.y));
          sky+=band*(hazeTint*.105+vec3(.116,.044,.012)*gold*west*west);
          sky+=vec3(.36,.178,.061)*pow(west,68.)*gold;
          vec3 reflection=sky*mix(.84,.61+.2*blind+.15*pane.y,fade);
          reflection=mix(reflection,reflection*.68+.027*vec3(.74,.82,.85),shadeDown);
          // Reflected light cools the base of the frame beside the river.
          reflection+=hall*gold*vec3(.018,.033,.048)*(1.-high);
          float reveal=fade*(1.-smoothstep(.04,.28,pane.y));
          float interior=.015+.034*hall+lit*(.19+.14*hall)+.24*hall*reveal;
          vec3 light=vec3(.82,.39,.14)*interior*(.06+.94*(1.-day));
          // The museum lobby is softly lit beneath the deep white frame.
          light+=hall*vec3(.158,.081,.021)*(1.-smoothstep(.65,1.36,vBay.y))*(1.-.76*day);
          vec3 wall=outgoingLight+.028*diffuseColor.rgb;
          float shade=mix(1.,.68+.32*smoothstep(.0,.19,pane.y),fade);
          outgoingLight=mix(wall*shade,reflection+light,glass);
          outgoingLight*=.55+.45*smoothstep(-.2,1.12,vBay.y);
          #include <opaque_fragment>`);
    };
    const city=new T.Mesh(geometry,facade);city.name='River · glazing';root.add(city);
  }
  return {add,finish};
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
        bar(group,steel,pt(b,lo),pt(a,y),.55);
      }
    }
    // Recessed entrance, continuous transom and piers below the truss.
    bar(group,steel,pt(0,3.9,.45),pt(1,3.9,.45),.23,.96);
    bar(group,warm,pt(0,3.68,.48),pt(1,3.68,.48),.12);
    for(let i=0;i<=cols;i++) bar(group,steel,pt(i/cols,-.38),pt(i/cols,height),.78);
  }
}
// Stagger the joints of the sandy pavers and soften them as they fall
// below a pixel. Both the promenade and the plaza use this material.
walk.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec2 paving;')
    .replace('#include <uv_vertex>',`#include <uv_vertex>
      paving=mat2(.954,-.30,.30,.954)*position.xz/vec2(2.8,1.38);`);
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nvarying vec2 paving;')
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 foot=max(fwidth(paving),vec2(.001));
      vec2 tile=paving+vec2(.5*mod(floor(paving.y),2.),0.);
      vec2 border=abs(fract(tile+.5)-.5);
      float shade=fract(dot(floor(tile),vec2(.143,.517)));
      vec2 joint=max(vec2(0.),1.-border/foot)*min(vec2(1.),vec2(.018,.035)/foot);
      float detail=1.-smoothstep(.22,1.3,max(foot.x,foot.y));
      diffuseColor.rgb*=mix(1.,.82+.29*shade-.44*max(joint.x,joint.y),detail);`);
};

// Paint the lane markings directly onto asphalt. Integrating the edge
// across each pixel keeps the strokes stable at grazing angles.
const asphalt=mat(0x605f60);
asphalt.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 lane;')
    .replace('#include <uv_vertex>', '#include <uv_vertex>\nlane=uv;');
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 lane;')
    .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 meters=vec2(14.*lane.x,abs(lane.y-.5)*21.4);
      vec2 fw=max(fwidth(meters),vec2(.0001));
      float dash=1.-smoothstep(.25-.5*fw.x,.25+.5*fw.x,abs(fract(meters.x)-.5));
      vec2 d=abs(meters.yy-vec2(9.58,4.96));
      vec2 lines=clamp((.5*fw.y+vec2(.094,.10)-d)/fw.y,0.,min(1.,.20/fw.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.72,.57),max(lines.x,dash*lines.y));`);
};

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
  function slab(material,offset,h,w,thickness) {
    const pos=a.clone().lerp(b,.5).addScaledVector(side,offset).addScaledVector(up,h);
    box(baked,material,pos.x,pos.y,pos.z,a.distanceTo(b),thickness,w).quaternion.setFromRotationMatrix(rot);
  }
  slab(asphalt,0,0,21.4,.12);
  slab(kerb,0,.29,.58,.55);
  for(const sign of [-1,1]) slab(kerb,10.24*sign,.21,.84,.38);
  for (const t of [.23,.5,.77]) {
    const pt=a.clone().lerp(b,t);
    const base=water-1, top=pt.y-.2;
    box(baked,bridgeStone,pt.x,(top+base)/2,pt.z,2.1,top-base,20,Math.atan2(-axis.z,axis.x));
  }
}

// Beyond the playable boundary, continue behind the headland. The new
// shape shares every point of the surveyed end cap in reverse order.
// Its water uses exactly the park's lighting, ripples and shadow state.
// Only the visual terrain and reflection field see this extra reach.
function distantBend(W,root){
  const river=DATA.water.find(p=>p.some(([x])=>x>1300));
  const cap=river.filter(([x])=>x>1300);
  const turn=[
    [1400,382],[1416,398],[1427,422],[1429,445],[1425,460],
    [1414,481],[1392,501],[1385,510],[1391,513],[1417,493],
    [1435,472],[1446,450],[1449,423],[1444,402],[1434,382],[1415,358],
  ];
  const bend=[...cap.slice().reverse(),...turn];
  const shore=river.slice();
  shore.splice(shore.indexOf(cap[0])+1,cap.length-2,...turn);
  root.userData.displayRings=DATA.water.map(r=>r===river?shore:r);
  const geo=new T.ShapeGeometry(new T.Shape(bend.map(([x,z])=>new T.Vector2(x,-z))));
  geo.rotateX(-Math.PI/2);geo.translate(0,W.waterLevel,0);
  geo.attributes.uv.array.fill(0);
  const reach=new T.Mesh(geo,W.water.material);
  reach.name='River · distant bend';reach.receiveShadow=W.water.receiveShadow;
  root.add(reach);
  return shore;
}

// A ribbon of sandstone and rushes stitches the sampled ground to the
// surveyed water outline. Leave open gaps between patches along the paths.
// Screen out trees on the actual route, walkways, bridges and buildings.
function riverGarden(W,root,promenade,H){
  const {waterLevel:level,trees}=W;
  const points=[], colours=[], groves=[];
  const paths=[...DATA.paths,[0,4,promenade],...DATA.bridges.map(([id,p])=>[id,12,p])];
  const rings=DATA.buildings.filter(([id])=>id!==907626857).map(b=>b[2]);
  for(const p of W.data.F.paths || []){
    if(p.pts.some(([x])=>x>415))paths.push([p.id,p.w||2,p.pts]);
  }
  for(const b of W.data.F.buildings){
    if(b.pts?.some(([x])=>x>415))rings.push(b.pts);
  }
  let seed=397;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  function plant(x,z,s,t){
    // Keep the museum frontage open for its three-dimensional planted gums.
    if(x>966 && x<1033 && z>150 && z<232)return;
    if(W.overWater(x,z)||rings.some(p=>inside(x,z,p))||edgeDist(x,z,rings)<3.5*s)return;
    for(const [,w,p] of paths)for(let i=1;i<p.length;i++){
      const [a,b]=p[i-1], dx=p[i][0]-a,dz=p[i][1]-b;
      const k=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
      if((x-a-k*dx)**2+(z-b-k*dz)**2<(w/2+1.8)**2)return;
    }
    const y=H(x,z);
    if(y>level+.14)groves.push({x,y,z,s,t});
  }
  const stone=new T.Color(0x806e53), loam=new T.Color(0x514735);
  const widthAt=(x,z)=>2.45+.69*Math.sin(x*.89-z*.49)+.43*Math.cos(z*1.14);
  const reed=new T.Color(0x384023),sunTip=new T.Color(0xb8b46e);
  function vertex(x,y,z,c){
    points.push(x,y,z);colours.push(c.r,c.g,c.b);
  }
  for(const ring of root.userData.displayRings){
    for(let i=1;i<ring.length;i++){
      const [x,z]=ring[i-1],dx=ring[i][0]-x,dz=ring[i][1]-z;
      const length=Math.hypot(dx,dz);
      if(!length || x<490) continue;
      const nx=-dz/length,nz=dx/length;
      const count=Math.ceil(length/2.3);
      for(let j=0;j<count;j++){
        const u=j/count,a=x+dx*u,b=z+dz*u,c=a+dx/count,d=b+dz/count;
        // The park bank already reaches the water. Only bridge the seam
        // on the extension, tapering the outer lip into its terrain.
        const w=widthAt(a,b),v=widthAt(c,d);
        const slope=H(a+nx*w,b+nz*w);
        const shore=smooth(898,922,a);
        if(shore>0){
          const rise=mix(level-.3,Math.max(level+.11,slope-.03),shore);
          const end=mix(level-.3,Math.max(level+.11,H(c+nx*v,d+nz*v)-.03),smooth(898,922,c));
          vertex(a,level-.16,b,loam);vertex(c,level-.16,d,loam);vertex(a+nx*w,rise,b+nz*w,stone);
          vertex(c,level-.16,d,loam);vertex(c+nx*v,end,d+nz*v,stone);vertex(a+nx*w,rise,b+nz*w,stone);
        }
        const patch=.47+.34*Math.sin(a*.13+b*.17)+.25*Math.cos(b*.31-a*.12);
        if(random()<patch && slope>level-.28){
          const high=.53+random()*.98;
          for(let r=0;r<9;r++){
            const t=random()/count, off=.22+random()*w;
            const px=a+dx*t+nx*off,pz=b+dz*t+nz*off;
            const py=Math.max(level-.31,mix(level-.19,slope,off/w)-.13);
            vertex(px-.19,py,pz+.16,reed);vertex(px+.19,py,pz-.16,reed);
            vertex(px+random()-.5,py+high*(.48+random()),pz+random()-.5,sunTip);
          }
        }
        if(random()<patch*.37){
          const r=5+random()*9;
          plant(a+nx*r,b+nz*r,.47+random()*.55,random()<.65?1:3);
        }
        if(a>560 && random()<.17){
          const r=16+random()*52;
          plant(a+nx*r,b+nz*r,.65+random()*.75,random()<.5?0:2);
        }
      }
    }
  }
  // Dense crowns at the far bend overlap the end of the mapped reach.
  // They stand on the same high ground as the rest of the outer bank.
  for(let i=0;i<92;i++){
    const x=1360+random()*112,z=343+random()*176;
    plant(x,z,.74+random()*.83,i%3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geo.computeVertexNormals();
  const reeds=new T.Mesh(geo,mat(0xffffff,{vertexColors:true,side:T.DoubleSide,emissive:0x171b0e}));
  reeds.name='River · rushes';root.add(reeds);
  // The park already bakes and relights a crown atlas. Keep these separate
  // from the branch index, since they are scenery beyond the playable trees.
  if(trees?.imp && groves.length){
    const plane=new T.PlaneGeometry(1,1);plane.translate(0,.5,0);
    const cells=new T.InstancedBufferAttribute(new Float32Array(groves.length),1);
    plane.setAttribute('aCell',cells);
    const bank=new T.InstancedMesh(plane,trees.imp.material,groves.length);
    const m=new T.Matrix4();
    groves.forEach(({x,y,z,s,t},i)=>{
      sceneryStem(W,x,y,z,t,s);
      const size=trees.impSize[t];
      m.makeScale(size.w*s,size.h*s,1).setPosition(x,y+size.bottom*s-.22,z);
      bank.setMatrixAt(i,m);cells.setX(i,t);
      bank.setColorAt(i,new T.Color().setScalar(.7+.16*Math.sin(i*7.43)));
    });
    bank.name='River · gallery forest';bank.computeBoundingSphere();root.add(bank);
  }
  return groves;
}

export function addRiverfront(W) {
  const root=new T.Group();root.name='riverfront';W.scene.add(root);
  const solids=W.extraSolids??=[];
  bridgeSpans(W.bridges?.decks,solids);
  const H0=W.H, water=W.waterLevel;
  // V3 terrain ends at x=895. Extend the last edge gently to an OSM-shaped
  // riverbank at x=1235; the new elevations are illustrative, not survey data.
  // A bank affects height only within 60 m. The upstream polygons end
  // farther west than that, so skip their edges during the height queries.
  const rings=DATA.water.filter(ring=>ring.some(([x])=>x>=895-60));
  const eastHeight=(x,z,d)=>{
    const wet=W.overWater(x,z);
    const target=wet?water-2.2:mix(water+.25,water+7.0,smooth(0,60,d));
    return mix(H0(895,z),target,smooth(895,932,x));
  };
  const H=(x,z)=>x<=895?H0(x,z):eastHeight(x,z,edgeDist(x,z,rings));
  W.H=H;
  const promenade=[[977,156],[1003,168],[1025,180],[1049,194],[1070,207],[1100,230]];
  const shore=distantBend(W,root);
  const surface=(x,z,d)=>{
    if(x<1320)return d===undefined?H(x,z):eastHeight(x,z,d);
    if(inside(x,z,shore))return water-2.2;
    return mix(water+.25,water+7,smooth(0,60,d??edgeDist(x,z,[shore])));
  };
  const groves=riverGarden(W,root,promenade,surface);
  root.userData.groves=groves;
  // Continue the mesh east beyond the town with increasingly wide cells.
  // From the museum the river can now fade into the distant floodplain.
  const terrain=new T.PlaneGeometry(92,100,92,100);terrain.rotateX(-Math.PI/2);terrain.translate(46,0,50);
  const at=terrain.attributes.position, colours=[], colour=new T.Color();
  for(let i=0;i<at.count;i++){
    const u=at.getX(i),v=at.getZ(i);
    const x=u<=57 ? 895+u*(340/57) : 1235+(u-57)*8.75+9*Math.max(0,u-85)**2;
    const z=6.05*(v-8)-11*Math.max(0,8-v)**2+12*Math.max(0,v-94)**2;
    const d=edgeDist(x,z,[shore]);
    at.setXYZ(i,x,surface(x,z,d)-.025,z);
    const patch=.5+.24*Math.sin(x*.14+z*.17)+.26*Math.cos(x*.21-z*.046);
    colour.setRGB(.56+.25*patch,.67+.19*patch,.51+.13*patch);
    colour.multiplyScalar(.67+.33*smooth(0,22,d));
    for(const tree of groves){
      const r2=(x-tree.x)**2+(z-tree.z)**2;
      if(r2<100)colour.multiplyScalar(.54+.46*smooth(0,86,r2));
    }
    colours.push(colour.r,colour.g,colour.b);
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colours,3));terrain.computeVertexNormals();
  const mesh=new T.Mesh(terrain,mat(0xffffff,{vertexColors:true,map:W.tex('grass_d.jpg'),emissive:0x2d382d,emissiveIntensity:.42}));
  mesh.name='River · floodplain';
  const uv=terrain.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,at.getX(i)*.09,at.getZ(i)*.09);root.add(mesh);
  const baked=new T.Group();root.add(baked);
  dressCrossing(W.bridges,water,baked);
  const city=district(W,root,baked);
  const oldBuildings=new Set(W.data.F.buildings.map(b=>b.id));
  for(const [id,h,p] of DATA.buildings) {
    if(id===907626857 || oldBuildings.has(id))continue;
    const y=Math.min(...p.map(q=>H(...q)));
    city.add(p,y,h,id);
    if(partIds.includes(id)) museum(baked,p,y,h);
    cover(W.airColliders,p,y,h);
  }
  city.finish();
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
      const stone=id===186428858, yaw=Math.atan2(-(bz-z),bx-x);
      // Give each span a soffit and continuous parapet, including its
      // return at the bank. Keep the original collision surface at y.
      const thickness=id===902937989?.23:stone?1.14:.73;
      box(baked,stone?bridgeStone:panel,(x+bx)/2,y-thickness/2-.03,(z+bz)/2,l,thickness,ww,yaw);
      for(const side of [-1,1]){
        const px=(x+bx)/2+nx*ww*.47*side,pz=(z+bz)/2+nz*ww*.47*side;
        box(baked,stone?bridgeStone:kerb,px,y+.34,pz,l,.84,.36,yaw);
        box(baked,trim,px,y+.84,pz,l,.16,.45,yaw);
      }
      const q=[[x+nx*ww/2,z+nz*ww/2],[bx+nx*ww/2,bz+nz*ww/2],[bx-nx*ww/2,bz-nz*ww/2],[x-nx*ww/2,z-nz*ww/2]];
      // Keep the existing index for roof history. Rails and piers have
      // their own shapes, so a high span still has a navigable underside.
      cover(W.airColliders,q,y,0);
      W.airColliders[W.airColliders.length-1].bottom=y-thickness-.03;
    }
  }
  // A warm, human-scale forecourt surrounds the mapped large architecture.
  // These plaza materials and planting are illustrative, not additional OSM features.
  strip(root,promenade,4,(x,z)=>H(x,z)+.15,walk);
  const plazas=[
    [[976,156],[1033,184],[1022,226],[961,211]],
    [[1025,211],[1077,227],[1097,263],[1040,244]],
  ];
  for(const p of plazas) {
    // Follow the sloped bank between the path and the museum entrance.
    // A four-corner plane sinks below the crest in the middle of the plaza.
    const g=new T.PlaneGeometry(1,1,14,10);
    const a=g.attributes.position, uv=g.attributes.uv;
    for(let i=0;i<a.count;i++){
      const u=uv.getX(i),v=1-uv.getY(i);
      const x=mix(mix(p[0][0],p[1][0],u),mix(p[3][0],p[2][0],u),v);
      const z=mix(mix(p[0][1],p[1][1],u),mix(p[3][1],p[2][1],u),v);
      a.setXYZ(i,x,H(x,z)+.074,z);
    }
    g.computeVertexNormals();baked.add(new T.Mesh(g,walk));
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
  if(gums)for(const [x,z,s] of trees) {
    const y=H(x,z);
    groves.push({x,y,z,s,t:1});
    sceneryStem(W,x,y,z,1,s);
  }
  if(gums) gums.traverse(o=>{
    if(!o.isMesh)return;
    const m=W.trees.meshes[1][1][o.name.startsWith('leaves')?'leaves':'bark'].material;
    const inst=new T.InstancedMesh(o.geometry,m,trees.length), tr=new T.Object3D();
    trees.forEach(([x,z,s],i)=>{tr.position.set(x,H(x,z),z);tr.rotation.y=(i*1.73)%6.28;tr.scale.setScalar(s);tr.updateMatrix();inst.setMatrixAt(i,tr.matrix);});
    inst.computeBoundingSphere();root.add(inst);
  });
  flushStrips();
  solidBoxes(baked,solids);
  mergeStatic(baked);
  // The map manifests carry the detailed river polygons already. No asset
  // request to OSM or the museum is needed at runtime.
  root.userData.data=DATA;   // the minimap draws the riverfront's river and buildings from this
  return root;
}
