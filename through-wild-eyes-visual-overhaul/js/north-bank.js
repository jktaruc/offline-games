// North of the river, only in the Powerhouse edition. Keep all elevations
// and solid geometry in world metres. No separate renderer or network data.
import {sceneryStem} from './park-solids.js?v=7f26312366';
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {gridSampler,random} from './ronin-vegetation/field.js?v=7f26312366';
import {mergeStatic} from './perf.js?v=7f26312366';
import {district} from './riverfront.js?v=7f26312366';
import data from './north-data.js?v=7f26312366';
import {createStadium} from './stadium.js?v=7f26312366';
import {createCathedralSquare} from './cathedral-square.js?v=7f26312366';
import {victoriaZ} from './north-edge.js?v=7f26312366';

function inside(x,z,poly) {
  let odd=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [a,b]=poly[i],[c,d]=poly[j];
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a)odd=!odd;
  }
  return odd;
}

// Keep the original collider ordering and therefore all recorded roof IDs.
// A short per-cell list avoids testing every roof rib on every motor tick.
export function indexRoofs(W, additions) {
  const grid=new Map(), key=(i,j)=>i*65536+j;
  for(const c of additions) {
    const x=c.poly.map(p=>p[0]), z=c.poly.map(p=>p[1]);
    W.airColliders.push({...c,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)});
  }
  for(const b of W.airColliders) {
    for(let i=Math.floor(b.x0/24);i<=Math.floor(b.x1/24);i++)
      for(let j=Math.floor(b.z0/24);j<=Math.floor(b.z1/24);j++) {
        const k=key(i,j);
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(b);
      }
  }
  W.roofAt=(x,z,y=Infinity)=>{
    const cell=grid.get(key(Math.floor(x/24),Math.floor(z/24)));
    let top=-Infinity;
    if(cell)for(const b of cell) {
      if(x<b.x0 || x>b.x1 || z<b.z0 || z>b.z1 || b.top<=top || y<b.bottom)continue;
      if(inside(x,z,b.poly))top=b.top;
    }
    return top;
  };
}

