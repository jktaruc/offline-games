import {skyGuide} from './wild-sky-guide.js?v=f40c703fca';
import {parkGuide} from './wild-park-ui.js?v=f40c703fca';
import {showLineage} from './wild-lineage.js?v=f40c703fca';
import {journal} from './wild-encounters.js?v=f40c703fca';
import {habit,nature} from './wild-character.js?v=f40c703fca';
import {routeReason} from './wild-foraging.js?v=f40c703fca';
import { startRescue } from './wild-storm.js?v=f40c703fca';
import { companionship, requestSocial, temperament } from './wild-temper.js?v=f40c703fca';
import { ecosystem, lawnState, restDay, restReason, season } from './wild-ecosystem.js?v=f40c703fca';
import { leadChoice } from './wild-scout.js?v=f40c703fca';
import { CAUTION_HOURS, distance, memory, nodeKey, point, warningNames } from './wild-memory.js?v=f40c703fca';
import { newBloom, followCompanion, followOption, rememberedStops, flightOptions, startFlight, pauseFlight } from './wild-outing.js?v=f40c703fca';
import { family, identities, partners, chapterLabel } from './wild-family.js?v=f40c703fca';
// Kept inside the scrollable menu. No new play-surface or gesture handling.
import { habitatNote, guidePlan, guideState, guideText, wildRecord } from './wild-goals.js?v=f40c703fca';
const $=id=>document.getElementById(id);

// Each activity keeps its own controls and prerequisites. Build the index
// from this animal's rendered guide so there are no dead links or new modes.
const sections=[
  ['skyGuide','Wild skies & danger'],['onePark','One park & instincts'],
  ['wildEncounters','Nearby encounters'],['wildRoute','Guided route'],
  ['wildHabitat','Living habitat'],['wildGrowing','Growing Up'],
  ['wildPlaymates','Playmates'],['wildResidents','Living Wildlife'],['wildLineage','Family tree'],
  ['wildMemory','World memory'],['wildFamily','Family flight & scouts'],
  ['wildStorm','Lost in the Storm']
];
function activityIndex(row,body) {
  row.id='wildIndex';
  const select=document.createElement('select'),go=document.createElement('button');
  select.id='wildSection';
  const label=document.createElement('label');
  label.htmlFor=select.id;label.textContent='Find an activity';
  const available=new Map(Array.from(body.children,el=>[el.id,el]));
  for(const [id,name] of sections) {
    if(!available.has(id))continue;
    const item=document.createElement('option');
    item.value=id;item.textContent=name;select.appendChild(item);
  }
  go.type='button';go.className='btn';go.textContent='Show';
  go.onclick=()=>{
    const target=available.get(select.value);
    if(!target)return;
    const detail=target.tagName==='DETAILS';
    if(detail)target.open=true;
    const focus=detail?target.querySelector('summary'):target;
    if(!detail)focus.tabIndex=-1;
    focus.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  };
  row.appendChild(label);row.appendChild(select);row.appendChild(go);
}

