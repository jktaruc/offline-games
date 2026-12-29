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
const roles={
 vendor:{shape:1,shirt:'#5d686b',pants:'#4c4944',cap:'#8b7c64'},
 student:{shape:.94,shirt:'#e9e5d9',pants:'#343d57',extra:'pack'},
 commuter:{shape:1.01,shirt:'#899da0',pants:'#4d4a56',extra:'satchel'},
 parent:{shape:.99,shirt:'#a56762',pants:'#536557',extra:'satchel'},
 child:{shape:.70,shirt:'#c8a34d',pants:'#53678c',extra:'pack'},
 guard:{shape:1.03,shirt:'#dddeda',pants:'#333c4e',cap:'#34435b',extra:'badge'},
 sweeper:{shape:.98,shirt:'#859165',pants:'#53534a',cap:'#aaa089',extra:'broom'},
 rider:{shape:1.02,shirt:'#944d42',pants:'#413e43',cap:'#636779',extra:'delivery'},
 enforcer:{shape:1.02,shirt:'#4e748a',pants:'#303f57',cap:'#394962',extra:'vest'},
 barker:{shape:.97,shirt:'#cfbd9e',pants:'#3e4f56',cap:'#8d956e',extra:'cloth'}
};
const outfits=[
 ['student','guard'],['commuter','parent'],['student','commuter'],
 ['student','sweeper'],['commuter','rider'],['student','barker'],
 ['student','enforcer'],['commuter','barker'],['parent','commuter'],
 ['student','commuter'],['commuter','parent']
];
const hours={
 'TAHO':[5,10.25], 'BANANA CUE':[9,18.5], 'KWEK-KWEK':[12,20], 'SORBETES':[10,17.75],
 'FISH BALL · SQUID BALL':[11,21.5], 'TURON':[8,18], 'BUKO JUICE':[9,19], 'PRUTAS':[6,18.75],
 'TUBIG · MERYENDA':[5,23], 'BALUT':[17.25,23.75], 'SAMPAGUITA':[7,21]
};
function open(food,h){
 const t=((h%24)+24)%24, win=hours[food];
 return !!win&&t>=win[0]&&t<win[1];
}
function onDuty(a,h){
 const t=((h%24)+24)%24;
 switch(a.role){
 case 'vendor':return open(a.p.food,t);
 case 'student':return t>=6&&t<21&&((t>=6&&t<9.5)||(t>=11.5&&t<14)||(t>=14.5&&t<18)||(a.i%2===0&&t>=18));
 case 'sweeper':return t<9||t>=16&&t<18;
 case 'rider':return t>=9&&t<17;
 case 'barker':return t>=6&&t<22;
 case 'enforcer':return t>=6&&t<9||t>=14&&t<19;
 case 'child':case 'parent':return t>=6&&t<9.5||t>=14&&t<18;
 default:return t>=5&&t<23;
 }
}
function schoolStop(zones){
 return zones.find(q=>q.landmark==='UST · España')||null;
}
const snacks={'TAHO':['Taho',20],'BANANA CUE':['Banana cue',15],'KWEK-KWEK':['Kwek-kwek',20],
 'TURON':['Turon',15],'TUBIG · MERYENDA':['Bottled water',15],'BUKO JUICE':['Buko juice',25],'BALUT':['Balut',25]};
