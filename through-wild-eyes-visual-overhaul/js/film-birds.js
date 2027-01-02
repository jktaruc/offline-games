// The small cast lives entirely in the film. Local metres, feet on y=0,
// bill facing -Z. Every moving detail is a function of chapter time so
// that even a replay in the middle of a bite can restore the same contact.
import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { edibleMaterial } from './cockatoo-uv.js?v=2c8fe7f5c1';
import { PlantTraces } from './plant-traces.js?v=2c8fe7f5c1';
import { portrait } from './portrait.js?v=2c8fe7f5c1';

const { sin, cos, PI } = Math;
const { smoothstep: ease } = T.MathUtils;
const pulse = (t,a,b,c,d) => ease(t,a,b)*(1-ease(t,c,d));
const grip = {radius:.036};
const tip = new T.Vector3(0,-.0561,-.0582);
const reach = -.174;

// Bake the brush, bark ridges and grass heads into one draw per setting.
function scenery(name, paint) {
  const xyz=[], rgb=[], idx=[], colour=new T.Color();
  function patch(m,n,tint,vertex) {
    const base=xyz.length/3;
    colour.setHex(tint);
    for(let i=0;i<=m;i++) for(let j=0;j<=n;j++) {
      const [x,y,z,k=1]=vertex(i/m,j/n);
      xyz.push(x,y,z);
      rgb.push(k*colour.r,k*colour.g,k*colour.b);
      const v=base+i*(n+1)+j;
      if(i && j) idx.push(v-n-2,v-n-1,v, v-n-2,v,v-1);
    }
    return xyz.length/3;
  }
  function sprig(x,y,z,size) {
    for(let i=0;i<11;i++) {
      const a=i*2.399, r=size*(.4+.2*sin(a*3)), dx=r*cos(a), dz=r*sin(a);
      patch(7,2,i%3===0?0x93a056:0x667f45,(t,u)=>{
        const w=(2*u-1)*.12*sin(PI*t), bend=.18*t*t;
        return [x+t*dx+w*dz,y+size*(.14*sin(PI*t)-t*t*.62-.013*i)-Math.abs(w)*.1*r,
          z+(t+bend)*dz-w*dx,.6+.3*u+.15*t];
      });
    }
  }
  paint(patch,sprig);
  const geometry=new T.BufferGeometry();
  geometry.setIndex(idx);
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.9}));
  mesh.name=name;
  return mesh;
}

function perch() {
  return scenery('Gum bough',(patch,sprig)=>{
    patch(28,16,0x8e775d,(t,u)=>{
      const a=2*PI*u, ridge=cos(9*a+.8*sin(11*t));
      const r=.099-.044*t+.004*ridge;
      return [.66+.056*cos(6*t)+r*cos(a), 3*t-1.85,.049*sin(9*t)+r*sin(a),
        .82+.22*ridge+.12*cos(4*a+6*t)+.11*sin(14*a-9*t)];
    });
    patch(56,24,0x8d795a,(t,u)=>{
      const x=3.6*t-1.8, a=2*PI*u;
      const k=ease(Math.abs(x),.25,.72), ridge=sin(10*a+.73*sin(17*x)+cos(7*x));
      const r=.036*(1+.034*ridge+.028*sin(4*a+3*x)-.19*k*x);
      return [x,-.036+r*cos(a)+k*(.065*sin(7*x)-.025),r*sin(a)+.093*k*sin(5*x),
        .78+.22*ridge+.21*cos(6*a+12*x)+.1*sin(70*x+a)+.3*cos(a)];
    });
    for(const side of [-1,1]){
      patch(14,9,0x725b3e,(t,u)=>{
        const r=.018*(1-.85*t);
        return [side*(.31+.075*t+.026*sin(PI*t))+r*sin(u*2*PI), .17*t-.04+r*cos(u*2*PI),.28*t];
      });
      sprig(side*.385,.13,.28,.22);
    }
  });
}