export function renderGuide(hud) {
  const g=hud.g, plan=guidePlan(g.animal.species.id);
  if (!$('wildGuide')) $('modeNote').insertAdjacentHTML('beforebegin',
    '<details id="wildGuide" class="chal"><summary style="min-height:44px;line-height:1.4;padding:10px 0"><b>Field guide</b> · What matters now</summary><div id="wildBody"></div></details>');
  $('wildGuide').hidden=!plan;
  if (!plan) return;
  const r=wildRecord(g), s=guideState(g), done=s.status==='completed';
  const playing=g.mode==='free'||g.mode==='survival';
  const active=playing && r.guided && (g.mode==='survival'||g.save.settings.suggestions);
  const wild=$('wildBody');
  wild.replaceChildren();
  const line=(text,tag='p')=>{
    const el=document.createElement(tag); el.className='small'; el.textContent=text;
    wild.appendChild(el); return el;
  };
  const index=playing && !g.encounters?.active && line('','div');
  if(playing){skyGuide(hud,line);parkGuide(hud,line);}
  line(plan.title,'strong').id='wildRoute';
  if(playing && g.encounters){
    showEncounters(hud,line);
    if(g.encounters.active)return;
  }
  if (g.story?.step) line('Current story · '+chapterLabel(g,g.story));
  if (g.run) line('Current challenge · '+g.run.text());
  if (g.dyn.cur && !g.dyn.cur.guide && !g.dyn.cur.family) line('Right now · '+g.dyn.cur.text);
  if (r.firstRoute===plan.id) line('Memory · '+plan.memory);
  if (!done) {
    const i=plan.steps.indexOf(s.step);
    line('Step '+(i+1)+' of '+plan.steps.length+' · '+guideText(g,s.step));
    if (i+1<plan.steps.length) line('Then · '+guideText(g,plan.steps[i+1]));
    if (s.status==='blocked') line('The habitat has changed. A new safe target will be checked automatically.');
  }
  const row=line('','div'); row.className='row';
  const button=(text,fn)=>{
    const b=document.createElement('button'); b.className='btn'; b.type='button'; b.textContent=text;
    b.onclick=fn; row.appendChild(b);
  };
  const start=()=>{
    if (!playing) g.setMode('free');
    if (g.autopilot?.on) g.setAutopilot(false);
    g.dyn.guide(true); $('qGoals').checked=!!g.save.settings.suggestions; hud.closeMenu();
  };
  if(!g.growth?.leading && !g.growth?.active)button(active?'Pause route':(done?'Play again':s.status==='offered'?'Start route':'Resume route')+(playing?'':' in Free Roam'),
    active?()=>{g.dyn.guide(false);renderGuide(hud);}:start);
  if (playing) button(g.mode==='free'?'Hide Free Roam goals':r.quiet?'Show Survival goals':'Hide Survival goals',()=>{
    g.dyn.guide(false);
    if (g.mode==='free') $('qGoals').checked=g.save.settings.suggestions=false;
    else r.quiet=!r.quiet;
    g.persist(); renderGuide(hud);
  });
  if ((Array.isArray(r.lastRoute) && r.lastRoute.length) || memory(g)?.food.length) {
    const note=habitatNote(r);
    if (note) line(note);
    const label=line('Feeding areas · ','label');
    const select=document.createElement('select');
    for (const [value,name] of [['near','Nearest safe stop'],['return','Revisit familiar areas'],['explore','Try new areas']]) {
      const option=document.createElement('option');
      option.value=value;option.textContent=name;select.appendChild(option);
    }
    select.value=['return','explore'].includes(r.preference)?r.preference:'near';
    select.onchange=()=>{
      r.preference=select.value;
      if (g.dyn.cur?.guide) {g.dyn.clearCard();g.dyn.next=0;}
      g.persist();
    };
    label.appendChild(select);
    line('If the area is unavailable, the guide picks another safe stop.');
  }
  line('Tap a dashed card to pause or skip. Each animal keeps its own progress.');
  if(playing) showEcosystem(hud,line);
  if(g.mode==='free' && g.playmates?.current)showPlaymates(hud,line);
  if(playing && g.growth)showGrowth(hud,line);
  showLineage(hud,line,playing);
  showMemory(hud,line,playing);
  showCompany(hud,line,playing);
  if(index)activityIndex(index,wild);
}

import { chapterIndex, checkpointFor } from './wild-checkpoint.js?v=f40c703fca';
import { STORIES } from './story.js?v=f40c703fca';
export function renderLife(hud,book,career) {
  const g=hud.g, sp=g.animal.species.id, life=g.rec().life, gen=life.gen;
  const index=chapterIndex(life,book), chapter=book.chapters[index], cp=checkpointFor(g,'life',chapter);
  const short=checkpointFor(g,'story',STORIES[sp]), box=$('lifeBox');
  const ready=life.ready===gen && life.done.includes(book.chapters[book.chapters.length-1].id);
  const play=(mode,opt)=>{g.setMode(mode,opt); hud.closeMenu();};
  $('mLife').textContent=ready?'Continue as your '+book.young:cp?'Resume · '+chapter.title:'Life Story';
  $('mLife').onclick=()=>{if (ready) { g.nextGeneration(sp,gen); hud.closeMenu(); } else play('life');};
  if (short) $('mStory').textContent='Resume · '+STORIES[sp].title;
  box.replaceChildren();
  const add=(tag,text,css,parent=box)=>{
    const el=document.createElement(tag); el.className=css; el.textContent=text;parent.appendChild(el);return el;
  };
  const f=family(g),n=identities(g);
  add('p',n.self+' · Generation '+gen+' · '+book.stages[chapter.stage]+' · '+book.chapters.filter(c=>life.done.includes(c.id)).length+'/'+book.chapters.length+' chapters discovered','small');
  const labels=add('div','','lc');
  for (const [i,c] of book.chapters.entries()) {
    const done=life.done.includes(c.id);
    add('span',(i+1)+'. '+c.title+(done?' ✓':''),(done?'done ':'')+(i===index?'cur':''),labels);
  }
  const step=cp && chapter.steps.find(s=>s.id===cp.step);
  add('p',ready?'Your '+book.young+' can start the next generation.':step?'Saved step · '+step.text:chapter.intro,'small');
  const row=add('div','','row');
  const start=add('button',ready?'Continue as your '+book.young:(cp?'Resume · ':'Begin · ')+chapter.title,'btn pri',row);
  start.id='lifeGo'; start.onclick=$('mLife').onclick;
  if (cp && !ready) add('button','Restart chapter','btn',row).onclick=()=>play('life',{restart:true});
  if (short) add('button','Restart '+STORIES[sp].title,'btn',row).onclick=()=>play('story',{restart:true});
  const completed=book.chapters.filter(c=>life.done.includes(c.id));
  if (completed.length) {
    const list=add('details','','chal');
    add('summary','Practise a completed chapter','',list).style.minHeight='44px';
    add('p','Keeps your current chapter and saved step. Practice grants no skill XP.','small',list);
    const items=add('div','','row',list);
    for (const c of completed) add('button',c.title,'btn',items).onclick=()=>play('life',{practice:c.id});
  }
  showLineage(hud,(txt,tag)=>add(tag,txt,'chal'),false,'lifeLineage');
  add('p','Career · '+career.map(d=>d.title+' ('+(g.save.career?.[d.id]?.medal||'unranked')+')').join(' · '),'small');
  if (g.storageWarning) add('p','Storage unavailable. Export your progress before closing.','small');
}


