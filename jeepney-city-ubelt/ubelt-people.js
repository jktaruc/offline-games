/* Original, texture-free pedestrian mesh. Each tailored outfit is a single skinned draw. */
(() => {
const T=window.THREE;
const palette=new T.Color(),work=new T.Vector3();
const anchors=[[0,0,0],[-.090,.813,0],[.090,.813,0],[-.181,1.347,.004],[.181,1.347,.004],
 [-.181,1.097,.000],[.181,1.097,.000],[0,.881,0]];
const parents=[-1,0,0,7,7,3,4,0];
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const smooth=(a,b,n)=>{const f=clamp((n-a)/(b-a));return f*f*(3-2*f);};
const clothMaterial=new T.MeshLambertMaterial({vertexColors:true});
const unit=new T.BoxGeometry(1,1,1);
const ringCache=new Map();
const loft=(levels,n=8)=>{
 const key=n+':'+levels.join(';');
 if(ringCache.has(key))return ringCache.get(key);
 const p=[],ind=[];
 for(const [y,w,d,z=0] of levels)for(let i=0;i<n;i++){
  const a=2*Math.PI*i/n;
  p.push(Math.sin(a)*w,y,Math.cos(a)*d+z);
 }
 for(let j=0;j<levels.length-1;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+((i+1)%n),c=a+n,e=b+n;
  ind.push(a,b,c,b,e,c);
 }
 for(let i=1;i<n-1;i++){
  const k=(levels.length-1)*n;
  ind.push(0,i+1,i,k,k+i,k+i+1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ind);g.computeVertexNormals();
 ringCache.set(key,g);return g;
};
const top=loft([[.850,.145,.090],[.918,.147,.092],[1.04,.132,.088],[1.18,.154,.101],[1.316,.174,.093],[1.377,.164,.078],[1.414,.074,.056]],10);
const hips=loft([[.730,.113,.055],[.774,.151,.078],[.841,.148,.079],[.865,.129,.073]],8);
const neck=loft([[1.395,.044,.043],[1.502,.041,.048,.004]],8);
const head=loft([[1.465,.036,.039,.022],[1.493,.060,.056,.004],[1.551,.075,.071,.005],[1.603,.077,.07,.001],[1.658,.070,.063,-.004],[1.699,.038,.039,-.008]],10);
const hair=loft([[1.58,.072,.062,-.016],[1.62,.080,.074,-.008],[1.674,.072,.069,-.006],[1.707,.043,.047,-.008],[1.712,.020,.029,-.008]],10);
const cap=loft([[1.625,.084,.075,.003],[1.681,.078,.073,-.005],[1.711,.055,.058,-.01],[1.717,.025,.03,-.010]],10);
const trouser=loft([[-.757,.046,.043],[-.702,.048,.045],[-.53,.051,.048,-.010],[-.39,.053,.050,.014],[-.23,.061,.059,.005],[-.04,.079,.068]],8);
const bareLeg=loft([[-.755,.033,.032],[-.59,.043,.042,-.014],[-.42,.046,.044,.012],[-.23,.055,.050],[-.04,.064,.052]],8);
const shoe=loft([[-.806,.048,.112,.037],[-.789,.054,.121,.037],[-.760,.051,.115,.036],[-.721,.043,.058,.002]],10);
const sleeve=loft([[-.169,.053,.050],[-.138,.052,.051],[-.024,.057,.055],[.030,.043,.045]],8);
const arm=loft([[-.514,.020,.020],[-.377,.023,.026],[-.249,.036,.034,-.005],[-.107,.033,.035],[.016,.032,.034]],8);
const hand=loft([[-.607,.019,.013,.007],[-.576,.030,.018,.007],[-.522,.027,.020,.001],[-.485,.024,.019]],8);
const skirtG=loft([[.578,.159,.090],[.614,.158,.088],[.756,.146,.085],[.880,.128,.078]],12);
const bagG=loft([[-.153,.112,.054],[-.132,.135,.072],[.074,.136,.068],[.135,.108,.053],[.155,.065,.038]],8);
const lens=loft([[-.028,.025,.017],[0,.040,.027],[.022,.026,.014]],8);
const nose=loft([[-.023,.013,.016,-.003],[-.01,.017,.025],[.011,.010,.015],[.031,.008,.008,-.004]],8);

const studentShirt=loft([[.872,.139,.086],[.91,.149,.096,.008],[.95,.147,.099,.004],[1.019,.138,.092],[1.08,.141,.091],[1.152,.151,.096],[1.232,.164,.097],[1.333,.174,.092],[1.388,.155,.077],[1.417,.061,.054]],12);
const belt=loft([[.845,.145,.082],[.872,.143,.085]],10);
const schoolBag=loft([[-.152,.118,.064,-.008],[-.124,.138,.077,-.008],[-.02,.143,.07],[.086,.128,.063],[.131,.094,.05,.011],[.153,.044,.031,.02]],10);
const water=loft([[-.085,.022,.021],[-.07,.025,.024],[.052,.023,.023],[.067,.016,.017],[.078,.012,.013]],8);
const sweep=loft([[-.025,.030,.029],[0,.062,.047],[.037,.046,.035],[.069,.026,.023],[.079,.011,.012]],8);
function build(s){
 const {shirt='#dad4bc',pants='#323e4e',skin='#a66e50',hairColor='#302824',style='short',role='commuter',skirt=false,extra='',fit=1}=s;
 const student=role==='student';
 const P=[],N=[],Colors=[],Index=[],Weights=[],Indices=[];
 function part(g,c,x=0,y=0,z=0,xx=1,yy=1,zz=1,bone=0,angle=0){
  const p=g.attributes.position,n=g.attributes.normal,base=P.length/3;
  const a=anchors[bone], sn=Math.sin(angle),cs=Math.cos(angle);
  palette.set(c);
  for(let j=0;j<p.count;j++){
   const X=p.getX(j)*xx,Y=p.getY(j)*yy;
   P.push(a[0]+x+X*cs-Y*sn,a[1]+y+X*sn+Y*cs,a[2]+z+p.getZ(j)*zz);
   const nx=n.getX(j)/xx,ny=n.getY(j)/yy,nz=n.getZ(j)/zz;
   work.set(nx*cs-ny*sn,nx*sn+ny*cs,nz).normalize();
   N.push(work.x,work.y,work.z);
   let k=.91+.09*Math.max(0,n.getY(j));
   if(g===studentShirt&&p.getZ(j)>.045){
    // Subtle light/shade on the tuck and side seams, without a texture download.
    k*=.96+.06*Math.sin(X*28+Y*14)+.045*Math.sin(X*52-Y*37);
   }
   Colors.push(palette.r*k,palette.g*k,palette.b*k);
   let joint=bone,mix=0;
   if(bone===3||bone===4){joint=bone+2;mix=1-smooth(-.33,-.175,Y+y);}
   if(!bone&&student){joint=7;mix=smooth(.859,1.07,Y+y);}
   Index.push(bone,joint,0,0);Weights.push(1-mix,mix,0,0);
  }
  for(let j=0;j<g.index.count;j++)Indices.push(base+g.index.getX(j));
 }
 const box=(c,x,y,z,w,h,d,b=0,r=0)=>part(unit,c,x,y,z,w,h,d,b,r);
 function ribbon(points,width,color){
  for(let i=1;i<points.length;i++){
   const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i],dx=bx-ax,dy=by-ay;
   const len=Math.hypot(dx,dy),u=-dy/len*width/2,v=dx/len*width/2;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute([ax+u,ay+v,az,ax-u,ay-v,az,bx-u,by-v,bz,bx+u,by+v,bz],3));
   g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
   // Make the front face visible independent of the path direction.
   if(g.attributes.normal.getZ(0)<0){g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();}
   part(g,color);g.dispose();
  }
 }
 part(hips,pants);
 part(student?studentShirt:top,student?'#cec0ab':shirt,0,0,0,fit);
 if(student){
  part(belt,'#292a26');
  box('#b3a38a',.011,.860,.087,.037,.025,.012);
  box('#38342c',.012,.861,.095,.023,.013,.006);
  const tucks=[
    [[-.108,.88,.063],[-.092,.941,.080],[-.105,1.002,.071]],
    [[-.048,.881,.086],[-.059,.925,.095],[-.040,.969,.098]],
    [[.105,.885,.068],[.086,.931,.085],[.104,.984,.076]],
    [[.048,1.082,.091],[.073,1.133,.086],[.096,1.166,.080]]
  ];
  for(const points of tucks)ribbon(points,.010,'#b0a18a');
  for(const sign of [-1,1])ribbon([[sign*.132,.928,.058],[sign*.131,1.08,.055],[sign*.152,1.192,.052]],.007,'#c0af97');
 }
 part(neck,skin);part(head,skin,0,0,0,style==='bob'?.96:1);
 // Chiselled nose, ears, brows and lip line. Subtle enough for a normal chase-camera view.
 part(nose,skin,0,1.543,.074);
 for(const sign of [-1,1]){
  part(lens,skin,sign*.074,1.546,-.003,.35,1,.55);
  box('#4c392e',sign*.030,1.570,.073,.023,.007,.005,0,sign*.065);
  box(hairColor,sign*.030,1.585,.073,.026,.005,.005,0,-sign*.12);
 }
 box('#704635',0,1.517,.063,.026,.004,.006);
 if(style==='cap'){
  part(cap,s.cap||hairColor);part(lens,s.cap||hairColor,0,1.63,.097,1.90,.38,2.02);
 }else{
  part(hair,hairColor);
  if(style==='bob'||style==='bun'){
   part(lens,hairColor,0,1.588,-.067,1.67,2.24,1.16);
   if(style==='bun')part(lens,hairColor,.014,1.640,-.096,1.18,1.29,1.26);
  }else {
   if(student){
    part(sweep,hairColor,.025,1.653,.035,1.04,1,.78,0,-.30);
    part(sweep,'#382d26',-.023,1.662,.034,.83,.96,.65,0,-.25);
    part(sweep,'#211b19',-.046,1.650,.017,.68,.80,.72,0,.30);
   }else part(lens,hairColor,.027,1.671,.043,1.03,1.04,.77);
  }
 }
 const collared=role==='student'||role==='guard'||role==='commuter'||role==='enforcer';
 if(collared){
  const collar=role==='enforcer'?'#273e4f':student?'#e6d6c0':role==='guard'?'#ede4cd':'#a2a396';
  for(const sign of [-1,1])box(collar,sign*.038,1.368,.063,.031,.071,.012,0,sign*.62);
  box(collar,0,1.267,.101*1.04,.014,.159,.006);
  for(const y of [1.213,1.259,1.309])box('#b9b19a',0,y,.104,.009,.009,.008);
  box(student?'#d8c9b3':collar,-.078,1.239,.099,.060,.063,.009);
  if(student){
   ribbon([[-.041,1.382,.076],[-.052,1.317,.098],[-.035,1.250,.112],[.002,1.150,.114]],.014,'#395947');
   ribbon([[.042,1.381,.076],[.052,1.315,.097],[.031,1.244,.114],[.002,1.150,.115]],.014,'#395947');
   box('#394f46',.002,1.117,.111,.014,.050,.008);
   box('#435d4d',.004,1.079,.112,.038,.055,.012);
   box('#ded7bd',.004,1.078,.119,.030,.045,.004);
   box('#765342',.005,1.084,.122,.015,.015,.002);
   box('#7c8771',.006,1.065,.122,.019,.003,.002);
  }
 }
 const apron=role==='vendor'&&style!=='cap';
 if(apron){
  const dye='#6b5541';
  box(dye,0,1.019,.099,.208,.315,.023);
  for(const x of [-.073,.073])box(dye,x,1.245,.102,.023,.208,.012,0,.11*Math.sign(x));
  box('#a38761',.031,.975,.116,.086,.064,.009);
 }
 if(skirt)part(skirtG,pants);
 for(const b of [1,2]){
  part(skirt?bareLeg:trouser,skirt?skin:pants,0,0,0,1,1,1,b);
  if(skirt)part(lens,'#e0d7bd',0,-.696,.004,1.04,1.75,1.95,b);
  part(shoe,'#2d3030',0,0,0,1,1,1,b);
  box('#565651',0,-.773,.139,.077,.008,.024,b);
 }
 for(const b of [3,4]){
  part(arm,skin,0,0,0,1,1,1,b);part(sleeve,student?'#cec0ab':shirt,0,0,0,1,1,1,b);
  part(hand,skin,0,0,0,1,1,1,b);
  if(student){
   // Thumb and tapered fingertips make the raised hand read as an open palm.
   part(lens,skin,b===3?.029:-.029,-.556,.005,.34,.74,.48,b,b===3?-.38:.38);
   for(let i=0;i<4;i++)box(skin,(i-1.5)*.012,-.602+Math.abs(i-1.4)*.005,.007,.010,.049-Math.abs(i-1.4)*.009,.015,b,(i-1.5)*.045);
  }
 }
 if(extra==='pack'||extra==='delivery'||extra==='satchel'){
  const bag=extra==='delivery'?'#a74a37':student?'#39453b':'#65543f';
  if(extra==='satchel'){
   part(bagG,bag,-.205,.974,-.020,.67,.76,.83);
   box('#544a3e',-.01,1.18,.103,.015,.422,.01,0,-.57);
  }else{
   part(student?schoolBag:bagG,bag,0,1.14,-.145,extra==='delivery'?1.22:1,1,1.13);
   box('#aaa28d',0,1.165,-.222,.206,.009,.011);
   box(bag,-.006,1.063,-.218,.174,.087,.024);
   if(student){
    for(const sign of [-1,1]){
     const x=sign*.113;
     ribbon([[x,1.398,.045],[x*1.06,1.336,.077],[x*1.09,1.277,.086],[x*1.13,1.196,.080],[x*1.25,1.098,.062]],.032,'#3d4d40');
     box('#666d5b',x*1.105,1.240,.090,.032,.027,.012);
    }
    part(water,'#a9aa9f',-.134,1.112,-.156);
    part(lens,'#4e5450',-.134,1.190,-.156,.44,.42,.61);
    box('#a49266',.074,1.068,-.235,.012,.024,.008);
   }else for(const x of [-.119,.119])box(bag,x,1.219,.091,.032,.28,.020,0,-Math.sign(x)*.12);
  }
 }
 if(extra==='badge')box('#c5a062',-.090,1.26,.113,.047,.034,.009);
 if(extra==='vest'){
  for(const x of [-.106,.106]){
   box('#c4aa39',x,1.229,.103,.045,.26,.010,0,-Math.sign(x)*.14);
   box('#e4d6a0',x,1.127,.092,.042,.036,.017);
  }
 }
 if(extra==='cloth')box('#d4c7a8',-.125,1.291,.105,.067,.182,.020,0,.18);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(Colors,3));
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(Index,4));
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(Weights,4));
 geo.setIndex(Indices);
 geo.computeBoundingSphere();
 return geo;
}
function rig(geo){
 const mesh=new T.SkinnedMesh(geo,clothMaterial);
 const bones=anchors.map((a,i)=>{const b=new T.Bone(),p=anchors[parents[i]]||[0,0,0];b.position.set(a[0]-p[0],a[1]-p[1],a[2]-p[2]);return b;});
 for(let i=1;i<bones.length;i++)bones[parents[i]].add(bones[i]);
 mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));
 // The aligned rig fits the bind-pose bounds; allow for an extended hailing arm.
 mesh.boundingSphere=geo.boundingSphere.clone();
 mesh.boundingSphere.radius+=.38;
 return {mesh,legs:bones.slice(1,3),arms:bones.slice(3,5),elbows:bones.slice(5,7),torso:bones[7]};
}
function studentPose(r,t,{step=0,walk=0,hail=false,seed=0}={}){
 const lean=Math.sin(t*.62+seed)*.035;
 const cycle=((t+seed*.27)%4.15+4.15)%4.15;
 const lift=hail?smooth(.04,.52,cycle)*(1-smooth(1.68,2.12,cycle)):0;
 // Idle weight mostly on one leg, with opposing shoulder rotation on the stride.
 const rest=1-walk;
 r.torso.rotation.set(.018+step*.035,-step*.20+rest*.035,(.047+lean)*rest+step*.024);
 r.legs[0].rotation.set(step*.79-.062*rest,-.031*rest,-.011*rest);
 r.legs[1].rotation.set(-step*.79+.045*rest,.085*rest,.064*rest);
 r.arms[0].rotation.set(-step*.61-.11*rest,.04,-.077-.019*rest);
 r.arms[1].rotation.set(step*.62-.06-.28*lift,-.11*lift,.084+1.58*lift);
 r.elbows[0].rotation.set(-.15-.065*rest,0,-.04);
 r.elbows[1].rotation.set(-.12-.32*lift,-.31*lift,(.10+.61*lift)+(Math.sin(t*7+seed)*.18*lift));
 return lift;
}
window.UBeltPeople={build,rig,studentPose};
})();
