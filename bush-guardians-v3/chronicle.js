'use strict';
const badges=[
 ['First light','sun','Finish a Quick Hunt.',p=>p.quick>0],
 ['A helping paw','wing','Rescue a companion.',p=>p.saved.length>0],
 ['On a roll','bolt','Reach a 15-defeat chain.',p=>p.bestChain>=15],
 ['Good company','heart','Find all four companions.',p=>p.saved.length===4],
 ['Caretaker','sanctuary','Raise any building to its highest level.',p=>p.levels.some((v,i)=>v===buildings[i][3].length)],
 ['Bush council','camp','Recruit 9 guardians.',p=>p.unlocked.length>=9],
 ['Four hearts','leaf','Win an Expedition.',p=>p.wins>0],
 ['Trailblazer','star','Win a Daily Trail.',p=>Object.values(p.daily).some(d=>d.won)],
 ['Through the fire','ember','Clear Wildfire.',p=>p.wild>0],
 ['Still standing','shield','Clear 25 waves of Endless.',p=>p.bestWave>=25],
 ['Alchemist','frost','Trigger five different synergies.',p=>p.synergy.length>=5],
 ['Many faces','moon','Try 27 evolutions.',p=>p.forms.length>=27],
 ['Legends','crown','Win campaigns with 9 guardians.',p=>p.masters.length>=9],
 ['Pathfinder','boots','Complete all four routes.',p=>p.paths?.length===4],
 ['Seasoned hunter','claw','Win a weekly boss challenge.',p=>p.weekStars>0],
 ['Trail master','crown','Win a Legendary campaign.',p=>p.legend>0],
 ['Forgemaster','ember','Discover all four weapon fusions.',p=>p.forged?.length===4],
 ['Seven trials','star','Pass all seven guardian trials.',p=>p.passedTrials?.length===7]
];
function recordRun(p,r,win){
 if(r.mode==='endless')p.bestWave=Math.max(p.bestWave,clearedWaves(r));
 if(r.day){
  let key=r.day.stamp,old=p.daily[key],score=dailyScore(r);
  p.daily[key]={score:Math.max(score,old?.score||0),won:win||!!old?.won};
 }
 if(!r.week&&r.evo>=0&&!p.forms.includes(r.hero*3+r.evo))p.forms.push(r.hero*3+r.evo);
 for(let [a,b,k] of combos)if(r.buffs[a]&&r.buffs[b]&&!p.synergy.includes(k))p.synergy.push(k);
 p.bestChain=Math.max(r.bestChain||0,p.bestChain);
 return checkBadges(p)
}
function checkBadges(p){
 let unlocked=[];
 badges.forEach(([name,icon,d,met],i)=>{
  if(!p.achieved.includes(i)&&met(p)){p.achieved.push(i);unlocked.push(name)}
 });
 return unlocked
}
function records(){
 const d=today(),entry=profile.daily[d.stamp];
 return '<div class="stack compact">'+stats([['Top chain',profile.bestChain],['Endless waves',profile.bestWave],['Daily best',entry?.score||0]])+
 '<p class="tone">'+profile.achieved.length+' / '+badges.length+' badges earned</p><div class="grid">'+badges.map(([n,i,d],j)=>'<div class="tile">'+relic(profile.achieved.includes(j)?i:'lock')+'<span><b>'+n+'</b><small>'+d+'</small></span></div>').join('')+'</div></div>'
}
function gallery(){
 return '<p class="tone">'+profile.forms.length+' / 30 forms discovered · Evolve after wave three.</p>'+heroes.filter(h=>guardianName(h.index)===h.name).map(h=>'<section class="gallery"><h3>'+h.name+'</h3><div>'+h.evos.map(([n,k,d],j)=>'<div class="entry">'+showForm(h.index,j)+'<b>'+n+'</b><small>'+d+'</small><em>'+(profile.forms.includes(h.index*3+j)?'Discovered':'Untried')+'</em></div>').join('')+'</div></section>').join('')
}
function giftChoice(id,h,r,k,evo,i){
 if(evo){
  const discovery=profile.forms.includes(r.hero*3+i)?'✓ Discovered':'New form';
  return button(showForm(r.hero,i)+'<span><b>'+k[0]+'</b><small>'+k[2]+'</small><em>'+discovery+'</em>'+fusionHint(r,k,true)+'</span>',id,'option epic evolution')
 }
 let [name,icon,desc,cap]=gifts[k],rank=rarity(k),level=(r.buffs[k]||0)+1;
 let pairs=combos.filter(([a,b])=>!r.buffs[k]&&((a===k&&r.buffs[b])||(b===k&&r.buffs[a])));
 let more=pairs.map(e=>'<em>Unlock '+e[2]+' · '+e[3]+'</em>').join('');
 return button(relic(icon)+'<span><span class="rarity">'+tiers[rank]+(cap<99?' · '+level+'/'+cap:'')+'</span><b>'+name+'</b><small>'+desc+'</small>'+more+fusionHint(r,k)+'</span>',id,'option grade'+rank)
}
