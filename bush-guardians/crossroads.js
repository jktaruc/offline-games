'use strict';
// A fork changes the first wave of the next region. Route offers are saved before
// the panel opens. Neither inspecting them nor previewing the Atlas rolls combat dice.
const routes={
 cave:{name:'Crystal cave',tag:'Treasure',text:'Touch 3 crystals before they sink. Watch for cave-ins.',reward:'45 seeds before bonuses',tip:'Collect the 3 crystals before time runs out'},
 rescue:{name:'Hidden glade',tag:'Rescue',text:'Dodge through both locks, then touch the cage.',reward:'A companion and 3 HP',tip:'Dodge through both locks, then touch the cage'},
 market:{name:'Lantern market',tag:'Trade',text:'Trade this run’s seeds with Pip. Check prices before buying.',reward:'Choose one supply',tip:'Trade with Pip'},
 hunt:{name:'Ember den',tag:'Elite hunt',text:'Break the crowned brute’s armour and defeat it before time runs out.',reward:'12% stronger attacks this run',tip:'Bring down the crowned brute'}
};
const works=[
 ['Wayfinder posts','book',375,'Swap one route offer per campaign.'],
 ['Market awnings','camp',650,'Pay 5 fewer seeds at every Lantern market.'],
 ['Firefly garden','wing',950,'Gain 6 extra seconds for timed routes.']
];
function buildWork(p,i){
 const work=works[i];if(!work||p.works?.includes(i)||p.seeds<work[2])return false;
 (p.works??=[]).push(i);p.seeds-=work[2];return true
}
function campaign(r){return r.mode==='story'||r.mode==='wild'||r.mode==='legend'}
function routeSetup(r,p){
 if(!campaign(r))return;
 r.travel={taken:[],found:[],known:(p.paths||[]).slice(),works:(p.works||[]).slice(),fork:null}
}
function mergedPaths(p,r){
 return [...new Set([...(p.paths||[]),...(r?.travel?.found||[])])].filter(k=>routes[k])
}
function prepareFork(r){
 if(!campaign(r)||r.phase!=='region'||r.wave>=19)return;
 if(!r.travel)routeSetup(r,{});
 const v=r.travel;
 if(v.fork)return;
 // Include one unexplored destination whenever possible.
 const available=Object.keys(routes).filter(k=>!v.taken.includes(k));
 const novel=available.filter(k=>!v.known.includes(k));
 const first=randomOf(r,novel.length?novel:available);
 const second=randomOf(r,available.filter(k=>k!==first));
 v.fork=[first,second];v.spares=available.filter(k=>!v.fork.includes(k))
}
function swapFork(r){
 const v=r.travel;
 if(r.phase!=='region'||!v?.fork||v.swapped||!v.works.includes(0)||!v.spares.length)return false;
 v.swapped=true;v.fork[1]=v.spares.shift();return true
}
function stallGoods(r){
 const discount=r.travel?.works.includes(1)?5:0;
 return [
  ['heart','Bush tucker',18,'Recover up to 5 HP.',r.p.hp<r.p.max],
  ['dice','Lucky coin',28,'Gain 2 extra gift rerolls.',true],
  ['shield','Ironbark charm',40,'Gain 2 max HP and heal 2 HP.',true]
 ].map(([icon,name,cost,desc,ok])=>({icon,name,cost:cost-discount,desc,ok:ok&&harvest(r)>=cost-discount}))
}
function takeRoute(r,kind,goods){
 if(r.phase!=='region'||!campaign(r)||!r.travel?.fork?.includes(kind))return false;
 const v=r.travel;
 if(kind==='market'){
  if(!Number.isInteger(goods))return false;
  const item=stallGoods(r)[goods];
  if(!item?.ok)return false;
  r.spent=(r.spent||0)+item.cost;
  if(goods===0)heal(r,5);else if(goods===1)r.rerolls+=2;else{r.p.max+=2;heal(r,2)}
 }
 v.pending=kind;v.taken.push(kind);takeChoice(r,0);return true
}
function routeLimit(v,kind){return (kind==='hunt'?25:24)+(v.works.includes(2)?6:0)}
function routeStart(r){
 const v=r.travel;if(!v)return;
 v.fork=null;v.active=null;
 if(!v.pending)return;
 const kind=v.pending;v.pending=null;
 const a=v.active={kind,left:routeLimit(v,kind),status:'open',marks:[]};
 if(kind==='cave'){
  const side=roll(r)<.5?1:-1;
  a.marks=[[129,-103],[-143,-50],[56,148]].map(([x,y])=>({x:W/2+x*side,y:H/2+y}));
  a.next=1.8;
  for(const m of a.marks)area(r,m.x,m.y,41,'#ff7155',1.9)
 }
 if(kind==='rescue'){
  a.marks=[{x:W/2-112,y:H/2-8},{x:W/2+112,y:H/2-8}];
  a.cage={x:W/2,y:H/2-131};a.pal=r.region
 }
 if(kind==='hunt'){
  const e=spawnMob(r,'snapper');
  e.elite=true;e.brute=true;e.sigil='guard';e.armour=2;e.hp=e.max=(46+12*r.region)*(r.mode==='legend'?1.55:r.mode==='wild'?1.33:1)*healthScale(r);
  e.r=20;e.size=43;e.v*=.9;a.id=e.id
 }
 if(kind==='market'){completePath(r);return}
 announce(r,routes[kind].tip,3)
}
function completePath(r){
 const v=r.travel,a=v.active;
 if(!a||a.status!=='open')return;
 a.status='won';v.found.push(a.kind);
 if(a.kind==='cave')addSeed(r,45);
 if(a.kind==='rescue'){
  if(!r.pals.includes(a.pal))r.pals.push(a.pal);
  heal(r,3)
 }
 if(a.kind==='hunt'){v.power=true;compute(r)}
 const text=a.kind==='rescue'?pals[a.pal][0]+' rescued!':a.kind==='market'?'Supplies packed!':routes[a.kind].reward;
 effect(r,'ascend',r.p,.85,{color:'#6cffd3'});sound('clear');announce(r,'Route complete · '+text,2.6)
}
function routeTick(r,dt){
 const a=r.travel?.active;
 if(!a||a.status!=='open')return;
 a.left-=dt;
 if(a.left<=0){
  a.status='missed';announce(r,'Time up · Survive the wave',2);return
 }
 if(a.kind==='hunt')return;
 if(a.kind==='cave'&&(a.next-=dt)<=0){
  a.next=3.1;
  const m=a.marks[0];if(m)area(r,m.x,m.y,45,'#ff7054',1.25);
  area(r,r.p.x,r.p.y,38,'#ff7456',1.28)
 }
 const rescue=a.kind==='rescue';
 for(let i=a.marks.length-1;i>=0;i--){
  let m=a.marks[i];if(dist(m,r.p)>(rescue?36:29)||rescue&&r.p.dash<=0)continue;
  a.marks.splice(i,1);sound('seed');effect(r,'ring',m,.4,{rad:49,color:'#79ffff'});
  if(rescue&&!a.marks.length)announce(r,'Cage open · Reach your friend!',2)
 }
 if(!a.marks.length&&(!rescue||dist(a.cage,r.p)<31))completePath(r)
}
function pathStatus(r){
 const a=r.travel?.active;
 if(!a)return '';
 if(a.status!=='open')return a.status==='won'?'Route clear':'Time up';
 const n=a.marks.length;
 return (a.kind==='hunt'?'Brute':a.kind==='cave'?'Gems '+(3-n)+'/3':n?'Locks '+(2-n)+'/2':'Cage')+' · '+Math.ceil(a.left)+'s'
}
// Each Monday UTC brings a fixed opponent, build, arena and danger pattern.
function weeklyTrial(now=Date.now()){
 const week=Math.floor((Math.floor(now/86400000)+3)/7),day=week*7-3;
 const date=n=>new Date(n*86400000).toISOString().slice(0,10);
 return {stamp:date(day),until:date(day+7),hero:(week*5+2)%9,evo:Math.floor(week/9)%3,region:week%4,
  hazard:Math.floor(week/4)%3,seed:Math.imul(week+71,2246822519)>>>0}
}
const trials=[
 ['Aftershocks','Sidestep two delayed eruptions every 6 seconds.'],
 ['Star shower','Move between the falling stars every 7 seconds.'],
 ['Crossfire','Find the gap in a ring of incoming shots every 8 seconds.']
];
function setupTrial(r,week){
 r.week=week;r.evo=week.evo;r.trialTimer=5;r.buffs={might:1,swift:1,reach:1,focus:1};
 if(evolved(r,0,0)){r.p.hp+=5;r.p.max+=5}
}
function trialTick(r,dt){
 if(!r.week||(r.trialTimer-=dt)>0)return;
 const {hazard}=r.week,p=r.p;
 r.trialTimer=6+hazard;
 if(hazard===0){
  area(r,p.x,p.y,57,'#ff7251',1.2);
  area(r,p.x+p.dx*92,p.y+p.dy*92,62,'#f08dfd',1.85)
 }else if(hazard===1){
  for(let i=0;i<5;i++)area(r,p.x+115*Math.cos(i*TAU/5),p.y+115*Math.sin(i*TAU/5),48,'#ff758a',1.34);
  area(r,p.x,p.y,48,'#ff758a',1.54)
 }else{
  const gap=roll(r)*TAU;
  for(let i=1;i<10;i++){
   const a=gap+i*TAU/10;
   hostile(r,{x:p.x+181*Math.cos(a),y:p.y+12+181*Math.sin(a)},a+Math.PI,88)
  }
 }
}
function recordTrial(p,r){
 if(!r.week||r.phase!=='won')return;
 const w=r.week.stamp,book=p.trials??={};
 const time=Math.max(.01,Math.round(r.total*100)/100);
 r.weekFirst=!book[w];r.weekRecord=!book[w]||time<book[w];
 if(r.weekRecord)book[w]=time;
 if(r.weekFirst)p.weekStars=(p.weekStars||0)+3
}
function eliteRole(r,e){
 if(!e.elite||r.assist||miniRun(r)||!r.region)return;
 e.sigil=['fan','flare','guard'][(e.id+r.wave)%3];
 if(e.sigil==='guard')e.armour=1
}
function eliteMove(r,e,dt){
 if(e.sigil==='flare'&&e.t>=(e.nextFlare||1.7)){
  area(r,e.x,e.y,58,'#ff6c50',1.16).nova=true;e.nextFlare=e.t+4.5
 }
}
function ghostStep(r,n){
 const p=r.p,old={x:p.x,y:p.y},c=heroes[9].color;
 const lenDir=len(p.dx,p.dy)||1;
 p.x=clamp(p.x+115*p.dx/lenDir,60,W-60);p.y=clamp(p.y+115*p.dy/lenDir,80,H-60);
 const dx=p.x-old.x,dy=p.y-old.y;
 for(let j=0;j<5;j++)effect(r,'echo',{x:old.x+dx*j/5,y:old.y+dy*j/5},.2+j*.045,{face:p.face});
 for(const e of r.mobs){
  const k=clamp(((e.x-old.x)*dx+(e.y-old.y)*dy)/(dx*dx+dy*dy||1),0,1);
  if(len(e.x-old.x-dx*k,e.y-old.y-dy*k)<56+e.r)hit(r,e,n*2.65,64)
 }
 effect(r,'ring',p,.45,{rad:60,color:c});p.inv=Math.max(p.inv,r.evo===0?1.35:.6);
 if(r.evo===1)ground(r,'star',old,104,.66,n*2);
 if(r.evo===2)shrapnel(r,12,n*.9,'#ffd25f')
}
// Artwork, menus and HUD. Only choosing an offer changes run state.
function routeArt(kind){
 return '<canvas class="vista" width="132" height="76" data-route="'+kind+'" aria-hidden="true"></canvas>'
}
function paintCards(root){
 root.querySelectorAll('[data-route]').forEach(c=>drawPathArt(c,c.dataset.route));
 root.querySelectorAll('[data-tiger]').forEach(c=>tigerPortrait(c.getContext('2d'),-1,talentSkin(profile,9)))
}
function routeBook(){
 const found=mergedPaths(profile,profile.run);
 return '<p class="atlasintro">After waves 5, 10 and 15 in a campaign, choose one of two paths. Collect all four tracks across runs to reveal a guardian.</p>'+
 '<div class="grid routegrid">'+Object.entries(routes).map(([k,d])=>'<section class="routecard '+k+'">'+routeArt(k)+
 '<div><em>'+(found.includes(k)?'✓ Track found':d.tag)+'</em><h3>'+d.name+'</h3><p>'+d.text+'</p><strong>'+d.reward+'</strong></div></section>').join('')+'</div>'+
 '<p class="caption">'+found.length+' / 4 tracks found</p>'+button('Recruitment mission','secret','minor')
}
function forkMenu(r){
 if(!r.travel?.fork){prepareFork(r);stash()}
 const v=r.travel,found=mergedPaths(profile,r),next=biomes[r.region+1];
 const actions={go:()=>{takeChoice(r,0);enterRun()},exit:()=>{stash();home()}};
 const choices=v.fork.map((kind,i)=>{
  const d=routes[kind],track=found.includes(kind);
  actions[kind]=()=>{
   if(kind==='market')return marketMenu(r);
   if(takeRoute(r,kind))enterRun()
  };
  const time=kind==='market'?'':routeLimit(v,kind)+'s · ';
  return button(routeArt(kind)+'<span><em>'+time+(track?'✓ Track found':d.tag)+'</em><b>'+d.name+'</b><small>'+d.text+'</small><strong>'+d.reward+'</strong></span>',kind,'routecard option '+kind)
 }).join('');
 let more='';
 if(!v.swapped&&v.works.includes(0)&&v.spares.length){
  more=button('Swap second route','swap','minor mini');
  actions.swap=()=>{if(swapFork(r)){stash();forkMenu(r)}}
 }
 const trail=biomes.map((b,i)=>'<span class="'+(i<=r.region?'restored':i===r.region+1?'coming':'')+'">'+relic(i<=r.region?'heart':['leaf','ember','frost','moon'][i])+'<b>'+b.name.split(' ')[0]+'</b></span>').join('');
 const body='<div class="trailmap">'+trail+'</div><p class="destination">'+biomes[r.region].end+'<br><strong>Next stop · '+next.name+'</strong></p>'+
 '<div class="grid routegrid">'+choices+'</div><div class="crossFoot"><p>'+found.length+' / 4 tracks · '+r.p.hp+' HP · '+harvest(r)+' seeds this run</p>'+
 '<div class="flex">'+more+button('Stay on main path','go','minor')+button('Save & exit','exit','minor mini')+'</div></div>';
 popup('between','Choose a route',body,actions,null,true,false,'.routecard')
}
function marketMenu(r){
 const actions={back:()=>forkMenu(r)},prices=stallGoods(r);
 const rows=prices.map(({icon,name,cost,desc,ok},i)=>{
  actions['item'+i]=()=>{if(takeRoute(r,'market',i))enterRun()};
  return option('item'+i,icon,name,desc,gold(cost),null,!ok)
 }).join('');
 const body=stack('<div class="pip">'+routeArt('market')+'</div><p>Buy one item to earn the market track. Pip takes payment from this run.</p>'+
  '<strong>'+harvest(r)+' seeds available · '+r.p.hp+' / '+r.p.max+' HP</strong>'+rows+button('Back to routes','back'));
 popup('market','Lantern market',body,actions,actions.back)
}
function routeReport(r){
 const v=r.travel;
 if(!v?.taken.length)return '';
 const found=v.found.map(k=>routes[k].name);
 return '<div class="routebrief">'+(found.length?'✓ '+found.join(' · '):'No route completed')+'<small>'+mergedPaths(profile,r).length+' / 4 tracks found'+(v.power?' · +12% attack':'')+'</small></div>'
}
function routeReminder(r){
 const a=r.travel?.active;if(!a)return '';
 const d=routes[a.kind];
 return '<div class="routebrief">'+d.name+' · '+pathStatus(r)+'<small>'+(a.status==='open'?d.tip:a.status==='won'?d.reward:'Continue to the next wave')+'</small></div>'
}
function worksMenu(actions,returnFn){
 return '<p class="atlasintro">Build permanent additions to your Sanctuary. Their benefits apply to new Expeditions and Wildfire runs.</p><div class="stack">'+
 works.map(([name,icon,cost,detail],i)=>{
  const owned=profile.works?.includes(i);
  actions['work'+i]=()=>{if(buildWork(profile,i)){save();cue('clear');sanctuary(3,returnFn);notify(name+' built!')}};
  return option('work'+i,icon,name,detail,owned?'✓ Built':'Build '+gold(cost),'',owned||profile.seeds<cost)
 }).join('')+'</div>'
}
function weeklyPreview(){
 const w=weeklyTrial(),b=biomes[w.region],best=profile.trials?.[w.stamp],h=heroes[w.hero];
 const html=stack('<div class="versus">'+showForm(w.hero,w.evo)+'<b>VS</b><canvas width="122" height="92" id="rival" aria-hidden="true"></canvas></div>'+
  '<p><strong>'+h.name+' · '+h.evos[w.evo][0]+'</strong><br>'+h.info+'</p>'+
  '<div class="pane"><strong>'+b.title+' · '+trials[w.hazard][0]+'</strong><p>'+trials[w.hazard][1]+'</p></div>'+
  '<p class="subline">Dodge the red lines and phase bursts. Fixed stats and gifts. Assist and talents are off. Loaned forms do not count as discoveries.</p>'+
  '<p class="tone">'+(best?'Best time · '+best.toFixed(2)+'s · 3 stars earned':'First win earns 3 stars')+'<br>Next challenge · '+w.until+' UTC</p>'+
  primary('Challenge boss','go'));
 popup('weekly','Weekly boss',html,{go:()=>{if(weeklyTrial().stamp!==w.stamp)return weeklyPreview();if(profile.guide)rules(true);else beginRun()}},pickMode);
 const rival=$('rival').getContext('2d');rival.imageSmoothingEnabled=false;
 sprite(rival,b.boss,61,86,54,.6,false,-1,0,2)
}
function weeklyReport(r){
 if(!r.week)return '';
 return '<div class="routebrief">'+(r.phase==='won'?(r.weekRecord?'New best · ':'Time · ')+r.total.toFixed(2)+'s':trials[r.week.hazard][1])+
  '<small>'+trials[r.week.hazard][0]+(profile.trials[r.week.stamp]?' · Best '+profile.trials[r.week.stamp].toFixed(2)+'s':'')+'</small></div>'
}
function drawObjectives(r,t,cam){
 const a=r.travel?.active;if(!a||a.status!=='open')return;
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 for(const m of a.marks){
  const x=Math.round(m.x),y=Math.round(m.y),b=y+Math.round(2*Math.sin(4*t+x));
  ellipse(x,y+3,14,5,'#081825ba');glow(x,b-10,26,'#44e7ff8c');
  circle(x,y,18+Math.sin(t*5)*2,'#8cffff',1.8);
  if(a.kind==='cave'){
   for(let i=0;i<=24;i++){
    const w=Math.floor(Math.min(10,1+i*.87,(25-i)*.7));
    box(x-w-1,b-24+i,2*w+3,2,'#101f47');
    box(x-w,b-24+i,w+1,1,i<10?'#eaffff':'#55fff7');
    box(x+1,b-24+i,w,1,i<10?'#24decf':'#306cdb')
   }
   shine(x+3,b-19,4);shine(x-10,b-25,3,'#a3fff4')
  }else{
   for(const side of [-1,1]){
    box(x+side*6-3,b-22,6,11,'#092039');box(x+side*6-1,b-21,3,9,'#87f7ff')
   }
   box(x-8,b-26,16,6,'#092039');box(x-5,b-24,11,4,'#7debf9');box(x-13,b-16,26,19,'#091d37');box(x-11,b-14,22,15,'#248ccb');box(x-11,b-14,22,3,'#b8ffff');
   box(x-3,b-10,6,5,'#08203d');box(x-1,b-6,3,5,'#08203d')
  }
  marker(m,r.p,cam,'#61ffff')
 }
 if(a.kind==='rescue'){
  const {x,y}=a.cage,open=!a.marks.length;
  const c=open?'#aaff99':'#ffce69';
  glow(x,y-12,37,open?'#8eff8c99':'#ffbf5580');
  box(x-17,y-26,34,28,'#37252b');box(x-19,y-28,38,5,c);box(x-18,y,36,5,c);
  ellipse(x,y-10,10,8,pals[a.pal][3]);box(x-5,y-12,3,4,'#161526');box(x+2,y-12,3,4,'#161526');
  if(!open)for(let i=-15;i<=15;i+=6)box(x+i,y-25,2,25,c);
  else{circle(x,y,23+Math.cos(t*5)*3,c);shine(x,y-37,6,c);marker(a.cage,r.p,cam,c)}
 }
 if(a.kind==='hunt'){const foe=r.mobs.find(e=>e.id===a.id);if(foe)marker(foe,r.p,cam,'#ff6458')}
}
function eliteMark(e,x,y){
 y-=e.size+16;
 if(e.brute){
  ctx.fillStyle='#43213d';ctx.fillRect(x-11,y-8,22,14);ctx.fillStyle='#ffd35a';ctx.fillRect(x-9,y-1,18,6);
  for(let j=-1;j<=1;j++)ctx.fillRect(x+j*7-2,y-6,4,8);
  ctx.fillStyle='#fe624b';ctx.fillRect(x-2,y-1,4,4)
 }else if(e.sigil==='flare')shine(x,y,5,'#ff735d');
 else if(e.sigil==='guard')shine(x,y,4,'#83d6ff');
 else shine(x,y,4);
 if(e.armour>0){circle(x,y+e.size*.6+12,e.r+4,'#88e8ff',2)}
}
