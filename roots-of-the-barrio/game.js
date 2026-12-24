'use strict';
const $=id=>document.getElementById(id), cvs=$('world'), ctx=cvs.getContext('2d');
const W=1088,H=800, STORE='ronin-roots-barrio-save-v1', VERSION=1;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let seed=7247;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const crops={pechay:{name:'Pechay',icon:'🥬',days:1,price:22,cost:8,color:'#86b34f'},talong:{name:'Talong',icon:'🍆',days:2,price:38,cost:13,color:'#765488'},kamatis:{name:'Kamatis',icon:'🍅',days:2,price:34,cost:12,color:'#cb5540'},sili:{name:'Sili',icon:'🌶',days:2,price:31,cost:10,color:'#d45239'},sitaw:{name:'Sitaw',icon:'🫛',days:1,price:24,cost:9,color:'#68a04f'},kalabasa:{name:'Kalabasa',icon:'🎃',days:3,price:60,cost:20,color:'#e7a84e'}};
const items={...Object.fromEntries(Object.entries(crops).map(([k,v])=>[k,{name:v.name,icon:v.icon}])),bamboo:{name:'Bamboo',icon:'🎋'},fish:{name:'Tilapia',icon:'🐟'},meal:{name:'Sinigang',icon:'🍲'},shell:{name:'River shell',icon:'🐚'},mango:{name:'Mango',icon:'🥭'},flower:{name:'Sampaguita',icon:'✿'},charm:{name:'Diwata charm',icon:'✧'},...Object.fromEntries(Object.entries(crops).map(([k,v])=>['seed_'+k,{name:v.name+' seeds',icon:'🌱'}]))};
let blank=()=>({version:VERSION,day:1,time:420,coins:150,energy:100,x:326,y:328,tool:'hand',inv:{seed_pechay:4,seed_sitaw:2},plots:Array.from({length:9},(_,i)=>i<2?{crop:'pechay',growth:1,watered:false,tilled:true}:i===2?{crop:'sitaw',growth:0,watered:false,tilled:true}:{crop:null,growth:0,watered:false,tilled:i<6}),trust:{},talked:{},gifts:{},gathered:{},harvested:0,metLola:false,bridge:false,spirit:false,fishCaught:0,cooked:0,donations:0,projects:0,weather:'sun'});
// v1 stays readable by the published build. Only fill missing fields.
function migrate(data){
 const defaults=blank();
 if(data?.version!==VERSION||!Array.isArray(data.plots)||data.plots.length!==9)return null;
 const state={...defaults,...data};
 for(const key of Object.keys(defaults)){
  const value=state[key];
  if(typeof value!==typeof defaults[key]||value===null)return null;
  if(typeof value==='number'&&(!Number.isFinite(value)||value<0))return null;
  if(key!=='plots'&&Array.isArray(value))return null;
 }
 if(!['hand','hoe','water','seed','rod'].includes(state.tool))return null;
 if(Object.entries(state.inv).some(([k,v])=>!Object.hasOwn(items,k)||!Number.isSafeInteger(v)||v<0))return null;
 for(const p of state.plots){
  if(!p||typeof p!=='object'||Array.isArray(p)||p.crop!=null&&!Object.hasOwn(crops,p.crop))return null;
  if(p.growth!==undefined&&(!Number.isSafeInteger(p.growth)||p.growth<0))return null;
 }
 state.plots=state.plots.map(p=>({crop:null,growth:0,watered:false,tilled:false,...p}));
 return state;
}
let saveWarning='',protectedSave=null;
function load(){
 let raw;
 try{raw=localStorage.getItem(STORE)}catch{saveWarning='Storage unavailable.';return blank()}
 if(raw==null)return blank();
 let data;
 try{data=JSON.parse(raw)}catch{/* keep original bytes */}
 const state=migrate(data);
 if(!state){
  protectedSave=raw;
  saveWarning='This save is damaged or from a different version. It has been kept intact.';
  return blank();
 }
 if(Object.keys(state).length!==Object.keys(data).length||state.plots.some((p,i)=>Object.keys(p).length!==Object.keys(data.plots[i]).length)){
  try{localStorage.setItem(STORE+'-before-defaults',raw)}
  catch{saveWarning='Could not back up the old save.';protectedSave=raw}
 }
 return state;
}
let s=load(), player={x:s.x,y:s.y,dir:0,walk:false}, selected=s.tool, uiOpen=false, path=[], pending=null, keys={}, joy={x:0,y:0}, last=performance.now(), elapsed=0, camera={x:0,y:0}, zoom=2, vw=0,vh=0, toastTimer, fishing=null, modalTimer=0, questCollapsed=false, lastAutosave=0, pulse=0;
const tools=[['hand','✋','Hand'],['hoe','⛏','Hoe'],['water','💧','Water'],['seed','🌱','Seeds'],['rod','🎣','Rod']];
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
{id:'nestor',name:'Mang Nestor',job:'Carpenter',x:589,y:386,shirt:'#c4a15b',skin:'#ba8056',hair:'#4b3f2e',dialog:['Kumusta! The bamboo near the trail is ready to cut. Gather three for our bridge.','With enough hands, a broken bridge can become a new beginning.']},
{id:'cora',name:'Aling Cora',job:'Storekeeper',x:495,y:285,shirt:'#c86c50',skin:'#dca47a',hair:'#3b302c',dialog:['Welcome back! The sari-sari store has seeds and snacks. Yours is a good garden.','Fresh vegetables always sell well here.']},
{id:'lila',name:'Ate Lila',job:'Cook',x:690,y:286,shirt:'#e1bc72',skin:'#b77750',hair:'#3c3030',dialog:['Nothing welcomes a tired neighbour like warm sinigang. Fish and pechay make a lovely bowl.','Food tastes better when it’s shared.']},
{id:'jun',name:'Jun',job:'Fisherman',x:720,y:459,shirt:'#507e96',skin:'#c98e5e',hair:'#343b35',dialog:['The river is full of tilapia. Try the fishing rod by the bank. Watch for the green zone!','The best catch is the one you can share.']},
{id:'mika',name:'Mika',job:'Gardener',x:420,y:513,shirt:'#ddd483',skin:'#d69a73',hair:'#6a4532',dialog:['Pechay and sitaw grow quickly. Water them before you sleep and they’ll flourish.','Even a tiny seed can change a neighbourhood.']},
{id:'tomas',name:'Tomas',job:'Barangay captain',x:556,y:551,shirt:'#e9e0bd',skin:'#c18e6c',hair:'#484841',dialog:['Bayanihan means we lend each other a hand. The bridge is our first project.','Salamat! Our barangay is becoming lively again.']},
{id:'bea',name:'Bea',job:'Curious student',x:691,y:565,shirt:'#9098bc',skin:'#d5a073',hair:'#45342c',dialog:['I saw a light beside the balete tree last night. Nobody believed me!','Maybe the forest remembers the things we forget.']}
];
const plots=Array.from({length:9},(_,i)=>({id:'plot'+i,type:'plot',index:i,x:240+(i%3)*32,y:385+Math.floor(i/3)*32,name:'Garden plot'}));
const bamboos=[{x:106,y:356},{x:139,y:396},{x:165,y:459},{x:457,y:651},{x:495,y:670}].map((a,i)=>({...a,id:'bamboo'+i,type:'bamboo',name:'Bamboo'}));
const forages=[{x:392,y:401,item:'mango',name:'Fallen mango'},{x:187,y:298,item:'flower',name:'Sampaguita'},{x:706,y:611,item:'shell',name:'River shell'},{x:374,y:599,item:'flower',name:'Sampaguita'},{x:866,y:464,item:'mango',name:'Fallen mango'}].map((a,i)=>({...a,id:'forage'+i,type:'forage'}));
const specials=[{id:'bridge',type:'bridge',x:746,y:328,name:'Old river bridge'},{id:'fish',type:'fish',x:734,y:488,name:'River fishing spot'},{id:'tree',type:'tree',x:943,y:327,name:'Ancient balete'},{id:'well',type:'well',x:445,y:290,name:'Village well'}];
const treeProps=[{x:70,y:224,type:'palm'},{x:76,y:480,type:'mango'},{x:194,y:175,type:'palm'},{x:375,y:212,type:'mango'},{x:437,y:164,type:'palm'},{x:728,y:180,type:'palm'},{x:401,y:421,type:'mango'},{x:202,y:546,type:'palm'},{x:330,y:586,type:'mango'},{x:100,y:625,type:'palm'},{x:171,y:696,type:'mango'},{x:393,y:729,type:'palm'},{x:666,y:703,type:'palm'},{x:713,y:664,type:'mango'},{x:842,y:217,type:'palm'},{x:887,y:172,type:'mango'},{x:1021,y:215,type:'palm'},{x:1012,y:418,type:'mango'},{x:874,y:527,type:'palm'},{x:947,y:596,type:'mango'},{x:1024,y:630,type:'palm'},{x:848,y:693,type:'mango'},{x:949,y:715,type:'palm'},{x:856,y:367,type:'mango'},{x:1040,y:313,type:'palm'},{x:60,y:699,type:'mango'},{x:339,y:142,type:'palm'},{x:610,y:145,type:'mango'}];
const decor=[];for(let i=0;i<165;i++){let x=22+rnd()*(W-44),y=150+rnd()*(H-170);if(!inRiver(x,y)&&!onPath(x,y)&&!houses.some(h=>Math.abs(x-h.x)<h.w/2+10&&Math.abs(y-h.y)<h.h/2+10)&&!(x>200&&x<350&&y>355&&y<490))decor.push({x,y,type:rnd()<.25?'flower':'grass',v:rnd()})}
function inRiver(x,y){return x>760+Math.sin(y*.015)*12&&x<824+Math.sin(y*.015)*12}
function onPath(x,y){return (y>305&&y<354&&x>95&&x<1000)||(x>526&&x<592&&y>290&&y<570)||(x>259&&x<297&&y>260&&y<335)||(x>708&&x<752&&y>325&&y<506)||(x>500&&x<550&&y>266&&y<325)||(x>642&&x<684&&y>266&&y<325)||(x>165&&x<350&&y>486&&y<503)}
function save(){if(saveWarning)return false;s.x=player.x;s.y=player.y;s.tool=selected;try{localStorage.setItem(STORE,JSON.stringify(s));return true}catch{return false}}
const amt=k=>s.inv[k]||0;
function add(k,n=1){s.inv[k]=(s.inv[k]||0)+n;if(s.inv[k]<=0)delete s.inv[k]}
function tick(min=12,energy=0){if(s.energy<energy){notify('Too tired. Rest at your home or eat a meal.');return false}s.energy-=energy;s.time=Math.min(1350,s.time+min);updateHUD();save();return true}
function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function updateHUD(){ $('date').textContent='Day '+s.day+' · '+(s.day<=14?'Amihan':'Habagat');let h=Math.floor(s.time/60),m=s.time%60;$('clock').textContent=(h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM');$('weather').textContent=s.time>=1080?'☾':s.weather==='rain'?'☂':'☀';$('money').textContent=s.coins;$('energy').style.width=s.energy+'%';$('energyText').textContent=s.energy;
 let title,txt,prog='';
 if(!s.metLola){title='A new beginning';txt='Maligayang pagdating! Talk to Lola Ising on the path.';prog='Meet Lola · 0/1'}
 else if(s.harvested<2){title='Lola’s garden';txt='Harvest the two mature pechay in your garden using Hand.';prog='Harvest pechay · '+s.harvested+'/2'}
 else if(!s.bridge){title='Bayanihan';txt='Gather bamboo, then meet Mang Nestor to repair the river bridge.';prog='Bamboo · '+Math.min(3,amt('bamboo'))+'/3 · ₱'+Math.min(60,s.coins)+'/60'}
 else if(!s.spirit){title='The light in the forest';txt='Cross the bridge to the ancient balete after 6 PM.';prog=s.time>=1080?'Dusk has arrived':'Wait at the tree until dusk'}
 else{title='A village in bloom';txt='Grow crops, fish, share meals and discover more of the barrio.';prog='Bayanihan restored · '+(s.projects||1)+' project'}
 $('questTitle').textContent=title;$('questText').textContent=txt;$('questProgress').innerHTML='<div class="progress">'+prog+'</div>';
}
function selectTool(t){selected=t;document.querySelectorAll('.tool').forEach(b=>b.classList.toggle('active',b.dataset.tool===t));save()}
$('tools').innerHTML=tools.map(([id,icon,lab],i)=>'<button class="tool" data-tool="'+id+'" aria-label="'+lab+'"><i class="key">'+(i+1)+'</i><span>'+icon+'</span><small>'+lab+'</small></button>').join('');
document.querySelectorAll('.tool').forEach(b=>b.onclick=()=>selectTool(b.dataset.tool));selectTool(selected);updateHUD();
function npcPosition(n){if(s.time>=1140&&n.id!=='lola'&&n.id!=='bea'){return {x:n.x+(n.id==='jun'?-15:0),y:n.y-9}}return {x:n.x,y:n.y}}
function targets(){let ts=npcs.map(n=>({...n,...npcPosition(n),type:'npc'}));return [...ts,...houses.map(h=>({id:h.id,type:'house',name:h.name,x:h.door.x,y:h.door.y,house:h})),...plots,...bamboos.filter(b=>!s.gathered[b.id]),...forages.filter(f=>!s.gathered[f.id]),...specials]}
function near(range=32){return targets().sort((a,b)=>dist(a,player)-dist(b,player)).find(t=>dist(t,player)<range)}
function openPanel(html){uiOpen=true;path=[];pending=null;joy={x:0,y:0};resetStick();$('panelContent').innerHTML=html;$('modal').classList.remove('hidden');$('closeBtn').focus({preventScroll:true})}
function closePanel(){uiOpen=false;fishing=null;clearInterval(modalTimer);$('modal').classList.add('hidden')}
$('closeBtn').onclick=closePanel;$('modal').addEventListener('pointerdown',e=>{if(e.target===$('modal'))closePanel()})
function button(text,fn,opts={}){let b=document.createElement('button');b.className='choice'+(opts.primary?' primary':'');b.textContent=text;b.disabled=!!opts.disabled;b.onclick=fn;$('panelContent').append(b);return b}
function talk(n){let already=s.talked[n.id]===s.day;if(!already){s.trust[n.id]=Math.min(10,(s.trust[n.id]||0)+1);s.talked[n.id]=s.day;tick(8)}if(n.id==='lola')s.metLola=true;
 let idx=n.id==='lola'?(s.spirit?2:s.harvested>=2?1:0):Math.min(n.dialog.length-1,Math.floor((s.trust[n.id]||0)/3));openPanel('<div class="eyebrow">'+n.job+'</div><h2>'+n.name+'</h2><small>Friendship '+('♥'.repeat(Math.min(5,s.trust[n.id]||0)))+('♡'.repeat(5-Math.min(5,s.trust[n.id]||0)))+'</small><p>“'+n.dialog[idx]+'”</p>');
 if(n.id==='nestor'&&!s.bridge)button('Restore bridge · 3 bamboo + ₱60',()=>{if(amt('bamboo')<3||s.coins<60){notify('Gather 3 bamboo and save ₱60 first.');return}add('bamboo',-3);s.coins-=60;s.bridge=true;s.projects++;s.trust.nestor=Math.min(10,(s.trust.nestor||0)+2);closePanel();tick(45,5);notify('Bayanihan! The village bridge has been restored.');},{primary:true,disabled:amt('bamboo')<3||s.coins<60||s.harvested<2});
 if(n.id==='cora')button('Visit sari-sari store',shop,{primary:true});if(n.id==='lila')button('Cook a meal',cook,{primary:true});if(n.id==='tomas')button('Community projects',community,{primary:true});
 const gift=['flower','mango','meal','fish','pechay'].find(k=>amt(k)>0);if(gift)button('Give '+items[gift].name,()=>{add(gift,-1);s.gifts[n.id]=s.day;s.trust[n.id]=Math.min(10,(s.trust[n.id]||0)+2);tick(5);notify(n.name+' appreciates your gift!');closePanel()},{disabled:s.gifts[n.id]===s.day});
 button('See you around',closePanel);updateHUD();save()
}
function shop(){openPanel('<div class="eyebrow">ALING CORA · SARI-SARI STORE</div><h2>Seeds & supplies</h2><p>Available balance: <b>₱'+s.coins+'</b>. Plant seeds, then water before sleeping.</p>');for(const [k,c] of Object.entries(crops))button(c.icon+' '+c.name+' seeds · ₱'+c.cost,()=>{s.coins-=c.cost;add('seed_'+k);save();updateHUD();shop()},{disabled:s.coins<c.cost});button('Sell produce & fish',sell,{primary:true});button('Buy snack · ₱15 (+25 energy)',()=>{s.coins-=15;s.energy=Math.min(100,s.energy+25);tick(3);shop()},{disabled:s.coins<15||s.energy===100})}
function sell(){openPanel('<div class="eyebrow">SARI-SARI STORE</div><h2>Sell your goods</h2><p>Balance: <b>₱'+s.coins+'</b>.</p>');const prices={...Object.fromEntries(Object.entries(crops).map(([k,v])=>[k,v.price])),fish:42,mango:18,flower:8,shell:12,meal:70,bamboo:12};let count=0;for(let [k,v] of Object.entries(prices))if(amt(k)){count++;button(items[k].icon+' '+items[k].name+' × '+amt(k)+' · ₱'+v+' each',()=>{add(k,-1);s.coins+=v;tick(2);sell()})}if(!count)$('panelContent').insertAdjacentHTML('beforeend','<p>Nothing to sell yet. Try growing crops or fishing.</p>');button('Back to store',shop,{primary:true})}
function cook(){openPanel('<div class="eyebrow">HOME COOKING</div><h2>A warm bowl of sinigang</h2><p>Combine 1 tilapia and 1 pechay to prepare a meal. Eat it for energy or give it to a neighbour.</p><p>🐟 Tilapia: '+amt('fish')+'　🥬 Pechay: '+amt('pechay')+'</p>');button('Cook sinigang',()=>{if(!tick(25,4))return;add('fish',-1);add('pechay',-1);add('meal');s.cooked++;save();notify('Made a bowl of sinigang.');cook()},{primary:true,disabled:amt('fish')<1||amt('pechay')<1});button('Eat sinigang · +45 energy',()=>{add('meal',-1);s.energy=Math.min(100,s.energy+45);tick(5);cook()},{disabled:amt('meal')<1});button('Close',closePanel)}
function sleep(){let watered=0;for(let p of s.plots){if(p.crop&&(p.watered||s.weather==='rain')){p.growth++;watered++}p.watered=false}s.day++;s.time=420;s.energy=100;s.gathered={};s.weather=s.day%4===0?'rain':'sun';if(s.weather==='rain')for(let p of s.plots)if(p.crop)p.watered=true;player.x=278;player.y=302;closePanel();save();updateHUD();notify('Magandang umaga! '+(watered?watered+' watered crops grew overnight.':'A fresh day awaits.'))}
function home(){openPanel('<div class="eyebrow">YOUR ANCESTRAL HOME</div><h2>Welcome home</h2><p>A little nipa house, a patch of earth, and a whole new beginning.</p>');button('Sleep until tomorrow',sleep,{primary:true});button('Cook a meal',cook);button('Rest for an hour · +20 energy',()=>{s.energy=Math.min(100,s.energy+20);tick(60);notify('You feel refreshed.');closePanel()},{disabled:s.energy===100});button('Keep exploring',closePanel)}
function community(){openPanel('<div class="eyebrow">BAYANIHAN</div><h2>Our barangay</h2><p>Little by little, we build a home for everyone.</p><p><b>River bridge</b> — '+(s.bridge?'Restored!':'Gather 3 bamboo, ₱60 and talk to Mang Nestor.')+'</p><p><b>Village lanterns</b> — '+(s.donations>=3?'Completed!':s.donations+'/3 contributions')+'</p>');button('Donate bamboo for village lanterns',()=>{add('bamboo',-1);s.donations++;if(s.donations===3){s.projects++;notify('New lanterns brighten the village!')}else notify('Thank you for contributing!');tick(10);community()},{primary:true,disabled:amt('bamboo')<1||s.donations>=3});button('Close',closePanel)}
function plant(t){openPanel('<div class="eyebrow">GARDEN</div><h2>Choose a seed</h2><p>Water your crops every day so they grow.</p>');let has=false;for(const [k,c] of Object.entries(crops))if(amt('seed_'+k)>0){has=true;button(c.icon+' '+c.name+' · '+c.days+' day'+(c.days===1?'':'s')+' · '+amt('seed_'+k)+' seed(s)',()=>{if(!tick(8,2))return;add('seed_'+k,-1);Object.assign(s.plots[t.index],{crop:k,growth:0,watered:s.weather==='rain',tilled:true});closePanel();save();notify(c.name+' planted. Water it before bed!')},{primary:true})}if(!has)$('panelContent').insertAdjacentHTML('beforeend','<p>No seeds. Buy some from Aling Cora.</p>');button('Cancel',closePanel)}
function doPlot(t){const p=s.plots[t.index];if(p.crop&&p.growth>=crops[p.crop].days){if(!tick(12,3))return;let k=p.crop;add(k);if(k==='pechay')s.harvested++;Object.assign(p,{crop:null,growth:0,watered:false,tilled:true});updateHUD();save();notify('Harvested '+crops[k].name+'!');return}if(p.crop){if(!p.watered&&(selected==='water'||selected==='hand')){if(!tick(6,2))return;p.watered=true;save();notify('Watered '+crops[p.crop].name+'.')}else notify(p.watered?'Growing nicely. Sleep to advance the day.':'Use the watering can.');return}if(!p.tilled){if(selected==='hoe'||selected==='hand'){if(!tick(8,3))return;p.tilled=true;save();notify('Soil prepared. Plant a seed.')}else notify('Use the hoe to prepare the soil.');return}plant(t)}
function startFish(){if(s.energy<8){notify('You need 8 energy to fish.');return}openPanel('<div class="eyebrow">RIVER FISHING</div><h2>Wait for the bite</h2><p>Cast your line. When the moving marker enters the green zone, tap Reel!</p><div class="bar"><div class="target" style="left:35%;width:27%"></div><div class="needle" id="needle" style="left:0%"></div></div>');fishing={start:performance.now(),pos:0};modalTimer=setInterval(()=>{if(!fishing)return;fishing.pos=(Math.sin((performance.now()-fishing.start)*.0035-Math.PI/2)+1)*50;let n=$('needle');if(n)n.style.left=fishing.pos+'%'},24);button('Reel!',()=>{let success=fishing&&fishing.pos>=35&&fishing.pos<=62;closePanel();tick(25,8);if(success){add('fish');s.fishCaught++;notify('Caught a tilapia!');save()}else notify('It got away. Try again!')},{primary:true});}
function folklore(){if(!s.bridge){notify('Restore the bridge to reach the forest.');return}if(s.spirit){openPanel('<div class="eyebrow">THE BALETE GUARDIAN</div><h2>The forest remembers</h2><p>The diwata’s soft light dances between the roots. “Share the good things you grow, and this village will always have a home in the forest.”</p>');button('Leave an offering of sampaguita',()=>{add('flower',-1);s.energy=Math.min(100,s.energy+20);tick(15);closePanel();notify('The forest’s blessing restores 20 energy.')},{disabled:amt('flower')<1,primary:true});button('Return to the village',closePanel);return}if(s.time<1080){openPanel('<div class="eyebrow">ANCIENT BALETE</div><h2>A whisper in the leaves</h2><p>A warm breeze circles the roots. Bea said something glows here after dusk.</p>');button('Wait here until dusk',()=>{s.time=1080;updateHUD();save();closePanel();notify('The forest begins to glow.');},{primary:true});button('Return later',closePanel);return}
 openPanel('<div class="eyebrow">THE FORGOTTEN GUARDIAN</div><h2>A light among the roots</h2><p>A tiny figure woven from leaves and moonlight floats through the branches.</p><p>“Your lola used to visit me. You have rebuilt a path between people. Will you remember the forest, too?”</p>');button('Promise to care for the barrio',()=>{s.spirit=true;add('charm');s.coins+=80;s.energy=Math.min(100,s.energy+30);tick(15);closePanel();updateHUD();save();notify('Diwata’s blessing received · ₱80 · +30 energy')},{primary:true})}
function interact(t){if(!t){notify('Move near a villager, garden plot, or building.');return}switch(t.type){
case 'npc':talk(t);break;case 'plot':doPlot(t);break;case 'bamboo':if(tick(12,5)){s.gathered[t.id]=true;add('bamboo');notify('Gathered bamboo.');save();updateHUD()}break;
case 'forage':if(tick(5,1)){s.gathered[t.id]=true;add(t.item);notify('Found '+items[t.item].name+'!');save()}break;
case 'house':if(t.id==='home')home();else if(t.id==='shop')shop();else if(t.id==='eatery')cook();else if(t.id==='hall')community();else {openPanel('<div class="eyebrow">BARANGAY</div><h2>'+t.name+'</h2><p>A comfortable little place in the village.</p>');button('Continue exploring',closePanel)}break;
case 'bridge':if(s.bridge)notify('The restored bridge connects the village and forest.');else{openPanel('<div class="eyebrow">BAYANIHAN PROJECT</div><h2>A bridge between worlds</h2><p>The old bamboo bridge is broken. Gather 3 bamboo and bring ₱60 to Mang Nestor after harvesting Lola’s pechay.</p>');button('Find Mang Nestor',()=>{closePanel();moveTo(npcPosition(npcs[1]),{...npcs[1],...npcPosition(npcs[1]),type:'npc'})},{primary:true})}break;
case 'fish':startFish();break;case 'tree':folklore();break;case 'well':notify('The well keeps your watering can full.');break;}}
function inventory(){let ks=Object.keys(s.inv).filter(k=>amt(k)>0);openPanel('<div class="eyebrow">YOUR BACKPACK</div><h2>Pockets full of possibility</h2><div class="item-grid">'+(ks.length?ks.map(k=>'<div class="item"><strong>'+items[k].icon+'</strong><b>'+items[k].name+'</b>× '+amt(k)+'</div>').join(''):'<p>Your bag is empty.</p>')+'</div><div class="divider"></div><small>Harvested '+s.harvested+' pechay · Caught '+s.fishCaught+' fish · Cooked '+s.cooked+' meals</small>');if(amt('meal'))button('Eat sinigang · +45 energy',()=>{add('meal',-1);s.energy=Math.min(100,s.energy+45);tick(5);inventory()},{primary:true});button('Close bag',closePanel)}
function mapMenu(){openPanel('<div class="eyebrow">BARANGAY MAP</div><h2>Where to?</h2><p>Choose a destination and walk there automatically.</p><div id="mapList" class="map-list"></div>');let locs=[['🏡 Your home',houseTarget('home')],['🥬 Garden',plots[0]],['🛒 Sari-sari store',houseTarget('shop')],['🍲 Eatery',houseTarget('eatery')],['💬 Lola Ising',{...npcs[0],...npcPosition(npcs[0]),type:'npc'}],['🪚 Mang Nestor',{...npcs[1],...npcPosition(npcs[1]),type:'npc'}],['🎋 Bamboo grove',bamboos.find(b=>!s.gathered[b.id])||bamboos[0]],['🎣 River',specials[1]],['🤝 Barangay hall',houseTarget('hall')],['🌳 Balete tree',specials[2]]];for(const [label,t] of locs){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{closePanel();moveTo(t,null)};$('mapList').append(b)}}
function houseTarget(id){let h=houses.find(h=>h.id===id);return {...h.door,type:'house',name:h.name,id:h.id}}
function menu(){openPanel('<div class="eyebrow">RONIN LAB · PLAYABLE PROTOTYPE</div><h2>Roots of the Barrio</h2><p>Make a little home, grow a garden, help your neighbours and discover the spirit of the forest.</p><p>Tap places to walk. Tap a villager, crop or building to interact. Use the joystick or WASD, and the action button or E. '+(saveWarning?'Saving paused. '+saveWarning:'Your progress saves on this device.')+'</p>');button('Resume game',closePanel,{primary:true});button('Save progress',()=>{notify(save()?'Progress saved.':'Could not save on this device.');closePanel()});button('Start over',()=>{openPanel('<h2>Start a new life?</h2><p>This will replace your current local save.</p>');button('Yes, start over',()=>{
 if(protectedSave!==null){
  try{localStorage.setItem(STORE+'-before-reset',protectedSave)}
  catch{openPanel('<h2>Save kept</h2><p>There was no space for a backup.</p>');return}
  protectedSave=null;saveWarning='';
 }
 s=blank();player.x=s.x;player.y=s.y;selectTool('hand');updateHUD();save();closePanel();notify('Welcome home!')},{primary:true});button('Cancel',menu)})}
$('inventoryBtn').onclick=inventory;$('journalBtn').onclick=mapMenu;$('menuBtn').onclick=menu;$('questFold').onclick=()=>{$('quest').classList.toggle('collapsed');questCollapsed=!questCollapsed;$('questFold').textContent=questCollapsed?'+':'−'};
$('actionBtn').onclick=()=>{if(!uiOpen)interact(near(38))};
const ground=document.createElement('canvas');ground.width=W;ground.height=H;const g=ground.getContext('2d');g.imageSmoothingEnabled=false;
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function poly(c,ps,col){c.fillStyle=col;c.beginPath();c.moveTo(Math.round(ps[0][0]),Math.round(ps[0][1]));for(let i=1;i<ps.length;i++)c.lineTo(Math.round(ps[i][0]),Math.round(ps[i][1]));c.closePath();c.fill()}
function oval(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(Math.round(x),Math.round(y),rx,ry,0,0,Math.PI*2);c.fill()}
function line(c,x,y,x2,y2,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(Math.round(x),Math.round(y));c.lineTo(Math.round(x2),Math.round(y2));c.stroke()}
function makeGround(){seed=88262;rect(g,0,0,W,H,'#83ac66');for(let y=0;y<H;y+=16)for(let x=0;x<W;x+=16){if(rnd()<.7)rect(g,x,y,16,16,['#80a963','#88ae6a','#86ad65','#8bb06b','#7da45f'][Math.floor(rnd()*5)])}
 // distant layered ridges
 rect(g,0,0,W,108,'#aac8b1');poly(g,[[0,82],[82,32],[136,56],[234,14],[335,73],[453,32],[526,61],[637,15],[746,76],[838,35],[1000,71],[1088,24],[1088,143],[0,143]],'#7fa28a');poly(g,[[0,104],[110,66],[173,92],[239,54],[310,94],[378,65],[459,110],[548,54],[639,100],[719,58],[786,109],[879,65],[1001,98],[1088,62],[1088,152],[0,152]],'#5e8c73');
 // raised rice terraces and field boundaries
 for(let i=0;i<4;i++){let y=111+i*14;poly(g,[[0,y],[145,y-5],[240,y+5],[355,y],[475,y-10],[650,y+5],[745,y-12],[760,y+1],[760,y+12],[640,y+16],[478,y+4],[356,y+15],[238,y+18],[145,y+8],[0,y+12]],['#a2b96f','#b1c67b','#95b268','#8aab62'][i]);line(g,0,y+12,145,y+8,'#547d4f',2);line(g,145,y+8,240,y+18,'#547d4f',2);line(g,240,y+18,356,y+15,'#547d4f',2)}
 // paths soft edge via tile strips
 for(let y=160;y<H;y+=4)for(let x=0;x<W;x+=4)if(onPath(x,y)){let noisy=rnd();rect(g,x,y,4,4,noisy<.12?'#c6b68a':noisy<.28?'#dcc79a':'#d5bf8e')}
 for(let i=0;i<1000;i++){let x=rnd()*W,y=155+rnd()*(H-155);if(onPath(x,y))rect(g,x,y,rnd()*3+1,1,'#bca779')}
 // home garden enclosed dirt
 rect(g,216,359,115,108,'#6c8150');rect(g,220,363,107,100,'#96714a');rect(g,222,365,103,96,'#b08a56');for(let i=0;i<250;i++){let x=222+rnd()*103,y=365+rnd()*96;rect(g,x,y,rnd()*3+1,1,rnd()<.5?'#9c7547':'#c19a62')}
 // river meandering water
 for(let y=105;y<H;y+=2){let a=760+Math.sin(y*.015)*12,b=824+Math.sin(y*.015)*12;rect(g,a-9,y,b-a+18,2,'#688d64');rect(g,a-5,y,b-a+10,2,'#d2bf8d');rect(g,a,y,b-a,2,'#629fa3');rect(g,a+3,y,b-a-6,2,'#78b6b3');rect(g,a+8,y,b-a-16,2,'#63a6ab');rect(g,a+10,y,b-a-20,2,'#5d9eaa')}
 for(let i=0;i<310;i++){let y=110+rnd()*690,x=760+Math.sin(y*.015)*12+5+rnd()*47;rect(g,x,y,3+rnd()*9,1,rnd()<.35?'#a9d0bf':'#7eb9b7')}
 // forest floor patches
 for(let i=0;i<60;i++){let x=840+rnd()*248,y=165+rnd()*635;if(!onPath(x,y))oval(g,x,y,5+rnd()*12,3+rnd()*7,rnd()<.5?'#739d61':'#90b06b')}
 // plaza paving and fountain base
 oval(g,563,328,68,35,'#b79f73');oval(g,563,328,63,31,'#d1c398');
 for(let i=0;i<55;i++){let x=512+rnd()*105,y=302+rnd()*51;if(Math.hypot((x-563)/63,(y-328)/31)<.94)rect(g,x,y,5+rnd()*5,2,'#c2b385')}
 // pebbles and flowers, grasses
 for(let d of decor){const {x,y,v}=d;if(d.type==='grass'){line(g,x-3,y,x-4,y-3,'#5d8c54',1);line(g,x,y,x+1,y-5,'#659953',1);line(g,x+2,y,x+4,y-3,'#96be71',1)}else{rect(g,x,y-3,1,4,'#598c56');rect(g,x-1,y-5,3,3,v<.12?'#fff0bc':'#e4b76c');rect(g,x,y-4,1,1,'#c88963')}}
 // small field divide and fences
 for(let x=218;x<=332;x+=14){rect(g,x,359,3,8,'#866d42');rect(g,x,354,3,7,'#ba995e');rect(g,x,466,3,8,'#866d42');rect(g,x,461,3,7,'#ba995e')}
 rect(g,219,359,113,2,'#b8965c');rect(g,219,363,113,2,'#947949');rect(g,219,466,113,2,'#b8965c');
 // worn stone tiles & lantern pathway
 for(let y=391;y<510;y+=23){rect(g,538,y,12,8,'#b6a782');rect(g,539,y+1,10,4,'#e3d1a3')}
}
makeGround();
function drawPlot(p,i){let {x,y}=plots[i];rect(ctx,x-13,y-11,26,22,p.tilled?(p.watered?'#715c43':'#8e6542'):'#a78752');rect(ctx,x-12,y-10,24,19,p.tilled?(p.watered?'#7b6245':'#a07749'):'#ba995e');for(let j=-8;j<=8;j+=8)rect(ctx,x-11,y+j,22,1,p.watered?'#5f513d':'#87663f');if(!p.crop){if(p.tilled){rect(ctx,x-1,y-1,2,2,'#5d4c35')}return}let crop=crops[p.crop],mature=p.growth>=crop.days;
 if(mature){oval(ctx,x+1,y+6,10,3,'#6c613d');for(let j=-7;j<=7;j+=7){poly(ctx,[[x+j,y+4],[x+j-5,y-3],[x+j-3,y-9],[x+j+2,y-10],[x+j+6,y-2]],'#427540');poly(ctx,[[x+j,y+2],[x+j-4,y-4],[x+j,y-8],[x+j+4,y-5]],crop.color);rect(ctx,x+j,y-5,2,8,'#b4cc6d')}if(!['pechay','sitaw'].includes(p.crop)){oval(ctx,x,y+2,6,5,crop.color);rect(ctx,x-2,y-1,2,2,'#e6bf8e')}rect(ctx,x-1,y-9,2,2,'#e5f1ab')}
 else{rect(ctx,x,y-2,1,7,'#497d42');poly(ctx,[[x,y],[x-6,y-2],[x-5,y-6],[x-1,y-4]],'#6c9e50');poly(ctx,[[x+1,y],[x+6,y-5],[x+7,y-1]],'#8bb858')}
 if(p.watered)rect(ctx,x+9,y+6,2,2,'#9ac5b5');
}
function drawHouse(h){let x=h.x,y=h.y,w=h.w,ww=Math.round(w/2),wallTop=y-32,left=x-ww,right=x+ww,base=y+26,roofTop=y-61;let theme=h.theme,roof=theme==='shop'?'#a8583d':theme==='eat'?'#6f8b86':theme==='hall'?'#8d674c':'#c3a064',roofDark=theme==='shop'?'#713b2e':theme==='eat'?'#476963':theme==='hall'?'#654737':'#957345',wall=theme==='shop'?'#e9ca8f':theme==='hall'?'#e7dbac':theme==='eat'?'#e1c294':'#c19b62';
 oval(ctx,x+7,base+3,ww+10,12,'#46674755');rect(ctx,left+5,wallTop,w-10,57,wall);rect(ctx,left+5,wallTop,5,57,'#856744');rect(ctx,right-10,wallTop,5,57,'#987749');rect(ctx,left+4,base-5,w-8,7,'#765b3b');
 for(let j=left+12;j<right-7;j+=6)line(ctx,j,wallTop+12,j,base-5,theme.startsWith('nipa')?'#a08250':'#c2a776',1);
 for(let j=wallTop+19;j<base-5;j+=10)line(ctx,left+9,j,right-10,j,theme.startsWith('nipa')?'#d0ae76':'#dfc89e',1);
 // front porch door and windows
 rect(ctx,x-10,y-2,20,27,'#76573f');rect(ctx,x-7,y+1,14,23,'#5b513b');rect(ctx,x+3,y+12,2,2,'#e1c58c');
 for(const side of [-1,1]){let wx=x+side*(ww*.57)-8;rect(ctx,wx-2,y+1,20,17,'#806445');rect(ctx,wx,y+3,16,13,'#476d60');rect(ctx,wx+7,y+3,2,13,'#cfac72');rect(ctx,wx,y+9,16,2,'#cfac72');rect(ctx,wx-3,y+17,22,2,'#ac8959')}
 // roof with overlapping corrugation/thatch 
 poly(ctx,[[left-10,y-20],[x-6,roofTop],[x+5,roofTop],[right+10,y-20]],roofDark);poly(ctx,[[left-7,y-23],[x,roofTop-3],[right+7,y-23]],roof);
 for(let j=0;j<7;j++){let yy=roofTop+4+j*5,half=(yy-roofTop+4)*ww/(roofTop<0?44:39);half=Math.min(ww+5,half);line(ctx,x-half,yy,x+half,yy,theme.startsWith('nipa')?'#b18d51':roofDark,1);for(let k=-half+5;k<half;k+=9)rect(ctx,x+k,yy-2,5,1,theme.startsWith('nipa')?'#d7b67a':(theme==='shop'?'#c87b52':'#9bab91'))}
 rect(ctx,left-8,y-24,w+16,4,roofDark);rect(ctx,left-6,y-20,w+12,2,'#e1c092');rect(ctx,x-6,roofTop-4,12,3,'#d5ad72');
 rect(ctx,x-14,base,28,4,'#8c7150');rect(ctx,x-18,base+4,36,4,'#b0986a');
 if(theme==='shop'){rect(ctx,left+6,y-9,w-12,12,'#567b54');rect(ctx,left+8,y-7,w-16,8,'#f1db9a');ctx.fillStyle='#47603e';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText('SARI-SARI',x,y-1);for(let i=0;i<3;i++){rect(ctx,left+11+i*8,y+21,6,4,['#a26940','#65834f','#c3b053'][i])}}
 if(theme==='eat'){rect(ctx,x-29,y-8,58,10,'#ddc28a');ctx.fillStyle='#6c5038';ctx.font='bold 6px sans-serif';ctx.textAlign='center';ctx.fillText('KUSINA NI LILA',x,y-1);for(let j=0;j<9;j++)rect(ctx,left+4+j*12,y+17,7,4,j%2?'#e6be71':'#9e7653')}
 if(theme==='hall'){rect(ctx,x-31,y-8,62,10,'#e8d29f');ctx.fillStyle='#5f6145';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText('BARANGAY HALL',x,y-1);line(ctx,right+7,y+25,right+7,y-35,'#c9c5a3',2);rect(ctx,right+8,y-35,17,6,'#395d87');rect(ctx,right+8,y-29,17,6,'#af5e47');poly(ctx,[[right+8,y-35],[right+14,y-29],[right+8,y-23]],'#f7e7b6')}
}
function drawTree(t){let {x,y,type}=t;let fade=player.y<y&&player.y>y-48&&Math.abs(player.x-x)<28;ctx.save();if(fade)ctx.globalAlpha=.5;oval(ctx,x+5,y+3,30,8,'#4b795052');
 if(type==='palm'){poly(ctx,[[x-4,y],[x-2,y-31],[x+5,y-57],[x+9,y-57],[x+3,y-29],[x+5,y]],'#947047');line(ctx,x-1,y-3,x+4,y-54,'#c1a16b',2);for(let i=0;i<6;i++){let yy=y-5-i*8;line(ctx,x-2+(i*.7),yy,x+5+(i*.5),yy-1,'#7e6342',1)}
 const cy=y-55,cx=x+7;for(let i=0;i<8;i++){let angle=i*Math.PI/4-.15;let dx=Math.cos(angle)*35,dy=Math.sin(angle)*15;poly(ctx,[[cx,cy],[cx+dx*.5,cy+dy*.5-7],[cx+dx,cy+dy],[cx+dx*.65,cy+dy+5],[cx+dx*.3,cy+dy*.25+3]],i%2?'#3e754b':'#528b4d');line(ctx,cx,cy,cx+dx*.89,cy+dy,'#79a358',1)}
 oval(ctx,cx,cy+4,5,4,'#a3834c');rect(ctx,cx-2,cy+2,3,3,'#c0a060')}
 else{rect(ctx,x-4,y-28,8,28,'#785e3d');rect(ctx,x-2,y-25,2,23,'#ad8958');poly(ctx,[[x-1,y-17],[x-14,y-30],[x-10,y-33],[x+3,y-23]],'#8d7047');const layers=[[-15,-30,19,17],[15,-31,20,16],[-5,-49,22,18],[8,-42,23,20],[-24,-42,16,13],[25,-40,13,13]];for(let [dx,dy,rx,ry] of layers)oval(ctx,x+dx,y+dy,rx,ry,'#3e754a');for(let [dx,dy,rx,ry] of layers)oval(ctx,x+dx-2,y+dy-4,rx-2,ry-2,'#5a9250');for(let [dx,dy,rx,ry] of layers){oval(ctx,x+dx-4,y+dy-8,rx*.6,ry*.5,'#7dae5b');rect(ctx,x+dx+3,y+dy+2,3,3,'#d8be60');rect(ctx,x+dx-6,y+dy+5,2,3,'#dba65a')}}
 ctx.restore()}
function drawBamboo(t){let {x,y}=t;oval(ctx,x,y+3,11,4,'#4d74517c');for(let j=0;j<5;j++){let dx=(j-2)*4,hh=22+(j%3)*8;rect(ctx,x+dx,y-hh,3,hh,'#507c45');rect(ctx,x+dx,y-hh,1,hh,'#a3bd67');for(let z=5;z<hh;z+=7)rect(ctx,x+dx,y-z,3,1,'#344f3b');for(let z=8;z<hh;z+=10)poly(ctx,[[x+dx,y-z],[x+dx+((j%2)?9:-8),y-z-5],[x+dx+((j%2)?7:-7),y-z+1]],'#7eaa55')}}
function drawBalete(){let x=943,y=310;oval(ctx,x,y+7,53,16,'#47674888');for(let i=-2;i<=2;i++){let dx=i*9;poly(ctx,[[x+dx,y],[x+dx-5,y-36],[x+dx*.8,y-69],[x+dx+9,y-55],[x+dx+5,y-11],[x+dx+18,y+10]],i%2?'#8e7552':'#6e593b');line(ctx,x+dx,y-46,x+dx+3,y-5,'#b49a69',2)}for(let [dx,dy,rx,ry] of [[-35,-49,30,22],[31,-49,36,25],[0,-72,41,29],[-16,-66,28,27],[17,-63,34,24]]){oval(ctx,x+dx,y+dy,rx,ry,'#315e47');oval(ctx,x+dx-2,y+dy-5,rx-2,ry-3,'#487d4b');oval(ctx,x+dx-9,y+dy-9,rx*.6,ry*.55,'#67994f')}for(let i=0;i<6;i++){let xx=x-35+i*14;line(ctx,xx,y-47,xx+(i%2?4:-4),y-9,'#a48c57',1.5)}
 if(s.time>=1080||s.spirit){for(let i=0;i<11;i++){let a=elapsed*.5+i*2.4;let xx=x+Math.sin(a)*(30+i*2),yy=y-20+Math.cos(a*1.2)*24;oval(ctx,xx,yy,6,6,'#d9ed7850');rect(ctx,xx-1,yy-1,3,3,'#f8ef99')}}
}
function drawBridge(){let yy=328,xx=754+Math.sin(yy*.015)*12,len=84;oval(ctx,xx+len/2,yy+9,len/2,6,'#42656355');if(s.bridge){for(let i=0;i<14;i++){rect(ctx,xx+i*6,yy-13,5,24,i%2?'#bc975d':'#d2b078');rect(ctx,xx+i*6,yy-13,5,2,'#e4c38a');rect(ctx,xx+i*6,yy+9,5,3,'#8b6b47')}for(let y of [yy-16,yy+13]){line(ctx,xx,y,xx+len,y,'#9b7546',3);for(let i=0;i<4;i++)rect(ctx,xx+i*28,y-2,3,7,'#795a3d')}}
 else{for(let i=0;i<14;i++)if(i<4||i>10){rect(ctx,xx+i*6,yy-12,5,24,'#9d8054');line(ctx,xx+i*6,yy-11,xx+i*6+4,yy+11,'#685e44',1)}line(ctx,xx,yy-16,xx+27,yy-16,'#87714d',3);line(ctx,xx+66,yy-16,xx+84,yy-16,'#87714d',3)}}
function drawWell(){let x=445,y=286;oval(ctx,x,y+4,16,6,'#4e71545c');oval(ctx,x,y,13,8,'#80765b');rect(ctx,x-13,y-8,26,9,'#aaa386');oval(ctx,x,y-8,13,7,'#d3c6a0');oval(ctx,x,y-8,9,4,'#5d8482');rect(ctx,x-12,y-26,3,18,'#7d5a3b');rect(ctx,x+9,y-26,3,18,'#7d5a3b');poly(ctx,[[x-17,y-25],[x,y-40],[x+17,y-25]],'#b79055');line(ctx,x-17,y-25,x+17,y-25,'#6e5537',2)}
function drawPerson(n,isPlayer=false){let x=Math.round(n.x),y=Math.round(n.y),walking=isPlayer&&player.walk,phase=walking?Math.sin(elapsed*13):0;let skin=isPlayer?'#daa77c':n.skin,shirt=isPlayer?'#d8a04f':n.shirt,hair=isPlayer?'#453831':n.hair;oval(ctx,x+1,y+1,8,3,'#45684475');rect(ctx,x-5,y-6,4,6+(phase>0?2:0),'#3c5d54');rect(ctx,x+1,y-6,4,6+(phase<0?2:0),'#3c5d54');rect(ctx,x-6,y-1+(phase>0?2:0),5,2,'#654b37');rect(ctx,x+1,y-1+(phase<0?2:0),5,2,'#654b37');
 rect(ctx,x-6,y-15,12,11,shirt);rect(ctx,x-6,y-15,3,10,'#7b624b55');rect(ctx,x+4,y-14,2,8,'#fff2b044');rect(ctx,x-9,y-13,3,8,skin);rect(ctx,x+6,y-13,3,8,skin);rect(ctx,x-7,y-24,14,11,hair);rect(ctx,x-6,y-22,12,9,skin);rect(ctx,x-7,y-25,14,5,hair);rect(ctx,x-8,y-21,3,8,hair);if(isPlayer){rect(ctx,x-8,y-26,16,3,'#d6b975');rect(ctx,x-11,y-23,22,2,'#b7985a');rect(ctx,x-5,y-27,10,2,'#e9ce89')}
 const side=isPlayer&&player.dir===-1?-2:isPlayer&&player.dir===1?2:0;if(!(isPlayer&&player.dir===2)){rect(ctx,x-3+side,y-19,1,2,'#3c352e');rect(ctx,x+2+side,y-19,1,2,'#3c352e');rect(ctx,x-1+side,y-15,3,1,'#a87355')}else rect(ctx,x-6,y-22,12,9,hair);
 if(isPlayer){rect(ctx,x-3,y-14,2,9,'#c09456');rect(ctx,x+3,y-14,2,9,'#b88e50')}
}
function label(text,x,y,color='#fff4ce'){ctx.font='bold 8px system-ui';ctx.textAlign='center';let ww=ctx.measureText(text).width+8;rect(ctx,x-ww/2,y-9,ww,12,'#304a39dd');ctx.fillStyle=color;ctx.fillText(text,Math.round(x),Math.round(y))}
function lanterns(){let spots=[{x:473,y:307},{x:622,y:307},{x:472,y:366},{x:624,y:367}];for(let i=0;i<spots.length;i++){let {x,y}=spots[i];rect(ctx,x-1,y-28,2,28,'#88683f');rect(ctx,x-5,y-31,10,7,s.donations>=3?'#e4bd5e':'#a68d57');rect(ctx,x-5,y-32,10,2,'#6d5f41');if(s.donations>=3&&s.time>=1080)oval(ctx,x,y-27,13,13,'#ffdb7660')}
 for(let [a,b] of [[spots[0],spots[1]],[spots[2],spots[3]]]){line(ctx,a.x,a.y-28,b.x,b.y-28,'#8b7651',1);for(let i=1;i<11;i++){let x=a.x+(b.x-a.x)*i/11,y=a.y-27;poly(ctx,[[x-4,y],[x+5,y],[x,y+7]],['#dc9c63','#d6bc6b','#839e77','#c36d58','#73909b'][i%5])}}
}
function drawFountain(){let x=563,y=329;oval(ctx,x,y+5,14,5,'#887d60');oval(ctx,x,y,14,10,'#adac99');oval(ctx,x,y,10,7,'#70aeb0');rect(ctx,x-2,y-11,4,11,'#b9bda7');oval(ctx,x,y-10,6,3,'#b7d6c6');line(ctx,x-3,y-9,x-7,y-3,'#c9e2cd');line(ctx,x+3,y-9,x+6,y-3,'#c9e2cd')}
function drawSign(x,y){rect(ctx,x-1,y-13,3,14,'#78583c');rect(ctx,x-10,y-19,20,9,'#b28c55');rect(ctx,x-9,y-18,18,2,'#d2ae6b');rect(ctx,x+3,y-15,4,1,'#644e37');rect(ctx,x+6,y-16,2,3,'#644e37')}
function draw(){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#86ad65';ctx.fillRect(0,0,cvs.width,cvs.height);ctx.imageSmoothingEnabled=false;ctx.setTransform(zoom,0,0,zoom,-Math.round(camera.x*zoom),-Math.round(camera.y*zoom));ctx.drawImage(ground,0,0);
 // water ripples
 for(let i=0;i<24;i++){let y=140+i*28,x=772+Math.sin(y*.015)*12+(i*13%37)+Math.sin(elapsed*.9+i)*3;line(ctx,x,y,x+6+(i%3)*3,y,'#b2d8cb88',1)}
 for(let i=0;i<s.plots.length;i++)drawPlot(s.plots[i],i);
 drawBridge();drawFountain();drawWell();drawSign(340,355);drawSign(742,314);lanterns();
 for(let f of forages){if(s.gathered[f.id])continue;oval(ctx,f.x,f.y+2,5,2,'#58774c');if(f.item==='mango'){oval(ctx,f.x,f.y-2,4,5,'#d5a754');rect(ctx,f.x-1,f.y-7,2,3,'#72a050')}else if(f.item==='shell'){poly(ctx,[[f.x-5,f.y+2],[f.x-5,f.y-2],[f.x,f.y-6],[f.x+5,f.y-2],[f.x+4,f.y+2]],'#e4c6a1');line(ctx,f.x,f.y-4,f.x,f.y+1,'#b89c7c')}else{rect(ctx,f.x,f.y-4,1,6,'#4c874e');oval(ctx,f.x,f.y-5,4,3,'#fff3c4');rect(ctx,f.x-1,f.y-6,2,2,'#d7b775')}}
 // Depth sorting gives the village a layered, walkable quality.
 let drawables=[...houses.map(h=>({y:h.y+26,fn:()=>drawHouse(h)})),...treeProps.map(t=>({y:t.y,fn:()=>drawTree(t)})),...bamboos.filter(b=>!s.gathered[b.id]).map(b=>({y:b.y,fn:()=>drawBamboo(b)})),{y:310,fn:drawBalete},...npcs.map(n=>{let p=npcPosition(n);return {y:p.y,fn:()=>{drawPerson({...n,...p});if(dist(player,p)<95||n.id==='lola'&&!s.metLola||n.id==='nestor'&&s.harvested>=2&&!s.bridge)label(n.name,p.x,p.y-31);if(n.id==='lola'&&!s.metLola||n.id==='nestor'&&s.harvested>=2&&!s.bridge){rect(ctx,p.x-3,p.y-52,6,8,'#e8ba54');ctx.fillStyle='#694d2b';ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText('!',p.x,p.y-45)}}}}),{y:player.y,fn:()=>drawPerson(player,true)}];
 drawables.sort((a,b)=>a.y-b.y).forEach(o=>o.fn());
 // Fish dock, bench.
 rect(ctx,724,484,23,5,'#a28251');rect(ctx,724,489,23,3,'#7c6442');rect(ctx,728,491,2,4,'#6a573b');rect(ctx,742,491,2,4,'#6a573b');
 if(path.length){let t=path[path.length-1];ctx.strokeStyle='#fff4be';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(t.x,t.y,7+Math.sin(elapsed*5)*2,4,0,0,Math.PI*2);ctx.stroke()}
 let t=near(38);if(t&&!uiOpen){oval(ctx,t.x,t.y+3,9,3,'#fff0b940');ctx.strokeStyle='#f9e3a4';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(t.x,t.y+3,9,4,0,0,Math.PI*2);ctx.stroke()}
 ctx.setTransform(1,0,0,1,0,0);
 if(s.time>=1080){ctx.fillStyle='rgba(34,53,91,.30)';ctx.fillRect(0,0,cvs.width,cvs.height)}else if(s.time>=960){ctx.fillStyle='rgba(230,132,61,.08)';ctx.fillRect(0,0,cvs.width,cvs.height)}
 if(s.weather==='rain'){ctx.strokeStyle='#c6e0d866';ctx.lineWidth=1;for(let i=0;i<80;i++){let x=(i*83+elapsed*220)%cvs.width,y=(i*111+elapsed*440)%cvs.height;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+6,y+13);ctx.stroke()}}
}
function passable(x,y){if(x<22||y<162||x>W-22||y>H-22)return false;if(inRiver(x,y)&&!(s.bridge&&Math.abs(y-328)<12))return false;
 if(!s.bridge&&x>753&&x<833&&Math.abs(y-328)<18)return false;
 for(let h of houses)if(x>h.x-h.w/2+2&&x<h.x+h.w/2-2&&y>h.y-36&&y<h.y+27)return false;
 if(Math.hypot(x-445,y-284)<11||Math.hypot(x-563,y-329)<12)return false;
 return true}
