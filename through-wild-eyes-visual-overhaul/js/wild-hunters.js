// An airborne hunter and a ground stalker. Each is a single skinned draw
// in metres, with an independent terrain shadow. Both face local -Z.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {contour, patch, section, claw} from './ronin-wildlife/anatomy.js?v=37dcc9346c';
import {surfaceDetail} from './ronin-wildlife/surfaces.js?v=37dcc9346c';

const {abs, sin, cos, PI, max, min} = Math;
const sides=[-1,1];
const clamp=x=>max(0,min(1,x));
const smooth=x=>(x=clamp(x),x*x*(3-2*x));
const ink=0x251f20, ivory=0xffecd0, glint=0xfffcf2;

// Author sections in the rest frame. The two nearest joints share each
// transition, keeping upper arms and legs joined as the pose changes.
function builder(low) {
  const positions=[], colours=[], indices=[], weights=[], joints=[], bones=[];
  function joint(name, parent, x=0, y=0, z=0) {
    const b=new T.Bone();
    b.name=name;
    b.position.set(x,y,z);
    if(parent)parent.add(b);
    bones.push(b);
    return b;
  }
  function part(anchor,g,tone) {
    const p=g.attributes.position,n=g.attributes.normal,k=positions.length/3;
    const c=new T.Color();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      positions.push(x,y,z);
      c.set(typeof tone==='function'?tone(x,y,z):tone);
      c.multiplyScalar((.91+.09*n.getY(i))*(1+.042*sin(x*405+z*537+y*285)));
      colours.push(c.r,c.g,c.b);
      const a=typeof anchor==='function'?anchor(x,y,z):anchor;
      if(Array.isArray(a)){
        const w=clamp(a[2]);
        joints.push(bones.indexOf(a[0]),bones.indexOf(a[1]),0,0);
        weights.push(1-w,w,0,0);
      } else {
        joints.push(bones.indexOf(a),0,0,0);
        weights.push(1,0,0,0);
      }
    }
    for(const i of g.index.array)indices.push(k+i);
    g.dispose();
  }
  function oval(b,c,x,y,z,w,h,d,tilt=0){
    part(b,new T.SphereGeometry(1,low?7:11,low?4:7)
      .scale(w,h,d).rotateZ(tilt).translate(x,y,z),c);
  }
  function stroke(b,c,path,r){
    part(b,claw(path,r,low?3:5),c);
  }
  function bind(name,coat){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide});
    if(!low)surfaceDetail(mat,coat,.115);
    const root=new T.SkinnedMesh(g,mat);
    root.name=name;
    root.add(bones[0]);
    root.bind(new T.Skeleton(bones));
    // A conservative local bound includes every wing or tail pose. Never
    // ask the CPU to reskin the animal to calculate visibility.
    root.boundingSphere=new T.Sphere(new T.Vector3(),1);
    return root;
  }
  return {joint,part,oval,stroke,bind};
}

// Cambered vanes, overlapping at the root and splayed at the tip. The
// paired dark bars on the primaries and tail read from above and below.
function vane(low,x,y,z,dx,dz,width,lift) {
  const len=Math.hypot(dx,dz);
  return patch(low?6:10,low?2:4,(t,u)=>{
    const half=width*(.58+.42*sin(PI*t))*(1-.5*t**7);
    const v=(u*2-1)*half;
    const edge=t-.055*t**6*(2*u-1)**2;
    return [x+edge*dx+v*dz/len,y+lift*t*t+.009*sin(t*PI)-.004*(2*u-1)**2,
      z+edge*dz-v*dx/len];
  });
}

