'use strict';
// Only bank() commits combat progress. Menus can show a live projection of
// the same rules, including a saved run, without paying anything out twice.
const recruitTasks=[
 {id:3,label:'Choose your first evolution',hint:'Clear wave 3 in Quick Hunt or Expedition, then choose a form.',goal:1,value:p=>p.forms.length},
 {id:4,label:'Rescue 2 different companions',hint:'Touch the golden cages on Expedition waves 2 and 7.',goal:2,value:p=>p.saved.length},
 {id:5,label:'Defeat 5 bosses',hint:'Try Quick Hunt for a boss on wave 5.',goal:5,value:p=>biomes.reduce((sum,b)=>sum+(p.seen[b.boss]||0),0)},
 {id:6,label:'Reach a 90-defeat chain',hint:'Stay under 2.7 seconds between defeats in one wave. Try late Expedition waves.',goal:90,value:p=>p.bestChain},
 {id:7,label:'Discover 6 different evolutions',hint:'Choose a new form after wave 3. Check Forms in the Journal.',goal:6,value:p=>p.forms.length},
 {id:8,label:'Earn crowns with 3 guardians',hint:'Win a campaign with three different guardians.',goal:3,value:p=>p.masters.length},
 {id:9,label:'Complete 4 different routes',hint:'Explore the forks after bosses in campaign modes.',goal:4,value:p=>p.paths?.length||0}
];
const trialGroups=[
 [{key:'kills',icon:'claw',label:'Defeat 45 shadows',goal:45},
  {key:'waves',icon:'shield',label:'Clear 4 waves',goal:4},
  {key:'pickups',icon:'seed',label:'Pick up 8 seeds',goal:8,hint:'Move close to gold drops. End-of-wave bonuses do not count.'}],
 [{key:'broken',icon:'bolt',label:'Smash 4 sparkling objects',goal:4,hint:'Dash through stumps, rocks, vines or reeds.'},
  {key:'rescues',icon:'wing',label:'Rescue a companion',goal:1,hint:'Touch a golden cage in wave 2.'},
  {key:'dodges',icon:'boots',label:'Dodge 8 times',goal:8,hint:'Use Dodge or Shift when your boots are ready.'},
  {key:'specials',icon:'sun',label:'Use 7 specials',goal:7}],
 [{key:'bosses',icon:'skull',label:'Defeat 2 bosses',goal:2},
  {key:'forms',icon:'leaf',label:'Evolve 2 different guardians',goal:2,hint:'Play two guardians to wave 4 or beyond.'},
  {key:'chain',icon:'ember',label:'Reach a 50-defeat chain',goal:50,hint:'In one Expedition wave, leave under 2.7 seconds between defeats.'},
  {key:'wins',icon:'crown',label:'Win a Quick Hunt',goal:1,hint:'Choose Quick Hunt and defeat the Hollow Gum King.'},
  {key:'dailyWin',icon:'moon',label:'Win a Daily Trail',goal:1,hint:'Choose Daily Trail and beat its boss.'}]
];
const trails=[
 ['leaf','Golden leaves',1],['tide','Billabong bubbles',4],
 ['star','Shooting stars',9],['wing','Twilight butterflies',18]
];
function starLabel(n){return n+(n===1?' star':' stars')}
function boardDay(p){return p.run?.missionDay||today().stamp}
function dayTasks(stamp){
 const day=Math.floor(Date.parse(stamp+'T00:00:00Z')/86400000);
 return trialGroups.map((group,j)=>group[(day+j)%group.length])
}
function todayLog(p,stamp){
 return p.board?.day===stamp?p.board:{day:stamp,earned:p.board?.earned||0,progress:{},evolved:[]}
}
function dailyProgress(p,r,stamp){
 const old=todayLog(p,stamp);
 if(!r||r.trial||r.missionDay!==stamp)return old;
 const progress={...old.progress},evolved=old.evolved.slice();
 if(!r.week&&r.evo>=0&&!evolved.includes(r.hero))evolved.push(r.hero);
 const values={kills:r.kills,waves:clearedWaves(r),broken:r.broken,rescues:r.pals.length,dodges:r.dodges,
  specials:r.specials,bosses:r.bossWins,pickups:r.pickups,dailyWin:r.mode==='daily'&&r.phase==='won'?1:0,wins:r.mode==='quick'&&r.phase==='won'?1:0};
 let earned=old.earned;
 for(let {key,goal} of dayTasks(stamp)){
  const start=progress[key]||0;
  const value=key==='forms'?evolved.length:key==='chain'?Math.max(start,r.bestChain):start+(values[key]||0);
  progress[key]=Math.min(value,goal);
  if(start<goal&&value>=goal)earned++
 }
 return {day:stamp,progress,evolved,earned}
}
function mastery(p,id){
 const forms=[0,1,2].filter(k=>p.forms.includes(id*3+k)).length;
 return forms+Number(p.masters.includes(id))
}
function starCount(p){return (p.weekStars||0)+(p.board?.earned||0)+heroes.filter(h=>mastery(p,h.index)===4).length}
function recruitStatus(p,id){
 const task=recruitTasks.find(t=>t.id===id);
 const owned=p.unlocked.includes(id),met=!!task&&task.value(p)>=task.goal;
 const needsTrial=!owned&&met&&!p.passedTrials?.includes(id);
 return {owned,met,needsTrial,can:!owned&&met&&!needsTrial&&p.seeds>=heroes[id].cost}
}
function purchaseGuardian(p,id){
 if(!recruitStatus(p,id).can)return false;
 p.seeds-=heroes[id].cost;p.unlocked.push(id);return true
}
function logMissions(p,r){
 const stamp=r.missionDay||r.day?.stamp||today().stamp;
 r.missionDay=stamp;
 // A resumed run belongs to its start date. Retain lifetime stars even
 // if a day passes while the game is paused.
 if(!p.board||p.board.day<=stamp)p.board=dailyProgress(p,r,stamp)
}
function projected(p,r){
 if(!r||r.trial||r.banked)return p;
 const q={...p,forms:p.forms.slice(),masters:p.masters.slice(),saved:p.saved.slice(),seen:{...p.seen}};
 q.bestChain=Math.max(p.bestChain,r.bestChain||0);
 q.paths=mergedPaths(p,r);
 if(!r.week&&r.evo>=0&&!q.forms.includes(r.hero*3+r.evo))q.forms.push(r.hero*3+r.evo);
 for(let id of r.pals)if(!q.saved.includes(id))q.saved.push(id);
 for(let b of biomes)q.seen[b.boss]=(q.seen[b.boss]||0)+(r.seen[b.boss]||0);
 if(r.phase==='won'&&!miniRun(r)&&!q.masters.includes(r.hero))q.masters.push(r.hero);
 return q
}
function missionList(p,r=null,stamp=today().stamp){
 const q=projected(p,r),log=dailyProgress(p,r&&!r.banked?r:null,stamp);
 const recruits=recruitTasks.map(t=>({...t,key:'hero'+t.id,tab:0,name:t.id===9&&!(p.paths?.length>=4||p.unlocked.includes(9))?'Lost guardian':heroes[t.id].name,
  n:Math.min(t.goal,t.value(q)),...recruitStatus(p,t.id)}));
 const todayItems=dayTasks(stamp).map(t=>({...t,key:'day'+stamp+t.key,tab:1,name:'Daily mission',metric:t.key,n:log.progress[t.key]||0}));
 const masters=heroes.map((h,i)=>({id:i,key:'master'+i,name:i===9&&!(p.paths?.length>=4||p.unlocked.includes(9))?'Lost guardian':h.name,tab:2,goal:4,n:mastery(q,i),label:'Try 3 forms and earn a crown'}));
 return [...recruits,...todayItems,...masters]
}
function activeTarget(p,r=null,stamp=today().stamp){
 const list=missionList(p,r,stamp);
 const active=list.find(a=>a.key===p.target&&!a.owned);
 if(active&&(active.tab===0||active.n<active.goal||r))return active;
 return list.find(a=>!a.owned&&a.n<a.goal&&(a.tab!==2||p.unlocked.includes(a.id)))||list.find(a=>!a.owned&&a.tab===0)
}
function pinTarget(t){
 profile.target=t.key;save();cue('tap');notify('Tracking · '+t.label)
}
function tryRecruit(id,after){
 if(!purchaseGuardian(profile,id))return;
 if(profile.target==='hero'+id)profile.target='';
 if(!profile.run)chosen=id;
 const badges=checkBadges(profile);save();cue('clear');after();
 notify(heroes[id].name+' joined the guardians!'+(badges.length?' · '+badges.join(' · '):''))
}
function missionProgress(t){
 return '<span class="taskbar"><i style="width:'+Math.round(100*t.n/t.goal)+'%"></i></span><b class="tasknum">'+t.n+' / '+t.goal+'</b>'
}
function targetLine(r=null){
 if(r?.trial)return '<div class="targetline">'+relic('star')+'<span>'+trialHint(r)+'</span><b>'+trialStatus(r)+'</b></div>';
 const stamp=r?.missionDay||today().stamp;
 const t=activeTarget(profile,null,stamp);
 if(!t)return '';
 const view=r?missionList(profile,r,stamp).find(v=>v.key===t.key):t;
 if(!view)return '';
 let label=(t.tab===1?'Daily':t.name)+' · '+t.label;
 let progress=view.n+'/'+t.goal;
 if(t.needsTrial){
  label=t.name+' · Trial ready in Missions';progress='✓'
 }else if(t.met){
  const cost=heroes[t.id].cost;
  label=t.can?'Recruit '+t.name+' · '+cost+' seeds':t.name+' · Collect seeds to recruit';
  progress=t.can?'✓':Math.min(cost,profile.seeds+(r?harvest(r):0))+'/'+cost
 }
 return '<div class="targetline">'+relic(t.tab===1?t.icon:'star')+'<span>'+label+'</span><b>'+progress+'</b></div>'
}
function setMissionHome(){
 const stamp=boardDay(profile),node=$('missions'),base=activeTarget(profile,null,stamp);
 const t=base&&missionList(profile,profile.run,stamp).find(v=>v.key===base.key);
 const ready=recruitTasks.filter(t=>recruitStatus(profile,t.id).can);
 let text='All missions complete';
 if(ready.length)text=ready.length+' ready to recruit';
 else if(recruitTasks.some(t=>recruitStatus(profile,t.id).needsTrial))text='Guardian trial ready';
 else if(t?.met)text=(heroes[t.id].cost-profile.seeds)+' seeds to recruit';
 else if(t)text=(t.tab===1?'Daily':t.name)+' · '+t.n+'/'+t.goal;
 node.innerHTML=relic('star')+'<b>Missions</b><span>'+text+'</span>';
 node.classList.toggle('available',ready.length>0||recruitTasks.some(t=>recruitStatus(profile,t.id).needsTrial))
}
function showMissions(tab,close=home,focusId=null){
 const stamp=boardDay(profile);
 const active=activeTarget(profile,null,stamp);
 const ready=recruitTasks.some(t=>{const a=recruitStatus(profile,t.id);return a.can||a.needsTrial});
 if(tab==null)tab=ready?0:active?.tab||0;
 const stars=starCount(profile),now=todayLog(profile,stamp);
 const list=missionList(profile,profile.run,stamp);
 const actions={},scrollBack=()=>{let y=panel.scrollTop;showMissions(tab,close);panel.scrollTop=y};
 const tabs=['Recruit','Daily','Mastery','Trails'];
 tabs.forEach((_,j)=>actions['tab'+j]=()=>showMissions(j,close));
 let html='<div class="taskwallet">'+wallet()+'<span>'+relic('star')+' '+starLabel(stars)+'</span></div>'+cards(tabs,tab);
 const headings=['Meet the goal, pass a free trial as that guardian, then spend seeds to recruit.',
  'Each mission earns a star. New goals at midnight UTC. No streak required.',
  'Discover three forms and win a campaign with that guardian for a star and a rare skin. Equip it in Talents.',
  'Stars unlock cosmetic trails permanently. Choose one to wear in battle.'];
 html+='<p class="taskhelp">'+headings[tab]+'</p>';
 if(tab!==3){
  if(profile.run?.trial)html+='<p class="tone">A trial is in progress. It only counts towards your trial badge and recruitment.</p>';
  else if(profile.run)html+='<p class="tone">Finish or end your saved run to bank progress.'+(stamp!==today().stamp&&tab===1?' These are your missions for '+stamp+' UTC. New runs use today’s goals.':'')+'</p>';
  if(tab===1){
   const w=weeklyTrial(),best=profile.trials[w.stamp],playable=!profile.run&&close!==pauseMenu;
   const info=relic('skull')+'<span>Weekly boss · '+biomes[w.region].title+'<small>'+(best?'Best '+best.toFixed(2)+'s · 3 stars earned':playable?'Win 3 stars · View challenge':'Win 3 stars · Finish your run first')+'</small></span>';
   html+=playable?button(info,'weekly','weeklink'):'<div class="weeklink">'+info+'</div>';
   actions.weekly=()=>{home();selectedMode='weekly';weeklyPreview()}
  }
  const q=projected(profile,profile.run);
  let items=list.filter(t=>t.tab===tab);
  if(tab===0)items.sort((a,b)=>Number(a.owned)-Number(b.owned)||Number(b.can)-Number(a.can)||Number(b.needsTrial)-Number(a.needsTrial));
  if(tab===2)items.sort((a,b)=>Number(profile.unlocked.includes(b.id))-Number(profile.unlocked.includes(a.id)));
  const featured=focusId!=null?'hero'+focusId:tab===0&&ready?null:active?.key;
  if(featured&&items.some(a=>a.key===featured&&!a.owned))items.sort((a,b)=>Number(b.key===featured)-Number(a.key===featured));
  html+='<div class="grid tasks">'+items.map(t=>{
   const {id,key,n,goal}=t,owned=t.owned,done=n>=goal,pinned=active?.key===key;
   const daily=tab===1,master=tab===2;
   const pic=daily?relic(t.icon):face(id,'taskface');
   const title=daily?t.label:t.name;
   let detail=daily?(t.hint||'Progress carries across runs today.'):t.label;
   let control='',bottom='',extra='';
   if(tab===0&&id===9&&!owned)detail+='<small class="pathList">'+Object.keys(routes).map(k=>(q.paths?.includes(k)?'✓ ':'○ ')+routes[k].name).join(' · ')+'</small>';
   if(master){
    detail=id===9&&t.name!==heroes[id].name?'Discover all four routes.':heroes[id].evos.map(([name],j)=>(q.forms.includes(id*3+j)?'✓ ':'○ ')+name).join(' · ');
    extra=(q.masters.includes(id)?'✓ ':'○ ')+'Campaign crown'
   }
   if(owned){
    const passed=profile.passedTrials?.includes(id);
    detail=passed?'Recruited · Trial passed':'Recruited';
    control=!profile.run?button(passed?'Replay trial':'Play trial',key,'minor mini'):'<span class="joined">✓</span>';
    actions[key]=()=>showTrial(id,()=>showMissions(0,close,id))
   }else if(tab===0&&t.needsTrial){
    detail=guardianTrials[id].name;
    bottom=profile.run?'Finish your run first':'Free trial';
    if(!profile.run){
     control=button('Play trial',key,'minor readytrial');
     actions[key]=()=>showTrial(id,()=>showMissions(0,close,id))
    }
   }
   else if(tab===0&&t.can){
    detail='✓ Trial passed';bottom='Ready';control=button('Recruit '+gold(heroes[id].cost),key,'minor recruit');
    actions[key]=()=>tryRecruit(id,scrollBack)
   }else if(tab===0&&t.met){
    detail='✓ Trial passed';bottom='Earn '+(heroes[id].cost-profile.seeds)+' more seeds';
   }else if(tab===0&&done){
    bottom='Finish your run to open the trial'
   }else if(done){
    const paid=master?mastery(profile,id)===goal:(now.progress[t.metric]||0)>=goal;
    bottom=paid?'✓ Star earned':'Bank this run to finish';
   }else if(master&&!profile.unlocked.includes(id)){
    control=button('View mission',key,'minor mini');actions[key]=()=>showMissions(0,close,id)
   }else{
    control=pinned?'<span class="tracking">Tracking</span>':button('Track',key,'minor mini');
    actions[key]=()=>{pinTarget(t);showMissions(tab,close)}
   }
   return '<section class="mission'+(pinned?' pinned':'')+(owned?' owned':'')+'"><div class="taskhead">'+pic+'<div><h3>'+title+'</h3><span>'+detail+'</span></div></div>'+
    (owned?'':'<div class="taskmeter">'+missionProgress(t)+'</div>')+
    (tab===0&&!owned&&!done?'<p>'+t.hint+'</p><small class="nextTrial">Next trial · '+(id===9?'A hidden challenge':guardianTrials[id].name)+'</small>':'')+
    (owned?control:'<div class="taskfoot"><span>'+(bottom||extra||(tab===0?gold(heroes[id].cost):relic('star')+' 1 star'))+'</span>'+control+'</div>')+'</section>'
  }).join('')+'</div>'
 }else{
  html+='<div class="grid tasks">'+trails.map(([id,name,cost])=>{
   const unlocked=stars>=cost,using=profile.settings.trail===id;
   actions[id]=()=>{if(starCount(profile)<cost)return;profile.settings.trail=using?'off':id;save();scrollBack()};
   return '<div class="mission trail'+(using?' pinned':'')+'"><canvas width="108" height="50" aria-hidden="true" data-trail="'+id+'"></canvas><h3>'+name+'</h3>'+
   (unlocked?button(using?'Remove trail':'Equip',id,'minor mini','aria-pressed="'+using+'"'):'<span>'+relic('star')+' '+stars+' / '+starLabel(cost)+'</span>')+'</div>'
  }).join('')+'</div>'
 }
 if(tab!==3&&close!==pauseMenu)html+='<div class="taskplay">'+button(profile.run?'Continue run':'Choose guardian','play','primary')+'</div>';
 actions.play=()=>{home();continueMenu()};
 popup('missions','Missions',html,actions,close,true);
 panel.querySelectorAll('canvas[data-trail]').forEach(c=>trailSample(c,c.dataset.trail))
}
function rewardTab(r){
 if(recruitTasks.some(t=>{const a=recruitStatus(profile,t.id);return a.can||a.needsTrial}))return 0;
 return r.trailRewards?.length?3:null
}
function missionResults(r){
 const lines=r.missionWins||[];
 const rewards=(r.trailRewards||[]).map(s=>s+' trail unlocked');
 const available=recruitTasks.filter(t=>recruitStatus(profile,t.id).can);
 const trialReady=recruitTasks.find(t=>recruitStatus(profile,t.id).needsTrial&&lines.some(x=>x.startsWith(heroes[t.id].name)));
 const headline=available.length>1?available.length+' guardians ready to recruit':available.length?heroes[available[0].id].name+' ready to recruit':trialReady?heroes[trialReady.id].name+' trial ready':lines.length?'Missions complete':'';
 const count=r.starsEarned;
 return (headline?'<div class="missionreport"><b>'+headline+'</b>'+
  (count?' <span>+'+starLabel(count)+'</span>':'')+
  (lines.length?'<small>'+lines.join(' · ')+'</small>':'')+
  (rewards.length?'<strong>'+rewards.join(' · ')+'</strong>':'')+'</div>':targetLine())
}
