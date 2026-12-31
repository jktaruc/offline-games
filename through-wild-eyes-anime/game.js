import * as T from '../parramatta-park-v3/js/vendor/three-bundle.min.js';
import {backdrop,barkArt} from './art.js';
import {poses} from './cockatoo-art.js';
const $=id=>document.getElementById(id);
$('paintedBackdrop').style.backgroundImage='url('+backdrop+')';
const sprite=$('sprite'); const spriteImgs=poses.map(src=>{const im=new Image();im.src=src;return im});let shownPose=-1;
const canvas=$('c');let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){$('label').style.display='none';$('fallback').style.display='block';document.querySelector('header').style.display='none';$('controls').style.display='none';$('status').style.display='none';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;
const scene=new T.Scene();const camera=new T.PerspectiveCamera(45,1,.05,280);
scene.fog=new T.FogExp2(0xb0cec0,.0095);
const sunPos=new T.Vector3(-35,30,-50);
const hemi=new T.HemisphereLight(0xfff3d6,0x809cba,1.30);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe8b5,1.65);sun.position.copy(sunPos);scene.add(sun);
const fill=new T.DirectionalLight(0xc7e9ed,.35);fill.position.set(35,20,25);scene.add(fill);
const gradient=new T.DataTexture(new Uint8Array([60,132,196,255]),4,1,T.RedFormat);gradient.minFilter=gradient.magFilter=T.NearestFilter;gradient.needsUpdate=true;
let mode='anime';const pairs=[];
function mats(color,{roughness=.92,vertexColors=false,side=T.FrontSide,map=null}={}){
 let a=new T.MeshToonMaterial({color,gradientMap:gradient,vertexColors,side,map}), n=new T.MeshStandardMaterial({color,roughness,vertexColors,side,map});
 pairs.push({a,n,meshes:[]});return pairs[pairs.length-1];
}
function mesh(g,p,parent=scene){let m=new T.Mesh(g,p.a);p.meshes.push(m);parent.add(m);return m}
function inst(g,p,count){let m=new T.InstancedMesh(g,p.a,count);p.meshes.push(m);scene.add(m);return m}
function appearance(next){mode=next;for(let p of pairs){for(let m of p.meshes)m.material=next==='anime'?p.a:p.n}
 hemi.intensity=next==='anime'?1.30:1.65;sun.intensity=next==='anime'?1.65:2.65;
 $('paint').setAttribute('aria-pressed',String(next==='anime'));$('natural').setAttribute('aria-pressed',String(next==='natural'));}
