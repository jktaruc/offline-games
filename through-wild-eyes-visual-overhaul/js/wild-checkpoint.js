// A checkpoint describes a scenario. Models, callbacks and flight physics are always reconstructed.
import { Follower } from './companions.js?v=9b48e3f8b8';
import { closed, homeKey, inRange, nodeKey, supported, wildRecord } from './wild-goals.js?v=9b48e3f8b8';
const finite=(v,low,high,fallback)=>Number.isFinite(v)&&v>=low&&v<=high?v:fallback;
const list=v=>Array.isArray(v)?v.slice(0,192):[];
const fields=['sensed','fed','fedBlossom','pollinated','drank','skimmed','joined','left','closeCalls',
  'feeds','maxDist','watchT','alarmed','paired','atHollow','carrying','pupLeft','ledMetres'];
const treeSets=['trees','campTrees','blossomTrees'];
const counts=['clamber','feed:lawn','feed:fig','feed:blossom','roof','ring','hollowFeed','call'];
const narrating=g=>g.story && !g.story.done && !g.story.practice && !g.bench &&
  (g.mode==='story'||g.mode==='life') && supported(g.animal.species.id) &&
  g.story.owner===g.animal.species.id;
export function chapterIndex(life, book) {
  return Number.isInteger(life.chapter)?Math.max(0,Math.min(book.chapters.length-1,life.chapter)):0;
}
export function checkpointFor(g,mode,def) {
  const rec=g.rec(), cp=rec.wild?.[mode];
  return cp?.v===1 && cp.owner===g.animal.species.id && cp.mode===mode && cp.chapter===def.id &&
    (mode!=='life' || cp.generation===rec.life.gen) && Number.isInteger(cp.seed) && cp.seed>=0 &&
    cp.seed<2147483647 && Number.isInteger(cp.layout) && cp.layout>0 && cp.layout<2147483647 &&
    cp.flags && typeof cp.flags==='object' && def.steps.some(s=>s.id===cp.step) ? cp : null;
}
export function capture(g) {
  if (!narrating(g) || g.blackout || !g.story.step) return;
  const a=g.animal, st=g.story, f=st.flags, r=wildRecord(g), flags={};
  for (const k of fields) if (typeof f[k]==='boolean'||Number.isFinite(f[k])) flags[k]=f[k];
  for (const k of treeSets) flags[k]=Array.from(f[k],ti=>homeKey(g,ti)).filter(Boolean).slice(0,96);
  flags.places=[...f.places].slice(0,96);
  flags.count=Object.fromEntries(counts.filter(k=>f.count[k]).map(k=>[k,f.count[k]]));
  flags.feedSpots=g.res.nodes.filter(n=>f.feedSpots.has(n.id)).map(nodeKey);
  const resources=g.res.nodes.filter(n=>n.kind==='blossom' || n.found || n.uses<n.max && !n.dormant)
    .filter(n=>['lawn','gumnut','water','blossom','fig'].includes(n.kind))
    .map(n=>({id:nodeKey(n),uses:n.uses,regrow:n.regrow,found:!!n.found,dormant:!!n.dormant})).slice(0,128);
  const site=(a.state==='perch'||a.state==='hang') && a.site;
  const anchor=site && !site.hollow ?
    {tree:homeKey(g,site.tree),x:a.pos.x,z:a.pos.z,y:a.pos.y} : null;
  const cr=st.def.id==='f5' && g.kit.crecheSpot;
  const creche=cr?{tree:homeKey(g,cr.tree),x:cr.bottom.x,y:cr.bottom.y,z:cr.bottom.z}:null;
  r[g.mode]={v:1,creche,owner:st.owner,mode:g.mode,chapter:st.def.id,generation:g.rec().life.gen,step:st.step.id,
    seed:st.seed,layout:st.layout,stage:st.def.stage??0,elapsed:st.t,flags,resources,anchor,
    companion:st.def.id==='f5'?(f.pupLeft?'creche':'carried'):f.paired?'mate':null,
    lastTree:homeKey(g,st.lastBlossomTree),hollow:homeKey(g,g.kit.hollow?.tree),
    needs:{...g.needs.v},energy:a.energy,h:g.clock.h,day:g.clock.day};
}

function restorePosition(g,cp,trees) {
  const p=cp.anchor, ti=trees.get(p?.tree), a=g.animal;
  if (ti==null || closed(g,ti) || !Number.isFinite(p.y) || !inRange(g,p)) return false;
  const part=a.contact, minR=(a.species.perch||a.species.hang).minR;
  const d=s=>Math.hypot(s[part].x-p.x,s[part].z-p.z,s[part].y-p.y);
  const site=g.env.branches.siblings({tree:ti,id:-1}).filter(s=>s.r>=minR &&
    d(s)<6 && s[part].y>g.env.floor(s[part].x,s[part].z)+.35 && inRange(g,s[part])).sort((a,b)=>d(a)-d(b))[0];
  if (site) a.placeOnSite(site);
  return !!site;
}

