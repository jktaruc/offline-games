/* Illustrative street life; not mapped businesses. No passenger, traffic or save state. */
(() => {
const C=window.UBeltCore;
const pockets=[
 ['UST · España',/España/,[-24,29],'TAHO'],
 ['España · Cayco',/España|Florentino Cayco/, [122,-65],'BANANA CUE'],
 ['España · P. Noval',/España|Noval/,[-158,200],'KWEK-KWEK'],
 ['España · Tolentino',/España|Tolentino/,[-260,290],'SORBETES'],
 ['Loyola',/Loyola/,[150,146],'FISH BALL · SQUID BALL'],
 ['FEU · Morayta',/Nicanor Reyes/,[-335,478],'TURON'],
 ['UE · Recto',/Recto/,[-141,825],'BUKO JUICE'],
 ['Recto · Loyola',/Recto|Loyola/,[-274,766],'TUBIG · MERYENDA'],
 ['Legarda',/Legarda/,[129,805],'PRUTAS'],
 ['España · Padre Noval',/Noval|Tolentino/,[-220,261],'BALUT'],
 ['Loyola · Recto',/Recto|Loyola/,[-245,725],'SAMPAGUITA'],
];
const palettes={
 'TAHO':['#416a66','#ded1a6','#df8457'],
 'BANANA CUE':['#a24d31','#f2c27c','#e8a94b'],
 'KWEK-KWEK':['#a05529','#efc77b','#e88923'],
 'FISH BALL · SQUID BALL':['#426e78','#cdddc6','#e5bb7b'],
 'TURON':['#9c532f','#f1ba64','#bf7834'],
 'SORBETES':['#784475','#efcb7c','#d8a6b1'],
 'BUKO JUICE':['#4e7455','#e7dab0','#6e9544'],
 'TUBIG · MERYENDA':['#305f78','#9ac4b9','#ecc75c'],
 'PRUTAS':['#92554c','#e9c69b','#ecad49'],
 'BALUT':['#785036','#d3b187','#e3dad1'],
 'SAMPAGUITA':['#597556','#dec89a','#f1eedc'],
};
function plan(W){
 const {D}=W,stops=W.ROUTES.flatMap(r=>r.zones.map(q=>q.curb)),places=[];
 function clear(x,z){
  return !W.onRoad(x,z)&&!W.inBlock(x,z)&&!W.barrierAt(x,z)&&
    !D.crossings.some(([X,Z])=>Math.hypot(x-X,z-Z)<6)&&
    !stops.some(q=>Math.hypot(x-q.x,z-q.z)<9);
 }
 for(const [name,road,focus,food] of pockets){
  let best=null;
  for(const [n,h,w,ps] of D.roads){
   if(!road.test(n)||!/^(primary|secondary|tertiary|residential)$/.test(h))continue;
   for(const s of C.segments(ps.map(p=>[p,n]),false)){
    if(s.len<17||C.projection(...focus,s).d2>72**2)continue;
    for(let m=7;m<s.len-7;m+=2)for(const sign of [-1,1]){
     const [dx,dz]=[s.dx,s.dz],nx=sign*-dz,nz=sign*dx;
     const pos=(t,offset)=>[s.a.x+dx*(m+t)+nx*(w/2+offset),s.a.z+dz*(m+t)+nz*(w/2+offset)];
     const dist=Math.hypot(...pos(0,0).map((a,i)=>a-focus[i]));
     if(dist>65)continue;
     const walkOff=h==='primary'?1.28:.94;
     if(!Array.from({length:25},(_,j)=>j*.5-6).every(t=>[walkOff-.29,walkOff+.29].every(o=>clear(...pos(t,o)))))continue;
     for(const offset of [3.1,3.55,3.95]){
      if(![-1.35,-.7,0,.7,1.35].every(t=>[offset-1.16,offset,offset+1.18,offset+1.67].every(o=>clear(...pos(t,o)))))continue;
      const [x,z]=pos(0,offset);
      const pass=places.every(p=>Math.hypot(x-p.x,z-p.z)>25);
      if(!pass)continue;
      const hawker=food==='TAHO';
      if(hawker&&!Array.from({length:13},(_,k)=>k*.5-3).every(t=>[offset-.68,offset+.68].every(o=>clear(...pos(t,o)))))continue;
      const score=dist+3*(offset-3.1);
      if(best&&best.score<=score)continue;
      best={name,food,colors:palettes[food],x,z,score,face:Math.atan2(-nx,-nz),walk:[pos(-5.75,walkOff),pos(5.75,walkOff)],carry:[pos(-2.5,offset),pos(2.5,offset)],vendor:pos(0,offset+1.32)};
     }
    }
   }
  }
  if(best)places.push(best);
 }
 const people=places.flatMap((p,i)=>[0,1,2].map(j=>({
  p,j,i,phase:(i*.73+j*.53)%1,shirt:j===0?p.colors[0]:j===1?'#e6dfc0':['#356987','#944c42','#6a7856'][i%3],
  pants:j===1?'#353b49':['#3d454a','#574942','#43505f'][i%3],skin:['#a96946','#c08a61','#84523a'][(i+j)%3],
 })));
 return {places,people,clear};
}
function pose(person,t){
 const {p,j,i,phase}=person;
 if(!j&&p.food==='TAHO'){
  const [a,b]=p.carry, u=t*.48+i, f=.5+.43*Math.sin(u);
  const h=Math.atan2(b[0]-a[0],b[1]-a[1])+(Math.cos(u)<0?Math.PI:0);
  const step=Math.sin(t*7)*Math.abs(Math.cos(u))*.34;
  return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,h,step,bob:Math.abs(step)*.07,serve:0};
 }
 if(!j)return {x:p.vendor[0],z:p.vendor[1],h:p.face+.16*Math.sin(t+i),step:0,bob:Math.sin(t*2+i)*.012,serve:.22+.24*Math.sin(t*1.75+i)};
 const [a,b]=p.walk,u=(t*(j===1?.10:.115)+phase)%1;
 const f=(1-Math.cos(u*Math.PI*2))*.5,s=(j===1?.025:.56)+f*.415;
 const step=Math.sin(t*8+i+j)*Math.abs(Math.sin(u*2*Math.PI))*.48;
 // Turn around within each short sidewalk stretch, not into the carriageway.
 const turn=C.clamp(.5-Math.sin(u*Math.PI*2)*3,0,1);
 const h=Math.atan2(b[0]-a[0],b[1]-a[1])+Math.PI*turn;
 return {x:a[0]+(b[0]-a[0])*s,z:a[1]+(b[1]-a[1])*s,h,step,bob:Math.abs(step)*.08,serve:0};
}
function install(scene,life){
 const T=window.THREE;
 const mat=new T.MeshLambertMaterial(),g=new T.BoxGeometry(1,1,1),head=new T.IcosahedronGeometry(.5,1);
 const make=(geo,n,name)=>{const mesh=new T.InstancedMesh(geo,mat,n);mesh.name=name;mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);return mesh;};
 const body=make(g,life.people.length*9+3,'street-life-bodies'),heads=make(head,life.people.length,'street-life-heads');
 const pails=make(new T.CylinderGeometry(.5,.43,1,10),6,'street-life-taho');
 const o=new T.Object3D(),col=new T.Color();
 function update(time,x,z,lite){
  body.count=heads.count=pails.count=0;
  const range=lite?64:112;
  for(const a of life.people){
   if((a.p.x-x)**2+(a.p.z-z)**2>range**2)continue;
   const p=pose(a,time),sn=Math.sin(p.h),cs=Math.cos(p.h);
   const put=(mesh,dx,y,dz,w,h,d,c,rx=0)=>{
    o.rotation.set(rx,p.h,0,'YXZ');o.position.set(p.x+dx*cs+dz*sn,y+p.bob,p.z-dx*sn+dz*cs);o.scale.set(w,h,d);o.updateMatrix();
    const n=mesh.count++;mesh.setMatrixAt(n,o.matrix);mesh.setColorAt(n,col.set(c));
   };
   put(body,0,1.13,0,.38,.48,.23,a.shirt);
   put(heads,0,1.53,.01,.25,.31,.24,a.skin);
   put(body,0,1.664,-.02,.23,.10,.25,'#272320');
   for(const side of [-1,1]){
    const k=side*p.step;
    put(body,side*.103,.38,k*.36,.145,.68,.15,a.pants,k);
    put(body,side*.103,.065,k*.71+.055,.15,.11,.24,'#353433',k*.4);
    put(body,side*.247,1.08,-k*.2+(side===1?p.serve*.2:0),.108,.45,.12,a.skin,-k-(side===1?p.serve:0));
   }
   if(!a.j&&a.p.food==='TAHO'){
    put(body,0,1.43,-.055,1.29,.039,.042,'#9a784d');
    for(const s of [-1,1]){
     put(body,s*.59,1.20,-.055,.019,.45,.021,'#403e36');
     put(pails,s*.59,.811,-.055,.27,.36,.27,'#aebbc0');
     put(pails,s*.59,1.002,-.055,.285,.024,.285,'#d8ddd8');
    }
   }
   if(a.j===1)put(body,0,1.12,-.18,.31,.38,.18,'#b38c44');
  }
  for(const mesh of [body,heads,pails]){
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 }
 return update;
}
window.UBeltLife={plan,pose,install};
})();
