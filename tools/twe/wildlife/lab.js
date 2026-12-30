import * as T from '../parramatta-park-v3/js/vendor/three-bundle.min.js';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas'), out = document.querySelector('output');
const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true});
const camera = new T.PerspectiveCamera(32, 1, .001, 40);
const surfaces = [null, new T.MeshNormalMaterial({side:T.DoubleSide}),
  new T.MeshBasicMaterial({wireframe:true, color:0x223c42})];
const clips = {
  flyingfox:'Hang Feed Groom Fly Glide Bank Dive Brake Crawl Climb',
  cockatoo:'Perch Call Walk Feed Fly Glide Bank Brake',
  duck:'Swim Dabble Walk Fly Bank Brake',
  ibis:'Ground Feed Walk Perch Fly Glide Bank Brake',
  possum:'Ground Walk Run Climb Branch Leap Feed Den',
  waterdragon:'Ground Walk Run Swim Climb Bask Call Feed',
  kookaburra:'Perch Watch Call Bash Walk Fly Dive Bank Brake',
  duckling:'Swim Walk', chicks:'Idle Beg'
};
const builds = await Promise.all(['baseline','wildlife'].map(async label=>{
  const dir = '../through-wild-eyes-' + label + '/';
  const {build} = await (await fetch(dir+'manifest.json')).json();
  const load = file => import(dir+'js/'+file+'.js?v='+build);
  const [{SPECIES},{portrait},{preyMesh,PREY},{makeDuckling},{chickHeads}] =
    await Promise.all(['species','portrait','kookaburras','models/duck','companions'].map(load));
  return {label,SPECIES,portrait,preyMesh,PREY,makeDuckling,chickHeads};
}));
const {SPECIES,PREY} = builds[1];
for(const id of [...Object.keys(clips), ...Object.keys(PREY)]) {
  $('species').add(new Option(SPECIES[id]?.name || PREY[id]?.label ||
    (id==='chicks'?'Cockatoo chicks':'Duckling'),id));
}

function make(build,id) {
  const scene = new T.Scene(), sp = build.SPECIES[id];
  const key = new T.DirectionalLight(0xfff1dc,2);
  key.position.set(6,8,-4);
  const fill = new T.HemisphereLight(0xe5f3ff,0xb4a99c,1.55);
  scene.add(key,fill);
  let model;
  if(sp) model = $('lod').selectedIndex ? sp.make(.5) : build.portrait(scene,sp);
  else if(id==='duckling') model = build.makeDuckling();
  else if(id==='chicks') {
    const c = build.chickHeads(scene,{entrance:new T.Vector3(),yaw:0});
    model = {root:c.group,pose:s=>c.update(s.dt,s.call)};
  } else model = {root:build.preyMesh(id),pose:()=>{}};
  scene.add(model.root);
  const links = [];
  let bytes = 0;
  model.root.traverse(o=>{
    if(o.isGroup && o!==model.root) links.push([o.parent,o]);
    if(o.isMesh) {
      for(const a of Object.values(o.geometry.attributes)) bytes += a.array.byteLength;
      bytes += o.geometry.index?.array.byteLength || 0;
    }
  });
  const lines = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({color:0xffad19,depthTest:false}));
  lines.renderOrder=10;
  scene.add(lines);
  function render(){
    const dusk=$('light').selectedIndex;
    key.color.set([0xfff1dc,0xff9955,0x92b2eb][dusk]);
    fill.intensity=[1.55,1.15,.62][dusk];
    if(scene.userData.coat) scene.userData.coat.uniforms.skyPhase.value=dusk;
    lines.visible=$('bones').checked;
    if(lines.visible){
      scene.updateMatrixWorld();
      const pts=links.flat().map(o=>o.getWorldPosition(new T.Vector3()));
      model.jointLines?.(pts);
      if(pts.length) lines.geometry.setFromPoints(pts);
      else lines.visible=false;
      lines.frustumCulled=false;
    }
    scene.overrideMaterial=surfaces[$('surface').selectedIndex];
    renderer.render(scene,camera);
    const {triangles,calls}=renderer.info.render;
    return {label:build.label,triangles,calls,bytes};
  }
  function release(){
    const resources=new Set();
    scene.traverse(o=>{
      if(o.geometry) resources.add(o.geometry);
      for(const m of [o.material].flat()) if(m){
        resources.add(m);
        if(m.map) resources.add(m.map);
        if(m.uniforms?.atlas) resources.add(m.uniforms.atlas.value);
      }
    });
    resources.forEach(r=>r.dispose());
  }
  return {scene,model,render,release};
}

