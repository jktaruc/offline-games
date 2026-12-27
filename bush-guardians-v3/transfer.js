'use strict';
// A transfer stays on the player's device. Never place game data in a URL.
const previousKey=keyName+'.beforeTransfer';
function exportProgress(p){
 return JSON.stringify({game:'ronin-bush-guardians',edition:24,profile:p})
}
function parseProgress(text){
 function requireValid(ok){if(!ok)throw Error('Invalid Bush Guardians save')}
 requireValid(typeof text==='string'&&text.length<2000000);
 const doc=JSON.parse(text);
 requireValid(doc.game==='ronin-bush-guardians'&&doc.edition===24&&doc.profile?.v===1);
 const p=doc.profile;
 const normal=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const index=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
 const list=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(v=>index(v,n))&&new Set(a).size===a.length;
 const count=x=>Number.isSafeInteger(x)&&x>=0;
 const stamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x+'T12:00:00Z'));
 function safe(v,d=0){
  requireValid(d<18);
  if(typeof v==='string')requireValid(v.length<=450&&!/[<>"&\x00-\x1F]/.test(v));
  else if(typeof v==='number')requireValid(Number.isFinite(v)&&Math.abs(v)<1e13);
  else if(v&&typeof v==='object'){
   requireValid(!Array.isArray(v)||v.length<2048);
   for(const k of Object.keys(v)){requireValid(/^[a-z0-9_.:-]{1,80}$/i.test(k)&&!(k in Object.prototype)&&k!=='prototype');safe(v[k],d+1)}
  }
 }
 safe(p);
 // Exports from v2.4–v2.7 predate the Assist prompt.
 if(p.assistLosses===undefined)p.assistLosses=0;
 requireValid(index(p.assistLosses,3));
 requireValid(Object.keys(modes).includes(p.mode)&&typeof p.target==='string'&&typeof p.guide==='boolean');
 for(const [k,v] of Object.entries(fresh().settings))requireValid(typeof p.settings?.[k]===typeof v);
 for(const x of [p.seen,p.board?.progress])if(x)requireValid(Object.values(x).every(count));
 for(const [k,v] of Object.entries(fresh()))if(typeof v==='number')requireValid(count(p[k]));
 for(const [k,n] of Object.entries({unlocked:10,masters:10,forms:30,passedTrials:10,forged:4,achieved:badges.length,saved:4,cleared:4,works:3}))requireValid(list(p[k],n));
 requireValid([0,1,2].every(i=>p.unlocked.includes(i))&&p.unlocked.includes(p.last));
 requireValid(Array.isArray(p.levels)&&p.levels.length===6&&p.levels.every((v,i)=>index(v,buildings[i][3].length+1)));
 requireValid(Array.isArray(p.synergy)&&Array.isArray(p.paths)&&p.paths.every(k=>!!routes[k]));
 requireValid(normal(p.settings)&&index(p.settings.quality,3)&&normal(p.settings.layout)&&normal(p.daily)&&normal(p.seen)&&normal(p.trials));
 for(const [day,d] of Object.entries(p.daily))requireValid(stamp(day)&&normal(d)&&Number.isFinite(d.score)&&d.score>=0&&typeof d.won==='boolean');
 for(const pad of Object.values(p.settings.layout)){
  requireValid(normal(pad));
  for(const pair of Object.values(pad))requireValid(Array.isArray(pair)&&pair.length===2&&pair.every(n=>typeof n==='number'&&n>=0&&n<=1))
 }
 for(const [day,time] of Object.entries(p.trials))requireValid(stamp(day)&&typeof time==='number'&&time>=0);
 if(p.board)requireValid(stamp(p.board.day)&&normal(p.board.progress)&&list(p.board.evolved,10)&&count(p.board.earned));
 if(p.village)requireValid(normal(p.village)&&Array.isArray(p.village.plums));
 if(p.legacy){
  const v=p.legacy;
  requireValid(normal(v.weeks)&&normal(v.tales)&&list(v.friends,3)&&list(v.craft,4)&&list(v.hidden,4)&&list(v.champions,10));
  for(const a of Object.values(v.tales))requireValid(index(a.part,3)&&count(a.n));
  for(const a of Object.values(v.weeks))requireValid(Array.isArray(a)&&a.length===3&&a.every(count))
 }
 const validTracks=t=>normal(t)&&count(t.faced)&&count(t.alphas)&&index(t.regions,16);
 if(p.rivalBook)requireValid(normal(p.rivalBook)&&Object.entries(p.rivalBook).every(([key,t])=>hunterKinds.has(key)&&validTracks(t)));
 const r=p.run;
 if(r){
  requireValid(normal(r)&&index(r.hero,10)&&index(r.region,4)&&Number.isInteger(r.evo)&&r.evo>=-1&&r.evo<3&&count(r.wave)&&!r.banked);
  requireValid(['fight','gift','evolve','region'].includes(r.phase)&&Object.keys(modes).includes(r.mode)&&normal(r.p)&&Number.isFinite(r.p.hp)&&r.p.hp>0&&normal(r.stats)&&normal(r.buffs)&&stamp(r.missionDay));
  for(const key of ['mobs','bullets','zones','drops','effects','fields','quakes','tiles','objects','pals','choices','clears','compTime'])requireValid(Array.isArray(r[key]));
  requireValid(r.mobs.every(m=>m&&enemies[m.kind])&&r.choices.every(k=>gifts[k])&&Object.keys(r.buffs).every(k=>gifts[k]));
  if(r.wildRivals)requireValid(validTracks(r.wildRivals)&&Number.isFinite(r.wildRivals.next)&&count(r.wildRivals.call));
  const block=r.wildRivals?.alphaBlock;
  if(block!==undefined)requireValid(block===-1||count(block)&&block<=alphaBlock(r));
  for(const m of r.mobs)if(m.hunt||hunterKinds.has(m.kind)){
   requireValid(r.wildRivals&&normal(m.hunt)&&hunterKinds.get(m.kind)===r.hero&&[1,-1].includes(m.hunt.side)&&count(m.hunt.group));
   requireValid([m.hunt.homeX,m.hunt.homeY,m.hunt.rest,m.cast,m.dash,m.warn,m.aim].every(Number.isFinite));
   requireValid(typeof m.hunt.thief==='boolean'&&(m.hunt.carrying===undefined||Number.isFinite(m.hunt.carrying)&&m.hunt.carrying>=0));
   if(m.warn>0||m.dash>0)requireValid(m.hunt.rush>0&&m.hunt.reach>0&&[m.hunt.rush,m.hunt.reach].every(Number.isFinite));
  }
  requireValid(!!r.trial===(r.mode==='trial')&&(!r.trial||guardianTrials[r.hero]&&Array.isArray(r.trial.marks)));
  if(r.travel)requireValid(['found','taken','works','known'].every(k=>Array.isArray(r.travel[k])));
  if(r.fusion)requireValid(list(r.fusion.active,4)&&Array.isArray(r.fusion.casts)&&Array.isArray(r.fusion.cd));
  if(r.bush)requireValid(Array.isArray(r.bush.deck)&&Array.isArray(r.bushFinds)&&Array.isArray(r.rareFriends));
 }
 missionList(p,r,boardDay(p));starCount(p);
 return p
}
function commitProgress(next){
 // Reserve the undo slot before replacing the main save. No partial profile merge.
 const before=exportProgress(profile),copy=parseProgress(exportProgress(next));
 localStorage.setItem(previousKey,before);
 localStorage.setItem(keyName,JSON.stringify(copy));
 profile=copy;chosen=profile.last;saveAvailable=true
}
function transferMenu(close){
 const summary=p=>p.unlocked.length+' guardians · '+p.seeds+' seeds · '+p.runs+(p.runs===1?' run':' runs')+(p.run?'<br>Saved run · '+modes[p.run.mode][0]+' · '+heroes[p.run.hero].name:'');
 let backup='';
 try{backup=localStorage.getItem(previousKey)}catch(e){}
 const data=exportProgress(profile);
 const html=stack('<div class="transferinfo">'+summary(profile)+'</div><p>Save a copy on this device. In the other version, open Settings → Transfer save and choose the same file.</p>'+
  primary('Export save','export')+'<label for="readSave">Import a Bush Guardians save</label><input class="portable" type="file" id="readSave" data-ronin-native accept=".json,application/json">'+
  '<details><summary>Use copy and paste instead</summary><textarea class="portable" id="transferCode" aria-label="Save text" data-ronin-native spellcheck="false" placeholder="Paste a save here"></textarea>'+flex(button('Copy save','copy','minor mini transferbtn')+button('Read text','read','minor mini transferbtn'))+'</details>'+
  '<div role="status" class="transferinfo" id="transferInfo"></div>'+(backup?button('Review previous save','undo'):'')+button('Done','done'));
 const info=s=>{if($('transferInfo'))$('transferInfo').textContent=s};
 const again=()=>transferMenu(close);
 function review(text){
  if(page!=='transfer')return;
  let incoming;
  try{incoming=parseProgress(text)}catch(e){info('This file could not be read. Choose a save exported by Bush Guardians v2.4, v2.5, v2.6, v2.7, v2.8, v2.9, v2.10 or v3.0. Your progress is unchanged.');return}
  const body=stack('<p>Current game</p><div class="transferinfo">'+summary(profile)+'</div><p>Incoming game</p><div class="transferinfo">'+summary(incoming)+'</div><p>Importing will replace this browser’s progress. You can restore the previous save here.</p>'+primary('Import this save','confirm')+button('Cancel','cancel'));
  popup('confirmImport','Review save',body,{cancel:again,confirm:()=>{
   try{commitProgress(incoming)}catch(e){notify('Unable to store the save. Clear some device space and try again.');return}
   applySettings();home();notify('Save imported')
  }},again,false,false,'[data-do="cancel"]')
 }
 popup('transfer','Transfer save',html,{done:close,undo:()=>review(backup),read:()=>review($('transferCode').value.trim()),export:()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download='Bush-Guardians-'+today().stamp+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 },copy:async()=>{
  const field=$('transferCode');field.value=data;
  try{await navigator.clipboard.writeText(data);info('Save copied. Paste it into the other game.')}
  catch(e){field.focus();field.select();info('Copy the selected text into the other game.')}
 }},close);
 $('readSave').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  if(file.size>2000000)return info('Choose a Bush Guardians file smaller than 2 MB.');
  try{const raw=await file.text();if(e.target.isConnected)review(raw)}catch(err){info('Unable to read that file.')}
 }
}
