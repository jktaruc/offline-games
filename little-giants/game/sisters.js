import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// A piece is a rigid part of the puppet. Stitch the coloured surfaces of
// each part into one indexed mesh so details don't cost extra draw calls.
const finish = new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
const tau = Math.PI * 2, sides = [-1,1];
const {sin,cos,pow,abs,sign} = Math;
const spow = (x,e) => sign(x)*pow(abs(x),e);

function piece(parent,x=0,y=0,z=0) {
  const joint = new T.Group();
  parent.add(joint);
  joint.position.set(x,y,z);
  const pos=[],col=[],idx=[];
  function surface(c,n,count,point) {
    const color=new T.Color(c);
    const i0=pos.length/3;
    for(let r=0;r<count;++r) for(let a=0;a<n;++a) {
      point(r,tau*a/n);
      col.push(color.r,color.g,color.b);
      if(!r) continue;
      const i=i0+n*(r-1)+a,j=i0+n*(r-1)+(a+1)%n;
      idx.push(i,j,i+n, j,j+n,i+n);
    }
  }
  // Horizontal sections, bottom to top, [height, width radius, depth
  // radius, depth offset, lateral offset]. Exponent controls squareness.
  function shape(c,rows,n=12,e=1) {
    surface(c,n,rows.length,(r,t)=>{
      const [h,w,d,b=0,l=0]=rows[r];
      pos.push(l+spow(sin(t),e)*w,h,b+spow(cos(t),e)*d);
    });
  }
  function drop(c,x,y,z,w,h,d,roll=0,yaw=0,n=9,lat=6) {
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,yaw,roll,'YXZ'));
    const p=new T.Vector3();
    surface(c,n,lat+1,(r,t)=>{
      const u=(r/lat-.5)*Math.PI;
      p.set(w*cos(u)*sin(t),h*sin(u),d*cos(u)*cos(t)).applyMatrix4(matrix);
      pos.push(x+p.x,y+p.y,z+p.z);
    });
  }
  function line(c,r,points,n=6) {
    const pts=points.map(a=>new T.Vector3(...a));
    const tangent=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(0,0,1);
    surface(c,n,points.length,(i,t)=>{
      if(!t) {
        tangent.subVectors(pts[Math.min(i+1,pts.length-1)],pts[Math.max(0,i-1)]).normalize();
        if(abs(tangent.dot(v))>.98) v.set(0,1,0);
        u.crossVectors(tangent,v).normalize();
        v.crossVectors(u,tangent).normalize();
      }
      const p=pts[i],a=sin(t)*r,b=cos(t)*r;
      pos.push(p.x+a*u.x+b*v.x,p.y+a*u.y+b*v.y,p.z+a*u.z+b*v.z);
    });
  }
  function done() {
    const g=new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.computeVertexNormals();
    const norms=g.attributes.normal;
    for(let i=0;i<norms.count;i++) {
      const light=.91+.09*norms.getY(i);
      for(let j=0;j<3;j++) col[i*3+j]*=light;
    }
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    const mesh=new T.Mesh(g,finish);
    mesh.castShadow=true;
    mesh.receiveShadow=false;
    joint.add(mesh);
    return joint;
  }
  return {joint,shape,drop,line,done};
}

const skin=0xffb17b, blush=0xf48167, ivory=0xfff6d9, ink=0x28152a;
const amber=0xffad12, lemon=0xffda42, red=0xf63c3b, teal=0x00afa7;
const navy=0x29304c, leather=0x9a482e;