const GRID=8,COLS=Math.ceil(W/GRID),ROWS=Math.ceil(H/GRID);
function findPath(goal){let sx=clamp(Math.round(player.x/GRID),0,COLS-1),sy=clamp(Math.round(player.y/GRID),0,ROWS-1),gx=clamp(Math.round(goal.x/GRID),0,COLS-1),gy=clamp(Math.round(goal.y/GRID),0,ROWS-1);
 // Locate a free adjacent destination when a building or tree is tapped.
 if(!passable(gx*GRID,gy*GRID)){let best=null,dd=Infinity;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){let x=gx+i,y=gy+j;if(passable(x*GRID,y*GRID)){let d=Math.hypot(x*GRID-goal.x,y*GRID-goal.y);if(d<dd){dd=d;best={x,y}}}}if(!best)return null;gx=best.x;gy=best.y}
 let start=sy*COLS+sx,end=gy*COLS+gx,prev=new Int32Array(COLS*ROWS).fill(-1),q=new Int32Array(COLS*ROWS),head=0,tail=0;q[tail++]=start;prev[start]=start;
 while(head<tail){let cur=q[head++];if(cur===end)break;let x=cur%COLS,y=Math.floor(cur/COLS);for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=COLS||ny>=ROWS)continue;let ni=ny*COLS+nx;if(prev[ni]!==-1||!passable(nx*GRID,ny*GRID))continue;prev[ni]=cur;q[tail++]=ni}}
 if(prev[end]===-1)return null;let raw=[];for(let k=end;k!==start;k=prev[k])raw.push({x:(k%COLS)*GRID,y:Math.floor(k/COLS)*GRID});raw.reverse();
 // Compress runs into waypoints, preserving corners and walkability.
 let result=[],lastDir=null;for(let i=0;i<raw.length;i++){let p=raw[i],p0=i?raw[i-1]:{x:sx*GRID,y:sy*GRID},dr=[Math.sign(p.x-p0.x),Math.sign(p.y-p0.y)].join(',');if(lastDir!==null&&dr!==lastDir)result.push(p0);lastDir=dr}if(raw.length)result.push(raw[raw.length-1]);return result}
