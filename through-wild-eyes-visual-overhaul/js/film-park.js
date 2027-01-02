// Detail shots in the park. The feet, bill, water and moving lid are all
// sampled from one playhead, including when a viewer rewinds mid-action.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { cockatoo } from './models/painted-cockatoo.js?v=7f26312366';
import { nestling } from './ronin-wildlife/small-animals.js?v=7f26312366';
const { sin, cos, PI, max, min } = Math;
const { lerp, smoothstep: ease } = T.MathUtils;
const pulse = (t,a,b,c,d) => ease(t,a,b)*(1-ease(t,c,d));

function group(parent,x=0,y=0,z=0) {
  const node = new T.Group();
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}
function mesh(parent, geometry, material, x=0,y=0,z=0) {
  const item = new T.Mesh(geometry, material);
  item.position.set(x,y,z);
  item.castShadow = item.receiveShadow = true;
  parent.add(item);
  return item;
}
const surface = (color, gloss=0) => new T.MeshStandardMaterial({
  color, metalness:gloss*.7, roughness:.87-.57*gloss,
});
const box = (parent, mat, x,y,z,w,h,d) => mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
const cylinder = (parent, mat,x,y,z,r,h,r2=r) =>
  mesh(parent,new T.CylinderGeometry(r,r2,h,24),mat,x,y,z);

function bird(scene,parent,young=false) {
  const model=cockatoo(scene,young,true);
  const { root,head }=model;
  root.scale.setScalar(young?.91:1);
  parent.add(root);
  const jaw=head.getObjectByName('Lower mandible');
  const grip=root.getObjectByName('Pip grip');
  const tip=new T.Vector3();
  function pose(t,dip,look,crest) {
    const open=ease(Math.abs(t%3.73-2.53),0,.086);
    const film={yaw:0,resting:0,groom:0,lift:0,stretch:0,dip,crest,open};
    model.pose(.2,t,true,0,0,0,0,false,true,0,{film});
    head.rotation.y=look;
    head.rotation.z=.04*sin(2.1*t)+.14*look;
  }
  // Anchor the hooked tip to a target in the bird's local foot frame.
  function bite(amount,x,y,z) {
    tip.set(0,-.056,-.058).applyQuaternion(head.quaternion);
    head.position.x+=amount*(x-tip.x-head.position.x);
    head.position.y+=amount*(y-tip.y-head.position.y);
    head.position.z+=amount*(z-tip.z-head.position.z);
  }
  return {root,head,jaw,grip,pose,bite};
}