let rigs=[], time=0, yaw=.68, tilt=.09, distance=1, stats=[];
const focus=new T.Vector3();
function advance(dt){
  const id=$('species').value, action=$('action').value;
  const flying=['Fly','Glide','Bank','Brake','Dive'].includes(action);
  const moving=['Walk','Run','Crawl'].includes(action);
  const mode=flying?(action==='Dive' && id==='kookaburra'?'dive':'fly'):
    moving?'ground':action==='Dabble'?'swim':action==='Bask'?'ground':
    ['Feed','Groom','Call','Watch','Bash'].includes(action)?clips[id].split(' ')[0].toLowerCase():action.toLowerCase();
  time+=dt;
  const speed=action==='Run'?SPECIES[id]?.ground.run:SPECIES[id]?.ground?.walk;
  const s={dt,time,mode,first:false,rest:!flying,flapping:action==='Fly'||action==='Bank',
    flare:action==='Brake'?1:0,roll:action==='Bank'?.59:0,pitch:action==='Dive'?-.53:0,
    spread:+flying,flip:0,walk:moving?speed:0,crawl:moving?speed:0,climb:.32,climbV:.32,
    call:+['Beg','Call'].includes(action),chew:+(action==='Feed'),groom:+(action==='Groom'),
    feed:+['Feed','Dabble'].includes(action),look:0,paddle:.45,phase:time*6,
    watch:+(action==='Watch'),bash:action==='Bash',bask:+(action==='Bask')};
  for(const {model} of rigs){
    model.root.position.set(0,0,0);
    model.pose(s);
  }
}
function fit(){
  const bounds=new T.Box3();
  for(const {model} of rigs){
    model.root.updateMatrixWorld(true);
    model.root.traverseVisible(o=>{
      if(!o.isMesh)return;
      o.geometry.computeBoundingBox();
      bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
  }
  bounds.getCenter(focus);
  const size=bounds.getSize(new T.Vector3());
  distance=2.16*Math.max(size.x,size.y,size.z);
  if(['Fly','Bank','Glide','Dive','Brake'].includes($('action').value)){
    distance=Math.max(distance,(SPECIES[$('species').value]?.size.span||1)*2.2);
    focus.y=0;
  }
  $('zoom').value=1;
}
function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==w||canvas.height!==h) renderer.setSize(w,h,false);
  camera.aspect=w/h/rigs.length;
  camera.updateProjectionMatrix();
  camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.cos(yaw)*Math.cos(tilt))
    .multiplyScalar(distance/Math.min(camera.aspect,1)/+$('zoom').value).add(focus);
  camera.lookAt(focus);
  renderer.setScissorTest(true);
  stats=rigs.map((rig,i)=>{
    const width=w/rigs.length;
    renderer.setViewport(i*width,0,width,h);
    renderer.setScissor(i*width,0,width,h);
    return rig.render();
  });
  out.textContent=stats.map(s=>s.label+' · '+s.triangles.toLocaleString()+' tris · '+s.calls+' draws · '+Math.round(s.bytes/1024)+' KiB mesh').join('\n');
  return stats;
}
function reset(){
  rigs.forEach(r=>r.release());
  const id=$('species').value;
  $('lod').disabled=!SPECIES[id];
  rigs=($('version').selectedIndex===2?builds:[builds[1-$('version').selectedIndex]]).map(b=>make(b,id));
  time=0;
  for(let i=0;i<30;i++)advance(1/30);
  fit();
  draw();
}
function select(id,action){
  $('species').value=id;
  $('action').replaceChildren(...(clips[id]||'Idle').split(' ').map(a=>new Option(a,a)));
  if(action) $('action').value=action;
  reset();
}
$('species').onchange=()=>select($('species').value);
$('version').onchange=$('lod').onchange=reset;
$('action').onchange=()=>{for(let i=0;i<18;i++)advance(1/30);fit();};
function view(a,b,z=1){
  yaw=a;tilt=b;$('zoom').value=z;return draw();
}
document.querySelectorAll('button').forEach((button,i)=>{
  button.onclick=()=>i===4?fit():view(...[[0,0],[Math.PI/2,0],[Math.PI,0],[0,Math.PI/2-.0001]][i]);
});
let drag;
canvas.onpointerdown=e=>{
  if(drag)return;
  canvas.setPointerCapture(e.pointerId);
  drag=e;
};
canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.pointerId)return;
  yaw-=(e.clientX-drag.clientX)*.009;
  tilt=Math.max(-1.57,Math.min(1.57,tilt+(e.clientY-drag.clientY)*.009));
  drag=e;
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
  if(e.pointerId===drag?.pointerId)drag=null;
};
window.onblur=window.onorientationchange=()=>{drag=null;};
$('photo').onchange=e=>{
  const img=document.querySelector('img');
  if(img.src) URL.revokeObjectURL(img.src);
  img.hidden=!e.target.files.length;
  if(!img.hidden)img.src=URL.createObjectURL(e.target.files[0]);
};
select('flyingfox');
let last=performance.now();
function tick(now){
  const dt=Math.max(0,Math.min(.08,(now-last)*.001));
  last=now;
  if(+$('speed').value)advance(dt*+$('speed').value);
  draw();
  requestAnimationFrame(tick);
}
window.lab={select,draw,advance,fit,view,reset,renderer,get rigs(){return rigs;}};
requestAnimationFrame(tick);