function moveTo(goal,target){if(uiOpen)return;if(target&&dist(player,target)<30){interact(target);return}let targetGoal={x:goal.x,y:goal.y};if(target?.type==='npc')targetGoal.y+=16;let p=findPath(targetGoal);if(p===null){notify(!s.bridge&&goal.x>800?'The bridge needs repair first.':'There is no path there.');return}path=p;pending=target||null;if(!path.length&&pending){let t=pending;pending=null;if(dist(player,t)<40)interact(t)}}
function tapWorld(e){if(uiOpen)return;let b=cvs.getBoundingClientRect(),x=(e.clientX-b.left)*cvs.width/b.width/zoom+camera.x,y=(e.clientY-b.top)*cvs.height/b.height/zoom+camera.y,t=null;
 let np=npcs.map(n=>({...n,...npcPosition(n),type:'npc'})).find(n=>Math.abs(n.x-x)<13&&y>n.y-29&&y<n.y+8);if(np)t=np;
 if(!t){let h=houses.find(h=>x>h.x-h.w/2-8&&x<h.x+h.w/2+8&&y>h.y-62&&y<h.y+32);if(h)t={...h.door,type:'house',id:h.id,name:h.name}}
 if(!t){let pp=plots.find(p=>Math.abs(x-p.x)<15&&Math.abs(y-p.y)<15);if(pp)t=pp}
 if(!t){let b=bamboos.find(v=>!s.gathered[v.id]&&Math.abs(x-v.x)<13&&y>v.y-41&&y<v.y+7);if(b)t=b}
 if(!t&&x>900&&x<990&&y>223&&y<337)t=specials[2];
 if(!t)t=[...forages.filter(f=>!s.gathered[f.id]),...specials].sort((a,b)=>dist(a,{x,y})-dist(b,{x,y})).find(t=>dist(t,{x,y})<17);
 if(t)moveTo(t,t);else moveTo({x,y},null)}
