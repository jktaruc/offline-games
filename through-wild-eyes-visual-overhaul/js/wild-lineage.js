// The family has a stable identity across changes of role, food layout and weather.
// The saved profile seed is immutable in play. Older saves without it use 0.
import {hashStr} from './modes.js?v=3aaffb7f0e';
import {family,identities,memoryText} from './wild-family.js?v=3aaffb7f0e';
import {supported} from './wild-memory.js?v=3aaffb7f0e';

const cache=new WeakMap();
const traits=['curiosity','confidence','endurance','sociability'];
export function traitsFor(g,gen=g.rec().life.gen) {
  const birth=Number.isSafeInteger(g.save.created)?g.save.created:0;
  const root=g.animal.species.id+'/'+birth;
  if (!Number.isSafeInteger(gen) || gen<0) gen=0;
  const key=root+'/'+gen;
  let profiles=cache.get(g.save);
  if (!profiles) cache.set(g.save,profiles=new Map());
  if (profiles.has(key)) return profiles.get(key);

  // Generation zero is the parent in the opening chapter. Each child gets
  // half the preceding animal's score and half the other parent's score.
  // 64 halvings make earlier contributions smaller than a floating point
  // step here. Bound work even for a hand-edited generation in the millions.
  const scores={}, start=Math.max(0,gen-64);
  for (let i=start;i<=gen;i++) {
    for (const trait of traits) {
      const other=.1+.8*hashStr(root+'/'+i+'/'+trait)/4294967296;
      scores[trait]=i===start?other:(scores[trait]+other)/2;
    }
  }
  if (profiles.size>=20) profiles.delete(profiles.keys().next().value);
  profiles.set(key,Object.freeze(scores));
  return scores;
}

// Build from actual family connections. Never promote a practice child into
// the campaign or infer a new descendant from an unplayed chapter.
function relatives(g,f,s) {
  const gen=f.gen, rows=[];
  const pilot=!!s && g.growth.piloting;
  function add(i,role,practice=false) {
    rows.push({gen:i,name:identities(g,i).self,role,practice,notes:[]});
  }
  for (const i of [...new Set(f.links.map(link=>link.gen))].sort((a,b)=>a-b))
    if (i<gen-1) add(i,'Ancestor');
  add(gen-1,pilot?'Grandparent':'Parent');
  add(gen,pilot?'Parent':'You');
  if (s || g.rec().life.ready===gen) add(gen+1,pilot?'Flying now':'Child',!!s?.practice);
  if (s?.kin) add(gen+2,pilot?'Your young':'Grandchild',s.practice);
  const meal=g.animal.species.id==='cockatoo'?'lawn':'flowering gum';
  for (const row of rows) {
    const i=row.gen, n=identities(g,i), notes=row.notes;
    const prev=f.links.find(x=>x.gen===i-1);
    const here=f.links.find(x=>x.gen===i);
    const current=i===gen+1 && s;
    const trip=current || prev;
    const taught=current ? !['lesson','home'].includes(s.stage) :
      prev?.taught || i===gen+1 && !!f.learned.young || i===gen && !!f.learned.parent;
    if (current && !taught) notes.push(n.self+' is learning where to feed with '+n.parent+'.');
    if (taught) notes.push(n.parent+' taught '+n.self+' the route to a '+meal+'.');
    if (trip?.flown) {
      const changed=trip.routeTaken && trip.patch && trip.routeTaken!==trip.patch;
      notes.push('You flew home as '+n.self+(changed?' after finding a different '+meal+'.':'.'));
    } else if (trip?.solo || current && ['proved','wild','visit','greet'].includes(s.stage)) {
      notes.push(n.self+' flew out for a meal and returned alone.');
    }
    if (trip?.visits) notes.push(n.self+' came back to see '+n.parent+(trip.visits===1?' once.':' '+trip.visits+' times.'));
    if (trip?.kin) notes.push(n.self+' brought '+n.young+' home to meet '+n.parent+'.');
    if (here) notes.push(n.self+' raised '+n.young+(here.home?(meal==='lawn'?' in a hollow':' at the crèche'):'')+'.');
    if (s?.kin && i===gen+2) notes.push(n.self+' followed '+n.parent+' back to the family tree.');
  }
  return rows;
}