function showCompany(hud,line,playing) {
  const g=hud.g, f=family(g), group=partners(g), company=g.pair?.company;
  const [scout,close]=group;
  line('Family flight','strong').id='wildFamily';
  if(g.mode==='free')line('Call your companions and let them settle beside you. Open Wildlife and choose Interact to play, groom or invite a chase.');
  if(g.growth?.active || g.growth?.leading){
    line(g.growth.leading?'Stop following your youngster to start a family flight.':'Pause Growing Up to start another family flight.');
    return;
  }
  for(const p of group) {
    const marks=f.bonds[p.role];
    const trust=marks.length>=3?'close bond':marks.length?'trusts you':'getting to know you';
    const trait=temperament(g,p);
    line(p.name+' · '+p.label+' · '+trait.name+' · '+(trait.confident?'confident with you':trust));
    line(trait.description+' '+habit(p.name));
    const note=companionship(g,p);
    if(note)line(note);
  }
  if (!playing) {line('Call your companions in Free Roam or Survival.');return;}
  if(g.photo||g.bench||g.blackout) {line('Return to play to call your companions.');return;}
  const row=line('','div'); row.className='row';
  const add=(label,fn)=>{
    const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;
    b.style.minHeight='44px';b.onclick=fn;row.appendChild(b);return b;
  };
  if(company?.rescue) {
    line(company.rescue.message());
    add('Pause search',()=>{company.rescue.pause();renderGuide(hud);});
    add('End search',()=>{company.rescue.pause(false);f.rescue=null;g.persist();renderGuide(hud);});
    return;
  }
  if(!g.autopilot?.on) {
    const storm=add(f.rescue?'Resume storm search':'Lost in the Storm',()=>{
      if (startRescue(g))hud.closeMenu();
      else line('No safe pair of trees nearby. Move closer to the woods.');
    });
    row.id='wildStorm';
    storm.style.background='var(--acc)';storm.style.color='#162b23';
    if(f.rescue)add('End search',()=>{f.rescue=null;g.persist();renderGuide(hud);});
    line('Find '+close.name+' by '+(g.animal.species.id==='cockatoo'?'call':'call or scent')+' and lead them to shelter. No time limit.');
    if (company && !company.trip && !company.scout?.away && ['ground','hang','perch'].includes(g.animal.state))
      add('Spend time together',()=>{
        hud.closeMenu();
        if (!requestSocial(g,company) && !company.social?.style)
          g.hud.toast('Settle near a companion in a safe place first.',2300);
      });
  }
  const begin=node=>{
    if(startFlight(g,node)) hud.closeMenu();
    else renderGuide(hud);
  };
  if (company?.scout?.away) {
    line(company.scout.message());
    add('Recall '+scout.name,()=>{company.scout.recall();hud.closeMenu();});
  } else if (!f.rescue && !f.trip && !g.rec().wild?.guided && !company?.trip && !g.autopilot?.on) {
    const send=lead=>{
      const called=!g.pair.members;
      if (called) g.pair.call(g.animal);
      if (g.pair.company.scout.start(true,lead)) hud.closeMenu();
      else {
        if (called) g.pair.clear();
        renderGuide(hud);
        const msg=document.createElement('p');
        msg.className='small';
        msg.textContent=g.dyn.cur?.id==='rings'
          ? 'Finish the rings first, or resume and tap the optional agility card to skip it. Then send your scout.'
          : 'No safe search right now. Finish any urgent goal or try another area.';
        $('wildBody').prepend(msg);
      }
    };
    add('Send '+scout.name+' for food',()=>send(false));
    const lead=company?.scout?.phase==='return'?null:leadChoice(g);
    if(lead) {
      const dest=lead.node.kind==='lawn'?'new lawn':lead.node.kind==='fig'?'seasonal figs':'seasonal blossom';
      add('Follow '+scout.name+' · '+dest+' · '+Math.round(distance(g.animal.pos,lead.node))+'\u00a0m',()=>send(true));
    }
    line('Your scout can find food while you rest. Follow or use Recall to bring '+scout.name+' back.');
  }
  if(company?.trip) {
    line(company.trip.message());
    add('Pause family flight',()=>{pauseFlight(g);renderGuide(hud);});
  } else {
    if (f.trip) {
      add('Resume family flight',()=>begin());
      add('Forget this flight',()=>{f.trip=null;g.persist();renderGuide(hud);});
      line(f.trip.step==='home'?'The meal is finished. Lead your companions home.':
        f.trip.lead?'Follow '+close.name+' when the remembered spot is safe.':'The saved food stop will be checked when you return.');
    } else {
      const remembered=followOption(g);
      if (remembered?.node) {
        const metres=Math.round(distance(remembered.node,g.animal.pos));
        const button=add('Follow '+close.name+' · '+metres+' m',()=>{
          if (followCompanion(g)) hud.closeMenu();
          else renderGuide(hud);
        });
        button.style.background='var(--acc)';button.style.color='#162b23';
        line(close.name+' can show you the feeding spot you taught them. Follow the gold name tag, then lead the way home.');
      } else if (remembered) {
        line(close.name+' remembers the way. That stop is unsafe or empty. Wait, or share at a new spot to teach another route.');
      }
      const choices=flightOptions(g);
      for (const option of choices) {
        const b=add(option.label,()=>begin(option.node));
        if(option.suggested) {
          b.style.border='1px solid var(--acc)';
          line(close.name+' suggests the '+(option.node.kind==='lawn'?'lawn':'gum')+
            ' '+bearing(g.animal,option.node)+'.');
        }
      }
      if (!choices.length) line('No safe feeding spots right now. Try again after the habitat changes.');
    }
    if (!company) add('Just fly together',()=>{
      if(g.autopilot?.on) g.setAutopilot(false);
      g.pair.call(g.animal);hud.closeMenu();
    });
  }
  if (company) add('Part company',()=>{pauseFlight(g);g.pair.clear();renderGuide(hud);});
  line('Choose a feeding stop. Eat first or use Share to let '+close.name+' take a portion. Then lead the pair home.');
  line(scout.name+' looks for cover. Trusted companions help you feel safer when resting nearby in Survival.');
}

