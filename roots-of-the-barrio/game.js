'use strict';
const $=id=>document.getElementById(id), cvs=$('world'), ctx=cvs.getContext('2d');
const detail=$('detail');
const atlas=$('atlas'),ground=$('ground');
const W=1088,H=800, STORE='ronin-roots-barrio-save-v1', VERSION=1;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const crops={pechay:{name:'Pechay',days:1,price:22,cost:8},talong:{name:'Talong',days:2,price:38,cost:13},kamatis:{name:'Kamatis',days:2,price:34,cost:12},sili:{name:'Sili',days:2,price:31,cost:10},sitaw:{name:'Sitaw',days:1,price:24,cost:9},kalabasa:{name:'Kalabasa',days:3,price:60,cost:20}};
const items={...wares,...Object.fromEntries(Object.entries(crops).map(([k,v])=>[k,{name:v.name}])),bamboo:{name:'Bamboo'},fish:{name:'Tilapia'},meal:{name:'Sinigang'},shell:{name:'River shell'},mango:{name:'Mango'},flower:{name:'Sampaguita'},charm:{name:'Diwata charm'},...Object.fromEntries(Object.entries(crops).map(([k,v])=>['seed_'+k,{name:v.name+' seeds'}]))};
const tools=[['hand','Hand'],['hoe','Hoe'],['water','Water'],['seed','Seeds'],['rod','Rod']];
// iPadOS Safari added Object.hasOwn after the shared pointer API.
const owns=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
// Production target: Safari 15 / iOS 15. The same unbundled Canvas 2D
// scripts ship everywhere, with one CSS-sized bitmap even on Retina.
const EFFECTS='ronin-roots-barrio-effects-v1';
let lowEffects=navigator.hardwareConcurrency<=2||navigator.deviceMemory<=2||
 (navigator.maxTouchPoints>0&&Math.max(window.screen.width,window.screen.height)<=1024);