function shoot(snap) {
  const stem=scenery('Stem on the bough',patch=>{
    patch(18,9,0x927045,(t,u)=>{
      const a=2*PI*u, r=.011-.006*t;
      return [.24+t*(snap.x-.24)+.017*sin(PI*t)+r*cos(a),-.035+t*(snap.y+.035),
        snap.z*t+r*sin(a),.88+.19*cos(6*a+4*t)];
    });
  });
  const twig=scenery('Leafy gum twig',(patch,sprig)=>{
    patch(9,8,0x9b703a,(t,u)=>{
      const a=2*PI*u,r=.005-.0018*t;
      return [.107*t,.051*t+.014*sin(PI*t)+r*sin(a),-.019*t+r*cos(a)];
    });
    sprig(.107,.051,-.019,.141);
  });
  return {stem,twig};
}

function lawn(bank) {
  let bladeEnd=0;
  const mesh=scenery(bank?'Riverbank':'Grass and seed heads',(patch)=>{
    if(bank) patch(17,56,0x88765c,(t,u)=>{
      const a=2*PI*u, r=t*(1+.027*sin(a*7)+.038*sin(a*12));
      return [.72*r*sin(a),.014-.13*ease(t,.89,1),.62+.742*r*cos(a),
        .68+.09*sin(30*a)+.18*cos(57*t+a)+.05*cos(177*t-52*a)];
    });
    for(let i=1;i<253;i++){
      const x=.77*sin(813*i), z=.07+.5*cos(17*i);
      if((bank&&z<.02) || (Math.abs(x)<.125 && z>-.1 && z<.15))continue;
      const y=bank?.014:0;
      for(let j=0;j<5;j++){
        const a=3.72*j+7*i,h=(.028+.013*cos(2*i+j))*(bank?2:1);
        bladeEnd=patch(3,1,j===2?0xbac564:0x89a043,(t,u)=>{
          const w=.004*(2*u-1)*(1-t*t);
          return [x+sin(a)*t*t*h+w*cos(a),y+h*(t-.16),z+cos(a)*t*t*h-w*sin(a),.35+.78*t];
        });
      }
    }
    if(!bank) for(let i=1;i<36;i++) {
      const x=.16*sin(i*3.83), z=reach+.09*cos(12*i);
      patch(5,6,0xe7bf6a,(t,u)=>{
        const r=.004*sin(t*PI);
        return [x+r*cos(u*2*PI),.003+r*sin(u*2*PI),z+.016*(t-.5),.79+.16*cos(u*2*PI)];
      });
    }
  });
  if(!bank) {
    edibleMaterial(mesh.material, true);
    // The birds stand on this patch throughout the insert. Pre-bend the
    // blades under their toes. Only a handful near the bill need updates.
    const a=mesh.geometry.attributes.position, moving=[];
    for(let k=0;k<bladeEnd;k++) {
      const x=a.getX(k),z=a.getZ(k),y=a.getY(k);
      if(y<=0)continue;
      const foot=Math.min(Math.hypot(x,z),Math.hypot(x-.098,z-.32));
      const push=1-ease(foot,.045,.108);
      a.setXYZ(k,x+.5*y*push,y*(1-.8*push),z);
      if(Math.abs(x)<.127 && Math.abs(z-reach)<.1)moving.push([k,x,y,z]);
    }
    mesh.userData.bend=(side,dip)=>{
      for(const [k,x,y,z] of moving) {
        const press=dip*(1-ease(Math.hypot(x-side,z-reach),.014,.076));
        a.setXYZ(k,x+Math.sign(x-side)*press*y*.55,y*(1-.84*press),z-press*y*.33);
      }
      a.needsUpdate=true;
    };
    mesh.geometry.computeVertexNormals();
  }
  return mesh;
}

function shade() {
  const shape=new T.CircleGeometry(1,24);
  const colours=new Float32Array(4*shape.attributes.position.count);
  colours[3]=.68;
  shape.setAttribute('color',new T.BufferAttribute(colours,4));
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));
  mesh.rotation.x=-PI/2;
  mesh.scale.set(.129,.183,1);
  return mesh;
}

