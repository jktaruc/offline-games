/* Original landmark meshes adapted from the earlier standalone University Belt preview. */
(() => {
const T=window.THREE,D=window.UBELT_MAP;
const [arch,main,feu,ue]=D.landmarks.map(a=>a[1]);
const len=Math.hypot(main[0]-arch[0],main[1]-arch[1]),nx=(main[0]-arch[0])/len,nz=(main[1]-arch[1])/len,ar=Math.atan2(-nx,-nz);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), hash=n=>((Math.sin(n*12.9898+49.1)*43758.5453)%1+1)%1;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const inRange=(p,m=0)=>p[0]>=D.bounds[0]-m&&p[0]<=D.bounds[1]+m&&p[1]>=D.bounds[2]-m&&p[1]<=D.bounds[3]+m;
function inside(x,z,ps){let c=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function geometryBatch(name,tile){
 const chunks=new Map(),v=new T.Vector3(),tint=new T.Color();
 function add(g,m,color){
  const pos=g.getAttribute('position'), index=g.index;if(!pos.count)return;
  v.fromBufferAttribute(pos,index?index.getX(0):0).applyMatrix4(m);
  const key=Math.floor(v.x/tile)+':'+Math.floor(v.z/tile);
  let b=chunks.get(key);if(!b){b={p:[],c:[]};chunks.set(key,b);}
  tint.set(color);
  for(let i=0,l=index?index.count:pos.count;i<l;i++){
   v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(m);
   b.p.push(v.x,v.y,v.z);b.c.push(tint.r,tint.g,tint.b);
  }
 }
 function build(parent,flat=false){
  const mat=flat?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const [key,{p,c}] of chunks){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(c,3));
   g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.Mesh(g,mat);m.name='ubelt-'+name+'-'+key;m.matrixAutoUpdate=false;
   parent.add(m);
  }
  return mat;
 }
 return {add,build};
}
function build(scene,W){ const canMove=(x,z)=>!W.onRoad(x,z);
 const world=geometryBatch('world',220), surfaces=geometryBatch('surface',240), small=geometryBatch('detail',205);
 const boxGeo=new T.BoxGeometry(1,1,1),coneGeo=new T.ConeGeometry(1,1,4),ballGeo=new T.IcosahedronGeometry(1,0),cycleGeo=new T.CylinderGeometry(.76,1,1,7);
 // Visible front/top/end faces for inset facade trims; the wall hides the back and underside.
 const stripGeo=new T.BoxGeometry(1,1,1).toNonIndexed();
 const stripPos=stripGeo.attributes.position.array;
 const trimGeo=new T.BufferGeometry();
 trimGeo.setAttribute('position',new T.Float32BufferAttribute([...stripPos.slice(0,54),...stripPos.slice(72,90)],3));
 const flatGeo=new T.PlaneGeometry(1,1);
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
 for(const [name,h,w,ps,lanes,oneWay] of D.roads){
  const primary=h==='primary',ped=/footway|pedestrian|path/.test(h);const asphalt=ped?'#b9af98':primary?'#525d5a':'#626b67';
  for(let i=1;i<ps.length;i++){
   const a=ps[i-1],b=ps[i];if(!inRange(a,70)&&!inRange(b,70))continue;
   if(!ped){
    line(a,b,w+(primary?4.4:2),-.033,'#b1ad9c');
    if(primary||h==='secondary'){
     const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
     if(l>2)for(const k of [-1,1]){
      const o=(w/2+.19)*k, ox=-dz*o/l,oz=dx*o/l;
      line([a[0]+ox,a[1]+oz],[b[0]+ox,b[1]+oz],.15,.048,'#d3c3a5');
     }
    }
   }
   line(a,b,w,primary?.019:ped?-.015:.006,asphalt);
   if(primary&&/España|Lerma|Legarda|Recto/.test(name)){
    const d=dist(a,b);for(let j=4;j<d-2;j+=13){
     const u=j/d,v=Math.min(1,(j+4.1)/d);line([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v],.15,.047,'#e2d8b1');
    }
   }
  }
 }
 // A small carriageway seam infill at the Lerma fork; the median remains solid.
 if(window.UBeltTurns){
  const [x,z,r]=window.UBeltTurns.seam;
  meshShape(Array.from({length:24},(_,i)=>[x+r*Math.cos(i*Math.PI/12),z+r*Math.sin(i*Math.PI/12)]),.013,'#626b67',surfaces);
 }
 // Concrete jersey blocks: the wider foot and narrower cap make their road edge easy to read.
 for(const b of W.barriers){
  const r=Math.atan2(b.dx,b.dz);
  box(b.x,.16,b.z,b.width,.32,b.length,'#77786d',r,small);
  box(b.x,.43,b.z,.48,.37,b.length,'#beb9a0',r,small);
  box(b.x,.66,b.z,.31,.12,b.length,'#e0d1a1',r,small);
  for(const side of [-1,1])box(b.x+b.dz*.249*side,.52,b.z-b.dx*.249*side,.018,.13,.44,'#efb748',r,small);
 }
 // Model the visible shopfronts and rooflines, with a hard district-wide budget.
 const curbRoads=D.roads.filter(([n,h])=>/primary|secondary|tertiary/.test(h)).flatMap(([n,h,w,ps])=>
  ps.slice(1).map((b,i)=>[ps[i],b,w/2]));
 const streetGap=(x,z)=>{
  let d=Infinity;
  for(const [a,b,w] of curbRoads){
   const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz;if(l2<.002)continue;
   const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l2,0,1);
   d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)-w);
  }
  return d;
 };
 let streetFronts=0, streetGlass=0;
 const focuses=[arch,[-141,199],[-268,302],[-341,441],[-366,552],[-395,685],[105,-9],[201,101],[-85,365]];
 const detailOrder = D.footprints.map(f=>{
  const ps=f[2], x=ps.reduce((a,p)=>a+p[0],0)/ps.length,z=ps.reduce((a,p)=>a+p[1],0)/ps.length;
  return {f,x,z,priority:Math.min(...focuses.map(p=>Math.hypot(p[0]-x,p[1]-z)))};
 }).sort((a,b)=>a.priority-b.priority);
 // Marked-only OpenStreetMap crossings, oriented from the nearest mapped carriageway.
 const crossRoads=D.roads.filter(([n,h])=>/primary|secondary|tertiary|residential/.test(h))
  .flatMap(([n,h,w,p])=>p.slice(1).map((b,i)=>[p[i],b,w]));
 for(const [x,z] of (D.crossings||[])){
  let best=null;
  for(const [a,b,w] of crossRoads){
   const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;if(l<1)continue;
   const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1);
   const d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
   if(d>4.0||best&&d>=best.d)continue;
   best={d,w,r:Math.atan2(dx,dz),x:a[0]+dx*t,z:a[1]+dz*t};
  }
  if(best)for(let i=-Math.floor(best.w*.62);i<=Math.floor(best.w*.62);i++){
   const p=local([best.x,best.z],best.r,i*.69,0);
   box(p[0],.083,p[1],.33,.015,2.62,'#e0d8bc',best.r,surfaces);
  }
 }
 const palette=['#b9aa90','#b8b0a2','#b39e85','#c3b69b','#a5a69b','#a88f78','#ac9f90','#c7b9a1','#a5aba1'];
 const shopLights=geometryBatch('shop-lamps',205);
 const storefrontKinds=[
  ['SARI-SARI','#934b40','grille'],['TAPSILOG · TURO-TURO','#736e3f','dine'],
  ['PANADERYA','#8e5845','bread'],['XEROX · PRINT','#465878','print'],
  ['SCHOOL SUPPLIES','#81513c','shelf'],['COMPUTER SHOP','#436775','tint'],
  ['DORMITORY','#6e6376','grille'],['LABADA','#456e77','laundry'],
  ['BARBERO','#88585c','barber'],['TUBIG REFILLING','#436e69','water'],
  ['VULCANIZING','#66574e','tyre'],['BOTIKA','#636b50','shelf'],
  ['TITA NENA’S · SILOG','#a65b39','dine']
 ];
 let localFronts=0;
 // The storefront names share one small offline atlas and one draw call.
 const shopAtlas=document.createElement('canvas');shopAtlas.width=512;shopAtlas.height=512;
 const pen=shopAtlas.getContext('2d'),shopPos=[],shopUV=[];
 for(const [i,[name,color]] of storefrontKinds.entries()){
  const x=i%2*256,y=Math.floor(i/2)*64;
  pen.fillStyle=color;pen.fillRect(x,y,256,64);
  pen.strokeStyle='#eddbb3';pen.strokeRect(x+5,y+5,246,54);
  pen.fillStyle='#fff0c9';pen.font='bold 26px sans-serif';
  pen.textAlign='center';pen.textBaseline='middle';pen.fillText(name,x+128,y+33,236);
 }
 function storefrontSign(p,r,dx,w,index){
  const x=index%2*256,y=Math.floor(index/2)*64;
  for(const [u,v] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]]){
   const a=local(p,r,dx+w*(u-.5),.201);
   shopPos.push(a[0],2.43+.35*(v-.5),a[1]);
   shopUV.push((x+1+254*u)/512,1-(y+63-62*v)/512);
  }
 }
 function localShop(p,r,dx,bay,gap,index){
  const [,c,kind]=storefrontKinds[index];
  const width=Math.min(2.38,bay*.88),b=(x,y,z,w,h,d,col,g)=>B(p,r,dx+x,y,z,w,h,d,col,g);
  b(0,1.19,.062,width,2.30,.13,'#394743');
  b(0,2.42,.09,width+.13,.43,.19,c);
  storefrontSign(p,r,dx,width,index);
  const awning=Math.min(.8,Math.max(.24,gap-1.45));
  const lamp=local(p,r,dx,.21+awning*.34);
  box(lamp[0],2.105,lamp[1],width*.68,.030,.044,'#f7d480',r,shopLights);
  for(let i=0;i<9;i++)b((i-4)*width/9,2.155+(i%2)*.017,.14+awning*.5,width/9,.045,awning,i%2?'#d1ba8f':c);
  b(-width*.46,1.13,.151,.054,2.18,.067,'#a49b82');
  b(width*.46,1.13,.151,.054,2.18,.067,'#a49b82');
  if(kind==='dine'||kind==='bread'||kind==='shelf'||kind==='water'){
   b(0,.81,.174,width*.89,.10,.28,'#c3b494');b(0,1.46,.136,width*.75,.053,.11,'#897d66');
   for(let i=0;i<5;i++){
    const x=(i-2)*width*.15;
    if(kind==='dine'||kind==='bread')b(x,.914,.21,width*.115,.11,.159,kind==='bread'?'#d7a259':'#c1bb9b',kind==='bread'?ballGeo:cycleGeo);
    else b(x,.998,.21,width*.102,.277,.126,kind==='water'?'#84b6c2':['#b55d40','#839460','#d3ab61'][i%3],cycleGeo);
   }
   if(kind==='dine'){
    b(width*.35,1.51,.235,width*.24,.43,.015,'#d5bc80');
    for(let i=0;i<3;i++)b(width*.35,1.44+i*.069,.247,width*.16,.015,.012,'#8e694b');
    if(gap>3.5){
     b(-width*.33,.45,.57,.29,.061,.28,'#a14e43');b(-width*.33,.65,.49,.29,.36,.049,'#a14e43');
     for(const s of [-1,1])for(const z of [.48,.67])b(-width*.33+s*.107,.218,z,.027,.43,.028,'#a14e43');
    }
   }
  }else if(kind==='grille'){
   for(let i=0;i<7;i++)b((i-3)*width*.119,1.22,.17,.027,1.91,.033,'#a9a18b');
   for(const y of [.41,1.13,1.92])b(0,y,.17,width*.82,.038,.04,'#a9a18b');
  }else if(kind==='barber'){
   b(width*.34,1.46,.24,.111,.55,.12,'#dfd7be',cycleGeo);
   for(let i=0;i<5;i++)b(width*.34,1.24+i*.105,.24,.119,.049,.126,i%2?'#406e94':'#b4514d',cycleGeo);
  }else if(kind==='tyre'){
   const tyre=new T.TorusGeometry(.22,.086,6,12);
   b(-width*.3,.353,.23,1,1,1,'#3c3b39',tyre);
   b(width*.3,.32,.24,.86,.86,.86,'#494641',tyre);
   tyre.dispose();
  }else if(kind==='laundry'){
   for(const x of [-width*.22,width*.22]){
    b(x,.68,.104,.46,.54,.16,'#c4c9c5');b(x,.684,.195,.28,.30,1,'#70888c',flatGeo);
   }
  }else{
   b(0,1.13,.162,width*.64,1.2,1,kind==='tint'?'#57757b':'#748f87',flatGeo);
   b(0,1.13,.176,.053,1.21,.038,'#b3aa98');
   if(kind==='print')b(-width*.33,1.37,.20,.24,.36,.014,'#d3c8ab');
  }
  b(width*.48,1.51,.183,.107,.14,.084,'#bebfb1',cycleGeo);
 }
 for(const {f:[h,id,ps],x,z,priority} of detailOrder){
  if(dist([x,z],main)<53||dist([x,z],arch)<13)continue;
  const seed=id;meshShape(ps,-.04,palette[seed%palette.length],world,h);
  if(priority>180||ps.length>28||streetFronts>=105&&streetGlass>=70)continue;
  let front=null;
  for(let i=0;i<ps.length;i++){
   const a=ps[i],b=ps[(i+1)%ps.length],d=dist(a,b);if(d<4||d>46)continue;
   const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,gap=streetGap(mx,mz);
   if(gap<-.25||gap>12||front&&gap>front.gap)continue;
   const nx=(b[1]-a[1])/d,nz=-(b[0]-a[0])/d;
   const flip=inside(mx+nx*.32,mz+nz*.32,ps)?-1:1;
   front={mx,mz,d,gap,r:Math.atan2(nx*flip,nz*flip)};
  }
  if(!front)continue;
  const {mx,mz,r,d,gap}=front, pt=[mx,mz];
  if(h>=21||streetFronts>=105){
   if(streetGlass++>=70)continue;
   for(let i=0;i<Math.min(18,Math.floor((h-1.3)/3.25));i++){
    const y=2.36+i*3.25, wid=d*.83;
    B(pt,r,0,y,.034,wid,1.23,1,id%3===0?'#435753':'#596a63',flatGeo);
    B(pt,r,0,y-.72,.11,wid+.16,.14,.25,'#aea48f',trimGeo);
    for(let j=1;j<Math.min(12,Math.floor(d/2.6));j++){
     const cols=Math.min(12,Math.floor(d/2.6));
     B(pt,r,wid*(j/cols-.5),y,.058,.10,1.23,1,'#a8a695',flatGeo);
    }
   }
   B(pt,r,0,h-.28,.1,d*.96,.37,.25,'#c0b19a',trimGeo);
   continue;
  }
  streetFronts++;
  const floors=clamp(Math.floor((h-.4)/3),1,5);
  const bays=clamp(Math.floor(d/3.55),1,6), bay=d/(bays+1), shop=gap>1.05&&id%3!==0&&h<19;
  B(pt,r,0,.23,.04,d*.97,.42,.18,'#928676');
  B(pt,r,0,h-.13,.035,d*.98,.36,.28,'#b5aa91');
  for(let i=0;i<bays;i++){
   const dx=bay*(i-(bays-1)/2);
   for(let f=0;f<floors;f++){
    const fy=1.64+f*2.95;if(fy+1.1>h-.25)continue;
    if(f===0&&shop&&i===Math.floor(bays/2)&&gap>1.8&&bay>=1.52&&priority<105&&localFronts<26){
      localShop(pt,r,dx,bay,gap,localFronts++%storefrontKinds.length);
    }else if(f===0&&shop){
      B(pt,r,dx,1.26,.085,Math.min(2.25,bay*.81),2.34,.13,id%4===1?'#74796d':'#354a47');
      B(pt,r,dx,.26,.22,Math.min(2.44,bay*.9),.24,.35,'#b2a48e');
      B(pt,r,dx,2.78,.38,Math.min(2.54,bay*.93),.20,.8,['#90553f','#51706e','#6f7350','#69697c'][id%4]);
      if(i===0&&priority<32&&gap>3&&id%3===1){
       plaque(pt,r,2.98,.22,id%2?'KARINDERYA':'SARI-SARI STORE',Math.min(5,d*.8),'#754734','#f8e0a6',dx,.42);
      }
      if(id%4===1)for(let k=0;k<5;k++)B(pt,r,dx,.57+k*.37,.16,Math.min(2.25,bay*.81),.037,.028,'#4d5751');
      else B(pt,r,dx,1.28,.17,.065,2.23,.055,'#aaae99');
    } else slot(pt,r,dx,fy,.012,Math.min(1.48,bay*.7),1.45,'#c0b299',i+f+id);
    if(f===1&&id%3===0&&gap>1)B(pt,r,dx+bay*.34,fy-.58,.3,.49,.35,.5,'#a19e87');
   }
  }
  if(h>8&&id%4===0&&inside(x,z,ps)){
   B([x,z],r,0,h+.24,0,1.15,.62,1.15,'#a79c84');
   B([x,z],r,0,h+.98,0,1.03,1.24,1.03,'#495c53',cycleGeo);
  }
 }

 if(shopPos.length){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(shopPos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(shopUV,2));
  const tex=new T.CanvasTexture(shopAtlas);tex.colorSpace=T.SRGBColorSpace;
  scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,toneMapped:false})));
 }
 function local(p,r,x,z){return [p[0]+x*Math.cos(r)+z*Math.sin(r),p[1]-x*Math.sin(r)+z*Math.cos(r)];}
 function B(p,r,x,y,z,w,h,d,c,g=boxGeo){const q=local(p,r,x,z);shape(g,q[0],y,q[1],w,h,d,c,r,small);}
 // Dark inner panel, bright jambs and a shadowed lintel read as recessed without cutting the hull.
 function slot(p,r,x,y,z,w,h,trim,seed=0){
  B(p,r,x,y,z+.085,w,h,1,'#343e3b',flatGeo);
  B(p,r,x,y+.02,z+.106,w*.79,h*.77,1,['#566962','#3a524f','#68776b','#3e4844'][seed%4],flatGeo);
  B(p,r,x,y+h*.49,z+.09,w+.21,.118,.18,trim,trimGeo);
  B(p,r,x,y-h*.49,z+.145,w+.23,.14,.35,trim,trimGeo);
  B(p,r,x,y,z+.128,.052,h*.78,1,'#bab6a2',flatGeo);
 }
 function plaque(p,r,y,z,text,w,sheet='#594632',color='#f0d99d',x=0,h=w*.155,parent=scene){
  const cv=document.createElement('canvas');cv.width=768;cv.height=120;const ctx=cv.getContext('2d');ctx.fillStyle=sheet;ctx.fillRect(0,0,768,120);ctx.strokeStyle=color;ctx.lineWidth=4;ctx.strokeRect(7,7,754,106);
  ctx.font='700 43px Georgia';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,62,710);
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide,toneMapped:false}));const q=local(p,r,x,z);m.position.set(q[0],y,q[1]);m.rotation.y=r;parent.add(m);
 }

 // Fictional food stalls scoped to sampled, drive-clear sidewalk pockets.
 const wheelGeo=new T.CylinderGeometry(.28,.28,.093,12).rotateZ(Math.PI/2);
 const wheelHub=new T.CylinderGeometry(.087,.087,.11,8).rotateZ(Math.PI/2);
 const parasol=new T.ConeGeometry(1,1,8);
 const stallMeshes=[];
 for(const q of W.streetLife?.places||[]){
  const p=[q.x,q.z],r=q.face,[c,awn,food]=q.colors;
  if(q.food==='TAHO')continue; // Shoulder yoke and two aluminum pails travel with the vendor.
  const stall=new T.Group(), tile=geometryBatch('food-stall',4000);
  const b=(x,y,z,w,h,d,col,g=boxGeo)=>{
   const pt=local(p,r,x,z);shape(g,pt[0],y,pt[1],w,h,d,col,r,tile);
  };
  const sign=(name,y,z,w=1.65)=>plaque(p,r,y,z,name,w,c,'#fff1cf',0,.24,stall);
  const place=()=>{tile.build(stall);scene.add(stall);stallMeshes.push({stall,q});};
  const wheel=(x,z,y=.29,scale=1)=>{
   b(x,y,z,scale,scale,scale,'#33363a',wheelGeo);
   b(x,y,z,scale,scale,scale,'#c7c6b6',wheelHub);
  };
  const fryer=/BALL|KWEK/.test(q.food), ice=q.food==='SORBETES', fruit=q.food==='PRUTAS';
  if(q.food==='SAMPAGUITA'){
   b(0,.50,0,1.03,.14,.61,'#a5864e');
   for(const x of [-.42,.42])for(const z of [-.21,.21])b(x,.25,z,.06,.5,.06,'#786c54');
   b(0,.99,-.14,.04,1,.04,'#79694d');b(0,1.48,-.14,.95,.039,.038,'#8e7b58');
   for(let j=0;j<5;j++)for(let k=0;k<5;k++)
    b((j-2)*.166+Math.abs(k-2)*.022,1.45-k*.085,-.12,.062,.075,.064,k%4===0?'#cfd6a3':food,ballGeo);
   place();continue;
  }
  if(q.food==='BALUT'){
   b(0,.26,0,.46,.52,.42,'#724e3a');b(0,.61,0,.68,.45,.65,c,cycleGeo);
   for(let i=0;i<5;i++)b(0,.427+i*.083,0,.70,.022,.67,awn,cycleGeo);
   b(0,.855,0,.70,.061,.67,'#afa18a',cycleGeo);
   for(let i=0;i<5;i++)b((i-2)*.103,.906,.05,.082,.103,.084,food,ballGeo);
   b(.28,1.17,-.16,.033,.62,.033,'#53473d');b(.28,1.46,-.16,.17,.18,.17,'#e8be75');
   sign('BALUT',.63,.35,.53);place();continue;
  }
  if(ice){
   b(0,.66,-.01,1.44,.68,.66,c);b(0,.54,.343,1.32,.081,.035,'#efb33e');
   b(0,.91,.343,1.33,.07,.035,'#6a93a7');
   b(0,1.015,0,1.54,.085,.73,'#e9cf94');
   for(const x of [-.46,0,.46]){
    b(x,1.075,0,.29,.07,.29,'#bfcbc9',cycleGeo);
    b(x,1.124,0,.1,.025,.1,awn,cycleGeo);
   }
   for(const z of [-.16,.15])wheel(z<0?-.75:.75,-.03,.37,1.3);
   b(.72,.92,-.45,.052,.06,.48,'#afaf9c');
   b(.52,1.63,-.22,.035,1.55,.035,'#a7946c');
   b(.43,2.236,-.22,.91,.26,.86,awn,parasol);
   b(.43,2.14,-.22,1.76,.11,1.64,c,cycleGeo);
   sign('SORBETES',.739,.347,1.17);place();continue;
  }
  // Open frying counter, fruit table and drinks trolley have different silhouettes.
  const tall=!fruit&&q.food!=='TUBIG · MERYENDA';
  if(fruit){
   for(const x of [-.73,.73])for(const z of [-.31,.31])b(x,.434,z,.078,.87,.08,c);
   b(0,.88,0,1.67,.10,.78,'#ad8761');
  }else{
   b(0,.64,0,1.62,.55,.71,c);b(0,.92,0,1.78,.086,.83,fryer?'#b2bebf':'#d1ccac');
   for(const x of [-.78,.78])wheel(x,-.16);
   b(0,.43,.371,1.55,.055,.055,'#423e35');
  }
  if(tall){
   for(const x of [-.79,.79])for(const z of [-.30,.30])b(x,1.49,z,.043,1.15,.043,'#62635a');
   for(let i=0;i<7;i++){
    const x=(i-3)*.269,tint=i%2?awn:c;
    b(x,2.074,0,.27,.058,1.46,tint);b(x,2.017,.705,.27,.107,.052,tint);
   }
   sign(q.food,1.865,.64);
  }else sign(q.food,.75,.43,1.31);
  if(fryer){
   b(-.43,1.009,.015,.63,.115,.56,'#323735',cycleGeo);
   b(-.43,1.075,.015,.53,.025,.49,'#a37d39',cycleGeo);
   for(const x of [-.78,-.09])b(x,1.06,.02,.14,.035,.124,'#373a32');
   for(let i=0;i<6;i++)b(-.57+i%3*.136,1.11,i<3?.10:-.07,.108,.089,.104,food,ballGeo);
   for(const [i,col] of ['#c25231','#a55628','#74623e'].entries()){
    b(.18+i*.20,1.047,-.15,.112,.22,.116,col,cycleGeo);
    b(.18+i*.20,1.174,-.15,.116,.036,.12,awn,cycleGeo);
   }
   b(.47,1.017,.196,.48,.062,.25,'#c5c0a7');
   for(let i=0;i<6;i++)b(.287+i*.068,1.063,.19,.018,.019,.297,'#aa7e4a');
  }else if(q.food==='BUKO JUICE'){
   for(let i=0;i<5;i++)b(-.60+i%3*.192,1.033,i<3?.17:-.03,.217,.189,.203,food,ballGeo);
   b(.48,1.198,-.012,.51,.48,.36,'#9ebeb0');
   b(.48,1.457,-.012,.54,.042,.40,'#d5ddbc');
   b(.48,1.076,.194,.059,.052,.087,'#596e68');
  }else if(q.food==='TUBIG · MERYENDA'){
   b(-.39,1.13,.015,.71,.38,.60,'#d1ddc8');b(-.39,1.337,.015,.74,.045,.63,'#7ca4b0');
   for(let i=0;i<5;i++){
    const x=.085+i*.124;b(x,1.073,-.09,.092,.242,.095,'#a1c8ce',cycleGeo);b(x,1.213,-.09,.048,.033,.054,'#397e8d',cycleGeo);
    b(x,1.021,.16,.106,.17,.09,i%2?'#dc9d45':'#b85f42');
   }
  }else{
   const n=fruit?3:2;
   for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*.516;
    b(x,.983,.042,.49,.11,.60,'#826541');
    for(let i=0;i<6;i++){
     const col=fruit?['#e2b956','#be6143','#8d9c49'][j]:food;
     b(x+(i%3-1)*.137,1.071,(i<3?.188:-.025),fruit?.139:.100,.115,fruit?.139:.222,col,fruit?ballGeo:boxGeo);
    }
   }
  }
  place();
 }
 for(const bay of W.streetLife?.breaks||[]){
  const p=[bay.x,bay.z],r=bay.h;
  for(const side of [-1,1]){
   const a=local(p,r,side*1.13,0);box(a[0],.078,a[1],.095,.018,8.1,'#7fcbb6',r,surfaces);
   const b=local(p,r,0,side*3.99);box(b[0],.078,b[1],2.23,.018,.090,'#7fcbb6',r,surfaces);
  }
  const q=bay.place;plaque([q.x,q.z],q.face,2.49,.23,'PAHINGA',1.3,'#2c6f64','#ebefd8',0,.25);
 }
 const stone='#c2a67d' , trim='#dec5a0', dark='#aa8e69';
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
 for(const side of [-1,1]){
  B(arch,ar,side*4.52,2.7,1.279,2.29,2.9,.09,'#ac936f');
  B(arch,ar,side*4.52,2.72,1.333,1.68,2.24,.055,'#bea17a');
  B(arch,ar,side*4.57,3.46,1.37,.68,.56,.08,'#96805d');
  B(arch,ar,side*4.57,2.61,1.37,.32,.95,.09,'#9d8561');
  B(arch,ar,side*4.48,3.95,1.29,2.51,.19,.15,trim);
 }
 archBand(2.76,2.89,4.30,.085,1.37,'#a58c67');
 archBand(3.51,3.65,4.30,.12,1.38,'#d7b98b');
 B(arch,ar,0,7.56,1.47,.59,.78,.32,'#d5b990');
 B(arch,ar,0,8.48,0,13.02,.13,2.98,'#a48b66');

 // UST's tower, twin courtyards, braced pilasters and silhouette follow the university reference.
 const ustR=ar,cco='#c2b9a0',cap='#dbccb0',rust='#a59b83',roof='#8a8774';
 function ub(x,y,z,w,h,d,c,g){B(main,ustR,x,y,z,w,h,d,c,g);}
 ub(0,.53,0,86,1.06,74,rust);
 // Perimeter ranges and the central range leave two open-to-sky interior courtyards.
 for(const z of [-29,29]){ub(0,8.7,z,84,15.4,14,cco);ub(0,16.6,z,85.2,.85,15.1,cap);ub(0,17.4,z,81.5,1,12.4,roof);}
 for(const x of [-35,0,35]){ub(x,8.7,0,x?14:17,15.4,44,cco);ub(x,16.63,0,x?14.9:17.8,.84,44.9,cap);ub(x,17.4,0,x?12:16,1.04,44,roof);}
 for(const d of [-1,1]){
  const rr=d>0?ustR:ustR+Math.PI;
  for(let i=-9;i<=9;i++){
   if(Math.abs(i)<2&&d>0)continue;
   const x=i*4.1;
   for(let k=0;k<3;k++)slot(main,rr,x,3.6+k*4.13,36.04,1.48,2.66,cap,Math.abs(i)+k);
   B(main,rr,x-2,8.8,36.15,.82,14.4,.36,rust);
   for(let k=0;k<3;k++)B(main,rr,x-2,14.98+k*.31,36.22,.93+k*.19,.23,.5+k*.14,cap);
  }
  for(const yy of [1.33,5.6,9.75,13.9,16.27])B(main,rr,0,yy,36.12,84.7,.20,.31,rust);
  for(let i=-9;i<=9;i++)B(main,rr,i*4.25,17.35,36.25,1.41,.66,.60,cap);
 }
 for(const rr of [ustR-Math.PI/2,ustR+Math.PI/2]){
  for(let i=-6;i<=6;i++)for(let j=0;j<3;j++)slot(main,rr,i*4.9,3.68+j*4.1,42.035,1.38,2.25,cap,Math.abs(i)+j);
  for(const yy of [1.3,5.68,9.81,14.1,16.2])B(main,rr,0,yy,42.13,71,.23,.37,rust);
 }
 // Manila-facing entrance, projecting central bays, horizontal cornices and tall clock tower.
 ub(0,9.6,34.45,17.4,17.1,8.3,'#c9c0a6');
 for(const x of [-8.4,-5.7,5.7,8.4]){
  ub(x,7.5,38.68,.72,13.2,.60,'#a89e86');
  for(let k=0;k<3;k++)ub(x,13.35+k*.31,38.77,.92+k*.22,.23,.64+k*.17,cap);
 }
 for(const x of [-3.3,0,3.3]){
  slot(main,ustR,x,3.08,38.65,2.25,4.10,cap,1);
  slot(main,ustR,x,8.82,38.7,1.47,3.28,cap,2);
  slot(main,ustR,x,13.25,38.7,1.31,2.12,cap,1);
 }
 for(let i=0;i<5;i++)ub(0,.11+i*.18,41.5-i*.44,17.1,.21+i*.36,1.18,'#b1a791');
 ub(0,17.4,32,18.7,.92,13.4,cap);
 ub(0,23.3,28,14.4,11.2,13,cco);ub(0,28.98,28,15.15,.75,13.8,cap);
 ub(0,33.2,28,12.5,7.8,11.5,cco);ub(0,36.81,28,13.56,.72,12.4,cap);
 ub(0,39.1,28,10.6,4.2,9.8,cco);ub(0,41.17,28,11.1,.46,10.4,cap);
 ub(0,42.41,28,9.7,2.35,9.2,'#6b7667',coneGeo);
 ub(0,44.65,28,.27,2.14,.27,'#645346');ub(0,45.1,28,1.5,.24,.22,'#645346');
 for(const d of [-1,1])for(const x of [-4.5,4.5]){
  slot(main,ustR,x,24.2,28+d*6.53,1.25,3.8,cap,1);
  if(d===1)ub(x*1.24,32.7,33.81,.55,6.4,.43,rust);
 }
 const clockCenter=local(main,ustR,0,33.85);
 function disk(p,r,y,z,rad,c){
  const g=new T.CircleGeometry(rad,24),m=new T.Matrix4().makeRotationY(r);
  const q=local(p,r,0,z);m.setPosition(q[0],y,q[1]);small.add(g,m,c);g.dispose();
 }
 disk(clockCenter,ustR,33.1,0,2.13,'#5c5544');
 disk(clockCenter,ustR,33.1,.026,1.9,'#e3d9b8');
 for(let i=0;i<12;i++){const t=i*Math.PI/6;B(clockCenter,ustR,Math.sin(t)*1.63,33.1+Math.cos(t)*1.63,.046,.10,.12,.035,'#4c473c');}
 for(const [le,a] of [[1.13,-.75],[.8,1.23]]){
  const g=new T.BoxGeometry(.075,le,.04),m=new T.Matrix4().makeRotationY(ustR).multiply(new T.Matrix4().makeRotationZ(a));
  const q=local(clockCenter,ustR,-Math.sin(a)*le/2,.076);m.setPosition(q[0],33.1+Math.cos(a)*le/2,q[1]);small.add(g,m,'#38352e');g.dispose();
 }
 function figure(x,z,y,tall,variant){
  ub(x,y+.25,z,1.30,.50,1.08,rust);
  ub(x,y+.5+tall*.42,z,tall*.48,tall*.84,tall*.39,'#c6bda5',cycleGeo);
  ub(x,y+.5+tall*.95,z,tall*.26,tall*.29,tall*.24,'#d0c6aa',ballGeo);
  ub(x+variant*.47,y+1.92,z+.08,.24,1,.21,'#c9c0a7');
 }
 for(const x of [-34,-29,-24,24,29,34])figure(x,36.6,17.55,1.9,Math.sign(x));
 for(const [x,h] of [[-4,2.22],[0,2.55],[4,2.13]])figure(x,37.0,17.77,h,Math.sign(x)||1);
 ub(.84,21.2,37.11,.15,1.36,.17,'#b8ad95');ub(.84,21.45,37.11,.64,.15,.15,'#b8ad95');
 plaque(main,ustR,15.7,38.86,'UNIVERSITY OF SANTO TOMAS',11.7,'#665c46','#f0dcad',0,.83);

 // Exact OSM hulls for FEU and a small Recto landmark. Add distinct Deco profiles, not copied textures.
 function landmarkHull(id,h,c,trim,style){
  const pts=D.heritage[id];if(!pts)return;
  meshShape(pts,-.02,c,world,h);
  const cx=pts.reduce((v,p)=>v+p[0],0)/pts.length,cz=pts.reduce((v,p)=>v+p[1],0)/pts.length;
  const upper=pts.map(([x,z])=>[cx+(x-cx)*.89,cz+(z-cz)*.89]);
  meshShape(upper,h-.03,trim,small,.65);
  // Decorate the long visible faces; merge all of their trims into the existing detail batch.
  for(let i=0;i<pts.length;i++){
   const a=pts[i],b=pts[(i+1)%pts.length],d=dist(a,b);if(d<5.3)continue;
   const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,nx=(b[1]-a[1])/d,nz=-(b[0]-a[0])/d;
   const flip=inside(x+nx*.30,z+nz*.30,pts)?-1:1, r=Math.atan2(nx*flip,nz*flip), p=[x,z];
   const recto=style==='recto', bands=recto?'#9b4b3e':trim, n=clamp(Math.round(d/3.4),1,15);
   B(p,r,0,h-.33,.15,d,.62,.42,bands);
   B(p,r,0,.46,.09,d,.86,.21,recto?'#a56451':'#aa9a76');
   for(let f=0;f<Math.floor(h/3.25);f++){
    const y=2.1+f*3.23;if(y+1.15>h-.35)break;
    if(f)B(p,r,0,y-.99,.17,d-.10,.14,.34,bands);
    for(let k=0;k<n;k++){
     const u=(k+.5-n/2)*d/n;
     slot(p,r,u,y,0,d/n*.59,recto?1.63:1.97,trim,k+f+i);
     if(f===0)B(p,r,u-d/n*.43,h*.48,.13,.22,h*.85,.29,bands);
    }
   }
   if(d>12&&streetGap(x,z)<36){
    B(p,r,0,2,.13,3.72,3.6,.23,'#364644');
    B(p,r,0,3.96,.39,4.65,.34,.81,bands);
    for(const q of [-1.96,1.96])B(p,r,q,2.12,.34,.37,3.8,.43,trim);
    if(style==='main'){
     B(p,r,0,h-.09,.18,5.5,3.03,.58,trim);
     for(let j=-2;j<=2;j++)B(p,r,j*.62,h+.49,.5,.22,2.11-Math.abs(j)*.3,.19,'#bba477');
     plaque(p,r,4.92,.28,'FAR EASTERN UNIVERSITY',Math.min(11,d*.77),'#315646','#f2db9e',0,.73);
    }
    if(recto)plaque(p,r,4.97,.28,'UNIVERSITY OF THE EAST',Math.min(12,d*.85),'#903d33','#fff0d2',0,.71);
   }
  }
 }
 landmarkHull('353786663',16.7,'#d0bd94','#e1cea1','main');
 landmarkHull('34366389',14.9,'#c5b793','#dfd1ad','deco');
 landmarkHull('34366381',13.4,'#cebd98','#dac9a5','deco');
 landmarkHull('179246611',11.7,'#ded1b8','#bdab91','recto');
 landmarkHull('18585108',24.7,'#c7bcb2','#e5d2bd','beato');
 // The San Beda campus marker is the Abbey, not a reconstruction of the whole university.
 const abbey=D.heritage['119985346'];
 if(abbey){
  meshShape(abbey,.01,'#d3b99b',world,11.4);
  const gate=[201.3,1040.4], rr=-1.94;
  B(gate,rr,0,6.2,0,13.6,12.1,1.8,'#d6bc9b');
  for(const x of [-5,-2.8,2.8,5]){
   B(gate,rr,x,5.5,1.02,.43,9.86,.51,'#e6ceb1');
   B(gate,rr,x,10.38,1.14,.83,.31,.71,'#ead2b2');
  }
  B(gate,rr,0,13.2,0,10.1,3.4,2.7,'#d0af90');
  B(gate,rr,0,15,0,6.6,2.1,2.3,'#be9576');
  B(gate,rr,0,16.7,0,.20,1.85,.22,'#aa7657');
  B(gate,rr,0,17.1,0,.95,.16,.20,'#aa7657');
  B(gate,rr,0,3.4,1.08,3.5,5.8,.20,'#694d3e');
  slot(gate,rr,0,8.4,1.01,2.2,2.39,'#ead0ac');
  plaque(gate,rr,11.56,1.13,'SAN BEDA · ABBEY',7.2,'#773f38','#f7e2b6',0,.63);
 }
 const archPts=D.peaceArch;
 if(archPts?.length){
  const a=archPts[0],b=archPts.at(-1),span=dist(a,b),p=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const r=Math.atan2(a[1]-b[1],b[0]-a[0]);
  for(const side of [-1,1]){
   let x=side*span*.48;
   for(let k=0;k<12&&W.onRoad(...local(p,r,x,0));k++)x+=side*.55;
   B(p,r,x,3.6,0,.84,7.2,.82,'#bf7661');
   B(p,r,x,7.2,0,1.13,.36,1.18,'#e7bd9c');
  }
  B(p,r,0,7.21,0,span+7,.64,.79,'#c08a70');
  B(p,r,0,7.71,0,span*.84,.48,.65,'#d0a48a');
  plaque(p,r,7.34,.52,'MENDIOLA PEACE ARCH',Math.min(13,span*.72),'#9e4c3a','#fff0c8',0,.59);
  plaque(p,r+Math.PI,7.34,.52,'MENDIOLA',Math.min(11,span*.61),'#9e4c3a','#fff0c8',0,.54);
 }
 // Track platforms stand at their actual OSM polygons. Rail geometry remains independent.
 for(const [name,pts] of D.stations||[]){
  const col=name==='Recto'?'#b9a48f':'#c1b29b';
  meshShape(pts,7.45,col,world,2.15);
  const q=pts.reduce((p,a)=>[p[0]+a[0]/pts.length,p[1]+a[1]/pts.length],[0,0]);
  let a,b,l=0;
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
   const d=dist(pts[i],pts[j]);if(d>l){a=pts[i];b=pts[j];l=d;}
  }
  const r=Math.atan2(b[0]-a[0],b[1]-a[1]),span=name==='Recto'?105:87;
  B(q,r,0,14.5,0,11.8,.55,span,'#788c89');B(q,r,0,14.96,0,9.3,.48,span*.94,'#d7c6a8');
  for(const side of [-1,1]){
   B(q,r,side*5.22,10.12,0,.23,.63,span,'#bdbaa5');
   for(let j=-4;j<=4;j++){
    B(q,r,side*4.64,12,span*j/10.4,.39,4.82,.4,'#919b8b');
    B(q,r,side*4.88,11.08,span*j/10.4,.12,1.05,span/12,'#59726b');
   }
   const pt=local(q,r,side*5.66,0),rr=r+side*Math.PI/2;
   plaque(pt,rr,13.12,.10,'LRT 2 · '+name.toUpperCase(),8.2,'#5a4775','#fff2d5',0,.84);
  }
  for(let j=-2;j<=2;j++)for(const side of [-1,1]){
   const p=local(q,r,side*5.15,j*15);
   if(!W.onRoad(...p)){
    B(p,r,0,3.69,0,1.8,7.38,1.48,'#a79d87');
    B(p,r,0,6.93,0,3.08,.77,1.88,'#b6a98f');
   }
  }
 }
 // A small, batched run of power lines on the sidewalk, not across the driving lanes.
 for(const [a,b] of [[[-230,236],[-333,333]],[[-343,445],[-375,570]],[[143,753],[76,795]]]){
  const dx=b[0]-a[0],dz=b[1]-a[1],r=Math.atan2(dx,dz);
  let prev=null;
  for(let i=0;i<5;i++){
   const p=[a[0]+dx*i/4,a[1]+dz*i/4];
   if(W.onRoad(...p)){prev=null;continue;}
   B(p,r,0,3.34,0,.18,6.68,.18,'#777262');B(p,r,0,6.28,0,2.2,.12,.18,'#4f514d');
   if(prev)for(const side of [-1,1]){
    const u=local(prev,r,side*.82,0),v=local(p,r,side*.82,0),m=[(u[0]+v[0])/2,(u[1]+v[1])/2];
    const from=new T.Vector3(u[0],6.35,u[1]),mid=new T.Vector3(m[0],5.94,m[1]),to=new T.Vector3(v[0],6.35,v[1]);
    for(const [a,b] of [[from,mid],[mid,to]]){
     const n=b.clone().sub(a),mat=new T.Matrix4().compose(a.clone().addScaledVector(n,.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n.clone().normalize()),new T.Vector3(.045,n.length(),.045));
     small.add(boxGeo,mat,'#494941');
    }
   }
   prev=p;
  }
 }

 const fr=Math.atan2(-332-feu[0],464-feu[1]);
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
 const ground=new T.Mesh(new T.PlaneGeometry(3100,3100),new T.MeshLambertMaterial({color:'#a5a58c'}));ground.rotation.x=-Math.PI/2;ground.position.set(-270,-.15,210);scene.add(ground);
 W.liveRoadMaterial=surfaces.build(scene);world.build(scene);small.build(scene);
 shopLights.build(scene,true);
 const lamps=scene.children.filter(o=>o.name.startsWith('ubelt-shop-lamps-'));
 W.drawMarketStalls=(x,z,hour,lite)=>{
  const reach=lite?133:190;
  for(const {stall,q} of stallMeshes)stall.visible=(q.x-x)**2+(q.z-z)**2<reach**2&&(hour===null||window.UBeltLife.open(q.food,hour));
  const dark=hour!==null&&(hour%24>=17.8||hour%24<6.1);
  for(const o of lamps){
   const {center,radius}=o.geometry.boundingSphere;
   o.visible=dark&&(center.x-x)**2+(center.z-z)**2<(reach+radius)**2;
  }
 };
 const detail=scene.children.filter(o=>o.name.startsWith('ubelt-detail-'));
 W.drawDetail=(x,z,lite)=>{
  const limit=lite?345:500;
  for(const o of detail){
   const {radius,center}=o.geometry.boundingSphere;
   o.visible=(center.x-x)**2+(center.z-z)**2<(limit+radius)**2;
  }
 };


}
window.UBeltRender={build};
})();
