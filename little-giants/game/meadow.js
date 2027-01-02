import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {makeProps} from './props.js';
const P=Math.PI,TAU=2*P,C=Math.cos,S=Math.sin,V=T.Vector3;
let seed=73;
function rnd(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
function mat(c,extra={}){return new T.MeshStandardMaterial({color:c,...extra})}
function add(g,m,p,x,y,z){
 const o=new T.Mesh(g, m.isMaterial?m:mat(m)); p.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;
}
const orb=new T.SphereGeometry(1,16,10),tiny=new T.SphereGeometry(1,8,5);
function oval(p,x,y,z,rx,ry,rz,m,geo=orb){const o=add(geo,m,p,x,y,z);o.scale.set(rx,ry,rz);return o}
function cyl(p,x,y,z,r,h,m,n=40){return add(new T.CylinderGeometry(r,r,h,n),m,p,x,y,z)}
function group(p,x=0,y=0,z=0){const g=new T.Group(); p.add(g);g.position.set(x,y,z);return g}
function canvasTex(w,h,draw){
 const c=document.createElement('canvas'); c.width=w;c.height=h; draw(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex
}
const shadeTex=canvasTex(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffffff92');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,64,64)});
export function blob(p,x,z,w,d,y=0,opacity=.45){
 const o=add(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color:0x25112b,transparent:true,opacity,depthWrite:false,map:shadeTex}),p,x,y+.016,z);
 o.rotation.x=-P/2;o.castShadow=o.receiveShadow=false; return o
}
function batch(p,objects,flat=false){
 const pos=[],nor=[],col=[],ids=[],v=new V(),n=new V(),m=new T.Matrix3();
 for(const o of objects){
   o.updateMatrix();m.getNormalMatrix(o.matrix);
   const g=o.geometry,a=g.attributes,c=o.material.color,offset=pos.length/3;
   for(let i=0;i<a.position.count;i++){
     v.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix);
     n.fromBufferAttribute(a.normal,i).applyMatrix3(m).normalize();
     pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);
     const b=flat?1:Math.min(1,.58+Math.max(0,v.y)*.68); col.push(c.r*b,c.g*b,c.b*b)
   }
   if(g.index)for(let i of g.index.array)ids.push(offset+i);
   else for(let i=0;i<a.position.count;i++)ids.push(offset+i);
   o.removeFromParent()
 }
 const g=new T.BufferGeometry();g.setIndex(ids);
 for(const [name,data] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
 return add(g,mat(0xffffff,{vertexColors:true}),p,0,0,0)
}
export function makeHalo(p,x,y,z,size,color='#ffd774'){
 const q=new T.Sprite(new T.SpriteMaterial({map:shadeTex,color,transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false}));
 p.add(q);q.position.set(x,y,z);q.scale.setScalar(size);return q
}
function cloth(){
 const t=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#fff2cc';c.fillRect(0,0,w,h);
   for(let i=0;i<2;i++){
     c.fillStyle='rgba(230,40,33,.54)';c.fillRect(128,0,256,h);
     c.fillStyle='rgba(190,24,25,.46)';for(let j of [103,118,391,406])c.fillRect(j,0,4,h);
     c.fillStyle='#ffffff30';for(let j=0;j<w;j+=4)c.fillRect(j,0,1,h);
     c.translate(512,0);c.rotate(P/2)
   }
   for(let i=0;i<24000;i++){c.fillStyle=rnd()>.5?'#5e251114':'#ffffff27';c.fillRect(rnd()*w,rnd()*h,5,1)}
 });t.repeat.set(6,5);return t
}
function flowers(scene){
 const grass=group(scene),blades=[],cols=[],inds=[],color=new T.Color();
 function tuft(x,z,h,bend,dir,w){
   const j=blades.length/3;
   color.setHSL(.18+rnd()*.092,.51+rnd()*.26,.35+rnd()*.23);
   for(let i=0;i<=3;i++){
     const t=i/3,f=.13+.87*t,ox=C(dir)*bend*t*t,oz=S(dir)*bend*t*t;
     for(const k of [-1,1]){
       blades.push(x+ox+k*S(dir)*w*(1-t*t),h*t-.12,z+oz-k*C(dir)*w*(1-t*t));
       cols.push(color.r*f,color.g*f,color.b*f)
     }
     if(i<3){const n=j+i*2;inds.push(n,n+1,n+2,n+2,n+1,n+3)}
   }
 }
 for(let i=0;i<2500;i++){
   const s=rnd()*54-10,x=(rnd()<.5?-1:1)*(5.45+rnd()**1.45*14);
   let h=(.36+rnd()*3)*Math.min(1,.14+(Math.abs(x)-5.45)*.63);
   tuft(x,-s,h,h*(.08+rnd()*.54),rnd()*TAU,.03+rnd()*.13)
 }
 for(let i=0;i<800;i++){
   const s=rnd()*7+34,x=rnd()*15-7.5;
   tuft(x,-s,.8+rnd()*3,1,rnd()*TAU,.11)
 }
 for(let i=0;i<1900;i++){
   const s=rnd()*26-2,x=rnd()*10.8-5.4;if(s<9.5||s>13.56&&s<18.52)continue;
   const h=.145+rnd()*.24;tuft(x,-s,h,h*.55,rnd()*TAU,.028)
 }
 const geo=new T.BufferGeometry();geo.setIndex(inds);
 geo.setAttribute('position',new T.Float32BufferAttribute(blades,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
 const wind={value:0},blademat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 blademat.onBeforeCompile=s=>{
  s.uniforms.wind=wind;s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin(wind*1.65+position.x+position.z)*max(0.,position.y)*.061;')
 };
 const m=add(geo,blademat,grass,0,0,0);m.castShadow=false;
 // Long stems, leaves, daisies and golden pollen.
 const flora=group(scene),shapes=[],stem=mat(0x6b9933),greens=[mat(0x77b639),mat(0x439958),mat(0x8cbb35)];
 const petals=[mat(0xfffcee),mat(0xfff3dc),mat(0xffbc2c),mat(0xff9075),mat(0xffeccc)];
 const core=mat(0xf49811),pollen=mat(0xffca29);
 const stemGeo=new T.CylinderGeometry(.028,.055,1,7);
 for(let i=0;i<69;i++){
   const s=i<7?[4,8,10,14,20,26,29][i]:rnd()*42-5;
   const x=(i%2?-1:1)*(i<7?5.5:5.9+rnd()*6),y=(i<7?2.65:.9)+rnd()*3.8, z=-s;
   const size=.32+.6*rnd(),b=add(stemGeo,stem,flora,x,y/2,z);b.scale.y=y;
   shapes.push(b);
   for(let j=0;j<3;j++){
     const side=j%2?1:-1,l=oval(flora,x+side*.4,y*(.2+.2*j),z,.68,.099,.27,greens[(i+j)%3],tiny);
     l.rotation.z=side*.54;l.rotation.y=rnd()*.69;shapes.push(l);
   }
   const rot=new T.Euler(.16+rnd()*1.05,0,rnd()-.5),q=new T.Quaternion().setFromEuler(rot),c=petals[i%petals.length];
   function petal(a,r,h,w,d,l,material){
     const v=new V(C(a)*r,h,S(a)*r).multiplyScalar(size).applyQuaternion(q);
     const o=oval(flora,x+v.x,y+v.y,z+v.z,w*size,d*size,l*size,material,tiny);
     o.rotation.y=-a;o.rotateZ(.16);o.quaternion.premultiply(q);shapes.push(o)
   }
   petal(0,0,0,.32,.2,.32,core);
   for(let j=0;j<12;j++){petal(TAU*j/12,.535,0,.4,.079,.159,c);if(i<24)petal(TAU*j/12,.21,.135,.07,.075,.07,pollen)}
 }
 // Batch by strip so the camera can cull flowers behind it on mobile.
 const groups=new Map();
 for(const o of shapes){const id=Math.floor(o.position.z/7)*2+(o.position.x>0?1:0);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(o)}
 for(const slice of groups.values())batch(flora,slice).castShadow=false;
 return wind;
}
function ladybug(root){
 const bug=group(root),parts=[],black=mat(0x282137),red=mat(0xe62620,{roughness:.36}),white=mat(0xfff6d8);
 parts.push(oval(bug,0,.38,0,1.08,.38,1.29,black),oval(bug,0,.44,0,1.06,.68,1.23,red),oval(bug,0,.52,0,.036,.625,1.22,black));
 parts.push(oval(bug,0,.5,1.01,.745,.555,.56,black));
 for(const k of [-1,1]){
   for(let j=0;j<3;j++){
      const x=k*(.44+.23*(j%2)),z=(j-1)*.66;
      const dot=oval(bug,x,.44+.68*Math.sqrt(1-(x/1.06)**2-(z/1.23)**2),z,.195,.046,.207,black);
      dot.rotation.z=-k*.46;dot.rotation.x=z*.68;parts.push(dot);
      parts.push(oval(bug,k*.87,.17,z,.335,.125,.155,black));
   }
   parts.push(oval(bug,k*.305,.68,1.465,.195,.23,.085,white),oval(bug,k*.29,.685,1.54,.11,.15,.055,black),oval(bug,k*.29-.038,.746,1.59,.038,.04,.018,white));
   const a=cyl(bug,k*.46,1.1,1.08,.023,.62,black,7);a.rotation.z=-k*.51;parts.push(a,oval(bug,k*.616,1.37,1.08,.078,.078,.078,black))
 }
 batch(bug,parts,true);
 const wings=[];
 for(const k of [-1,1]){
   const w=group(bug,k*.82,.5,.35);
   oval(w,k*.88,0,-.3,1.12,.05,.55,mat(0xf3ffff,{transparent:true,opacity:.77}));wings.push(w);
 }
 return {bug,wings}
}
function button(p,x,y,z,r,color){
 const g=group(p,x,y,z),m=mat(color),b=cyl(g,0,.045,0,r,.09,m);
 const rim=add(new T.TorusGeometry(r*.9,r*.09,6,28),m,g,0,.082,0);rim.rotation.x=P/2;
 for(let i=0;i<4;i++)cyl(g,(i%2?1:-1)*r*.24,.09,(i>1?1:-1)*r*.24,r*.118,.01,0x453344,10);
 return g
}
function roundedPath(c,x,y,w,h,r){
 c.beginPath();
 c.moveTo(x+r,y);
 c.arcTo(x+w,y,x+w,y+h,r);
 c.arcTo(x+w,y+h,x,y+h,r);
 c.arcTo(x,y+h,x,y,r);
 c.arcTo(x,y,x+w,y,r);
 c.closePath();
}
function sticker(p,x,y,z,a,b,txt,bg='#124d4d'){
 const t=canvasTex(512,128,(c,w,h)=>{
  c.fillStyle=bg;roundedPath(c,0,0,w,h,46);c.fill();
  c.strokeStyle='#ffe6ae';c.lineWidth=3;c.setLineDash([9,5]);roundedPath(c,10,10,w-20,h-20,38);c.stroke();
  c.fillStyle='#fff5c7';c.textAlign='center';c.font='bold 72px Georgia';c.fillText(txt,w/2,87)
 });
 const o=add(new T.PlaneGeometry(a,b),mat(0xffffff,{map:t,transparent:true,alphaTest:.3}),p,x,y,z);o.castShadow=false
}
function biscuit(scene,x,z,h,r,clr){
 const o=group(scene,x,0,z),c=mat(clr);
 cyl(o,0,h/2,0,r,h,c);cyl(o,0,h-.06,0,r+.03,.075,0x9b5729);
 for(let i=0;i<11;i++){let a=i*2.399,rr=.77*Math.sqrt(i/11)*r;oval(o,rr*C(a),h,rr*S(a),.09,.047,.1,0x603121,tiny)}
 blob(scene,x,z,3*r,3*r,.02,.32);
}
export function meadow(scene){
 seed=73;
 const props=makeProps(),objects=[],occluders=[];
 // Each large prop gets local materials so a camera fade affects only that instance.
 function clearView(camera,p){
   for(const {x,s,r,materials} of occluders){
     const dy=p?s-p.s:0;
     const ratio=p?clamp01(-dy/Math.max(.1,p.s+camera.position.z)):0;
     const hide=p&&dy<-.3&&dy>-7.5&&Math.abs(x-(p.x+(camera.position.x-p.x)*ratio))<r+.4;
     for(const m of materials){
       if(m.transparent===!!hide)continue;
       m.transparent=!!hide;m.depthWrite=!hide;m.opacity=hide?.14:1;m.needsUpdate=true;
     }
   }
 }
 function clamp01(x){return Math.max(0,Math.min(1,x))}
 function prop(type,x,s,a=0,w=1,r=1){
   const o=props[type]();scene.add(o);o.position.set(x,0,-s);o.rotation.y=a;o.scale.setScalar(w);
   const materials=[];
   o.traverse(t=>{if(t.isMesh){t.material=t.material.clone();materials.push(t.material)}});
   occluders.push({x,s,r,materials});
   blob(scene,x,-s,r*3.4,r*2.7,.005,.43);return o
 }
 const dirt=canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#82aa49';c.fillRect(0,0,w,h);
   for(let i=0;i<9000;i++){
     c.fillStyle=['#d4d73538','#36541c20','#ffe5532a','#3a85282b'][i%4];c.beginPath();c.ellipse(rnd()*w,rnd()*h,.5+rnd()*6,1+rnd()*12,rnd()*TAU,0,TAU);c.fill()
   }
 });dirt.repeat.set(6,7);
 function ground(w,d,s,y,m){const b=add(new T.PlaneGeometry(w,d),m,scene,0,y,-s);b.rotation.x=-P/2;b.castShadow=false;return b}
 ground(56,78,17,-.44,mat(0x91ac45,{map:dirt}));
 const green=mat(0xffffff,{map:dirt});
 ground(48,30,-1.35,-.03,green);ground(48,34,35.45,-.03,green);
 const blanket=ground(13.8,14,2.4,0,mat(0xffffff,{map:cloth(),roughness:.97}));
 // Stitched fringe at the far edge of the picnic rug.
 const fringe=group(scene),fibres=[],palette=[mat(0xffedc1),mat(0xe45d4f)];
 for(let i=0;i<130;i++){
   const r=oval(fringe,(i-64.5)*.105,.004,-9.45,.043,.022,.12+rnd()*.075,palette[Math.floor(i/9)%2],tiny);r.rotation.y=rnd()*.42-.21;fibres.push(r)
 }
 batch(fringe,fibres);
 prop('basket',-6.18,3.75,.23,1,3.12); objects.push([-6.18,3.75,3.42,2.12,.23,8]);
 prop('apple',3.73,2.25,-.32,1,1.3);objects.push([3.73,2.25,1.28]);
 prop('thermos',6,5.6,-.5,1,1);prop('cup',-4.6,8.65,.22,1,1.02);objects.push([-4.6,8.65,1.06]);
 prop('orange',4.55,10.45,-.19,.91,1.3); objects.push([4.55,10.45,1.37]);
 prop('sandwich',-4.2,21.34,.38,1,1.73);objects.push([-4.24,21.5,1.65,1.45,.38,2.42]);
 prop('apple',5.88,22.74,0,1.44,1.82); objects.push([5.88,22.74,1.8]);
 prop('cup',-6.94,24.9,.4,1.65,1.5);
 prop('thermos',-7.05,30.7,1.28,1.52,1.4);
 prop('basket',6.35,38.65,-.37,1.52,4);
 prop('orange',-5.45,31.4,.5,1.25,1.96);
 const cookies=[[1.46,6.85,1.13,.87],[-.26,6.18,.79,.39]];
 for(let [x,s,r,h] of cookies)biscuit(scene,x,-s,h,r,0xda8a36);
 button(scene,2.82,0,-4.4,.39,0x128b86);button(scene,-2.9,0,-.44,.58,0xf5b336);
 button(scene,-3.6,0,-10.7,.51,0xe84136);
 // A moving, reflective puddle with hand-painted ripples.
 const water=new T.MeshStandardMaterial({color:0x3ebdc7,roughness:.2,metalness:.08});
 ground(46,5.36,16.05,-.24,water);
 const ripples=[],glint=new T.MeshBasicMaterial({color:0xc5ffea,transparent:true,opacity:.72});
 for(let i=0;i<26;i++){
   const r=add(new T.RingGeometry(.36,.386,24,1,0,(1+rnd())*P),glint,scene,rnd()*14-7,-.225,-13.8-rnd()*4.5);
   r.rotation.x=-P/2;r.castShadow=false;ripples.push(r)
 }
 const rocks=[],rockm=[mat(0xab9674),mat(0xd6b981),mat(0x886348),mat(0x709649)];
 for(let i=0;i<88;i++){
   let x=i%2?5.8+rnd()*3:-5.8-rnd()*3,s=rnd()*27-1;
   if(i<38){x=(i%19-9)*.68;s=i<19?13.46:18.61}
   rocks.push(oval(scene,x,-.22,-s,.42+rnd()*.21,.2+rnd()*.14,.35+rnd()*.2,rockm[i%4],tiny))
 }
 batch(scene,rocks);
 // Ice block stick swivel bridge.
 const hinge=group(scene,-1.3,0,-13.1),wood=mat(0xffc677);
 const plank=group(hinge);
 const path=new T.Shape();path.moveTo(-.74,-.2);path.lineTo(-.74,5.65);path.absarc(0,5.65,.74,P,0,true);path.lineTo(.74,-.2);path.absarc(0,-.2,.74,0,-P,true);
 const deck=add(new T.ExtrudeGeometry(path,{depth:.12,bevelEnabled:true,bevelSize:.045,bevelThickness:.04,bevelSegments:2}),wood,plank,0,0,0);deck.rotation.x=-P/2;
 for(let k=-1;k<2;k++)for(let i of [-1,1]){
   const bar=add(new T.BoxGeometry(.42,.018,.075),0xc87731,plank,i*.169,.162,-3.06+k*.56);bar.rotation.y=-i*.6;
 }
 hinge.rotation.y=-P/2;
 button(hinge,0,.168,0,.43,0xff4b36);
 const tin=group(scene,0,0,-29.5);
 const blue=mat(0x15798b,{metalness:.13}),cream=mat(0xffbf45);
 function box(y,h,w,d,m){return add(new T.BoxGeometry(w,h,d),m,tin,0,y,0)}
 box(1.44,2.88,11.5,9,blue);box(.22,.18,11.53,9.04,cream);
 box(2.78,.37,11.63,9.1,0xff6a31);box(2.964,.072,11.65,9.12,cream);box(3.002,.006,11.4,8.88,0x298f98);
 sticker(tin,0,1.57,4.51,5.3,1.3,'BISCUITS');
 for(let i of [-1,1])for(let j=0;j<3;j++)oval(tin,i*(3.4+j*.81),1.53,4.5,.33,.33,.05,0xffce6a)
 const bug=ladybug(scene);bug.bug.position.set(1.45,0,-21.75);objects.push([1.45,21.75,1.22]);
 const wind=flowers(scene);
 const dust=new T.BufferGeometry(),v=new Float32Array(350*3);
 for(let i=0;i<v.length;i+=3){v[i]=rnd()*20-10;v[i+1]=rnd()*9;v[i+2]=rnd()*-40+5}
 dust.setAttribute('position',new T.BufferAttribute(v,3));
 const pollen=new T.Points(dust,new T.PointsMaterial({color:0xfff3ad,size:.068,map:shadeTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));scene.add(pollen);
 return {objects,cookies,hinge,bug,clearView,update(t,ride){
   wind.value=t;pollen.position.set(C(t*.5),S(t*.83)*.53,S(t*.35)*1.2);
   ripples.forEach((o,i)=>{o.scale.setScalar(.5+.3*S(t*1.9+i*3)+.16*(i%4));o.rotation.z=t*.5+i*7});
   for(const [i,w] of bug.wings.entries()){w.visible=ride;w.rotation.z=(i?1:-1)*(.32+.65*S(t*34))}
 }}
}
