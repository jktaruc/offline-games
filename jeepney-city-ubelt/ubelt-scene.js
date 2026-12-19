/* Original landmark meshes adapted from the earlier standalone University Belt preview. */
(() => {
const T=window.THREE,D=window.UBELT_MAP;
const [arch,main,feu,ue]=D.landmarks.map(a=>a[1]);
const len=Math.hypot(main[0]-arch[0],main[1]-arch[1]),nx=(main[0]-arch[0])/len,nz=(main[1]-arch[1])/len,ar=Math.atan2(-nx,-nz);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), hash=n=>((Math.sin(n*12.9898+49.1)*43758.5453)%1+1)%1;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const inRange=(p,m=0)=>p[0]>=D.bounds[0]-m&&p[0]<=D.bounds[1]+m&&p[1]>=D.bounds[2]-m&&p[1]<=D.bounds[3]+m;
function inside(x,z,ps){let c=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function geometryBatch(){
 const p=[],c=[];
 function add(g,m,tint){ const pos=g.getAttribute('position');const index=g.index;const v=new T.Vector3();const col=new T.Color(tint);for(let i=0,l=index?index.count:pos.count;i<l;i++) {
  v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(m);p.push(v.x,v.y,v.z);c.push(col.r,col.g,col.b);
 }}
 function build(parent,flat=false){
  if(!p.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();
  const mat=flat?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  parent.add(new T.Mesh(g,mat));
 }
 return {add,build};
}
function build(scene,W){ const boundary=[]; const canMove=(x,z)=>!W.onRoad(x,z);
 const world=geometryBatch(), surfaces=geometryBatch(), small=geometryBatch();
 const boxGeo=new T.BoxGeometry(1,1,1),coneGeo=new T.ConeGeometry(1,1,4),ballGeo=new T.IcosahedronGeometry(1,0),cycleGeo=new T.CylinderGeometry(.76,1,1,7);
 const o=new T.Object3D();
 function shape(g,x,y,z,w,h,d,color,rot=0,batch=world){o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,rot,0);o.updateMatrix();batch.add(g,o.matrix,color);}
 function box(x,y,z,w,h,d,c,r=0,b=world){shape(boxGeo,x,y,z,w,h,d,c,r,b);}
 function line(a,b,w,y,c,batch=surfaces){
  const d=dist(a,b);if(d<.05||d>520)return;
  box((a[0]+b[0])/2,y,(a[1]+b[1])/2,w,.022,d+.32,c,Math.atan2(b[0]-a[0],b[1]-a[1]),batch);
 }
 function meshShape(ps,y,c,batch=world,height=0){
  if(ps.length<3)return;
  const s=new T.Shape();s.moveTo(ps[0][0],-ps[0][1]);ps.slice(1).forEach(p=>s.lineTo(p[0],-p[1]));s.closePath();
  const g=height?new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:false,curveSegments:1}):new T.ShapeGeometry(s);
  const m=new T.Matrix4().makeRotationX(-Math.PI/2);m.setPosition(0,y,0);batch.add(g,m,c);g.dispose();
 }
 // Terrain, footpaths and paired roadway centre lines come from the clipped OSM extract.
 D.greens.forEach(ps=>meshShape(ps,-.084,'#648456',surfaces));
 line(arch,main,94,-.068,'#698957');line(arch,main,10,-.025,'#cabb9b');
 for(const [name,h,w,ps] of D.roads){
  const primary=h==='primary',ped=/footway|pedestrian|path/.test(h);const asphalt=ped?'#b9af98':primary?'#525d5a':'#626b67';
  for(let i=1;i<ps.length;i++){
   const a=ps[i-1],b=ps[i];if(!inRange(a,70)&&!inRange(b,70))continue;
   if(!ped)line(a,b,w+(primary?4.4:2),-.033,'#b1ad9c');
   line(a,b,w,primary?.019:ped?-.015:.006,asphalt);
   if(primary&&/España|Lerma/.test(name)){
    const d=dist(a,b);for(let j=4;j<d-2;j+=13){
     const u=j/d,v=Math.min(1,(j+4.1)/d);line([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v],.15,.047,'#e2d8b1');
    }
   }
  }
 }
 // Concrete jersey blocks: the wider foot and narrower cap make their road edge easy to read.
 for(const b of W.barriers){
  const r=Math.atan2(b.dx,b.dz);
  box(b.x,.16,b.z,b.width,.32,b.length,'#77786d',r,small);
  box(b.x,.43,b.z,.48,.37,b.length,'#beb9a0',r,small);
  box(b.x,.66,b.z,.31,.12,b.length,'#e0d1a1',r,small);
  for(const side of [-1,1])box(b.x+b.dz*.249*side,.52,b.z-b.dx*.249*side,.018,.13,.44,'#efb748',r,small);
 }
 const palette=['#b9aa90','#b8b0a2','#b39e85','#c3b69b','#a5a69b','#a88f78','#ac9f90','#c7b9a1','#a5aba1'];
 for(const [h,id,ps] of D.footprints){
  const x=ps.reduce((a,b)=>a+b[0],0)/ps.length,z=ps.reduce((a,b)=>a+b[1],0)/ps.length;
  if(dist([x,z],main)<62||dist([x,z],feu)<34||dist([x,z],arch)<14)continue;
  const seed=id;meshShape(ps,-.04,palette[seed%palette.length],world,h);
  boundary.push([Math.min(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[0])),Math.min(...ps.map(p=>p[1])),Math.max(...ps.map(p=>p[1])),ps]);
  if(dist([x,z],arch)<120||dist([x,z],feu)<122){
   let a,b,dd=0;
   for(let i=0;i<ps.length;i++){const j=(i+1)%ps.length,d=dist(ps[i],ps[j]); if(d>dd){a=ps[i];b=ps[j];dd=d;}}
   if(dd>5&&dd<47){
    const yy=Math.atan2(b[0]-a[0],b[1]-a[1]);const ux=(b[0]-a[0])/dd,uz=(b[1]-a[1])/dd;
    const count=clamp(Math.round(dd/4),2,10), floors=Math.min(4,Math.floor(h/3.3));
    for(let ii=1;ii<=count;ii++){const f=ii/(count+1);const qx=a[0]+(b[0]-a[0])*f,qz=a[1]+(b[1]-a[1])*f;
     for(let l=0;l<floors;l++)box(qx,2.0+l*3.1,qz,.31,1.13,1.36,l===0&&ii%3===0?'#776556':'#475a58',yy,small);
    }
    if(seed%4===0&&dd<30){const flip=inside((a[0]+b[0])/2+uz*.8,(a[1]+b[1])/2-ux*.8,ps)?-1:1;
     box((a[0]+b[0])/2+uz*flip*.7,3.65,(a[1]+b[1])/2-ux*flip*.7,1.55,.23,Math.min(dd*.58,11),seed%8===0?'#8a533f':'#617a70',yy,small);
    }
   }
  }
 }
 function local(p,r,x,z){return [p[0]+x*Math.cos(r)+z*Math.sin(r),p[1]-x*Math.sin(r)+z*Math.cos(r)];}
 function B(p,r,x,y,z,w,h,d,c,g=boxGeo){const q=local(p,r,x,z);shape(g,q[0],y,q[1],w,h,d,c,r,small);}
 function plaque(p,r,y,z,text,w,sheet='#594632',color='#f0d99d',x=0,h=w*.155){
  const cv=document.createElement('canvas');cv.width=768;cv.height=120;const ctx=cv.getContext('2d');ctx.fillStyle=sheet;ctx.fillRect(0,0,768,120);ctx.strokeStyle=color;ctx.lineWidth=4;ctx.strokeRect(7,7,754,106);
  ctx.font='700 43px Georgia';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,62,710);
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide,toneMapped:false}));const q=local(p,r,x,z);m.position.set(q[0],y,q[1]);m.rotation.y=r;scene.add(m);
 }
 const stone='#c2a67d', trim='#dec5a0', dark='#aa8e69';
 // A true open arch: the opening has no hidden wall and can be walked through.
 for(const side of [-1,1]){
  const x=side*4.5;B(arch,ar,x,.31,0,4.1,.62,3.2,dark);B(arch,ar,x,.85,0,3.72,.46,2.88,trim);
  B(arch,ar,x,3.6,0,3.45,5.25,2.48,stone);B(arch,ar,x,5.96,0,3.78,.39,2.74,trim);
  for(const d of [1,-1])for(const xoff of [-.79,.79]){
   B(arch,ar,x+xoff,3.34,d*1.37,.37,4.8,.36,trim,cycleGeo);B(arch,ar,x+xoff,1.13,d*1.37,.9,.28,.85,trim);B(arch,ar,x+xoff,5.6,d*1.37,.82,.26,.7,trim);
  }
  for(let i=0;i<7;i++)B(arch,ar,x,1.38+i*.57,1.252,3.35,.035,.035,dark);
  for(const d of [-1,1])B(arch,ar,side*5.98,6.9,d*.1,.54,1.5,.54,trim);
 }
 function archBand(lo,hi,cy,depth,z,col,seg0=0,seg1=Math.PI){
  const s=new T.Shape();const n=seg1-seg0<.4?2:24;
  s.moveTo(Math.cos(seg0)*hi,cy+Math.sin(seg0)*hi);for(let i=1;i<=n;i++){const a=seg0+(seg1-seg0)*i/n;s.lineTo(Math.cos(a)*hi,cy+Math.sin(a)*hi);}
  for(let i=n;i>=0;i--){const a=seg0+(seg1-seg0)*i/n;s.lineTo(Math.cos(a)*lo,cy+Math.sin(a)*lo);}s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false});const m=new T.Matrix4().makeRotationY(ar);const q=local(arch,ar,0,z-depth/2);m.setPosition(q[0],0,q[1]);small.add(g,m,col);g.dispose();
 }
 for(let i=0;i<13;i++)archBand(2.52,3.5,4.3,2.65,0,i%3===0?trim:stone,Math.PI*i/13+.004,Math.PI*(i+1)/13-.004);
 archBand(2.38,2.56,4.3,2.86,0,trim);
 const spandrel=new T.Shape();
 spandrel.moveTo(-5.94,5.89);spandrel.lineTo(-3.18,5.89);
 for(let i=0;i<=20;i++){const a=Math.PI-.48-(Math.PI-2*.48)*i/20;spandrel.lineTo(Math.cos(a)*3.43,4.3+Math.sin(a)*3.43);}
 spandrel.lineTo(3.18,5.89);spandrel.lineTo(5.94,5.89);spandrel.lineTo(5.94,8.09);spandrel.lineTo(-5.94,8.09);spandrel.closePath();
 {const g=new T.ExtrudeGeometry(spandrel,{depth:2.45,bevelEnabled:false});const m=new T.Matrix4().makeRotationY(ar);const p=local(arch,ar,0,-1.22);m.setPosition(p[0],0,p[1]);small.add(g,m,stone);g.dispose();}