function raptor(low){
  const {joint,part,oval,stroke,bind}=builder(low);
  const body=joint('Breast'),head=joint('Brow',body,0,.021,-.128);
  const fan=joint('Tail fan',body,0,0,.094);
  const feet=joint('Talons',body,0,-.03,.049);
  const wings=[];
  const brown=0x68402d, sable=0x382a28, rust=0xb27042, buff=0xe6c6a1;
  const detail=low?.67:1.04;
  const breast=[
    [-.174,.016,.002,.003],[-.137,.017,.043,.047],[-.087,.002,.062,.064],
    [-.024,-.005,.072,.071],[.041,-.004,.061,.055],[.114,.001,.04,.035],
    [.172,.003,.011,.009]
  ];
  part(body,contour(breast,detail,22),(x,y,z)=>
    y>.006?brown:y>-.022?rust:y<-.048&&cos(146*z+abs(x)*55)>.38?brown:buff);
  part(head,contour([
    [-.228,.019,.01,.01],[-.212,.029,.036,.032],[-.18,.032,.049,.05],
    [-.149,.032,.046,.049],[-.118,.029,.034,.033]
  ],detail,22),(x,y,z)=>y>.052?brown:y<.016?ivory:y>.03+.16*(z+.2)?sable:rust);
  // A golden cere gives way to a dark, downturned bill.
  oval(head,0xe8af40,0,.02,-.219,.022,.017,.021);
  part(head,contour([
    [-.262,-.007,.0003,.001],[-.259,.009,.006,.015],[-.25,.019,.012,.014],
    [-.235,.019,.018,.018],[-.224,.015,.019,.014]
  ],detail,14),(x,y,z)=>y>.024?0x63504a:ink);
  for(const s of sides) {
    oval(head,ink,s*.031,.033,-.21,.011,.012,.01);
    oval(head,0xf7b139,s*.034,.034,-.215,.008,.008,.007);
    oval(head,0x14100f,s*.035,.034,-.219,.005,.006,.005);
    oval(head,glint,s*.036,.037,-.223,.0017,.0017,.0017);
    stroke(head,buff,[[s*.021,.04,-.222],[s*.045,.049,-.203],[s*.045,.045,-.157]],.0053);
    oval(head,sable,s*.018,.026,-.229,.002,.002,.004);
    oval(feet,0xdda544,s*.025,-.049,.077,.012,.011,.03);
    for(let k=-1;k<=1;k++)
      stroke(feet,ink,[[s*.025+k*.005,-.05,.09],[s*.027+k*.008,-.059,.113],
        [s*.028+k*.006,-.065,.101]],.003);
    const arm=joint(s<0?'Left arm':'Right arm',body,s*.043,.009,-.034);
    const hand=joint(s<0?'Left wrist':'Right wrist',arm,s*.303,.012,-.031);
    wings.push({arm,hand,s});
    const flex=x=>abs(x)<.096?[body,arm,smooth((abs(x)-.022)/.074)]:
      [arm,hand,smooth((abs(x)-.285)/.126)];
    // The wing section changes angle along the leading edge. Its thick
    // root closes over the body, then narrows into the wrist.
    const shape=[
      [.018,.005,-.014,.097,.031],[.114,.018,-.008,.11,.032],
      [.236,.019,-.011,.106,.026],[.351,.022,-.038,.094,.02],
      [.442,.021,-.044,.083,.015],[.57,.018,-.076,.024,.006],
      [.62,.015,-.084,.001,.001]
    ];
    part(flex,patch(low?13:26,low?10:16,(u,v)=>{
      const [x,y,z,w,h]=section(shape,u),a=-v*2*PI*s;
      return [s*x,y+h*sin(a)-w*cos(a)*.075,z+w*cos(a)];
    },true),(x,y,z)=>y<.011?buff:z<-.075?sable:
      cos(125*abs(x)+z*12)>.52?rust:brown);
    for(let i=0;i<10;i++){
      const x=.052+i*.033;
      part(flex,vane(low,s*x,.006+i*.0007,-.026,s*(.026+.005*i),.194-.00047*i*i,.029,-.019),
        (x,y,z)=>z>.13?ink:z>.098?buff:z>.076?brown:i%2?rust:0x935736);
    }
    // The longest primaries form five dark fingers at each wingtip.
    const tips=[[.755,-.14],[.791,-.077],[.781,-.009],[.756,.052],[.71,.11],
      [.656,.151],[.594,.174],[.536,.18],[.486,.174],[.446,.155]];
    for(const [i,[x,z]] of tips.entries()){
      const base=.433-.014*i;
      part(flex,vane(low,s*base,.019-i*.0012,-.099+i*.011,s*(x-base),
        z+.099-i*.011,.033+i*.00056,.043-.0065*i),
        (x,y,z)=>abs(x)>.62 || z>.114?(i%2?sable:ink):
          abs(x)>.542||z>.069?buff:i%2?brown:0x74503b);
    }
  }
  for(let i=-5;i<=5;i++){
    const tip=.346-.0013*i*i;
    part(fan,vane(low,i*.004,.001-abs(i)*.001,.098,i*.017,tip-.098,.021,-.006),
      (x,y,z)=>z>tip-.015?buff:z>tip-.063?ink:cos(103*z)>.3?0x8c5e44:brown);
  }
  const root=bind('Raptor','feather');
  function animate(t,p={}) {
    const flap=clamp(p.flap||0),flare=clamp(p.flare||0),dive=clamp(p.dive||0);
    const bank=p.bank||0,pitch=p.pitch||0,quiet=p.reduced?.35:1;
    const beat=t*14.8,stroke=sin(beat)*flap*quiet;
    body.rotation.set(pitch,0,bank,'ZXY');
    body.position.y=.006*stroke;
    head.rotation.set(-pitch*.67-.19-dive*.08,p.look||0,-bank*.72,'ZYX');
    for(const {arm,hand,s} of wings){
      const float=.018*sin(2.6*t+s)*quiet;
      arm.rotation.set(.06*flare,s*(-.34*dive+.06*flare),
        s*(.074+.51*stroke+float+.12*flare-.064*dive)-.065*bank,'YZX');
      hand.rotation.set(.14*flare+.1*stroke,s*(-.58*dive-.19*flap*quiet*max(0,cos(beat))+.13*flare),
        s*(-.1-.31*flap*cos(beat)*quiet+.044*flare));
    }
    fan.scale.x=1+.52*flare-.41*dive;
    fan.rotation.set(-.24*flare+.045*stroke,.2*bank,.06*sin(2*t)*quiet);
    feet.rotation.x=1.09*flare;
  }
  return {root,animate};
}