function fountain(parent) {
  const set=group(parent,0,1.02);
  const steel=surface(0xadbfbe,.82), bronze=surface(0xb68c53,.55), enamel=surface(0x245452,.4);
  const dark=surface(0x14252a), water=new T.MeshBasicMaterial({color:0xa4ebff,transparent:true,opacity:.8});
  cylinder(set,enamel,.14,-.61,0,.096,1.05,.13);
  cylinder(set,steel,.14,-.13,0,.131,.09,.10);
  cylinder(set,steel,.14,-.067,0,.191,.05,.152);
  cylinder(set,dark,.14,-.041,0,.18,.004);
  const rim=mesh(set,new T.TorusGeometry(.185,.009,8,48),steel,.14,-.037);
  rim.rotation.x=PI/2;
  cylinder(set,steel,.289,-.013,0,.023,.071);
  cylinder(set,bronze,.289,.021,0,.014,.008);
  cylinder(set,dark,.289,.026,0,.008,.004);
  // A fixed foothold alongside the spring-loaded twist grip.
  cylinder(set,steel,0,-.026,.045,.033,.052);
  const valve=group(set,0,0,-.037);
  cylinder(valve,bronze,0,-.023,0,.037,.045);
  for(let i=0;i<6;i++) {
    const a=i*PI/3;
    cylinder(valve,steel,.034*sin(a),-.02,.034*cos(a),.006,.04);
  }
  box(valve,dark,0,0,0,.058,.002,.006);
  // A ballistic arc from the brass outlet to the bowl.
  const path=[];
  for(let i=0;i<=24;i++) {
    const u=i/24;
    path.push(new T.Vector3(-.18*u,.43*u-.494*u*u,0));
  }
  const stream=mesh(set,new T.TubeGeometry(new T.CatmullRomCurve3(path),24,.0046,7,false),water,.289,.026);
  stream.castShadow=false;
  stream.name='Water jet';
  return {set,show(t,a,frame) {
    const u=t%6.4;
    const twist=pulse(u,.38,1.3,4.7,5.33);
    const sip=pulse(u,1.32,2.18,3.97,4.8);
    const gulp=pulse(u,4.35,4.98,5.42,6.27);
    valve.rotation.y=-.94*twist;
    stream.visible=twist>.06;
    stream.scale.set(twist,.14+.86*twist,1);
    a.root.position.set(0,0,0);
    a.root.rotation.y=-PI/2;
    a.pose(t,.61*sip,.23*sin(2*t)*(1-sip),.19*gulp);
    const leg=a.grip.children[0], turn=-.94*twist;
    leg.rotation.y=turn;
    leg.position.x+=.036*(cos(turn)-1);
    leg.position.z-=.036*sin(turn);
    a.head.rotation.x+=.46*gulp;
    a.bite(sip,0,.117,-.188);
    a.jaw.rotation.x=-.1*sip*(.66+.34*sin(15*t));
    const close=pulse(t,1,5,12,18);
    const overview=1-ease(t,6.5,10);
    frame(.113-.089*overview,.124-.051*overview,0,-.19-.18*overview+.3*close,
      .18+.39*overview,.61-.16*close,.78-.18*close);
  }};
}

function wheelie(parent) {
  const set=group(parent,0,1.03);
  const plastic=surface(0x125040), edge=surface(0x32715e), yellow=surface(0xf2b736);
  const inside=surface(0x081f1d), rubber=surface(0x20262b);
  box(set,plastic,0,-.51,0,.55,.95,.491);
  box(set,inside,0,-.041,0,.545,.017,.49);
  for (const sign of [-1,1]) {
    box(set,edge,sign*.256,-.023,0,.09,.044,.565);
    box(set,edge,0,-.023,sign*.257,.49,.044,.051);
    box(set,plastic,sign*.188,-.29,.25,.025,.46,.022);
    cylinder(set,rubber,sign*.267,-.944,-.19,.105,.047).rotation.z=PI/2;
    cylinder(set,edge,sign*.204,0,-.263,.026,.09).rotation.z=PI/2;
  }
  const lid=group(set,0,.006,-.264);
  lid.name='Hinged bin lid';
  box(lid,yellow,0,.011,.264,.46,.024,.535);
  for (const s of [-1,1]) {
    box(lid,yellow,s*.135,.025,.24,.018,.015,.38);
    box(lid,yellow,s*.225,.014,.264,.016,.032,.531);
  }
  box(lid,yellow,0,.009,.531,.464,.027,.018);
  // The observer uses a separate rail beyond the working side of the lid.
  cylinder(set,plastic,-.47,-.627,.01,.05,1.27);
  cylinder(set,edge,-.47,-.012,.01,.065,.027);
  return {set,show(t,a,b,frame) {
    // Lift the edge from the side rim. As the lid rises the beak slides down the
    // side, towards the hinge, keeping it within a bent neck's reach.
    const test=.057*pulse(t,3,4.25,4.5,5.16);
    const lift=ease(t,6,10), push=ease(t,10,19.6);
    const swing=ease(t,19.6,21);
    const angle=test+.694*lift+.956*push+1.67*swing;
    lid.rotation.x=-angle;
    const grip=pulse(t,1.2,2.9,19.5,20.5);
    const along=angle<.694?.308:.197/sin(min(angle,1.65));
    const targetY=.018+along*sin(min(angle,1.65));
    const targetZ=-.264+along*cos(min(angle,1.65));
    const dip=T.MathUtils.clamp((.223-targetY)/.204,0,1)*grip;
    const dist=.14+.061*dip;
    const stride=PI*(4*lift+8*push);
    a.root.position.set(.263,0,targetZ+dist);
    a.root.rotation.y=.19;
    a.pose(t,dip,.13*grip+.12*sin(t)*(1-grip),.75*pulse(t,20,21,22,25));
    a.head.rotation.x-=.12*dip;
    a.bite(grip,.19*dist-.038,targetY,-dist);
    a.jaw.rotation.x=-.142*grip;
    a.grip.children.forEach((leg,i)=>{
      const phase=stride+i*PI;
      leg.position.y+=max(0,sin(phase))*.021;
      leg.position.z+=sin(phase*2)*.012;
    });
    b.root.position.set(-.47,.001,.01);
    b.root.rotation.y=-1.55;
    b.pose(t+.5,.14+.11*sin(2*t),.29*cos(.42*t),.42+.29*sin(t));
    b.head.rotation.x+=.43*(lift-swing)-.24;
    const tight=pulse(t,3,7,15,20);
    frame(.06+.14*tight,.135,.04+.04*tight,1.16+.36*tight,.35,1-.37*tight,1.23-.37*tight);
  }};
}

