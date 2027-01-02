import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// A sulphur-crested cockatoo, in child-height units. +Z is the beak direction.
// Static details share one indexed, vertex-coloured mesh per moving part.
const { sin, cos, PI, max, min } = Math;
const mix = (a,b,t) => a+(b-a)*t;
const v = (...xyz) => new T.Vector3(...xyz);
const white = 0xfffdf3, ivory = 0xf1eee7, shade = 0xc2c6cb;
function group(parent,x=0,y=0,z=0) {
  const g = new T.Group();
  parent.add(g); g.position.set(x,y,z);
  return g;
}
class Plumage {
  p=[]; c=[]; i=[];
  point(pt,color) {
    this.p.push(pt.x,pt.y,pt.z);
    this.c.push(color.r,color.g,color.b);
  }
  link(start,count,reverse=false) {
    for (let i=0; i<count; i++) {
      const a=start+i, b=start+(i+1)%count;
      if (reverse) this.i.push(a,a+count,b,b,a+count,b+count);
      else this.i.push(a,b,a+count,b,b+count,a+count);
    }
  }
  oval(x,y,z,rx,ry,rz,color,tilt=0,yaw=0,segments=12,rows=8) {
    const start=this.p.length/3;
    const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
    for (let i=0; i<=rows; i++) {
      const a=PI*(i/rows-.5), r=max(.001,cos(a));
      const col=new T.Color(color).multiplyScalar(.94+.06*sin(a));
      for(let j=0; j<segments; j++) {
        const b=j*2*PI/segments;
        const pos=v(rx*r*sin(b),ry*sin(a),rz*r*cos(b)).applyQuaternion(q);
        this.point(pos.add(v(x,y,z)),col);
      }
      if (i) this.link(start+(i-1)*segments,segments);
    }
  }
  // Each station gives centre, half-width and half-thickness.
  plume(stations,base,tip=base,width=v(1,0,0),n=8) {
    const start=this.p.length/3;
    const line=stations.map(a=>v(...a));
    stations.forEach((s,k)=>{
      const d=line[min(k+1,line.length-1)].clone().sub(line[max(k-1,0)]).normalize();
      const side=d.clone().cross(width).normalize();
      const across=side.clone().cross(d);
      const col=new T.Color(base).lerp(new T.Color(tip),k/(line.length-1));
      for(let j=0;j<n;j++){
        const a=j*2*PI/n;
        const pt=line[k].clone().addScaledVector(across,s[3]*cos(a))
          .addScaledVector(side,(s[4]??s[3])*sin(a));
        this.point(pt,col.clone().multiplyScalar(1-.12*Math.abs(cos(a))));
      }
      if(k) this.link(start+(k-1)*n,n);
    });
  }
  geometry(roundTo) {
    const g=new T.BufferGeometry();
    g.setIndex(this.i);
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    g.computeVertexNormals();
    if(roundTo){
      const {position,normal}=g.attributes;
      const pt=v(), n=v();
      for(let i=0;i<position.count;i++){
        pt.fromBufferAttribute(position,i);
        n.fromBufferAttribute(normal,i);
        const guide=roundTo(pt);
        if(!guide) continue;
        guide.normalize();
        const k=T.MathUtils.smoothstep(guide.dot(n),-.25,.7);
        n.lerp(guide,.81*k).normalize();
        normal.setXYZ(i,n.x,n.y,n.z);
      }
    }
    return g;
  }
}
function mesh(parent,g,mat) {
  const m=new T.Mesh(g,mat);
  m.castShadow=m.receiveShadow=true;
  parent.add(m); return m;
}

