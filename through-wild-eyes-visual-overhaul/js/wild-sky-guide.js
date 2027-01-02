import {skyLog} from './wild-skies.js?v=5ac764a5af';

export function skyGuide(hud,line) {
  const g=hud.g,x=g.sky;
  if(!x)return;
  const box=line('','details');
  box.id='skyGuide';box.className='chal';
  const add=(tag,txt,cls='small')=>{
    const el=document.createElement(tag);
    el.textContent=txt;el.className=cls;box.appendChild(el);return el;
  };
  function toggle(id,title,value,set){
    const l=add('label','',''),t=document.createElement('input');
    t.type='checkbox';t.checked=value;t.id=id;
    l.append(t,document.createTextNode(title));
    t.onchange=()=>{set(t.checked);g.persist();};
  }
  function button(id,title,act) {
    const b=add('button',title,'btn');b.id=id;b.type='button';
    b.onclick=()=>{
      if(act()!==false)hud.closeMenu();
      else {
        const error=box.querySelector('[role=status]')||add('p','');
        error.setAttribute('role','status');
        error.textContent=x.reason()||'No clear spot right now. Try a different area or wait for calmer weather.';
        b.after(error);
      }
    };
    return b;
  }
  add('summary','Wild skies & danger','');
  const free=g.mode==='free';
  toggle('skyWind','Wild skies',x.enabled,on=>{
    g.save.settings.wildAir=on;
    if(!on){g.animal.wildAir=null;if(x.target)x.stop();}
    if(lift)lift.disabled=!on;
  });
  add('p','Glide through rising leaves to gain height. Bank to stay in the column. Trees soften crosswinds.');
  let lift=null;
  if(x.busy){
    if(free || !x.danger)button('skyStop',x.target?'Stop tracking lift':'End practice or flyby',()=>x.stop());
    else add('p','Return to flight and get clear of the predator.');
  } else {
    lift=button('skyLift','Find rising air',()=>x.begin('lift'));lift.disabled=!x.enabled;
  }
  if(free)toggle('skyRoam','Roaming predators',x.roaming,on=>{
    g.save.settings.roamingPredators=on;
    if(!on && x.danger && !x.danger.practice)x.stop();
  });
  else add('b','Predators are active in Survival','');
  add('p',free?'Escape by taking off, banking or reaching cover. Tap Warn to alert nearby birds.':'Stay off exposed ground and bank away from a dive. A close call costs energy and safety.');
  add('p','World memory marks where a predator approached. Practice leaves your routes unchanged.');
  if(free && !x.busy){
    add('b','Practise an escape','');
    add('p','Start on the grass or in the air above a clearing. You stay where you finish.');
    const reason=x.reason();
    if(reason)add('p',reason);
    else{
      button('skyCat','Cat near the tree',()=>x.begin('cat'));
      button('skyRaptor','Raptor flyby',()=>x.begin('raptor'));
    }
  }
  const l=skyLog(g);
  add('b','Flight record','');
  add('p','Best rise while gliding · '+(l.best/10).toFixed(1)+' m');
  add('p','Escapes · '+l.cat+' cat / '+l.raptor+' raptor · Close calls '+l.close+' · Practice runs '+l.drills);
}
