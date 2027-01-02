// Stable identities come from species and generation. Keep only recent family
// links and a short list of discrete memories, never a reference to an actor.
import { homeKey, nodeKey, supported, wildRecord } from './wild-goals.js?v=b5270038ba';

import { foodKey, manual } from './wild-memory.js?v=b5270038ba';
export { manual };

const names={
  cockatoo:['Sunny','Pip','Lemon','Flo','Bindi','Dash','Misty','Feather','Clover','Billie','Sage','Pebble'],
  flyingfox:['Ember','Fig','Amber','Luna','Russet','Indigo','Echo','Honey','Acorn','Ash','Dusk','Cinder']
};
const milestones=['shared','sheltered','landed','taught','rescued'];
const guides=['friend','young','parent'];
const validGen=n=>Number.isSafeInteger(n)&&n>0;
const location=k=>typeof k==='string' && /^-?\d{1,6}\/-?\d{1,6}$/.test(k);
const patchFor=(g,k)=>foodKey(g.animal.species.id,k);
const closeRole=(g,gen)=>g.rec().life.ready===gen?'young':gen>1?'parent':'friend';
// Preserve the successful journey separately from the taught destination.
// A depleted patch can send the youngster somewhere else on the first solo.
function rememberJourney(g,link,journey) {
  if (journey.taught===true && patchFor(g,link.patch)) link.taught=true;
  if (journey.solo!==true && journey.flown!==true) return link;
  link.solo=true;
  if (journey.flown===true) link.flown=true;
  if (patchFor(g,journey.routeTaken)) link.routeTaken=journey.routeTaken;
  if (Number.isSafeInteger(journey.visits) && journey.visits>0) {
    link.visits=Math.min(999,journey.visits);
    if (journey.kin===true) link.kin=true;
  }
  return link;
}
const clean=new WeakSet();
export function family(g) {
  const r=wildRecord(g),gen=g.rec().life.gen;
  let f=r.family;
  if (f && clean.has(f) && f.gen===gen) return f;
  if (f?.v!==1 || !validGen(f.gen) || f.gen!==gen) f={v:1,gen};
  const list=(v,n)=>Array.isArray(v)?v.slice(-n):[];
  const bonds={};
  for(const role of ['scout','friend','parent','young']) {
    const earned=list(f.bonds?.[role],5);
    bonds[role]=milestones.filter(m=>earned.includes(m));
  }
  const validFood=k=>foodKey(g.animal.species.id,k);
  const links=list(f.links,5).filter(v=>validGen(v?.gen)&&v.gen<=gen).map(v=>rememberJourney(g,{
    gen:v.gen, home:location(v.home)?v.home:null, patch:validFood(v.patch)?v.patch:null
  },v));
  const journal=list(f.journal,8).filter(x=>validGen(x?.gen) && x.gen<=gen &&
    (!['guided','rescued'].includes(x.event) || guides.includes(x.role)) &&
    ['shared','sheltered','landed','taught','guided','rescued','solo','left','recognised','grandchild','first','grown','returned','warned','raised'].includes(x.event))
    .map(x=>({gen:x.gen,event:x.event,role:Object.hasOwn(bonds,x.role)?x.role:'friend'}));
  const role=closeRole(g,gen),learned={};
  // Older families kept only the last stop. Migrate it once for a taught
  // partner. A solo meal at a new stop must never move a learned route.
  for (const key of guides) {
    if (!bonds[key].includes('taught')) continue;
    const patch=!Object.hasOwn(f,'learned') && key===role ? f.patch : f.learned?.[key];
    if (patchFor(g,patch)) learned[key]=patch;
  }
  const trip=f.trip,rescue=f.rescue;
  const pending=trip && ['meal','home'].includes(trip.step) && patchFor(g,trip.patch);
  r.family=f={v:1,gen,bonds,links,journal,learned,patch:patchFor(g,f.patch)?f.patch:null,
    trip:pending?{step:trip.step,patch:trip.patch,shared:trip.step==='home' && trip.shared===true}:null};
  if (pending && trip.lead===role && learned[role]===trip.patch) f.trip.lead=role;

  if(rescue && rescue.role===role && ['search','escort'].includes(rescue.step) &&
     location(rescue.lost) && location(rescue.cover) && rescue.lost!==rescue.cover) {
    f.rescue={role,lost:rescue.lost,cover:rescue.cover,step:rescue.step,
      heard:rescue.step==='escort'||rescue.heard===true};
  }
  clean.add(f);
  return f;
}
export function learnedPatch(g) {
  const f=family(g),role=closeRole(g,f.gen);
  return f.bonds[role].includes('taught') ? f.learned[role]??null : null;
}
export function identities(g,gen=g.rec().life.gen) {
  const sp=g.animal.species.id,bird=sp==='cockatoo',list=names[sp];
  const who=i=>list[(i+list.length-1)%list.length];
  return {self:who(gen),young:who(gen+1),parent:who(gen-1),
    scout:bird?'Wattle':'Nectar',friend:bird?'Cloud':'Silk'};
}
export function partners(g) {
  const f=family(g),n=identities(g),bird=g.animal.species.id==='cockatoo';
  const role=closeRole(g,f.gen);
  const label=role==='young'?(bird?'your fledgling':'your young bat'):role==='parent'?'your parent':bird?'flockmate':'roostmate';
  return [{role:'scout',name:n.scout,label:'scout'},{role,name:n[role],label}];
}
export function memoryText(g,entry) {
  const n=identities(g,entry.gen),who=n[entry.role],bird=g.animal.species.id==='cockatoo';
  switch (entry.event) {
    case 'first':return bird?n.parent+' led '+n.self+' to the grass.':n.self+' found '+n.parent+' in the crèche.';
    case 'raised':return n.young+' made a first flight with '+n.self+'.';
    case 'solo':return n.young+' found food and came home alone.';
    case 'left':return n.young+' left the family tree to explore independently.';
    case 'recognised':return n.young+' recognised '+n.self+'’s call and flew back.';
    case 'grandchild':return n.young+' came home with '+identities(g,entry.gen+1).young+'.';
    case 'grown':return n.young+' took the lead in generation '+(entry.gen+1)+'.';
    case 'shared':return who+' ate first at '+n.self+'’s feeding spot.';
    case 'sheltered':return who+' took shelter with '+n.self+'.';
    case 'landed':return who+' settled beside '+n.self+' after a flight.';
    case 'taught':return who+' learned a feeding route from '+n.self+'.';
    case 'rescued':return n.self+' found '+who+' in the storm and led them to shelter.';
    case 'guided':return who+' led '+n.self+' back to the '+(bird?'feeding lawn.':'flowering gum.');
    case 'warned':return n.self+' warned the feeding flock in time.';
    case 'returned':return n.self+' led the pair home.';
    default:return '';
  }
}
function note(f,event,role='friend') {
  if (f.journal.some(x=>x.gen===f.gen && x.event===event && x.role===role)) return;
  f.journal.push({gen:f.gen,event,role});
  if (f.journal.length>8) f.journal.shift();
}
export function growthMemory(g,event) {
  if (manual(g) && g.rec().life.ready===g.rec().life.gen &&
      ['solo','left','recognised','grandchild'].includes(event)) note(family(g),event,'young');
}
export function bond(g,role,event) {
  if (!manual(g) || !milestones.includes(event)) return false;
  const f=family(g),marks=f.bonds[role];
  if (!Array.isArray(marks) || marks.includes(event)) return false;
  marks.push(event);note(f,event,role);return true;
}
export function returned(g,trip) {
  const f=family(g);
  if(!manual(g) || f.trip!==trip || trip?.step!=='home' || !patchFor(g,trip.patch)) return false;
  const role=closeRole(g,f.gen);
  if (trip.lead===role && learnedPatch(g)===trip.patch) note(f,'guided',role);
  f.patch=trip.patch;
  if (trip.shared) {
    bond(g,role,'taught');
    f.learned[role]=trip.patch;
    const link=f.links.find(x=>x.gen===f.gen);
    if (link) link.patch=trip.patch;
  }
  note(f,'returned');
  f.trip=null;
  return true;
}

