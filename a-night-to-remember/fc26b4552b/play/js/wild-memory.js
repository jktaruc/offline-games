// A small, species-local record of observed events. The world can be reseeded,
// so a memory never contains a resource index, a branch ID or a live actor.
export const supported = sp => sp === 'cockatoo' || sp === 'flyingfox';
export const distance = (a,b) => Math.hypot(a.x - b.x, a.z - b.z);
export const pointKey = p => p && Number.isFinite(p.x) && Number.isFinite(p.z)
  ? Math.round(p.x * 10) + '/' + Math.round(p.z * 10) : null;
export const nodeKey = n => n && pointKey(n) ? n.kind + '@' + pointKey(n) : null;
export const manual=g=>!g.bench && !g.autopilot?.on && !g.photo &&
  (g.mode==='free'||g.mode==='survival') && !g.blackout && !g.paused;
export function wildRecord(g) {
  const r=g.rec();
  if (!r.wild || typeof r.wild!=='object' || Array.isArray(r.wild)) r.wild={};
  return r.wild;
}
export const foods=sp=>sp==='cockatoo'?['lawn','gumnut']:sp==='flyingfox'?['blossom','fig']:[];
export const warningNames={dog:'Dog',crew:'Tree work',crowd:'Crowd',rival:'Territorial bird',person:'Walker',
  cat:'Cat',raptor:'Raptor'};
