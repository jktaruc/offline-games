'use strict';
const panel=$('panel'),overlay=$('overlay'),keyName='ronin.bg.wild.1';
let profile,run=null,page='home',back=null,chosen=0,selectedMode='story',layoutBack=null,saveAvailable=true,toastTimer;
function notify(s){clearTimeout(toastTimer);$('snack').textContent=s;$('snack').hidden=false;toastTimer=setTimeout(()=>$('snack').hidden=true,2700)}
// Compare with the exact stored text (including a missing first save).
// A tab left open during an update must never overwrite a newer profile.
let loadedSave,unreadable=false;
function checkSave(){
 if(unreadable)throw Error('Unreadable save');
 if(loadedSave!==undefined&&localStorage.getItem(keyName)!==loadedSave)throw Error('Newer save')
}
function writeProfile(value){
 checkSave();
 const text=JSON.stringify(value);
 localStorage.setItem(keyName,text);
 if(loadedSave!==undefined)loadedSave=text
}
function readProfile(){
 let d=fresh();
 try{
  loadedSave=localStorage.getItem(keyName);
  const raw=JSON.parse(loadedSave);
  if(raw&&raw.v===1&&Array.isArray(raw.levels)&&Array.isArray(raw.unlocked)){
   let copy={...d,...raw,settings:{...d.settings,...raw.settings}};
   if(![0,1,2].includes(copy.assistLosses))copy.assistLosses=0;
   if(copy.run&&(!heroes[copy.run.hero]||!modes[copy.run.mode]||!copy.run.p||!Array.isArray(copy.run.mobs)))throw Error('Unreadable run');
   migrate(copy.run);
   if(copy.run&&!copy.run.missionDay)copy.run.missionDay=copy.run.day?.stamp||today().stamp;
   if(copy.run&&campaign(copy.run)&&!copy.run.travel)routeSetup(copy.run,copy);
   d=copy
  }else if(loadedSave!==null)throw Error('Unreadable save');
  unreadable=false
 }catch(e){unreadable=true;saveAvailable=false}
 return d
}
function save(){
 try{writeProfile(profile);saveAvailable=true}
 catch(e){if(saveAvailable)notify(e.message==='Newer save'?'Progress changed in another tab. Saving here has stopped.':'Storage unavailable. Keep this tab open to play.');saveAvailable=false}
}
function stash(){
 if(!run||['won','lost'].includes(run.phase))return;
 profile.run=run;save()
}
function bank(r){
 if(r.banked)return r.paid;
 if(r.trial){trialBank(profile,r);r.awards=checkBadges(profile);profile.run=null;save();return r.paid}
 recordRivals(profile,r);
 const oldStars=starCount(profile);
 const before=missionList(profile,null,r.missionDay||today().stamp);
 logMissions(profile,r);
 profile.paths=mergedPaths(profile,r);recordTrial(profile,r);
 let win=r.phase==='won',n=harvest(r);
 // Bank once, even if the player closes the game during the finale.
 if(r.mode==='story'||r.mode==='quick'){
  if(win)profile.assistLosses=0;
  else if(r.phase==='lost'&&!r.assist){
   profile.assistLosses=Math.min(2,profile.assistLosses+1);
   r.offerAssist=profile.assistLosses===2&&!profile.settings.assist
  }
 }
 profile.seeds+=n;profile.kills+=r.kills;profile.runs++;
 profile.record=Math.max(r.kills,profile.record);
 if(win){
  if(r.mode==='quick')profile.quick++;
  else if(!miniRun(r)){profile.wins++;if(r.mode==='wild')profile.wild++;if(r.mode==='legend')profile.legend++;if(!profile.masters.includes(r.hero))profile.masters.push(r.hero)}
 }
 for(let id in r.seen)profile.seen[id]=(profile.seen[id]||0)+r.seen[id];
 for(let i of r.pals)if(!profile.saved.includes(i))profile.saved.push(i);
 for(let i of r.clears)if(!miniRun(r)&&!profile.cleared.includes(i))profile.cleared.push(i);
 for(const i of r.fusion?.active||[])if(!profile.forged.includes(i))profile.forged.push(i);
 n+=legacyBank(profile,r);
 r.awards=recordRun(profile,r,win);
 r.paid=n;r.banked=true;
 const after=missionList(profile,null,r.missionDay);
 r.missionWins=after.filter((t,i)=>!t.owned&&t.n>=t.goal&&before[i].n<t.goal).map(t=>t.tab===0?t.name+' mission complete':t.tab===1?t.label:t.name+' mastery · rare skin unlocked');
 if(r.weekFirst)r.missionWins.push('Weekly boss');
 r.starsEarned=starCount(profile)-oldStars;
 r.trailRewards=trails.filter(([id,name,cost])=>oldStars<cost&&starCount(profile)>=cost).map(t=>t[1]);
 if(profile.target&&after.some(t=>t.key===profile.target&&t.tab!==0&&t.n>=t.goal))profile.target='';
 profile.run=null;save();return n
}
function button(label,action,cls='minor',extra=''){return '<button type="button" class="'+cls+'" data-do="'+action+'" '+extra+'>'+label+'</button>'}
const primary=(label,key)=>button(label,key,'primary'),stack=s=>'<div class="stack">'+s+'</div>',flex=s=>'<div class="flex">'+s+'</div>',title=s=>'<h2 class="px">'+s+'</h2>',kicker=s=>'<div class="eyebrow">'+s+'</div>',gold=n=>'<span class="val">'+relic('seed')+n+'</span>',wallet=()=>'<div class="metric">'+relic('seed')+profile.seeds+' seeds</div>';
function guardianName(id){return id===9&&!(profile.paths?.length>=4||profile.unlocked.includes(id))?'Lost guardian':heroes[id].name}
function face(i,cls=''){
 if(i===9)return '<canvas aria-hidden="true" class="face tiger '+cls+(guardianName(i)!==heroes[i].name?' unknown':'')+'" data-tiger width="96" height="96"></canvas>';
 return '<span aria-hidden="true" class="face '+cls+'" style="background-position:'+(i%3)*50+'% '+Math.floor(i/3)*50+'%"></span>'}