// Native disclosure and tap-only buttons inside the existing scrollable sheet.
// Leave camera and movement controls alone. Imported names are never markup.
export function showLineage(hud,line,playing,id='wildLineage') {
  const g=hud.g, sp=g.animal.species.id;
  if (!supported(sp)) return;
  const f=family(g), flight=g.growth?.state;
  const s=flight?.practice && id!=='wildLineage'?null:flight;
  const rows=relatives(g,f,s), name=identities(g).self;
  const box=line('','details');
  box.id=id;
  box.className='chal';
  box.style.cssText='background:#071e2b99;overflow-wrap:anywhere';
  const add=(parent,tag,text='',css='')=>{
    const node=document.createElement(tag);
    node.textContent=text;
    if (css) node.style.cssText=css;
    parent.appendChild(node);
    return node;
  };
  const mini='font-size:calc(12px * var(--ts,1));line-height:1.45;';
  const summary=(parent,label)=>{
    const button=add(parent,'summary',label,'cursor:pointer;padding:11px 0;color:var(--sand);font-weight:700');
    button.style.minHeight='44px';
  };
  summary(box,'Family tree · '+name+'’s line');
  add(box,'p','Select a name to compare traits inherited from both parents.',mini+'margin:0 0 8px');
  const list=add(box,'ol','','list-style:none;margin:0;padding:0');
  const buttons=[];
  for (const row of rows) {
    const item=add(list,'li','','position:relative;padding:2px 0 2px 19px');
    const first=row===rows[0], last=row===rows[rows.length-1];
    const rule=row.practice?'dashed':'solid';
    add(item,'span','','position:absolute;left:5px;top:'+(first?'50%':'0')+';bottom:'+(last?'50%':'0')+';border-left:2px '+rule+' #8cc7ba');
    const dot=add(item,'span','','position:absolute;left:1px;top:calc(50% - 5px);width:10px;height:10px;border:2px solid #8cc7ba;border-radius:50%');
    const button=add(item,'button','','width:100%;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 6px;border-radius:9px;padding:7px 10px;text-align:left');
    button.style.minHeight='44px';
    button.type='button';
    button.setAttribute?.('aria-controls',id+'Profile');
    add(button,'b',row.name);
    const prefix=row.practice?'Practice · ':row.gen?'Gen '+row.gen+' · ':'';
    add(button,'span',prefix+row.role,mini);
    buttons.push({button,dot,row});
  }
  if (s?.practice) add(box,'p','The dashed branch is for practice. It stays outside Life Story.',mini+'color:#b0e9da;margin:6px 0');
  else if (!s && g.rec().life.ready!==f.gen)
    add(box,'p',playing?'Try a practice family in Growing Up, or raise young in Life Story.':'Raise young in Life Story to grow this family tree.',mini+'margin:6px 0');
  const panel=add(box,'div','','border-top:1px solid var(--line);padding-top:10px;margin-top:10px');
  panel.id=id+'Profile';
  panel.setAttribute?.('aria-live','polite');
  const effects={
    curiosity:(sp==='cockatoo'?'Look':'Sniff')+' reaches farther.',
    confidence:'Reach a branch from farther away.',
    endurance:'Flaps cost less energy when needs are on.',
    sociability:'Hear a parent’s reply from farther away.'
  };
  function focus(row) {
    for (const entry of buttons) {
      const selected=entry.row===row;
      entry.button.setAttribute?.('aria-pressed',String(selected));
      entry.button.style.background=selected?'var(--acc)':'#ffffff0e';
      entry.button.style.color=selected?'#132c33':'var(--ink)';
      entry.dot.style.background=selected?'var(--acc)':'#0b2734';
    }
    panel.replaceChildren();
    add(panel,'b',row.name+' · '+(row.practice?'Practice':'Family')+' traits','color:var(--sand)');
    for (const note of row.notes) add(panel,'p',note,mini+'margin:4px 0');
    const scores=traitsFor(g,row.gen);
    const parent=row.gen>0?traitsFor(g,row.gen-1):null;
    const compare=parent?' Marks show '+identities(g,row.gen).parent+'’s scores.':'';
    add(panel,'p','Solo flight · Scores out of 100.'+compare,mini+'margin:7px 0;color:#b0e9da');
    for (const key of traits) {
      const metric=add(panel,'div','','margin:8px 0');
      metric.className='sk';
      add(metric,'strong',key[0].toUpperCase()+key.slice(1));
      const value=Math.round(100*scores[key]);
      add(metric,'span',String(value),'font-variant-numeric:tabular-nums;color:var(--acc)');
      const track=add(metric,'i','','position:relative;background:#36515e;height:6px');
      add(track,'b','','width:'+value+'%;background:#8ad4c2');
      if (parent) {
        const reference=Math.round(100*parent[key]);
        add(track,'span','','position:absolute;top:0;bottom:0;left:'+reference+'%;width:3px;background:#fff4d0;box-shadow:0 0 0 1px #18333f');
        track.setAttribute?.('role','img');
        track.setAttribute?.('aria-label',identities(g,row.gen).parent+' scored '+reference);
      }
      add(metric,'small',effects[key]);
    }
  }
  for (const entry of buttons) entry.button.onclick=()=>focus(entry.row);
  focus(rows.find(r=>r.gen===f.gen+1) || rows.find(r=>r.gen===f.gen));
  if (f.journal.length) {
    const events=add(box,'details','','border-top:1px solid var(--line);margin-top:10px');
    summary(events,'Life Story and family memories');
    for (const e of f.journal.slice().reverse())
      add(events,'p','Gen '+e.gen+' · '+memoryText(g,e),mini+'margin:5px 0');
  }
}