export const CAUTION_HOURS=24;
const validPoint=k=>typeof k==='string' && /^-?\d{1,5}\/-?\d{1,5}$/.test(k);
export function point(k) {
  const [x,z]=k.slice(k.indexOf('@')+1).split('/').map(Number);
  return {x:x/10,z:z/10};
}
export function foodKey(sp,k) {
  if (typeof k!=='string' || k.length>25) return false;
  return foods(sp).some(kind=>k.startsWith(kind+'@') && validPoint(k.slice(kind.length+1)));
}
const counts=['meals','shares','finds','solo','flock'];
const social=['shares','finds','landings','returns','alerts'];
const cap=n=>Number.isInteger(n)&&n>0?Math.min(999,n):0;
const genOK=n=>Number.isSafeInteger(n)&&n>0;
const clean=new WeakSet();
function sanitize(raw,sp) {
  const hours=Number.isFinite(raw?.hours) && raw.hours>=0 && raw.hours<1e8?raw.hours:0;
  const m={v:1,hours,food:[],alerts:[],friends:[]};
  const recent=(list,n)=>Array.isArray(list)?list.slice(0,n):[];
  const date=e=>Number.isFinite(e.at)&&e.at>=0&&e.at<=hours?e.at:0;
  function copy(e,out,keys) {
    for(const k of keys) if(cap(e[k])) out[k]=cap(e[k]);
    return keys.some(k=>out[k])?{...out,at:date(e)}:null;
  }
  for(const e of recent(raw?.food,8)) {
    if(!foodKey(sp,e?.key)||m.food.some(f=>f.key===e.key)) continue;
    const f=copy(e,{key:e.key},counts);
    if(!f) continue;
    if(Number.isInteger(e.left) && e.left>=0 && e.left<5 && Number.isFinite(e.due) &&
       e.due>f.at && e.due<=f.at+(e.key.startsWith('lawn@')?12:8)) {f.left=e.left;f.due=e.due;}
    m.food.push(f);
  }
  for(const e of recent(raw?.alerts,6)) {
    if(!validPoint(e?.key)||typeof e.kind!=='string'||!Object.prototype.hasOwnProperty.call(warningNames,e.kind) ||
        hours-date(e)>=CAUTION_HOURS) continue;
    m.alerts.push({key:e.key,kind:e.kind,at:date(e)});
  }
  m.alerts.sort((a,b)=>b.at-a.at);
  for(const e of recent(raw?.friends,6)) {
    if(!['scout','friend','young','parent'].includes(e?.role)||!genOK(e.gen)) continue;
    const f=copy(e,{role:e.role,gen:e.gen},social);
    if(f) m.friends.push(f);
  }
  if(validPoint(raw?.home)) m.home=raw.home;
  clean.add(m);
  return m;
}
export function memory(g,create=false) {
  const sp=g.animal.species.id;
  if(!supported(sp)) return null;
  const raw=g.rec().wild?.memory;
  if(clean.has(raw)) return raw;
  // Leave saves from a newer build untouched. Browsing an old profile is free.
  if((Number.isInteger(raw?.v)&&raw.v>1) || (!create && raw==null)) return null;
  return wildRecord(g).memory=sanitize(raw?.v===1?raw:null,sp);
}
function touch(m,list,match,initial,field,limit) {
  const i=list.findIndex(match);
  const e=i<0?initial:list.splice(i,1)[0];
  e.at=m.hours;
  e[field]=cap((e[field]||0)+1);
  list.unshift(e);
  if(list.length>limit) list.pop();
}
export function encounter(g,role,event) {
  if(!manual(g)||!social.includes(event)||!['friend','scout','young','parent'].includes(role)) return;
  const m=memory(g,true);
  if(!m) return;
  const gen=g.rec().life.gen;
  // Wattle and Nectar keep their identity. Relatives belong to a generation.
  touch(m,m.friends,e=>e.role===role && (role==='scout'||e.gen===gen),{role,gen},event,6);
}
export function mealMemory(g,n,field='meals',role=null,safe=true) {
  if(!manual(g)||!counts.includes(field)||!foodKey(g.animal.species.id,nodeKey(n))||
      !g.res.nodes.includes(n)) return;
  const m=memory(g,true);
  if(!m) return;
  const key=nodeKey(n);
  touch(m,m.food,e=>e.key===key,{key},field,8);
  const e=m.food[0];
  if(g.mode==='free' && n.uses<n.max && n.regrow>0) {
    e.left=n.uses;
    e.due=m.hours+n.regrow;
  } else {
    delete e.left;delete e.due;
  }
  if(role) encounter(g,role,field);
  // A successful visit without a disturbance corrects an old warning.
  if(safe) m.alerts=m.alerts.filter(e=>!nearWarning(e,n));
  return true;
}
// Apply the remaining portions once on the initial Free Roam layout. Never
// debit a neighbouring tree, a new run, or a challenge for a visit elsewhere.
export function restoreForage(save,res,food,only=null) {
  let changed=false;
  for(const sp of ['cockatoo','flyingfox']) {
    const raw=save.species?.[sp]?.wild?.memory;
    if(raw?.v!==1) continue;
    const m=sanitize(raw,sp);
    for(const e of m.food) {
      if(e.left==null) continue;
      const n=res.nodes.find(n=>nodeKey(n)===e.key);
      if(!n || (only && n!==only) || n.dormant || n.uses!==n.max || e.left>=n.max) continue;
      const interval=food[n.kind].renewH;
      if(e.due-e.at>interval+(n.kind==='lawn'?6:0)+1e-6) continue;
      const grown=m.hours<e.due?0:1+Math.floor((m.hours-e.due)/interval);
      if(e.left+grown>=n.max) continue;
      n.uses=e.left+grown;
      n.regrow=e.due+grown*interval-m.hours;
      res.showUses(n);changed=true;
    }
  }
  if(changed) res.refreshGlow();
}
export function homeMemory(g,role) {
  const m=manual(g)&&memory(g,true);
  if(!m) return;
  const key=pointKey(g.env.trees[g.animal.site?.tree]);
  if(key) m.home=key;
  encounter(g,role,'returns');
}
function nearWarning(e,n) {
  if(distance(point(e.key),n)>=32)return false;
  // A cat can reach food on the lawn. A raptor can intercept an approach
  // to either a ground patch or a canopy stop.
  if(e.kind==='cat')return n.kind==='lawn';
  return !['blossom','fig'].includes(n.kind) || ['crew','rival','raptor'].includes(e.kind);
}
export function warn(g,p,kind,scout=false) {
  if(!manual(g)||!pointKey(p)||!Object.prototype.hasOwnProperty.call(warningNames,kind)) return false;
  const m=memory(g,true);
  if(!m) return false;
  const i=m.alerts.findIndex(e=>e.kind===kind && distance(point(e.key),p)<32);
  // A sustained warning is one observation, including across save/reload.
  if(i>=0 && m.hours-m.alerts[i].at<1) return false;
  if(i>=0) m.alerts.splice(i,1);
  m.alerts.unshift({kind,key:pointKey(p),at:m.hours});
  if(m.alerts.length>6) m.alerts.pop();
  if(scout) encounter(g,'scout','alerts');
  return true;
}
export function advanceMemory(g,hours) {
  if(!manual(g)||!(hours>0)||!Number.isFinite(hours)) return;
  const m=memory(g);
  if(!m) return;
  m.hours+=hours;
  while(m.alerts.length && m.hours-m.alerts[m.alerts.length-1].at>=CAUTION_HOURS) m.alerts.pop();
}
export function caution(m,n) {
  return m?.alerts.find(e=>m.hours-e.at<CAUTION_HOURS && nearWarning(e,n));
}
export const portions=e=>(e.meals||0)+(e.shares||0)+(e.finds||0);
export const strength=(m,e)=>Math.min(8,portions(e))/(1+(m.hours-e.at)/48);
export function bestStops(m) {
  return m?[...m.food].sort((a,b)=>strength(m,b)-strength(m,a)):[];
}
