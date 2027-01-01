import {distance} from './wild-memory.js?v=9b0461b3b0';
import {namesFor} from './wild-park.js?v=9b0461b3b0';

const $=id=>document.getElementById(id);
const bearing=(g,p)=>Math.atan2(g.animal.pos.x-p.x,g.animal.pos.z-p.z) -
  (g.rig.mode==='third'?g.rig.chase+g.rig.yawOff:g.animal.yaw);
export function parkStatus(g) {
  const wind=g.sky?.cue(),sense=g.instincts?.cue(),park=g.park;
  const cue=wind && (wind.kind==='alarm' || (g.sky?.target || g.sky?.gain>.1) && sense?.kind!=='alarm')?wind:sense||wind;
  document.body.classList.toggle('wildImmersive',!!park?.immersive);
  if(!park || !cue || park.tracking && cue.kind!=='alarm')return;
  const el=$('spInfo');
  // Draw the eight compass directions without relying on diagonal font glyphs.
  if(cue.point){
    const angle=Math.round(-bearing(g,cue.point)*4/Math.PI)*45;
    el.style.setProperty('--cue-angle',angle+'deg');
  }
  el.toggleAttribute('data-bearing',!!cue.point);
  el.textContent=cue.text;
  el.dataset.instinct=cue.kind;
}

export function parkCard(g,el) {
  const c=g.sky?.card()||g.park?.card(),job=g.dyn?.cur;
  el.classList.toggle('skyWarn',!!c?.warning);
  if(c) {
    el.hidden=false;el.classList.toggle('opt',!c.fixed);
    $('objHead').textContent=c.title+(c.fixed?'':c.warning?' · Tap to end':' · Tap to hide');
    $('objText').textContent=c.text;
    $('objNav').hidden=!c.point || g.park.immersive;
    if(c.point && !g.park.immersive){
      $('objArrow').style.transform='rotate('+-bearing(g,c.point)+'rad)';
      $('objDist').textContent=Math.round(distance(g.animal.pos,c.point))+' m';
    }
  } else if(g.park?.immersive){
    if(!job?.encounter && !job?.family && !job?.growth && !job?.scout && !job?.rescue && !job?.guide &&
        !['water','storm','dogwarn'].includes(job?.id))el.hidden=true;
    $('objNav').hidden=true;
  }
}

export function parkGuide(hud,line) {
  const g=hud.g,x=g.park;
  if(!x)return;
  const sp=x.sp,bird=sp==='cockatoo',other=x.visitor;
  const personal=namesFor(g.save,sp),next=namesFor(g.save,other),record=x.visitors.record;
  const box=line('','details');
  box.id='onePark';box.className='chal';
  const add=(tag,text,cls='small')=>{
    const el=document.createElement(tag);el.textContent=text;el.className=cls;
    box.appendChild(el);return el;
  };
  const action=(text,act,main=false)=>{
    const b=add('button',text,main?'btn pri':'btn');
    b.type='button';
    b.onclick=()=>{
      if(act()!==false)hud.closeMenu();
      else add('p','No safe visit right now. Try again after landing or pausing the route.');
    };
    return b;
  };
  add('summary','One park · Wild instincts','');
  add('b',bird?'Look for the flock':'Sniff the breeze','');
  add('p',bird?'Look for feeding birds and raised crests. An alarm can pass from bird to bird. Look again for quieter grass.':
    'Tap Sniff for blossom or figs. Floating specks drift downwind. Follow them back to the tree.');
  add('p','The small arrow points toward a sound, movement or scent. These are game cues.');
  const label=add('label','','');
  const toggle=document.createElement('input');
  toggle.type='checkbox';toggle.id='parkImmersive';
  toggle.checked=g.save.settings.immersive===true;
  toggle.onchange=()=>{
    g.save.settings.immersive=toggle.checked;
    if(toggle.checked)hud.showMarks([],0);
    g.persist();
  };
  label.append(toggle,document.createTextNode(' Immersive view'));
  add('p','Hides the map, markers and optional goals. Keeps touch controls, instincts, family tasks and urgent warnings.');
  if(g.mode==='free'){
    add('b','Cross paths','');
    if(x.tracking)action('Stop tracking',()=>x.stop());
    if(g.encounters?.active){
      add('p','Finish or leave the nearby encounter before visiting another family.');
    } else if(g.autopilot?.on || x.blocked || g.animal.feedT>0){
      add('p','Turn off Auto and finish your meal. Pause a route or part company before visiting.');
    } else if(x.log) {
      if(record) {
        const gap=Math.round(distance(g.animal.pos,x.visitors.target()));
        add('p',record.names.join(' · ')+' — '+gap+' m from here');
        action('Find '+record.names[0],()=>x.follow());
      }
      add('p','Switch to a nearby branch as '+next[0]+'. Use '+(bird?'Sniff':'Look')+' within 70 m, then Call to greet '+personal[0]+'.');
      if(!g.save.species[other]?.wild?.guided)
        action('Visit '+personal[0]+' as '+next[0],()=>x.visit(),true).id='visitFamily';
      else add('p','Pause '+next[0]+'’s guided route before switching here.');
      add('p','To fly there yourself, switch animals normally and choose Find.');
    }
    for(const id of [sp,other]){
      const note=x.log?.meetings[id];
      if(!note)continue;
      const n=(species,gen)=>namesFor({species:{[species]:{life:{gen}}}},species)[0];
      add('p',n(id,note.from)+' greeted '+n(id===sp?other:sp,note.to)+
        (note.count>1?' and family.':'.'),'parkMemory');
    }
  } else add('p','Switch to Free Roam to visit a family. Survival keeps a separate run.');
  const rows=x.habitat.entries();
  if(rows.length) {
    add('b','Around the park','');
    for(const item of rows.slice(0,4)){
      const text=item.text+' · '+Math.round(distance(g.animal.pos,item.point))+' m';
      if(g.mode==='free'&&!x.blocked&&!g.autopilot?.on)action(text,()=>x.follow(item));
      else add('p',text);
    }
  }
}