function actor(g,parent) {
  // Use a separate painted rig and the same skin and light bindings as
  // the player. The original player's grip and saved state stay untouched.
  const model=portrait(g.scene,{id:'cockatoo'},g.skins);
  parent.add(model.root);
  const jaw=model.head.getObjectByName('Lower mandible');
  function pose(t,ground,options={}) {
    const {dip=0,handle=0,crest=0,groom=0,lift=0,stretch=0,blink=0}=options;
    const lid=ease(Math.abs((t+.16*sin(2*t))%3.17-2.4),0,.085);
    const film={yaw:0,resting:0,groom,lift,stretch,dip,crest,open:Math.max(.046,lid*(1-blink))};
    model.pose({dt:.2,time:t,mode:ground?'ground':'perch',rest:true,film,handle,contact:grip});
  }
  return {...model,chest:model.root.getObjectByName('Pip chest'),jaw,pose};
}

export function makeFilmBirds(g) {
  const root=new T.Group();
  root.name='Cockatoo close-ups';
  const bird=actor(g,root), other=actor(g,root);
  const branch=perch(), grass=lawn(false), bank=lawn(true);
  const shadow=shade(), second=shadow.clone();
  const snap=new T.Vector3(.025,.204,-.148);
  const {stem,twig}=shoot(snap);
  const traces=new PlantTraces(root),release=snap.clone().add(new T.Vector3(-.068,.053,-.015));
  const blade=bird.head.getObjectByName('Food · lawn');
  const nut=bird.head.getObjectByName('Food · gumnut');
  const splash=new T.Mesh(new T.RingGeometry(.94,1,36),
    new T.MeshBasicMaterial({color:0xc1eced,side:T.DoubleSide,transparent:true,depthWrite:false}));
  splash.rotation.x=-PI/2;
  const drop=new T.Mesh(new T.SphereGeometry(.004,8,6),
    new T.MeshBasicMaterial({color:0xb4ecfa,transparent:true,opacity:.83}));
  const flake=new T.Mesh(new T.IcosahedronGeometry(.0035,0),new T.MeshStandardMaterial({color:0xd7b170}));
  edibleMaterial(flake.material);
  root.add(branch,grass,bank,splash,drop,flake,shadow,second,stem,twig);
  const point=new T.Vector3(), offset=new T.Vector3();
  const touch=(head,target,k)=>head.position.lerp(offset.copy(tip).applyQuaternion(head.quaternion).negate().add(target),k);
  function pose(kind,t,aspect,eye,aim) {
    const feeding=kind==='graze', water=kind==='drink', watch=kind==='lookout';
    const pair=kind==='preen' || kind==='display';
    bank.visible=water;
    grass.visible=feeding || watch;
    branch.visible=pair || watch || kind==='gumnut' || kind==='twig';
    stem.visible=kind==='twig';
    twig.visible=stem.visible && t<7.53;
    branch.position.set(0,watch?.32:0,watch?.24:0);
    bird.root.position.set(0,water?.014:0,0);
    other.root.position.set(watch?.235:pair?.201:.098,watch?.32:0,watch?.24:feeding?.32:0);
    other.root.visible=pair || watch || feeding;
    shadow.visible=feeding || watch || water;
    shadow.position.copy(bird.root.position);
    shadow.position.y+=.001;
    second.visible=feeding;
    second.position.copy(other.root.position);
    second.position.y+=.001;
    nut.visible=blade.visible=splash.visible=drop.visible=flake.visible=false;
    const {head,jaw}=bird;
    const move=g.rig?.reduced?0:1;
    traces.clear();
    // Width of the subject and depth of the shot, allowing for subtitles.
    function frame(x,y,z,yaw,tilt,width,height) {
      aim.set(x,y,z);
      const r=Math.max(height,width/Math.max(.32,aspect))/(2*Math.tan(PI/8));
      eye.set(-sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt)).multiplyScalar(r).add(aim);
    }
    if(feeding || watch || water) {
      const beat=t+.095*sin(1.8*t), phase=beat%(water?4.8:3.35);
      const alarm=watch?ease(t,24,24.75):0;
      const dip=pulse(phase,.07,.86,1.58,2.22)*(1-alarm);
      const lift=pulse(phase,1.62,2.32,2.85,3.26)*(1-alarm);
      bird.pose(t,true,{dip,crest:.91*alarm,stretch:watch?pulse(t,24.7,25.38,26.63,28):0});
      // Pick a fresh target on each dip. The seed stays put until contact.
      const side=.026*sin(.84*(beat-phase+1.3));
      if(!water)grass.userData.bend(side,dip*move);
      head.rotation.x+=.095*dip+(water?.43:.16)*lift;
      head.rotation.y+=dip*(-.18+side*5)+(1-dip)*.32*sin(2*t);
      touch(head,point.set(side,water?-.017:.002,reach),dip);
      jaw.rotation.x=-.17*dip*(.6+.4*sin(17*t))-.11*lift*(.5+.5*sin(20*t));
      if(water) {
        splash.visible=phase>.85 && phase<2.15;
        splash.position.set(side,.004,reach);
        splash.scale.setScalar(.008+.22*Math.max(0,phase-.85));
        splash.material.opacity=.8*(1-ease(phase,1.05,2.15));
        drop.visible=phase>1.69 && phase<2.21;
        drop.position.copy(tip).applyQuaternion(head.quaternion).add(head.position).add(bird.root.position);
        drop.position.y-=.003+2.45*Math.max(0,phase-1.95)**2;
        drop.scale.set(1,1.8,1);
      } else {
        const seed=feeding && t>=10 && t<20;
        const size=1-ease(phase,2.31,2.82);
        if(seed) {
          flake.visible=phase<2.82;
          flake.position.set(side,.004,reach);
          if(phase>=1.46) flake.position.copy(tip).applyQuaternion(head.quaternion).add(head.position);
          flake.scale.set(1.76*size,1.33*size,2.33*size);
        } else {
          blade.visible=phase>1.46 && phase<2.82 && !alarm;
          blade.scale.setScalar(1.4*size);
          blade.position.set(0,-.051,-.062);
          blade.rotation.set(-.21,.55,-.12);
        }
        other.pose(t+1.2,!watch,{crest:watch?.85*pulse(t,22,23.7,26,29):.2+.14*sin(2*t)});
        other.head.rotation.y+=.91*sin(1.3*t);
        other.jaw.rotation.x=watch?-.34*pulse(t,23.7,24,24.45,24.8):0;
      }
      const wide=watch?1:feeding?move*ease(t,16,21):0;
      const focus=move*pulse(t,1,5,15,18);
      frame((watch?.1:.04)*wide,.157+(watch?.14:.027)*wide-.032*focus,-.049+.1*wide,
        1.1+.19*move*sin(.17*t)+(watch?-.37:.22)*wide,.26-.13*wide,.57+.22*wide-.097*focus,.68+(watch?.43:.12)*wide);
    } else if(kind==='twig') {
      // The leafy end and the bill share a pivot from the bite through
      // the release. A free fall starts at that exact point, even on seek.
      const nibble=pulse(t,1,2.1,6.93,7.68)+pulse(t,9,10.2,16.8,18.3);
      const pull=ease(t,4.08,5.37), fall=Math.max(0,t-6.93);
      const bite=.5+.5*sin(15*t);
      bird.pose(t,false);
      head.rotation.x-=.22*nibble;
      head.rotation.y-=nibble*(.24+.09*bite-.73*pull*(1-ease(t,7,9)));
      twig.position.copy(snap);
      twig.position.x-=.068*pull;
      twig.position.y+=.053*pull;
      twig.position.z-=.015*pull;
      point.copy(twig.position).lerp(snap,ease(t,7.7,9));
      point.y-=.007;
      touch(head,point,nibble);
      jaw.rotation.x=-nibble*(.062+.19*bite*(1-pulse(t,4,5,6.7,7)));
      twig.position.y-=4.9*fall*fall;
      twig.position.z-=.17*fall;
      twig.rotation.z=-.33*pull+4.1*fall;
      if(t>=6.93 && move)traces.burst('twig',release,fall);
      const closer=move*pulse(t,8,12,17,20);
      frame(.026,.18+.045*closer,-.073,.61+.47*closer,.14,.48-.149*closer,.65-.15*closer);
    } else if(kind==='gumnut') {
      const cycle=t%4.65, grip=.64+.36*pulse(cycle,0,.78,3.15,4.63);
      const crack=ease(grip,.96,1),chew=.5+.5*sin(16*t);
      bird.pose(t,false,{handle:grip});
      bird.feedFoot(nut);
      nut.visible=true;
      nut.rotation.set(.39,.91*sin(2*t),.26*sin(8*t));
      nut.scale.setScalar(1.34);
      bird.chest.rotation.x-=.21*crack;
      jaw.rotation.x=-.206*crack*chew;
      flake.visible=cycle>2.35&&cycle<2.68;
      flake.scale.setScalar(1);
      flake.position.copy(nut.position).applyQuaternion(head.quaternion).add(head.position);
      flake.position.x-=.014+.12*(cycle-2.35);
      if(move)traces.burst('gumnut',flake.position,cycle-2.35);
      flake.position.y-=4.9*(cycle-2.35)**2;
      const close=move*pulse(t,3,10,23,29);
      frame(-.01,.149+.041*close,-.045-.046*close,.71+.29*sin(.28*t)*move,.13,.373-.089*close,.614-.18*close);
    } else if(kind==='preen') {
      const groom=pulse(t,1,2.7,7,8.6)+pulse(t,9,10.35,17,18.5);
      const draw=.5+.5*sin(5.2*t+.62*sin(4.1*t));
      bird.pose(t,false,{groom,lift:groom*(.31+.075*draw)*ease(t,8.5,10.6)});
      other.pose(t+1.4,false);
      const bow=pulse(t,18.6,20.2,28.2,29.9),assist=pulse(t,19.5,20.9,27.9,29.2);
      head.rotation.x-=.86*bow;
      head.position.x+=.014*bow;
      head.position.y-=.067*bow;
      head.position.z-=.036*bow;
      other.chest.rotation.z+=.24*assist;
      other.chest.position.x-=.017*assist;
      other.head.rotation.y+=1.49*assist;
      other.head.rotation.x-=.17*assist;
      point.set(.032,.029,-.01+.017*sin(4*t)).applyQuaternion(head.quaternion).add(head.position).sub(other.root.position);
      touch(other.head,point,assist);
      other.jaw.rotation.x=-.154*draw*assist;
      const both=ease(t,14,20);
      frame(.078*both,.176+.02*both,-.042,1.1*(1-both)+.11,.24-.14*both,.455+.14*both,.7);
    } else {
      const exchange=ease(t,19,21);
      const sing=pulse(t,.4,1.9,5.2,6.6),answer=pulse(t,5,6,8.9,10);
      bird.pose(t,false,{crest:pulse(t,9.6,11,15,18)});
      other.pose(t+1.5,false,{crest:.78*pulse(t,13,14.4,17,19)});
      head.rotation.y-=.58+.23*sin(3*t);
      other.head.rotation.y+=1+.25*sin(2*t);
      jaw.rotation.x=-.24*sing*(.5+.5*sin(16*t));
      other.jaw.rotation.x=-.25*answer*(.5+.5*cos(18*t));
      const bow=exchange*(.5+.5*sin(2.2*t));
      head.position.x+=.04*exchange;
      head.position.y-=.025*bow;
      other.head.position.x-=.038*exchange;
      other.head.rotation.z+=.25*bow;
      frame(.1,.173,-.035,.32*move*sin(.17*t),.09,.563,.722);
    }
    traces.finish();
  }
  function dispose() {
    traces.dispose();
    root.removeFromParent();
    const owned=new Set();
    root.traverse(o=>{
      if(!o.isMesh)return;
      owned.add(o.geometry);
      if(o.material!==g.scene.userData.coat) owned.add(o.material);
      if(o.skeleton)owned.add(o.skeleton);
    });
    for(const item of owned)item.dispose();
  }
  return {root,pose,dispose,birds:[bird,other]};
}
