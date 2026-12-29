'use strict';
// A guardian's two choices are copied into the run at departure. Keep only
// numeric selections in saves. Tuning, art and rules remain in the game.
const {
 talentLabel,talentSkin,showTalents,talentSetup,talentStats,talentAction,
 talentProgress,chooseTalent
}=(()=>{
 const skins=['Opal Knight','Red Desert','Midnight Wing','Sunlit Reef','Rose Gum',
  'Pearl Guard','Winter Fang','Dusklight','Emerald Gale','Southern Cross'];

 // Active skills reward movement or timing. They don't roll for procs, change
 // the gift pool or extend the invulnerability window of a special.
 function ripple(r,rad,colour){
  effect(r,'ring',r.p,.29,{rad,color:colour})
 }
 function sweep(r,radius,damage,force){
  shock(r,r.p,radius,damage,heroes[r.hero].color,force)
 }
 function chill(r,radius,seconds){
  ripple(r,radius,'#95eeff');
  for(const m of r.mobs)if(!m.dead&&m.arm<=0&&dist(r.p,m)<radius+m.r)
   m.chill=Math.max(m.chill,seconds)
 }
 function erase(r,count,rad){
  let remaining=count;
  ripple(r,rad,'#99f2d1');
  for(let i=r.bullets.length-1;i>=0&&remaining;i--){
   const s=r.bullets[i];
   if(!s.bad||dist(r.p,s)>rad)continue;
   effect(r,'burst',s,.22,{color:'#afffdb'});
   r.bullets.splice(i,1);remaining--
  }
 }
 function scatter(r,kind,count,power,reach,colour){
  for(let j=0;j<count;j++)shoot(r,kind,TAU*j/count,230,reach,power,colour,false,'talent')
 }
 function nearest(r,rad){
  let target=null;
  for(let m of r.mobs){
   if(m.dead||m.arm>0||m.dive>0)continue;
   const d=dist(r.p,m);
   if(d<rad){target=m;rad=d}
  }
  return target
 }
 function drawLoot(r,rad){
  ripple(r,rad,'#ffdb84');
  for(let d of r.drops)if(dist(d,r.p)<rad){
   d.x=r.p.x;d.y=r.p.y
  }
 }
 function flash(r,rad,power){
  const m=nearest(r,rad);
  if(m)sparkStrike(r,m,power)
 }
 function scorch(r,rad,time){
  ripple(r,rad,'#ffc07b');
  for(let m of r.mobs)if(!m.dead&&m.arm<=0&&dist(m,r.p)<rad+m.r)
   m.ember=Math.max(time,m.ember)
 }
 function haste(r,amount){
  r.p.dashCD=Math.max(0,r.p.dashCD-amount)
 }
 function focus(r,amount){
  r.p.cd=Math.max(0,r.p.cd-amount)
 }
 const burst=(name,text,action)=>({name,text,action,event:'special'});
 const dash=(name,text,action)=>({name,text,action,event:'dodge'});
 const path=(name,icon,text,stats,a,b)=>({name,icon,text,stats,skills:[a,b]});
 const paths=[
  // Wombat
  [path('Ironbark','shield','Quake cooldown −8% · Speed −4%',{cd:.92,speed:.96},
    burst('Stone wall','Quake breaks up to 3 nearby shots.',r=>erase(r,3,115)),
    burst('Clay pit','Quake slows nearby foes for 1.6s.',r=>chill(r,155,1.6))),
   path('Blazing edge','ember','Reach +9% · Quake cooldown +6%',{range:1.09,cd:1.06},
    dash('Hot coals','Dodge ignites close foes for 0.8s.',r=>scorch(r,60,.8)),
    dash('Tremor','Dodge pushes foes away for 1 damage.',r=>sweep(r,75,1,150)))],
  // Kangaroo
  [path('Long bound','boots','Speed +8% · Reach −5%',{speed:1.08,range:.95},
    dash('Dust kick','Dodge scatters 3 short wind blades.',r=>scatter(r,'wind',3,1.2,98,'#b1ffcc')),
    dash('Pouch','Dodge pulls in nearby drops.',r=>drawLoot(r,132))),
   path('Outrider','wing','Reach +10% · Speed −5%',{range:1.1,speed:.95},
    burst('Slipstream','Burst cuts 1s off a recharging dodge.',r=>haste(r,1)),
    burst('Tailwind','Burst clears up to 2 nearby shots.',r=>erase(r,2,130)))],
  // Cockatoo
  [path('Thunderhead','bolt','Storm cooldown −7% · Reach −5%',{cd:.93,range:.95},
    dash('Static','Dodge zaps the nearest foe for 2.',r=>flash(r,205,2)),
    burst('Thunderclap','Storm repels nearby foes for 2 damage.',r=>sweep(r,90,2,220))),
   path('High flight','wing','Dodge cooldown −10% · Power −4%',{dodge:.90,power:.96},
    dash('Swoop','Dodge breaks a nearby shot.',r=>erase(r,1,110)),
    dash('Cold front','Dodge slows close foes for 1s.',r=>chill(r,88,1)))],
  // Platypus
  [path('Riverbank','frost','Riptide cooldown −8% · Speed −4%',{cd:.92,speed:.96},
    burst('Undertow','Riptide gathers drops within its reach.',r=>drawLoot(r,207)),
    burst('Flood crest','Riptide breaks up to 3 nearby shots.',r=>erase(r,3,132))),
   path('Spur','fang','Power +6% · Reach −5%',{power:1.06,range:.95},
    dash('Spill','Dodge scatters 3 small venom bubbles.',r=>scatter(r,'drop',3,.85,108,'#82ffe1')),
    dash('Backwash','Dodge leaves a slowing pool for 1.2s.',r=>ground(r,'tide',r.p,53,1.2,.35)))],
  // Koala
  [path('Gum blossom','leaf','Bloom cooldown −6% · Reach −4%',{cd:.94,range:.96},
    burst('Leaf fall','Bloom casts 4 extra leaves.',r=>scatter(r,'leaf',4,1.55,148,'#c8ff9a')),
    burst('Shelter','Bloom breaks up to 3 nearby shots.',r=>erase(r,3,118))),
   path('Canopy','boots','Speed +9% · Power −4%',{speed:1.09,power:.96},
    dash('Tangle','Dodge leaves slowing vines for 1.3s.',r=>ground(r,'vine',r.p,52,1.3,.45)),
    dash('Harvest','Dodge gathers nearby drops.',r=>drawLoot(r,145)))],
  // Echidna
  [path('Long quill','claw','Reach +10% · Speed −5%',{range:1.1,speed:.95},
    dash('Pinwheel','Dodge scatters 5 small quills.',r=>scatter(r,'quill',5,1,123,'#fff7bf')),
    dash('Barbs','Dodge slows nearby foes for 1.2s.',r=>chill(r,81,1.2))),
   path('Rampart','shield','Bristle cooldown −7% · Power −4%',{cd:.93,power:.96},
    burst('Deflect','Bristle clears up to 3 nearby shots.',r=>erase(r,3,120)),
    burst('Shatter','Bristle smashes objects farther away.',r=>smash(r,r.p,222,2)))],
  // Tasmanian devil
  [path('Stalker','moon','Speed +7% · Reach −4%',{speed:1.07,range:.96},
    dash('Ambush','Dodge strikes nearby foes for 1.4.',r=>sweep(r,62,1.4,12)),
    dash('Slip past','Dodge clears a nearby shot.',r=>erase(r,1,120))),
   path('Red mist','claw','Critical chance +5 pts · Speed −5%',{crit:.05,speed:.95},
    burst('Cinders','Frenzy ignites close foes for 1.2s.',r=>scorch(r,94,1.2)),
    burst('Pursuit','Frenzy cuts 1.2s off a recharging dodge.',r=>haste(r,1.2)))],
  // Quokka
  [path('Sunrise','sun','Power +5% · Dodge cooldown +6%',{power:1.05,dodge:1.06},
    burst('Heat haze','Daybreak slows close foes for 1s.',r=>chill(r,116,1)),
    burst('Flare','Daybreak zaps the nearest foe for 3.',r=>flash(r,202,3))),
   path('Pathfinder','magnet','Pickup radius +33 · Reach −4%',{pull:33,range:.96},
    dash('First light','Dodge cuts 0.25s off a charging special.',r=>focus(r,.25)),
    dash('Sunburst','Dodge repels foes for 1 damage.',r=>sweep(r,65,1,175)))],
  // Cassowary
  [path('Gale','wing','Reach +9% · Power −4%',{range:1.09,power:.96},
    burst('Windbreak','Stampede clears up to 3 nearby shots.',r=>erase(r,3,125)),
    burst('Updraft','Stampede cuts 1s off a recharging dodge.',r=>haste(r,1))),
   path('Fleet feet','boots','Dodge cooldown −10% · Reach −5%',{dodge:.9,range:.95},
    dash('Razor grass','Dodge launches 3 short wind blades.',r=>scatter(r,'wind',3,1.2,123,'#98e6ff')),
    dash('Whirlwind','Dodge sweeps in nearby drops.',r=>drawLoot(r,145)))],
  // Thylacine
  [path('Night hunt','moon','Power +6% · Speed −5%',{power:1.06,speed:.95},
    burst('Frostbite','Your special slows nearby foes for 1.5s.',r=>chill(r,102,1.5)),
    burst('Aftershock','Your special zaps the nearest foe for 4.',r=>flash(r,175,4))),
   path('Ghost track','star','Dodge cooldown −9% · Power −4%',{dodge:.91,power:.96},
    dash('Vanish','Dodge breaks a nearby shot.',r=>erase(r,1,114)),
    dash('Echo','Dodge cuts 0.3s off a charging special.',r=>focus(r,.3)))]
 ];

 function talentProgress(p,id){
  const n=[0,1,2].filter(e=>p.forms.includes(id*3+e)).length;
  const crown=p.masters.includes(id),owned=p.unlocked.includes(id);
  const saved=p.talents?.[id],canWear=owned&&n===3&&crown;
  const branch=owned&&n>=1&&[1,2].includes(saved?.branch)?saved.branch:0;
  const leaf=branch&&n>=2&&[1,2].includes(saved?.leaf)?saved.leaf:0;
  return {owned,n,crown,canWear,branch,leaf,skin:canWear&&saved?.skin===true}
 }
 function chooseTalent(p,id,key,choice){
  const {owned,n,canWear,branch,leaf,skin}=talentProgress(p,id);
  if(!owned||!paths[id])return false;
  const next={branch,leaf,skin};
  if(key==='skin'&&canWear)next.skin=!skin;
  else if(key==='branch'&&n>=1&&[0,1,2].includes(choice)){
   if(choice===branch)return false;
   next.branch=choice;next.leaf=0
  }else if(key==='leaf'&&branch&&n>=2&&[0,1,2].includes(choice))next.leaf=choice;
  else return false;
  if(!p.talents)p.talents={};
  p.talents[id]=next;
  return true
 }
 function talentSkin(p,id){return talentProgress(p,id).skin}
 function talentLabel(p,id){
  const {n,branch,leaf,owned}=talentProgress(p,id);
  const ready=owned?Math.min(2,n)-Number(!!branch)-Number(!!leaf):0;
  return 'Talents'+(ready?' · '+ready+' ready':'')
 }
 function fixed(r){return r.mode==='daily'||r.mode==='weekly'}
 function talentSetup(r,p){
  const {branch,leaf,skin}=talentProgress(p,r.hero);
  r.skin=skin;
  r.talent=!fixed(r)&&branch?{branch,leaf}:null
 }
 function talentStats(r){
  if(!r.talent||fixed(r))return;
  const path=paths[r.hero]?.[r.talent.branch-1];
  if(!path)return;
  for(const k in path.stats){
   if(k==='pull'||k==='crit')r.stats[k]+=path.stats[k];
   else r.stats[k]*=path.stats[k]
  }
 }
 function talentAction(r,type){
  if(!r.talent?.leaf||fixed(r)||r.phase!=='fight')return;
  const choice=paths[r.hero]?.[r.talent.branch-1]?.skills[r.talent.leaf-1];
  if(choice?.event===type)choice.action(r)
 }
 function showTalents(id,close=pickHero,focus=''){
  const {owned,n,crown,canWear,branch,leaf,skin}=talentProgress(profile,id);
  if(!owned||!paths[id])return close();
  const hero=heroes[id],pair=paths[id],current=pair[branch-1];
  const actions={done:close};
  const change=(key,value,name)=>{
   const top=panel.scrollTop;
   if(!chooseTalent(profile,id,key,value))return;
   save();
   showTalents(id,close,name);
   panel.scrollTop=top
  };
  const art=(rare,alt)=>'<canvas class="talentActor" width="88" height="68" data-regalia="'+Number(rare)+'" role="img" aria-label="'+alt+'"></canvas>';
  const card=(node,j,isPath)=>{
   const key=isPath?'branch':'leaf',index=j+1,action=key+index;
   const icon=isPath?node.icon:node.event==='dodge'?'boots':'star';
   const selected=(isPath?branch:leaf)===index;
   const locked=n<(isPath?1:2);
   const tail=isPath&&!branch?'<em>'+node.skills.map(s=>s.name).join(' or ')+'</em>':'';
   const badge=locked?relic('lock'):selected?'<i>✓</i>':'';
   actions[action]=()=>change(key,index,action);
   return button('<span class="talentTop">'+relic(icon)+badge+'</span><b>'+node.name+'</b><span>'+node.text+'</span>'+tail,
    action,'talentCard','aria-pressed="'+selected+'"'+(locked?' disabled':''))
  };
  let body='<div class="talentSheet"><div class="talentLead">'+art(skin,skin?skins[id]:hero.name)+
   '<div><h3>'+hero.name+'</h3><span>'+relic('leaf')+' '+n+'/3 forms</span><span>'+relic('crown')+' '+Number(crown)+'/1 crown</span></div></div>';
  const pathHint=n?'':'<p>Choose a form after wave 3 to unlock both paths.</p>';
  body+='<section><h3>Choose a path</h3>'+pathHint+'<div class="talentPair">'+pair.map((node,j)=>card(node,j,true)).join('')+'</div></section>';
  if(current){
   body+='<section class="talentSkills fork'+branch+'"><h3>Choose a skill</h3>'+
    (n<2?'<p>Discover a second form to unlock these skills.</p>':'')+
    '<div class="talentPair">'+current.skills.map((node,j)=>card(node,j,false)).join('')+'</div></section>'
  }
  const skinHint=canWear?(skin?'Equipped':'Unlocked'):'Try all three forms and win Expedition or Wildfire.';
  const skinControl=canWear?button(skin?'Use original':'Wear skin','wear','minor mini','aria-pressed="'+skin+'"'):relic('lock');
  body+='<div class="talentRare">'+art(true,skins[id]+' preview')+'<div><em>Mastery skin</em><b>'+skins[id]+'</b><span>'+skinHint+'</span></div>'+skinControl+'</div>'+
   '<p class="talentNote">Switch freely before a run. New paths reset your skill. Daily and weekly challenges use fixed stats.</p>'+
   '<div class="flex">'+(branch?button('Reset talents','reset','minor'):'')+button('Done','done','minor finish')+'</div></div>';
  actions.wear=()=>change('skin',null,'wear');
  actions.reset=()=>change('branch',0,'branch1');
  const next=focus||(!n?'done':'branch'+(branch||1));
  popup('talents','Talents',body,actions,close,false,false,'[data-do="'+next+'"]');
  for(const c of panel.querySelectorAll('canvas[data-regalia]')){
   const g=c.getContext('2d');
   formSprite(g,id,-1,44,57,id===9?26:36,.68,false,1,{skin:c.dataset.regalia==='1'})
  }
 }
 return {talentLabel,talentSkin,showTalents,talentSetup,talentStats,talentAction,talentProgress,chooseTalent}
})();