// A short-haired tabby. Blend each section into the next joint so that
// the leg can fold up under the body without the paws losing the ground.
function cat(low){
  const {joint,part,oval,stroke,bind}=builder(low);
  const body=joint('Spine');
  const head=joint('Head',body,0,.222,-.176);
  const legs=[],ears=[],tail=[];
  const saddle=0xa66b43,stripe=0x4d3328,sand=0xd2975d;
  const detail=low?.65:1;
  const trunk=[
    [-.212,.201,.031,.04],[-.175,.202,.051,.066],[-.12,.184,.069,.083],
    [-.047,.174,.069,.077],[.042,.182,.056,.066],[.133,.191,.069,.071],
    [.175,.19,.059,.065],[.211,.19,.024,.037],[.216,.19,.002,.005]
  ];
  part(body,contour(trunk,low?.93:1.45,low?16:21),(x,y,z)=>{
    if(y<.133 || z<-.137 && y<.19)return ivory;
    if(y>.228 && abs(x)<.017)return stripe;
    const tick=cos(z*116+.71*sin(y*41)+abs(x)*34);
    return tick>.39&&y>.17?stripe:y>.187?saddle:sand;
  });
  const skull=[
    [-.267,.207,.006,.007],[-.257,.215,.028,.021],[-.234,.222,.046,.043],
    [-.202,.229,.056,.054],[-.17,.227,.049,.048],[-.145,.22,.033,.03]
  ];
  part(head,contour(skull,low?.85:1.16,21),(x,y,z)=>{
    if(y<.205 || abs(x)<.009 && z<-.233 && y<.237)return ivory;
    const mark=abs(x)+.38*(z+.25);
    if(y>.242 && cos(210*mark)>.24 || abs(y-.21-.14*(z+.24))<.006 && abs(x)>.032)
      return stripe;
    return y>.245?saddle:sand;
  });
  // The cheek pads, upturned eyes, paired whisker fans and inner ear
  // recesses stay attached to the skull even at a full head turn.
  for(const s of sides){
    oval(head,ivory,s*.013,.206,-.252,.019,.014,.015);
    oval(head,ink,s*.026,.232,-.248,.014,.011,.009,s*.28);
    oval(head,0xc4ca65,s*.026,.232,-.251,.011,.009,.008,s*.28);
    oval(head,0x18201d,s*.026,.232,-.258,.0037,.0078,.003);
    oval(head,glint,s*.022,.235,-.26,.002,.002,.002);
    for(let i=0;i<(low?3:6);i++){
      const rise=.008*(i-(low?1:2.5));
      stroke(head,ivory,[[s*.02,.206+rise*.24,-.26],[s*.046,.207+rise*.63,-.272],
        [s*(.087-.004*abs(i-2)),.199+rise,-.253]],.00056);
    }
    const ear=joint(s<0?'Left ear':'Right ear',head,s*.035,.034,-.021);
    ears.push({s,ear});
    part(ear,patch(6,low?8:14,(u,v)=>{
      const a=-v*2*PI;
      return [s*(.034+.027*u)+.026*(1-.96*u**1.18)*cos(a),.249+.065*u,
        -.2+.018*u+.022*(1-u)*sin(a)+.011*max(0,-sin(a))**3*(1-u)];
    },true),(x,y,z)=>y>.309?stripe:z<-.205+.24*(y-.249)&&y>.264?0xbf7861:saddle);
    for(const hind of [true,false]){
      const x=s*.044,z=hind?.142:-.142;
      const id=(s<0?'Left ':'Right ')+(hind?'hind':'fore');
      // Joint translations are relative to the belly. The lower leg
      // follows an independent planted toe while the elbow folds back.
      const knee=joint(id+' bend',body,x,.116,z);
      const ankle=joint(id+' ankle',body,x,.058,z);
      const paw=joint(id+' paw',body,x,.016,z);
      legs.push({s,hind,knee,ankle,paw});
      const limb=hind?
        [[.019,0,.012,.015],[.058,.025,.019,.021],[.086,.007,.023,.027],
          [.119,-.017,.032,.041],[.168,-.003,.037,.055],[.215,0,.022,.034]]:
        [[.018,0,.013,.016],[.057,.003,.016,.016],[.086,.012,.017,.019],
          [.118,.018,.022,.027],[.166,.005,.029,.042],[.211,0,.025,.033]];
      part((x,y)=>y<.058?[paw,ankle,clamp((y-.024)/.034)]:
        y<.116?[ankle,knee,(y-.058)/.058]:[knee,body,smooth((y-.116)/.083)],
        patch(low?10:16,low?8:13,(u,v)=>{
          const [h,d,w,r]=section(limb,u);
          return [x+w*cos(2*PI*v),h,z+d-r*sin(2*PI*v)];
        },true),(x,y)=>y<.044?ivory:cos(y*144+x*27)>.48?stripe:y>.102?saddle:sand);
      oval(paw,ivory,x,.016,z-.009,.021,.016,.03);
      if(!low)for(let i=-1;i<=1;i++)
        oval(paw,ivory,x+i*.011,.01,z-.032,.008,.009,.011);
    }
  }
  oval(head,0x954e48,0,.213,-.268,.009,.006,.005);
  stroke(head,stripe,[[0,.208,-.267],[0,.201,-.265],[0,.198,-.259]],.0012);
  // A continuous ringed tail with a travelling, damped tip curl.
  const spacing=.055;
  for(let i=0;i<6;i++)
    tail.push(joint('Tail '+i,i?tail[i-1]:body,0,i?0:.206,i?spacing:.192));
  part((x,y,z)=>{
    const f=max(0,min(5,(z-.192)/spacing-.5)),i=Math.floor(f);
    return [tail[i],tail[min(i+1,5)],f-i];
  },patch(low?23:37,low?7:11,(t,u)=>{
    const r=(.021-.006*t)*(1-t**32);
    return [r*cos(2*PI*u),.206+r*sin(2*PI*u),.192+.33*t];
  },true),(x,y,z)=>z>.469||sin(151*z)>.13?stripe:sand);

  const root=bind('Tabby','fur');
  let lastT=0,cycle=0;
  function animate(t,p={}) {
    const speed=max(0,p.speed||0),quiet=p.reduced?.36:1;
    const low=clamp(p.crouch||0),move=smooth(speed/.3);
    const dt=min(.12,max(0,t-lastT));
    if(t<lastT)cycle=0;
    lastT=t;
    const step=.121-.023*low+.091*smooth((speed-1)/2.6);
    const contact=.63-.33*smooth((speed-.84)/2.3);
    cycle=(cycle+min(5.6,speed*contact/step)*dt)%1;
    const wave=2*PI*cycle;
    const sway=.006*move*sin(wave)*quiet;
    const height=-.048*low+.004*move*sin(2*wave)*quiet+.0016*sin(3.1*t)*quiet;
    body.position.set(sway,height,0);
    head.position.y=.222-.008*low-.002*move*sin(2*wave);
    head.position.z=-.176-.016*low;
    head.rotation.set(.04+.014*sin(4*t)*quiet+(p.pitch||0),p.look||0,.025*quiet*sin(2*t));
    for(const {s,ear} of ears){
      const flick=max(0,cos(3.8*t+s*1.6))**18;
      ear.rotation.set(-.07*low+.32*flick*quiet,s*(.28+.43*flick*quiet),-s*.18*low);
    }
    for(const {s,hind,knee,ankle,paw} of legs){
      // During the stance the toe moves backwards at walking speed.
      // The short swing clears the grass, with the paw landing first.
      const phase=(cycle+(s<0?.5:0)+(hind?.27+.23*smooth(speed/1.8):0))%1;
      const u=clamp((phase-contact)/(1-contact));
      const swing=move*sin(PI*u);
      const dz=step*move*(phase<contact?phase/contact-.5:.5-smooth(u));
      const lift=(.032-.012*low)*swing;
      const z=hind?.142:-.142;
      paw.position.set(s*.044-sway,.016-height+lift,z+dz);
      paw.rotation.x=-.21*swing;
      ankle.position.set(s*.044-.8*sway,.058-.69*height+.84*lift,z+.82*dz+.009*swing);
      knee.position.set(s*.044-.35*sway,.116-.18*height+.55*lift,
        z+.45*dz+(hind?-1:1)*(.019*low+.011*swing));
    }
    for(let i=0;i<tail.length;i++){
      tail[i].rotation.set((i===0?.39:i<3?.055:-.22)+.045*sin(3*t-i*.7)*quiet,
        .138*sin(t*1.98-i*.63)*quiet+.05*sin(wave-i*.33)*move,0);
    }
  }
  return {root,animate};
}