try{
 $('game').classList.toggle('big-text',localStorage.getItem(STORE+'-text')==='large');
 const pref=localStorage.getItem(EFFECTS);
 if(pref==='low'||pref==='standard')lowEffects=pref==='low';
}catch{/* Gameplay remains available when preferences are blocked. */}
$('game').classList.toggle('low-effects',lowEffects);
const canCarry=k=>typeof k==='string'&&(owns(FRAMES,'load_'+k)||owns(DETAILS,'load_'+k));
let blank=()=>({version:VERSION,day:1,time:420,coins:150,energy:100,x:326,y:328,tool:'hand',inv:{seed_pechay:4,seed_sitaw:2},plots:Array.from({length:9},(_,i)=>i<2?{crop:'pechay',growth:1,watered:false,tilled:true}:i===2?{crop:'sitaw',growth:0,watered:false,tilled:true}:{crop:null,growth:0,watered:false,tilled:i<6}),trust:{},talked:{},gifts:{},gathered:{},harvested:0,metLola:false,bridge:false,spirit:false,fishCaught:0,cooked:0,donations:0,projects:0,weather:'sun'});
// Preserve the v1 key and fill missing fields without rewriting a loaded save.
function migrate(data){
 const defaults=blank();
 if(data?.version!==VERSION||!Array.isArray(data.plots)||!validFarm(data.farm,data.day)||data.plots.length!==(data.farm?.beds?12:9))return null;
 if(data.beaLight!==undefined&&typeof data.beaLight!=='boolean')return null;
 if(data.seedDay!==undefined&&(!Number.isSafeInteger(data.seedDay)||data.seedDay<1||data.seedDay>data.day))return null;
 if(data.parcelDay!==undefined&&(!Number.isSafeInteger(data.parcelDay)||data.parcelDay<1||data.parcelDay>data.day))return null;
 if(data.lugaw!==undefined){
  const order=data.lugaw;
  if(!Number.isSafeInteger(order?.day)||order.day<1||order.day>data.day||
     !['garlic','onion'].includes(order.topping))return null;
 }
 if(!validBayan(data.bayan)||!validFavours(data.favours))return null;
 if(data.drain!==undefined&&(!Number.isSafeInteger(data.drain)||data.drain<1||data.drain>data.day))return null;
 if(data.binding!==undefined){
  const tie=data.binding;
  if(!Number.isSafeInteger(tie?.day)||tie.day<1||tie.day>data.day||
     !['blue','red'].includes(tie.cord))return null;
 }
 const state={...defaults,...data};
 for(const key of Object.keys(defaults)){
  const value=state[key];
  if(typeof value!==typeof defaults[key]||value===null)return null;
  if(typeof value==='number'&&(!Number.isFinite(value)||value<0))return null;
  if(key!=='plots'&&Array.isArray(value))return null;
 }
 if(!tools.some(([id])=>id===state.tool))return null;
 if(state.x>W||state.y>H||state.day<1||state.energy>100)return null;
 for(const group of [state.trust,state.gifts,state.talked]){
  if(Object.values(group).some(n=>!Number.isSafeInteger(n)||n<0))return null;
 }
 if(Object.entries(state.inv).some(([k,v])=>!owns(items,k)||!Number.isSafeInteger(v)||v<0))return null;
 for(const p of state.plots){
  if(!p||typeof p!=='object'||Array.isArray(p)||p.crop!=null&&(typeof p.crop!=='string'||!owns(crops,p.crop)))return null;
  if(['tilled','watered'].some(key=>key in p&&typeof p[key]!=='boolean'))return null;
  if(p.extra!==undefined&&typeof p.extra!=='boolean')return null;
  if(p.growth!==undefined&&(!Number.isSafeInteger(p.growth)||p.growth<0))return null;
 }
 // Optional v1 item reference. Never manufacture inventory to restore a pose.
 if(!canCarry(state.carried)||!state.inv[state.carried])delete state.carried;
 state.plots=state.plots.map(p=>({crop:null,growth:0,watered:false,tilled:false,...p}));
 return state;
}
const writeError='Storage is full or blocked.';
const staleSave='Another tab saved this game. Open the latest save from the menu.';
let saveWarning='',protectedSave=null,loadedSave=null;
function load(){
 let raw;
 try{raw=localStorage.getItem(STORE)}catch{saveWarning='Storage unavailable.';return blank()}
 loadedSave=raw;
 if(raw==null)return blank();
 let data;
 try{data=JSON.parse(raw)}catch{/* keep original bytes */}
 const state=migrate(data);
 if(!state){
  protectedSave=raw;
  saveWarning='This save is damaged or from a different version. It has been kept intact.';
  return blank();
 }
 // Preserve one known-good pre-Homecoming save before new inventory
 // types and garden rows can make a rollback incompatible.
 if(!data.farm&&!data.favours&&!data.bayan&&!data.drain){
  try{if(!localStorage.getItem(STORE+'-before-homecoming'))localStorage.setItem(STORE+'-before-homecoming',raw)}
  catch{/* save() reports storage failures without erasing the current slot */}
 }
 if(Object.keys(state).length!==Object.keys(data).length||state.plots.some((p,i)=>Object.keys(p).length!==Object.keys(data.plots[i]).length)){
  try{localStorage.setItem(STORE+'-before-defaults',raw)}
  catch{saveWarning='Could not back up the old save.';protectedSave=raw}
 }
 return state;
}
let applyingUpdate=false,updateRegistration=null;
let s=load(), player={x:s.x,y:s.y,dir:0,walk:false}, selected=s.tool, uiOpen=false, path=[], pending=null, keys={}, joy={x:0,y:0}, last=performance.now(), elapsed=0, camera={x:0,y:0}, zoom=2, vw=0,vh=0, toastTimer, questCollapsed=false, lastAutosave=0, pulse=0;
air.rain=s.weather==='rain'?1:0;
resetBank();
resetLola();
const houses=[
{id:'home',x:278,y:242,w:106,h:73,theme:'nipa',name:'Your home',desc:'Rest & cook',door:{x:278,y:284}},
{id:'shop',x:524,y:233,w:110,h:74,theme:'shop',name:'Cora’s sari-sari',desc:'Buy & sell',door:{x:524,y:276}},
{id:'eatery',x:659,y:233,w:106,h:74,theme:'eat',name:'Kusina ni Lila',desc:'Home cooking',door:{x:659,y:276}},
{id:'hall',x:559,y:492,w:129,h:78,theme:'hall',name:'Barangay hall',desc:'Bayanihan',door:{x:559,y:536}},
{id:'cottage',x:139,y:215,w:91,h:63,theme:'nipa2',name:'Nestor’s home',desc:'',door:{x:139,y:250}},
{id:'school',x:659,y:515,w:80,h:60,theme:'nipa2',name:'Learning hut',desc:'',door:{x:659,y:550}}
];
const npcs=[
{id:'lola',name:'Lola Ising',job:'Your grandmother’s friend',x:372,y:326,shirt:'#a76582',skin:'#cd9169',hair:'#c9c7aa',dialog:['Anak! You’re finally home. Your lola planted those first pechay. Harvest two and the garden is yours.','A village grows when we grow together. Mang Nestor can help put the old river bridge back.','Your lola believed the balete tree could hear our kindness. It seems she was right.']},
{id:'nestor',name:'Mang Nestor',job:'Carpenter',x:589,y:386,shirt:'#c4a15b',skin:'#ba8056',hair:'#4b3f2e',dialog:['Kumusta! The bamboo near the trail is ready to cut. Gather three for our bridge.','Hear that? Footsteps on the bridge. I missed that sound.','Before we start, pick the two pechay or help Lola remember her watering song.','I’ve cut the pegs. You’ve brought the bamboo. Shall we put the bridge back together?']},
{id:'cora',name:'Aling Cora',job:'Storekeeper',x:495,y:285,shirt:'#c86c50',skin:'#dca47a',hair:'#3b302c',dialog:['Welcome back! The sari-sari store has seeds and snacks. Yours is a good garden.','Fresh vegetables always sell well here.']},
{id:'lila',name:'Ate Lila',job:'Cook',x:690,y:286,shirt:'#e1bc72',skin:'#b77750',hair:'#3c3030',dialog:['Nothing welcomes a tired neighbour like warm sinigang. Fish and pechay make a lovely bowl.','Food tastes better when it’s shared.']},
{id:'jun',name:'Jun',job:'Fisherman',x:720,y:459,shirt:'#507e96',skin:'#c98e5e',hair:'#343b35',dialog:['Here, take the jetty. I’ll cast upstream. Tap Cast, then tap Reel when the gold marker enters the green band.','Nice tilapia! Save a pechay for that one. Lila makes a sinigang that’ll bring the whole lane to her window.','I’m checking my knots. You can still fish by the jetty. Tap Cast, then Reel when the marker enters the green band.','Tuloy ka! There’s room under the roof. Hear that tapping? Rain on the bamboo. Come on, I’ll show you the quiet water by the jetty.']},
{id:'mika',name:'Mika',job:'Gardener',x:420,y:513,shirt:'#ddd483',skin:'#d69a73',hair:'#6a4532',dialog:['I thought I’d drawn the same sitaw twice. Look closer. A new tendril! Want to see my notes?','I saved you a place in my notebook. Let’s see what’s growing in your garden.','I keep the pages tucked under my apron when it rains. Here, have a look.','One more page and then I’ll put the pencil away. I always say that.']},
{id:'tomas',name:'Tomas',job:'Barangay captain',x:556,y:551,shirt:'#e9e0bd',skin:'#c18e6c',hair:'#484841',dialog:['My first parol had one point longer than the rest. Lola called it a shooting star. Help me tie a lantern for the hall?','Your bamboo is up there in the frame. See the point on the left? That’s our knot.','The paper’s on. One more strip of bamboo for the tails, then we can hang the lanterns.','Even the children who made these stars stop to look up. Come back at six and you’ll see why.','See the stars over the door? We used to count our steps home in the dark. Now we count lanterns.']},
{id:'bea',name:'Bea',job:'Curious student',x:691,y:565,shirt:'#9098bc',skin:'#d5a073',hair:'#45342c',dialog:['I made a spyglass out of two paper tubes. Last night I saw a light beside the balete. Come look!','That light between the roots is back every evening at six. I checked. Twice.','You met her? Wait until I tell Lola. Maybe the forest remembers the things we forget.']}
];
const plots=Array.from({length:9},(_,i)=>({id:'plot'+i,type:'plot',index:i,x:240+(i%3)*32,y:385+Math.floor(i/3)*32,name:'Garden plot'}));
syncBeds();
const bamboos=[{x:106,y:356},{x:139,y:396},{x:165,y:459},{x:457,y:651},{x:495,y:670}].map((a,i)=>({...a,id:'bamboo'+i,type:'bamboo',name:'Bamboo'}));
const forages=[{x:392,y:401,item:'mango',name:'Fallen mango'},{x:187,y:298,item:'flower',name:'Sampaguita'},{x:706,y:611,item:'shell',name:'River shell'},{x:374,y:599,item:'flower',name:'Sampaguita'},{x:866,y:464,item:'mango',name:'Fallen mango'}].map((a,i)=>({...a,id:'forage'+i,type:'forage'}));
const specials=[{id:'bridge',type:'bridge',x:746,y:328,name:'Old river bridge'},{id:'fish',type:'fish',x:734,y:488,name:'River fishing spot'},{id:'tree',type:'tree',x:943,y:327,name:'Ancient balete'},{id:'well',type:'well',x:445,y:290,name:'Village well'}];
const treeProps=[{x:70,y:224,type:'palm'},{x:76,y:480,type:'mango'},{x:194,y:175,type:'palm'},{x:375,y:212,type:'mango'},{x:437,y:164,type:'palm'},{x:728,y:180,type:'palm'},{x:401,y:421,type:'mango'},{x:202,y:546,type:'palm'},{x:330,y:586,type:'mango'},{x:100,y:625,type:'palm'},{x:171,y:696,type:'mango'},{x:393,y:729,type:'palm'},{x:666,y:703,type:'palm'},{x:713,y:664,type:'mango'},{x:842,y:217,type:'palm'},{x:887,y:172,type:'mango'},{x:1021,y:215,type:'palm'},{x:1012,y:418,type:'mango'},{x:874,y:527,type:'palm'},{x:947,y:596,type:'mango'},{x:1024,y:630,type:'palm'},{x:848,y:693,type:'mango'},{x:949,y:715,type:'palm'},{x:856,y:367,type:'mango'},{x:1040,y:313,type:'palm'},{x:60,y:699,type:'mango'},{x:339,y:142,type:'palm'},{x:610,y:145,type:'mango'}];
function inRiver(x,y){return x>760+Math.sin(y*.015)*12&&x<824+Math.sin(y*.015)*12}
function holdStaleSave(){
 if(saveWarning===staleSave)return;
 saveWarning=staleSave;
 $('menuBtn').classList.add('save-paused');
 notify('Saving paused. '+staleSave);
}
// A background tab can wake long after another tab has written the slot.
// Also check at write time because storage events can arrive after pagehide.
window.addEventListener('storage',event=>{
 if(event.key!==STORE||event.newValue===null||protectedSave!==null)return;
 if(event.newValue!==loadedSave){
  try{if(localStorage.getItem(STORE)===event.newValue)holdStaleSave()}catch{/* save() reports blocked storage */}
 }
});
function save(skipUnchanged=false){
 if(saveWarning&&saveWarning!==writeError)return false;
 s.x=player.x;s.y=player.y;s.tool=selected;
 try{
  const current=localStorage.getItem(STORE),next=JSON.stringify(s);
  if(current!==loadedSave&&current!==next&&current!==null){
   holdStaleSave();return false;
  }
  if(!skipUnchanged||current!==next)localStorage.setItem(STORE,next);
  loadedSave=next;
  if(saveWarning)$('menuBtn').classList.remove('save-paused');
  saveWarning='';
  return true;
 }
 catch{
  if(!saveWarning)notify('Saving paused. Free up storage before leaving the game.');
  saveWarning=writeError;
  $('menuBtn').classList.add('save-paused');
  return false;
 }
}
const amt=k=>s.inv[k]||0;
function add(k,n=1){
 s.inv[k]=amt(k)+n;
 if(s.inv[k]<=0){
  delete s.inv[k];
  if(s.carried===k)delete s.carried;
 }
}
function pickUp(k){
 add(k);
 if(canCarry(k))s.carried=k;
}
function tick(min=12,energy=0){if(s.energy<energy){notify('Too tired. Rest at your home or eat a meal.');return false}s.energy-=energy;s.time=Math.min(1350,s.time+min);updateHUD();save();return true}
function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
// Two weeks per season. Only sleep sets the weather for the new day.
function season(day){return (day-1)%28<14?'Amihan':'Habagat'}
function forecast(day){return day%(season(day)==='Habagat'?2:4)===0?'rain':'sun'}
function updateHUD(){ $('date').textContent='Day '+s.day+' · '+season(s.day);let h=Math.floor(s.time/60),m=s.time%60;$('clock').textContent=(h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM');$('weather').textContent=s.time>=1080?'☾':s.weather==='rain'?'☂':'☀';$('money').textContent=s.coins;$('energy').style.width=s.energy+'%';$('energyText').textContent=s.energy;
 let title,txt,prog='';
 if(!s.metLola&&!s.bridge){title='Maligayang pagdating!';txt=s.weather==='rain'?'Meet Lola Ising on the porch beside your home.':'Talk to Lola Ising on the path.';prog='Meet Lola · 0/1'}
 else if(!s.bridge&&!gardenReady()){title='Lola’s garden';txt='Pick two pechay with Hand, or help Lola with her song at friendship 2.';prog='Harvest pechay · '+s.harvested+'/2'}
 else if(!s.bridge){title='Bayanihan';txt='Gather bamboo, then meet Mang Nestor to repair the river bridge.';prog='Bamboo · '+Math.min(3,amt('bamboo'))+'/3 · ₱'+Math.min(60,s.coins)+'/60'}
 else if(!s.spirit){title='The light in the forest';txt='Cross the bridge to the ancient balete after 6 PM.';prog=s.time>=1080?'Dusk has arrived':'Wait at the tree until dusk'}
 else{[title,txt,prog]=commonGoal()}
 $('quest').classList.toggle('arrival',!s.metLola);$('questTitle').textContent=title;$('questText').textContent=txt;$('questProgress').innerHTML='<div class="progress">'+prog+'</div>';
}
function selectTool(t,restoring=false){if(selected!==t)stopWork(true);selected=t;document.querySelectorAll('.tool').forEach(b=>b.classList.toggle('active',b.dataset.tool===t));save(restoring)}
$('tools').innerHTML=tools.map(([id,lab],i)=>'<button class="tool" data-tool="'+id+'" aria-label="'+lab+'"><i class="key">'+(i+1)+'</i>'+icon(id)+'<small>'+lab+'</small></button>').join('');
document.querySelectorAll('.tool').forEach(b=>b.onclick=()=>selectTool(b.dataset.tool));selectTool(selected,true);updateHUD();resetVillage();
$('coinIcon').innerHTML=icon('coin');$('energyIcon').innerHTML=icon('energy');
function station(n){
 if(n.id==='lola')return lolaPosition();
 if(n.id==='jun')return junPosition();
 // The rain counter stays under the fly, including the evening shift.
 const stays=n.id!=='cora'||s.weather==='rain';
 return {x:n.x,y:n.y-(s.time>=1140&&!stays?9:0)};
}
function targets(){let ts=npcs.map(n=>({...n,...npcPosition(n),type:'npc'}));return [...ts,...houses.map(h=>({id:h.id,type:'house',name:h.name,x:h.door.x,y:h.door.y,house:h})),...plots,...bamboos.filter(b=>!s.gathered[b.id]),...forages.filter(f=>!s.gathered[f.id]),...specials,...places()]}
function interactionReach(t){return riverSpot(t)?riverReach:t.type==='plot'?reach:38}
function near(range=32){
 // Preserve the original order on equal distances, including adjacent plots.
 let best,closest=Infinity;
 for(const t of targets()){
  const d=dist(t,player);
  if(d<closest&&d<=range&&d<=interactionReach(t)){closest=d;best=t}
 }
 return best;
}
let backdropReady=false;
function openPanel(html){backdropReady=false;vigil=null;$('modal').classList.remove('grove');sighting=null;porch=null;fieldbook=null;kitchen=null;seedLesson=null;parcel=null;lugaw=null;workshop=null;drainLesson=null;feast=null;conversation=null;stopWork();resetGait();clearJoystick();keys={};uiOpen=true;path=[];pending=null;$('panelContent').innerHTML=html;$('modal').classList.remove('hidden');$('closeBtn').focus({preventScroll:true})}
function closePanel(){
 if(applyingUpdate)return;
 vigil=null;$('modal').classList.remove('grove');sighting=null;porch=null;fieldbook=null;kitchen=null;seedLesson=null;parcel=null;lugaw=null;workshop=null;drainLesson=null;feast=null;conversation=null;uiOpen=false;$('modal').classList.add('hidden');
 // Resolve focus before starting a route or an action. Otherwise a deferred
 // blur from the hidden choice can reset the next cast, stroke or walk.
 actionButton.focus({preventScroll:true});
}
$('closeBtn').onclick=closePanel;$('modal').addEventListener('pointerdown',e=>{if(e.target===$('modal'))closePanel()})
function button(text,fn,opts={}){let b=document.createElement('button');b.className='choice'+(opts.primary?' primary':'');b.textContent=text;if(opts.icon)b.insertAdjacentHTML('afterbegin',icon(opts.icon));b.disabled=!!opts.disabled;b.onclick=e=>{if(b.isConnected!==false&&!b.disabled)fn(e)};$('panelContent').append(b);return b}
function talk(n){travelLock=null;let already=s.talked[n.id]===s.day;if(!already){s.trust[n.id]=Math.min(10,(s.trust[n.id]||0)+1);s.talked[n.id]=s.day;tick(8)}if(n.id==='lola')s.metLola=true;
 const animated=owns(neighbours,n.id);
 const portrait=animated?'<canvas aria-hidden="true" id="portrait" width="32" height="32" class="'+n.id+'"></canvas>':'';
 let idx=Math.min(n.dialog.length-1,Math.floor((s.trust[n.id]||0)/3));
 if(n.id==='lola')idx=s.spirit?2:gardenReady()?1:0;
 if(n.id==='bea')idx=s.spirit?2:s.beaLight?1:0;
 if(n.id==='tomas')idx=stageNumber()+(s.donations>=3&&s.time>=1080?1:0);
 if(n.id==='mika')idx=s.time>=1140?3:s.weather==='rain'?2:Math.min(1,idx);
 if(n.id==='jun')idx=s.time>=1140?2:s.weather==='rain'?3:s.fishCaught?1:0;
 if(n.id==='nestor')idx=s.bridge?1:!gardenReady()?2:amt('bamboo')>=3?3:0;
 const weatherLine={lola:lolaLine,cora:coraLine,lila:lilaLine,nestor:nestorLine,mika:rainNote}[n.id];
 const line=personalLine(n,weatherLine?weatherLine(n.dialog[idx]):n.dialog[idx]);
 openPanel(portrait+'<div class="eyebrow">'+n.job+'</div><h2>'+n.name+'</h2><small>Friendship '+icon('heart')+' '+(s.trust[n.id]||0)+'/10'+'</small><p>“'+line+'”</p>');
 if(animated)startPortrait(n.id);
 if(n.id==='lola'&&s.weather==='rain'&&s.seedDay!==s.day)button('Sort seeds with Lola',sortWithLola,{primary:true});
 if(n.id==='bea')button('Look with Bea',openSight,{primary:true});
 if(n.id==='nestor'&&!s.bridge){
  const repair=button('Restore bridge · 3 bamboo + ₱60 + 5 energy',()=>{
   // A dismissed panel or a repeated activation cannot pay or award twice.
   if(!uiOpen||repair.isConnected===false||s.bridge||!gardenReady())return;
   if(s.energy<5){notify('Rest at home before helping with the bridge.');return}
   if(amt('bamboo')<3||s.coins<60){notify('Gather 3 bamboo and save ₱60 first.');return}
   add('bamboo',-3);s.coins-=60;s.bridge=true;s.projects++;
   s.trust.nestor=Math.min(10,(s.trust.nestor||0)+2);
   thankResident('nestor',true);closePanel();tick(45,5);
   notify('Bayanihan! The village bridge has been restored.');
  },{primary:true,disabled:amt('bamboo')<3||s.coins<60||!gardenReady()});
 }
 if(n.id==='nestor'&&s.weather==='rain'&&s.binding?.day!==s.day)button('Help at the workbench',helpNestor);
 if(n.id==='mika')button('Read Mika’s notes',readFieldbook,{primary:true});
 if(n.id==='mika'&&s.weather==='rain'&&s.drain!==s.day)button('Check the drainage',checkDrain);
 if(n.id==='jun')button('Fish beside Jun',()=>{
  if(conversation?.id!=='jun')return;
  closePanel();guideToJetty();selectTool('rod');moveTo(specials[1],null);
 },{primary:true});
 if(n.id==='cora'){
  button('Visit sari-sari store',shop,{primary:true});
  if(s.weather==='rain'&&s.parcelDay!==s.day)button('Help pack Jun’s order',startParcel);
 }
 if(n.id==='lila'){
  button('Cook a meal',()=>{if(serveHere())cook(true)},{primary:true});
  if(s.weather==='rain'&&!todayGarnish())button('Season the lugaw',chooseGarnish);
 }
 if(n.id==='tomas')button('Community projects',community,{primary:true});
 favourChoice(n);
 const gift=[families[n.id][2],...Object.keys(specialsBoard),'flower','mango','meal','fish','pechay'].find(k=>amt(k)>0);if(gift){
  const give=button('Give '+items[gift].name,()=>{
   if(!uiOpen||give.isConnected===false||s.gifts[n.id]===s.day||!amt(gift))return;
   add(gift,-1);s.gifts[n.id]=s.day;s.trust[n.id]=Math.min(10,(s.trust[n.id]||0)+2);
   tick(5);notify(n.name+(families[n.id][2]===gift?' loves '+items[gift].name+'!':' appreciates your gift!'));thankResident(n.id);closePanel();
  },{disabled:s.gifts[n.id]===s.day});
 }
 if(s.spirit&&['lola','bea'].includes(n.id)&&stage('echo')<3)button('Ask about the spring',()=>{
  openPanel('<h2>Three marks by the river</h2><p>“Your lola would stop and listen before drawing water. Try it after six. First the shell on the far bank, then the flower to the east, last the lantern at the spring.”</p>');
  button('Follow the song',()=>seek(echoes[stage('echo')]));
 });
 button('See you around',closePanel);updateHUD();save()
}
function shop(){
 if(!serveHere())return;
 const demandLine=s.day>1?'Today · '+items[demand()].name+' pays ₱10 extra. ':'';
 openPanel('<div class="eyebrow">ALING CORA · SARI-SARI STORE</div><h2>Seeds & supplies</h2><p>Available balance · <b>₱'+s.coins+'</b>. '+demandLine+(s.weather==='rain'?'Rain will water new seeds today.':'Plant seeds, then water before sleeping.')+' Matching weather on the last night doubles the harvest.</p>');
 for(const [k,c] of Object.entries(crops)){
  const b=button(c.name+' seeds · ₱'+c.cost+' · '+seedInfo(k),()=>{
   if(b.disabled||b.isConnected===false)return;
   b.disabled=true;buySeed(k);
  },{icon:k,disabled:s.coins<c.cost});
 }
 button('Sell produce & fish',sell,{primary:true});
 exchange('Buy snack · ₱15 (+25 energy)',{},15,0,3,()=>{s.energy=Math.min(100,s.energy+25)},shop,null,s.energy<100);
 button('Lunch & river orders',orderCounter);
 if(!s.coins&&!Object.keys(s.inv).some(k=>k.startsWith('seed_'))&&s.farm?.aid!==s.day){
  exchange('Neighbour’s seed tin · 1 free pechay',{},0,0,0,()=>{farm().aid=s.day;add('seed_pechay')},shop);
 }
}
function sell(){
 if(!serveHere())return;
 openPanel('<div class="eyebrow">SARI-SARI STORE</div><h2>Sell your goods</h2><p>Balance · <b>₱'+s.coins+'</b>.</p>');
 let count=0;
 for(const [k,v] of Object.entries(pricesToday()))if(amt(k)){
  count++;
  exchange(items[k].name+' × '+amt(k)+' · ₱'+v+' each',{[k]:1},0,0,2,()=>{s.coins+=v;notify('Sold '+items[k].name+' · +₱'+v)},sell,k);
 }
 if(!count)$('panelContent').insertAdjacentHTML('beforeend','<p>Nothing to sell yet. Try growing crops or fishing.</p>');
 button('Back to store',shop,{primary:true});
}

function sleep(){delete s.carried;resetGait();let watered=0;for(let p of s.plots){if(p.crop&&(p.watered||s.weather==='rain'||stage('echo')===3)){
  if(++p.growth===crops[p.crop].days)p.extra=climate[p.crop]===s.weather;
  watered++;
 }p.watered=false}s.day++;s.time=420;s.energy=100;s.gathered={};s.weather=forecast(s.day);if(s.weather==='rain')for(let p of s.plots)if(p.crop)p.watered=true;player.x=278;player.y=302;closePanel();resetVillage();save();updateHUD();notify('Magandang umaga! '+(watered?watered+' watered crops grew overnight.':'A fresh day awaits.'))}
function home(){openPanel('<div class="eyebrow">YOUR ANCESTRAL HOME</div><h2>Welcome home</h2><p>A little nipa house, a patch of earth, and a whole new beginning.</p>');button('Sleep until tomorrow',sleep,{primary:true});button('Cook a meal',cook);button('Rest for an hour · +20 energy',()=>{s.energy=Math.min(100,s.energy+20);tick(60);notify('You feel refreshed.');closePanel()},{disabled:s.energy===100});if(stage('fiesta')===3)button('Our fiesta keepsake',()=>postcard(true));button('Home & garden',homestead);button('Craft at the worktable',craft);button('Keep exploring',closePanel)}
function actNearby(t=gardenTarget()){
 if(uiOpen||pressedAction)return;
 if(readyToReel()){reel(work.pos);return}
 if(work||pending?.type==='plot'||riverSpot(pending))return;
 if(t?.type==='npc'){
  // Work may finish or the evening position change during a held press.
  const n=npcs.find(n=>n.id===t.id);
  if(!n||dist(player,npcPosition(n))>interactionReach(t))return;
 }
 else if(t&&dist(player,t)>interactionReach(t))return;
 if((t?.type==='forage'||t?.type==='bamboo')&&s.gathered[t.id])return;
 if(t){path=[];pending=null}
 interact(t);
}
function interact(t){if(!t){notify('Move near a villager, garden plot, or building.');return}switch(t.type){
case 'npc':talk(t);break;case 'plot':doPlot(t);break;case 'bamboo':case 'fish':fieldStart(t);break;
case 'forage':
 if(s.gathered[t.id]||dist(player,t)>38)break;
 if(s.energy<1){notify('Too tired. Rest at your home or eat a meal.');break}
 s.gathered[t.id]=true;pickUp(t.item);tick(5,1);notify('Found '+items[t.item].name+'!');
 break;
case 'house':if(t.id==='home')home();else if(t.id==='shop')shop();else if(t.id==='eatery'){if(serveHere())cook(true)}else if(t.id==='hall')community();
 else if(t.id==='school'){
  openPanel('<div class="eyebrow">LEARNING HUT</div><h2>Bea’s window seat</h2><p>Two paper tubes are missing from the craft basket. A note on the sill reads, “Borrowed for science. Back before class! — Bea”</p>');
  button('Find Bea',()=>{closePanel();const bea={...npcs[7],type:'npc'};moveTo(bea,bea)},{primary:true});
 }else {openPanel('<div class="eyebrow">BARANGAY</div><h2>'+t.name+'</h2><p>A comfortable little place in the village.</p>');button('Continue exploring',closePanel)}break;
case 'bridge':if(s.bridge)notify('The restored bridge connects the village and forest.');else{openPanel('<div class="eyebrow">BAYANIHAN PROJECT</div><h2>A bridge between worlds</h2><p>Harvest twice or help Lola with her song at friendship 2. Bring 3 bamboo, ₱60 and 5 energy to Mang Nestor.</p>');button('Find Mang Nestor',()=>{closePanel();moveTo(npcPosition(npcs[1]),{...npcs[1],...npcPosition(npcs[1]),type:'npc'})},{primary:true})}break;
case 'market':marketPanel();break;case 'echo':hearSpring(t);break;
case 'tree':folklore();break;case 'well':notify('The well keeps your watering can full.');break;}}
function inventory(){
 const goods=Object.keys(s.inv).filter(k=>amt(k)>0);
 const cards=goods.map(k=>{
  const label=items[k].name,active=s.carried===k;
  const action=active?'Put away':'Carry';
  const content='<strong>'+icon(k)+'</strong><b>'+label+'</b>× '+amt(k)+(k.startsWith('seed_')?'<small>'+seedInfo(k.slice(5))+'</small>':'');
  if(!canCarry(k))return '<div class="item">'+content+'</div>';
  return '<button class="item" data-carry="'+k+'" aria-label="'+action+' '+label+', '+amt(k)+' in bag">'+
   content+'<span>'+action+'</span></button>';
 });
 openPanel('<div class="eyebrow">YOUR BACKPACK</div><h2>Pockets full of possibility</h2>'+
  '<div class="item-grid">'+(cards.join('')||'<p>Your bag is empty.</p>')+
  '</div><div class="divider"></div><small>Harvested '+s.harvested+' pechay · Caught '+s.fishCaught+' fish · Cooked '+s.cooked+' meals</small>');
 document.querySelectorAll('[data-carry]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.carry;
  if(!uiOpen||!b.isConnected||!amt(k))return;
  if(s.carried===k)delete s.carried;
  else s.carried=k;
  closePanel();
  save();
  $('gardenResult').textContent=(s.carried?'Carrying ':'Put away ')+items[k].name+'.';
 });
 if(amt('meal'))button('Eat sinigang · +45 energy',()=>{add('meal',-1);s.energy=Math.min(100,s.energy+45);tick(5);inventory()},{primary:true});
 for(const [dish,[,gain]] of Object.entries(specialsBoard))if(amt(dish)){
  exchange('Eat '+items[dish].name+' · +'+gain+' energy',{[dish]:1},0,0,5,()=>{s.energy=Math.min(100,s.energy+gain)},inventory,dish,s.energy<100);
 }
 button('Close bag',closePanel)
}
function mapMenu(){openPanel('<div class="eyebrow">BARANGAY MAP</div><h2>Where to?</h2><p>Gold marks you. White dots mark neighbours. Choose a stop to walk there.</p><div id="mapList" class="map-list"></div>');paintMap();button('Barangay notices & visits',bulletin);addProjectLinks();let locs=[['🏡 Your home',houseTarget('home')],['🥬 Garden',plots[0]],['🛒 Sari-sari store',houseTarget('shop')],...(s.weather==='rain'?[['Aling Cora · Under the awning',{...npcs[2],type:'npc'}]]:[]),['🍲 Eatery',houseTarget('eatery')],...(s.weather==='rain'?[['Ate Lila · Lugaw pot',{...npcs[3],type:'npc'}]]:[]),[s.weather==='rain'?'💬 Lola Ising · Home porch':'💬 Lola Ising',{...npcs[0],...npcPosition(npcs[0]),type:'npc'}],[s.weather==='rain'?'Mang Nestor · Rain workshop':'🪚 Mang Nestor',{...npcs[1],...npcPosition(npcs[1]),type:'npc'}],['🎋 Bamboo grove',bamboos.find(b=>!s.gathered[b.id])||bamboos[0]],['🎣 River',specials[1]],[s.weather==='rain'?'Jun · Fisherman · River shelter':'Jun · Fisherman',{...npcs[4],...junPosition(),type:'npc'}],['Mika · Gardener',{...npcs[5],type:'npc'}],['Tomas · Barangay captain',{...npcs[6],type:'npc'}],['Bea · Student',{...npcs[7],type:'npc'}],['🤝 Barangay hall',houseTarget('hall')],['🌳 Balete tree',specials[2]]];for(const [label,t] of locs){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{closePanel();moveTo(t,null)};$('mapList').append(b)}}
function houseTarget(id){let h=houses.find(h=>h.id===id);return {...h.door,type:'house',name:h.name,id:h.id}}
function menu(){
 if(saveWarning===staleSave){
  openPanel('<div class="eyebrow">Saving paused</div><h2>Another tab saved your game</h2><p>Your latest progress is safe. Opening it will replace the unsaved changes in this tab.</p>');
  button('Open latest save',()=>location.reload(),{primary:true});
  button('Keep playing without saving',closePanel);
  return;
 }
 openPanel('<div class="eyebrow">RONIN LAB · HOMECOMING</div><h2>Roots of the Barrio</h2><p>Make a little home, grow a garden, help your neighbours and discover the spirit of the forest.</p><p>Tap places to walk. Tap a villager, crop or building to interact. Use the joystick or WASD, and the action button or E. '+(saveWarning?'Saving paused. '+saveWarning:'Your progress saves on this device.')+'</p>');button('Resume game',closePanel,{primary:true});button('Save progress',()=>{
  if(!save()){menu();return}
  closePanel();notify('Progress saved.');
 });
 button('Menu text · '+($('game').classList.contains('big-text')?'Large':'Normal'),()=>{
  $('game').classList.toggle('big-text');
  try{localStorage.setItem(STORE+'-text',$('game').classList.contains('big-text')?'large':'normal')}catch{}
  menu();
 });
 if(updateRegistration?.waiting)button('Save & install update',applyUpdate,{primary:true});
 const option=button('',()=>{
  lowEffects=!lowEffects;
  $('game').classList.toggle('low-effects',lowEffects);
  try{localStorage.setItem(EFFECTS,lowEffects?'low':'standard')}catch{/* This session only. */}
  showEffects();
 });
 function showEffects(){
  option.textContent='Low effects · '+(lowEffects?'On':'Off');
  option.setAttribute('aria-pressed',String(lowEffects));
 }
 showEffects();
 button('Start over',()=>{openPanel('<h2>Start a new life?</h2><p>This will replace your current local save.</p>');button('Yes, start over',()=>{
 if(saveWarning===staleSave){menu();return}
 if(protectedSave!==null){
  try{localStorage.setItem(STORE+'-before-reset',protectedSave)}
  catch{openPanel('<h2>Save kept</h2><p>There was no space for a backup.</p>');return}
  protectedSave=null;saveWarning='';
 }
 s=blank();syncBeds();resetVillage();player.x=s.x;player.y=s.y;selectTool('hand');updateHUD();save();closePanel();notify('Welcome home!')},{primary:true});button('Cancel',menu)})}
