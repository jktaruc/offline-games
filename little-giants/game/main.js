import {loadParramatta,THREE as T} from '../../shared/ronin-parramatta/index.js';
import {makeSister} from './sisters.js';
import {makeBird} from './bird.js';
import {groundGame} from './walk.js';
import {parkView} from './park.js';
import {fly,gates} from './flight.js';
const $=id=>document.getElementById(id),show=(id,visible=true)=>$(id).hidden=!visible;
const set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};
const key='ronin.littleGiants.picnic.v1.';
function read(k,d){try{return localStorage.getItem(key+k)??d}catch{return d}}
function save(k,v){try{localStorage.setItem(key+k,v)}catch{}}
let map,view,walk,flight,mode='home',paused=false,time=0,prev,tipUntil=0,muted=read('mute','0')==='1',playing=false;
let ctx,score=0,state,opening=false,ready=false;
const music=$('music'),keys=new Set(),joy={x:0,y:0,id:null};
const air=()=>mode==='flight';
function sound(){
 $('speakerIcon').setAttribute('href',muted?'#silent':'#speaker');$('audio').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off');
 if(!muted&&playing&&!document.hidden){
   music.volume=paused?.09:.27;music.play().catch(()=>{});
   try{ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{})}catch{}
 }else music.pause()
}
function sfx(start,end,dur,volume=.04,type='sine'){
 if(muted||!ctx)return;
 const oscillator=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime;
 oscillator.type=type;oscillator.frequency.setValueAtTime(start,at);oscillator.frequency.exponentialRampToValueAtTime(end,at+dur);
 gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.013);gain.gain.exponentialRampToValueAtTime(.0001,at+dur);
 oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start();oscillator.stop(at+dur+.02)
}
function clearInput(){keys.clear();joy.id=null;joy.x=joy.y=0;$('stick').style.transform='none'}
function dialog(tag,title,body,go,next,secondary,back,third,more){
 paused=true;clearInput();show('overlay');show('hud',false);sound();
 set('eyebrow',tag);set('heading',title);$('copy').innerHTML=body;
 for(const [id,label,fn] of [['ok',go,next],['secondary',secondary,back],['third',third,more]]){
    show(id,!!label);set(id,label||'');$(id).onclick=()=>{if($(id).hidden)return;show('overlay',false);paused=false;clearInput();prev=null;sound();fn?.()}
 }
 $('overlay').querySelector('article').scrollTop=0;
}
function hint(msg,duration=3){set('tip',msg);tipUntil=time+duration}
function placeUI(){
 show('home',mode==='home'||mode==='end');show('hud',!paused&&(mode==='walk'||air()));
 show('help',mode==='home');show('menu',mode==='walk'||air());show('rail',air());show('switch',!air());show('target',false);show('steer',false);
 $('moves').innerHTML=air()?'<span>A D</span> &nbsp; Steer':'<span>W A S D</span> &nbsp; Move';
}
function resume(){placeUI();sound()}
function home(){
 mode='home';opening=false;playing=false;flight.leave();walk.start();view.resize(false);placeUI();sound();show('startarea');show('title');
}
function intro(){
 playing=true;sound();
 dialog('Parramatta Park','A very small wish',
 '<p>“I wish we could fly with Pip!”</p><p>One dandelion puff later, Mia and Ella were smaller than a biscuit.</p><p>Find the cockatoo’s three golden feathers and ride with him over Parramatta.</p>', 'Let’s go!',newGame,'Back',home)
}
function newGame(){
 opening=false;mode='walk';time=0;flight.leave();walk.start();view.resolution(false);placeUI();sound();hint('Follow the golden feathers. Jump to reach the high one.',5);
}
function launch(){
 mode='flight';score=0;state=null;flight.begin();view.resolution(true);placeUI();
 hint('Line up the white dot with each gold ring.',5.5);
 flightUI(flight.update(.001,time,0));sound();opening=false;
}
function pause(){
 if(paused||opening||mode==='home'||mode==='end')return;
 dialog(air()?'Over Parramatta':'Parramatta Park','Take a breather',
 air()?'<p>Steer Pip left and right with the stick or <b>A / D</b>. Pip follows the river route and handles altitude. Use <b>Boost</b> or Space for a burst of speed.</p>':
 '<p>Move with the stick, <b>WASD</b> or arrow keys. Jump or interact with the gold button or <b>Space</b>.</p><p>Switch sisters with <b>Q</b>. Mia moves big objects. Ella talks to animals.</p>',
 'Resume',resume,air()?'Retry flight':'Restart adventure',air()?launch:newGame,'Title screen',home)
}
function finish(){
 const best=Math.max(Number(read('best','0'))||0,score);save('best',best);mode='end';flight.leave();walk.start();view.resize(false);placeUI();show('startarea',false);show('title',false);
 dialog('Above Parramatta','Wish granted!',
 '<p>“We flew higher than the trees!” Mia said.</p><p>“Next time,” Ella grinned, “let’s wish for bigger biscuits.”</p><div class="tally">'+score+' / '+gates.length+' rings</div><div>3 feathers found &nbsp;·&nbsp; Best flight '+best+'</div>',
 'Fly again',launch,'Play from the start',newGame,'Title screen',home)
}
function events(name,value){
 switch(name){
   case 'jump':sfx(240,615,.26,.035);break;
   case 'collect':sfx(760,1730,.39,.069);hint(['','One down, two to go!','Just one more feather!','All three! Find the red button by the puddle.'][value],2.65);break;
   case 'swap':sfx(720,330,.21);hint(value?'Ella can talk to animals.':'Mia can move heavy things.',2.25);break;
   case 'push':sfx(122,78,.47,.055,'triangle');hint('Mia gives the stick a push.');break;
   case 'opened':hint('Keep to the middle of the stick.');break;
   case 'splash':sfx(530,59,.49,.067,'triangle');hint('Splash! Try the bridge again.',2);break;
   case 'lift':sfx(450,1050,.55);hint('“Going up?” asks Dot.',3.4);break;
   case 'arrived':hint('“Pip! We found your feathers!”',2.6);break;
   case 'pip':sfx(470,900,.42,.038,'triangle');hint('“Hop on!”');break;
   case 'fly':
    opening=true;clearInput();
    dialog('The cockatoo express','Ready to fly?',
       '<p>Pip will follow the river past CommBank Stadium to Powerhouse Parramatta.</p><p>Steer <b>left and right</b> to catch the 12 golden rings. Boost for a burst of speed.</p>','Take off',launch);break;
   case 'boost':sfx(80,470,.59,.055,'triangle');break;
   case 'hit':sfx(870,1960,.47,.066);score=value;hint('Ring '+score+'!',.77);break;
   case 'miss':hint('Missed one. Aim for the next!',.96);break;
   case 'finish':score=value;finish();break
 }
}
function setAction(label,ico){
 set('label',label);const el=$('doIcon');if(el.getAttribute('href')!=='#'+ico)el.setAttribute('href','#'+ico)
}
function marker(nx,ny,visible){
 show('target',visible);
 if(!visible)return;
 const x=(1+nx)*innerWidth*.5,y=(1-ny)*innerHeight*.5;
 const minTop=$('quest').getBoundingClientRect().bottom+44;
 const el=$('target');el.style.left=Math.max(29,Math.min(innerWidth-29,x))+'px';el.style.top=Math.max(minTop,Math.min(innerHeight-112,y))+'px';
 el.style.rotate=(x<19?'-90':x>innerWidth-19?'90':y<minTop-16?'180':'0')+'deg'
}
function walkUI(){
 const a=walk.describe();state=a;set('tag',a.tag);set('task',a.goal);setAction(a.label,a.icon);
 set('switchLabel',a.who?'Mia':'Ella');
 show('controls',!['ride','turn','call'].includes(a.stage));
 if(a.target&&a.stage!=='turn'&&a.stage!=='call'){
   const v=new T.Vector3(a.target.x,a.target.y+.53,-a.target.s).project(view.camera);
   if(v.z>1){v.x=(a.target.x-walk.position().x)*.38;v.y=-1}
   marker(v.x,v.y,!a.near);
 }else show('target',false)
}
function flightUI(a){
 if(!a||!air())return;
 state=a;show('controls');set('tag',a.where);set('task',a.score+' / '+gates.length+' rings');
 $('travel').style.width=(100*a.progress)+'%';setAction(a.wait>0?Math.ceil(a.wait)+'s':'Boost','boost');
 if(a.next&&a.dist>1){
   const d=a.next.n-a.n;
   const help=Math.abs(d)>5.85;
   show('steer');
   $('gate').style.left=(50+a.next.n*2.44)+'%';
   $('you').style.left=(50+a.n*2.44)+'%';
   $('steer').classList.toggle('aligned',!help);
   set('turn',help?(d>0?'Right ➜':'← Left'):'On course');
 }else show('steer',false)
}
function loop(now){
 requestAnimationFrame(loop);
 if(!ready||document.hidden)return;
 const delta=prev?(now-prev)/1000:.016;prev=now;
 if(delta<=0)return;
 const dt=Math.min(.09,delta);
 if(paused&&mode!=='home'&&mode!=='end')return;
 view.adapt(delta,air());
 time+=dt;
 if(time>tipUntil&&$('tip').textContent)set('tip','');
 const k=(...codes)=>codes.some(code=>keys.has(code))?1:0;
 let x=k('ArrowRight','KeyD')-k('ArrowLeft','KeyA')+joy.x,y=k('ArrowUp','KeyW')-k('ArrowDown','KeyS')-joy.y;
 const amount=Math.max(1,Math.hypot(x,y));x/=amount;y/=amount;
 if(mode==='home'||mode==='end')walk.home(dt,time,mode==='end');
 if(mode==='walk'){walk.tick(dt,time,x,y);if(!paused)walkUI()}
 else if(air())flightUI(flight.update(dt,time,x));
 if(air())map.render(dt);else map.renderer.render(view.scene,view.camera)
}
function act(){if(paused||!ready||opening)return;if(air())flight.dash();if(mode==='walk')walk.act()}
function bind(){
 $('start').onclick=intro;
 $('audio').onclick=()=>{muted=!muted;save('mute',muted?'1':'0');if(!muted)playing=true;sound()};
 $('menu').onclick=pause;
 $('help').onclick=()=>dialog('Ronin Lab  •  Little Giants','How to play',
  '<p>Move with the stick, <b>WASD</b> or arrows. Tap the gold button or press <b>Space</b> to jump and interact. Switch with <b>Q</b>.</p><p>Mia moves objects. Ella talks to animals. Your sister follows you.</p><small>Made with Ronin Parramatta and Three.js.<br>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL). Elevation and hydrography © State of NSW (Spatial Services), CC BY 4.0. Model features are approximate.</small>',
  'Got it',resume, read('best','')!==''?'Replay flight':'',()=>{playing=true;launch()});
 $('action').onpointerdown=e=>{e.preventDefault();act()};
 $('switch').onpointerdown=e=>{e.preventDefault();if(!paused&&mode==='walk')walk.swap()};
 const touch=$('thumb');
 function drag(e){
   if(e.pointerId!==joy.id)return;
   const b=touch.getBoundingClientRect();let x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2;
   const r=b.width*.34,k=Math.max(1,Math.hypot(x,y)/r);x/=k;y/=k;
   joy.x=Math.min(1,Math.max(-1,x/r*1.12));joy.y=Math.min(1,Math.max(-1,y/r*1.12));
   if(Math.abs(joy.x)<.16)joy.x=0;if(Math.abs(joy.y)<.16)joy.y=0;
   $('stick').style.transform='translate('+x+'px,'+y+'px)'
 }
 const release=e=>{if(e.pointerId===joy.id)clearInput()};
 window.RoninMobileInput.bindPointers(touch,{
   down(e){if(paused||joy.id!==null)return false;joy.id=e.pointerId;drag(e)},
   move:drag,up:release,cancel:release
 });
 document.addEventListener('ronin:input-reset',clearInput);
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  if((paused||mode==='home')&&e.target.closest?.('a,button')&&['Enter','Space'].includes(e.code))return;
  if(!paused&&mode!=='home'&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'].includes(e.code))e.preventDefault();
  if(!ready||e.repeat)return;
  if(e.code==='Escape'){if(paused&&$('ok').textContent==='Resume')$('ok').click();else pause();return}
  if(paused){if(e.code==='Enter')$('ok').click();return}
  if(mode==='home'&&['Enter','Space'].includes(e.code))return intro();
  keys.add(e.code);
  if(e.code==='KeyQ'&&mode==='walk')walk.swap();
  if(['Space','KeyE'].includes(e.code))act()
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',()=>{clearInput();if(ready)pause()});
 document.addEventListener('visibilitychange',()=>{clearInput();if(document.hidden&&ready)pause();sound()});
 window.addEventListener('resize',()=>{if(ready){view.resize(air());if(paused){if(air())map.render(0);else map.renderer.render(view.scene,view.camera)}}});

 sound()
}
async function init(){
 $('reload').onclick=()=>location.reload();bind();
 const status=s=>set('status',s);
 map=await loadParramatta({canvas:$('view'),base:'../parramatta-park-v3/',time:new Date('2026-12-15T06:00:00Z'),preset:'low',
   onContextLost(){ready=false;clearInput();music.pause();show('loading');status('Graphics paused. Your browser is restoring the park.');show('reload')},
   onContextRestored(){location.reload()},
   ui:{status:s=>status(s.includes('Building')?'Planting the daisies…':'Opening Parramatta Park…'),progress:f=>$('bar').style.width=(7+Math.min(1,f)*76)+'%'}
 });
 status('Waking up Pip…');$('bar').style.width='90%';
 view=parkView(map);
 const kids=[makeSister(0),makeSister(1)],bird=makeBird();
 walk=groundGame(view,bird,kids,events);flight=fly(map,bird,kids,events);
 walk.home(.016,0);map.renderer.render(view.scene,view.camera);
 $('bar').style.width='100%';await document.fonts.ready;
 ready=true;placeUI();show('loading',false);$('start').disabled=false;
 requestAnimationFrame(loop);
 if('serviceWorker' in navigator){
   navigator.serviceWorker.register('./sw.js').then(async reg=>{
     const local=new URL('./',location.href).href;
     if(reg.scope!==local)return;
     await navigator.serviceWorker.ready;
     if(reg.active&&reg.active.state==='activated'){
       set('offline','✓ Saved!');show('offline');
     }else{
       reg.active?.addEventListener('statechange',()=>{if(reg.active?.state==='activated'){set('offline','✓ Saved!');show('offline')}});
     }
   }).catch(()=>{set('offline','Online only');show('offline')});
 }
 if(new URLSearchParams(location.search).get('qa')==='1')window.qa={map,view,walk,flight,get state(){return state},get mode(){return mode},get score(){return score},get paused(){return paused},launch,newGame,loop}
}
init().catch(e=>{console.error(e);set('status',/WebGL|context/i.test(e.message)?'Please open this game in a browser with WebGL 2 enabled.':e.message);show('reload')})
