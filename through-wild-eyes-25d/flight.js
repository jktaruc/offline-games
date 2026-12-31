import {createScene} from './scene.js';
import {sound} from './sound.js';
const $=id=>document.getElementById(id), key='twe-river-flight-v1';
const inputs=window.RoninMobileInput;
const hold=new Set();
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ease=t=>t*t*(3-2*t);
const names={cockatoo:'Cockatoo',fox:'Flying fox'};
const path=[[0,.49],[2.3,.48],[6.5,.334],[13,.595],[20,.371],[26.7,.684],[34,.433],[40.9,.286],[44.6,.49]];
const scoreKey=()=>game.species+(game.assisted?'Guide':'Solo');
const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}};
const saved=read();
let scene, previous=0, seen=0, lastInfo='', muted=!saved.audio;
const game={species:saved.species==='fox'?'fox':'cockatoo',phase:'menu',time:0,sceneTime:0,
  duration:48,held:0,food:0,y:.49,v:0,tilt:0,auto:false,assisted:false,hit:-5,vision:false};
const night=()=>game.species==='fox';
const best=()=>Number(saved[scoreKey()])||0;
function persist(){
  try{localStorage.setItem(key,JSON.stringify(saved));}catch{}
}
function clearHold(){hold.clear();game.held=0;$('flap').classList.remove('held');}
function reset(){inputs.active.release('river');clearHold();}
function message(text){
  if(lastInfo!==text){$('message').textContent=text;lastInfo=text;}
}
function toggles(){
  $('hands').setAttribute('aria-pressed',String(game.auto));
  $('hands').querySelector('span').textContent=game.auto?'Take over':'Guide';
  $('flap').querySelector('span').textContent=game.auto?'Fly':'Flap';
  $('vision').setAttribute('aria-pressed',String(game.vision));
  $('vision').lastChild.textContent=night()?'Scent':'Vision';
  $('audio').setAttribute('aria-pressed',String(!muted));
  $('audio').querySelector('use').setAttribute('href',muted?'#mute':'#volume');
}
function choose(species,gesture=true){
  game.species=species;
  saved.species=species;
  for(const id of Object.keys(names))$(id).setAttribute('aria-pressed',String(species===id));
  if(gesture){sound.set(!muted,night());persist();}
  toggles();
}
function screen(phase){
  reset();
  game.phase=phase;
  $('menu').hidden=phase!=='menu';
  $('hud').hidden=phase!=='play';
  $('audio').hidden=phase!=='play'&&phase!=='menu';
  $('card').hidden=phase!=='paused'&&phase!=='done';
  document.body.classList.toggle('playing',phase!=='menu');
  if(phase==='paused'||phase==='done'){
    const done=phase==='done';
    $('resume').hidden=done;$('switch').hidden=!done;
    $('compare').hidden=!done;
    $('chapter').textContent=names[game.species]+' · '+(done?(game.assisted?'Guided':'Solo'):'River flight');
    $('heading').textContent=done?(night()?'Back at camp':'Back at the roost'):'Flight paused';
    $('score').textContent=game.food+' of 6 '+(night()?'blossoms':'seed clusters');
    $('detail').textContent=done?(game.food===6?'A perfect flight with your '+(night()?'colony.':'flock.'):'Your best on this route is '+best()+' of 6.')+' Try the same river '+(night()?'at first light.':'at nightfall.'):'Hold the screen or Space to climb. Release to glide through the glowing '+(night()?'blossoms.':'seeds.');
    $('switch').textContent='Fly as the '+(night()?'cockatoo':'flying fox');
    $('again').textContent=game.assisted?'Fly solo':'Try again';
    $('card').scrollTop=0;
    sound.stop();
  }else sound.set(!muted,night());
  previous=0;
}
function start(auto){
  Object.assign(game,{time:0,held:0,y:.49,v:0,auto,assisted:auto,tilt:0,food:0,hit:-5,
    targets:path.slice(2,-1).map(([at,y])=>({at,y,passed:false})),vision:!!saved[game.species+'Vision'],
    miss:-5,called:false});
  $('goal').textContent=night()?'Blossoms':'Seeds';
  $('count').textContent='0 / 6';$('distance').style.transform='scaleX(0)';
  toggles();message('');screen('play');sound.call();
}
function finish(){
  saved[scoreKey()]=Math.max(best(),game.food);
  saved.species=game.species;persist();
  screen('done');
}
function handoff(auto){
  clearHold();game.auto=auto;
  if(auto)game.assisted=true;
  toggles();
}
function pause(){if(game.phase==='play')screen('paused');}
function press(id){
  if(game.phase!=='play')return false;
  if(game.auto)handoff(false);
  hold.add(id);game.held=hold.size;
  $('flap').classList.add('held');
}
function lift(id){
  hold.delete(id);game.held=hold.size;
  $('flap').classList.toggle('held',hold.size>0);
}
function bind(){
  for(const id of ['world','flap']){
    inputs.bindPointers($(id),{down:e=>press(e.pointerId),up:e=>lift(e.pointerId),cancel:e=>lift(e.pointerId)});
  }
  inputs.onReset(clearHold);
  for(const id of Object.keys(names))$(id).onclick=()=>choose(id);
  $('play').onclick=()=>start(false);
  $('guide').onclick=()=>start(true);
  $('pause').onclick=pause;
  $('resume').onclick=()=>screen('play');
  $('home').onclick=()=>screen('menu');
  $('switch').onclick=()=>{choose(night()?'cockatoo':'fox');start(game.assisted);};
  $('again').onclick=()=>start(false);
  $('hands').onclick=()=>handoff(!game.auto);
  $('vision').onclick=()=>{
    game.vision=!game.vision;saved[game.species+'Vision']=game.vision;
    persist();toggles();
  };
  $('audio').onclick=()=>{
    muted=!muted;saved.audio=!muted;persist();
    sound.set(!muted,night());toggles();
  };
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape'){if(game.phase==='paused')screen('play');else pause();return;}
    if(game.phase!=='play'||!['Space','ArrowUp','KeyW'].includes(e.code))return;
    e.preventDefault();if(!e.repeat)press(e.code);
  });
  window.addEventListener('keyup',e=>lift(e.code));
  window.addEventListener('resize',()=>{clearHold();scene.resize();scene.render(game);});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pause();sound.stop();}
    previous=0;
  });
}
function pilot(time){
  for(let i=1;i<path.length;i++){
    const [t,y]=path[i],[pt,py]=path[i-1];
    if(time<=t)return py+(y-py)*ease((time-pt)/(t-pt));
  }
  return .49;
}
function instruction(){
  const n=night(),t=game.time;
  if(t>44.2)return n?'Landing at the colony':'Landing with the flock';
  if(t-game.hit<1.06)return (n?'Nectar found':'Seeds found')+'  ·  '+game.food+' / 6';
  if(t-game.miss<1.05)return 'Missed it · Follow the next glow';
  if(!game.auto){
    if(t<4.2)return 'Hold to climb · Release to glide';
    const v=game.targets.find(target=>!target.passed);
    if(v&&v.at-t<3.8 && v.at-t>.34){
      if(game.y>v.y+.078)return 'Hold to climb ↑';
      if(game.y<v.y-.078)return 'Release to glide ↓';
      if(game.vision)return 'On course';
    }
    return '';
  }
  if(t<4.4)return n?'Three flying foxes leave camp':'A flock of three takes wing';
  if(t<10.7)return n?'Follow the scent to flowering gums':'Look for seed clusters among the gums';
  if(t<16.9)return n?'Watch the wings fold on each upstroke':'Watch the outer feathers fan apart';
  if(t<23.4)return 'Over the river · Flying together';
  if(t<30.8)return n?'A low pass above the water':'Gliding close to the river';
  if(t<37.7)return n?'Blossom to blossom, pollen travels':'The flock rises above the riverbank';
  return n?'Follow the colony home':'Follow the flock to the roost';
}
function step(dt){
  const g=game;
  g.time=Math.min(g.duration,g.time+dt);
  if(g.time>=1){
    // Exponential drag keeps thumb control consistent at 30 and 60 fps.
    const guided=g.auto || g.time>44;
    const desired=guided ? clamp((pilot(g.time+.27)-g.y)*4,-.27,.27)
      : g.held ? (night()?-.252:-.28) : (night()?.168:.188);
    g.v+=(desired-g.v)*(1-Math.exp(-dt*(guided?6.8:5.9)));
    g.y=clamp(g.y+g.v*dt,.233,.718);
    if((g.y<=.233 && g.v<0)||(g.y>=.718 && g.v>0))g.v=0;
    g.tilt+=(g.v*.81-g.tilt)*(1-Math.exp(-dt*6));
  }
  for(const target of g.targets){
    if(target.passed||g.time<target.at)continue;
    target.passed=true;
    if(Math.abs(target.y-g.y)<=.084){
      g.hit=g.time;g.food++;$('count').textContent=g.food+' / 6';sound.find();
    }else g.miss=g.time;
  }
  if(!g.called&&g.time>=43){sound.call();g.called=true;}
  if(g.time>=g.duration)finish();
}
function frame(ms){
  const elapsed=previous?clamp((ms-previous)/1000,0,.14):0;previous=ms;
  const playing=game.phase==='play',moving=playing||game.phase==='menu';
  if(moving&&!document.hidden){
    game.sceneTime+=elapsed;
    if(playing){
      let dt=elapsed;
      while(dt>0){const part=Math.min(dt,1/60);step(part);dt-=part;}
      message(instruction());$('distance').style.transform='scaleX('+(game.time/game.duration)+')';
    }
    if(ms-seen>=(scene.low||!playing?31:14)||game.phase==='done'){
      seen=ms;scene.render(game);
    }
  }
  requestAnimationFrame(frame);
}
createScene($('world')).then(s=>{
  scene=s;choose(game.species,false);bind();scene.render(game);
  $('loading').hidden=true;$('ui').hidden=false;
  window.river={get:()=>({phase:game.phase,species:game.species,auto:game.auto,progress:game.time/game.duration,
      food:game.food,held:game.held,best:best(),altitude:game.y,climb:game.v,vision:game.vision,assisted:game.assisted,low:scene.low})};
  requestAnimationFrame(frame);
}).catch(err=>{console.error(err);$('loading').textContent='Could not open the river. Reconnect and reload.';});
if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