$('inventoryBtn').onclick=inventory;$('journalBtn').onclick=mapMenu;$('menuBtn').onclick=menu;$('questFold').onclick=()=>{$('quest').classList.toggle('collapsed');questCollapsed=!questCollapsed;$('questFold').textContent=questCollapsed?'+':'−'};
// A secondary touch need not produce a click. The shared binder handles
// pointer identity and cancellation. Native keyboard/AT activation stays a click.
const actionButton=$('actionBtn');
$('lineCancel').onclick=()=>{if(work?.kind==='cast')stopWork()};
window.RoninMobileInput.bindPointers(document,{
 capture:false,
 down(e){
  // A browser can retarget the Explore release as a click on the
  // freshly opened dialog. Only a new press can choose a response.
  if(uiOpen){
   if(vigil&&$('vowActions').contains(e.target))vigil.entered=true;
   return false;
  }
  const onWater=e.target===cvs&&readyToReel()&&onLine(worldPoint(e));
  if(!onWater&&!actionButton.contains(e.target))return false;
  // The button commits through this binder. Suppress the compatibility
  // mousedown that would blur the selected toolbar control mid-press.
  e.preventDefault();
  if(pressedAction||pending?.type==='plot'||riverSpot(pending))return false;
  if(readyToReel()){
   pressedAction={id:e.pointerId,cast:work,pos:work.pos,tool:selected,onWater};
   return;
  }
  if(work)return false;
  const target=gardenTarget()||null;
  pressedAction={id:e.pointerId,target,tool:selected,action:target?.type==='plot'?plotAction(target):null};
 },
 up(e){
  const press=pressedAction;
  if(press?.id!==e.pointerId)return;
  pressedAction=null;
  if(press.tool!==selected)return;
  if(press.onWater){
   if(!readyToReel()||!onLine(worldPoint(e)))return;
  }else{
   const r=actionButton.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
  }
  if(press.cast){
   if(press.cast===work)reel(press.pos);
   return;
  }
  if(press.action){
   const {kind,crop}=plotAction(press.target);
   if(kind!==press.action.kind||crop!==press.action.crop)return;
  }
  actNearby(press.target);
 },
 cancel(e){if(pressedAction?.id===e.pointerId)pressedAction=null}
});
actionButton.onclick=e=>{if(e.detail===0)actNearby()};