const names={lawn:'Grass seeds',blossom:'Blossom',gumnut:'Gum nuts',fig:'Figs'};
const details=e=>[
  ['meals','meal'],['shares','shared meal'],['flock','flock meal'],['solo','solo meal'],['finds','scout find'],
  ['landings','landing together','landings together'],['returns','return home','returns home'],['alerts','warning']
].filter(([key])=>e[key]).map(([key,one,many])=>e[key]+' '+(e[key]===1?one:many||one+'s')).join(' · ');
function bearing(a,p) {
  const d=Math.round(distance(a.pos,p));
  if(d<5) return 'here';
  const angle=Math.atan2(a.pos.x-p.x,a.pos.z-p.z)-a.yaw;
  const dir=['ahead','ahead left','left','back left','behind','back right','right','ahead right'];
  return d+' m '+dir[(Math.round(4*angle/Math.PI)%8+8)%8];
}
function showMemory(hud,line,playing) {
  const g=hud.g,m=memory(g),a=g.animal;
  const box=line('','details');
  box.id='wildMemory';box.className='chal';
  function add(tag,text,css='small',parent=box) {
    const el=document.createElement(tag);
    el.className=css;el.textContent=text;
    parent.appendChild(el);return el;
  }
  const count=m?.food.length||0;
  const summary=add('summary','World memory'+(count?' · '+count+' feeding '+(count===1?'area':'areas'):'')+
    (m?.alerts.length?' · '+m.alerts.length+' recent '+(m.alerts.length===1?'warning':'warnings'):''),'');
  summary.style.minHeight='44px';summary.style.padding='10px 0';
  if(!m || !(count||m.alerts.length||m.friends.length||m.home)) {
    add('p','Eat, share food or send a scout in Free Roam or Survival. This animal will remember feeding areas and nearby dangers.');
    return;
  }
  const age=e=>{
    const hours=Math.floor(m.hours-e.at);
    return hours<1?'recently':hours<24?hours+' game h ago':hours<48?'1 game day ago':Math.floor(hours/24)+' game days ago';
  };
  if(m.home) add('p',(a.species.id==='cockatoo'?'Family roost':'Family camp')+' · '+bearing(a,point(m.home)));
  if(m.alerts.length) {
    add('b','Recent warnings','');
    for(const e of m.alerts) add('p',warningNames[e.kind]+' · '+bearing(a,point(e.key))+' · '+age(e));
    add('p','Your scout favours quieter spots for '+CAUTION_HOURS+' game hours. Feeding safely there clears a warning sooner.');
    if(m.alerts.some(e=>e.kind==='cat'||e.kind==='raptor'))
      add('p','Cats affect ground feeding. Raptors also put flights to the treetops at risk.');
  }
  if(m.friends.length) {
    add('b','Familiar animals','');
    for(const e of m.friends) {
      const name=identities(g,e.gen)[e.role];
      add('p',name+' · '+details(e)+' · '+age(e));
    }
  }
  if(g.mode==='free' && !g.save.settings.timeFlow && (m.alerts.length || count))
    add('p','Turn on “Time flows in Free Roam” for food to grow back and warnings to fade.');
  if(!count) return;
  add('b','Feeding areas','');
  const busy=g.growth?.active || g.growth?.leading || family(g).rescue || g.pair?.company?.rescue || family(g).trip || g.pair?.company?.scout?.away || g.rec().wild.guided;
  const ready=playing && !busy && !g.bench && !g.photo && !g.blackout && !g.autopilot?.on;
  add('p',ready?'Choose a spot to lead a family flight.':
    !playing?'Revisit in Free Roam or Survival.':busy?'Finish your flight, pause your guided route or recall your scout first.':'Return to manual play to revisit.');
  for(const {entry,kind,anchor,node,status,risk} of rememberedStops(g)) {
    const tile=add('div','','chal');
    add('b',names[kind]+' · '+bearing(a,node||anchor),'',tile);
    add('p',details(entry)+' · '+age(entry),'small',tile);
    if(!playing) continue;
    const stock=node?node.uses+(node.uses===1?' portion':' portions')+' left'+(status==='nearby'?' at a different spot nearby':''):
      status==='moved'?'No matching food nearby':status==='depleted'?'No food left':status;
    add('p',stock+(risk?' · earlier warning about '+warningNames[risk.kind].toLowerCase():''),'small',tile);
    if(node && node.regrow>0) add('p','Next portion in '+Math.ceil(node.regrow/(g.res.renew||1))+' game h','small',tile);
    if(node && lawnState(g,node)?.thin) add('p','Heavily grazed · slower growth','small',tile);
    if(node && ready) {
      const btn=add('button',(status==='nearby'?'Try nearby':'Revisit')+' · '+names[kind],'btn',tile);
      btn.type='button';btn.style.minHeight='44px';
      btn.setAttribute?.('aria-label',btn.textContent+' · '+bearing(a,node));
      btn.onclick=()=>{
        if(!family(g).trip && !g.pair?.company?.scout?.away && !g.rec().wild.guided && startFlight(g,node)) hud.closeMenu();
        else {renderGuide(hud);$('wildMemory').open=true;}
      };
    }
  }
}