function rebuild(g,cp) {
  const st=g.story, id=st.def.id, f=st.flags, kit=g.kit, step=st.step.id;
  const rewind=(key,why)=>{st.i=st.def.steps.findIndex(s=>s.id===key);return why;};
  if (id==='c1' && ['follow','feed'].includes(step)) {
    // The moving parent has a discrete, safe stop on the same seeded lawn.
    const p=kit.parent, lawn=p.stops[0].pos;
    p.i=0; p.at='lawn'; p.a.placeOnGround(lawn.x,lawn.z,0);
  }
  if ((id==='c2'||id==='firstDay') && f.joined) {
    g.flock.join();
    if (step==='roost' && g.clock.h>=g.clock.sunset-1.3) g.flock.roost();
  }
  if (id==='c3' && step==='rings') {
    f.count.ring=0;
    return 'The four rings start again from here.';
  }
  if (id==='c4' && f.joined) {
    g.flock.join();
    if (step==='lead') g.flock.alarm();
    else g.flock.forageAt(kit.patch);
  }
  if (id==='c5' && step!=='mate') {
    kit.mate=kit.track(new Follower(g.env,g.scene,g.animal.species,g.animal.pos.clone()));
    f.paired=true;
    if (step!=='hollow') {
      const h=kit.hollows.list.find(x=>homeKey(g,x.tree)===cp.hollow&&!closed(g,x.tree));
      if (!h) {
        f.carrying=false;f.atHollow=false;
        return rewind('hollow','The previous hollow is unavailable. Choose another one.');
      }
      h.found=true; kit.atHollow(h); f.atHollow=true;
    }
  }
  if (id==='f5' && ['forage','reunite','pupflight'].includes(step)) {
    f.pupLeft=true; kit.leavePup();
    st.resumingLesson=step==='pupflight';
    if (cp.creche && homeKey(g,kit.crecheSpot.tree)!==cp.creche.tree)
      return 'Your pup has moved to a safe branch in camp.';
  }
  return '';
}

export function restore(g,cp) {
  const st=g.story, f=st.flags, saved=cp.flags;
  const trees=new Map(g.env.trees.map((_,i)=>[homeKey(g,i),i]));
  const nodes=new Map(g.res.nodes.map(n=>[nodeKey(n),n]));
  for(const k of fields) {
    if (typeof f[k]==='boolean' || k==='pupLeft') f[k]=saved[k]===true;
    else f[k]=finite(saved[k],0,1e6,0);
  }
  for(const k of counts) f.count[k]=Math.floor(finite(saved.count?.[k],0,10000,0));
  for(const k of treeSets) f[k]=new Set(list(saved[k]).map(v=>trees.get(v)).filter(n=>n!=null));
  f.places=new Set(list(saved.places).filter(id=>g.landmarks.some(l=>l.id===id)));
  f.feedSpots=new Set(list(saved.feedSpots).map(k=>nodes.get(k)?.id).filter(Boolean));
  for (const d of list(cp.resources)) {
    const n=nodes.get(d?.id);
    if (!n) continue;
    if (n.kind==='blossom' && typeof d.dormant==='boolean') n.dormant=d.dormant;
    if (n.dormant) {n.uses=0;n.regrow=0;g.res.showUses(n);continue;}
    n.found=d.found===true || n.found;
    n.uses=Math.floor(finite(d.uses,0,n.max,n.uses));
    n.regrow=finite(d.regrow,0,12,0);
    if (n.uses<n.max && !n.regrow) n.regrow=1;
    g.res.showUses(n);
  }
  g.res.refreshGlow();
  st.lastBlossomTree=g.lastBlossomTree=trees.get(cp.lastTree)??null;
  g.clock.day=Math.floor(finite(cp.day,1,100000,1));
  g.eco.day=null; // Rebuild the day plan without rolling flowering a second time.
  g.clock.set(finite(cp.h,0,24,g.storyStartH),st.def.scale);
  for(const k of Object.keys(g.needs.v)) g.needs.v[k]=finite(cp.needs?.[k],0,100,g.needs.v[k]);
  g.animal.energy=finite(cp.energy,0,100,100);
  st.t=finite(cp.elapsed,0,1e7,0); g.storyT0=g.t-st.t;
  st.i=st.def.steps.findIndex(s=>s.id===cp.step);
  const placed=restorePosition(g,cp,trees);
  const note=rebuild(g,cp);
  st.begin(); // Only the active step's effect, never earlier completions or reward callbacks.
  g.applyLighting();
  return ['Resumed '+st.def.title+' · '+st.step.text,placed?'':'Back at a safe starting point.',note].filter(Boolean).join(' ');
}