function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function poly(c,ps,col){c.fillStyle=col;c.beginPath();c.moveTo(Math.round(ps[0][0]),Math.round(ps[0][1]));for(let i=1;i<ps.length;i++)c.lineTo(Math.round(ps[i][0]),Math.round(ps[i][1]));c.closePath();c.fill()}
function oval(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(Math.round(x),Math.round(y),rx,ry,0,0,Math.PI*2);c.fill()}
function line(c,x,y,x2,y2,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(Math.round(x),Math.round(y));c.lineTo(Math.round(x2),Math.round(y2));c.stroke()}
function behindHouse(h,frame){
 // Include an outstretched load in the occlusion test. The learning hut
 // beside the jetty can otherwise obscure both the basket and the farmer.
 const edge=frame?frame[2]/2:h.w/2+10;
 const reach=s.carried&&Math.sign(h.x-player.x)===player.dir?31:12;
 return player.y<h.y+26&&player.y>h.y-(frame?frame[5]:65)&&Math.abs(player.x-h.x)<edge+reach;
}
function drawHouse(h){
 if(!inView(h.x,h.y,112))return;
 const frame=FRAMES[h.id]||DETAILS[h.id],behind=behindHouse(h,frame);
 ctx.save();
 if(behind)ctx.globalAlpha=frame ? .37 : .18;
 if(frame){
  shadow(h.x,h.y+25,h.id==='school'?47:65,13);
  sprite(h.id,h.x,h.y);
  if(h.id==='hall')hallParols(h.x,h.y);
  if((h.id==='shop'||h.id==='eatery')&&dist(player,h.door)<62)label(s.time>=1200?'Opens 7 AM':'7 AM – 8 PM',h.x,h.y-45);
 }
 ctx.restore();
}
function drawPerson(n,isPlayer=false){
 const {x,y}=n;
 shadow(x,y,9,3);
 if(isPlayer)return drawFarmer(x,y);
 if(journeys[n.id]){
  const fade=player.y<y&&y-player.y<32&&Math.abs(player.x-x)<16;
  if(fade)ctx.globalAlpha=.4;
  drawVisit(n);ctx.globalAlpha=1;return;
 }
 if(owns(neighbours,n.id)){
  // These residents stand on walkable paths. Keep the farmer visible
  // when passing directly behind someone at almost the same depth.
  const stack=n.id==='nestor'&&s.weather==='rain';
  const overlap=player.y<y&&y-player.y<(stack?28:19)&&
   (Math.abs(player.x-x)<15||n.id==='cora'&&s.weather==='rain'&&player.x>x-42&&player.x<x+28||(n.id==='nestor'||n.id==='lila'||n.id==='jun'||n.id==='mika'||n.id==='tomas'||n.id==='bea')&&player.x>x&&player.x<x+(n.id==='tomas'?54:45));
  if(overlap)ctx.globalAlpha=.48;
  drawNeighbour(n);
  if(overlap)ctx.globalAlpha=1;
 }
}
function label(text,x,y,color='#fff4ce'){ctx.font='bold 8px system-ui';ctx.textAlign='center';let ww=ctx.measureText(text).width+8;rect(ctx,x-ww/2,y-9,ww,12,'#304a39dd');ctx.fillStyle=color;ctx.fillText(text,Math.round(x),Math.round(y))}
function draw(){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#86ad65';ctx.fillRect(0,0,cvs.width,cvs.height);ctx.imageSmoothingEnabled=false;ctx.setTransform(zoom,0,0,zoom,-Math.round(camera.x*zoom),-Math.round(camera.y*zoom));ctx.drawImage(ground,0,0);
 drawWater();
 for(let i=0;i<s.plots.length;i++)drawPlot(s.plots[i],i);
 const target=gardenTarget();
 if(target?.type==='plot'&&!uiOpen)markPlot(target);
 if(work?.dir===2&&!work.target)toolEffects(work);
 if(feedback?.dir===2&&!feedback.target)scatter(feedback);
 drawBridge();drawFountain();drawWell();drawSign(340,355);drawSign(742,314);lanterns();
 sprite('jetty',734,488);
 sprite('silongDeck',silong.x,silong.y);
  // Depth sorting gives the village a layered, walkable quality.
 let drawables=[
  {y:seedPorch.y-.1,fn:drawSeedPorch},
  {y:seedPorch.y+7,fn:drawSeedTable},
  {y:silong.y-6,fn:drawSilong},
  {y:silong.y,fn:()=>drawSpare(silong,0)},
  {y:npcs[4].y,fn:()=>drawSpare(npcs[4],walkBank)},
  ...forages.filter(f=>!s.gathered[f.id]).map(f=>({
   y:f.item==='mango'?f.y+21:f.y,
   fn:()=>{if(dist(f,player)>9||f.item!=='mango')sprite('icon_'+f.item,f.x,f.y)}
  })),
  ...houses.map(h=>({y:h.y+26,fn:()=>drawHouse(h)})),...treeProps.map(t=>({y:t.y,fn:()=>drawTree(t)})),...bamboos.map(b=>({y:behindBamboo(b)?player.y-.1:b.y,fn:()=>drawBamboo(b)})),{y:310,fn:drawBalete},
  ...npcs.map(n=>{
   const p=npcPosition(n);
   return {y:p.y,fn:()=>{
    if(!inView(p.x,p.y,112))return;
    const close=dist(player,p)<95;
    // Leave the backswing in front of Jun’s name. A high label would sit
    // under the area banner when fishing in a short tablet window.
    if(n.id==='jun'&&close)label(n.name,p.x-24,(Math.abs(player.x-p.x+24)<21?Math.min(p.y,player.y):p.y)-32);
    drawPerson({...n,...p});
    if(journeys[n.id]?.name==='Fiesta')return;
    const quest=n.id==='lola'&&!s.metLola||n.id==='nestor'&&gardenReady()&&!s.bridge;
    if(n.id==='jun'||!quest&&!close)return;
    const byBench=n.id==='nestor'&&s.weather==='rain'&&player.x>p.x&&player.x<p.x+50;
    const behind=owns(neighbours,n.id)&&(byBench||Math.abs(player.x-p.x)<30)&&
     player.y<p.y&&player.y>p.y-48;
    const top=behind?player.y:p.y;
    if(n.id==='cora'&&s.weather==='rain')label(n.name,p.x-4,top-51);
    else if(n.id==='mika'&&s.weather==='rain')label(n.name,p.x+9,top-52);
    else if(n.id==='lila'&&s.weather==='rain')label(n.name,p.x,top-38);
    else if(n.id==='nestor'&&s.weather==='rain')label(n.name,p.x+12,top-35);
    else label(n.name,p.x,top-(n.id==='tomas'||n.id==='bea'?42:n.id==='cora'||n.id==='mika'?39:36));
    if(quest){
     if(n.id==='nestor')rect(ctx,p.x-4,top-56,8,10,'#59363a');
     rect(ctx,p.x-3,top-55,6,8,'#e8ba54');ctx.fillStyle='#694d2b';
     ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText('!',p.x,top-48);
    }
   }};
  }),
  {y:player.y,fn:()=>drawPerson(player,true)}];
 // Draw the ground marker behind the farmer. At the home steps it
 // otherwise crosses the face on the first frame of every new day.
 if(target&&target.type!=='plot'&&!uiOpen&&!work?.target){
  drawables.push({y:target.y+.1,fn:()=>{
   oval(ctx,target.x,target.y+3,9,3,'#fff0b940');
   ctx.strokeStyle='#f9e3a4';ctx.lineWidth=1;ctx.beginPath();
   ctx.ellipse(target.x,target.y+3,9,4,0,0,Math.PI*2);ctx.stroke();
  }});
 }
 if(s.weather==='rain')drawables.push({y:npcs[2].y-.1,fn:drawRainFly},{y:npcs[3].y-.1,fn:drawLugawRoof},{y:npcs[1].y-.1,fn:drawWorkshop});
 yardLayers(drawables);drawProjectLayers(drawables);
 for(const n of npcs)if(journeys[n.id])drawables.push({y:n.y,fn:()=>emptyStation(n)});
 drawables.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
 drawExchange();
 if(path.length){let t=path[path.length-1];ctx.strokeStyle='#fff4be';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(t.x,t.y,7+Math.sin(elapsed*5)*2,4,0,0,Math.PI*2);ctx.stroke()}
 if(s.time>960){evening();marketShine()}
 drawWeather();
 gardenEffects();
 ctx.setTransform(1,0,0,1,0,0);
}
// Stations use a small ground footprint. A player saved at a station
// before the prop existed must still be able to step away.
function onBench(x,y){
 const n=npcs[1];
 return x>=n.x+10&&x<=n.x+37&&y>=n.y-5&&y<=n.y+4;
}
function onStation(x,y){
 const cook=npcs[3],jun=npcs[4],mika=npcs[5],tomas=npcs[6];
 return atRainStall(x,y)||onBench(x,y)||atSeedTable(x,y)||(x>=tomas.x+10&&x<=tomas.x+43&&y>=tomas.y-5&&y<=tomas.y+2)||
  (x>=mika.x+16&&x<=mika.x+32&&y>=mika.y-5&&y<=mika.y+2)||
  atCreel(jun,x,y)||atCreel(silong,x,y)||
  (x>=cook.x+9&&x<=cook.x+25&&y>=cook.y-5&&y<=cook.y+3);
}
function passable(x,y){if(x<22||y<162||x>W-22||y>H-22)return false;if(inRiver(x,y)&&!(s.bridge&&Math.abs(y-328)<12))return false;
 if(!s.bridge&&x>753&&x<833&&Math.abs(y-328)<18)return false;
 if(onStation(x,y))return false;
 for(let h of houses)if(x>h.x-h.w/2+2&&x<h.x+h.w/2-2&&y>h.y-36&&y<h.y+27)return false;
 if(Math.hypot(x-445,y-284)<11||Math.hypot(x-563,y-329)<12)return false;
 return true}