$('paint').onclick=()=>appearance('anime');$('natural').onclick=()=>appearance('natural');
let seed=87291;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}const range=(a,b)=>a+rand()*(b-a);
const V=(x,y,z)=>new T.Vector3(x,y,z);
const mix=(a,b,t)=>a+(b-a)*t;const clamp=T.MathUtils.clamp;
const dummy=new T.Object3D(), col=new T.Color();
const sky=new T.Mesh(new T.SphereGeometry(200,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sunDir:{value:sunPos.clone().normalize()}},vertexShader:`
 varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,fragmentShader:`
 varying vec3 p;uniform vec3 sunDir;
 void main(){vec3 d=normalize(p);float y=max(0.,d.y);vec3 c=mix(vec3(1.,.88,.70),vec3(.30,.66,.86),pow(clamp(y+.22,0.,1.),.65));float s=pow(max(dot(d,sunDir),0.),14.);c=mix(c,vec3(1.,.85,.60),s*.40);float core=smoothstep(.9975,.9988,dot(d,sunDir));c=mix(c,vec3(1.,.97,.79),core);gl_FragColor=vec4(c,1.);}
`}));scene.add(sky);
function cloudTexture(){
 let c=document.createElement('canvas');c.width=512;c.height=160;let x=c.getContext('2d');
 x.clearRect(0,0,512,160);
 for(let i=0;i<36;i++){let t=i/35,xx=40+t*430,yy=104-Math.sin(t*Math.PI)*range(21,57)+range(-10,10),r=range(19,55)*Math.sin(t*Math.PI+.12)+6;
 let g=x.createRadialGradient(xx,yy,3,xx,yy,r);g.addColorStop(0,'rgba(255,249,221,.94)');g.addColorStop(.54,'rgba(255,247,218,.80)');g.addColorStop(.86,'rgba(231,220,209,.30)');g.addColorStop(1,'rgba(239,227,214,0)');x.fillStyle=g;x.beginPath();x.arc(xx,yy,r,0,6.283);x.fill()}
 let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m}
const cloudTex=cloudTexture();
for(let i=0;i<13;i++){let m=new T.Sprite(new T.SpriteMaterial({map:cloudTex,transparent:true,opacity:range(.48,.85),depthWrite:false,fog:false}));m.position.set(range(-100,95),range(22,48),range(-135,-52));m.scale.set(range(22,46),range(6,12),1);scene.add(m)}
// Broad ribbon river winding between irregular hand-coloured banks.
const center=z=>3.6*Math.sin(z*.036)+1.8*Math.sin(z*.083);
const riverWidth=z=>11.6+1.3*Math.sin(z*.025+1.4);
const groundY=(x,z)=>{
 let dist=Math.abs(x-center(z))-riverWidth(z);
 return .05+Math.max(0,Math.min(3.6,dist*.16))+.22*Math.sin(x*.18+z*.06)*Math.min(1,Math.max(0,dist/8))+.28*Math.sin(z*.09)*Math.min(1,Math.max(0,dist/8));
};
function shore(side){
 const pos=[],colors=[],ind=[];const swatches=['#557d4c','#76964f','#93ad63','#608f61','#83a35a','#70954e'].map(s=>new T.Color(s));
 for(let j=0;j<=105;j++){let z=-105+j*2;for(let k=0;k<=23;k++){let d=k*2.4,xx=center(z)+side*(riverWidth(z)+d-.35);let y=groundY(xx,z);pos.push(xx,y,z);let a=swatches[(Math.floor((Math.sin(xx*.16+z*.08)+1)*2)+Math.floor(rand()*2))%swatches.length];let shade=k===0?new T.Color('#c3b58a'):a;colors.push(shade.r,shade.g,shade.b)}}
 for(let j=0;j<105;j++)for(let k=0;k<23;k++){const a=j*24+k;ind.push(a,a+24,a+1,a+1,a+24,a+25)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ind);g.computeVertexNormals();mesh(g,mats(0xffffff,{vertexColors:true,side:T.DoubleSide}))}
shore(-1);shore(1);
const waterMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:{value:0},style:{value:1}},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 p;uniform float time;uniform float style;
 float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 void main(){
 float n=noise(vec2(p.x*.36+time*.07,p.z*.76-time*.035));float wave=sin(p.z*2.2+sin(p.x*.35)*2.7+time*.65+n*2.);
 float shore=clamp(abs(p.x-(3.6*sin(p.z*.036)+1.8*sin(p.z*.083)))/(11.6+1.3*sin(p.z*.025+1.4)),0.,1.);
 vec3 base=mix(vec3(.16,.44,.52),vec3(.42,.66,.58),smoothstep(.45,1.,shore));base=mix(base,vec3(.37,.67,.68),n*.37);
 float glint=pow(max(0.,wave),23.)*smoothstep(.49,.76,noise(vec2(p.x*.17,p.z*1.7)))*(.65+.35*style);
 base=mix(base,vec3(.91,.92,.72),glint*.66);float d=length(cameraPosition-p);base=mix(base,vec3(.68,.78,.68),1.-exp(-d*.005));gl_FragColor=vec4(base,1.);
 }`});