function showPlaymates(hud,line) {
  const g=hud.g,pair=g.playmates.current;
  line(pair.names+' · '+pair.mood,'strong').id='wildPlaymates';
  for(const [name,note] of pair.characters)line(name+' · '+note);
  line(pair.note);
  line('Choose Interact while watching. A soft call can put a shy animal at ease. A warning makes the pair wary for a while.');
  const lens=g.lens;
  // The menu pauses the park, so eligibility is checked again after
  // closing it. This opens the current moment without resetting a scene.
  if(!pair.focus?.subject?.visible || !lens || g.photo || g.blackout || g.bench ||
     g.autopilot?.on || g.sky?.danger || g.growth?.piloting || g.animal.hop || g.animal.walk ||
     !['ground','perch','hang'].includes(g.animal.state) ||
     !['third','cinematic'].includes(g.rig.mode)) {
    line(pair.species==='cockatoo' ? 'Settle near the starting tree in third-person or cinematic view.' :
      'Hang near the riverside camp in third-person or cinematic view.');
    return;
  }
  const row=line('','div');row.className='row';
  const button=document.createElement('button');
  button.type='button';button.className='btn';button.id='watchPlaymates';
  button.textContent='Watch '+pair.names;
  button.onclick=()=>{
    hud.closeMenu();
    lens.refresh(g.birdLife?.focus,g.foxLife?.focus);
    if(pair.focus && lens.options.includes(pair.focus))lens.open(pair.focus);
  };
  row.appendChild(button);
}