const GRID=8,COLS=Math.ceil(W/GRID),ROWS=Math.ceil(H/GRID);
// Searches run synchronously and return independent waypoints. Reuse the
// queue and predecessor map for both touch destinations and village walks.
const routePrev=new Int32Array(COLS*ROWS),routeQueue=new Int32Array(COLS*ROWS);
const stepsX=[1,-1,0,0],stepsY=[0,0,1,-1];
// Only test terrain reached by the search. A nearby tap should never need
// to scan the entire island. Cache both walkable (1) and blocked (2) cells.
function openCell(mask,x,y){
 if(x<0||y<0||x>=COLS||y>=ROWS)return false;
 const i=y*COLS+x;
 if(!mask[i])mask[i]=passable(x*GRID,y*GRID)?1:2;
 return mask[i]===1;
}
function findPath(goal,origin=player,mask=null){let sx=clamp(Math.round(origin.x/GRID),0,COLS-1),sy=clamp(Math.round(origin.y/GRID),0,ROWS-1),gx=clamp(Math.round(goal.x/GRID),0,COLS-1),gy=clamp(Math.round(goal.y/GRID),0,ROWS-1);
 if(mask&&!openCell(mask,sx,sy)){
  let d=Infinity;
  for(let y=Math.floor(origin.y/GRID)-1;y<=Math.ceil(origin.y/GRID)+1;y++)for(let x=Math.floor(origin.x/GRID)-1;x<=Math.ceil(origin.x/GRID)+1;x++){
   const gap=Math.hypot(x*GRID-origin.x,y*GRID-origin.y);
   if(openCell(mask,x,y)&&gap<d){d=gap;sx=x;sy=y}
  }
 }
 // Locate a free adjacent destination when a building or tree is tapped.
 if(!passable(gx*GRID,gy*GRID)){let best=null,dd=Infinity;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){let x=gx+i,y=gy+j;if(passable(x*GRID,y*GRID)){let d=Math.hypot(x*GRID-goal.x,y*GRID-goal.y);if(d<dd){dd=d;best={x,y}}}}if(!best)return null;gx=best.x;gy=best.y}
 const start=sy*COLS+sx,end=gy*COLS+gx,prev=routePrev.fill(-1),q=routeQueue;
 const walkable=mask||routeMask();
 let head=0,tail=0;
 q[tail++]=start;prev[start]=start;
 while(head<tail){
  const cur=q[head++];
  if(cur===end)break;
  const x=cur%COLS,y=Math.floor(cur/COLS);
  for(let i=0;i<4;i++){
   const nx=x+stepsX[i],ny=y+stepsY[i];
   if(nx<0||ny<0||nx>=COLS||ny>=ROWS)continue;
   const ni=ny*COLS+nx;
   if(prev[ni]!==-1||!openCell(walkable,nx,ny))continue;
   prev[ni]=cur;q[tail++]=ni;
  }
 }
 if(prev[end]===-1)return null;let raw=[];for(let k=end;k!==start;k=prev[k])raw.push({x:(k%COLS)*GRID,y:Math.floor(k/COLS)*GRID});raw.reverse();
 // Compress runs into waypoints, preserving corners and walkability.
 let result=[],lastDir=null;for(let i=0;i<raw.length;i++){let p=raw[i],p0=i?raw[i-1]:{x:sx*GRID,y:sy*GRID},dr=[Math.sign(p.x-p0.x),Math.sign(p.y-p0.y)].join(',');if(lastDir!==null&&dr!==lastDir)result.push(p0);lastDir=dr}if(raw.length)result.push(raw[raw.length-1]);if(mask&&openCell(mask,sx,sy))result.unshift({x:sx*GRID,y:sy*GRID});return result}