let wp=[],wi=[];for(let i=0;i<=180;i++){let z=-110+i*1.23;for(let s of [-1,1])wp.push(center(z)+s*(riverWidth(z)+.1),.03,z)}for(let i=0;i<180;i++){let a=2*i;wi.push(a,a+1,a+2,a+1,a+3,a+2)}
let wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(wp,3));wg.setIndex(wi);scene.add(new T.Mesh(wg,waterMat));
// Tapered hand-painted branches, smooth curves and layers of foliage.
const wood=mats(0xa89579),woodDark=mats(0x8b795f),woodLight=mats(0xc3b69a), rock=mats(0xa7aea1);
const cyl=new T.CylinderGeometry(1,1,1,8,1), cone=new T.CylinderGeometry(.58,1,1,9,1);
function branch(a,b,r0,r1,p=wood,parent=scene){
 let d=b.clone().sub(a);let g=new T.CylinderGeometry(r1,r0,d.length(),8,1);let m=mesh(g,p,parent);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;
}
function barkBranch(points,radii,parent=scene){
 for(let i=0;i<points.length-1;i++)branch(points[i],points[i+1],radii[i],radii[i+1],i%3===1?woodLight:wood,parent)
}
// Leaf clusters use irregular cut-out cards painted in translucent local layers.
function leafTex(){
 let c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d');
 for(let k=0;k<116;k++){
  let a=range(0,Math.PI*2),rr=Math.sqrt(rand())*110,x=128+Math.cos(a)*rr,y=128+Math.sin(a)*rr*.84;
  let length=range(20,47),w=range(5.0,11),ang=a+range(-1.6,1.6);g.save();g.translate(x,y);g.rotate(ang);
  const c1=['#234b49','#376b51','#4e8b56','#7ba55f','#b0bf74','#dbd695'][Math.floor(rand()*6)];g.fillStyle=c1;
  g.beginPath();g.moveTo(-length*.5,0);g.bezierCurveTo(-length*.12,-w,length*.25,-w*.9,length*.5,0);g.bezierCurveTo(length*.2,w,-length*.22,w,-length*.5,0);g.fill();
  if(k%3===0){g.strokeStyle='#e1d5a23e';g.lineWidth=.6;g.beginPath();g.moveTo(-length*.45,0);g.quadraticCurveTo(0,-1,length*.44,0);g.stroke()}g.restore();
 }
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
const leafMap=leafTex(),leavesMat=new T.MeshBasicMaterial({map:leafMap,transparent:true,alphaTest:.44,side:T.DoubleSide,color:0xffffff,fog:true,depthWrite:true});
const clumpData=[];function clump(x,y,z,sz){
 let pal=['#dfedca','#aacbaf','#dee5a4','#b7d8cd','#f4eab6'];for(let j=0;j<3;j++)clumpData.push({x:x+range(-.25,.25)*sz,y:y+range(-.15,.15)*sz,z:z+range(-.25,.25)*sz,s:sz*range(.82,1.16),rx:range(-.56,.56),ry:j*Math.PI/3+range(-.4,.4),rz:range(-.4,.4),c:pal[Math.floor(rand()*pal.length)]})}
function tree(x,z,h){
 let y=groundY(x,z),ang=range(-1,1),s=range(.16,.28)*h/6;
 let base=V(x,y,z),p1=V(x+ang*.55,y+h*.39,z+range(-.45,.45)),p2=V(x+ang*1.3,y+h*.72,z+range(-.65,.65)),top=V(x+ang*1.65,y+h,z+range(-.85,.85));
 barkBranch([base,p1,p2,top],[s,s*.72,s*.41,s*.13]);
 for(let i=0;i<6;i++){
  let a=i*1.08+range(-.5,.5),from=i<3?p1.clone().lerp(p2,range(.2,.85)):p2.clone().lerp(top,range(.02,.55));
  let len=range(.16,.34)*h,tip=V(from.x+Math.cos(a)*len,from.y+range(.14,.28)*h,from.z+Math.sin(a)*len);
  let mid=from.clone().lerp(tip,.53).add(V(0,-.25,0));barkBranch([from,mid,tip],[s*.43,s*.23,.025]);
  clump(tip.x,tip.y,tip.z,range(.31,.45)*h);clump(mid.x,mid.y+.55,mid.z,range(.22,.34)*h);
 }
 clump(top.x,top.y,top.z,h*.43);
}
for(let j=0;j<65;j++){let z=range(-96,85),side=j%2?1:-1,x=center(z)+side*(riverWidth(z)+range(3.5,23));if(Math.abs(x-15)<9&&Math.abs(z-4)<14)continue;tree(x,z,range(7,14))}
for(let j=0;j<30;j++){let z=range(-100,90),side=j%2?1:-1,x=center(z)+side*(riverWidth(z)+range(.6,2.5));if(Math.abs(z-4)<7&&side===1)continue;clump(x,groundY(x,z)+.46,z,range(1.25,2.3));}
// Layered gum silhouettes soften the horizon beyond the opposite bank.
for(let i=0;i<14;i++){let z=-115+i*17,x=-53-range(0,15),h=range(12,20);tree(x,z,h);}
const hillmat=mats(0x729383);for(let i=0;i<8;i++){let m=mesh(new T.SphereGeometry(1,26,12),hillmat);m.scale.set(range(17,29),range(7,12),range(23,31));m.position.set(-74,-3,-105+i*30)}
// The perch is deliberately placed above the water, near low-hanging leaves.
const perchPos=V(14.7,3.8,4);
const mainRoot=V(19.2,groundY(19.2,4.5),4.5);
const trunkMid=V(19.0,4.0,4.3),trunkTop=V(18.8,13.8,5.1);
barkBranch([mainRoot,V(19.5,2.1,4.2),trunkMid,V(19.9,8.1,4.6),trunkTop],[.63,.52,.45,.28,.13]);
barkBranch([trunkMid,V(17.1,3.56,4.2),V(14.6,3.68,4),V(12.4,4.02,3.5)],[.27,.20,.12,.035]);
barkBranch([V(19.8,7.3,4.5),V(15.4,8.5,3.5),V(12.9,10.2,2.7)],[.28,.12,.025]);clump(13.2,10.5,2.8,5.4);clump(17.2,11.4,4.2,6.2);clump(19,14,5.1,6.8);
const leafInst=new T.InstancedMesh(new T.PlaneGeometry(1,1),leavesMat,clumpData.length);
clumpData.forEach((o,i)=>{dummy.position.set(o.x,o.y,o.z);dummy.rotation.set(o.rx,o.ry,o.rz);dummy.scale.set(o.s,o.s*.8,o.s);dummy.updateMatrix();leafInst.setMatrixAt(i,dummy.matrix);leafInst.setColorAt(i,col.set(o.c))});scene.add(leafInst);
// Tufted, tapered hand-coloured grass blades as a single instanced geometry.
const grassGeo=new T.BufferGeometry();let gp=[],gi=[];for(let i=0;i<7;i++){let a=i*2.4,bx=Math.cos(a)*range(.025,.14),bz=Math.sin(a)*range(.025,.14),h=range(.22,.64),sx=Math.cos(a)*.24,sz=Math.sin(a)*.24,w=range(.028,.061),k=gp.length/3;gp.push(bx-w*Math.sin(a),0,bz+w*Math.cos(a),bx+w*Math.sin(a),0,bz-w*Math.cos(a),bx+sx*.4+w*.55*Math.sin(a),h*.55,bz+sz*.4-w*.55*Math.cos(a),bx+sx*.4-w*.55*Math.sin(a),h*.55,bz+sz*.4+w*.55*Math.cos(a),bx+sx,h,bz+sz);gi.push(k,k+1,k+2,k,k+2,k+3,k+3,k+2,k+4)}
grassGeo.setAttribute('position',new T.Float32BufferAttribute(gp,3));grassGeo.setIndex(gi);grassGeo.computeVertexNormals();
const grasses=inst(grassGeo,mats(0xffffff,{side:T.DoubleSide}),3600),gpals=['#365f43','#54804e','#7fa36b','#9eb46b','#c3c07a','#648b56'];
for(let i=0;i<3600;i++){let z=range(-78,68),side=i%2?-1:1,dist=range(.35,12),x=center(z)+side*(riverWidth(z)+dist);dummy.position.set(x,groundY(x,z),z);dummy.rotation.set(0,rand()*6.28,0);let s=range(.55,1.6);dummy.scale.set(s,s,s);dummy.updateMatrix();grasses.setMatrixAt(i,dummy.matrix);grasses.setColorAt(i,col.set(gpals[Math.floor(rand()*gpals.length)]))}
const stones=inst(new T.IcosahedronGeometry(1,1),rock,110);
for(let i=0;i<110;i++){let z=range(-85,75),side=i%2?-1:1,x=center(z)+side*(riverWidth(z)+range(.05,.85));let s=range(.16,.65);dummy.position.set(x,groundY(x,z)-.05,z);dummy.rotation.set(range(-.2,.2),rand()*6.28,range(-.25,.25));dummy.scale.set(s,s*.54,s*.8);dummy.updateMatrix();stones.setMatrixAt(i,dummy.matrix)}
// Small riverbank blossoms (not a navigational objective).
const blooms=inst(new T.IcosahedronGeometry(.11,1),mats(0xf6e1a1),180);
for(let i=0;i<180;i++){let z=range(-19,24),x=center(z)+(i%2?-1:1)*(riverWidth(z)+range(.4,4.4));dummy.position.set(x,groundY(x,z)+range(.23,.48),z);dummy.rotation.set(0,rand()*5,0);let s=range(.44,1.1);dummy.scale.set(s,.6*s,s);dummy.updateMatrix();blooms.setMatrixAt(i,dummy.matrix)}
// Distant simplified Powerhouse-inspired lattice silhouette: art reference, not measured architecture.
const building=new T.Group();building.position.set(-23,groundY(-23,-54),-54);scene.add(building);
function box(x,y,z,w,h,d,p,parent){let m=mesh(new T.BoxGeometry(w,h,d),p,parent);m.position.set(x,y,z);return m}
const off=mats(0xe7e4cb),glass=mats(0x72979d);
box(0,2.8,0,8.8,5.6,6,glass,building);box(0,5.9,0,9.2,.45,6.4,off,building);
for(let i=0;i<5;i++){let x=-4.4+i*2.2;branch(V(x,0,3.08),V(x,5.7,3.08),.09,.09,off,building);if(i<4){branch(V(x,0,3.15),V(x+2.2,5.7,3.15),.13,.13,off,building);branch(V(x+2.2,0,3.15),V(x,5.7,3.15),.13,.13,off,building)}}
// A purpose-built stylised sulphur-crested cockatoo. +Z points toward the bill.
const bird=new T.Group();bird.position.copy(perchPos);scene.add(bird);
const ivory=mats(0xfff6e4),white=mats(0xf9efdc),shade=mats(0xdedccf),cool=mats(0xc4d3d0),yellow=mats(0xf0ca41),yellowHi=mats(0xffe66c),yellowLow=mats(0xe3b949),bill=mats(0x41494e),billHi=mats(0x626c70),skin=mats(0x8c9a95),iris=mats(0x35312a),dark=mats(0x142b32),shine=new T.MeshBasicMaterial({color:0xfff9e4});
const sphere=new T.SphereGeometry(1,30,22);
function egg(parent,p,x,y,z,a,b,c,rx=0,ry=0,rz=0){let m=mesh(sphere,p,parent);m.position.set(x,y,z);m.scale.set(a,b,c);m.rotation.set(rx,ry,rz);return m}
// Curved tapered feather with individual shaft and rounded edge; crease in the surface.
function feather(parent,pts,width,p,normal=V(0,1,0)){
 const curve=new T.CatmullRomCurve3(pts);let vs=[],ix=[];
 for(let i=0;i<=12;i++){
  let t=i/12,at=curve.getPoint(t),tangent=curve.getTangent(t),side=normal.clone().cross(tangent).normalize();if(side.length()<.05)side=V(1,0,0);
  let n=tangent.clone().cross(side).normalize(),w=width*Math.pow(Math.sin(Math.PI*(t*.91+.05)),.63)*(1-.3*t);
  for(let j=0;j<5;j++){let q=j/2-1;const b=at.clone().addScaledVector(side,w*q).addScaledVector(n,.025*(1-q*q)*Math.sin(Math.PI*t));vs.push(b.x,b.y,b.z)}
 }
 for(let i=0;i<12;i++)for(let j=0;j<4;j++){let a=i*5+j;ix.push(a,a+5,a+1,a+1,a+5,a+6)}
 let g=new T.BufferGeometry();g.setAttribute('position', new T.Float32BufferAttribute(vs,3));g.setIndex(ix);g.computeVertexNormals();return mesh(g,p,parent)
}
for(let p of [white,ivory,shade,cool,yellow,yellowHi,yellowLow]){p.a.side=p.n.side=T.DoubleSide}
const torso=new T.Group();bird.add(torso);
// Continuous torso/neck contour instead of intersecting spheres.
function contours(rows){const ps=[],ii=[];for(let i=0;i<rows.length;i++){let [y,c,rx,rz]=rows[i];for(let j=0;j<=40;j++){let a=j/40*6.283185;ps.push(Math.cos(a)*rx,y,c+Math.sin(a)*rz)}}for(let i=0;i<rows.length-1;i++)for(let j=0;j<40;j++){let a=i*41+j;ii.push(a,a+41,a+1,a+1,a+41,a+42)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ii);g.computeVertexNormals();return g}
mesh(contours([[.24,-.18,.025,.045],[.28,-.16,.12,.17],[.37,-.13,.211,.28],[.48,-.09,.251,.34],[.60,-.06,.265,.346],[.73,-.02,.251,.299],[.85,.04,.213,.244],[.96,.12,.180,.201],[1.07,.17,.168,.17],[1.18,.18,.17,.17],[1.25,.195,.09,.11],[1.28,.195,.01,.015]]),ivory,torso);
const head=new T.Group();head.position.set(0,1.015,.195);torso.add(head);
egg(head,ivory,0,.175,.04,.225,.243,.232,-.08);

egg(head,billHi,0,.085,.264,.105,.094,.10);
function beakGeom(rows){let ps=[],is=[];for(let i=0;i<rows.length;i++){let [y,z,halfX,halfZ]=rows[i];for(let j=0;j<=18;j++){let a=j/18*Math.PI*2;ps.push(Math.cos(a)*halfX,y,z+Math.sin(a)*halfZ)}}for(let i=0;i<rows.length-1;i++)for(let j=0;j<18;j++){let a=i*19+j;is.push(a,a+1,a+19,a+1,a+20,a+19)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(is);g.computeVertexNormals();return g}
mesh(beakGeom([[.23,.257,.02,.01],[.19,.316,.115,.105],[.115,.355,.128,.119],[.045,.385,.105,.099],[-.025,.407,.061,.04],[-.087,.364,.014,.013],[-.092,.356,.002,.002]]),bill,head);bill.a.side=bill.n.side=T.DoubleSide;
egg(head,billHi,0,-.025,.281,.076,.064,.096,-.3);
for(let s of [-1,1]){
 egg(head,skin,.202*s,.18,.119,.025,.057,.055,0,-s*.25);
 
 egg(head,iris,.221*s,.180,.123,.015,.045,.040,0,-s*.30);
 egg(head,dark,.232*s,.183,.130,.011,.030,.029,0,-s*.33);
 const q=new T.Mesh(new T.SphereGeometry(.012,10,8),shine);head.add(q);q.position.set(.241*s,.198,.140);
 egg(head,dark,.101*s,.196,.302,.012,.012,.023,-.2,s*.3);
 egg(head,yellowHi,.177*s,.072,-.035,.014,.050,.044,0,0,-s*.4);
}
const crest=new T.Group();crest.position.set(0,.366,-.029);head.add(crest);
for(let i=0;i<7;i++){let l=.22+i*.016,x=(i-3)*.028,z=-.005-i*.017;
 feather(crest,[V(x,0,z),V(x*1.05,l*.57,z-.08-i*.009),V(x*1.4,l*.83,z-.18-i*.012),V(x*1.22,l*.60,z-.27-i*.016)],.047-i*.001,i%2?yellowHi:yellow,V(0,0,1))}
const tail=new T.Group();torso.add(tail);tail.position.set(0,.38,-.28);
for(let i=0;i<9;i++){let t=(i-4)/4;feather(tail,[V(.10*t,0,0),V(.15*t,-.13,-.35),V(.19*t,-.23,-.63+.07*Math.abs(t))],.067,i%3===0?cool:shade,V(0,1,0));}
let wings=[];for(let s of [-1,1]){
 const w=new T.Group();w.position.set(.22*s,.77,-.07);torso.add(w);const folded=new T.Group(),spread=new T.Group();w.add(folded,spread);
 egg(folded,white,.011*s,-.105,-.092,.07,.235,.236,-.45,0,-s*.18);
 // Overlapping cream primaries and scalloped coverts on folded wing.
 for(let i=0;i<8;i++){const x=s*(.062+.021*Math.sin(i*.45)),y=-.005-i*.029,z=.05-i*.024;
 feather(folded,[V(x,y,z),V(x+s*.035,y-.18,z-.18),V(x-.025*s,y-.31,z-.45+i*.009)],.056,i%3===0?cool:shade,V(s,0,0))}
 for(let row=0;row<2;row++)for(let i=0;i<6;i++){let x=s*(.079+.012*row),y=.06-i*.035-row*.062,z=.055-i*.013+row*.02;
 feather(folded,[V(x,y,z),V(x+s*.018,y-.085,z-.07),V(x-s*.01,y-.14,z-.16)],.041,(i+row)%3?ivory:white,V(s,0,0))}
 egg(spread,white,.23*s,.007,-.055,.31,.09,.215,0,-s*.05,0);
 for(let i=0;i<11;i++){let t=i/10,xx=s*(.17+.52*t),z=-.077+.15*t,L=.25+.45*Math.sin(t*Math.PI*.72+.24);
 feather(spread,[V(xx,.02,z),V(xx+s*L*.55,-.012,z-.17),V(xx+s*L,-.045,z-.31-.095*t)],.087-t*.017,i%3===1?shade:ivory,V(0,1,0));
 feather(spread,[V(xx,-.027,z),V(xx+s*L*.52,-.043,z-.17),V(xx+s*L,-.066,z-.31-.095*t)],.070-t*.013,i%3?yellowHi:yellow,V(0,-1,0));
 }
 for(let i=0;i<9;i++){let x=s*(.14+i*.071);feather(spread,[V(x,.04,.099),V(x+s*.09,.04,.01),V(x+s*.18,.015,-.14)],.071,white,V(0,1,0))}
 spread.visible=false;wings.push({s,w,folded,spread})
}
const feet=new T.Group();bird.add(feet);for(let s of [-1,1]){
 branch(V(s*.105,.32,-.015),V(s*.115,.115,.02),.031,.022,skin,feet);
 branch(V(s*.115,.115,.02),V(s*.13,.026,.096),.022,.018,skin,feet);
 for(let i=0;i<4;i++){let x=s*.13+(i-1.5)*.027,z=i<2?.174:-.053;let a=V(x,.047,.07),b=V(x,.024,z),c=V(x,-.019,z+(i<2?.02:-.02));branch(a,b,.016,.011,skin,feet);branch(b,c,.011,.005,bill,feet)}
}
// Tiny shadow on the branch grounds the bird.
const contact=new T.Mesh(new T.CircleGeometry(.28,32),new T.MeshBasicMaterial({color:0x485143,transparent:true,opacity:.18,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.set(perchPos.x,perchPos.y-.018,perchPos.z);scene.add(contact);
// Hand-composed 2.5D layer: use a separately painted panorama behind the
// same animated 3D bird and a foreground branch. No geometry obstructs it.
const sidePerch=new T.Group();scene.add(sidePerch);
const barkTexture=new T.TextureLoader().load(barkArt);barkTexture.colorSpace=T.SRGBColorSpace;barkTexture.wrapS=barkTexture.wrapT=T.RepeatWrapping;barkTexture.repeat.set(1,2.2);
const branchPaint=new T.MeshBasicMaterial({map:barkTexture,color:0xc6b39a});
function paintedBranch(points,r0,r1){const curve=new T.CatmullRomCurve3(points),steps=44,radial=12,frames=curve.computeFrenetFrames(steps,false);const ps=[],uv=[],ix=[];
 for(let i=0;i<=steps;i++){let t=i/steps,pos=curve.getPointAt(t),r=mix(r0,r1,Math.pow(t,1.05));for(let j=0;j<=radial;j++){let a=j/radial*Math.PI*2,q=pos.clone().addScaledVector(frames.normals[i],Math.cos(a)*r).addScaledVector(frames.binormals[i],Math.sin(a)*r);ps.push(q.x,q.y,q.z);uv.push(j/radial,t)}}for(let i=0;i<steps;i++)for(let j=0;j<radial;j++){let a=i*(radial+1)+j;ix.push(a,a+1,a+radial+1,a+1,a+radial+2,a+radial+1)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();const m=new T.Mesh(geo,branchPaint);sidePerch.add(m);}
branchPaint.side=T.DoubleSide;
paintedBranch([V(14.8,3.0,9.8),V(14.75,3.38,7.2),V(14.7,3.68,4),V(14.55,3.78,2.65),V(14.42,3.93,1.75)],.32,.018);
paintedBranch([V(14.73,3.42,7.1),V(14.69,3.9,6.45),V(14.68,4.17,5.72)],.10,.009);
sidePerch.visible=false;
const landscape=scene.children.filter(o=>o!==bird&&o!==sidePerch&&!o.isLight);
function setProjection(){document.body.classList.toggle('side',side);for(let o of landscape)o.visible=!side;sidePerch.visible=side;bird.visible=!side;scene.fog=side?null:new T.FogExp2(0xb0cec0,.0095);$('projection').textContent=side?'View: 2.5D':'View: 3D';$('projection').setAttribute('aria-pressed',String(side));}
 // Preview controls: orbit in perch, free flight with independent steer / flap.
const sideCam=new T.OrthographicCamera(-6,6,4,-4,.05,280);
let side=false, sideDir=1;
let flying=false,heading=-.96,az=1.13,elev=.24,dist=3.15;
let flyX=0,flyY=0,flap=false,keys=new Set(),held=new Map(),drag=null,stickID=null,pinch=0;
let frame=0,clock=0;
const perchHeading=-.54;
bird.rotation.y=perchHeading;
let last=performance.now();
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=h>w?50:43;camera.updateProjectionMatrix();const H=h>w?5.7:4.8;sideCam.top=H/2;sideCam.bottom=-H/2;sideCam.left=-H*w/h/2;sideCam.right=H*w/h/2;sideCam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function updateHint(){ $('mode').textContent=flying?'Above the river':'Riverside perch';$('hint').textContent=flying?(side?'Hold left/right to change side-scroll direction · Flap to climb':'Steer · hold Flap to climb · Return to perch'):(side?'Side-on layered landscape · take flight to explore':'Drag to orbit · pinch or scroll to zoom');$('fly').textContent=flying?'Return to perch':'Take flight';$('stick').style.display=flying?'flex':'none';$('up').hidden=!flying;}
function reset(){flying=false;bird.position.copy(perchPos);bird.rotation.set(0,side?Math.PI:perchHeading,0);heading=side?Math.PI:-.96;sideDir=1;az=1.13;elev=.24;dist=innerHeight>innerWidth?3.65:3.15;feet.visible=true;flyX=flyY=0;for(let o of wings){o.folded.visible=true;o.spread.visible=false;o.w.rotation.set(0,0,0)}updateHint()}
$('reset').onclick=reset;
$('projection').onclick=()=>{side=!side;setProjection();reset()};
$('fly').onclick=()=>{if(flying){reset();return}flying=true;bird.position.y+=.18;heading=side?Math.PI:-1.17;feet.visible=false;for(let o of wings){o.folded.visible=false;o.spread.visible=true}updateHint()};
$('photo').onclick=()=>document.body.classList.add('clean');$('restore').onclick=()=>document.body.classList.remove('clean');
function setStick(e){const r=$('stick').getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.38),y=(e.clientY-r.top-r.height/2)/(r.height*.38),l=Math.max(1,Math.hypot(x,y));flyX=x/l;flyY=y/l;$('knob').style.transform='translate('+flyX*31+'px,'+flyY*31+'px)'}
function clearStick(){stickID=null;flyX=flyY=0;$('knob').style.transform=''}
const Ronin=window.RoninMobileInput;
Ronin.bindPointers($('stick'),{down(e){if(stickID===null){stickID=e.pointerId;setStick(e)}},move(e){if(stickID===e.pointerId)setStick(e)},up(e){if(stickID===e.pointerId)clearStick()},cancel(e){clearStick()}});
Ronin.bindPointers($('up'),{down(){flap=true},up(){flap=false},cancel(){flap=false}});
Ronin.bindPointers(canvas,{down(e){held.set(e.pointerId,[e.clientX,e.clientY]);drag=null;pinch=0},move(e){if(!held.has(e.pointerId))return;const prev=held.get(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);if(held.size===2){const [a,b]=[...held.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0&&!flying&&!side)dist=clamp(dist*pinch/d,1.8,8.0);pinch=d;}else if(held.size===1&&!flying&&!side){az-=(e.clientX-prev[0])*.008;elev=clamp(elev+(e.clientY-prev[1])*.006,-.14,1.02)}},up(e){held.delete(e.pointerId);pinch=0},cancel(e){held.delete(e.pointerId);pinch=0}});
canvas.addEventListener('wheel',e=>{if(!flying&&!side){e.preventDefault();dist=clamp(dist+e.deltaY*.006,1.8,8)}},{passive:false});
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d'].includes(e.key)){if(document.activeElement?.tagName!=='BUTTON')e.preventDefault();keys.add(e.key)}});
addEventListener('keyup',e=>keys.delete(e.key));
function clearControls(){keys.clear();held.clear();pinch=0;flap=false;clearStick()}
document.addEventListener('ronin:input-reset',clearControls);addEventListener('blur',clearControls);
function draw(now){
 const dt=Math.min(.045,(now-last)/1000);last=now;clock+=dt;frame++;
 const t=clock,flapping=flying&&(flap||keys.has(' ')||keys.has('ArrowUp')||keys.has('w'));
 if(flying){let turn=clamp(flyX+(keys.has('ArrowRight')||keys.has('d')?1:0)-(keys.has('ArrowLeft')||keys.has('a')?1:0),-1,1);if(side){if(Math.abs(turn)>.22)sideDir=turn>0?1:-1;heading=sideDir>0?Math.PI:0;}else heading-=turn*dt*1.23;let speed=flapping?9.2:7.5;if(!side)bird.position.x+=Math.sin(heading)*speed*dt;bird.position.z+=Math.cos(heading)*speed*dt;bird.position.y=clamp(bird.position.y+dt*(flapping?2.4:flyY>.35?-1.5:-.25),2.1,15);if(Math.abs(bird.position.z)>72||Math.abs(bird.position.x)>43){if(side)sideDir*=-1;heading+=Math.PI;bird.position.x=clamp(bird.position.x,-42,42);bird.position.z=clamp(bird.position.z,-71,71)}
 bird.rotation.set(-.1-(flapping?.1:0),heading,turn*.32);for(let w of wings)w.w.rotation.z=w.s*(flapping?Math.sin(t*16)*.67:Math.sin(t*3)*.07+.07);tail.rotation.x=.17+Math.sin(t*3)*.04;torso.rotation.x=-.6;head.rotation.x=.40;crest.rotation.x=-.38;const dir=V(Math.sin(heading),0,Math.cos(heading)),goal=bird.position.clone().addScaledVector(dir,-4.9).add(V(0,2.2,0));camera.position.lerp(goal,.085);camera.lookAt(bird.position.clone().addScaledVector(dir,2.1).add(V(0,.45,0)));}
 else {torso.rotation.x=0;head.rotation.set(Math.sin(t*1.4)*.035,Math.sin(t*.66)*.105,Math.sin(t*.8)*.025);crest.rotation.x=Math.sin(t*.8)*.09-.06;tail.rotation.x=0;let goal=perchPos.clone().add(V(Math.sin(az)*Math.cos(elev)*dist,.73+Math.sin(elev)*dist,Math.cos(az)*Math.cos(elev)*dist));camera.position.lerp(goal,frame<4?1:.16);camera.lookAt(perchPos.clone().add(V(0,.77,0)));}
 if(side){const shift=innerHeight>innerWidth?0:-1.1;sideCam.position.set(bird.position.x+13.0,bird.position.y+.9,bird.position.z+shift);sideCam.lookAt(bird.position.x,bird.position.y+.7,bird.position.z+shift);$('paintedBackdrop').style.backgroundPosition=clamp(50+(4-bird.position.z)*.45,8,92)+'% center';}
 const activeCam=side?sideCam:camera;
 if(side){sideCam.updateMatrixWorld();const point=bird.position.clone().add(V(0,flying?.57:.0,0)).project(sideCam);
 let pose=flying?(flapping?[1,2,3,2][Math.floor(t*8)%4]:2):0;
 if(pose!==shownPose){sprite.src=poses[pose];shownPose=pose;}
 const ratio=innerHeight/(sideCam.top-sideCam.bottom),size=ratio*(flying?2.35:1.75);
 sprite.style.width=size+'px';sprite.style.height=size+'px';
 sprite.style.left=(point.x*.5+.5)*innerWidth+'px';sprite.style.top=(.5-point.y*.5)*innerHeight+'px';
 sprite.style.transform='translate(-50%,'+(flying?'-48%':'-87%')+') scaleX('+(sideDir>0?1:-1)+')';
 $('paintedBackdrop').style.transform='translateX('+clamp((bird.position.z-4)*.08,-5,5)+'%) scale(1.14)';
 }
 sky.position.copy(activeCam.position);waterMat.uniforms.time.value=t;waterMat.uniforms.style.value=mode==='anime'?1:0;
 renderer.render(scene,activeCam);requestAnimationFrame(draw);
}
side=new URLSearchParams(location.search).get('view')==='25d';setProjection();reset();$('label').style.display='none';requestAnimationFrame(draw);
window.__riverReverie={get state(){return {frame,flying,mode,side,position:bird.position.toArray(),camera:camera.position.toArray(),dist,heading,flap,flyX,flyY,render:renderer.info.render}}};
if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