// Wing coordinates run from the shoulder to the last primary (u) and
// from the leading edge to the trailing edge (v). The folded and spread
// poses share every vertex, including the overlapping feather layers.
function wingGeometry(open) {
  const shell=new Plumage();
  const leading = open
    ? [[.31,.21,.74],[.84,.29,.95],[1.66,.34,.98],[2.26,.36,1.18],[2.65,.35,1.17],[2.98,.30,1.08],[3.28,.27,.91]]
    : [[.19,.65,.36],[.47,.59,.69],[.66,.46,.86],[.78,.26,.92],[.82,.045,.82],[.80,-.21,.59],[.65,-.43,.20]];
  const trailing = open
    ? [[.43,.03,-1.19],[.95,.04,-1.39],[1.48,.03,-1.44],[2.03,-.02,-1.30],[2.58,-.08,-1.08],[3.34,-.15,-1.05],[4.13,-.17,-.74],[4.66,-.10,-.02],[4.16,.07,.77]]
    : [[.29,.54,-.98],[.42,.49,-1.23],[.48,.44,-1.52],[.52,.36,-1.79],[.55,.27,-1.98],[.53,.15,-2.17],[.55,.02,-2.18],[.61,-.17,-1.84],[.64,-.44,-1.16]];
  const curve=(pts,t)=>{
    const f=t*(pts.length-1), k=max(0,min(pts.length-2,Math.floor(f)));
    return v(...pts[k]).lerp(v(...pts[k+1]),f-k);
  };
  function skin(u,t,h) {
    const p=curve(leading,u).lerp(curve(trailing,u),t);
    const arch=(open ? .15 : .23)*sin(PI*t)*(1-.55*u);
    if(open) p.y+=h+arch;
    else {
      p.x+=(h+arch)*(.52+.48*sin(PI*u));
      p.y+=(h+arch)*.72*cos(PI*u);
    }
    return p;
  }
  // The rounded leading edge carries the breast into the wing.
  for(let row=0;row<=14;row++){
    const u=row/14;
    const start=shell.p.length/3, radius=.176*(1-.58*u);
    for(let k=0;k<10;k++) {
      const a=k*PI/5, f=.195+.222*cos(a);
      shell.point(skin(u,f,radius*sin(a)),new T.Color(sin(a)>.05?white:ivory));
    }
    if(row) shell.link(start-10,10);
  }
  for(let k=0;k<8;k++) shell.i.push(140,141+k,142+k);
  function layer(count,from,to,lift,thickness,base,tip) {
    for(let j=0;j<count;j++){
      const u=(j+.5)/count;
      const extent=to-(j%2)*.012;
      const long=to===1 && u>.59;
      const outline=long?[.38,.83,.96,.90,.67,.42,.04]:[.44,.92,1,.94,.78,.51,.05];
      const stations=long?[0,.2,.42,.62,.83,.95,1]:[0,.22,.49,.72,.87,.966,1];
      stations.forEach((t,row)=>{
        const s=shell.p.length/3;
        for(let k=0;k<6;k++){
          const a=2*PI*k/6, w=cos(a), top=sin(a);
          const gap=long?1-.37*max(0,(t-.6)/.4):1;
          const span=u+w*(.688/count)*outline[row]*gap;
          const along=mix(from,extent,t);
          const h=lift*(.78+.22*min(1,t*4))+thickness*top*outline[row]+w*.018-.013*w*w+.047*(to<.59?1:0)*sin(PI*t);
          const p=skin(span,along,h);
          const col=new T.Color(base).lerp(new T.Color(tip),t);
          if (top<-.2 && to===1) col.lerp(new T.Color(0xffdf6b),.77);
          col.multiplyScalar((1-.14*w*w)*(j%3===1?.976:1));
          shell.point(p,col);
        }
        if (row) shell.link(s-6,6,true);
      });
    }
  }
  layer(16,.14,1,0,.049,0xbbbcc3,white);
  layer(13,.13,.72,.062,.056,0xc4c7ce,0xfffef4);
  layer(10,.079,.508,.121,.068,0xdadbe0,white);
  return shell.geometry();
}

