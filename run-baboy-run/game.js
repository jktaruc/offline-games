(() => {
'use strict';
const $=id=>document.getElementById(id), T=window.THREE;
const panel=$('panel'), overlay=$('overlay'), original=panel.innerHTML;
if(!T){panel.innerHTML='<h2>Unable to load 3D</h2><p>Reload the page to try again.</p>';return}
let renderer, fallback=false;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}catch(e){
 fallback=true;const canvas=document.createElement('canvas');const context=canvas.getContext('2d');
 renderer={domElement:canvas,shadowMap:{},setPixelRatio(){},setSize(w,h){const ratio=Math.min(devicePixelRatio||1,1.5);canvas.width=w*ratio;canvas.height=h*ratio;canvas.style.width=w+'px';canvas.style.height=h+'px';context.setTransform(ratio,0,0,ratio,0,0)},render(){drawFallback(context,innerWidth,innerHeight)}};
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
$('scene').appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0x94bfa3);scene.fog=new T.FogExp2(0x92bba0,.012);
const camera=new T.OrthographicCamera(-10,10,10,-10,.1,100);camera.position.set(0,26,25);camera.lookAt(0,0,0);
scene.add(new T.HemisphereLight(0xfff3ce,0x647c5a,1.15));
const sun=new T.DirectionalLight(0xffe3b9,2.1);sun.position.set(-9,20,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-13,right:13,top:15,bottom:-15,near:1,far:50});sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;scene.add(sun);
const fill=new T.DirectionalLight(0xb7daf2,.38);fill.position.set(8,8,-10);scene.add(fill);
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)), mix=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a);
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
const R=rng(42);
const mat=(c,rough=.78)=>new T.MeshStandardMaterial({color:c,roughness:rough});
const wood=mat(0x946835), bamboo=mat(0xd8ae63), bambooNode=mat(0x8f682f), leaf=mat(0x446f3b), leaf2=mat(0x75914c), grass=mat(0x749954), mud=mat(0x633f26,.38), mudShine=mat(0x8c6645,.27), black=mat(0x2e2924), pink=mat(0xf4ae9f,.64), pinkDark=mat(0xd98883,.72), insideEar=mat(0xe79797), hoof=mat(0x5c4943), nostril=mat(0x6b403c), eyeBlack=mat(0x231b17,.3), eyeWhite=mat(0xfff5e3,.3);
const sph=new T.SphereGeometry(1,20,14), cyl=new T.CylinderGeometry(1,1,1,10), boxgeo=new T.BoxGeometry(1,1,1), cone=new T.ConeGeometry(1,1,10);
function mesh(g,m,parent,x,y,z,sx=1,sy=1,sz=1,shadow=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
const sphere=(p,m,x,y,z,a,b,c,sh=true)=>mesh(sph,m,p,x,y,z,a,b,c,sh);
const box=(p,m,x,y,z,a,b,c,sh=true)=>mesh(boxgeo,m,p,x,y,z,a,b,c,sh);
const cylinder=(p,m,x,y,z,r,h,sh=true)=>mesh(cyl,m,p,x,y,z,r,h,r,sh);
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function rod(p,m,a,b,r=.045,sh=true){const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.clone().sub(va);const s=cylinder(p,m,...va.clone().add(vb).multiplyScalar(.5).toArray(),r,d.length(),sh);s.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return s}
function plane(p,m,x,y,z,w,h){const o=mesh(new T.PlaneGeometry(w,h),m,p,x,y,z,1,1,1,false);o.rotation.x=-Math.PI/2;return o}
function groundTexture(){const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');ctx.fillStyle='#9a7349';ctx.fillRect(0,0,512,512);for(let i=0;i<26000;i++){let x=R()*512,y=R()*512,r=R()*3+.4;ctx.fillStyle=R()>.48?'rgba(57,33,17,.19)':'rgba(226,182,123,.24)';ctx.beginPath();ctx.ellipse(x,y,r,r*.65,R()*6,0,6.28);ctx.fill()}for(let i=0;i<210;i++){let x=R()*512,y=R()*512;ctx.strokeStyle='rgba(81,51,30,.18)';ctx.lineWidth=R()*2+.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+R()*15,y+R()*8);ctx.stroke()}const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3,4);tex.encoding=T.sRGBEncoding;return tex}
plane(scene,grass,0,-.09,0,100,100);
const dirtMat=new T.MeshStandardMaterial({map:groundTexture(),roughness:.95,color:0xe4d7b5});
plane(scene,dirtMat,0,-.005,0,12.6,18.8);
const bounds={x:5.75,z:8.75};
const puddles=[{x:-3.2,z:-4.1,rx:1.72,rz:1.07},{x:2.6,z:3.5,rx:1.7,rz:1.0},{x:-2.8,z:5.3,rx:1.3,rz:1.4},{x:3.1,z:-3.9,rx:1.25,rz:1.25},{x:0,z:0,rx:1.1,rz:.7}];
function blob(x,z,rx,rz,color,y){let shape=new T.Shape();for(let i=0;i<=46;i++){const a=i/46*2*Math.PI,r=1+.10*Math.sin(a*5+1)+.06*Math.cos(a*9);const xx=Math.cos(a)*rx*r,zz=Math.sin(a)*rz*r;i?shape.lineTo(xx,zz):shape.moveTo(xx,zz)}const o=mesh(new T.ShapeGeometry(shape),color,scene,x,y,z,1,1,1,false);o.rotation.x=-Math.PI/2;return o}
puddles.forEach(p=>{blob(p.x,p.z,p.rx*1.11,p.rz*1.11,mudShine,.007);blob(p.x,p.z,p.rx,p.rz,mud,.012);for(let i=0;i<6;i++){const a=R()*6.28,r=R()*.7;const sh=plane(scene,new T.MeshStandardMaterial({color:0xcbb18c,roughness:.25,transparent:true,opacity:.16}),p.x+Math.cos(a)*p.rx*r,.016,p.z+Math.sin(a)*p.rz*r,.22+R()*.35,.035+R()*.07);sh.rotation.z=R()*6.2}});
function inMud(x,z){return puddles.some(p=>((x-p.x)/p.rx)**2+((z-p.z)/p.rz)**2<1)}
// Bamboo enclosure. A gate is suggested at the back for the victory scene.
function pole(x,z,h=1.38){cylinder(scene,bamboo,x,h/2,z,.095,h);for(let y=.3;y<h;y+=.36)cylinder(scene,bambooNode,x,y,z,.106,.028);sphere(scene,bamboo,x,h,z,.10,.055,.10)}
for(let x=-6;x<=6.01;x+=1.2){pole(x,-9.08);pole(x,9.08,.78);if(x<5.9){for(const y of [.38,.9]){rod(scene,bamboo,[x,y,-9.08],[x+1.2,y,-9.08],.052)}rod(scene,bamboo,[x,.38,9.08],[x+1.2,.38,9.08],.045)}}
for(let z=-8.0;z<=8.01;z+=1.15){for(const x of [-6.15,6.15]){pole(x,z);if(z<7.9)for(const y of [.4,1.0])rod(scene,bamboo,[x,y,z],[x,y,z+1.15],.05)}}
const flagColors=[0xf3bb45,0xea6250,0x337f8b,0xec8c39,0xf0e1aa,0x6c9b55].map(x=>new T.MeshStandardMaterial({color:x,side:T.DoubleSide,roughness:.8}));
function bunting(a,b,num){const sag=.48;const point=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-Math.sin(t*Math.PI)*sag,mix(a[2],b[2],t)];for(let i=0;i<num;i++){const t=i/num,t2=(i+1)/num,p=point(t),q=point(t2);rod(scene,black,p,q,.014,false);const p1=point(t+.14/num),p2=point(t+.82/num),v=new Float32Array([...p1,...p2,(p1[0]+p2[0])/2,(p1[1]+p2[1])/2-.51,(p1[2]+p2[2])/2]);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));g.computeVertexNormals();mesh(g,flagColors[i%flagColors.length],scene,0,0,0,1,1,1,false)}}
for(const [x,z] of [[-6.5,-9.6],[6.5,-9.6],[-6.5,4],[6.5,4]])cylinder(scene,wood,x,2,z,.08,4);
bunting([-6.5,3.85,-9.6],[6.5,3.85,-9.6],18);bunting([-6.5,3.85,-9.6],[-6.5,3.45,4],18);bunting([6.5,3.85,-9.6],[6.5,3.45,4],18);
function tree(x,z,h=3.8){const trunk=group(scene,x,0,z);const a=cylinder(trunk,wood,0,h*.36,0,.16,h*.72);a.rotation.z=.12;for(let i=0;i<8;i++){let ang=i/8*6.28,rad=.65+R()*.5;sphere(trunk,i%2?leaf:leaf2,Math.cos(ang)*rad,h*.75+R()*.7,Math.sin(ang)*rad,.85+R()*.4,.68+R()*.36,.85+R()*.4)}sphere(trunk,leaf,0,h,0,1,.77,1)}
for(const p of [[-9,-9],[-11,-4],[10,-8],[10,3],[-9,7],[9,9],[-13,4],[14,5]])tree(...p,3+R()*2);
function nipaHut(x,z,rot=0){const g=group(scene,x,0,z);g.rotation.y=rot;const plaster=mat(0xc4a373),roof=mat(0x795c35);box(g,wood,0,.35,0,3,.2,2.4);box(g,plaster,0,1.26,0,2.9,1.65,2.25);box(g,black,0,.98,1.14,.69,1.14,.035);box(g,wood,-.88,1.45,1.15,.65,.66,.08);box(g,wood,.88,1.45,1.15,.65,.66,.08);for(let s of [-1,1]){const o=box(g,roof,s*.79,2.28,0,1.85,.12,2.8);o.rotation.z=-s*.62;for(let i=0;i<14;i++){let z=-1.35+i*.2;const a=rod(g,bambooNode,[s*.05,2.83,z],[s*1.62,1.69,z],.037,false)}}cylinder(g,wood,-1.32,.18,-.9,.09,.36);cylinder(g,wood,1.32,.18,.9,.09,.36)}
nipaHut(-4.9,-13.2,.1);nipaHut(4.9,-13.4,-.12);nipaHut(10,-1,-1.57);
function stall(x,z,col){const g=group(scene,x,0,z);const m=mat(col);box(g,wood,0,.75,0,2.3,.16,1.15);box(g,mat(0x8c6b46),0,.35,0,2.1,.64,1);for(let a of [-1,1])for(let b of [-1,1])rod(g,wood,[a*1.1,.6,b*.54],[a*1.1,2.2,b*.54],.049);box(g,m,0,2.18,0,2.7,.12,1.45);for(let i=0;i<8;i++)box(g,flagColors[i%2],-1.18+i*.34,2.03,.72,.32,.19,.05,false);for(let i=0;i<4;i++){cylinder(g,mat(0xd8a14b),-.8+i*.5,.93,-.1,.12,.25);sphere(g,mat(0xf5d991),-.8+i*.5,1.07,-.1,.12,.05,.12)}}
stall(-9,-4,0xc8513c);stall(8.9,-5,0x387d79);
// Fine ground debris and grass around the ring.
for(let i=0;i<130;i++){const x=(R()-.5)*26,z=(R()-.5)*31;if(Math.abs(x)<6.45&&Math.abs(z)<9.5)continue;const g=group(scene,x,0,z);for(let j=0;j<3;j++){const o=mesh(cone,j%2?leaf2:leaf,g,(R()-.5)*.18,.15,(R()-.5)*.18,.052,.29,.052,false);o.rotation.z=(R()-.5)*.8}}
const skinM=[0xbf8056,0xc9936a,0x9c6343,0xd4a379,0xad704e].map(c=>mat(c));
const shirts=[0xe47c3e,0x4093a4,0xe0bc54,0x754974,0xc85f48,0x58976c,0xddd3ba].map(c=>mat(c)), shorts=[0x354955,0x5e5949,0x393d49,0x536340].map(c=>mat(c)), hair=mat(0x302821), sandal=mat(0x403c2d);
function person(parent,idx,small=false){
 const root=group(parent), body=group(root), skin=skinM[idx%skinM.length],shirt=shirts[idx%shirts.length],pants=shorts[idx%shorts.length];
 // Feet, articulated shins, thighs, pelvis, torso, shoulders and hands.
 const hips=group(body,0,.88,0);sphere(hips,pants,0,0,0,.25,.19,.19);
 const legs=[],arms=[];
 for(let sign of [-1,1]){const leg=group(hips,sign*.13,-.04,0);sphere(leg,pants,0,-.20,0,.118,.26,.125);const shin=group(leg,0,-.40,0);sphere(shin,skin,0,-.18,0,.086,.21,.083);sphere(shin,sandal,0,-.37,.065,.103,.077,.17);legs.push({leg,shin})}
 const torso=group(body,0,1.12,0);sphere(torso,shirt,0,.18,0,.305,.39,.206);sphere(torso,shirt,0,.05,0,.26,.23,.20);
 for(let sign of [-1,1]){const arm=group(torso,sign*.27,.38,0);sphere(arm,shirt,sign*.035,-.08,0,.13,.16,.13);sphere(arm,skin,sign*.018,-.25,0,.083,.18,.084);const fore=group(arm,0,-.39,0);sphere(fore,skin,0,-.14,0,.074,.18,.074);sphere(fore,skin,0,-.31,.012,.083,.10,.075);arms.push({arm,fore,sign})}
 cylinder(torso,skin,0,.57,0,.105,.16);const head=group(torso,0,.77,.02);sphere(head,skin,0,0,0,.19,.247,.191);sphere(head,hair,0,.115,-.035,.201,.153,.187);sphere(head,hair,0,.02,-.13,.183,.16,.075);
 for(let sign of [-1,1]){sphere(head,skin,sign*.19,-.02,0,.044,.07,.04);sphere(head,eyeWhite,sign*.067,.035,.166,.045,.03,.024);sphere(head,eyeBlack,sign*.067,.034,.187,.019,.022,.013);sphere(head,hair,sign*.071,.087,.163,.06,.016,.017)}
 sphere(head,skin,0,-.025,.186,.045,.065,.063);sphere(head,nostril,0,-.105,.172,.059,.017,.019);
 const p={root,body,hips,legs,torso,head,arms,phase:R()*6.28};if(small)root.scale.setScalar(.90);return p
}
function pose(p,phase,strength=1,reach=0){const wave=Math.sin(phase);p.torso.rotation.x=.08*strength+.25*reach;p.hips.position.y=.88+Math.abs(wave)*.04*strength;p.torso.position.y=1.12+Math.abs(wave)*.04*strength;p.legs.forEach(({leg,shin},i)=>{const s=i?1:-1;leg.rotation.x=wave*s*.75*strength;shin.rotation.x=Math.max(0,-wave*s)*.55*strength});p.arms.forEach(({arm,fore,sign},i)=>{arm.rotation.x=-wave*(i?1:-1)*.75*strength-1.22*reach;arm.rotation.z=sign*(.12+.26*reach);fore.rotation.x=-.25-.25*reach;fore.rotation.z=0});p.head.rotation.x=-.12*reach}
const crowd=[];
for(let i=0;i<24;i++){let x,z;if(i<10){x=-5.5+i*1.2;z=-10.15-R()*.55}else if(i<17){x=-7.15-R()*.45;z=-7+(i-10)*1.9}else{x=7.15+R()*.45;z=-7+(i-17)*1.9}const p=person(scene,i+10,true);p.root.position.set(x,0,z);p.root.rotation.y=Math.atan2(-x,-z);pose(p,0,0,.06);crowd.push(p)}
// Player pig: a sculpted body, cheeks, snout, folded ears, cloven feet and curly tail.
const pig=group(scene),pigBody=group(pig);const bodyMesh=sphere(pigBody,pink,0,.59,-.12,.43,.40,.68);sphere(pigBody,pink,0,.63,.30,.34,.32,.38);const head=group(pigBody,0,.70,.48);
sphere(head,pink,0,0,0,.35,.34,.36);sphere(head,pink,0,-.09,.23,.26,.21,.28);const sn=sphere(head,pinkDark,0,-.085,.44,.253,.166,.12);for(const s of [-1,1]){sphere(head,nostril,s*.095,-.073,.551,.049,.058,.025);sphere(head,pink, s*.25,-.06,.20,.14,.15,.15);sphere(head,eyeWhite,s*.235,.067,.24,.071,.082,.05);sphere(head,eyeBlack,s*.246,.057,.278,.043,.057,.026);sphere(head,mat(0xfffaf1),s*.25,.079,.302,.012,.016,.007);const ear=group(head,s*.24,.235,-.025);ear.rotation.z=-s*.48;ear.rotation.x=-.25;let e=sphere(ear,pink,0,.16,0,.135,.235,.074);e.rotation.z=s*.15;sphere(ear,insideEar,0,.15,.059,.092,.174,.028);sphere(ear,pink,-s*.016,.32,.025,.093,.088,.07);ear.userData.side=s;ear.userData.base=-s*.48;ear.name='ear'}
const pigLegs=[];for(let s of [-1,1])for(let z of [-.51,.30]){const l=group(pigBody,s*.25,.46,z);sphere(l,pink,0,-.08,0,.135,.21,.142);sphere(l,pink,0,-.24,0,.09,.14,.09);sphere(l,hoof,-.045,-.34,.015,.054,.071,.09);sphere(l,hoof,.045,-.34,.015,.054,.071,.09);pigLegs.push(l)}
const tail=group(pigBody,0,.72,-.71);let pts=[];for(let i=0;i<=45;i++){const a=i/45*2.25*Math.PI;pts.push(new T.Vector3(.13*Math.cos(a),.11*Math.sin(a)+.075,-.07-i/45*.18))}const tailCurve=new T.CatmullRomCurve3(pts);mesh(new T.TubeGeometry(tailCurve,30,.036,6,false),pink,tail,0,0,0);
const mudSpots=[];for(let i=0;i<16;i++){const a=R()*Math.PI*2,z=(R()-.5)*.84;const x=Math.cos(a)*.409,y=.59+Math.sin(a)*.35;const o=sphere(pigBody,mudShine,x,y,z-.10,.07+R()*.07,.035+R()*.03,.08+R()*.08,false);o.visible=false;mudSpots.push(o)}
// Bright subtle ground ring marks your character.
const halo=new T.Mesh(new T.RingGeometry(.55,.65,40),new T.MeshBasicMaterial({color:0xffe894,transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false}));halo.rotation.x=-Math.PI/2;halo.position.y=.026;scene.add(halo);
const ringMaterial=new T.MeshBasicMaterial({color:0xffae45,side:T.DoubleSide,transparent:true,opacity:.72,depthWrite:false});
function indicator(){const o=new T.Mesh(new T.RingGeometry(.65,.78,36),ringMaterial.clone());o.rotation.x=-Math.PI/2;o.position.y=.029;scene.add(o);o.visible=false;return o}
const particleMat=mat(0x8c633c);const particles=[];for(let i=0;i<45;i++){const o=sphere(scene,particleMat,0,-5,0,.07,.07,.07,false);o.visible=false;particles.push({o,life:0,vx:0,vy:0,vz:0})}
function splat(x,z,num=7){for(let i=0;i<num;i++){const p=particles.find(p=>p.life<=0);if(!p)break;p.life=rand(.25,.65);p.o.visible=true;p.o.position.set(x,.16,z);p.vx=rand(-2,2);p.vz=rand(-2,2);p.vy=rand(1,3);p.o.scale.setScalar(rand(.045,.09))}}
function particleTick(dt){for(const p of particles){if(p.life<=0)continue;p.life-=dt;p.o.position.x+=p.vx*dt;p.o.position.z+=p.vz*dt;p.o.position.y+=p.vy*dt;p.vy-=9.8*dt;if(p.life<=0||p.o.position.y<0){p.life=0;p.o.visible=false}}}
const catchers=[];let mode='menu',time=60,dodges=0,slippery=.45,dashCD=0,dashing=0,invuln=0,grabbing=null,grabLeft=0,grabProgress=0,calloutUntil=0,elapsed=0,spawned=0,playerVX=0,playerVZ=0,face=0,phase=0,lastSplash=0,lastWave='',lastInput=0,wiggleStep=0;
let best=0,bestDodges=0;try{const a=JSON.parse(localStorage.getItem('ronin-baboy-best-v1')||'{}');best=Number(a.seconds)||0;bestDodges=Number(a.dodges)||0}catch{}
function setBest(){const o=$('best');if(o)o.textContent=best?best.toFixed(1)+'s':'—'}setBest();
function spawn(i){const a=(i/7)*Math.PI*2+Math.PI*.35, p=person(scene,i);p.root.position.set(Math.sin(a)*4.65,0,Math.cos(a)*7.0);p.root.rotation.y=Math.atan2(-p.root.position.x,-p.root.position.z);catchers.push({p,ring:indicator(),vx:0,vz:0,state:'chase',timer:0,cd:rand(1.3,2.4),speed:2.45+i*.14,angle:p.root.rotation.y,tx:0,tz:0,index:i,fallen:false,near:false})}
function reset(){for(const c of catchers){scene.remove(c.p.root);scene.remove(c.ring);c.ring.geometry.dispose();c.ring.material.dispose()}catchers.length=0;time=60;elapsed=0;dodges=0;slippery=.45;dashCD=dashing=invuln=0;grabbing=null;grabProgress=0;playerVX=playerVZ=0;face=0;phase=0;pig.position.set(0,0,.9);pig.rotation.set(0,0,0);pigBody.rotation.set(0,0,0);pigBody.position.set(0,0,0);pig.scale.setScalar(1);spawned=3;for(let i=0;i<3;i++)spawn(i);lastWave='';lastSplash=0;wiggleStep=0;for(const p of particles){p.life=0;p.o.visible=false}clearInputs();$('grip').hidden=true;$('callout').classList.remove('on');updateHUD()}
function say(s,ms=1300){$('callout').textContent=s;$('callout').classList.add('on');calloutUntil=performance.now()+ms}
function updateHUD(){$('time').innerHTML=Math.ceil(time)+'<span>s</span>';$('clockBar').style.width=(time/60*100)+'%';$('dodges').textContent=dodges;const w=elapsed<10?'FIESTA START':elapsed<20?'MORE CATCHERS':elapsed<35?'THE HEAT IS ON':elapsed<48?'FIESTA FRENZY':'FINAL SPRINT';$('wave').textContent=w;$('slip').textContent=Math.round(slippery*100)+'%';$('slipBar').style.width=(slippery*100)+'%';$('dash').classList.toggle('cool',dashCD>0);$('dashStatus').textContent=dashCD>0?dashCD.toFixed(1)+'s':'READY';$('dash').setAttribute('aria-disabled',dashCD>0?'true':'false');mudSpots.forEach((m,i)=>m.visible=slippery>.45+i*.032);if(grabbing){$('gripTimer').textContent=grabLeft.toFixed(1)+'s';$('gripBar').style.width=clamp(grabProgress,0,1)*100+'%'}}
function start(){reset();mode='play';overlay.hidden=true;sceneEl.focus({preventScroll:true});$('stats').hidden=false;$('controls').hidden=false;$('pause').hidden=false;say('GO, BABOY!',1400)}
function showMenu(){reset();mode='menu';$('stats').hidden=true;panel.innerHTML=original;overlay.hidden=false;$('controls').hidden=true;$('pause').hidden=true;$('start').onclick=start;setBest()}
function pause(){if(mode!=='play')return;mode='pause';clearInputs();panel.innerHTML='<div class="kicker">FIESTA ON HOLD</div><div class="pighero">🐷</div><h1 style="font-size:48px">Paused</h1><p class="subtitle">Catch your breath, little baboy.</p><button class="primary" id="resume">RESUME ▶</button><button class="secondary" id="restart">Restart round</button><button class="secondary" id="quit">Main menu</button>';overlay.hidden=false;$('resume').onclick=()=>{mode='play';overlay.hidden=true;sceneEl.focus({preventScroll:true});clearInputs()};$('restart').onclick=start;$('quit').onclick=showMenu}
function finish(win){if(mode!=='play')return;mode='end';clearInputs();$('grip').hidden=true;grabbing=null;const score=win?60:Math.min(60,elapsed),record=score>best||(score===best&&dodges>bestDodges);if(record){best=score;bestDodges=dodges;try{localStorage.setItem('ronin-baboy-best-v1',JSON.stringify({seconds:best,dodges:bestDodges}))}catch{}}panel.innerHTML='<div class="kicker">'+(win?'🏆 FIESTA CHAMPION':record?'NEW PERSONAL BEST':'ROUND OVER')+'</div><div class="pighero">'+(win?'🐷':'🐽')+'</div><h1 style="font-size:44px">'+(win?'Free at last!':'Huli ka!')+'</h1><p class="subtitle">'+(win?'You escaped the whole fiesta!':'They caught you. One more run?')+'</p><div class="resultnum">'+score.toFixed(1)+'<small>s</small></div><small>SURVIVAL TIME</small><div class="resultstats"><div><b>'+dodges+'</b><small>Dodges</small></div><div><b>'+best.toFixed(1)+'s</b><small>Personal best</small></div></div><button class="primary" id="again">RUN AGAIN ▶</button><button class="secondary" id="quit">Main menu</button>';overlay.hidden=false;$('again').onclick=start;$('quit').onclick=showMenu}
const keys=new Set();let pointer=null,originX=0,originY=0,dx=0,dz=0;
function clearInputs(){keys.clear();const old=pointer;pointer=null;dx=dz=0;$('joystick').hidden=true;if(old!==null){try{if(sceneEl.hasPointerCapture(old))sceneEl.releasePointerCapture(old)}catch{}}}
function stick(e){let x=e.clientX-originX,y=e.clientY-originY,l=Math.hypot(x,y);if(l>70){originX+=x*(l-70)/l;originY+=y*(l-70)/l;x=e.clientX-originX;y=e.clientY-originY;l=70;$('joystick').style.left=originX+'px';$('joystick').style.top=originY+'px'}dx=clamp(x/40,-1,1);dz=clamp(y/40,-1,1);if(Math.hypot(dx,dz)>1){let m=Math.hypot(dx,dz);dx/=m;dz/=m}const k=Math.min(l,40)/Math.max(l,1);$('knob').style.transform='translate('+x*k+'px,'+y*k+'px)';if(grabbing&&l>15){const a=Math.atan2(y,x);if(Math.abs(Math.atan2(Math.sin(a-wiggleStep),Math.cos(a-wiggleStep)))>1){wiggle();wiggleStep=a}}}
const sceneEl=$('scene');
function down(e){if(mode!=='play'||pointer!==null||e.button>0)return false;e.preventDefault();pointer=e.pointerId;originX=e.clientX;originY=e.clientY;dx=dz=0;$('joystick').hidden=false;$('joystick').style.left=originX+'px';$('joystick').style.top=originY+'px';$('knob').style.transform='translate(0px,0px)';if(grabbing)wiggle();return true}
function move(e){if(e.pointerId===pointer){e.preventDefault();stick(e)}}
function release(e){if(e.pointerId===pointer){pointer=null;dx=dz=0;$('joystick').hidden=true}}
window.RoninMobileInput.bindPointers(sceneEl,{down,move,up:release,cancel:release});
window.RoninMobileInput.onReset(clearInputs);
document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='escape'&&(mode==='play'||mode==='pause')){e.preventDefault();if(mode==='play')pause();else $('resume')?.click();return}if(mode!=='play'||!['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(k))return;if(e.target instanceof HTMLElement&&e.target.matches('button,input,textarea,select,[contenteditable]')&&k===' ')return;e.preventDefault();if(k===' '&&!e.repeat){if(grabbing)wiggle();else dash()}else if(grabbing&&!keys.has(k))wiggle();keys.add(k)});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});window.addEventListener('blur',()=>{if(mode==='play')pause();else clearInputs()});
$('pause').onclick=pause;$('dash').addEventListener('click',dash);$('wiggle').addEventListener('click',wiggle);
function dash(){if(mode!=='play')return;if(grabbing){wiggle();return}if(dashCD>0)return;dashCD=3.8;dashing=.38;invuln=.55;dashMeter=0;splat(pig.position.x,pig.position.z,5);say('PIGGY DASH!',700)}
let dashMeter=0;
function beginGrab(c){if(grabbing||invuln>0)return;grabbing=c;grabLeft=2.6;grabProgress=slippery*.42;playerVX=playerVZ=0;c.state='grab';c.ring.visible=false;$('grip').hidden=false;say('NAHULI! WIGGLE!',1000)}
function wiggle(){if(mode!=='play'||!grabbing)return;grabProgress+=.16+slippery*.15;pigBody.rotation.z=(Math.random()-.5)*.55;if(grabProgress>=1)escapeGrab()}
function escapeGrab(){const c=grabbing;if(!c)return;grabbing=null;$('grip').hidden=true;invuln=1.35;dodges++;slippery=Math.max(.23,slippery-.12);fall(c,true);splat(pig.position.x,pig.position.z,10);say('SLIPPED FREE!',1150)}
function fall(c,fromGrab=false){if(c.state==='fall')return;c.state='fall';c.timer=fromGrab?1.55:1.3;c.ring.visible=false;c.vx*=.8;c.vz*=.8;splat(c.p.root.position.x,c.p.root.position.z,8)}
function angleLerp(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t}
function catcherTick(c,dt){const p=c.p.root,cp=pig.position,ddx=cp.x-p.position.x,ddz=cp.z-p.position.z,d=Math.hypot(ddx,ddz),dirX=ddx/Math.max(d,.001),dirZ=ddz/Math.max(d,.001);c.cd-=dt;let run=0,reach=0;
 if(c.state==='grab'){p.rotation.y=Math.atan2(ddx,ddz);c.p.body.rotation.x=.35;pose(c.p,0,0,1);return}
 if(c.state==='fall'){c.timer-=dt;c.vx*=Math.exp(-3*dt);c.vz*=Math.exp(-3*dt);p.position.x=clamp(p.position.x+c.vx*dt,-bounds.x+.1,bounds.x-.1);p.position.z=clamp(p.position.z+c.vz*dt,-bounds.z+.1,bounds.z-.1);const t=clamp((1.35-c.timer)*3,0,1);c.p.body.rotation.x=mix(c.p.body.rotation.x,c.timer>.35?1.36:0,Math.min(dt*8,1));c.p.body.position.y=c.timer>.35?.15:0;c.p.body.rotation.z=Math.sin(c.index+1)*.24*t;pose(c.p,c.p.phase,0,.1);if(c.timer<=0){c.state='chase';c.cd=rand(.7,1.4);c.p.body.rotation.set(0,0,0);c.p.body.position.y=0}return}
 c.p.body.rotation.x=0;c.p.body.rotation.z=0;c.p.body.position.y=0;
 if(c.state==='windup'){c.timer-=dt;c.ring.visible=true;c.ring.scale.setScalar(1+Math.sin(elapsed*24)*.10);c.ring.position.set(c.tx,.03,c.tz);c.vx*=Math.exp(-9*dt);c.vz*=Math.exp(-9*dt);p.rotation.y=angleLerp(p.rotation.y,Math.atan2(c.tx-p.position.x,c.tz-p.position.z),dt*8);reach=.55;run=.18;if(c.timer<=0){c.state='lunge';c.timer=.34;c.ring.visible=false;let x=c.tx-p.position.x,z=c.tz-p.position.z,l=Math.hypot(x,z)||1;c.vx=x/l*7.2;c.vz=z/l*7.2;}}
 else if(c.state==='lunge'){c.timer-=dt;reach=1;run=1;if(d<.84&&!grabbing&&invuln<=0&&dashing<=0){beginGrab(c);return}if(d<1.3&&!c.near){c.near=true;if(invuln>0||dashing>0){dodges++;fall(c);say('NICE DODGE!',770);return}}if(c.timer<=0){if(!grabbing&&d<2.0){dodges++;say('MISSED ME!',700)}if(inMud(p.position.x,p.position.z)||c.near||Math.random()<.40){fall(c);return}c.state='recover';c.timer=.55;c.cd=rand(.8,1.5)}}
 else if(c.state==='recover'){c.timer-=dt;c.vx*=Math.exp(-5*dt);c.vz*=Math.exp(-5*dt);reach=.2;run=.25;if(c.timer<=0)c.state='chase'}
 else {let tx=dirX,tz=dirZ; // mild flanking so hunters are distinct.
  if(c.index%3===1&&d>3){tx+=dirZ*.26;tz-=dirX*.26}else if(c.index%3===2&&d>3){tx-=dirZ*.23;tz+=dirX*.23}
  for(const o of catchers){if(o===c||o.state==='fall')continue;const x=p.position.x-o.p.root.position.x,z=p.position.z-o.p.root.position.z,l=Math.hypot(x,z);if(l<1.1&&l>.01){tx+=x/l*(1.1-l)*1.15;tz+=z/l*(1.1-l)*1.15}}
  const l=Math.hypot(tx,tz)||1,speed=(c.speed+elapsed*.016)*(inMud(p.position.x,p.position.z)?.80:1)*(elapsed<2?.7:1);c.vx=mix(c.vx,tx/l*speed,Math.min(dt*6,1));c.vz=mix(c.vz,tz/l*speed,Math.min(dt*6,1));run=clamp(Math.hypot(c.vx,c.vz)/3,0,1);p.rotation.y=angleLerp(p.rotation.y,Math.atan2(c.vx,c.vz),dt*9);if(d<2.8&&c.cd<=0&&elapsed>2.3&&!grabbing){c.state='windup';c.timer=Math.max(.28,.48-elapsed*.0022);c.tx=clamp(cp.x+playerVX*.17,-bounds.x,bounds.x);c.tz=clamp(cp.z+playerVZ*.17,-bounds.z,bounds.z);c.ring.visible=true;c.near=false}
 }
 p.position.x=clamp(p.position.x+c.vx*dt,-bounds.x+.1,bounds.x-.1);p.position.z=clamp(p.position.z+c.vz*dt,-bounds.z+.1,bounds.z-.1);c.p.phase+=dt*(run*10+2);pose(c.p,c.p.phase,run,reach);
 // A lunging contestant can bowl over another contestant.
 if(c.state==='lunge')for(const o of catchers){if(o===c||o.state==='fall'||o.state==='grab')continue;if(Math.hypot(p.position.x-o.p.root.position.x,p.position.z-o.p.root.position.z)<.55){o.vx=c.vx*.5;o.vz=c.vz*.5;fall(o);fall(c);say('BANG! DOUBLE TUMBLE!',950);break}}
}
function playerTick(dt){let ix=dx,iz=dz;if(keys.has('arrowleft')||keys.has('a'))ix-=1;if(keys.has('arrowright')||keys.has('d'))ix+=1;if(keys.has('arrowup')||keys.has('w'))iz-=1;if(keys.has('arrowdown')||keys.has('s'))iz+=1;const mag=Math.hypot(ix,iz);if(mag>1){ix/=mag;iz/=mag}const muddy=inMud(pig.position.x,pig.position.z);
 if(grabbing){grabLeft-=dt;grabProgress+=dt*.025*slippery;pig.position.x=mix(pig.position.x,grabbing.p.root.position.x+Math.sin(grabbing.p.root.rotation.y)*.62,dt*8);pig.position.z=mix(pig.position.z,grabbing.p.root.position.z+Math.cos(grabbing.p.root.rotation.y)*.62,dt*8);pig.position.y=.35+Math.sin(elapsed*22)*.07;pigBody.rotation.z=Math.sin(elapsed*27)*.14;if(grabProgress>=1)escapeGrab();if(grabLeft<=0)finish(false);return}
 pig.position.y=mix(pig.position.y,0,Math.min(1,dt*14));pigBody.rotation.z=mix(pigBody.rotation.z,0,dt*8);
 dashCD=Math.max(0,dashCD-dt);dashing=Math.max(0,dashing-dt);invuln=Math.max(0,invuln-dt);
 if(muddy){slippery=clamp(slippery+dt*.36,0,1);if(elapsed-lastSplash>.16&&mag>.15){splat(pig.position.x,pig.position.z,3);lastSplash=elapsed}}else slippery=clamp(slippery-dt*.015,.19,1);
 if(dashing>0&&mag<.08){ix=Math.sin(face);iz=Math.cos(face)}
 const speed=dashing>0?9.5:muddy?4.75:5.3,accel=muddy?5.5:10.5;
 playerVX=mix(playerVX,ix*speed,Math.min(1,accel*dt));playerVZ=mix(playerVZ,iz*speed,Math.min(1,accel*dt));
 pig.position.x=clamp(pig.position.x+playerVX*dt,-bounds.x+.35,bounds.x-.35);pig.position.z=clamp(pig.position.z+playerVZ*dt,-bounds.z+.59,bounds.z-.59);
 const v=Math.hypot(playerVX,playerVZ);if(v>.1){face=angleLerp(face,Math.atan2(playerVX,playerVZ),Math.min(1,dt*13));pig.rotation.y=face}
 phase+=v*dt*4.5;const anim=clamp(v/4.7,0,1);
 pigBody.position.y=Math.abs(Math.sin(phase))*anim*.075;pigBody.rotation.x=Math.sin(phase)*anim*.045;pigBody.scale.set(1+Math.cos(phase)*anim*.018,1-Math.cos(phase)*anim*.022,1);pigLegs.forEach((l,i)=>l.rotation.x=Math.sin(phase+((i===0||i===3)?0:Math.PI))*.63*anim);head.children.forEach(o=>{if(o.name==='ear')o.rotation.z=o.userData.base+Math.sin(phase*1.2+o.userData.side)*.14*anim});tail.rotation.y=Math.sin(phase*1.9)*.22;halo.material.opacity=invuln>0?.3+Math.abs(Math.sin(elapsed*22))*.6:.68;
}
// Software 2.5D renderer; identical movement, collision and round state.
function drawFallback(ctx,w,h){
 const scale=h/(Math.max(20.5,14.3/(w/h))),sy=.74,originY=h*.50;
 ctx.clearRect(0,0,w,h);const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#829d5b');bg.addColorStop(.55,'#9baa68');bg.addColorStop(1,'#577b49');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(w/2,originY);ctx.scale(scale,scale);
 function ell(x,y,rx,ry,color,stroke,line=.035){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
 function line(ax,ay,bx,by,color,width){ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 function rect(x,y,ww,hh,c){ctx.fillStyle=c;ctx.fillRect(x,y,ww,hh)}
 function poly(p,c){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill()}
 const project=(x,z,y=0)=>[x,z*sy-y*.79];
 // Arena surround and dust texture.
 const ground=ctx.createLinearGradient(-7,-7,6,7);ground.addColorStop(0,'#c49b65');ground.addColorStop(.5,'#b08857');ground.addColorStop(1,'#936d46');ctx.fillStyle=ground;ctx.fillRect(-6.14,-9.08*sy,12.28,18.16*sy);
 ctx.strokeStyle='#6f563c';ctx.lineWidth=.11;ctx.strokeRect(-6.14,-9.08*sy,12.28,18.16*sy);
 const r=rng(339);
 for(let i=0;i<570;i++){let x=(r()-.5)*12,z=(r()-.5)*18*sy,rr=.023+r()*.043;ell(x,z,rr,rr*.48,r()>.5?'#d6aa7650':'#674b323d')}
 for(let i=0;i<110;i++){let x=(r()-.5)*28,z=(r()-.5)*26;if(Math.abs(x)<6.5&&Math.abs(z)<7)continue;line(x,z,x-.08,z-.19,'#608548',.035);line(x,z,x+.13,z-.14,'#54733c',.04);line(x,z,x+.02,z-.25,'#a6b36c',.032)}
 // Mud is lumpy and glossy, so these are instantly readable power-up zones.
 for(const p of puddles){ctx.save();ctx.translate(p.x,p.z*sy);ctx.scale(p.rx,p.rz*sy);ctx.beginPath();for(let i=0;i<=50;i++){let a=i/50*6.2832,rr=1+.09*Math.sin(5*a)+.065*Math.cos(8*a);let x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fillStyle='#72503a';ctx.fill();ctx.strokeStyle='#906747';ctx.lineWidth=.09;ctx.stroke();ctx.scale(.94,.92);const g=ctx.createLinearGradient(-1,-.6,1,.8);g.addColorStop(0,'#a6815a');g.addColorStop(.35,'#7a563e');g.addColorStop(1,'#664333');ell(0,0,.98,.94,g);for(let j=0;j<5;j++)line(-.6+j*.17,-.27+j*.09,-.23+j*.16,-.29+j*.09,'#b8946d70',.022);ctx.restore()}
 // Environment silhouettes: trees, nipa huts and stalls.
 function tree2(x,z,k=1){let [sx,yy]=project(x,z);ctx.save();ctx.translate(sx,yy);ctx.scale(k,k);ell(.25,.12,1.36,.42,'#354c2b38');line(0,0,.12,-2.10,'#6b4c31',.28);line(.07,-.91,-.65,-1.74,'#7d5739',.14);line(.1,-1.15,.69,-2.15,'#7d5739',.13);for(let j=0;j<8;j++){let a=j/8*6.28;ell(Math.cos(a)*.72,-2.06+Math.sin(a)*.48,.67,.56,['#587e41','#6d9247','#406a3a','#83a654'][j%4])}ell(-.07,-2.47,.95,.55,'#7dad59');ctx.restore()}
 function hut2(x,z,col){let [sx,y]=project(x,z);ctx.save();ctx.translate(sx,y);ell(.2,.12,1.65,.35,'#263c2633');rect(-1.35,-1.55,2.7,1.5,col);for(let i=0;i<12;i++)line(-1.25+i*.23,-1.5,-1.25+i*.23,0,'#8d6c3f55',.022);rect(-.32,-1.03,.64,1.03,'#593d2a');rect(-1.05,-1.15,.5,.38,'#463d29');rect(.55,-1.15,.5,.38,'#463d29');poly([[-1.63,-1.53],[0,-2.55],[1.63,-1.53],[1.49,-1.39],[-1.49,-1.39]],'#8b6c3d');for(let i=0;i<13;i++)line(0,-2.52,-1.55+i*.258,-1.48,'#b3955a',.025);ctx.restore()}
 tree2(-9,-10,1.2);tree2(9,-10,1.15);tree2(-9,-3,1);tree2(9,4,1.2);tree2(-9,11,1.35);tree2(9,11,1.35);hut2(-4.9,-12.8,'#c9a36b');hut2(4.7,-13,'#d4b683');hut2(10,-1,'#b79c62');
 function fence(a,b,low=false){const [x,y]=project(...a),[xx,yy]=project(...b),height=low?.42:.88;for(const q of [.2,height*.8]){line(x,y-q,xx,yy-q,'#8c672f',.105);line(x,y-q-.025,xx,yy-q-.025,'#dcb46d',.065)}line(x,y+.04,x,y-height,'#87602f',.16);line(x-.033,y+.04,x-.033,y-height,'#e6be75',.085);line(x-.09,y-height*.45,x+.09,y-height*.45,'#8b6538',.045)}
 for(let x=-6;x<6;x+=1.2)fence([x,-9.1],[x+1.2,-9.1]);
 for(let z=-9;z<8.8;z+=1.15){fence([-6.15,z],[-6.15,z+1.15]);fence([6.15,z],[6.15,z+1.15])}
 function bun(a,b,n){const [x,y]=project(...a),[xx,yy]=project(...b);for(let j=0;j<n;j++){let t=j/n,u=(j+1)/n;const x1=mix(x,xx,t),x2=mix(x,xx,u),y1=mix(y,yy,t)-2.98+Math.sin(t*Math.PI)*.33,y2=mix(y,yy,u)-2.98+Math.sin(u*Math.PI)*.33;line(x1,y1,x2,y2,'#554939',.035);poly([[mix(x1,x2,.15),mix(y1,y2,.15)],[mix(x1,x2,.88),mix(y1,y2,.88)],[mix(x1,x2,.57),mix(y1,y2,.57)+.37]],['#f3c34d','#dc654e','#3d8a93','#ec9845','#eee0bc','#72a55e'][j%6])}}
 bun([-6.5,-9.6],[6.5,-9.6],18);bun([-6.5,-9.6],[-6.5,4],18);bun([6.5,-9.6],[6.5,4],18);
 function drawPerson(p,idx,fallen=false,reach=false,isCrowd=false){const pos=p.root.position,xy=project(pos.x,pos.z);ctx.save();ctx.translate(xy[0],xy[1]);const size=isCrowd?.83:1;ctx.scale(size,size);ell(.12,.045,.36,.15,'#35291d60');const skin=['#b77a52','#c99870','#975f43','#d1a079','#a96d4e'][idx%5],shade=['#875737','#946445','#6b432f','#a07555','#754b34'][idx%5],shirt=['#e47c3e','#4093a4','#e0bc54','#754974','#c85f48','#58976c','#ddd3ba'][idx%7],a=p.root.rotation.y,s=Math.sin(a),front=Math.cos(a),walk=p.legs[0].leg.rotation.x;
 if(fallen){ctx.rotate((idx%2?-1:1)*1.11);ctx.translate(0,-.1)}
 const armY=reach?-.86:-.67;for(let j of [-1,1]){const bend=walk*j*.28;line(j*.135,-.67,j*.17+bend,-.30,'#34464a',.23);line(j*.17+bend,-.31,j*.16-bend*.45,-.07,skin,.14);ell(j*.16-bend*.45,-.048,.135,.073,'#484331')}
 line(-.24,-1.2,-.40+(reach?s*.25:0),armY,shade,.16);ell(-.4+(reach?s*.25:0),armY,.09,.092,skin);
 const g=ctx.createLinearGradient(-.32,0,.35,0);g.addColorStop(0,'#40524b');g.addColorStop(.18,shirt);g.addColorStop(.75,shirt);g.addColorStop(1,'#7c634b');ell(0,-.96,.30,.39,g,'#3e3e2b40',.03);ell(0,-.68,.245,.14,'#3f4d4c');
 line(.24,-1.2,.40+(reach?s*.27:0),armY,skin,.16);ell(.4+(reach?s*.27:0),armY,.09,.092,skin);line(0,-1.24,0,-1.41,skin,.16);
 ell(0,-1.54,.20,.24,skin,shade,.035);ell(0,-1.71,.208,.135,'#302921');ell(-.17,-1.54,.044,.066,skin);ell(.17,-1.54,.044,.066,skin);if(front>-.25){const eyeX=s*.06;ell(eyeX-.07,-1.57,.037,.027,'#f8ebd4');ell(eyeX+.07,-1.57,.037,.027,'#f8ebd4');ell(eyeX-.065,-1.57,.017,.020,'#2e241e');ell(eyeX+.075,-1.57,.017,.020,'#2e241e');ell(s*.07,-1.52,.047,.05,skin,shade,.015);line(s*.045-.045,-1.46,s*.045+.045,-1.46,'#754f3a',.022)}else ell(0,-1.61,.19,.20,'#302921');ctx.restore()}
 function drawPig(){const [x,y]=project(pig.position.x,pig.position.z,pig.position.y);ctx.save();ctx.translate(x,y);ell(0,.085,.65,.25,'#402b2250');ctx.strokeStyle='#ffe8a4';ctx.lineWidth=.05;ctx.beginPath();ctx.ellipse(0,0,.68,.39,0,0,6.28);ctx.stroke();const a=pig.rotation.y;ctx.rotate(Math.PI/2-a);const anim=Math.sin(phase)*.13;const bodyGradient=ctx.createLinearGradient(-.6,-.48,.6,.3);bodyGradient.addColorStop(0,'#ffdbc8');bodyGradient.addColorStop(.55,'#f1af9d');bodyGradient.addColorStop(1,'#c97874');for(let i of [-1,1])for(let j of [-1,1]){const px=i*.36,py=j*.255+.12;line(px,py,px+anim*i*j,py+.16,'#e3a294',.16);ell(px+anim*i*j,py+.19,.104,.079,'#77574c');line(px+anim*i*j,py+.14,px+anim*i*j,py+.22,'#463832',.025)}ell(-.07,-.16,.67,.42,bodyGradient,'#ad6f64',.035);if(slippery>.48){for(let i=0;i<10;i++)if(slippery>.48+i*.045)ell(-.47+i*.084,-.2+Math.sin(i*2.4)*.22,.085,.045,'#9a6f4d99')}
 const tailx=-.73;ctx.beginPath();ctx.moveTo(tailx,-.15);ctx.bezierCurveTo(-1.00,-.20,-.9,-.42,-.73,-.34);ctx.bezierCurveTo(-.59,-.20,-.95,-.19,-.95,-.32);ctx.strokeStyle='#e5a092';ctx.lineWidth=.065;ctx.stroke();ell(.42,-.18,.36,.33,bodyGradient,'#b77768',.035);
 for(let j of [-1,1]){poly([[.25,-.17+j*.18],[.24,-.17+j*.43],[.51,-.17+j*.27]],'#e8a49b');poly([[.29,-.17+j*.22],[.29,-.17+j*.36],[.44,-.17+j*.26]],'#c97f7e');ell(.56,-.18+j*.18,.074,.067,'#fff1da');ell(.58,-.18+j*.18,.039,.046,'#3a2622');ell(.59,-.195+j*.18,.014,.015,'#fff')}
 ell(.72,-.18,.18,.185,'#e39090','#b56d69',.032);ell(.78,-.12,.034,.048,'#8e4647');ell(.78,-.24,.034,.048,'#8e4647');ctx.restore()}
 // Draw at world depth so the chase remains clearly readable.
 const actors=[];for(let i=0;i<crowd.length;i++)actors.push({z:crowd[i].root.position.z,draw:()=>drawPerson(crowd[i],i+10,false,false,true)});for(const c of catchers){if(c.ring.visible){ctx.strokeStyle='#e9b14d';ctx.lineWidth=.1;ctx.beginPath();ctx.ellipse(c.ring.position.x,c.ring.position.z*sy,.78,.54,0,0,6.28);ctx.stroke();ell(c.ring.position.x,c.ring.position.z*sy,.70,.46,'#f2ae5233')}actors.push({z:c.p.root.position.z,draw:()=>drawPerson(c.p,c.index,c.state==='fall',c.state==='lunge'||c.state==='windup'||c.state==='grab')})}actors.push({z:pig.position.z,draw:drawPig});actors.sort((a,b)=>a.z-b.z).forEach(a=>a.draw());
 for(let x=-6;x<6;x+=1.2)fence([x,9.08],[x+1.2,9.08],true);
 for(const p of particles){if(p.life>0){const [x,y]=project(p.o.position.x,p.o.position.z,p.o.position.y);ell(x,y,.065,.043,'#936a44')}}
 ctx.restore();
}
function resize(){const w=innerWidth,h=innerHeight,aspect=w/h;renderer.setSize(w,h);const worldH=Math.max(20.5,14.3/aspect);camera.left=-worldH*aspect/2;camera.right=worldH*aspect/2;camera.top=worldH/2;camera.bottom=-worldH/2;camera.updateProjectionMatrix()}
window.addEventListener('resize',resize);resize();
function tick(dt){if(mode==='play'){elapsed+=dt;time=Math.max(0,60-elapsed);playerTick(dt);if(mode!=='play')return;const target=elapsed<10?3:elapsed<22?4:elapsed<34?5:elapsed<46?6:7;if(spawned<target){spawn(spawned++);if(!grabbing)say('ISA PA! MORE CATCHERS!',1300)}for(const c of catchers)catcherTick(c,dt);if(time<=0)finish(true);updateHUD()}else if(mode==='menu'){pig.rotation.y=angleLerp(pig.rotation.y,.6+Math.sin(performance.now()*.0008)*.6,dt*3);pigBody.position.y=.03*Math.sin(performance.now()*.006);tail.rotation.y=Math.sin(performance.now()*.008)*.25;}
 halo.position.x=pig.position.x;halo.position.z=pig.position.z;
 if(mode!=='pause'){for(let i=0;i<crowd.length;i++){const p=crowd[i];p.head.rotation.y=Math.sin(performance.now()*.0009+i)*.12;p.arms[0].arm.rotation.x=-.15+Math.sin(performance.now()*.004+i)*.15;p.arms[1].arm.rotation.x=-.15+Math.sin(performance.now()*.003+i*2)*.15;if(i%5===0)p.arms[0].arm.rotation.z=-.8-Math.sin(performance.now()*.003+i)*.25}particleTick(dt)}
 if(performance.now()>calloutUntil)$('callout').classList.remove('on')}
let last=performance.now(),acc=0;function loop(now){const d=Math.min(.10,Math.max(0,(now-last)/1000));last=now;acc+=d;while(acc>=1/60){tick(1/60);acc-=1/60}renderer.render(scene,camera);requestAnimationFrame(loop)}showMenu();requestAnimationFrame(loop);
if(location.protocol==='https:'&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
