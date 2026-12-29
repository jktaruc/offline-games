'use strict';

// Home thresholds are also visiting points, even after the shutters close.
// Beds, friendships and errands are durable. Feet and routes are derived.
const families={
 lola:  [296,288,'flower','bea','Keep the old watering songs alive.'],
 nestor:[144,256,'bamboo','cora','Teach someone else to mend the crossing.'],
 cora:  [496,280,'mango','nestor','Keep a little stock for families between paydays.'],
 lila:  [672,272,'fish','jun','Put a hot meal within reach of every child.'],
 jun:   [168,256,'meal','lila','Leave the shallows full of fry.'],
 mika:  [248,280,'pechay','lola','Raise a seed library one envelope at a time.'],
 tomas: [520,536,'shell','bea','Light the long walk home from school.'],
 bea:   [640,552,'flower','tomas','Find out which of Lola’s stories are true.']
};
const visits=[
 // Start and end in village minutes, then name and positions in pixels.
 [450,485,'Breakfast at Lila’s',{jun:[648,304],bea:[600,304],tomas:[576,304],mika:[624,304]}],
 [570,645,'Morning deliveries',{jun:[664,296],cora:[560,392]}],
 [685,770,'A shaded lunch',{mika:[360,448],lola:[336,448],nestor:[608,312],bea:[384,448],tomas:[632,312]}],
 [850,920,'Story swap',{bea:[400,336],lila:[520,312],jun:[688,544]}],
 [920,985,'Hall meeting',{tomas:[544,584],cora:[520,584],nestor:[568,584],mika:[496,584],bea:[592,584]}],
 [985,1040,'Evening errands',{lola:[280,352],lila:[472,312],jun:[720,352]}]
];
const encounters=[
 ['jun','lila','fish','“Still cold, Ate!”','“Then it’s going in the broth.”'],
 ['cora','nestor','bamboo','“Here’s the strip you ordered.”','“I’ll mend your shelf first.”'],
 ['bea','lola','flower','“How did the tree learn your name?”','“I kept coming back.”']
];
let journeys={},villageDay=0,villageState,travelLock=null,meeting=null,gridMask=null,maskKey='';
let planState,planDay,planTime,planWeather,planBridge,planLola,plan;
function villagePlans(){
 if(planState!==s||planDay!==s.day||planTime!==s.time||planWeather!==s.weather||planBridge!==s.bridge||planLola!==s.metLola){
  planState=s;planDay=s.day;planTime=s.time;planWeather=s.weather;planBridge=s.bridge;planLola=s.metLola;
  plan=dayPlan();
 }
 return plan;
}
function dayPlan(){
 if(stage('fiesta')===2)return ['Fiesta',seats];
 const day=s.day%7;
 if(s.time>=1200)return ['At home',Object.fromEntries(npcs.map(n=>[n.id,families[n.id]]))];
 if(!s.metLola||s.weather==='rain'||s.day===1&&s.time<485)return [s.weather==='rain'?'Under cover':'Morning work',{}];
 if(stage('market')===3&&s.time>=985&&s.time<1040)return ['Market hour',{cora:[560,688],lila:[624,688],mika:[528,688],jun:[656,688],bea:[880,336]}];
 const visit=visits.find(v=>s.time>=v[0]&&s.time<v[1]);
 if(visit){
  const stops={...visit[3]};
  if(visit[0]===450&&day%2===0){stops.nestor=[552,304];delete stops.jun}
  if(visit[0]===685&&day===0)stops.cora=[584,312];
  if(visit[0]===985&&s.bridge){
   stops.bea=[880,336];stops.mika=[856,336];
  }
  return [visit[2],stops];
 }
 return [s.time<450?'Opening up':s.time<1040?'At work':'Closing chores',{}];
}
function routeMask(){
 const key=s.weather+Number(s.bridge);
 if(maskKey===key)return gridMask;
 // Station footprints change in rain and the river opens with the bridge.
 maskKey=key;
 if(gridMask)gridMask.fill(0);
 else gridMask=new Uint8Array(COLS*ROWS);
 return gridMask;
}
function resetVillage(){
 journeys={};travelLock=null;meeting=null;villageDay=s.day;villageState=s;
 const [name,goals]=villagePlans();
 for(const [id,[x,y]] of Object.entries(goals))journeys[id]={x,y,goal:x+','+y,name,distance:0,path:[]};
}
function positionOf(n){return journeys[n.id]||station(n)}
function npcPosition(n){
 const {x,y}=positionOf(n);
 return {x,y};
}
function advanceVillage(dt){
 if(s!==villageState||villageDay!==s.day)resetVillage();
 if(uiOpen||document.hidden)return;
 if(travelLock&&!path.length&&(travelLock.left-=dt)<=0)travelLock=null;
 const [name,goals]=villagePlans();
 let planned=false;
 for(const n of npcs){
  const id=n.id,stop=goals[id];
  let j=journeys[id];
  if(travelLock?.id===id||pressedAction?.target?.id===id)continue;
  if(!stop&&!j)continue;
  const dest=stop?{x:stop[0],y:stop[1]}:station(n);
  const key=stop?dest.x+','+dest.y:'station';
  if(j?.goal!==key){
   // Bound route construction to one change per frame. The static walk
   // mask is shared, including the newly reopened bridge.
   if(planned)continue;
   planned=true;
   const from=j||station(n),route=findPath(dest,from,routeMask());
   if(!route){
    // A blocked destination cannot stall the rest of the queue.
    journeys[id]={x:from.x,y:from.y,path:[],goal:key,name:'Waiting',distance:0};
    continue;
   }
   route.push(dest);
   j=journeys[id]={x:from.x,y:from.y,path:route,name:stop?name:'Returning',goal:key,distance:0};
  }
  let left=Math.min(dt,.1)*(id==='lola'?36:52);
  while(left>0&&j.path.length){
   const t=j.path[0],d=dist(t,j),part=Math.min(d,left);
   if(d>0){
    const dx=t.x-j.x,dy=t.y-j.y;
    j.face=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):dy<0?2:0;
    j.x+=dx*part/d;j.y+=dy*part/d;j.distance+=part;
   }
   if(d<=left){j.x=t.x;j.y=t.y;j.path.shift()}
   left-=part;
  }
  if(!j.path.length&&key==='station')delete journeys[id];
 }
 feastReady();
 meeting=null;
 for(const pair of encounters){
  const a=journeys[pair[0]],other=npcs.find(n=>n.id===pair[1]);
  if(a&&!a.path.length&&!journeys[other.id]&&dist(a,station(other))<=43){if(!meeting||dist(player,a)<dist(player,journeys[meeting[0]]))meeting=pair;}
 }
}
function drawVisit(n){
 const j=journeys[n.id],phase=Math.floor(j.distance)%32;
 if(!j.path.length){
  sprite(n.id+'_'+(Math.floor(elapsed*2)%9===1?'pause':'listen'),j.x,j.y);
  return;
 }
 ctx.save();
 if(j.face===-1){ctx.translate(Math.round(j.x)*2,0);ctx.scale(-1,1)}
 const dir=j.face===2?'back':j.face?'east':'front';
 sprite('feet_'+dir+'_'+phase,j.x,j.y);
 sprite('walk_'+n.id+'_'+dir+'_'+(phase<16?0:1),j.x,j.y+(phase%16<8?0:1));
 ctx.restore();
}
function drawExchange(){
 if(!meeting)return;
 const a=journeys[meeting[0]],b=station(npcs.find(n=>n.id===meeting[1]));
 if(!a||!inView(a.x,a.y,96))return;
 const t=elapsed%9;
 if(t<3){
  const f=clamp((t-.7)/1.4,0,1);
  sprite('icon_'+meeting[2],a.x+(b.x-a.x)*f,a.y-16+(b.y-a.y)*f-10*Math.sin(f*Math.PI));
 }
 if(t<7&&dist(player,a)<124)label(meeting[t<3.5?3:4],(a.x+b.x)/2,Math.min(a.y,b.y)-65);
}
function activity(n){
 const j=journeys[n.id];
 if(j)return (j.path.length?'Walking · ':'')+j.name;
 return stationName[n.id];
}
const stationName={lola:'Home lane',nestor:'Workbench',cora:'Sari-sari',lila:'Carinderia',jun:'River',mika:'Garden',tomas:'Hall',bea:'School'};
function visitResident(n){
 closePanel();moveTo({...n,...npcPosition(n),type:'npc'},null);
}
function bulletin(){
 const [name]=villagePlans();
 openPanel('<div class="eyebrow">Barangay notices · Day '+s.day+'</div><h2>'+name+'</h2><p>Tomorrow · '+season(s.day+1)+' · '+(forecast(s.day+1)==='rain'?'Rain will water the garden.':'Sunny skies.')+'</p><p>Store and counter open 7 AM–8 PM. Cook at home any time. '+(s.weather==='rain'?'Rain visits today. Look under the eaves.':'Deliveries at 9:30 AM, stories at 2:10 PM and a meeting at 3:20 PM.')+'</p>');
 button('Neighbours & favourite gifts',()=>{
  openPanel('<h2>Neighbours</h2>'+npcs.map(n=>{
   const [,,like,pal,goal]=families[n.id],friend=npcs.find(o=>o.id===pal);
   return '<p><b>'+n.name+' · '+(s.trust[n.id]||0)+'/10</b><br>'+goal+'<br><small>Often with '+friend.name+' · Loves '+items[like].name+'</small></p>';
  }).join(''));
  button('Return to notices',bulletin);
 });
 addProjectLinks();
 if(s.time<1200)button('Wait for the next gathering',()=>{
  const next=[450,570,685,850,920,985,1080,1200].find(t=>s.time<t);
  if(next){closePanel();tick(next-s.time);notify(villagePlans()[0])}
 });
 for(const n of npcs){
  const done=s.favours?.[n.id]!==undefined;
  button(n.name+' · '+activity(n)+' · '+(done?'Helped':(s.trust[n.id]||0)>=2?'Request ready':'Visit'),()=>visitResident(n));
 }
 button('Close',closePanel);
}
function serveHere(){
 if(s.time<1200)return true;
 openPanel('<h2>Shutters closed</h2><p>Back tomorrow at 7 AM. Your own stove is always available.</p>');
 button('Walk home',()=>{closePanel();moveTo(houseTarget('home'),null)});
 return false;
}