// Distance fields on a small local texture soften the edge without a
// screen-space blur, shadow-map render or dependency on document/canvas.
function shadowMesh(air){
  const size=96,bytes=new Uint8Array(size*size*4);
  const w=air?1.75:.41,h=air?.87:.77;
  for(let i=0;i<size*size;i++){
    const x=abs(((i%size+.5)/size-.5)*w);
    const z=(.5-(Math.floor(i/size)+.5)/size)*h;
    let a;
    if(air){
      const trunk=(1-Math.hypot(x/.078,(z+.02)/.243))*.08;
      const fan=min(z-.075,.346-z-x*.23,.019+.29*z-x);
      const edge=.145-.03*x-.46*max(0,x-.464);
      const fingers=.756+.032*cos(z*96);
      const feathers=min(edge-abs(z+.04*x),fingers-x);
      a=smooth(.5+max(trunk,fan,feathers)*14);
    } else a=clamp(1-(x/.158)**2-(z/.33)**2)**1.66;
    bytes[4*i]=bytes[4*i+1]=bytes[4*i+2]=255;
    bytes[4*i+3]=Math.round(a*255);
  }
  const map=new T.DataTexture(bytes,size,size);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const m=new T.MeshBasicMaterial({color:0x241e23,map,transparent:true,depthWrite:false,
    opacity:air?.32:.52,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const shadow=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-PI/2),m);
  shadow.name=air?'Raptor shadow':'Tabby shadow';
  return shadow;
}

// pose supplies speed in m/s, bank/pitch/look in radians and normalised
// flap/dive/flare/crouch weights. Caller owns both world transforms.
export function createHunter(kind,low=false){
  if(kind!=='cat' && kind!=='raptor')throw new Error('Unknown hunter '+kind);
  const air=kind==='raptor';
  const {root,animate}=air?raptor(low):cat(low);
  const shadow=shadowMesh(air);
  function dispose(){
    root.removeFromParent();
    root.geometry.dispose();
    root.material.dispose();
    root.skeleton.dispose();
    shadow.removeFromParent();
    shadow.geometry.dispose();
    shadow.material.map.dispose();
    shadow.material.dispose();
  }
  animate(0);
  return {root,shadow,animate,dispose};
}