function showGrowth(hud,line) {
  const g=hud.g,x=g.growth,s=x.state,n=x.name,real=g.rec().life.ready===g.rec().life.gen;
  const tag=line('Growing Up','strong');
  tag.id='wildGrowing';
  tag.style.display='block';
  const profile=line(n+' · '+nature(n),'b');
  profile.style.cssText='display:block;color:var(--acc);margin:5px 0 2px';
  line(habit(n)+(s?.kin?' Checks for safer, well-stocked stops with a youngster.':''));
  if(s) {
    const reason=routeReason(g,s);
    if(reason)line(reason+' '+n+' can look elsewhere.');
    if(s.reserve) {
      const known=g.res.nodes.find(stop=>nodeKey(stop)===s.reserve);
      line('Second route · '+(known?bearing(g.animal,known)+(known.dormant || !known.uses?' · no food right now':''):'site has changed'));
    }
  }
  const progress=['Learn','Solo','Independent'];
  const step=!s || ['lesson','home'].includes(s.stage)?0:['ready','out','feed','return','proved'].includes(s.stage)?1:2;
  const strip=line('','div');strip.className='row';strip.style.margin='8px 0';
  progress.forEach((t,i)=>{
    const label=document.createElement('span');
    label.textContent=(i<step?'✓ ':i+1+' · ')+t;
    label.style.cssText='padding:5px 8px;border-radius:8px;'+(i===step?'background:var(--acc);color:#162b23;font-weight:bold':'background:#ffffff12');
    strip.appendChild(label);
  });
  const blocked=g.autopilot?.on || g.photo || g.blackout || g.bench;
  const tip=line('');
  const choices=line('','div');choices.className='row';
  function action(label,fn,primary=false) {
    const b=document.createElement('button');b.className='btn'+(primary?' pri':'');b.type='button';
    b.textContent=label;b.style.minHeight='44px';
    b.onclick=()=>{
      if(fn()===false) {tip.textContent='No safe route here yet. Try a quieter tree or return later.';return;}
      hud.closeMenu();
    };
    choices.appendChild(b);
  }
  if(!x.allowed())tip.textContent=blocked?'Return to manual play to fly with '+n+'.':'Pause your current outing or recall the scout to begin.';
  else if(!s){
    const list=x.options();
    const what=g.animal.species.id==='cockatoo'?'lawn':'flowering gum';
    tip.textContent=real?'Take '+n+' to a '+what+'. Share a meal and lead the way back.':
      'Teach '+n+' to forage. Practice uses food here and leaves Life Story progress alone.';
    if(!list.length)line('No safe feeding stop nearby. Try another tree.');
    else {
      action(real?'Teach '+n+' to forage':'Start a practice family',()=>x.start(),true);
      if(list.length>1)action('Choose another '+what+' · '+Math.round(distance(g.animal.pos,list[1]))+' m',()=>x.start(1));
      line('First route · '+Math.round(distance(g.animal.pos,list[0]))+' m. Land together, tap Share and fly back to Home.');
    }
  } else if(x.piloting) {
    tip.textContent='Flying as '+n+' · '+x.message();
    action('Pause solo flight',()=>x.pause());
  } else if(s.pilot) {
    tip.textContent=n+(s.pilot==='out'?' is ready to set out again.':' has eaten. Continue the flight home.');
    action('Resume as '+n,()=>x.resume(),true);
  } else if(step===2) {
    tip.textContent=n+' lives independently. '+s.trips+' solo return'+(s.trips===1?'':'s')+' · '+
      s.visits+' visit'+(s.visits===1?'':'s')+'. '+
      (s.kin?'Look for '+identities(g,s.gen+1).young+' flying close behind.':'Call from within 70 m, then settle on a branch.');
    if(!x.leading)action('Find '+n,()=>x.watch(),true);
    if(x.leading)tip.textContent=x.message();
    else {
      if(x.actor && x.atHome(g.animal) && s.stage==='wild')action('Fly as '+n,()=>x.flyAs());
      else line('Return to the family tree to fly the route as '+n+'.');
      const other=x.detour();
      if(other) {
        const key=nodeKey(other);
        const stop=other.kind==='lawn'?'lawn':'gum';
        action('Follow '+n+' · '+(key===s.reserve?'remembered ':'another ')+stop+' · '+
          Math.round(distance(g.animal.pos,other))+'\u00a0m',()=>x.showRoute(key));
      } else line(g.pair?.members?'Part company before following '+n+'.':'Wait for safe weather and another feeding site.');
    }
    if(x.tracking)action(x.leading?'Stop following':'Hide marker',()=>x.stopShowing());
    if(s.practice)line('Practice family · Your Life Story is separate.');
  } else if(!x.actor) {
    tip.textContent=(s.practice?'Practice · ':'')+n+' remembers where you left off.';
    action('Resume Growing Up',()=>x.resume(),true);
  } else {
    tip.textContent=(s.practice?'Practice · ':'')+x.message();
    if((s.stage==='ready'||s.stage==='proved') && x.atHome(g.animal)){
      action('Fly as '+n,()=>x.flyAs(),s.stage==='ready');
      if(s.stage==='ready')action('First solo flight',()=>x.launch());
      line('Fly as '+n+' to find a meal and call '+identities(g).self+' at Home.'+
        (s.stage==='ready'?' Choose First solo flight to watch instead.':''));
    }
    if(s.stage==='proved')action('Let '+n+' go',()=>x.release(),true);
    action('Pause Growing Up',()=>x.pause());
  }
  const residents=g.neighbours;
  if(!residents)return;
  line('Living Wildlife','strong').id='wildResidents';
  for(const text of residents.describe())line(text);
  if(!blocked && !x.active && !x.leading)actionWatch();
  function actionWatch() {
    const row=line('','div');row.className='row';
    const b=document.createElement('button');b.type='button';b.className='btn';b.style.minHeight='44px';
    b.textContent='Watch neighbours';
    b.onclick=()=>{x.tracking=false;hud.closeMenu();residents.watch();};
    row.appendChild(b);
  }
}