function moveTo(goal,target){
 if(uiOpen||pressedAction)return;
 travelLock=null;
 if(goal.type==='npc'){
  const who=npcs.find(n=>n.id===goal.id);
  if(who){
   goal={...who,...npcPosition(who),type:'npc'};
   if(target)target=goal;
   travelLock={id:who.id,left:1.5};
  }
 }
 if(work){
  if(!work.hit||target?.id===(work.target||work.plot).id)return;
  if(readyToReel())stopWork();
  else work=null;
 }
 const garden=target?.type==='plot';
 focusPlot=null;
 if(riverSpot(target)&&!rightTool(target)){
  path=[];pending=null;notify(fieldHint(target));return;
 }
 if(garden&&!plotAction(target).ok){
  path=[];pending=null;notify(plotAction(target).hint);return;
 }
 if(target&&dist(player,target)<=Math.min(30,interactionReach(target))){
  path=[];pending=null;interact(target);return;
 }
 const destination=garden||goal.type==='bamboo'?plotApproach(goal):{x:goal.x,y:goal.y};
 const id=(target||goal).id,besideStation=id==='nestor'||id==='jun'||id==='mika'||id==='tomas';
 // Meet a moving resident within talking range of both ends.
 if(goal.type==='echo'){destination.x-=16;destination.y+=16}
 else if(journeys[id]){destination.x-=16;destination.y+=16}
 else if(id==='lola'&&(s.weather==='rain'||lolaTravel)){
  const arrived=lolaTravel===porchGoal();
  destination.x=arrived?328:368;
  destination.y=arrived?296:304;
 }
 else if(id==='jun'&&walkingBank()){destination.x=696;destination.y=440}
 else if(id==='cora'&&s.weather==='rain'){destination.x=496;destination.y=320}
 else if(id==='lila'&&s.weather==='rain'){destination.x=680;destination.y=312}
 else if(id==='bea'){destination.x-=19;destination.y+=19}
 else if(target?.type==='npc'||besideStation){
  destination.y+=16;
  // Leave a clear sightline to the hands and the work surface.
  if(target?.id==='lola'||besideStation){destination.x-=24;destination.y-=8}
  if(target?.id==='cora')destination.x+=16;
  if(target?.id==='lila'){destination.x-=13;destination.y+=8}
 }
 const route=findPath(destination);
 if(route===null){notify(!s.bridge&&goal.x>800?'The bridge needs repair first.':'There is no path there.');return}
 path=route;pending=target||null;
 if(!path.length&&pending){pending=null;actNearby(target)}
}
function worldPoint(e){
 const b=cvs.getBoundingClientRect();
 return {x:(e.clientX-b.left)*cvs.width/b.width/zoom+camera.x,
         y:(e.clientY-b.top)*cvs.height/b.height/zoom+camera.y};
}
function tapWorld(e){
 if(uiOpen||!atlas.naturalWidth||pressedAction)return;
 const {x,y}=worldPoint(e);
 let t=null;
 // Reeling is handled by the same pointer press as the action button.
 if(work?.kind==='cast'){
  if(!onLine({x,y}))stopWork();
  return;
 }
 let np=npcs.map(n=>({...n,...npcPosition(n),type:'npc'})).find(n=>residentHit(n,x,y));if(np)t=np;
 if(!t){
  const h=houses.find(h=>((h.id==='shop'||h.id==='eatery')&&dist(h.door,{x,y})<=11)||
   (x>h.x-h.w/2-8&&x<h.x+h.w/2+8&&y>h.y-(FRAMES[h.id]||DETAILS[h.id])[5]&&y<h.y+(h.id==='home'?40:32)));
  if(h)t={...h.door,type:'house',id:h.id,name:h.name};
 }
 if(!t&&s.bridge&&Math.abs(x-marketSite.x)<70&&y>577&&y<674)t=marketSite;
 if(!t&&s.spirit)t=echoes.find(e=>Math.abs(x-e.x)<15&&y>e.y-36&&y<=e.y+8);
 if(!t){let pp=plots.find(p=>Math.abs(x-p.x)<15&&Math.abs(y-p.y)<15);if(pp)t=pp}
 if(!t){let b=bamboos.find(v=>!s.gathered[v.id]&&Math.abs(x-v.x)<13&&y>v.y-54&&y<v.y+7);if(b)t=b}
 if(!t&&x>900&&x<990&&y>223&&y<337)t=specials[2];
 if(!t)t=[...forages.filter(f=>!s.gathered[f.id]),...specials,...places()].sort((a,b)=>dist(a,{x,y})-dist(b,{x,y})).find(t=>dist(t,{x,y})<17);
 if(t)moveTo(t,t);else moveTo({x,y},null)}