// A broken gum limb with a continuous cambium rim, an inner wall and
// a bed of wood chips. The camera can see into the cavity from above.
function hollow(parent) {
  const set=group(parent);
  const vertices=[], colors=[], idx=[], n=96;
  const profile=[
    [.26,-3.4,0x79604a],[.23,-.33,0x96785b],[.205,-.022,0xa68d72],
    [.2,.0,0xcda570],[.182,.002,0xe3c494],[.151,-.006,0xba905d],
    [.135,-.04,0x76513a],[.115,-.155,0x412b1d],
  ];
  for(const [i,[r,y,c]] of profile.entries()) for(let j=0;j<n;j++) {
    const theta=2*PI*j/n;
    const bump=sin(6*theta)+.4*sin(13*theta)+.43*cos(29*theta);
    const radius=r+.006*bump;
    vertices.push(radius*sin(theta),y+(i===0?0:.008*bump),radius*cos(theta));
    const tint=new T.Color(c).multiplyScalar(.89+.12*sin(29*theta)+.061*sin(41*theta+i*.65));
    colors.push(tint.r,tint.g,tint.b);
    if(i) {
      const a=i*n+j,b=i*n+(j+1)%n;
      idx.push(a-n,b-n,a,b-n,b,a);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mesh(set,geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));
  cylinder(set,surface(0x61422b),0,-.141,0,.125,.045);
  const chips=new T.InstancedMesh(new T.IcosahedronGeometry(.006,0),surface(0xb08a63),140);
  const dummy=new T.Object3D();
  for(let i=0;i<140;i++) {
    const a=2.4*i, d=.108*Math.sqrt(i/140);
    dummy.position.set(d*sin(a),-.115+.005*cos(i),d*cos(a));
    dummy.rotation.set(.26*sin(a),i,.28*cos(i));
    dummy.scale.set(2,1,1);
    dummy.updateMatrix(); chips.setMatrixAt(i,dummy.matrix);
  }
  set.add(chips);
  const eggs=group(set), family=group(set);
  const white=surface(0xfff9e9);
  for(const s of [-1,1]) {
    const egg=mesh(eggs,new T.SphereGeometry(.019,24,18),white,s*.02,-.09,s*.01);
    egg.scale.y=1.29;
    egg.rotation.z=-s*1.06;
  }
  const chicks=[nestling(true),nestling(true)];
  chicks.forEach((chick,i)=>{chick.name='Nestling '+(i+1);});
  const down=surface(0xe1d6be);
  const bodies=chicks.map(()=>mesh(family,new T.SphereGeometry(1,18,12),down));
  family.add(...chicks);
  const point=new T.Vector3();
  return {set,show(t,a,frame) {
    const later=t>=20;
    family.visible=later;
    eggs.visible=!later;
    const phase=t%5, first=Math.floor(t/5)%2;
    const feed=later?pulse(phase,.7,1.7,2.65,4.38):.48*pulse(t,2,4,6,9);
    const reach=later?pulse(phase,.15,1,3.2,4.44):0;
    const swallow=ease(phase,2.6,3.6)*(1-ease(phase,3.6,4.4));
    const grow=ease(t,29,34);
    chicks.forEach((chick,i)=>{
      // Both chicks settle at the end of a turn. Switching which one
      // reaches for the parent must not make either head jump.
      const offer=i===first?reach:(.23+.16*sin(t*4))*pulse(phase,0,.64,4.36,5);
      chick.position.set(i?-.016:.017,-.036+.05*offer+.024*grow,i?-.048:.041);
      const height=(chick.position.y+.103)/2;
      bodies[i].position.copy(chick.position);
      bodies[i].position.x-=.012;
      bodies[i].position.y-=height+.018;
      bodies[i].scale.set(.03+.009*grow,height+.014,.03+.008*grow);
      chick.rotation.set(.44*offer+.08*sin(t*4+i),-1.21+.28*sin(t+i),.09*cos(t+i));
      chick.children[0].rotation.x=-.55*offer*(1-swallow);
      chick.scale.setScalar(1+.28*grow);
    });
    a.root.position.set(.188,.006,.014);
    a.root.rotation.y=PI/2;
    a.pose(t,.11+.67*feed,-.12+.14*sin(t),.1+.19*(1-feed));
    a.head.rotation.x-=.2+.25*feed;
    if(later) {
      const c=chicks[first];
      point.set(0,-.007,-.043).multiplyScalar(c.scale.x).applyQuaternion(c.quaternion).add(c.position);
      a.head.rotation.y+=feed*(point.z-.014)*3.5;
      a.bite(feed,.014-point.z,point.y-.006,point.x-.188);
      a.jaw.rotation.x=-.13*feed*(.5+.5*sin(t*14));
    }
    // Cut from the eggs to a wider shot on “Weeks later”. Keeping the
    // same framing would show the eggs instantly turning into chicks.
    const close=later?0:ease(t,6,10);
    const land=lerp(.083,.034,ease(t,20,24));
    frame(.102-.104*close,land-.148*close,0,-.14+.06*close,.47+.68*close,
      .535-.27*close,.79-.39*close);
  }};
}

export function makeFilmPark(g) {
  const root=new T.Group();
  root.name='Cockatoo observations';
  const a=bird(g.scene,root), b=bird(g.scene,root,true);
  const tap=fountain(root),bin=wheelie(root),nest=hollow(root);
  const motion=!g.rig.reduced;
  function pose(kind,t,aspect,eye,aim) {
    tap.set.visible=kind==='fountain';
    bin.set.visible=b.root.visible=kind==='bin';
    nest.set.visible=kind==='nest';
    a.grip.children[0].rotation.y=0;
    const frame=(x,y,z,az,el,w,h)=>{
      aim.set(x,y,z);
      const r=max(h,w/max(.32,aspect))/(2*Math.tan(PI/8));
      az+=motion?.069*sin(t*.22):0;
      eye.set(sin(az)*cos(el),sin(el),cos(az)*cos(el)).multiplyScalar(r).add(aim);
    };
    if (tap.set.visible) tap.show(t,a,frame);
    else if(bin.set.visible) bin.show(t,a,b,frame);
    else nest.show(t,a,frame);
    a.root.position.y+=tap.set.visible?1.02:bin.set.visible?1.03:0;
    b.root.position.y=1.031;
    const h=tap.set.visible?1.02:bin.set.visible?1.03:0;
    eye.y+=h;
    aim.y+=h;
  }
  return {root,pose,dispose() {
    root.removeFromParent();
    const owned=new Set();
    root.traverse(o=>{
      if (!o.isMesh) return;
      owned.add(o.geometry);
      if (o.material!==g.scene.userData.coat) owned.add(o.material);
      if (o.isInstancedMesh) owned.add(o);
    });
    for(const object of owned) object.dispose();
  }};
}