function option(id,key,head,sub,badge='',more='',disabled=false){
 return button(relic(key)+'<span><b>'+head+'</b><small>'+sub+'</small>'+(more?'<em>'+more+'</em>':'')+'</span>'+badge,id,'option',disabled?'disabled':'')
}
function cards(labels,current){
 return '<div class="tabs">'+labels.map((s,i)=>button(s,'tab'+i,current===i?'on':'','aria-pressed="'+(current===i)+'"')).join('')+'</div>'
}
function popup(kind,heading,html,actions,close,wide=false,camp=false,focus=null,pinned=''){
 page=kind;back=close;resetControls();muteMusic();
 overlay.hidden=false;overlay.className=camp?'camp':'';
 $('home').setAttribute('inert','');$('play').setAttribute('inert','');
 panel.className=wide?'wide':'';panel.setAttribute('aria-label',heading);
 const content=(close?button(ico('close'),'close','tiny','aria-label="Close"'):'')+title(heading)+html;
 if(pinned)panel.classList.add('results');
 panel.innerHTML=pinned?'<div class="resultScroll" tabindex="0" role="region" aria-label="Run details">'+content+'</div><div class="resultFoot">'+pinned+'</div>':content;
 decorate(panel);portraitSprites();paintCards(panel);panel.scrollTop=0;
 panel.querySelectorAll('[data-do]').forEach(b=>b.onclick=()=>{
  if(page!==kind||!b.isConnected)return;
  const action=b.dataset.do==='close'?close:actions[b.dataset.do];
  if(action){unlockAudio();cue('tap');action()}
 });
 let focusEl=(focus&&panel.querySelector(focus))||panel.querySelector('.primary:not(:disabled)')||panel.querySelector('button:not(:disabled)');
 if(focusEl)focusEl.focus({preventScroll:true});
}
function hidePopup(){
 overlay.hidden=true;panel.innerHTML='';back=null;
 $('home').removeAttribute('inert');$('play').removeAttribute('inert')
}
function home(){
 run=null;finishProgress=0;arena=null;biome=-1;hidePopup();muteMusic();page='home';resetControls();$('home').hidden=false;$('play').hidden=true;
 $('vault').innerHTML=relic('seed')+profile.seeds;
 $('begin').innerHTML=relic('battle')+'<span class="px">'+(profile.run?'Continue':'Play')+'</span>';
 decorate($('begin'));setMissionHome();audioButtons()
}
function continueMenu(){
 const r=profile.run;
 if(!r)return pickHero();
 const h=heroes[r.hero],map=biomes[r.region];
 popup('resume','Saved run',stack(face(r.hero,'medal')+'<p><strong>'+h.name+' · '+modes[r.mode][0]+'</strong><br>'+(r.trial?trialStatus(r):map.name+' · '+waveLabel(r))+'</p>'+stats([['HP',r.p.hp+'/'+r.p.max],['Defeated',r.kills],['Time',timeText(r.total)]])+primary('Resume','go')+button(r.trial?'Leave trial':'End run and bank '+harvest(r)+' seeds','end')),{go:()=>{run=r;enterRun()},end:()=>confirmEnd(r,continueMenu)},home)
}
function confirmEnd(r,cancel){
 popup('forfeit','End this run?',stack((r.trial?'<p>Leave this trial? You can start again for free.</p>':'<p>Keep your <strong>'+harvest(r)+' seeds</strong>, mission progress and journal discoveries. The current battle will end.</p>')+primary('Keep playing','no')+button('End run','yes')),{no:cancel,yes:()=>{bank(r);home();if(r.missionWins.length)notify('Missions complete · '+r.missionWins.length+(r.starsEarned?' · +'+starLabel(r.starsEarned):''));else if(r.awards.length)notify('Badges earned · '+r.awards.join(' · '))}},cancel)
}
function pickHero(){
 let html='<div class="heroArea"><div class="roster">'+heroes.map((h,i)=>button(face(i)+(profile.unlocked.includes(i)?profile.masters.includes(i)?relic('crown'):'':relic('lock')),'h'+i,'person '+(!profile.unlocked.includes(i)?'locked':'')+(chosen===i?' chosen':''),'aria-pressed="'+(chosen===i)+'" aria-label="'+guardianName(i)+(profile.unlocked.includes(i)?'':' locked')+'"')).join('')+'</div><div id="brief" class="brief"></div></div>';
 let actions={};heroes.forEach((_,i)=>actions['h'+i]=()=>{chosen=i;showBrief()});
 popup('select','Pick a guardian',html,actions,home,true,false,'button.chosen');showBrief()
}
function showBrief(){
 let h=heroes[chosen],{owned,can,met,needsTrial}=recruitStatus(profile,chosen),locked=!owned;
 const goal=missionList(profile).find(t=>t.tab===0&&t.id===chosen);
 panel.querySelectorAll('.person').forEach((b,i)=>{b.classList.toggle('chosen',i===chosen);b.setAttribute('aria-pressed',String(i===chosen))});
 const hidden=guardianName(chosen)!==h.name;
 $('brief').innerHTML=face(chosen)+(hidden?'<h3>Lost guardian</h3><p>A striped shadow follows your journey. Collect a track from each of the four routes to reveal it.</p>':'<div><h3>'+h.name+'</h3><div class="tone">'+h.role+' · '+(h.hp+profile.levels[0]+(profile.settings.assist?4:0))+' HP</div></div><p><strong>'+h.skill+'</strong> · '+h.info+'</p>')+
  (hidden?'':rivalBrief(chosen))+
  (locked?'<div class="recruitgoal">'+(needsTrial?'✓ Trial ready':met?'✓ Trial passed':goal.label+' · '+goal.n+'/'+goal.goal)+'<br>'+gold(profile.seeds)+' / '+h.cost+' seeds</div>':'')+
  primary(locked?needsTrial?'Play trial':can?'Recruit '+gold(h.cost):'View mission':'Choose mode','pick')+
  (locked?'':button(relic('star')+talentLabel(profile,chosen),'talent','minor skillpath'));
 paintCards($('brief'));paintHunters($('brief'));
 if(owned)$('brief').querySelector('[data-do="talent"]').onclick=()=>{cue('tap');showTalents(chosen,pickHero)};
 let btn=$('brief').querySelector('[data-do="pick"]');
 btn.onclick=()=>{
  unlockAudio();
  if(locked){if(needsTrial)return showTrial(chosen,pickHero);if(can)tryRecruit(chosen,pickHero);else showMissions(0,pickHero,chosen)}
  else{cue('tap');pickMode()}
 }
}
function modeOpen(p,m){return m!=='trial'&&!!modes[m]&&(m!=='wild'||p.wins>0)&&(m!=='legend'||p.wild>0)}
function pickMode(){
 const keys=Object.keys(modes).filter(m=>m!=='trial'),actions={};
 const items=keys.map((mode,i)=>{
  const locked=!modeOpen(profile,mode);
  actions[mode]=()=>{selectedMode=mode;if(mode==='daily')return showDailyTrail();if(mode==='weekly')return showWeeklyBoss();if(profile.guide)rules(true);else beginRun()};
  return option(mode,locked?'lock':['battle','bolt','ember','sun','skull','moon','crown'][i],modes[mode][0],modes[mode][1],'',locked?(mode==='legend'?'Win Wildfire to unlock.':'Win an Expedition to unlock.'):mode==='daily'?heroes[today().hero].name+' · '+biomes[today().region].name+' · New each day':mode==='weekly'?biomes[weeklyTrial().region].title+(profile.trials[weeklyTrial().stamp]?' · '+profile.trials[weeklyTrial().stamp].toFixed(2)+'s':' · Win 3 stars'):modes[mode][2],locked)
 }).join('');
 popup('mode','Choose a mode',stack(targetLine()+items+(profile.settings.assist?'<p>Assist is off in Daily Trail and Weekly Boss.</p>':'')),actions,pickHero)
}
function rules(first=false){
 const touch=navigator.maxTouchPoints>0||matchMedia('(pointer: coarse)').matches;
 const move=touch?'Drag anywhere in the arena.':'Drag anywhere in the arena, or use WASD or arrows.';
 const strike=touch?'Use the on-screen buttons to dodge or trigger your special.':'Dodge with Shift or the dash button. Use Space or tap your special.';
 let text='<div class="stack compact">'+
 '<div class="tile">'+relic('boots')+'<span><b>Move to survive</b><small>'+move+' Your guardian attacks automatically.</small></span></div>'+
 '<div class="tile">'+relic('battle')+'<span><b>Dodge and strike</b><small>Turn away from red lines and pink circles. '+strike+'</small></span></div>'+
 '<div class="tile">'+relic('seed')+'<span><b>Follow the light</b><small>Gold seeds buy upgrades. Hearts with a white cross heal you. Pink arrows warn of a rush. Step out of pink circles.</small></span></div>'+
 '<p class="subline">Smash sparkling objects for loot. Touch cages to rescue friends. Evolve after wave 3.'+(run?.fusion&&run.evo>=0?' Pair gifts to forge weapons.':'')+' Visit Missions for recruitment trials.</p>'+
 primary(first?'Start '+modes[selectedMode][0]:'Got it','go')+'</div>';
 const prev=page==='pause'?pauseMenu:home;
 popup('rules','How to play',text,{go:()=>{if(first){profile.guide=false;beginRun()}else prev()}},first?pickMode:prev)
}
function stats(arr){return '<div class="pane stats">'+arr.map(([k,n])=>'<div><b>'+n+'</b>'+k+'</div>').join('')+'</div>'}
function showDailyTrail(){
 const d=today(),record=profile.daily[d.stamp];
 popup('daily','Daily trail',stack(face(d.hero,'medal')+'<p><strong>'+heroes[d.hero].name+' · '+biomes[d.region].name+'</strong><br>'+heroes[d.hero].info+'</p><p>Five waves with a loaned guardian and fixed stats. Sanctuary upgrades and Assist are off. Retry as often as you like.</p><div class="pane">Best today · '+(record?.score||0)+'<br><small>Score from defeats, waves, longest chain and health on victory. Resets at midnight UTC.</small></div>'+primary('Start daily trail','go')),{go:()=>profile.guide?rules(true):beginRun()},pickMode)
}
function sanctuary(tab=0,returnFn=home){
 let html='<div class="cardart"></div>'+flex(wallet())+'<div style="height:11px"></div>'+cards(['Buildings','Guardians','Rescues','Projects'],tab);
 let actions={tab0:()=>sanctuary(0,returnFn),tab1:()=>sanctuary(1,returnFn),tab2:()=>sanctuary(2,returnFn),tab3:()=>sanctuary(3,returnFn)};
 if(tab===0){
  html+='<div class="grid">'+buildings.map(([name,k,description,costs],i)=>{
   let lv=profile.levels[i],cost=costs[lv];
   actions['build'+i]=()=>{
    if(profile.levels[i]!==lv||!cost||profile.seeds<cost)return;
    let y=panel.scrollTop;profile.levels[i]++;profile.seeds-=cost;cue('clear');save();sanctuary(tab,returnFn);panel.scrollTop=y;notify(name+' upgraded!')
   };
   return button(relic(k)+'<span><b>'+name+' · '+lv+'/'+costs.length+'</b><small>'+description+'</small><em>'+(cost?'Upgrade '+gold(cost):'Fully restored')+'</em></span>','build'+i,'tile',!cost||cost>profile.seeds?'disabled':'')
  }).join('')+'</div><div class="caption">Building upgrades apply to new runs.</div>'
 }else if(tab===1){
  html+='<div class="grid">'+heroes.map((h,i)=>{
   const {owned,can}=recruitStatus(profile,i);
   actions['unlock'+i]=()=>{
    const y=panel.scrollTop,restore=()=>{sanctuary(1,returnFn);panel.scrollTop=y};
    if(can)tryRecruit(i,restore);else showMissions(0,restore,i)
   };
   return button('<span class="miniPic">'+face(i)+'</span><span><b>'+guardianName(i)+'</b><small>'+(guardianName(i)===h.name?h.role:'Explore all routes')+'</small><em>'+(owned?'Recruited':can?'Recruit '+gold(h.cost):'View mission · '+gold(h.cost))+'</em></span>','unlock'+i,'tile',owned?'disabled':'')
  }).join('')+'</div>'
 }else if(tab===3)html+=worksMenu(actions,returnFn);
 else{
  html+='<div class="grid">'+pals.map(([name,k,d],i)=>'<div class="tile">'+relic(profile.saved.includes(i)?k:'lock')+'<span><b>'+name+'</b><small>'+d+'</small><em>'+(profile.saved.includes(i)?'Rescued in ':'Find in ')+biomes[i].name+'</em></span></div>').join('')+'</div><div class="caption">Rescue friends in wave 2 of each region. They stay until the run ends.</div>'
 }
 popup('sanctuary','Sanctuary',html,actions,returnFn,true,true)
}
function journal(tab=0){
 if(checkBadges(profile).length)save();
 let html=cards(['Records','Routes','Badges','Forms','Shadows','Synergies','Forge','Rivals'],tab);
 if(tab===0){
  html+=stack(flex(button(relic('crown')+' Legacy','legacy','minor mini')+button(relic('ember')+' Weapon forge','tab6','minor mini'))+stats([['Runs',profile.runs],['Defeated',profile.kills],['Best hunt',profile.record]])+stats([['Campaigns won',profile.wins],['Quick wins',profile.quick],['Wildfire wins',profile.wild]])+
   '<div class="grid">'+biomes.map((v,i)=>'<div class="tile">'+relic(profile.cleared.includes(i)?'crown':'moon')+'<span><b>'+v.name+'</b><small>'+v.title+(profile.cleared.includes(i)?' defeated':' awaits')+'</small></span></div>').join('')+'</div>'+
   '<p>'+profile.masters.length+' / 10 guardian crowns · '+profile.legend+' Legendary wins.</p>')
 }else if(tab===1)html+=routeBook();
 else if(tab===2)html+=records();
 else if(tab===3)html+=gallery();
 else if(tab===4){
  html+='<p class="atlasintro">Watch for wild rescues and raids on waves 3 and 4 of each region. Green crosses mark healers. Break the blue plates to stun a boss. Boss armour cracks under repeated attacks. Gold elites fire a fan of shots. Red elites mark a blast on the ground. Blue elites block a hit with armour.</p><div class="grid">'+Object.keys(enemies).filter(k=>!hunterKinds.has(k)).map(k=>'<div class="tile"><canvas class="guideart" data-sprite="'+k+'" width="74" height="68"></canvas><span><b>'+enemies[k][0]+'</b><small>'+enemies[k][1]+'</small><em>'+(k in profile.seen?profile.seen[k]+' defeated':'Unseen')+'</em></span></div>').join('')+'</div>'
 }else if(tab===7)html+=rivalGuide(profile);
 else if(tab===6)html+=fusionGuide(profile);
 else{
  html+='<div class="grid">'+combos.map(([a,b,name,desc])=>'<div class="tile">'+relic(gifts[a][1])+'<span><b>'+name+(profile.synergy.includes(name)?' ✓':'')+'</b><small>'+gifts[a][0]+' + '+gifts[b][0]+'</small><em>'+desc+'</em></span></div>').join('')+'</div><div class="caption">Combine both gifts during a run to activate the bonus.</div>'
 }
 popup('journal','Field journal',html,{tab0:()=>journal(),tab1:()=>journal(1),tab2:()=>journal(2),tab3:()=>journal(3),tab4:()=>journal(4),tab5:()=>journal(5),tab6:()=>journal(6),tab7:()=>journal(7),legacy:()=>showLegacy(()=>journal()),secret:()=>showMissions(0,()=>journal(1),9)},home,true);
 if(tab===7)paintHunters(panel);
 panel.querySelectorAll('[data-sprite]').forEach(el=>{let k=el.dataset.sprite;sprite(el.getContext('2d'),k,37,62,enemies[k][4]>70?36:k==='snapper'?24:Math.min(57,enemies[k][4]*1.48),.4,false,1)})
}
function settings(prev=home){
 let actions={},s=profile.settings;
 let items=[['music','Music','Adventure and boss themes'],['sfx','Sound effects','Combat and menu sounds'],['solo','One thumb','Drag to steer, double-tap to dodge. Specials trigger near enemies.'],['haptic','Vibration','Impact feedback on supported devices'],['left','Left-handed','Put action buttons on the left'],['large','Larger text','Enlarge menu text and battle hints'],['lootLabels','Loot labels','Mark seeds and healing hearts in battle'],['numbers','Damage numbers','Show damage on ordinary hits'],['shake','Camera shake','Brief impact effects'],['assist','Assist mode','New runs get +4 HP, more damage and gentler enemies']];
 let html='<div class="stack compact">'+items.map(([k,label,d])=>{
  const audio=k==='music'||k==='sfx',enabled=s[k]&&!(audio&&s.muted);
  actions[k]=()=>{if(audio&&s.muted){s.sfx=false;s.music=false;s.muted=false} s[k]=!enabled;save();applySettings();let scroll=panel.scrollTop;settings(prev);panel.scrollTop=scroll;panel.querySelector('[data-do="'+k+'"]').focus({preventScroll:true})};
  return button('<span><b>'+label+'</b><small>'+d+'</small></span><span class="switch '+(enabled?'on':'')+'">'+(enabled?'On':'Off')+'</span>',k,'setting','aria-pressed="'+!!enabled+'"')
 }).join('')+'<p class="subline">'+(saveAvailable?'Progress is saved in this browser.':'Storage unavailable. Progress lasts for this tab only.')+'</p>'+button('Done','done')+'</div>';
 const quality=['Low','High','Ultra'];
 actions.quality=()=>{s.quality=(s.quality+1)%3;save();applySettings();settings(prev)};
 actions.layout=()=>arrangeControls(()=>settings(prev));
 html=flex(button('Graphics · '+quality[s.quality],'quality','minor mini')+button('Move controls','layout','minor mini'))+'<div style="height:15px"></div>'+html;
 actions.done=prev;
 if(!run){actions.transfer=()=>transferMenu(()=>settings(prev));html=button(relic('book')+' Transfer save','transfer','minor mini')+'<div style="height:12px"></div>'+html}
 popup('settings','Settings',html,actions,prev,false)
}
function pauseMenu(){
 let h=heroes[run.hero],b=run.buffs;
 let pairs=combos.filter(([a,c])=>b[a]&&b[c]).map(x=>x[2]);
 popup('pause','Paused',stack('<p><strong>'+h.name+(run.evo>=0?' · '+h.evos[run.evo][0]:'')+'</strong><br>'+biomes[run.region].name+' · '+timeText(run.total)+'</p>'+
  stats([['Wave',run.wave+1],['Defeated',run.kills],['Seeds',harvest(run)]])+'<p class="tone">Level '+run.level+' · Best chain '+run.bestChain+' · '+run.broken+(run.broken===1?' object':' objects')+' smashed</p>'+
  (Object.keys(b).length?'<div class="pane subline">'+Object.keys(b).map(k=>gifts[k][0]+(b[k]>1?' ×'+b[k]:'')).join(' · ')+(pairs.length?'<div class="tone">'+pairs.join(' · ')+'</div>':'')+'</div>':'')+
  legacyLine(run)+fusionLine(run)+routeReminder(run)+targetLine(run)+primary('Resume','go')+flex(button('Missions','missions')+button('Settings','set')+button('How to play','help'))+flex(button('Save & exit','exit')+button('End run','forfeit'))),
  {go:resume,missions:()=>showMissions(null,pauseMenu),set:()=>settings(pauseMenu),help:()=>rules(),exit:()=>{stash();home()},forfeit:()=>confirmEnd(run,pauseMenu)},resume)
}
function intermission(){
 let r=run,h=heroes[r.hero],actions={},body='',heading='';
 if(r.phase==='gift'||r.phase==='evolve'){
  let evo=r.phase==='evolve';heading=evo?'Evolve your guardian':'Choose a gift';
  body+=routeReminder(r)+fusionLine(r)+kicker('Wave '+(r.wave+1)+' cleared')+targetLine(r)+'<div class="stack compact">';
  (evo?h.evos:r.choices).forEach((k,i)=>{
   body+=giftChoice('c'+i,h,r,k,evo,i);
   actions['c'+i]=()=>{
    const activated=evo?[]:combos.filter(([a,b])=>!r.buffs[k]&&((a===k&&r.buffs[b])||(b===k&&r.buffs[a])));
    takeChoice(r,i);cue('clear');enterRun();
    if(activated.length)notify('Activated · '+activated.map(v=>v[2]).join(' + '))
   }
  });
  if(!evo&&r.rerolls>0){
   actions.roll=()=>{r.rerolls--;deal(r);stash();intermission()};
   body+=flex(button(relic('dice')+'Reroll · '+r.rerolls,'roll','minor mini')+button('Save & exit','exit','minor mini'))
  }else body+=flex(button('Save & exit','exit','minor mini'));
  body+='</div>'
 }else if(r.phase==='region'){
  if(campaign(r))return forkMenu(r);
  let next=biomes[(r.region+1)%4];heading='Heart restored';
  body=stack(targetLine(r)+'<div class="cardart"></div><p><strong>'+biomes[r.region].name+'</strong><br>'+biomes[r.region].end+'</p><div class="pane"><strong>Next · '+next.name+'</strong><p>'+next.story+'</p></div>'+primary('Enter '+next.name,'go')+button('Save & exit','exit'));
  actions.go=()=>{takeChoice(r,0);enterRun()}
 }
 actions.exit=()=>{stash();home()};
 popup('between',heading,body,actions,null,false,r.phase==='region')
}
function finishRun(){
 let r=run,w=r.phase==='won',cash=r.paid??bank(r),q=miniRun(r),h=heroes[r.hero];
 if(r.trial){
  const next=()=>{home();showMissions(0,home,r.hero)};
  const result=trialResults(r)+(r.awards.length?'<p class="tone">'+r.awards.join(' · ')+'</p>':'');
  popup('trialresult',w?'Trial passed':'Try again',stack(result+primary(w?'Return to missions':'Retry trial','next')+flex(button(w?'Replay trial':'Missions','other')+button('Main menu','home'))),{home,next:w?next:()=>{home();retryTrial(r)},other:w?()=>{home();retryTrial(r)}:next},home);
  if(w)celebrate(r);return
 }
 const assistCard=r.offerAssist?'<aside class="assistOffer"><p><strong>Tough run?</strong> Assist gives you +4 HP and gentler enemies.</p><small>You can turn it off in Settings</small>'+
  button('Retry with Assist','retryAssist','minor')+'</aside>':'';
 const again=()=>{
  home();selectedMode=r.mode;
  if(r.day)return showDailyTrail();
  if(r.week)return showWeeklyBoss();
  chosen=r.hero;beginRun()
 };
 const retry=primary(r.week?'Retry weekly boss':r.day?'Retry daily trail':w?'Play again':'Retry','again');
 let body=(w?'':face(r.hero,'medal'))+
  '<p><strong>'+(w?q?biomes[r.region].title+' has fallen!':biomes[3].end:'The shadows prevailed in '+biomes[r.region].name+'.')+'</strong></p>'+
  '<p>'+h.name+' · '+modes[r.mode][0]+' · '+timeText(r.total)+'</p>'+stats([['Waves',w?r.wave+1:r.wave],['Defeated',r.kills],['Seeds earned',cash]])+
  assistCard+
  (w&&!q?'<p>'+((profile.wins===1)?'Wildfire mode unlocked. ':r.mode==='wild'&&profile.wild===1?'Legendary mode unlocked. ':'')+'You earned a crown for '+h.name+'.</p>':'')+
  (r.day?'<p class="tone">Daily score · '+dailyScore(r)+' · Best '+profile.daily[r.day.stamp].score+'</p>':'')+
  (r.awards.length?'<p class="tone">Badges earned · '+r.awards.join(' · ')+'</p>':'')+
  weeklyReport(r)+routeReport(r)+legacyResults(r)+(r.fusion?.active.length?'<p class="tone">Forged · '+r.fusion.active.map(i=>recipes[i].name).join(' · ')+'</p>':'')+missionResults(r)+
  (r.week||r.day?'':flex(button('Change guardian','change','minor mini')))+
  flex(button('Missions','missions')+button('Sanctuary','camp')+button('Main menu','home'));
 popup('end',w?'Dawn breaks!':'Night falls',stack(body),{
  again,retryAssist:()=>{profile.settings.assist=true;again()},
  change:()=>{home();chosen=r.hero;pickHero()},
  missions:()=>{home();showMissions(rewardTab(r))},home,camp:()=>{home();openVillage()}
 },home,false,w&&!q,null,retry);
 if(r.offerAssist){profile.assistLosses=0;save()}
 if(w)celebrate(r)
}
function celebrate(r){
 const wrap=document.createElement('div');wrap.className='victory';wrap.setAttribute('aria-hidden','true');
 wrap.innerHTML=showForm(r.hero,r.evo);
 if(profile.settings.quality>0){
  for(let i=0;i<20;i++){
   const glint=document.createElement('i');
   const x=(i%2?1:-1)*(33+i*4.5);
   glint.style.cssText='--x:'+x+'px;--y:'+(-23-(i*39%63))+'px;--ink:'+['#ffe179','#a3fcdc','#ff9659'][i%3]+';animation-delay:'+i%5*.04+'s';
   wrap.appendChild(glint)
  }
 }
 panel.querySelector('h2').after(wrap);portraitSprites()
}
