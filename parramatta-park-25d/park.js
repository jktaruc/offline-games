import {places,clamp,mix,smooth,depth} from './places.js';
import {makeView} from './view.js';
import {sound} from './sound.js';
const $=id=>document.getElementById(id),key='pp-flight-v1',input=window.RoninMobileInput;
const {hypot,min,max,abs}=Math;
const touches=new Map(),holds=new Map(),keys=new Set();
let saved={};
try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
if(typeof saved!=='object'||Array.isArray(saved))saved={};
if(!saved.stamps||typeof saved.stamps!=='object')saved.stamps={};
let muted=!saved.audio,view,prev=0,drawn=0,drag=null,pinch=0,spots;
const g={phase:'menu',species:'cockatoo',time:0,bank:0,x:220,z:236,tilt:0,face:1,found:new Set(),zoom:1,
  approach:1,auto:false,target:null};
const night=()=>g.species==='fox';
const stamps=()=>saved.stamps[g.species];
function store(){try{localStorage.setItem(key,JSON.stringify(saved));}catch{}}
function reset(){
  touches.clear();holds.clear();keys.clear();drag=null;pinch=0;
  $('back').classList.remove('held');$('flap').classList.remove('held');
}
function hud(){
  $('hands').setAttribute('aria-pressed',String(g.auto));
  $('hands').querySelector('span').textContent=g.auto?'Take over':'Guide';
  $('goal').textContent=g.auto?'Guided tour':'Exploring';
  $('count').textContent=g.found.size+' / 7';
  $('distance').style.transform='scaleX('+g.found.size/7+')';
  $('audio').setAttribute('aria-pressed',String(!muted));
  $('audio').querySelector('use').setAttribute('href',muted?'#mute':'#volume');
}
function say(name,note,seconds){
  $('name').textContent=name;$('note').textContent=note;
  $('message').hidden=!(name||note);g.until=g.time+seconds;
}
function choose(id,fromTap=true){
  g.species=id;saved.species=id;
  if(!Array.isArray(stamps()))saved.stamps[id]=[];
  for(const opt of ['cockatoo','fox'])$(opt).setAttribute('aria-pressed',String(id===opt));
  g.face=1;g.tilt=0;hud();
  if(fromTap){store();sound.set(!muted,night());sound.call();}
}
function phase(name){
  input.active.release('park');reset();
  g.phase=name;prev=0;
  for(const [id,p] of [['menu','menu'],['hud','play'],['book','atlas']])$(id).hidden=name!==p;
  $('audio').hidden=name!=='menu'&&name!=='play';
  const ended=name==='done';
  $('card').hidden=name!=='paused'&&!ended;
  document.body.classList.toggle('playing',name!=='menu');
  if(!$('card').hidden){
    $('chapter').textContent=(night()?'Flying fox':'Cockatoo')+' · Parramatta Park';
    $('heading').textContent=ended?'Seven places seen':'Flight paused';
    $('score').textContent=g.found.size+' of 7 landmarks';
    $('detail').textContent=ended?'Follow the same route '+(night()?'in the morning light.':'at twilight.')+' Or explore at your own pace.':'Tap to fly or drag to steer. Pinch to zoom. Choose a destination on the map or let the guide lead.';
    $('resume').hidden=ended;$('switch').hidden=!ended;
    $('switch').textContent=night()?'Tour as a cockatoo':'Tour as a flying fox';
    $('again').textContent=ended?'Explore':'Restart';
    $('card').scrollTop=0;
  }
  if(name==='play'||name==='menu')sound.set(!muted,night());else sound.stop();
}
function atlas(){
  phase('atlas');$('book').scrollTop=0;
  $('lifetime').textContent=(night()?'Flying fox':'Cockatoo')+' · '+stamps().length+' of 7 seen so far. Pick a place to fly there.';
  $('places').textContent='';
  for(const [i,p] of places.entries()){
    const btn=document.createElement('button'),num=document.createElement('i');
    num.textContent=i+1;if(stamps().includes(i)){num.className='seen';btn.setAttribute('aria-label',p.name+', visited');}
    btn.append(num,p.name);btn.onclick=()=>flyTo(i);$('places').append(btn);
  }
  spots=view.atlas($('plan'),g);
}
function flyTo(i){
  const p=places[i];phase('play');takeOver();
  g.target=[p.x,p.z];g.dest=i;g.near=-1;
  say(p.name,'Flying there…',2.6);
}
function enter(i,seconds){
  const p=places[i];g.near=i;
  if(!g.found.has(i)){g.found.add(i);sound.find();hud();}
  if(!stamps().includes(i)){stamps().push(i);store();}
  say(p.name,p.note,seconds);
}
// Each leg ends with a five second look at the site. From the crossing
// the last leg bends up the river before it turns toward Dairy Cottage.
const legTimes=[3,7,7,6,4,5,17];
const scenic=[
  [],[[437,385],[321,431]],[[251,404],[257,323]],[[126,187]],[[22,152]],[[146,62]],
  [[180,77],[134,23],[103,-52],[103,-119],[131,-195],[182,-255],[223,-297],[205,-351]]
];
function leg(i,resuming=false){
  const p=places[i],path=[[g.x,g.z],...(resuming?[]:scenic[i]),[p.x,p.z]];
  const length=[0];for(let j=1;j<path.length;j++){
    length.push(length[j-1]+hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]));
  }
  const total=length[length.length-1];
  g.route={i,path,length,total,age:0,arrived:false,duration:resuming?clamp(total/42,.1,13):legTimes[i]};
  say(i===0?'George Street Gatehouse':'Next · '+p.short,i===0?(night()?'Two flying foxes join you above the arch.':'Two cockatoos join you above the arch.'):i===6?'Follow the bend upstream with your '+(night()?'colony.':'flock.'):'',i===6?6:2.7);
}
function follow(){
  reset();g.auto=true;g.target=null;g.dest=null;
  let next=places.findIndex((p,i)=>!g.found.has(i));
  if(next===-1){g.found.clear();next=0;}
  leg(next,true);hud();
}
function takeOver(){
  if(g.auto)say('Free flight','Tap to fly or drag to steer.',3.5);
  g.auto=false;g.target=null;g.dest=null;hud();
}
function start(auto){
  Object.assign(g,{x:auto?523:480,z:auto?353:305,auto,zoom:1,approach:.9,tilt:0,face:-1,
    found:new Set(),near:-1,dest:null,target:null});
  phase('play');hud();sound.call();
  if(auto)leg(0);
  else{
    enter(0,0);
    say('Explore the park','Tap to fly, drag to steer or pick a place on the map.',5.4);
  }
  view.render(g);
}
function guided(dt){
  const r=g.route;r.age+=dt;
  const u=min(1,r.age/r.duration);
  const dist=r.total*(.46*u+.54*smooth(u));
  let j=1;while(j<r.path.length-1&&r.length[j]<dist)j++;
  const a=r.path[j-1],b=r.path[j],s=(dist-r.length[j-1])/(r.length[j]-r.length[j-1]||1);
  g.x=mix(a[0],b[0],s);g.z=mix(a[1],b[1],s);
  if(u>=1&&!r.arrived){
    r.arrived=true;enter(r.i,5.1);
  }
  if(r.age>=r.duration+5){
    if(g.found.size===places.length){phase('done');return;}
    let next=(r.i+1)%places.length;
    while(g.found.has(next))next=(next+1)%places.length;
    leg(next);
  }
}
function free(dt){
  const dx=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
  const dz=Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'));
  if(dx||dz||drag){
    const [x,z]=drag||[dx,dz];
    const rate=dt*64/max(1,hypot(x,z));
    g.x+=x*rate;g.z+=z*rate/depth;
  }else if(g.target){
    const x=g.target[0]-g.x,z=g.target[1]-g.z;
    const amount=min(1,dt*(g.dest===null?75:123)/(hypot(x,z)||1));
    g.x+=x*amount;g.z+=z*amount;
    if(amount>=1){g.target=null;g.dest=null;}
  }
  g.x=clamp(g.x,-341,550);g.z=clamp(g.z,-682,525);
  const near=places.findIndex(p=>hypot(g.x-p.x,g.z-p.z)<32);
  if(near!==g.near){
    g.near=near;
    if(near!==-1&&(g.dest===null||g.dest===near))enter(near,5.6);
  }
}
function zoom(f){g.zoom=clamp(g.zoom*f,.58,2.12);}
function step(dt){
  const beforeX=g.x,beforeZ=g.z;
  for(const item of holds.values())if(g.time-item.at>.24)zoom(Math.exp(item.dir*dt*1.08));
  if(g.auto)guided(dt);else free(dt);
  const dx=g.x-beforeX,dz=g.z-beforeZ;
  if(abs(dx)>.002)g.face=Math.sign(dx);
  g.bank=mix(g.bank,hypot(dx,dz)<.001?1:0,1-Math.exp(-dt*2.5));
  g.tilt=mix(g.tilt,clamp(dz/(dt||1)*.0028,-.18,.18),1-Math.exp(-dt*4));
  const wanted=g.auto?g.route.arrived?1.19:.84:1;
  g.approach=mix(g.approach,wanted,1-Math.exp(-dt*1.6));
  if(g.time>g.until)$('message').hidden=true;
}
function bind(){
  const pair=()=>{
    const [a,b]=touches.values();
    return max(10,hypot(a.x-b.x,a.y-b.y));
  };
  function drop(e,cancel){
    const a=touches.get(e.pointerId);
    if(!a)return;
    touches.delete(e.pointerId);drag=null;
    if(!cancel&&!a.pinch&&!a.drag){
      takeOver();
      const [x,z]=view.select(e.clientX,e.clientY);
      g.target=[clamp(x,-341,550),clamp(z,-682,525)];
    }
    if(touches.size>=2)pinch=pair();
  }
  input.bindPointers($('world'),{
    down(e){
      if(g.phase!=='play')return false;
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
      if(touches.size>1){pinch=pair();drag=null;for(const p of touches.values())p.pinch=true;}
    },
    move(e){
      const a=touches.get(e.pointerId);if(!a)return;
      a.x=e.clientX;a.y=e.clientY;
      if(touches.size>1){
        const gap=pair();zoom(gap/pinch);pinch=gap;
      }else if(!a.pinch){
        const dx=a.x-a.startX,dy=a.y-a.startY;
        if(hypot(dx,dy)>7&&!a.drag){a.drag=true;takeOver();}
        if(a.drag)drag=[dx/48,dy/48];
      }
    },
    up:e=>drop(e,false),cancel:e=>drop(e,true)
  });
  for(const [id,dir] of [['flap',1],['back',-1]]){
    const el=$(id);
    const end=e=>{holds.delete(e.pointerId);el.classList.toggle('held',[...holds.values()].some(h=>h.dir===dir));};
    input.bindPointers(el,{down(e){
      if(g.phase!=='play')return false;
      holds.set(e.pointerId,{at:g.time,dir});el.classList.add('held');zoom(Math.exp(dir*.16));
    },up:end,cancel:end});
    el.onclick=e=>{if(e.detail===0)zoom(Math.exp(dir*.16));};
  }
  input.onReset(reset);
  for(const id of ['fox','cockatoo'])$(id).onclick=()=>choose(id);
  $('guide').onclick=()=>start(true);$('play').onclick=()=>start(false);
  $('audio').onclick=()=>{muted=!muted;saved.audio=!muted;store();hud();sound.set(!muted,night());};
  $('hands').onclick=()=>{input.active.release('guide');if(g.auto)takeOver();else follow();};
  $('pause').onclick=()=>phase('paused');$('resume').onclick=()=>phase('play');
  $('again').onclick=()=>start(g.phase==='done'?false:g.auto);
  $('home').onclick=()=>{g.tilt=0;phase('menu');};
  $('switch').onclick=()=>{choose(night()?'cockatoo':'fox');start(true);};
  $('atlas').onclick=atlas;$('closeAtlas').onclick=$('closeTop').onclick=()=>phase('play');
  $('plan').onclick=e=>{
    const rect=$('plan').getBoundingClientRect(),u=(e.clientX-rect.left)*490/rect.width,v=(e.clientY-rect.top)*500/rect.height;
    const i=spots.findIndex(([x,y])=>hypot(x-u,y-v)<31);
    if(i>=0)flyTo(i);
  };
  $('world').addEventListener('wheel',e=>{
    if(g.phase!=='play'||e.ctrlKey)return;
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-90,90)*.002));
  },{passive:false});
  addEventListener('keydown',e=>{
    if(e.code==='Escape'){
      if(g.phase==='play')phase('paused');else if(g.phase==='atlas'||g.phase==='paused')phase('play');return;
    }
    if(g.phase!=='play'||e.metaKey||e.ctrlKey||e.altKey)return;
    if(['ArrowUp','ArrowLeft','ArrowRight','ArrowDown','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
      e.preventDefault();if(!e.repeat){takeOver();keys.add(e.code);}
    }
    if(e.code==='KeyM')atlas();
    if(e.code==='Equal'||e.code==='Minus')zoom(Math.exp(e.code==='Equal'?.16:-.16));
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('resize',()=>{reset();view.resize();view.render(g);});
  document.addEventListener('visibilitychange',()=>{
    prev=0;if(document.hidden){if(g.phase==='play')phase('paused');sound.stop();}
    else if(g.phase==='menu')sound.set(!muted,night());
  });
}
function frame(ms){
  const dt=prev?clamp((ms-prev)*.001,0,.15):0;prev=ms;
  if(!document.hidden&&(g.phase==='menu'||g.phase==='play')){
    g.time+=dt;
    if(g.phase==='play')step(dt);
    if(ms-drawn>=(view.low||g.phase==='menu'?31:14)){drawn=ms;view.render(g);}
  }
  requestAnimationFrame(frame);
}
makeView($('world')).then(v=>{
  view=v;bind();choose(saved.species==='fox'?'fox':'cockatoo',false);
  view.render(g);$('loading').hidden=true;$('ui').hidden=false;
  window.parkState=()=>({phase:g.phase,auto:g.auto,species:g.species,x:g.x,z:g.z,zoom:g.zoom,
    held:holds.size+touches.size+keys.size,stops:g.found.size,low:view.low,seen:stamps().length});
  requestAnimationFrame(frame);
}).catch(e=>{console.error(e);$('loading').textContent='Unable to open the park. Reconnect and reload.';});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