B(arch,ar,0,8.16,0,12.8,.64,2.85,stone);
 B(arch,ar,0,8.59,0,13.25,.23,3.02,trim);B(arch,ar,0,8.89,0,12.85,.24,2.86,dark);B(arch,ar,0,9.23,0,5.48,.56,1.9,stone);
 B(arch,ar,0,9.68,0,3.74,.54,1.47,trim,coneGeo);B(arch,ar,0,10.15,0,.24,.78,.25,dark);B(arch,ar,0,10.34,0,.66,.15,.19,dark);
 plaque(arch,ar,8.16,1.45,'ARCH OF THE CENTURIES',6,'#776143','#f3dfb5',0,.48);
 // UST Main Building, with its long front, rooftop parapet and central tower.
 const ust='#d3c4a4', wcol='#526261',ustR=ar;
 B(main,ustR,0,.49,0,78,.98,31,'#aaa188');B(main,ustR,0,8.6,0,74,15.4,28,ust);B(main,ustR,0,16.65,0,76,1.05,29,'#d8c8a9');
 B(main,ustR,0,17.55,0,74,1.15,27,'#b9aa8e');
 for(const side of [-1,1]){
  B(main,ustR,side*28,10,13,16,18,5,'#ccbe9e');B(main,ustR,side*28,19.33,13,16.8,1.15,5.6,trim);
  for(let i=0;i<8;i++)for(let f=0;f<3;f++){
   const x=side*(7.3+i*3.9),z=Math.abs(x- side*28)<8?15.55:14.09;
   B(main,ustR,x,3.7+4.2*f,z,1.78,2.28,.18,wcol);B(main,ustR,x,2.54+4.2*f,z+.11,2.12,.18,.28,'#a5987f');
  }
  for(let i=0;i<10;i++)B(main,ustR,side*(5+i*3.3),18.53,14.13,1.23,.87,.7,'#cfc2a9');
 }
 B(main,ustR,0,12.2,13,13,22.4,7,'#d7c7a9');
 for(let i=-2;i<=2;i++)B(main,ustR,i*2.35,10.1,16.58,1.14,11.3,.25,'#a29379');
 B(main,ustR,0,25.6,6,11.6,15,13,'#cbb89c');B(main,ustR,0,32.8,6,13.1,.97,14,'#e0d1b5');
 B(main,ustR,0,35.5,6,9.5,4.5,10.5,'#c0ad91');B(main,ustR,0,39.5,6,6.4,7,7.2,'#54675e',coneGeo);
 B(main,ustR,0,44.4,6,.34,3.5,.34,'#685d50');B(main,ustR,0,45.55,6,1.55,.32,.3,'#685d50');
 plaque(main,ustR,28.4,12.58,'UST',3.7,'#e2d1ab','#655746',0,2.05);
 plaque(main,ustR,3.1,16.63,'UNIVERSITY OF SANTO TOMAS',11,'#665c46','#f0dcad',0,1.1);
 // FEU's Art Deco massing at the Lerma–Morayta corner.
 const fr=Math.atan2(-332-feu[0],464-feu[1]);
 B(feu,fr,0,.48,0,55.2,.96,32,'#b2a784');B(feu,fr,0,9.6,0,51.6,18.4,29,'#d1bf8e');
 B(feu,fr,0,16.2,14.8,50,2.4,2,'#d7cda9');
 for(let i=-9;i<=9;i++){B(feu,fr,i*2.55,9,15.1,.28,14.2,.48,'#e2cfa0');for(let f=0;f<4;f++)B(feu,fr,i*2.55+.72,3.1+3.43*f,14.78,1.02,1.48,.38,'#53625b');}
 B(feu,fr,0,13,15.5,10.7,25.8,4.05,'#dfca90');B(feu,fr,0,26,15.5,8.6,2.6,3.5,'#d4bf8a');
 B(feu,fr,0,28,15.5,6.6,1.5,2.9,'#d6c89d');B(feu,fr,0,4.1,17.59,4.5,6,.25,'#3d4e43');
 plaque(feu,fr,21,17.57,'FEU',7.7,'#3c5c4b','#f7df98',0,1.55);
 function tree(p,i,sz=1){ const [x,z]=p;shape(cycleGeo,x,2.15*sz,z,.28*sz,4.3*sz,.28*sz,'#6c5e46',0,small);
  const color=i%2?'#51784b':'#638050';shape(ballGeo,x,5.3*sz,z,2.45*sz,2.56*sz,2.3*sz,color,i,small);
  shape(ballGeo,x+.92*sz,4.55*sz,z+.6,1.78*sz,1.53*sz,1.8*sz,i%2?'#5a8051':'#708954',i*.38,small);
 }
 for(let i=0;i<13;i++)for(const side of [-1,1]){
  const d=12+i*15.4,x=arch[0]+nx*d+nz*side*(11+(i%3)*1.6),z=arch[1]+nz*d-nx*side*(11+(i%3)*1.6);
  tree([x,z],i,1.38+(i%5)*.13);
 }
 for(let i=0;i<12;i++){
  const p=local(arch,ar,i%2===0?-9.8:9.8,-8-i*5.1);B(p,ar,0,1.4,0,.12,2.8,.12,'#344c42');B(p,ar,0,2.88,0,.44,.23,.44,'#ddcc90');
 }
 for(let i=0;i<27;i++){
  const p=[feu[0]-63+hash(i+220)*132,feu[1]+32+hash(i+45)*83];
  if(canMove(...p)&&i%3===0)tree(p,i,.76+hash(i+1)*.35);
 }
 // Crosswalk aligned approximately to the España approach; location is illustrative.
 for(let i=-5;i<=5;i++){
  const p=local(arch,ar,i*.56,19);box(p[0],.053,p[1],.32,.016,5.9,'#e7dac0',ar,surfaces);
 }
 for(const [x,z,ang,nm] of [[18,26,ar,'ESPAÑA BLVD'],[-315,359,fr,'MORAYTA'],[-337,384,fr+.55,'LERMA ST']]){
  box(x,2.1,z,.11,4.2,.11,'#4c6258',ang,small);plaque([x,z],ang,3.62,.13,nm,4.3,'#316a5a','#fbf1d8',0,.65);
 }

 // LRT-2 is mapped as elevated subway/viaduct in OSM. Two deck levels follow the published rail polylines.
 for(const [points,level] of D.rail) {
  const y=level===2?11.35:8.8;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],length=dist(a,b);if(length<.35||(!inRange(a,45)&&!inRange(b,45)))continue;
   const angle=Math.atan2(b[0]-a[0],b[1]-a[1]), x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
   box(x,y,z,level===2?7.8:6.2,1.1,length+.35,'#b6ac99',angle);
   for(const side of [-1,1]){
    const p=local([x,z],angle,side*2.75,0);
    box(p[0],y+.72,p[1],.26,.5,length+.2,'#837d6e',angle);
    const r=local([x,z],angle,side*.78,0);box(r[0],y+.67,r[1],.11,.1,length+.2,'#6c726f',angle);
   }
   for(let j=14;j<length;j+=24){
    const t=j/length,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    // Keep supports clear of the training jeep lanes.
    if(!W.onRoad(...p)){box(p[0],(y-.5)/2,p[1],1.5,y-.5,1.5,'#a89c88',angle);W.camPoles.push({x:p[0],z:p[1],r:.85});}
   }
  }
 }
 // UE's street frontage is a simplified landmark silhouette, not a survey model.
 const ueR=.52;
 B(ue,ueR,0,9.3,0,50,18.6,22,'#ded5bf');B(ue,ueR,0,7.1,11.9,22,14.2,3,'#a84737');
 for(let i=-5;i<=5;i++)for(let k=0;k<4;k++)B(ue,ueR,i*4,3+k*3.9,11.18,1.4,1.55,.3,'#465c60');
 plaque(ue,ueR,9.4,13.5,'UNIVERSITY OF THE EAST',16,'#a0392f','#fff4ce',0,1.4);
 const ground=new T.Mesh(new T.PlaneGeometry(2300,2300),new T.MeshLambertMaterial({color:'#a5a58c'}));ground.rotation.x=-Math.PI/2;ground.position.set(-270,-.15,210);scene.add(ground);
 surfaces.build(scene);world.build(scene);small.build(scene);


}
window.UBeltRender={build};
})();