// Bake all streets, paving and street furniture into one vertex-colour batch.
// Only the lit elements need another material. Heights follow the park mesh.
function streets(H,deck,low,solids,extra) {
  const root=new T.Group(), plain=[], lit=[], colour=new T.Color(), rng=random(624);
  root.name='North bank · streets and roofs';
  function triangle(a,b,c,hex,light=false) {
    const batch=light?lit:plain;
    colour.setHex(hex);
    for(const p of [a,b,c])batch.push(...p,colour.r,colour.g,colour.b);
  }
  function quad(a,b,c,d,hex,light=false) {
    triangle(a,b,c,hex,light);triangle(c,d,a,hex,light);
  }
  function box(x,y,z,w,h,d,yaw,hex,light=false){
    const cs=Math.cos(yaw)*.5,sn=Math.sin(yaw)*.5;
    const pt=(i,j,k)=>[x+i*w*cs-k*d*sn,y+h*j*.5,z+i*w*sn+k*d*cs];
    const a=pt(-1,1,-1),b=pt(1,1,-1),c=pt(1,1,1),e=pt(-1,1,1);
    const f=pt(-1,-1,-1),g=pt(1,-1,-1),l=pt(1,-1,1),m=pt(-1,-1,1);
    // Parked cars, poles, roof parapets and service units retain their
    // orientation and height. Leave painted road and parking marks flat.
    if (h>.06) extra.push({poly:[a,b,c,e].map(([x,,z])=>[x,z]),bottom:f[1],top:a[1]});
    quad(a,b,c,e,hex,light);quad(f,g,b,a,hex,light);quad(g,l,c,b,hex,light);
    quad(l,m,e,c,hex,light);quad(m,f,a,e,hex,light);quad(m,l,g,f,hex,light);
  }
  const at=(x,z,y)=>[x,H(x,z)+y,z];
  function strip(p,w,dy,hex,offset=0,mark=false) {
    let prev;
    for(let i=1;i<p.length;i++){
      const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,len=Math.hypot(dx,dz);
      if(len<.04)continue;
      const count=Math.ceil(len/(low?5:3.6)), nx=-dz/len,nz=dx/len;
      for(let k=0;k<=count;k++){
        const edge=d=>at(x+dx*k/count+nx*(offset+d),z+dz*k/count+nz*(offset+d),dy);
        const a=edge(-w*.5),b=edge(w*.5);
        if(prev && (!mark || k%2))quad(prev[0],a,b,prev[1],hex);
        prev=[a,b];
      }
    }
  }
  const steel=0x464845, concrete=0xb9b3a3,white=0xe9e2c6, paving=0xaaa499;
  function lamp(x,z,h){
    const y=H(x,z);
    box(x,y+h*.5,z,.16,h,.16,0,steel);
    box(x,y+h,z,.68,.25,.43,0,0xffcf86,true);
  }
  // A stepped concrete skirt ties the raised stadium floor to uneven ground.
  const c=4/Math.sqrt(17),s=c*.25;
  function site(i,r,height){
    const a=i*Math.PI/40;
    const dx=(Math.cos(a)>=0?42:-42)+Math.cos(a)*r,dz=(Math.sin(a)>=0?68:-68)+Math.sin(a)*r;
    const x=466.6+c*dx-s*dz,z=-156.5+s*dx+c*dz;
    return [x,height??H(x,z)-.22,z];
  }
  for(let i=0;i<80;i++){
    const a=(r,y)=>site(i,r,y),b=(r,y)=>site(i+1,r,y);
    for(let k=0;k<4;k++){
      const y=deck-k*.22-.09, r=45.7+1.55*k;
      quad(a(r,y),b(r,y),b(r+1.55,y),a(r+1.55,y),k===0?concrete:0x9b9487);
      quad(a(r+1.55,y),b(r+1.55,y),b(r+1.55,y-.24),a(r+1.55,y-.24),0x716b66);
    }
    quad(a(51.9,deck-.96),b(51.9,deck-.96),b(58),a(58),0x867f74);
  }
  for(const [,p] of data.lots){
    const area=new T.Shape(p.map(([x,z])=>new T.Vector2(x,z)));
    const poly=area.getPoints();
    function surface(a,b,c) {
      const d=Math.max(a.distanceTo(b),b.distanceTo(c),a.distanceTo(c));
      if(d>(low?14:9)){
        const u=a.clone().lerp(b,.5),v=b.clone().lerp(c,.5),w=c.clone().lerp(a,.5);
        surface(a,u,w);surface(u,b,v);surface(w,v,c);surface(u,v,w);return;
      }
      triangle(at(a.x,a.y,.18),at(b.x,b.y,.18),at(c.x,c.y,.18),0x747579);
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(poly,[]))surface(poly[a],poly[b],poly[c]);
    for(let i=1;i<p.length;i++){
      const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,d=Math.hypot(dx,dz);
      if(d<14)continue;
      const yaw=Math.atan2(dz,dx)+Math.PI*.5;
      for(let j=3;j<d-3;j+=3.1) {
        for(const sign of [-1,1]){
          const X=x+(dx*j-dz*sign*3.7)/d, Z=z+(dz*j+dx*sign*3.7)/d;
          if(!inside(X,Z,p)||!inside(X-dz*sign*2.4/d,Z+dx*sign*2.4/d,p))continue;
          const y=H(X,Z);
          box(X,y+.25,Z,4.7,.06,.095,yaw,white);
          if(!low && rng()>.56){
            const xx=X+dx/d*1.5,zz=Z+dz/d*1.5;
            const body=[0x49515b,0xadafac,0xd9d4c6,0x663634,0x29394e][Math.floor(rng()*5)];
            box(xx,y+.81,zz,4.38,.9,1.86,yaw,body);
            box(xx,y+1.39,zz,2.63,.48,1.63,yaw,0x2c3741);
            box(xx,y+1.67,zz,2.28,.09,1.61,yaw,body);
          }
          break;
        }
      }
    }
  }
  for(const [,w,p] of data.paths)strip(p,w,.2,paving);
  for(const [,w,p] of data.roads) {
    strip(p,w,.29,0x53555a);
    if(w>6)strip(p,.14,.33,white,0,true);
  }
  const road=data.border;
  strip(road,20,.21,concrete);
  strip(road,16.8,.31,0x515259);
  strip(road,1.8,.37,0x878678);
  for(const side of [-1,1]){
    strip(road,.16,.41,white,1.05*side);
    strip(road,.15,.36,white,4.65*side,true);
    strip(road,.22,.38,white,8.18*side);
  }
  for(const x of [638,795,841,932,987,1071,1123]){
    const z=victoriaZ(x);
    for(let i=-8;i<=8;i++)box(x,H(x,z+i*.85)+.43,z+i*.85,3.25,.06,.39,.145,white);
  }
  // The paired rails through Church Street and the two platforms by the green.
  for(const [,,p] of data.tracks){
    strip(p,3.13,.43,0x918c80);
    for(const s of [-1,1])strip(p,.14,.48,0x424446,s*.72);
  }
  for(const [x,z] of [[944.1,-104.6],[953.7,-103.2]]){
    const r=.155,y=H(x,z);
    box(x,y+.48,z,2.9,.67,33,r,0xbeb7a7);
    for(let k=-14;k<16;k+=4)box(x-Math.sin(r)*k,y+2.25,z+Math.cos(r)*k,.16,3.2,.23,r,steel);
    box(x,y+3.92,z,2.98,.22,31,r,0x456c70);
    box(x,y+3.79,z,2.82,.1,30,r,0xffdfa3,true);
    for(let k=-11;k<=11;k+=11)box(x-Math.sin(r)*k,y+4.06,z+Math.cos(r)*k,2.45,.08,8.6,r,0x699496);
    solids.push({top:y+4.1,bottom:y+3.74,poly:[[-1.5,-16],[1.5,-16],[1.5,16],[-1.5,16]].map(([u,v])=>[x+u*.988-v*.154,z+v*.988+u*.154])});
  }
  for(let x=624;x<=1208;x+=29)lamp(x,victoriaZ(x)+8.8,6.6);
  for(let i=0;i<9;i++)lamp(597-i*5,-172+i*22,6.2);
  function roof(p,y,id){
    // Parapets follow the mapped outline, service enclosures stay inside.
    let cx=0,cz=0, bearing=0, longest=0;
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[u,v]=p[(i+1)%p.length],d=Math.hypot(x-u,z-v);
      cx+=x;cz+=z;
      if(d>longest){longest=d;bearing=Math.atan2(v-z,u-x);}
      if(d>1)box((x+u)*.5,y+.18,(z+v)*.5,d+.05,.45,.25,Math.atan2(v-z,u-x),concrete);
    }
    cx/=p.length;cz/=p.length;
    if(!inside(cx,cz,p)||longest<8)return;
    const historic=id===955273570 || (cx>600 && cx<760);
    if(historic){
      const w=Math.min(11,longest*.6),L=Math.min(19,longest*.8);
      const at=(u,h,v)=>[cx+Math.cos(bearing)*u-Math.sin(bearing)*v,y+h,cz+Math.sin(bearing)*u+Math.cos(bearing)*v];
      for(const sign of [-1,1]){
        const ridge=at(sign*L*.34,w*.26,0);
        triangle(at(sign*L*.5,0,-w*.5),at(sign*L*.5,0,w*.5),ridge,0x725b52);
        quad(at(-L*.5,0,sign*w*.5),at(L*.5,0,sign*w*.5),at(L*.34,w*.26,0),at(-L*.34,w*.26,0),0x8a6555);
      }
      solids.push({top:y+w*.26,poly:[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>{const [x,,z]=at(u*L*.38,0,v*w*.44);return [x,z];})});
    } else {
      box(cx,y+.55,cz,4,1.13,3.3,bearing,0x747677);
      if(!low)for(const k of [-1,1])box(cx+k*Math.cos(bearing),y+1.16,cz+k*Math.sin(bearing),1.44,.09,1.83,bearing,0x474d56);
    }
  }
  const lamps=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  function finish(){
    for(const batch of [plain,lit]){
      const g=new T.BufferGeometry(),v=new T.InterleavedBuffer(new Float32Array(batch),6);
      g.setAttribute('position',new T.InterleavedBufferAttribute(v,3,0));
      g.setAttribute('color',new T.InterleavedBufferAttribute(v,3,3));
      g.computeVertexNormals();g.computeBoundingSphere();
      root.add(new T.Mesh(g,batch===lit?lamps:new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})));
    }
  }
  return {root,roof,finish,update(t){lamps.color.setScalar(.25+t*1.7);}};
}