function showEncounters(hud,line) {
  const g=hud.g,x=g.encounters,e=x.active,titles=x.titles(),notes=x.notes();
  const panel=line('','details'),summary=document.createElement('summary');
  panel.id='wildEncounters';
  const choices=e?[]:x.choices();
  panel.open=!!e;
  summary.style.cssText='min-height:44px;line-height:1.45;padding:11px 0;font-weight:bold';
  summary.textContent='Nearby encounters'+(e?' · '+(titles[e.kind]||'Listening'):choices.length?' · '+choices.length+' now':'');
  panel.appendChild(summary);
  const add=text=>{
    const p=document.createElement('p');p.textContent=text;panel.appendChild(p);
  };
  const action=(kind,label)=>{
    const b=document.createElement('button');
    b.type='button';b.className='btn';b.style.cssText='display:block;width:100%;min-height:44px;margin:6px 0';
    b.textContent=label;b.dataset.encounter=kind;panel.appendChild(b);
    b.onclick=()=>{
      if(kind==='leave'){x.leave();renderGuide(hud);return;}
      hud.closeMenu();
      if(!x.join(kind))hud.toast('No safe opening just now. Try again near the neighbours.',2800);
    };
  };
  if(e){
    add(x.message());
    action('leave','Leave encounter');
  } else if(x.reason())add(x.reason());
  else {
    if(choices.length)add('Join a moment with '+g.neighbours.names.join(' and ')+'.');
    for(const k of choices)action(k,titles[k]);
    if(choices.includes('food'))add('Yield gives them one portion. Eating the last bite costs trust.');
    if(!choices.length) {
      add('Stay near the family. Listen to join the next encounter automatically. Tap the card to leave at any time.');
      action('listen','Listen for the next encounter');
    }
  }
  const recent=journal(g);
  if(recent.length){
    add('Recent encounters · newest first');
    const list=document.createElement('ol');
    for(const k of recent){
      const item=document.createElement('li');
      item.textContent=notes[k];list.appendChild(item);
    }
    panel.appendChild(list);
  }
}