// Called only on successful, non-practice Life Story results.
export function chapterMemory(g,story) {
  if (!supported(g.animal.species.id) || g.mode!=='life' || story.practice || g.bench) return '';
  const f=family(g),id=story.def.id,n=identities(g);
  if (id==='c1'||id==='f1') {
    note(f,'first','parent');return memoryText(g,{gen:f.gen,event:'first'});
  }
  if (id==='c4') {note(f,'warned');return memoryText(g,{gen:f.gen,event:'warned'});}
  if (story.def.end!=='lineage') return '';
  if (!f.links.some(l=>l.gen===f.gen)) {
    const bird=id==='c5', home=bird?g.kit.hollow:g.kit.crecheSpot;
    const node=g.res.nodes.find(x=>x.kind===(bird?'lawn':'blossom') && story.flags.feedSpots.has(x.id));
    f.links.push({gen:f.gen,home:homeKey(g,home?.tree),patch:nodeKey(node)||f.patch});
    if (f.links.length>5) f.links.shift();
    note(f,'raised','young');
  }
  return n.young+' is ready to fly with you. Start a family flight before continuing as '+n.young+'.';
}
export function carryFamily(g) {
  const f=family(g),n=f.gen;
  // A schema-5 profile may predate the family journal; preserve its earned generation.
  if (!f.links.some(x=>x.gen===n)) f.links.push({gen:n,home:null,patch:f.patch});
  f.links=f.links.slice(-5);
  note(f,'grown','young');
  const link=f.links.find(x=>x.gen===n), s=wildRecord(g).growth;
  if (f.learned.young) {link.taught=true;link.patch=f.learned.young;}
  if (s?.v===1) {
    const independent=['wild','greet','visit'].includes(s.stage);
    if (s.practice===false && s.gen===n && (independent || s.stage==='proved') &&
        patchFor(g,s.patch) && location(s.tree)) {
      rememberJourney(g,link,{solo:true,flown:s.flown,routeTaken:s.routeTaken,
        visits:independent?s.visits:0,kin:s.kin && s.trips>=2});
    }
    delete wildRecord(g).growth;
  }
  f.gen++;
  f.bonds={scout:[],friend:[],parent:f.bonds.young.slice(),young:[]};
  f.learned=f.learned.young?{parent:f.learned.young}:{};
  f.trip=null;f.patch=null;delete f.rescue;
}

export function chapterLabel(g,st) {
  if (!st?.step || g.mode!=='life' || !supported(g.animal.species.id)) return st?.step?.text || '';
  if (st.def.id==='c5' && st.step.id==='feed') {
    const delivered=st.flags.count.hollowFeed||0;
    return (st.flags.carrying?'Return to your nest':'Forage for your chicks')+' · '+delivered+'/3 deliveries';
  }
  if (st.def.id==='f5' && st.step.id==='pupflight') {
    const n=identities(g),m=Math.floor(st.flags.ledMetres||0);
    if(m>=120) return 'Hang beside '+n.young+' in camp.';
    const far=g.kit.pupF?.pos.distanceTo(g.animal.pos)>=35;
    return (far?'Circle back to ':'Fly beside ')+n.young+' · '+m+'/120 m together';
  }
  if (st.namedStep===st.step) return st.namedText;
  const n=identities(g),id=st.def.id;
  st.namedStep=st.step;
  const lead=id==='c1'||id==='f1'?n.self+' with '+n.parent:
    id==='c5'&&st.i>=2?n.young+' in the hollow':id==='f5'?n.self+' with '+n.young:n.self;
  st.namedText=lead+' · '+st.step.text;
  return st.namedText;
}
