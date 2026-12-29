'use strict';
let ac=null,music=null,silenced=false,track='',audioReady=false,lastSound={},lastFrame=0,saveAge=0;
const stick=$('stick'),nub=$('nub'),power=$('power'),dash=$('dash');
let held={},axis={x:0,y:0,id:null},input={x:0,y:0};
function unlockAudio(){
 if(!ac)try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}
 if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});
 audioReady=true
}
function cue(name){
 rumble(name);
 if(!ac||!profile.settings.sfx||silenced)return;
 let t=ac.currentTime;
 if(t-(lastSound[name]||-10)<.069)return;lastSound[name]=t;
 const def={tap:[610,360,.094,.056],slash:[236,61,.145,.079],fire:[535,159,.085,.036],dash:[159,540,.18,.045],burst:[317,37,.44,.125],heal:[613,1190,.23,.073],seed:[1020,1560,.112,.04],ward:[464,830,.18,.072],hurt:[203,44,.21,.112],rumble:[107,38,.22,.085],clear:[510,1560,.34,.065],win:[410,1930,.88,.09],lost:[320,68,.8,.1]}[name];if(!def)return;
 const [a,b,d,v]=def;let o=ac.createOscillator(),g=ac.createGain();o.type=['slash','fire','burst','hurt','rumble'].includes(name)?'triangle':'sine';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(t+d+.02)
}
function muteMusic(){if(music)music.pause()}
function playMusic(){
 if(!audioReady||silenced||!profile.settings.music||page!=='fight'){muteMusic();return}
 let src=run.activeBoss?'boss.mp3':'battle.mp3';
 if(!music){music=new Audio();music.loop=true;music.volume=.27}
 if(track!==src){music.src=src;track=src}
 if(music.paused)music.play().catch(()=>{})
}
function audioButtons(){let muted=silenced||!profile.settings.music&&!profile.settings.sfx;$('sound').innerHTML=ico(muted?'mute':'sound');$('sound').setAttribute('aria-label',muted?'Enable audio':'Mute audio')}
function applySettings(){
 document.body.classList.toggle('big',!!profile.settings.large);$('hud').classList.toggle('lefty',!!profile.settings.left);silenced=!!profile.settings.muted;audioButtons();locatePads();if(run&&!$('play').hidden){resize();configureHUD()}
}
function resetControls(){
 prevTouch=null;axis={x:0,y:0,id:null};input={x:0,y:0};held={};stick.style.transform='';nub.style.transform=''
}
function direction(){
 let x=axis.x+(held.ArrowRight||held.KeyD?1:0)-(held.ArrowLeft||held.KeyA?1:0),y=axis.y+(held.ArrowDown||held.KeyS?1:0)-(held.ArrowUp||held.KeyW?1:0);
 let s=Math.max(1,len(x,y));input.x=x/s;input.y=y/s
}
function drag(e){
 let dx=e.clientX-axis.cx,dy=e.clientY-axis.cy,l=len(dx,dy),k=stick.offsetWidth*.345,f=1/Math.max(l,k);
 axis.x=l<5?0:dx*f;axis.y=l<5?0:dy*f;nub.style.transform='translate('+axis.x*k+'px,'+axis.y*k+'px)'
}
cv.onpointerdown=e=>{
 if(page!=='fight'||axis.id!==null||e.button!==0)return;
 e.preventDefault();cv.setPointerCapture(e.pointerId);
 let a=stick.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2;
 if(len(x-e.clientX,y-e.clientY)>a.width*.66){stick.style.transform='translate('+(e.clientX-x)+'px,'+(e.clientY-y)+'px)';x=e.clientX;y=e.clientY}
 axis.cx=x;axis.cy=y;axis.id=e.pointerId;drag(e);singleThumb(e)
};
cv.onpointermove=e=>{if(axis.id===e.pointerId)drag(e)};
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{
 if(e.pointerId===axis.id){axis.id=null;axis.x=axis.y=0;stick.style.transform='';nub.style.transform=''}
};
function doAction(which){
 if(page!=='fight')return;direction();if(which==='power')special(run);else dodge(run,input.x,input.y)
}
for(let btn of [power,dash]){
 btn.onpointerdown=e=>{e.preventDefault();doAction(btn.id)};
 btn.onclick=e=>{if(!e.detail)doAction(btn.id)}
}
function pause(){if(page!=='fight')return;stash();pauseMenu()}
function resume(){
 hidePopup();page='fight';configureHUD();locatePads();prevTouch=null;resetControls();lastFrame=performance.now();playMusic()
}
function configureHUD(){
 let h=heroes[run.hero];
 $('heroPic').innerHTML=face(run.hero);paintCards($('heroPic'));$('heroName').textContent=run.evo<0?h.name:h.evos[run.evo][0];$('where').textContent=biomes[run.region].name;
 $('earnings').hidden=!!run.trial;$('bossBar').hidden=!run.activeBoss||!!run.trial;$('foe').textContent=biomes[run.region].title;
 $('defeats').innerHTML=relic('skull')+'<b id="downs"></b>';$('earnings').innerHTML=relic('seed')+'<b id="seeds"></b>';
 power.querySelector('i').innerHTML=relic(h.ico==='swirl'?'star':h.ico);power.setAttribute('aria-label',h.skill+' special');
 dash.querySelector('i').innerHTML=relic('boots');updateHUD()
}
function setText(id,text){let v=$(id);if(v.textContent!==String(text))v.textContent=text}
function fill(id,f){let val=(clamp(f,0,1)*100).toFixed(1)+'%';if($(id).style.width!==val)$(id).style.width=val}
function reloadRing(btn,cd,max,label){
 let remain=cd>0?(Math.ceil(cd*10)/10).toFixed(1)+'s':label,b=btn.querySelector('b');
 if(b.textContent!==remain)b.textContent=remain;
 btn.querySelector('div').style.height=clamp(cd/max*100,0,100).toFixed(1)+'%';
 btn.classList.toggle('ready',cd<=0)
}
function updateHUD(){
 let p=run.p,h=heroes[run.hero];setText('hp',p.hp+' / '+p.max);fill('red',p.hp/p.max);setText('downs',run.kills);setText('seeds',harvest(run));
 setText('lv','Lv '+run.level+(run.chain>=4?' · '+run.chain+'×':''));fill('xp',run.xp/xpNeed(run));
 const side=run.travel?.active;
 const objective=run.trial?trialStatus(run):livingStatus(run);
 $('regionBar').classList.toggle('objective',!!objective||!!side);
 setText('where',objective?objective:side?pathStatus(run):run.week?trials[run.week.hazard][0]:biomes[run.region].name);
 setText('counter',run.trial?'Trial · '+timeText(Math.max(0,Math.ceil(run.duration-run.clock))):waveLabel(run)+(run.week?' · '+timeText(run.total):run.activeBoss?' · Boss':' · '+timeText(Math.ceil(run.duration-run.clock))));
 if(run.activeBoss&&!run.trial){let foe=run.mobs.find(e=>e.boss);if(foe)setText('foe',biomes[run.region].title+' · '+['I','II','III'][foe.stage-1]);fill('purple',foe?foe.hp/foe.max:0);fill('progress',1)}
 else fill('progress',run.clock/run.duration);
 setText('note',run.noteTime>0?run.note:'');
 reloadRing(power,p.cd,run.stats.cd,h.skill);reloadRing(dash,p.dashCD,run.stats.dodge,'Dodge')
}
function beginRun(){
 if(profile.run)return continueMenu();
 if(!modeOpen(profile,selectedMode))return pickMode();
 if(!profile.unlocked.includes(chosen)&&!['weekly','daily'].includes(selectedMode))return pickHero();
 if(profile.unlocked.includes(chosen))profile.last=chosen;profile.mode=selectedMode;
 run=newRun(chosen,selectedMode,profile);profile.run=run;enterRun()
}
function enterRun(){
 finishProgress=0;run.finish=null;hidePopup();$('home').hidden=true;$('play').hidden=false;resize();resetControls();configureHUD();locatePads();draw(run,profile.settings);stash();saveAge=0;
 if(run.phase!=='fight'){intermission();return}
 resume()
}
function frame(t){
 if(page==='fight'&&profile.settings.quality===0&&t-lastFrame<31){requestAnimationFrame(frame);return}
 let dt=clamp((t-lastFrame)/1000,0,.077);lastFrame=t;
 if(page==='finale'){
  finishProgress=Math.min(1,finishProgress+dt*1.24);draw(run,profile.settings);
  if(finishProgress===1){if(['won','lost'].includes(run.phase))finishRun();else intermission()}
 }
 if(page==='fight'){
  direction();soloAttack();let frames=Math.ceil(dt*42);
  for(let j=0;j<frames;j++)step(run,dt/frames,input.x,input.y);
  draw(run,profile.settings);updateHUD();
  if(run.phase==='lost'||run.phase==='won'||run.phase==='region'){
   if(run.phase==='region')stash();else run.paid=bank(run);
   page='finale';finishProgress=0;resetControls();muteMusic()
  }else if(run.phase!=='fight'){stash();intermission()}
  else if((saveAge+=dt)>4){saveAge=0;stash()}
 }
 requestAnimationFrame(frame)
}
document.addEventListener('ronin:input-reset',resetControls);
window.addEventListener('blur',()=>{resetControls();pause()});
window.addEventListener('pagehide',()=>{pause();stash()});
window.addEventListener('visibilitychange',()=>{if(document.hidden){pause();stash()}});
window.addEventListener('resize',()=>{resetControls();resize();locatePads();if(run&&!$('play').hidden)draw(run,profile.settings)});
window.onkeyup=e=>delete held[e.code];
window.onkeydown=e=>{
 if(e.target.matches?.('input,textarea,[contenteditable]'))return;
 if(window !== top && page === 'home' && e.code.startsWith('Arrow')) e.preventDefault();
 if(e.code==='Escape'||e.code==='KeyP'){
  if(!e.repeat){if(page==='fight')pause();else if(back)back()}return
 }
 if(page==='select'&&/Digit[0-9]/.test(e.code))panel.querySelectorAll('.person')[(+e.code.slice(-1)||10)-1]?.click();
 if(page==='between'&&/Digit[1-3]/.test(e.code)){let btn=panel.querySelectorAll('button.option')[+e.code.slice(-1)-1];if(btn&&!e.repeat)btn.click()}
 if(page!=='fight')return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','KeyS','KeyW','Space','KeyE','ShiftLeft','ShiftRight'].includes(e.code)){
  e.preventDefault();if(e.repeat)return;held[e.code]=1;
  if(e.code==='Space'||e.code==='KeyE')doAction('power');else if(e.code.startsWith('Shift'))doAction('dash')
 }
};
function init(){
 profile=readProfile();daylight.prepare(profile.run?.region??0);
 chosen=profile.last;decorate(document);applySettings();
 $('heritage').innerHTML=relic('crown')+'Legacy';
 $('sanctuary').innerHTML=relic('sanctuary')+'Sanctuary';$('journal').innerHTML=relic('book')+'Journal';
 $('gear').innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M8 0h4l1 3 2 1 3-1 2 4-3 2v2l3 2-2 4-3-1-2 1-1 3H8l-1-3-2-1-3 1-2-4 3-2V9L0 7l2-4 3 1 2-1zM10 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8"/></svg>';
 $('exportPreview').onclick=()=>downloadSave(exportProgress(profile));
 $('pause').innerHTML=ico('pause');$('pause').onclick=pause;
 const buttons={heritage:()=>showLegacy(home),missions:()=>showMissions(),begin:continueMenu,help:()=>rules(),sanctuary:()=>openVillage(),journal:()=>journal(),vault:()=>sanctuary(),gear:()=>settings(),sound:()=>{
  if(!profile.settings.sfx&&!profile.settings.music){profile.settings.sfx=true;profile.settings.music=true;profile.settings.muted=false}
  else profile.settings.muted=!silenced;
  applySettings();save()
 }};
 for(let k in buttons)$(k).onclick=()=>{unlockAudio();buttons[k]();cue('tap')};
 for(let j=0;j<48;j++){
  let e=document.createElement('i');let d=1+Math.floor(Math.random()*3);
  e.style.cssText='width:'+d+'px;height:'+d+'px;left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*6+'s;animation-duration:'+(4+Math.random()*6)+'s';
  $('sparks').appendChild(e)
 }
 resize();home();requestAnimationFrame(frame);
 if(!saveAvailable)notify('Storage unavailable. Progress is temporary.');
 offline()
}
async function offline(){
 const label=$('offline'),version='v3.0 Preview 9';label.textContent=version;
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
 try{
  let reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
  function ready(){
   if(reg.waiting&&reg.active){
    label.hidden=true;$('patch').hidden=false;
    $('patch').onclick=()=>{
     stash();save();
     navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
     if(reg.waiting)reg.waiting.postMessage('activate');else location.reload()
    };
    return
   }
   label.hidden=false;$('patch').hidden=true;
   if(reg.active)label.textContent='Offline ready · '+version
  }
  if(reg.installing)reg.installing.addEventListener('statechange',ready);
  navigator.serviceWorker.ready.then(ready);reg.addEventListener('updatefound',()=>{if(reg.installing)reg.installing.addEventListener('statechange',ready)})
 }catch(e){label.textContent=version}
}
init()