function showEcosystem(hud,line) {
  const g=hud.g,a=g.animal,bird=a.species.id==='cockatoo',m=memory(g),t=m?.hours||0;
  const e=ecosystem(g);
  const box=line('','details');
  box.id='wildHabitat';box.className='chal';
  function add(tag,label,css='small') {
    const el=document.createElement(tag);
    el.className=css;el.textContent=label;box.appendChild(el);
    return el;
  }
  const summary=add('summary','Living habitat · Day '+(Math.floor(t/24)+1),'');
  summary.style.minHeight='44px';summary.style.padding='10px 0';
  const left=until=>Math.max(1,Math.ceil(until-t))+' game h';
  const where=key=>bearing(a,point(key));
  if(bird) {
    const lawns=g.res.nodes.filter(n=>n.kind==='lawn' && n.uses>0);
    add('b',lawns.length+' lawns with seed','');
    add('p','Three portions from one lawn slow its recovery. After a successful search, Wattle can lead you to fresh grass.');
    for(const p of e?.lawns||[]) {
      const states=[];
      if(p.flock>t) states.push('flock fed here');
      if(p.thin>t) states.push('grazed hard · '+left(p.thin)+' to regrow');
      if(p.quiet>t) states.push('flock scattered · '+left(p.quiet)+' to settle');
      else if(p.first>t) states.push('one alarm · another could scatter the flock');
      if(states.length) add('p','Lawn '+where(p.key)+' · '+states.join(' · '));
    }
  } else {
    const route=season(g),flower=g.res.nodes.filter(n=>n.kind==='blossom'&&!n.dormant&&n.uses>0);
    add('b',flower.length+' flowering gums · '+route.label+' flight','');
    add('p','The colony shifts direction in '+route.remaining+' game '+(route.remaining===1?'day':'days')+'. After a successful search, Nectar can lead you to seasonal food.');
    if(e?.shade) add('p','Heat refuge · '+where(e.shade.key)+' · '+left(e.shade.until));
    if(e?.seed) add('p','Pollen carried · check for fresh blossom in '+left(e.seed.until)+'.');
    else if(e?.pollen) add('p','Carry pollen to another flowering gum within '+left(e.pollen.until)+'.');
    else add('p','Feed at two different flowering gums within 12 game hours to help another gum flower tomorrow.');
    for(const p of e?.damage||[]) add('p','Storm damage · '+where(p.key)+' · check again in '+left(p.until));
    if(e?.flower) {
      const stop=newBloom(g,e.flower.key);
      if(stop) {
        add('p','New blossom from your pollen route · '+bearing(a,stop));
        if(!g.growth?.active&&!g.growth?.leading&&!g.rec().wild?.family?.rescue&&
           !g.pair?.company?.scout?.away&&!g.rec().wild?.family?.trip&&!g.rec().wild?.guided&&
           !g.autopilot?.on&&!g.bench&&!g.blackout&&!g.photo) {
          const visit=add('button','Visit new blossom','btn');
          visit.style.cssText='display:block;min-height:44px;margin-bottom:10px';
          visit.onclick=()=>{if(startFlight(g,stop)) hud.closeMenu();else renderGuide(hud);};
        }
      }
    }
  }
  const latest=m?.food[0], n=latest && g.res.nodes.find(n=>nodeKey(n)===latest.key);
  if(n && n.max>0 && n.max<=8 && !n.dormant) {
    const next=n.regrow>0?'Next portion in '+Math.ceil(n.regrow/(g.res.renew||1))+' game h':'Full supply';
    add('strong','Last stop · '+names[n.kind]+' · '+where(latest.key),'');
    const bar=add('div','','');
    bar.style.cssText='display:flex;gap:4px;margin:7px 0 5px';
    for(let i=0;i<n.max;i++) {
      const segment=document.createElement('span');
      segment.style.cssText='height:7px;flex:1;border-radius:4px;background:'+
        (i<n.uses?(bird?'#ffd784':'#8cddc9'):'rgba(255,255,255,.16)');
      bar.appendChild(segment);
    }
    add('p',n.uses+' of '+n.max+' portions · '+next);
  }
  const reason=restReason(g);
  if(reason) add('p',reason);
  else {
    add('p','Rest here for 24 game hours. Food regrows and warnings fade.');
    const rest=add('button','Rest until tomorrow','btn');
    rest.style.minHeight='44px';
    rest.onclick=()=>{hud.closeMenu();restDay(g);};
  }
}
