'use strict';
// Positions are normalised by the free room around each button within the HUD.
const pads=['stick','dash','power'];
const shape=()=>innerWidth>innerHeight?'wide':'tall';
const scheme=()=>shape()+(profile.settings.left?'Left':'Right');
function locatePads(){
 const custom=profile.settings.layout[scheme()];
 for(let k of pads){
  let btn=$(k);for(let a of ['right','top','left','bottom'])btn.style[a]='';
  if(!custom||!custom[k])continue;
  const [x,y]=custom[k];btn.style.right='auto';btn.style.top='auto';
  btn.style.left='calc('+(x*100).toFixed(4)+'% - '+(x*btn.offsetWidth).toFixed(3)+'px)';
  btn.style.bottom='calc('+(y*100).toFixed(4)+'% - '+(y*btn.offsetHeight).toFixed(3)+'px)'
 }
}
function arrangeControls(close){
 hidePopup();page='arrange';resetControls();
 const fromFight=!!run,screen=$('play'),hud=$('hud'),homeEl=$('home');
 homeEl.hidden=true;screen.hidden=false;hud.classList.add('arrange');
 const box=document.createElement('div');box.id='positioner';
 box.innerHTML='<b>Drag each control into place</b><span>Layout for this orientation and hand</span>'+flex(button('Cancel','cancel','minor mini')+button('Reset','reset','minor mini')+button('Save','commit','minor mini'));
 screen.appendChild(box);
 const original={...profile.settings.layout},orientation=shape();
 let grip=null;
 function end(ok){
  if(!ok)profile.settings.layout=original;
  else save();
  window.removeEventListener('resize',rotate);
  for(let type of ['pointerdown','pointermove','pointerup','lostpointercapture','pointercancel'])hud.removeEventListener(type,move,true);
  hud.classList.remove('arrange');box.remove();screen.hidden=!fromFight;homeEl.hidden=fromFight;
  locatePads();close()
 }
 function rotate(){if(shape()!==orientation)end(false);else locatePads()}
 function move(e){
  if(e.type==='pointerdown'){
   let b=e.target.closest('#stick,#power,#dash');if(!b||grip)return;
   grip={el:b,id:e.pointerId};b.setPointerCapture(e.pointerId);e.stopPropagation();e.preventDefault()
  }
  if(!grip||e.pointerId!==grip.id)return;
  if(!['pointerdown','pointermove'].includes(e.type)){grip=null;return}
  const rect=hud.getBoundingClientRect(),b=grip.el,w=b.offsetWidth,h=b.offsetHeight;
  let x=clamp((e.clientX-rect.left-w/2)/(rect.width-w),0,1);
  let y=clamp((rect.bottom-e.clientY-h/2)/(rect.height-h),0,.68);
  if(rect.bottom-y*(rect.height-h)-h<box.querySelector('.flex').getBoundingClientRect().bottom+8)return;
  let layout=profile.settings.layout;layout[scheme()]={...layout[scheme()],[b.id]:[x,y]};locatePads()
 }
 back=()=>end(false);
 box.querySelector('[data-do=cancel]').onclick=back;
 box.querySelector('[data-do=reset]').onclick=()=>{delete profile.settings.layout[scheme()];locatePads()};
 box.querySelector('[data-do=commit]').onclick=()=>{
  const circles=pads.map(k=>{let a=$(k).getBoundingClientRect();return{x:a.left+a.width/2,y:a.top+a.height/2,r:a.width/2}});
  if(circles.some((a,i)=>circles.some((b,j)=>i!==j&&dist(a,b)<a.r+b.r+4)))return notify('Give each control a little more space.');
  end(true)
 };
 for(let type of ['pointerdown','pointermove','pointerup','lostpointercapture','pointercancel'])hud.addEventListener(type,move,true);
 window.addEventListener('resize',rotate);
 power.querySelector('i').innerHTML=relic('battle');dash.querySelector('i').innerHTML=relic('boots');
 power.querySelector('b').textContent='Special';dash.querySelector('b').textContent='Dodge';locatePads()
}
let prevTouch=null;
function singleThumb(e){
 const t=performance.now(),p={x:e.clientX,y:e.clientY,t};
 if(profile.settings.solo&&prevTouch&&t-prevTouch.t<290&&dist(prevTouch,p)<44){doAction('dash');prevTouch=null}
 else prevTouch=p
}
function soloAttack(){
 if(profile.settings.solo&&run.p.cd<=0&&run.mobs.some(m=>!m.dead&&m.arm<=0&&dist(m,run.p)<112))special(run)
}
function rumble(k){
 if(!profile.settings.haptic||!navigator.vibrate)return;
 const f={hurt:36,burst:19,dash:10,win:[30,35,60],clear:13};
 if(k in f)try{navigator.vibrate(f[k])}catch(e){}
}