function wingPair(body,mat) {
  const g=wingGeometry(false), spread=wingGeometry(true);
  const p=g.attributes.position,n=g.attributes.normal;
  const rest=p.array.slice(), normals=n.array.slice();
  const open=spread.attributes.position.array, out=spread.attributes.normal.array;
  p.setUsage(T.DynamicDrawUsage); n.setUsage(T.DynamicDrawUsage);
  g.boundingSphere=new T.Sphere(v(),5.2);
  mesh(body,g,mat);
  mesh(body,g,mat).scale.x=-1;
  let moving=true;
  return (flight,phase,intensity)=>{
    if(flight===0 && !moving) return;
    moving=flight>0;
    const flap=flight*(.115+intensity*.61*sin(phase));
    const wrist=flight*(-.10+intensity*.47*sin(phase-1.18));
    const c=cos(flap), s=sin(flap), cw=cos(wrist), sw=sin(wrist);
    // Blend around the wrist hinge, then rotate the entire span at the shoulder.
    for(let i=0;i<open.length;i+=3) {
      const x=mix(rest[i],open[i],flight), y=mix(rest[i+1],open[i+1],flight);
      const weight=min(1,max(0,(open[i]-1.85)*1.42))*flight;
      const dx=x-2.27, dy=y-.31;
      const a=x-.48+weight*((cw-1)*dx-sw*dy), b=y-.23+weight*(sw*dx+(cw-1)*dy);
      p.array[i]=.48+c*a-s*b;
      p.array[i+1]=.23+s*a+c*b;
      p.array[i+2]=mix(rest[i+2],open[i+2],flight);
      const nx=mix(normals[i],out[i],flight), ny=mix(normals[i+1],out[i+1],flight);
      const na=nx+weight*((cw-1)*nx-sw*ny), nb=ny+weight*(sw*nx+(cw-1)*ny);
      n.array[i]=c*na-s*nb;
      n.array[i+1]=s*na+c*nb;
      n.array[i+2]=mix(normals[i+2],out[i+2],flight);
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}
function trunk(body,mat) {
  const b=new Plumage();
  b.oval(0,-.015,.02,.747,.88,1.48,0xf8f5eb,0,0,20,15);
  b.oval(0,-.025,.76,.715,.832,.923,white,0,0,16,13);
  b.oval(0,.014,1.19,.587,.618,.77,ivory,0,0,14,11);
  b.oval(0,.08,-1.01,.52,.565,.70,ivory,0,0,12,8);
  for (let k=-3;k<=3;k++) {
    const a=k/3;
    b.plume([[a*.28,.48,-.49,.106,.12],[a*.405,.47,-.84,.146,.11],
      [a*.433,.298,-1.36+.10*a*a,.113,.074],[a*.403,.222,-1.62+.15*a*a,.012,.012]],
      shade,white,v(1,0,0),6);
  }
  for(const side of [-1,1]) {
    // Frilled nape and overlapping cheek feathers.
    for(let j=0;j<3;j++) {
      const x=side*(.44+j*.067), y=.40-j*.255;
      b.plume([[x,y,1.475,.11,.086],[x+side*.11,y-.005,1.26,.18,.118],
        [x+side*.147,y-.04,1.051,.136,.094],[x+side*.144,y-.085,.877,.01,.01]],
        0xdadadd,white,v(0,1,0));
    }
  }
  mesh(body,b.geometry(p=>p.z<-.84?null:v(p.x*1.3,p.y,(p.z-.15)*.33)),mat);
  const tail=group(body,0,.035,-1);
  const t=new Plumage();
  for(let k=-4;k<=4;k++){
    const u=k/4, len=1.94-.265*u*u;
    const h=.095-.112*u*u;
    t.plume([[u*.25,0,.18,.074,.05],[u*.375,h*.67,-.54,.156,.089],
      [u*.46,h,-.69*len,.139,.06],[u*.47,h+.035,-.939*len,.11,.042],
      [u*.445,h+.044,-len,.024,.012]],0xf1cd6d,k%2?0xfff8d9:white);
  }
  mesh(tail,t.geometry(),mat);
  return tail;
}
function face(head,mat) {
  const b=new Plumage();
  b.oval(0,0,0,.717,.721,.752,white,0,0,22,15);
  b.oval(0,.443,-.05,.533,.317,.557,white,0,0,16,9);
  for (const side of [-1,1]) {
    b.oval(side*.389,-.178,.093,.345,.413,.472,0xfffcf0,0,side*.17,14,10);
    b.oval(side*.65,-.13,-.075,.103,.177,.231,0xffdf84,-.47,side*.177,10,6);
    b.oval(side*.679,-.104,-.058,.079,.149,.218,0xfff4c8,-.48,side*.17,10,6);
    b.oval(side*.32,-.15,.412,.206,.28,.209,white,-.13,side*.24);
  }
  // The upper bill curls down over a separately hinged jaw.
  b.plume([[0,-.164,.523,.255,.20],[0,-.128,.673,.301,.214],
    [0,-.138,.805,.274,.194],[0,-.20,.976,.212,.143],
    [0,-.317,1.044,.143,.088],[0,-.452,1.045,.084,.055],
    [0,-.548,.987,.013,.014]],0x505060,0x131928,v(1,0,0),14);
  b.oval(0,-.319,.756,.238,.065,.202,0x221626,.05);
  for(const s of [-1,1]) {
    b.oval(s*.163,.002,.801,.044,.035,.061,0x272936,.505,s*.42,8,5);
    b.oval(s*.169,.021,.805,.033,.026,.038,0x141827,.53,s*.42,8,5);
  }
  mesh(head,b.geometry(p=>p.z>.55&&p.y<.09&&Math.abs(p.x)<.30?null:p),mat);
  const lower=group(head,0,-.303,.602), j=new Plumage();
  j.plume([[0,-.009,-.098,.165,.123],[0,-.084,.085,.254,.173],
    [0,-.088,.236,.202,.119],[0,-.034,.363,.086,.063],
    [0,-.005,.386,.025,.016]],0x2d3243,0x474958);
  j.oval(0,.006,.191,.142,.041,.123,0xa6555c,0,0,9,5);
  mesh(lower,j.geometry(),mat);
  const eyes=[];
  const glass=mat.clone(); glass.roughness=.34;
  for(const s of [-1,1]){
    const eye=group(head,s*.455,.088,.497), e=new Plumage();
    eye.rotation.y=s*.849;
    e.oval(0,0,0,.181,.197,.061,0x939ba8,0,0,12,5);
    e.oval(0,0,.013,.175,.186,.06,0xb9c7d1,0,0,12,5);
    e.oval(-s*.008,0,.056,.142,.159,.06,0x171722,0,0,14,6);
    e.oval(-s*.016,-.011,.066,.129,.138,.061,0x62372d,0,0,14,6);
    e.oval(-s*.023,.009,.083,.106,.124,.056,0x121524,0,0,14);
    e.oval(-.033,.06,.135,.039,.046,.014,0xffffff,0,0,9,6);
    e.oval(.032,.012,.137,.014,.016,.01,0xffffff,0,0,7,5);
    mesh(eye,e.geometry(),glass);
    eyes.push(eye);
  }
  const crest=group(head,0,.56,-.182), gold=new Plumage();
  for (let i=-3;i<=3;i++){
    const a=i/3, t=Math.abs(a), length=1-.39*t;
    gold.plume([
      [a*.284,-.135,.205,.092,.076],[a*.326,.141-.11*t,-.155,.113,.073],
      [a*.373,.218-.101*t,-.54*length,.12,.084],
      [a*.425,.261-.114*t,-.89*length,.106,.067],
      [a*.477,.418-.159*t,-1.044*length,.07,.049],
      [a*.504,.637-.266*t,-1.113*length,.008,.008]],
      i%2?0xf9a716:0xffb309, i%2?0xffe638:0xfff954, v(1,0,0),8);
  }
  mesh(crest,gold.geometry(),mat);
  return {eyes,lower,crest};
}

function feet(body,mat) {
  const legs=group(body,0,-.731,-.443), b=new Plumage();
  for(const s of [-1,1]) {
    const x=s*.354;
    b.plume([[x,.155,-.005,.098],[x,.018,-.03,.258,.3],[x,-.211,-.046,.28,.309],
      [x,-.403,-.064,.25,.267],[x,-.576,-.081,.198,.205],[x,-.674,-.088,.113,.113]],
      0xc4c7cb,white,v(1,0,0),12);
    b.plume([[x,-.456,-.108,.107],[x,-.7,-.115,.132],[x,-1.012,.071,.12],
      [x,-1.104,.086,.087]],0x6a6265,0x554e53);
    for(const sign of [-1,1]) for(const direction of [-1,1]) {
      const dx=.157*sign, dz=direction*(direction>0?.379:.32);
      b.plume([[x,-1.021,.063,.086],[x+dx*.5,-1.009,.063+dz*.41,.094],
        [x+dx,-1.049,.069+dz*.79,.069],[x+dx*1.14,-1.096,.072+dz,.063]],
        0x676068,0x8a8083);
      b.plume([[x+dx,-1.053,.065+dz*.82,.058],[x+dx*1.176,-1.059,.066+dz*1.04,.057],
        [x+dx*1.36,-1.098,.067+dz*1.26,.036],[x+dx*1.45,-1.151,.067+dz*1.35,.004]],
        0x484550,0x191928,v(1,0,0),6);
    }
  }
  mesh(legs,b.geometry(),mat);
  return legs;
}

export function makeBird() {
  const root=new T.Group(), body=group(root);
  root.name='Sulphur-crested cockatoo';
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.81});
  const tail=trunk(body,mat);
  const legs=feet(body,mat);
  const head=group(body,0,.10,1.53);
  const {eyes,lower,crest}=face(head,mat);
  const saddle=group(body,0,.84,-.114);
  saddle.name='Back • riders face +Z';
  const flap=wingPair(body,mat);
  let alert=0, phase=0, airTime=0;

  function update(dt,time,flight=0,talk=false) {
    const f=max(0,min(1,flight));
    alert+=(Number(!!talk)-alert)*(1-Math.exp(-10*dt));
    airTime=f>0 ? airTime+dt : 0;
    phase=f>0 ? phase+dt*13.8 : 0;
    const force=airTime<1.7?1:T.MathUtils.smoothstep(cos(airTime*1.68),-.82,.54);
    const breath=sin(time*2.41)*(1-f);
    const pulse=f*force*sin(phase-1.8);
    const pitch=mix(-.771,-.082,f)+.006*breath+.026*pulse;
    body.rotation.x=pitch;
    body.position.set(0,1.982+.035*pulse,-.34);
    saddle.rotation.x=-pitch*.90;
    legs.rotation.x=-pitch+1.79*f;
    legs.position.y=-.731+f*.18;
    head.position.y=.1+.016*breath+.055*f;
    head.rotation.x=-pitch+.086*f+.035*sin(2*time)+alert*.126*sin(9*time);
    head.rotation.y=(1-f)*(.133*sin(1.39*time)+.057*sin(3.13*time));
    head.rotation.z=(1-f)*(.046*sin(1.55*time)+.131*alert);
    tail.rotation.x=.023*sin(2.11*time)-.103*f+.045*pulse;
    crest.rotation.x=.145+.051*sin(time*2)+.5*alert-.32*f;
    crest.scale.x=1+.27*alert;
    lower.rotation.x=.026+alert*(.279+.246*sin(time*16));
    const blink=time%4.56;
    const lid=max(.035,min(1,Math.abs(blink-3.29)*12.3,Math.abs(blink-3.59)*16));
    eyes[0].scale.y=eyes[1].scale.y=lid;
    flap(f,phase,force);
  }
  update(0,0);
  return {root,update,saddle};
}