cvs.addEventListener('pointerdown',tapWorld);
function resetStick(){$('joystick').querySelector('.stick').style.transform='translate(0px,0px)'}
function joyUpdate(e){let r=$('joystick').getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.hypot(dx,dy),max=r.width*.27;joy={x:dx/Math.max(l,max),y:dy/Math.max(l,max)};let m=Math.min(1,max/Math.max(1,l));$('joystick').querySelector('.stick').style.transform='translate('+dx*m+'px,'+dy*m+'px)';path=[];pending=null}
let joyPointer=null;
function clearJoystick(){joyPointer=null;joy={x:0,y:0};resetStick()}
window.RoninMobileInput.bindPointers($('joystick'),{down:e=>{if(joyPointer!==null||uiOpen)return false;e.preventDefault();joyPointer=e.pointerId;joyUpdate(e)},move:e=>{if(e.pointerId===joyPointer)joyUpdate(e)},up:e=>{if(e.pointerId===joyPointer)clearJoystick()},cancel:e=>{if(e.pointerId===joyPointer)clearJoystick()}});
document.addEventListener('ronin:input-reset',()=>{keys={};clearJoystick();save()});
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(k==='escape'){if(uiOpen)closePanel();else menu();return}if(uiOpen||e.target?.closest?.('button,input,select,textarea,[contenteditable]'))return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[k]=true;if(!e.repeat&&(k==='e'||k===' '))interact(near(38));if(!e.repeat&&k==='i')inventory();if(!e.repeat&&k==='m')mapMenu();if(!e.repeat&&Number(k)>=1&&Number(k)<=5)selectTool(tools[Number(k)-1][0])});window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});window.addEventListener('blur',()=>{keys={};joy={x:0,y:0};resetStick();save()});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys={};joy={x:0,y:0};resetStick();save()}});window.addEventListener('pagehide',save);
// Gameplay-only browser gesture handling is supplied by the shared Ronin mobile-input runtime.
function resize(){let r=cvs.getBoundingClientRect();vw=Math.max(1,Math.round(r.width));vh=Math.max(1,Math.round(r.height));cvs.width=vw;cvs.height=vh;zoom=vw<=680?Math.max(1.45,Math.min(1.8,vw/235)):Math.max(1.45,Math.min(2.2,Math.min(vw/620,vh/370)));camera.x=clamp(player.x-vw/(2*zoom),0,Math.max(0,W-vw/zoom));camera.y=clamp(player.y-vh/(2*zoom),0,Math.max(0,H-vh/zoom));ctx.imageSmoothingEnabled=false}window.addEventListener('resize',resize);resize();
function update(dt){if(!uiOpen){let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy.x,dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+joy.y;let len=Math.hypot(dx,dy);player.walk=false;
 if(len>.07){path=[];pending=null;let speed=101*dt;dx=dx/Math.max(1,len)*speed;dy=dy/Math.max(1,len)*speed;if(passable(player.x+dx,player.y))player.x+=dx;if(passable(player.x,player.y+dy))player.y+=dy;player.walk=true}
 else if(path.length){let p=path[0],dd=dist(p,player),spd=108*dt;if(dd<=spd+.1){player.x=p.x;player.y=p.y;path.shift();if(!path.length&&pending){let t=pending;pending=null;if(dist(t,player)<45)interact(t);else notify('Come a little closer.')}}else{dx=(p.x-player.x)/dd*spd;dy=(p.y-player.y)/dd*spd;player.x+=dx;player.y+=dy;player.walk=true}}
 if(player.walk){if(Math.abs(dx)>Math.abs(dy))player.dir=dx<0?-1:1;else player.dir=dy<0?2:0;pulse+=dt;if(pulse>=6){pulse=0;s.time=Math.min(1350,s.time+3);updateHUD()}}}
 let aimX=clamp(player.x-vw/(2*zoom),0,Math.max(0,W-vw/zoom)),aimY=clamp(player.y-vh/(2*zoom),0,Math.max(0,H-vh/zoom));camera.x+=(aimX-camera.x)*Math.min(1,dt*8);camera.y+=(aimY-camera.y)*Math.min(1,dt*8);
 let t=near(38),labelText='Interact',ic='✋',hint='Tap the ground to walk · tap people and objects to interact';
 if(t){hint=t.name;if(t.type==='plot'){let p=s.plots[t.index];if(p.crop){labelText=p.growth>=crops[p.crop].days?'Harvest':p.watered?'Check':'Water';ic=p.growth>=crops[p.crop].days?'✋':'💧';hint=crops[p.crop].name+' · '+(p.growth>=crops[p.crop].days?'Ready to harvest':p.watered?'Watered': 'Needs water')}else {labelText=p.tilled?'Plant':'Till';ic=p.tilled?'🌱':'⛏';hint=p.tilled?'Empty garden plot':'Untilled garden plot'}}
 else if(t.type==='bamboo'||t.type==='forage'){labelText='Gather';ic='✋'}else if(t.type==='npc'){labelText='Talk';ic='💬'}else if(t.type==='house'){labelText='Enter';ic='⌂'}else if(t.type==='fish'){labelText='Fish';ic='🎣'}else if(t.type==='tree'){labelText='Explore';ic='✦'}}
 if($('hint').textContent!==hint)$('hint').textContent=hint;if($('actionLabel').textContent!==labelText)$('actionLabel').textContent=labelText;if($('actionIcon').textContent!==ic)$('actionIcon').textContent=ic;
 let area=player.x>828?'The Balete Grove':player.x<400&&player.y<505?'Hacienda ng Sampaguita':player.y>400&&player.x>650?'Sampaguita River':player.y>420?'Barangay Gardens':'Barangay Plaza';if($('area').textContent!==area)$('area').textContent=area;
}
function frame(now){let dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;elapsed+=dt;update(dt);draw();if(now-lastAutosave>8000){save();lastAutosave=now}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
if(saveWarning){
 openPanel('<h2>Saving paused</h2><p>'+saveWarning+' You can play temporarily. Progress will not be saved. To replace an incompatible save, use Start over in the menu.</p>');
 button('Play temporarily',closePanel);
}