function emptyStation(n){
 const {x,y,id}=n;
 if(id==='lola')sprite('sampaguita_0',x+25,y+3);
 if(id==='mika')sprite('sitaw_pot_0',x+24,y);
 if(id==='nestor')sprite('bench',x+24,y);
 if(id==='cora')sprite('bilao',x-18,y);
 if(id==='jun')drawCreel(x+20,y,0);
 if(id==='lila')sprite('kalan_0',x+17,y);
 if(id==='tomas')sprite('parol_stand',x+26,y);
}
// Short personal stories. The chosen outcome is remembered on later visits.
const favours={
 lola:['A song for the beds','I remember the tune your lola used to hum. What if we lose it again?',
  ['Sing it with Bea','Bea still whistles our tune all the way to school.'],
  ['Mark the rhythm on a seed packet','Three dots, a dash, three dots. I can sing it from the packet.', 'seed_pechay']],
 nestor:['A hand on the rail','The littlest feet go very slowly across the river. What would help?',
  ['Help sand the splinters','Bea ran her palm along the whole rail without a single splinter.'],
  ['Make a low rail · 1 bamboo','That lower rail is just the right height for small hands.','bamboo']],
 cora:['The loose change tin','A neighbour came up short for seeds. I want her to come back without feeling shy.',
  ['Sort the spare change together','A few coins from each pocket. The tin is full again.'],
  ['Leave a seed packet · 1 sitaw seed','She took the sitaw and left a thank-you on the tin.','seed_sitaw']],
 lila:['The last bowl','Jun brings the fish but always misses lunch. Should I wait for him?',
  ['Wrap a meal · 1 sinigang','Jun returned the bowl so clean I could see my face.','meal'],
  ['Set a place at the early table','He sits down for breakfast now. Sometimes he even stays for coffee.']],
 jun:['At the shallows','There are tiny fins in the shallows. Where should I throw my net?',
  ['Leave the shallows alone','The fry are back! Watch the water when the light turns gold.'],
  ['Mark a nursery · 1 river shell','I can see your shell from the jetty. I cast well past it.','shell']],
 mika:['A travelling seed','The school wants to start a garden. What can I send?',
  ['Fold paper pots with Mika','The children drew their names around each little paper pot.'],
  ['Share a packet · 1 pechay seed','The first pechay leaves look like tiny spoons.','seed_pechay']],
 tomas:['Light the way','The children are heading home late after lantern practice. What can we do?',
  ['Organise walking pairs','Two by two, right to the doorstep. I can sleep now.'],
  ['Make a guide pole · 1 bamboo','The children point out your post to me every night.','bamboo']],
 bea:['What I saw','I promised to bring proof of the light to class. What if it only comes out for me?',
  ['Draw the light from memory','Lola knew the shape in my drawing straight away.'],
  ['Ask Lola to tell her side','Lola told the story. Half the class had seen the light too.']]
};
function validFavours(v){
 return v===undefined||v!==null&&typeof v==='object'&&!Array.isArray(v)&&
  Object.entries(v).every(([id,k])=>owns(favours,id)&&(k===0||k===1));
}
function personalLine(n,text){
 const id=n.id,choice=s.favours?.[id];
 const memory=choice===undefined?'':favours[id][choice+2][1]+' ';
 const visiting=journeys[id];
 const lines={
  'At home':'Come sit on the steps. ',
  'A shaded lunch':'We saved you a place in the shade. ',
  'Hall meeting':'We’re deciding who can spare a morning for the village. ',
  'Breakfast at Lila’s':'You can smell the toasted garlic all the way to the river. ',
  'Evening errands':visiting?.x>830?'Look, our footprints on the far bank! ':'One last stop before supper. '
 };
 const intro=meeting?.[0]===id?meeting[3].slice(1,-1)+' ':lines[visiting?.name]||'';
 return memory+intro+text;
}
function favourChoice(n){
 const id=n.id,f=favours[id];
 if((s.trust[id]||0)<2||s.favours?.[id]!==undefined)return;
 button(f[0]+' · Help',()=>{
  if(conversation?.id!==id)return;
  openPanel('<div class="eyebrow">'+n.name+' · Neighbourhood favour</div><h2>'+f[0]+'</h2><p>“'+f[1]+'”</p><small>15 minutes · +2 friendship · Your choice stays in the story.</small>');
  for(const k of [0,1]){
   const [label,,item]=f[k+2];
   const b=button(label,()=>{
    if(!uiOpen||b.isConnected===false||s.favours?.[id]!==undefined||item&&!amt(item))return;
    if(item)add(item,-1);
    if(!s.favours)s.favours={};
    s.favours[id]=k;s.trust[id]=Math.min(10,s.trust[id]+2);
    tick(15);thankResident(id);
    openPanel('<div class="eyebrow">'+n.name+'</div><h2>'+f[0]+'</h2><p>“Salamat. I’m glad you were here.”</p><p>'+label.split(' · ')[0]+' · Friendship '+s.trust[id]+'/10</p>');
    button('Back to the village',closePanel,{primary:true});
   },{disabled:item&&!amt(item)});
  }
  button('Another day',closePanel);
 });
}