// A cancelled contact must not commit a garden action. Let the browser complete the tap.
cvs.addEventListener('click',tapWorld);
function resetStick(){$('joystick').querySelector('.stick').style.transform='translate(0px,0px)'}
function joyUpdate(e){const r=stickBounds,dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy),max=r.width*.27;joy=window.RoninMobileInput.joystick(dx,dy,max);let m=Math.min(1,max/Math.max(1,l));$('joystick').querySelector('.stick').style.transform='translate('+dx*m+'px,'+dy*m+'px)';path=[];pending=null}
let joyPointer=null,stickBounds=null;
function clearJoystick(){joyPointer=null;stickBounds=null;joy={x:0,y:0};resetStick()}
window.RoninMobileInput.bindPointers($('joystick'),{down:e=>{if(joyPointer!==null||uiOpen)return false;e.preventDefault();joyPointer=e.pointerId;stickBounds=$('joystick').getBoundingClientRect();joyUpdate(e)},move:e=>{if(e.pointerId===joyPointer)joyUpdate(e)},up:e=>{if(e.pointerId===joyPointer)clearJoystick()},cancel:e=>{if(e.pointerId===joyPointer)clearJoystick()}});
document.addEventListener('ronin:input-reset',()=>{lastChoreFrame=undefined;keys={};path=[];pending=null;clearJoystick();stopWork(true);resetGait();save(true)});
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(k==='escape'){if(uiOpen)closePanel();else if(work?.kind==='cast')stopWork();else menu();return}if(uiOpen||e.target?.closest?.('input,select,textarea,[contenteditable]')||k===' '&&e.target?.closest?.('button'))return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[k]=true;if(!e.repeat&&(k==='e'||k===' '))actNearby();if(!e.repeat&&k==='i')inventory();if(!e.repeat&&k==='m')mapMenu();if(!e.repeat&&Number(k)>=1&&Number(k)<=5)selectTool(tools[Number(k)-1][0])});window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
// Gameplay-only browser gesture handling is supplied by the shared Ronin mobile-input runtime.
// On short tablet windows Safari's bars otherwise put the third garden
// row under the toolbelt. Use the same anchor on resize and while following.
let viewBias=0;
function cameraTop(){
 // Leave space for the roof lantern, spyglass and balete crown under
 // the tablet HUD. Keep the farmer above the controls.
 let anchor=vh/2-viewBias;
 // In a short rainy window keep the shelter in view from the jetty,
 // leaving space below the farmer for the reel strip and toolbar.
 if(s.weather==='rain'&&vh<=510){
  const room=vh-(vh<=364?94:158);
  anchor+=clamp(room-anchor,0,55)*clamp((100-dist(player,specials[1]))/62,0,1);
 }
 if(vw>=744&&vh>=560&&anchor<420){
  const approach=clamp((160-Math.min(dist(player,npcs[6]),dist(player,npcs[7]),dist(player,specials[2])))/100,0,1);
  const room=Math.min(vh-168,player.x>828?410:394+clamp(player.y-560,0,20)*zoom);
  anchor+=Math.max(0,room-anchor)*approach;
 }
 return clamp(player.y-anchor/zoom,0,Math.max(0,H-vh/zoom));
}
function resize(){
 backdropReady=false;
 const r=cvs.getBoundingClientRect();
 // A multitasking divider can move the controls without an orientation event.
 // Safari may change just the height when its bars or a split pane move.
 if((vw!==Math.round(r.width)||vh!==Math.round(r.height))&&(pressedAction||joyPointer!==null)){
  window.RoninMobileInput.active?.release('resize');
 }
 vw=Math.max(1,Math.round(r.width));vh=Math.max(1,Math.round(r.height));
 // Setting either bitmap dimension clears it, even for repeated resize events.
 if(cvs.width!==vw)cvs.width=vw;
 if(cvs.height!==vh)cvs.height=vh;
 // Use the current window, including Split View. Keep the scale stable
 // through a tablet rotation and fill tall windows all the way to the edge.
 const tablet=navigator.maxTouchPoints>0&&vw>=744&&vh>=560;
 $('game').classList.toggle('tablet',tablet);
 viewBias=tablet?clamp((754-vh)/2,0,88):0;
 zoom=tablet?2:vw<=680&&vh>510?clamp(vw/235,1.45,1.8):clamp(Math.min(vw/620,vh/370),1.45,2.2);
 zoom=Math.max(zoom,vw/W,vh/H);
 camera.x=clamp(player.x-vw/(2*zoom),0,Math.max(0,W-vw/zoom));
 camera.y=cameraTop();
 ctx.imageSmoothingEnabled=false;
}
window.addEventListener('resize',resize);resize();
// Resolve movement before animating. A blocked input spends no walking
// time. A path's leftover distance carries through waypoint corners.
function moveFarmer(dt){
 const dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x;
 const dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+joy.y;
 const len=Math.hypot(dx,dy);
 if(work?.hit&&!readyToReel()&&len>.07){
  const free=work.ms-strokes[work.kind].contact-85;
  if(free>=0){work=null;dt=Math.min(dt,free/1000)}
 }
 if(work||uiOpen){resetGait();return}
 if(!dt)return;
 const startX=player.x,startY=player.y;
 let walking=0;
 if(len>.07){
  focusPlot=null;path=[];pending=null;
  const speed=101*dt/Math.max(1,len);
  if(onStation(player.x,player.y)||passable(player.x+dx*speed,player.y))player.x+=dx*speed;
  if(onStation(player.x,player.y)||passable(player.x,player.y+dy*speed))player.y+=dy*speed;
  stepGait(player.x-startX,player.y-startY,dt);
  if(player.walk)walking=dt;
 }else if(path.length){
  let budget=108*dt;
  while(path.length&&budget>1e-6){
   const p=path[0],d=dist(p,player),n=Math.min(d,budget);
   const x=player.x,y=player.y;
   if(d<=budget+1e-6){player.x=p.x;player.y=p.y;path.shift()}
   else{player.x+=(p.x-x)*n/d;player.y+=(p.y-y)*n/d}
   if(n>0)stepGait(player.x-x,player.y-y,n/108);
   budget-=n;walking+=n/108;
  }
  if(!path.length&&pending){
   const t=pending;pending=null;
   if(t.type==='npc')actNearby(t);
   else if(dist(t,player)<45)interact(t);
   else notify('Come a little closer.');
  }
 }else stepGait(0,0,dt);
 pulse+=walking;
 if(pulse+1e-8>=6){pulse=Math.max(0,pulse-6);s.time=Math.min(1350,s.time+3);updateHUD()}
}
function update(dt,now){
 advanceResidents(dt,now);
 advanceVillage(dt);
 advanceWork(dt,now);
 moveFarmer(dt);
 let aimX=clamp(player.x-vw/(2*zoom),0,Math.max(0,W-vw/zoom)),aimY=cameraTop();camera.x+=(aimX-camera.x)*Math.min(1,dt*8);camera.y+=(aimY-camera.y)*Math.min(1,dt*8);
 // At the west edge the camera cannot centre the farmer under the journal.
 $('quest').classList.toggle('clear-grove',player.x<220);
 let t=gardenTarget(),labelText='Interact',ic='hand',hint='';
 if(t){hint=t.name;if(t.type==='plot'){
  const a=plotAction(t);
  if(work){
   const spec=strokes[work.kind];
   ic=spec.icon;labelText=spec.verb;
   hint=work.kind==='till'?'Preparing soil':spec.verb+' '+crops[work.seed||work.crop].name;
  }else{
   ic=a.tool;labelText=pending?'Walking':a.label;hint=a.hint;
  }
  if(pressedAction&&dist(player,t)>reach){labelText='Too far';hint='Move closer to this plot'}
 }
 else if(riverSpot(t)){[labelText,ic,hint]=fieldPrompt(t)}
 else if(t.type==='forage'){labelText='Gather';ic='hand'}else if(t.type==='npc'){labelText='Talk';ic='talk'}else if(t.type==='house'){labelText='Enter';ic='enter'}else if(t.type==='market'){labelText='Visit';ic='enter'}else if(t.type==='echo'){labelText='Listen';ic='charm'}else if(t.type==='tree'){labelText='Explore';ic='charm'}}
 if($('hint').textContent!==hint)$('hint').textContent=hint;if($('actionLabel').textContent!==labelText)$('actionLabel').textContent=labelText;if($('actionIcon').dataset.icon!==ic){$('actionIcon').dataset.icon=ic;$('actionIcon').innerHTML=icon(ic)}
 let area=s.bridge&&dist(player,marketSite)<87?'South Market':dist(player,npcs[7])<42?'Learning Hut':dist(player,npcs[6])<65?'Barangay Hall':player.x>828?'The Balete Grove':player.x<400&&player.y<505?'Hacienda ng Sampaguita':player.y>400&&player.x>650?'Sampaguita River':player.y>420?'Barangay Gardens':'Barangay Plaza';if($('area').textContent!==area)$('area').textContent=area;
}
function frame(now){
 const dt=Math.min(.05,Math.max(0,(now-last)/1000));
 last=now;
 if(!document.hidden){
  elapsed+=dt;
  // Keep the dialogue canvas and action clock responsive without rebuilding
  // the entire paused village behind a menu on every animation frame.
  if(lowEffects&&uiOpen&&backdropReady)advanceResidents(dt,now);
  else{
   update(dt,now);
   draw();
   backdropReady=lowEffects&&uiOpen;
  }
  if(now-lastAutosave>8000){save(true);lastAutosave=now}
 }
 requestAnimationFrame(frame);
}
window.addEventListener('load',()=>{
 if(detail.naturalHeight!==DETAIL_HEIGHT||detail.naturalWidth!==512||atlas.naturalWidth!==512||atlas.naturalHeight!==2032||ground.naturalWidth!==W||ground.naturalHeight!==H){
  $('loading').textContent='Village artwork unavailable. Reconnect and reload to try again.';
  return;
 }
 $('loading').classList.add('hidden');
 requestAnimationFrame(frame);
});
function updateNotice(message){
 openPanel('<h2>Update waiting</h2><p role="status">'+message+'</p>');
 button('Back to menu',menu,{primary:true});
}
function applyUpdate(){
 const worker=updateRegistration?.waiting;
 if(applyingUpdate||!uiOpen||work)return;
 if(!worker||!save()){
  updateNotice(worker?'Saving failed. Leave this tab open and check your browser storage.':'The update is no longer waiting.');return;
 }
 applyingUpdate=true;
 openPanel('<h2>Saved · Installing update…</h2><p>Your game will reopen here.</p>');
 const service=navigator.serviceWorker;
 function clear(){
  clearTimeout(limit);applyingUpdate=false;
  service.removeEventListener('controllerchange',changed);
  service.removeEventListener('message',blocked);
 }
 function changed(){
  if(!applyingUpdate)return;
  clear();location.reload();
 }
 function blocked(e){
  if(e&&e.data!=='barrio-busy')return;
  clear();updateNotice('Close other Barrio tabs and try the update again.');
 }
 const limit=setTimeout(()=>blocked(),12000);
 service.addEventListener('controllerchange',changed);
 service.addEventListener('message',blocked);
 try{worker.postMessage('barrio-install')}catch{blocked()}
}
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').then(reg=>{
 const ready=()=>{
  updateRegistration=reg;
  $('menuBtn').classList.add('has-update');
  $('menuBtn').setAttribute('aria-label','Game menu · Update ready');
  notify('Update ready. Choose Save & install update in the game menu.');
 };
 if(reg.waiting)ready();
 reg.addEventListener('updatefound',()=>{
  const next=reg.installing;
  next?.addEventListener('statechange',()=>{if(next.state==='installed'&&navigator.serviceWorker.controller)ready()});
 });
}).catch(()=>notify('Offline installation unavailable. Check your connection.'));
if(saveWarning){
 openPanel('<h2>Saving paused</h2><p>'+saveWarning+' You can play temporarily. Progress will not be saved. To replace an incompatible save, use Start over in the menu.</p>');
 button('Play temporarily',closePanel);
}
