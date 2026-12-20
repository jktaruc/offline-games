/* Optional presentation settings, deliberately outside career and save backups. */
window.UBeltQuality = (() => {
 const key='jc-ubelt/street-quality-v1', modes=['auto','low','medium','high'];
 const allowed=['low','normal','high'];
 function load(storage){
  const value={graphics:'auto',pedestrians:'normal',traffic:'normal'};
  try{
   const s=JSON.parse(storage.getItem(key)||'{}');
   if(modes.includes(s?.graphics))value.graphics=s.graphics;
   for(const k of ['pedestrians','traffic'])if(allowed.includes(s?.[k]))value[k]=s[k];
  }catch{}
  return {value,save(){try{storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}};
 }
 // Keep every vendor represented. Thin repeat walkers, not pairs or gameplay queues.
 function show(person,density,lite){
  if(person.j===0||density==='high'&&!lite)return true;
  const lead=person.j===3?(person.companionFirst?1:2):person.j;
  const rank=(person.i*7+lead*3)%10;
  return rank<(density==='high'?9:density==='normal'?(lite?7:9):4);
 }
 function vehicles(base,density,inRush,lite){
  const offset=density==='low'?-3:density==='high'?2:0;
  return Math.min(14,Math.max(3,base+offset+(inRush?(lite?1:2):0)));
 }
 return {load,show,vehicles};
})();