function breakOffer(life,p,hour,parked,used=false){
 if(!parked||used||Math.abs(p.v)>.12)return null;
 return life.breaks.find(q=>open(q.food,hour)&&Math.hypot(q.x-p.x,q.z-p.z)<3.4&&Math.abs(C.delta(q.h,p.h))<.50)||null;
}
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
 const dress=(p,i,j,role)=>{
  const t=roles[role], variation=(i+j)%3;
  return {p,j,i,role,phase:(i*.73+j*.53)%1,shirt:j===0?p.colors[0]:t.shirt,pants:t.pants,
   shape:t.shape*(.96+.04*variation), skin:['#a96946','#c08a61','#84523a'][(i+j)%3],
   hair:['#26201e','#302a24','#40352b'][(i+2*j)%3],cap:t.cap,extra:t.extra};
 };
 const people=places.flatMap((p,i)=>{
  const members=[dress(p,i,0,'vendor'),dress(p,i,1,outfits[i][0]),dress(p,i,2,outfits[i][1])];
  // Follow the adult along the same checked corridor, never in the opposite walker lane.
  if(members[2].role==='parent')members.push(dress(p,i,3,'child'));
  if(members[1].role==='parent')members.push({...dress(p,i,3,'child'),companionFirst:true});
  return members;
 });
 const breaks=[];
 for(const q of places){
  const meal=snacks[q.food];if(!meal)continue;
  const h=q.face-Math.PI/2,fx=Math.sin(h),fz=Math.cos(h),nx=Math.sin(q.face),nz=Math.cos(q.face);
  let found=null;
  for(const lead of [0,4,-4,8,-8])for(let bump=4.4;bump<=6.7&&!found;bump+=.18){
   const x=q.x+lead*fx+bump*nx,z=q.z+lead*fz+bump*nz;
   if(stops.some(b=>Math.hypot(x-b.x,z-b.z)<11)||D.crossings.some(([X,Z])=>Math.hypot(x-X,z-Z)<11))continue;
   if(W.onRoad(x-nx*2.55,z-nz*2.55))continue; // not the middle of a carriageway
   const test=(u,v)=>[x+fx*u+nx*v,z+fz*u+nz*v];
   if(![-4.2,0,4.2].every(u=>[-1.32,0,1.32].every(v=>W.onRoad(...test(u,v))&&!W.barrierAt(...test(u,v))&&!W.inBlock(...test(u,v)))))continue;
   found={x,z,h,food:q.food,label:meal[0],cost:meal[1],place:q};
  }
  if(found)breaks.push(found);
 }
 return {places,people,clear,breaks};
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
 const child=j===3, lead=child?(person.companionFirst?1:2):j;
 const phase0=child?(i*.73+lead*.53)%1:phase;
 const posted=['guard','barker','enforcer'].includes(person.role);
 const brisk=person.role==='rider', sweep=person.role==='sweeper';
 const [a,b]=p.walk,u=(t*(lead===1?.092:.105)+phase0)%1;
 const ease=q=>(1-Math.cos(q*Math.PI))*.5;
 // A sidewalk leg has a destination and time to linger at each end.
 const f=u<.12?0:u<.48?ease((u-.12)/.36):u<.63?1:1-ease((u-.63)/.37);
 const progress=posted?.44:f;
 const shift=child?(lead===1?.071:-.071):0;
 const s=(lead===1?.044:.594)+progress*(child||person.role==='parent'?.275:.362)+shift;
 const walking=!posted&&((u>.12&&u<.48)||u>.63);
 const step=walking?Math.sin(t*(brisk?9:7.5)+i+lead+(child?.85:0))*(sweep?.27:.43):0;
 const face=Math.atan2(b[0]-a[0],b[1]-a[1]);
 const h=posted?p.face:face+(u>=.63?Math.PI:0);
 const greet=person.role==='barker'&&Math.sin(t*.74+i)>.89?1.05:0;
 const serve=greet|| (sweep?.24+.39*Math.sin(t*3.5+i):0);
 return {x:a[0]+(b[0]-a[0])*s,z:a[1]+(b[1]-a[1])*s,h,step,bob:Math.abs(step)*.06,serve,walk:posted?0:Math.min(1,Math.abs(Math.sin(Math.PI*(u<.48?(u-.12)/.36:(u-.63)/.37)))*2.8)*(walking?1:0)};

}
function install(scene,life){
 const T=window.THREE;
 const mat=new T.MeshLambertMaterial(),g=new T.BoxGeometry(1,1,1),head=new T.IcosahedronGeometry(.5,1);
 const cloth=new T.CapsuleGeometry(.5,.23,2,6);
 const make=(geo,n,name)=>{const mesh=new T.InstancedMesh(geo,mat,n);mesh.name=name;mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);return mesh;};
 const body=make(g,life.people.length*17+3,'street-life-bodies'),heads=make(head,life.people.length*3,'street-life-heads');
 const jackets=make(cloth,life.people.length,'street-life-clothes');
 const pails=make(new T.CylinderGeometry(.5,.43,1,10),6,'street-life-taho');
 // Small contact shadows keep shoes visually attached to the pavement, even on Low.
 const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2), new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 groundUV;void main(){groundUV=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}',
  fragmentShader:'varying vec2 groundUV;void main(){float a=(1.0-smoothstep(0.13,1.0,length((groundUV-0.5)*2.0)))*0.29;gl_FragColor=vec4(0.20,0.19,0.15,a);}'
 }),life.people.length);
 shade.name='street-contact-shadows';shade.frustumCulled=false;shade.count=0;
 shade.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(shade);
 const o=new T.Object3D(),col=new T.Color(),tailored=new Map();
 function detail(a){
  if(tailored.has(a))return tailored.get(a);
  const student=a.role==='student';
  const role=a.role;
  const style=a.cap&&(a.j!==0||a.i%2===0)?'cap':(a.i+a.j)%4===2?'bun':(a.i+2*a.j)%4===1?'bob':'short';
  const geo=window.UBeltPeople.build({role,style,shirt:a.shirt,pants:student&&a.i%2===1?'#343434':a.pants,skin:a.skin,hairColor:a.hair,cap:a.cap,
    extra:a.extra,fit:role==='guard'||role==='vendor'?1.055:student?.95:1,skirt:student&&a.i%2===0});
  const built=window.UBeltPeople.rig(geo);
  built.mesh.name='street-tailored-'+role; built.mesh.visible=false;scene.add(built.mesh);tailored.set(a,built);
  return built;
 }
 function update(time,x,z,lite,hour=null,density='normal'){
  body.count=heads.count=pails.count=jackets.count=shade.count=0;
  const range=lite?64:112;
  for(const r of tailored.values())r.mesh.visible=false;
  const actors=[];
  for(const a of life.people){
   if(hour!==null&&!onDuty(a,hour))continue;
   if(window.UBeltQuality&&!window.UBeltQuality.show(a,density,lite))continue;
   if((a.p.x-x)**2+(a.p.z-z)**2>range**2)continue;
   const p=pose(a,time);
   actors.push({a,p,d:(p.x-x)**2+(p.z-z)**2});
  }
  actors.sort((a,b)=>a.d-b.d);
  for(const [i,{a,p,d}] of actors.entries()){
   const sn=Math.sin(p.h),cs=Math.cos(p.h),scale=a.shape;
   const near=d<(lite?23:38)**2&&i<(lite?3:7);
   if(near){
    const r=detail(a),m=r.mesh;
    m.visible=true;m.position.set(p.x,p.bob*.50,p.z);m.scale.setScalar(scale);m.rotation.y=p.h;
    if(a.role==='student')window.UBeltPeople.studentPose(r,time,{step:p.step,walk:p.walk,seed:a.phase*4});
    else for(let n=0;n<2;n++){
     const side=n?1:-1;
     r.legs[n].rotation.x=-side*p.step*.88;
     r.arms[n].rotation.x=-side*p.step*.63-(n?p.serve*1.83:0);
     r.arms[n].rotation.z=side*(.05+(n&&p.serve>.75?.20:0));
    }
   }
   if(d<45**2){
    o.rotation.set(0,p.h,0);o.position.set(p.x,.041,p.z);
    o.scale.set(.67*scale,1,(.51+.23*Math.abs(p.step))*scale);o.updateMatrix();
    shade.setMatrixAt(shade.count++,o.matrix);
   }
   const put=(mesh,dx,y,dz,w,h,d,c,rx=0,rz=0)=>{
    o.rotation.set(rx,p.h,rz,'YXZ');o.position.set(p.x+(dx*cs+dz*sn)*scale,y*scale+p.bob,p.z+(-dx*sn+dz*cs)*scale);o.scale.set(w*scale,h*scale,d*scale);o.updateMatrix();
    const n=mesh.count++;mesh.setMatrixAt(n,o.matrix);mesh.setColorAt(n,col.set(c));
   };
   if(!near){
    put(jackets,0,1.14,0,.374,.451,.237,a.shirt);
    put(body,0,.881,0,.278,.205,.174,a.pants);
    put(body,0,1.367,.01,.088,.11,.10,a.skin);
    put(heads,0,1.499,.018,.209,.247,.198,a.skin);
    put(heads,0,1.601,-.031,.215,.124,.20,a.cap||a.hair);
    for(const side of [-1,1]){
     const k=side*p.step;
     put(body,side*.100,.451,k*.30,.142,.649,.155,a.pants,-k);
     put(body,side*.100,.071,k*.64+.041,.145,.118,.229,'#353433',k*.31);
     put(body,side*.221,1.097,-k*.14,.09,.425,.09,a.shirt,-k);
    }
    if(a.extra==='pack'||a.extra==='delivery')
     put(body,0,1.12,-.154,.277,.315,.146,a.extra==='delivery'?'#ba5743':'#506e6b');
   }
   if(!a.j&&a.p.food==='TAHO'){
    put(body,0,1.43,-.055,1.29,.039,.042,'#9a784d');
    for(const s of [-1,1]){
     put(body,s*.59,1.20,-.055,.019,.45,.021,'#403e36');
     put(pails,s*.59,.811,-.055,.27,.36,.27,'#aebbc0');
     put(pails,s*.59,1.002,-.055,.285,.024,.285,'#d8ddd8');
    }
   }
   if(near&&a.extra==='broom'){
    const rx=-.23+p.serve*.31;
    put(body,.32,.58,.23,.034,.92,.039,'#847151',rx,-.22);
    put(body,.43,.128,.13,.133,.17,.046,'#9e7850',rx,-.22);
   }
  }
  for(const mesh of [body,heads,pails,jackets,shade]){
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 }
 return update;
}
window.UBeltLife={plan,pose,install,open,onDuty,schoolStop,breakOffer};
})();