function verge(W,H,low){
  // Planted horizon along the far kerb. Reuse the existing native tree
  // atlas so the edge has the same dawn and dusk colouring as the park.
  const group=new T.Group(),rng=random(8302);
  const trees=[...data.trees];
  for(let x=619;x<1230;x+=low?8.2:6.4)trees.push([x,victoriaZ(x)-12-rng()*3]);
  // A second canopy line breaks up the join between the coarse park DEM
  // and the distant terrain. These silhouettes are outside the playable edge.
  for(let x=607;x<=1270;x+=low?10:6)trees.push([x,victoriaZ(x)-19-10*rng()]);
  for(let z=-204;z>=-548;z-=9)trees.push([622+rng()*7,z]);
  for(const [x,z] of [[607,-130],[614,-149],[644,-163],[677,-149],[700,-142],[721,-138],
    [721,-122],[690,-126],[665,-117],[664,-118],[692,-161],[725,-73],[711,-71],
    [699,-69],[692,-45],[683,-18],[754,-42],[766,-47],[765,-56],[778,-86],
    [704,-27],[749,-26],[793,-13],[750,-22],[682,-103],[788,-36],[751,-96],
    [551,-49],[557,-65],[563,-88],[563,-108],[567,-130],[560,-153],[555,-189],
    [588,-212],[568,-238],[554,-250],[539,-262],[546,-281],[426,-307],[359,-198],
    [336,-170],[328,-139],[426,-48],[450,-31],[492,-17],[510,-30],[936,-21]]) {
      if(!data.buildings.some(b=>inside(x,z,b[2])) && !inside(x,z,data.stadium))trees.push([x,z]);
  }
  for(let i=0;i<21;i++)trees.push([592-i*2.45,-187+i*9]);
  for(let i=0;i<15;i++)trees.push([372-i*3.4,-267+i*11]);
  const plane=new T.PlaneGeometry(1,1);plane.translate(0,.5,0);
  const cells=new T.InstancedBufferAttribute(new Float32Array(trees.length),1);
  plane.setAttribute('aCell',cells);
  const row=new T.InstancedMesh(plane,W.trees.imp.material,trees.length);
  const m=new T.Matrix4();
  trees.forEach(([x,z],i)=>{
    const t=i%3===1?2:1,k=W.trees.impSize[t],s=.49+.4*rng();
    const y=H(x,z);
    sceneryStem(W,x,y,z,t,s);
    row.setMatrixAt(i,m.makeScale(k.w*s,k.h*s,1).setPosition(x,y+k.bottom*s-.2,z));
    cells.setX(i,t);
    row.setColorAt(i,new T.Color().setScalar(.68+rng()*.25));
  });
  row.computeBoundingSphere();group.add(row);
  // Beyond the last kerb, blend a shallow, undulating treeline into the
  // same horizon colour as the sky. No buildings or playable ground beyond.
  const xyz=[],indices=[],tints=[];
  const layers=[0,7,14,25,42,72,120,200,385,760,1530];
  const ridge=[620,627,634,641,650];
  for(let x=660;x<=1390;x+=10)ridge.push(x);
  ridge.push(2100);
  for(let j=0;j<ridge.length;j++){
    const u=ridge[j],z=victoriaZ(u);
    for(let k=0;k<layers.length;k++){
      const v=z-layers[k]-10,d=Math.min(u-620,layers[k]);
      const edge=H(u,z);
      const height=d===0?edge-3:edge+2+Math.min(1,d/70)*(10+7*Math.sin(u*.024+v*.023))+rng()*(k>6?4:8);
      xyz.push(u,height,v);tints.push(Math.min(.99,.08+layers[k]/250),.24+rng()*.22);
      if(k&&j){
        const i=xyz.length/3-1, l=i-layers.length;
        indices.push(i-1,l-1,i,l,l-1,i);
      }
    }
  }
  const ridgeGeo=new T.BufferGeometry();
  ridgeGeo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  ridgeGeo.setAttribute('uv',new T.Float32BufferAttribute(tints,2));
  ridgeGeo.setIndex(indices);
  const ridgeMat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{haze:{value:W.scene.fog.color}},
    vertexShader:`varying vec2 tint;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        tint=vec2(mix(uv.x,1.,smoothstep(170.,980.,-v.z)),uv.y);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 tint;
      uniform vec3 haze;
      void main(){
        gl_FragColor=vec4(mix(haze*vec3(.53,.94,.66)*tint.y,haze,tint.x),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const backdrop=new T.Mesh(ridgeGeo,ridgeMat);backdrop.name='Victoria Road · distant haze';group.add(backdrop);
  return group;
}

export function addNorthBank(W) {
  const root=new T.Group(), roofs=new T.Group(), low=W.presetName==='low';
  root.name='North bank';W.scene.add(root);root.add(roofs);
  const terrain=W.H;
  const coarse=gridSampler(W.scene.getObjectByName('terrain-park').geometry);
  const H=(x,z)=>x>895?terrain(x,z):Math.max(terrain(x,z),coarse(x,z));
  const extra=W.extraSolids??=[];
  const arena=createStadium({H,low,extra}), grounds=createCathedralSquare({H,low,extra});
  const solids=[...arena.colliders,...grounds.colliders];
  const street=streets(H,arena.ground(466.6,-156.5),low,solids,extra);
  const city=district(W,root,roofs);
  for(const [id,h,p] of data.buildings) {
    const y=Math.min(...p.map(([x,z])=>H(x,z)));
    city.add(p,y,h,id);street.roof(p,y+h,id);
    solids.push({poly:p,top:y+h+.4});
  }
  city.finish();mergeStatic(roofs);street.finish();
  root.add(arena.group,grounds.group,street.root,verge(W,H,low));
  indexRoofs(W,solids);
  W.H=(x,z)=>arena.ground(x,z)??grounds.ground(x,z)??terrain(x,z);
  return {
    root,arena,grounds,
    update(night){arena.update(night);grounds.update(night);street.update(night);}
  };
}

// Optional airborne entry points for a phone link or a Sandbox start.
// They never change saved lighting preferences or either story's spawn.
export const outlooks={
  stadium:[347,61,135,466,-156,'The ring of lights'],
  cathedral:[714,-10,88,780,-140,'The sandstone spire'],
  square:[884,56,95,848,-96,'The green by the spire']
};
export function flyIn(g,place){
  const a=g.animal;
  if(!Object.prototype.hasOwnProperty.call(outlooks,place)||!['cockatoo','flyingfox'].includes(a.species.id))return false;
  const [x,z,y,tx,tz]=outlooks[place],yaw=Math.atan2(x-tx,z-tz);
  a.placeOnGround(x,z,yaw);
  a.pos.y=y;a.state='fly';a.speed=a.F.cruise;a.vy=0;
  a.flare=a.flip=a.roll=a.pitch=a.boost=0;a.approach=a.approachTarget=null;
  g.rig.set('third');g.rig.pos=null;g.rig.pitch=.46;g.rig.zoom=1.18;
  g.rig.overlook=6;
  return true;
}
