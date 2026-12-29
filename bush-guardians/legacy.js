'use strict';
// Each tale has two playable chapters, then a campfire ending that remains readable.
const guardianTales=[
 ['The door in the earth','Three taps come from behind a wall of stone. Wombat recognises the signal for a blocked tunnel.',
  'Break 8 sparkling objects with Quake or a dodge',8,r=>r.broken,
  'A family of pygmy possums slips out. Something much bigger is still knocking from beneath the grove.',
  'Defeat the Hollow Diprotodon twice',2,r=>r.seen.shade,
  'The knocking stops. Wombat leaves the door wide enough for the tallest guest. Three small taps mean supper now.'],
 ['The long way home','Kangaroo finds a strip of red cloth tied to a branch. A lost joey has been marking a trail across the gullies.',
  'Dodge 16 times',16,r=>r.dodges,
  'The trail ends at a cage. A paw pokes out and points to two more in the distance.',
  'Free 3 caged companions',3,r=>r.pals.length,
  'The joey races home with three friends. A red ribbon still flutters above each safe crossing.'],
 ['A borrowed voice','Cockatoo whistles for the flock. Only a crack of thunder answers. A swarm has stolen the birds’ calls.',
  'Defeat 35 Duskwings',35,r=>r.seen.bat,
  'Faint whistles rattle inside a storm cloud. Cockatoo climbs into the wind to sing louder than the thunder.',
  'Call Storm 24 times',24,r=>r.specials,
  'One voice breaks free, then a hundred. Now the flock starts every dawn with the sound of rain.'],
 ['Beneath the reeds','A trail of bubbles rises from a spring that ran dry years ago. Platypus dives to find the source.',
  'Send out 15 Riptides',15,r=>r.specials,
  'The spring is still flowing. Something coils around its mouth and turns the water bitter.',
  'Defeat the Billabong Leviathan',1,r=>r.seen.serpent,
  'Cool water wells up in the sanctuary. Platypus brings the first clear cup to the oldest gum.'],
 ['The last leaf','A joey brings Koala the last leaf from a silent ridge. A tiny seed pod clings to its stem.',
  'Pick up 45 seed drops',45,r=>r.pickups,
  'New shoots emerge overnight. The hills are bare and the young roots need shade.',
  'Use Bloom 20 times',20,r=>r.specials,
  'A year later, the joey climbs the first new gum. Koala is asleep on the highest branch.'],
 ['The singing fence','Echidna’s quills hum in a strange wind. An old thorn fence is calling for help.',
  'Defeat 28 Briarbacks',28,r=>r.seen.thorn,
  'Every gap in the hedge points to the same pass. Echidna takes the first watch.',
  'Use Bristle 26 times',26,r=>r.specials,
  'Each new quill fills a gap. When the wind blows, the whole hedge sings the valley to sleep.'],
 ['Dinner for two','Devil hears a growl on the far side of the campfire. An unseen visitor has been eating the scraps.',
  'Use Frenzy 14 times',14,r=>r.specials,
  'A second devil steps into the firelight. The newcomer wants to see who can clear the track in one rush.',
  'Chain 55 defeats in one wave',55,r=>r.bestChain,
  'The race ends in a tumble. The two devils share a warm patch of ground and the last bite of dinner.'],
 ['Little sun','A firefly falls out of the sky. Quokka cups it in both paws, but even daylight cannot wake it.',
  'Use Daybreak 16 times',16,r=>r.specials,
  'One weak flash points towards the vale. The firefly needs to hear the song of its own swarm.',
  'Rescue the firefly in Moonfall Vale',1,r=>Number(r.pals.includes(3)),
  'A thousand golden sparks lift from the reeds. Every evening one little light returns to Quokka’s window.'],
 ['Footprints in the rain','Cassowary spots three sets of tiny tracks. The rain has already washed away the fourth.',
  'Dodge 22 times',22,r=>r.dodges,
  'Behind the thunder, a chick calls. The paths split and Cassowary must search beyond the main trail.',
  'Complete 4 side routes',4,r=>r.travel?.found.length,
  'Four little beaks appear beneath a fern. Cassowary walks them home in a line, counting every few steps.'],
 ['A stripe of light','On the shortest night, a second striped shadow crosses the sand ahead of Thylacine.',
  'Use Blink 20 times',20,r=>r.specials,
  'The tracks end at the oldest gum. A familiar face gleams in a pool between the roots.',
  'Win a Wildfire or Legendary campaign',1,r=>Number(r.phase==='won'&&r.mode!=='story'),
  'The pool is still, but the shadow runs on. At dawn two sets of prints lead back to the campfire.']
];
const bushBuddies=[
 ['Pipkin','Bilby','Digs up 2 extra seeds every 22 seconds.'],
 ['Rusty','Numbat','Slows nearby enemies for 2 seconds every 15 seconds. Bosses resist it.'],
 ['Fig','Sugar glider','Shortens the next dodge cooldown by 1 second every 10 seconds.']
];
const villageCraft=[
 ['Creek terrace','camp',180,'Extend the southern path over the creek. A new lookout and garden plots await.'],
 ['Lantern arch','ember',90,'Light the boardwalk with glowing paper lanterns.'],
 ['Lily pond','frost',140,'Fill a sheltered pool with pink waterlilies.'],
 ['Wattle walk','leaf',170,'Line the terrace with flowering golden wattle.']
];
const bushWeek=[
 ['Clear 12 campaign waves',12,25,r=>clearedWaves(r)],
 ['Complete 4 side routes',4,50,r=>r.travel?.found.length],
 ['Win a campaign',1,75,r=>Number(r.phase==='won')]
];
const prestigeRanks=[[1,'Bronze keeper','#ffb680'],[3,'Silver keeper','#c1ebff'],[6,'Golden keeper','#ffdf6d'],[10,'Dawn keeper','#92ffcb']];
function legacyState(p){
 return p.legacy??={tales:{},weeks:{},friends:[],equipped:-1,craft:[],hidden:[],champions:[],showCrown:true}
}
function legacyRank(v){return prestigeRanks.filter(([n])=>v.champions.length>=n).length}
function legacyWeek(r){
 const t=Date.parse((r?.missionDay||today().stamp)+'T12:00:00Z');
 return weeklyTrial(Number.isFinite(t)?t:Date.now())
}
function legacySetup(r,p){
 if(!['story','wild','legend','endless'].includes(r.mode))return;
 const v=p.legacy;
 r.knownFriends=(v?.friends||[]).slice();
 if(v&&v.friends.includes(v.equipped))r.buddy={id:v.equipped,wait:[22,15,10][v.equipped]};
 if(v?.showCrown)r.prestige=legacyRank(v);
}
function legacyStep(r,dt){
 const b=r.buddy;if(!b||r.phase!=='fight'||(b.wait-=dt)>0)return;
 const p=r.p;
 if(b.id===0){
  addSeed(r,2);
  effect(r,'text',p,.83,{label:'Pipkin +2 seeds',color:'#ffe898'})
 }else if(b.id===1){
  let touched=false;
  for(let e of r.mobs)if(!e.boss&&!e.dead&&dist(e,p)<125){e.chill=Math.max(e.chill||0,2);touched=true}
  if(!touched){b.wait=.4;return}
  effect(r,'ring',p,.42,{rad:125,color:'#83edff'})
 }else{
  if(!(p.dashCD>0)){b.wait=0;return}
  p.dashCD=Math.max(0,p.dashCD-1);
  effect(r,'text',p,.74,{label:'Fig · Dodge −1s',color:'#baffee'})
 }
 b.wait=[22,15,10][b.id];
}
function legacyCount(story,t,r){
 const n=t[4+4*story.part](r)||0;
 return r.hero===6&&story.part===1?Math.max(story.n,n):story.n+n
}
function legacyLine(r,p=profile){
 if(!campaign(r))return '';
 const story=p.legacy?.tales[r.hero]||{part:0,n:0};
 if(story.part>=2)return '';
 const t=guardianTales[r.hero],i=2+4*story.part,goal=t[i+1],n=legacyCount(story,t,r);
 return '<div class="routebrief">'+t[0]+' · '+(n>=goal?'Chapter clear':n+' / '+goal)+'<small>'+t[i]+'</small></div>'
}
function legacyBank(p,r){
 if(r.mode==='trial'||r.legacyPaid||r.banked)return 0;
 const campaign=['story','wild','legend'].includes(r.mode);
 if(!campaign&&r.mode!=='endless')return 0;
 const v=legacyState(p),notes=[];
 r.legacyPaid=true;
 let bonus=0;
 for(const id of r.rareFriends||[])if(bushBuddies[id]&&!v.friends.includes(id)){
  v.friends.push(id);notes.push(bushBuddies[id][0]+' joined the Sanctuary')
 }
 if(campaign){
  const id=r.hero,t=guardianTales[id],story=v.tales[id]??={part:0,n:0};
  if(p.unlocked.includes(id)&&story.part<2){
   const goal=t[3+4*story.part];
   story.n=legacyCount(story,t,r);
   if(story.n>=goal){
    story.part++;story.n=0;
    bonus+=story.part===1?12:26;
    notes.push(t[0]+(story.part===1?' · Chapter two opens':' · Ending unlocked'))
   }
  }
  const stamp=legacyWeek(r).stamp,week=v.weeks[stamp]??=[0,0,0];
  bushWeek.forEach(([label,goal,reward,count],j)=>{
   if(week[j]>=goal)return;
   week[j]=Math.min(goal,week[j]+(count(r)||0));
   if(week[j]===goal){bonus+=reward;notes.push('Weekly · '+label)}
  });
  if(r.mode==='legend'&&r.phase==='won'&&!v.champions.includes(id)){
   const old=legacyRank(v);
   v.champions.push(id);
   const rank=legacyRank(v);
   notes.push(rank>old?'Prestige · '+prestigeRanks[rank-1][1]:v.champions.length+' legendary victories with different guardians')
  }
 }
 r.legacyNotes=notes;r.legacyBonus=bonus;p.seeds+=bonus;
 return bonus
}
function legacyResults(r){
 if(!r.legacyNotes?.length)return '';
 return '<div class="routebrief">'+r.legacyNotes.join('<br>')+'<small>Legacy'+(r.legacyBonus?' · '+r.legacyBonus+' bonus seeds included':'')+'</small></div>'
}
function legacyCraft(p,i){
 const v=legacyState(p),item=villageCraft[i];
 if(!item||!Number.isInteger(i)||v.craft.includes(i)||p.seeds<item[2]||(i!==0&&!v.craft.includes(0)))return false;
 p.seeds-=item[2];v.craft.push(i);return true
}
function legacyPlace(p,i){
 const v=legacyState(p);
 if(!i||!v.craft.includes(i))return false;
 if(v.hidden.includes(i))v.hidden=v.hidden.filter(j=>j!==i);else v.hidden.push(i);
 return true
}
function legacyEquip(p,i){
 const v=legacyState(p);
 if(!v.friends.includes(i))return false;
 v.equipped=v.equipped===i?-1:i;return true
}
// Small sprite cells use a dark silhouette and mint collar to set friends apart
// from the enemy foot markers. Shape and animation also distinguish each species.
const bushAnimalSprites=[];
function legacyAnimal(c,id,x,y,size,t,dir=1){
 const frame=Math.floor(t*6)%4,blink=Math.floor(t*9)%29===28,key=id*8+frame+4*Number(blink);
 let cell=bushAnimalSprites[key];
 if(!cell){
  cell=document.createElement('canvas');cell.width=44;cell.height=26;
  const g=cell.getContext('2d'),ink='#17172b',white='#fff7d7',pink='#f6949c';
  const rect=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  const disk=(x,y,rx,ry,col)=>{
   for(let j=-ry;j<=ry;j++){
    const dx=Math.round(rx*Math.sqrt(1-(j/(ry+.22))**2));
    rect(x-dx,y+j,2*dx+1,1,col)
   }
  };
  const fill=['#c9afb1','#d97542','#a895a0'][id],shade=['#755974','#9b4340','#635778'][id];
  const wing=[0,2,0,-2][frame],foot=[1,0,-1,0][frame];
  // Tail, white tip and paws
  for(let i=0;i<14;i++){
   const dy=Math.round((id===1?8:id===0?3:6)*Math.sin(i*.18)+wing*i/10);
   disk(17-i,18-dy,id===1?3:2,id===1?4:2,ink)
  }
  for(let i=0;i<14;i++){
   const dy=Math.round((id===1?8:id===0?3:6)*Math.sin(i*.18)+wing*i/10);
   disk(17-i,18-dy,id===1?2:1,id===1?3:1,i>=10?white:(id===0||i>=7?shade:fill))
  }
  for(let z of [-1,1]){
   rect(18+4*z+z*foot,20,6,5,ink);rect(19+4*z+z*foot,21,4,3,pink)
  }
  disk(20,17,9,6,ink);disk(20,17,8,5,shade);disk(20,15,7,3,fill);
  disk(23,19,5,3,white);
  if(id===1)for(let j=0;j<4;j++){
   const h=3+j%2;rect(12+j*3,16-h,2,h+2,white);rect(12+j*3,18,1,2,white)
  }
  if(id===2){
   for(let z of [-1,1]){
    const u=22+z*13,v=11+wing;
    for(let j=0;j<11;j++)disk(u-z*j,v+Math.floor(j*.55),2,2+Math.floor(j*.26),ink);
    for(let j=0;j<11;j++)disk(u-z*j,v+Math.floor(j*.55),1,1+Math.floor(j*.26),j<2?pink:j<7?shade:fill);
   }
  }
  rect(22,16,9,3,ink);rect(23,17,7,1,'#71ffe4');rect(26,18,3,3,'#2bada1');rect(26,18,2,2,'#ffea84');
  const lift=frame===1?1:0;
  g.translate(0,-lift);
  for(let z of [-1,1]){
   const h=id===0?6:3,u=26+z*5,v=id===0?7:9;
   disk(u,v,3,h,ink);disk(u,v,2,h-1,fill);rect(u-1,v-h+2,2,h+1,pink)
  }
  disk(26,13,8,5,ink);disk(26,13,7,4,fill);
  if(id===2)rect(25,9,3,4,ink);
  if(id===1){rect(20,12,13,3,ink);rect(22,11,10,1,white)}
  disk(29,15,id===2?4:6,2,white);
  if(id!==2){rect(34,14,4,3,ink);rect(33,15,2,1,white)}
  else rect(28,14,3,2,ink);
  for(let z of [-1,1]){
   const u=27+4*z;
   if(id===2)disk(u,13,2,3,shade);
   rect(u-1,blink?13:12,3,blink?1:3,ink);
   if(!blink)rect(u-1,12,1,1,white)
  }
  rect(26,16,2,1,shade);rect(20,15,2,1,pink);
  bushAnimalSprites[key]=cell
 }
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.scale(dir<0?-1:1,1);
 c.drawImage(cell,Math.round(-size*22/26),-size,Math.round(size*44/26),size);c.restore()
}
function legacyCrown(c,x,y,rank){
 const col=prestigeRanks[rank-1][2];
 c.save();c.translate(Math.round(x),Math.round(y));
 c.fillStyle='#2b193e';c.fillRect(-7,-4,15,6);
 for(let i=-1;i<=1;i++){
  const h=i===0?8:6;
  c.fillStyle='#2b193e';c.fillRect(i*6-2,-h,5,h);
  c.fillStyle=col;c.fillRect(i*6-1,1-h,3,h)
 }
 c.fillStyle=col;c.fillRect(-6,-3,13,4);c.fillStyle='#fffce1';c.fillRect(-6,-1,13,1);
 c.fillStyle='#b22560';c.fillRect(-1,-3,3,3);c.fillStyle='#ffb6a4';c.fillRect(-1,-3,1,1);c.restore()
}
function legacyDraw(r,t,cam){
 if(r.phase==='lost')return;
 if(r.prestige)legacyCrown(ctx,r.p.x,r.p.y-55+Math.sin(t*3),r.prestige);
 const b=r.buddy;if(!b)return;
 const x=clamp(r.p.x-47*r.p.face,20,W-20),y=r.p.y+(b.id===2?-23:3);
 ellipse(x,r.p.y+2,9,3,'#060f23a6');
 legacyAnimal(ctx,b.id,x,y-Math.abs(Math.sin(t*5))*3,21,t,r.p.face)
}
function showLegacy(closeFn=home,tab=0,hero=null,focus=null){
 const p=profile,v=legacyState(p),actions={},tabs=['Tales','Friends','Terrace','Honours'];
 const open=(n,id=null,key=null)=>showLegacy(closeFn,n,id,key);
 const refresh=(key)=>{const y=panel.scrollTop;save();open(tab,hero,key);panel.scrollTop=y};
 const bar=(n,goal)=>'<div class="lgMeter"><i style="width:'+Math.min(100,Math.floor(n*100/goal))+'%"></i></div>';
 const ledge=(text)=>'<p class="lgNote">'+text+'</p>';
 const item=(icon,name,body,tail,owned=false)=>'<section class="lgItem'+(owned?' lit':'')+'">'+icon+'<div><h3>'+name+'</h3>'+body+'</div>'+tail+'</section>';
 let html='<div class="lgSheet">'+cards(tabs,tab);
 tabs.forEach((name,i)=>actions['tab'+i]=()=>open(i));
 if(tab===0){
  const id=hero??(p.unlocked.includes(p.last)?p.last:0),t=guardianTales[id],a=v.tales[id]||{part:0,n:0};
  const part=a.part,owned=p.unlocked.includes(id),index=2+4*part;
  html+='<div class="lgRoster">'+heroes.map((h,i)=>{
   const key='tale'+i,ready=p.unlocked.includes(i),done=v.tales[i]?.part===2;
   actions[key]=()=>open(0,i,key);
   return button(face(i)+(!ready?relic('lock'):done?relic('star'):''),key,'lgFace'+(ready?'':' shut'),'aria-label="'+guardianName(i)+'" aria-pressed="'+(i===id)+'"')
  }).join('')+'</div>';
  if(owned){
   html+='<section class="lgStory">'+
    '<div class="lgRibbon">'+relic(part===2?'star':'book')+heroes[id].name+' · '+['Chapter one','Chapter two','Ending'][part]+'</div>'+
    '<h3>'+t[0]+'</h3><p>'+t[index-1]+'</p>'+
    (part<2?'<div class="lgGoal"><b>'+t[index]+'</b><div class="lgSplit"><span>'+a.n+' / '+t[index+1]+'</span>'+gold(part===0?12:26)+'</div>'+bar(a.n,t[index+1])+'</div>':'<div class="lgGoal">✓ Tale complete</div>')+
    '</section>';
   if(part>0)html+='<details class="lgHistory"><summary>Read from the beginning</summary><p>'+t[1]+'</p>'+(part===2?'<p>'+t[5]+'</p>':'')+'</details>';
   html+=ledge('Play as '+heroes[id].name+' in Expedition, Wildfire or Legendary. Each run advances the current chapter when you bank it.');
   actions.play=()=>{home();chosen=id;if(p.run)continueMenu();else pickMode()};
   html+=button(p.run?'Continue saved run':'Play as '+heroes[id].name,'play','minor lgAction')
  }else{
   html+=item(relic('lock'),guardianName(id),'<p>Recruit this guardian to open their tale.</p>',button('View mission','recruit','minor'));
   actions.recruit=()=>showMissions(0,()=>open(0,id),id)
  }
 }else if(tab===1){
  html+=ledge('Find rare rescues on the trail. Choose one friend for future campaigns and Endless runs.');
  html+='<div class="lgRows">'+bushBuddies.map(([name,species,description],i)=>{
   const key='buddy'+i,equipped=v.equipped===i,found=v.friends.includes(i);
   actions[key]=()=>{if(legacyEquip(p,i))refresh(key)};
   return item('<canvas aria-hidden="true" width="84" height="58" data-buddy="'+i+'"></canvas>',name+' · '+species,
    '<p>'+description+'</p>',found?button(equipped?'Travelling · Rest':'Take along',key,'minor','aria-pressed="'+equipped+'"'):'<em>'+relic('lock')+' Find in a rare rescue</em>',equipped)
  }).join('')+'</div>'
 }else if(tab===2){
  html+=flex(wallet())+ledge('Build a new lookout south of the Sanctuary. Each decoration has a permanent spot and can be put away for free.');
  html+='<div class="lgRows">'+villageCraft.map(([name,k,cost,line],i)=>{
   const key='build'+i,built=v.craft.includes(i),placed=built&&!v.hidden.includes(i),ready=i===0||v.craft.includes(0);
   actions[key]=()=>{
    if(built?legacyPlace(p,i):legacyCraft(p,i)){cue('clear');refresh(key)}
   };
   return item(relic(k),name,'<p>'+line+'</p>',built&&i===0?'<em>✓ Open</em>':!ready?'<em>Build the terrace first</em>':
    button(built?(placed?'Put away':'Display'):'Build '+gold(cost),key,'minor',!built&&p.seeds<cost?'disabled':''),placed)
  }).join('')+'</div>';
  if(v.craft.includes(0)){
   actions.visit=()=>{home();openVillage(true)};
   html+=button('Visit terrace','visit','minor lgAction')
  }
 }else{
  const playing=p.run&&campaign(p.run)?p.run:null,w=legacyWeek(playing),week=v.weeks[w.stamp]||[0,0,0],rank=legacyRank(v);
  html+='<section class="lgWeek"><div class="lgRibbon">'+relic('sun')+'Weekly milestones</div>'+
    ledge('Campaigns only · Resets '+w.until+' UTC'+(playing?' · Saved runs keep their original week.':''))+
    bushWeek.map(([name,goal,cost],j)=>'<div class="lgSplit"><b>'+name+'</b>'+(week[j]===goal?'<em>✓ Earned</em>':gold(cost))+
    '</div><div class="lgSplit">'+bar(week[j],goal)+'<span>'+week[j]+' / '+goal+'</span></div>').join('')+'</section>'+
    '<section class="lgPrestige"><div class="lgRibbon">'+relic('crown')+'Prestige</div>'+
    '<h3>'+(rank?prestigeRanks[rank-1][1]:'Legendary crowns')+'</h3>'+
    ledge('Win Wildfire to unlock Legendary. Earn crowns by winning Legendary with different guardians. You keep all your progress.')+
    '<div class="lgCrowns">'+prestigeRanks.map(([goal,label,col],j)=>'<div class="'+(rank>j?'lit':'')+'" style="--metal:'+col+'">'+relic(rank>j?'crown':'lock')+'<b>'+label.split(' ')[0]+'</b><span>'+goal+'</span></div>').join('')+'</div>'+
    (rank?'<p>'+v.champions.map(i=>heroes[i].name).join(' · ')+'</p>'+button(v.showCrown?'Hide crown':'Wear crown','wear','minor lgAction'):'')+'</section>';
  actions.wear=()=>{v.showCrown=!v.showCrown;refresh('wear')}
 }
 html+='</div>';
 popup('legacy','Legacy',html,actions,closeFn,false,false,'[data-do="'+(focus||'tab'+tab)+'"]');
 panel.querySelectorAll('[data-buddy]').forEach(canvas=>{
  legacyAnimal(canvas.getContext('2d'),+canvas.dataset.buddy,43,51,46,.25)
 })
}