export function makeSister(index=0) {
  const little=index===1;
  const jacket=little?teal:red, dark=little?0x087375:0xbd232c;
  const scarf=little?0xff6951:lemon;
  const hair=little?0x392334:0x492332, glint=little?0x512e38:0x643335;
  const root=new T.Group(), hips=new T.Group();
  root.name=little?'Sunhat':'Ponytail';
  root.add(hips);
  hips.scale.setScalar(little ? .009 : .01);
  const body=piece(hips);
  body.drop(navy,0,0,0,10,5,7);
  body.shape(jacket,[[-1,0,0],[-1,10,8],[1,12.8,9.2],[4,13,9.7],[9,12,9.1],
    [16,12,8.5],[20,10,7],[22,6,6],[22,0,0]],16,.86);
  body.shape(dark,[[0,12,9],[1.5,13.1,9.6],[2.3,13.1,9.65]],16,.86);
  body.shape(skin,[[20,5,4.8],[29,5,4.9]]);
  body.line(ivory,.55,[[0,2,9.6],[0,5,9.7],[0,12,9],[0,19,7.5]]);
  body.drop(amber,0,15.8,9,1,1.6,.8);
  for(const s of sides) {
    body.line(dark,.75,[[s*4,5,9.4],[s*8.5,8,7.6]]);
    body.line(leather,1.45,[[s*7,3,-8],[s*10,7,-2],[s*9.6,11,5],[s*8,17,6.4],[s*8,20.5,3],[s*8,20,-8]]);
    body.drop(amber,s*8.6,15,7,1.8,1.3,.9,-s*.28,.45*s,7,4);
  }
  // Contrasting daypacks with flap, leather tab and a rolled blanket.
  const pack=little?0xff714c:0xe99429;
  body.shape(leather,[[1,0,0,-10],[2,9,5,-10],[5,11,6,-10],[16,11,6,-10],[18,8,4,-10],[18,0,0,-10]],12,.55);
  body.shape(pack,[[3,0,0,-12],[3,9,4.7,-12],[13,10,4.7,-12],[16,9,4,-12],[17,0,0,-12]],12,.55);
  body.shape(little?0xff9571:0xffc144,[[9,0,0,-15],[10,9.2,2.8,-15],[14,10,3.2,-15],[16,9,2,-15],[17,0,0,-15]],12,.64);
  body.drop(leather,0,10,-18,2,3.6,.8);
  body.drop(ivory,0,9,-18.7,1,1,.4);
  const roll=little?0x5cd8bd:teal;
  body.line(roll,3.6,[[-10.8,18,-12],[10.8,18,-12]],10);
  for(const s of sides){
    body.drop(roll,s*10.8,18,-12,1.4,3.6,3.6);
    body.line(ivory,3.9,[[s*6-1,18,-12],[s*6+1,18,-12]],10);
  }
  body.shape(scarf,[[19,6,6],[20,11,9.3],[22,12,10],[24,11.5,9.5],[25,7,7],[25,0,0]],16);
  body.drop(scarf,9,22,5,4,3.7,4);
  const spine=body.done();
  const tie=piece(spine,10,22,4);
  // The free end of the scarf is a flat curled ribbon behind the arm.
  tie.shape(scarf,[[-9.3,.1,.2,-16,10],[-8.4,1.45,3,-16,10],
    [-7.2,1.75,3.5,-14,9],[-6,1.85,3.6,-12.5,7.1],
    [-4.7,1.9,3.5,-10,6.4],[-3,1.9,3.6,-7,5.7],
    [-1.6,2.2,3.5,-4,4],[-.4,2.1,3.1,-2,2],[.1,.1,.1]],8,.8);
  const tail=tie.done();

  const face=piece(spine,0,42,.5);
  const eyes=piece(face.joint,0,-3.8,0);
  face.shape(skin,[[-18,0,0,2],[-17,7,8,2],[-14,13,13.1,1.5],[-10,17.5,15.6,1],
    [-6,19,16.9,.5],[-2,19.5,17.25,.35],[4,19.4,17.2],[10,17,15.6],[15,12,12],[18,0,0]],24);
  for(const s of sides) {
    face.drop(skin,18.3*s,-4.8,1.2,3.7,4.2,2.8);
    face.drop(blush,19*s,-4.6,3.4,1.9,2.6,.9);
    face.drop(blush,s*11.2,-7.8,13.26,3.3,1.55,.66,0,s*.55);
    face.line(hair,.67,[[s*4.2,2.8,17],[s*6.4,3.75,16.45],[s*8.5,3.55,15.55],[s*10.5,2.8,14.55]]);
    eyes.drop(ink,7.25*s,.25,16.37,3.75,4.62,1,0,s*.37,12,7);
    eyes.drop(0xfff4e7,7.28*s,-.1,16.54,3.58,4.21,1,0,s*.37,12,7);
    eyes.drop(0x65352d,7.05*s,-.14,17.28,2.95,3.96,1,0,s*.37,12,7);
    eyes.drop(0x241426,7.19*s,.27,17.67,2.59,3.33,1,0,s*.37,12,7);
    eyes.drop(0xffffff,7.47*s-1,1.8,18.53+s*.32,1.12,1.12,.46,0,0,8,5);
    eyes.drop(ivory,7.57*s+1.3,-1.35,18.25-s*.42,.46,.46,.3,0,0,6,4);
    eyes.line(ink,.54,[[s*9.6,2.6,16.2],[s*11.6,3.55,15.5]]);
  }
  face.drop(0xf79464,0,-7.1,17.2,1.45,1,1.15);
  face.line(0x87343a,.52,[[-3.2,-9.55,16.6],[-2,-10.4,16.4],[0,-10.95,16.25],[2,-10.4,16.4],[3.2,-9.55,16.6]]);
  // Dark cap, sideburns and a swept fringe frame the face.
  face.drop(hair,0,1.4,-6.8,20.9,19.5,15.3,0,0,18,10);
  face.drop(hair,0,11,-1.5,20.4,10.5,19.7,0,0,18,10);
  for(const s of sides) {
    face.drop(hair,s*17.75,5,5.7,3.7,11.1,6.6,-s*.15,.4*s,10,7);
    face.drop(hair,s*14.8,8.7,10.45,4.65,8.55,4.85,.38*s,.5*s,10,7);
  }
  face.drop(hair,-5.6,11.4,13.1,12.5,5.45,5.25,.34,-.27,14,8);
  face.drop(hair,10,11.6,13.05,7.95,5.45,4.8,-.54,.42,12,7);
  face.line(glint,.46,[[-12.5,8.7,15.9],[-9,9.7,17.5],[-5.2,11.4,18.3],[-2.5,13,18.5]]);
  const locks=[];
  if(little) {
    face.shape(amber,[[9.5,0,0],[9.5,21,21],[10.3,26,25],[12.2,27.2,26.5],[12.8,26,25.5]],24);
    face.shape(lemon,[[12.8,26.1,25.55],[12.3,24,23],[13,23.5,23],[21,20.1,19.6],[24,17.3,16.9],[25.5,12,12],[26,0,0]],24);
    face.shape(teal,[[13,23.82,23.3],[17.6,22,21.42]],24);
    face.drop(amber,0,26.1,0,2.65,1.1,2.65);
    for(let i=0;i<6;i++) {
      const t=i*tau/6;
      face.drop(ivory,12.4+2.4*cos(t),16+2.4*sin(t),18.45-1.6*cos(t),1.9,1.9,1.9,0,0,7,5);
    }
    face.drop(amber,13,16,19.7,2,2,1.8);
    for(const s of sides) {
      const braid=piece(face.joint,16.1*s,-7,-6);
      for(let i=0;i<5;i++) {
        braid.drop(i%2?glint:hair,s*(3+i*1.3+1.25*(i%2)), -3-i*3.3, -i*1.05,5-i*.42,4.7-i*.35,4.1-i*.28,s*.41,0,8,5);
      }
      braid.drop(red,8*s,-18,-4,3.7,2.25,3.7,.25*s);
      braid.drop(hair,9*s,-22,-4,3.2,4.2,3,.29*s);
      locks.push(braid.done());
    }
  } else {
    for(const i of [0,1]) face.drop(lemon,15.35-i*1.3,5.4+i*2.2,13.85+i*.8,3.4,.65,.89,.18,.62,8,5);
    face.drop(amber,0,16,-14,8.6,6.1,7.9);
    face.drop(lemon,0,17,-15,8.5,5.9,7.3);
    const pony=piece(face.joint,0,17,-15);
    pony.shape(hair,[[-25,0,0,-14,-10],[-21,5,4.6,-14,-7],[-16,7.1,5.8,-14,-5],[-10,8.6,7.1,-14,-3],
      [-3,10.4,9,-13,-1],[4,10.2,10,-10],[8,8.2,8.55,-9],[10,5.5,5.55,-8],[11,0,0,-7]],14);
    pony.line(glint,.72,[[3,8,-14],[4,5,-18.6],[4,0,-21.4],[3,-5,-20.6],[1,-9,-20.4]]);
    locks.push(pony.done());
  }
  for(const s of sides) {
    const arc=[3,4,5,6].map(i=>{
      const u=(i/10-.5)*Math.PI;
      return [20.9*s*cos(u)*sin(7*tau/18),1.4+19.5*sin(u),-6.8+15.3*cos(u)*cos(7*tau/18)];
    });
    face.line(glint,.52,arc);
  }
  const head=face.done(), blink=eyes.done();

  const arms=[], legs=[];
  for(const s of sides) {
    const sleeve=piece(spine,s*11,16,0);
    sleeve.shape(jacket,[[-13,0,0],[-12,3.9,4.3],[-7,5,4.9],[-3,5.1,5],[.5,4,4],[3,0,0]],10);
    const shoulder=sleeve.done();
    const hand=piece(shoulder,0,-10,0);
    hand.drop(jacket,0,-2.5,0,4.7,6.4,4.85);
    hand.shape(dark,[[-9,0,0],[-9,4.35,4.35],[-6.3,4.7,4.7],[-6.3,0,0]],10);
    hand.drop(skin,0,-11.4,0,3.7,4.35,4.1);
    hand.drop(skin,-s*2.7,-10.65,2.5,1.8,2.6,1.9);
    arms.push({shoulder,elbow:hand.done()});

    const thigh=piece(hips,5.45*s,0,0);
    thigh.shape(navy,[[-16,0,0],[-14,4.5,4.6],[-9,5.2,5.3],[-1,5.4,5.8],[3,4.4,4.6],[4,0,0]],10);
    const hip=thigh.done();
    const boot=piece(hip,0,-13,0);
    boot.drop(navy,0,-1,0,4.5,5.65,4.6);
    boot.shape(ivory,[[-10,4.65,4.7],[-4,4.65,4.7]],10);
    boot.shape(jacket,[[-6.3,4.72,4.8],[-5,4.72,4.8]],10);
    boot.shape(little?0xb6512a:0xc47829,[[-16,0,0,2],[-15.5,5.66,8,2.4],[-12.4,5.66,8,2.6],
      [-11,5.5,7,2],[-10,5.3,5.5],[-7.6,5.4,5.4],[-7.5,0,0]],12,.74);
    boot.shape(leather,[[-17,0,0,2.6],[-17,5.95,8.5,2.6],[-15.9,5.95,8.5,2.6]],12,.74);
    boot.shape(ivory,[[-15.9,5.95,8.5,2.6],[-14.5,5.95,8.5,2.6],[-14.5,0,0,2.6]],12,.74);
    boot.line(ivory,.6,[[-3,-10.4,5.1],[0,-10.4,6.2],[3,-10.4,5.1]]);
    legs.push({hip,knee:boot.done()});
  }
  let phase=index*.74, motion=0, float=0, spring=0, waving=0, reaching=0, riding=0, cheering=0;
  function update(dt,time,speed,airborne,action='idle') {
    const t=time+1.314*index;
    const ease=1-Math.exp(-16*dt);
    motion+=(Math.min(1,Math.max(0,speed))-motion)*ease;
    const jump=airborne?1:0;
    if(!jump && float>.75) spring=float;
    float+=(jump-float)*ease;
    spring*=Math.exp(-11*dt);
    waving+=((action==='wave'?1:0)-waving)*ease;
    reaching+=((action==='push'?1:0)-reaching)*ease;
    riding+=((action==='ride'?1:0)-riding)*ease;
    cheering+=((action==='cheer'?1:0)-cheering)*ease;
    const run=motion*(1-riding)*(1-float);
    phase+=dt*(little?1.09:1)*(5+10*motion);
    const beat=sin(phase), stride=beat*run, bounce=run*cos(phase*2);
    const still=1-motion;
    const up=cheering*Math.pow(Math.max(0,sin(8.8*t)),1.7);
    const breath=sin(t*3.32);
    const ready=1-(waving+reaching+riding+cheering);
    let sole=0;
    spine.rotation.set(.025*breath+.17*run+.17*reaching+.09*riding+.1*spring-.13*cheering,
      -.175*stride, .024*sin(2.55*t)*still+.048*stride+.09*waving);
    head.rotation.set(-.015-.035*breath-.14*run+.05*bounce-.11*float-.085*riding-.11*cheering,
      .115*stride+still*(.1*sin(.81*t)+.06*sin(1.31*t)),
      -.038*sin(t*2.55)-.16*waving-.052*stride+.06*sin(8.8*t)*cheering);
    blink.scale.y=1-.962*Math.pow(Math.max(0,cos(1.8*t+2.3+.53*sin(t*2.1))),240);
    tail.rotation.set(.1*breath+.09*sin(phase*2)*run,-.18*run+.11*beat*run,.12*sin(5*t));
    for(let i=0;i<locks.length;i++) {
      const s=sides[i];
      locks[i].rotation.x=.08*breath+(.23+(little?s*beat*.42:.25*sin(phase*2)))*run+.4*float+.17*up;
      locks[i].rotation.z=(little?s:-1)*(.04*breath+.08*run+.31*float)+.09*stride;
    }
    for(let i=0;i<2;i++) {
      const s=sides[i];
      const {shoulder,elbow}=arms[i],{hip,knee}=legs[i];
      const lift=run*Math.max(0,cos(phase)*s);
      hip.rotation.x=-s*stride*.72-.46*lift-run*.08-(.56+s*.47)*float-1.26*riding+.075*s*reaching-.66*spring;
      hip.rotation.z=s*(.032+.12*float+.28*riding);
      knee.rotation.x=.88*lift+.22*run+.86*float+1.33*riding+1.22*spring;
      // Find the lower sole analytically so neither boot sinks into the
      // path. Rotate the boot ellipse through the knee and thigh joints.
      const a=hip.rotation.x,b=hip.rotation.z,c=knee.rotation.x;
      const fy=cos(a)*cos(b), fz=sin(a);
      const toe=fy*sin(c)+fz*cos(c);
      const reach=13*fy+17*(fy*cos(c)-fz*sin(c))+2.6*toe;
      sole=Math.max(sole,reach+Math.hypot(5.95*cos(a)*sin(b),8.5*toe));
      const wave=i===0?waving:0;
      shoulder.rotation.set(
        (s*stride*.73+.28*run)*ready-.52*riding-1.28*reaching-.57*wave+.32*s*float,
        -.065*s,
        s*(.227+.04*breath+.08*run+1.03*float*ready+.22*riding-.17*reaching+1.82*wave+(1.98+.17*up)*cheering),
        'ZXY');
      elbow.rotation.set(-.17-.54*run*ready-.68*riding-.22*reaching+.11*wave,
        0,s*(.65+.42*sin(t*12))*wave);
    }
    const active=(1-riding)*(1-float);
    hips.position.set((.65*sin(t*2.5)*still-.85*stride)*hips.scale.x,
      (30+(sole-30)*active+.5*(run+bounce)+up*6.3)*hips.scale.y,0);
  }
  update(0,0,0,false);
  return {root,update};
}
