import {actionsFor, signalLabel} from './wild-signals.js?v=a4b838f27d';

// The tray shares the Wildlife controls. It is created once, and lives
// outside both the flight controls and the scrolling animal notes.
const icons={
  contact:'M3 11v2m4-6v10m5-14v18m5-14v10m4-6v2',
  play:'M4 15c2-8 10-8 11-2s-8 5-5 0c2-4 7-5 11-5m-4-4 4 4-4 4M3 10V4m-3 3h6',
  groom:'M3 21 16 8M7 17C4 8 13 2 20 3c2 6-1 10-5 11h-3l2 2c-2 2-4 2-7 1Z',
  food:'M12 8C10 4 6 3 3 4c1 4 4 6 9 4Zm0 3q0-5 5-8M3 15a5 5 0 1 0 10 0 5 5 0 1 0-10 0m9-3a5 5 0 1 1 1 7',
  alarm:'M11 4 2 19q0 1 2 1h16q2 0 2-1L13 4q-1-2-2 0ZM12 9v4m0 3v.3',
  comfort:'M12 21 4 13C-2 6 7-1 12 6 17-1 26 6 20 13Z',
  chase:'M2 6h10m-6 6h15l-5-5m0 10 5-5M3 18h7',
  twig:'M3 21 15 9M9 15C3 15 3 11 3 7q6 0 6 8Zm4-4q0-9 8-8 0 8-8 8ZM8 16q6-2 11 2-7 4-11-2Z'
};
function glyph(key) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',icons[key]);
  svg.appendChild(path);
  return svg;
}
function button(parent,label,click) {
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label;
  b.onclick=click;
  parent.appendChild(b);
  return b;
}
export class SignalPanel {
  constructor(lens) {
    this.lens=lens;
    this.calls=lens.g.communication;
    const el=id=>document.getElementById(id);
    this.open=el('lensSignal');
    this.open.prepend(glyph('contact'));
    this.open.onclick=()=>this.show();
    this.panel=el('signalPanel');
    this.hint=el('signalHint');
    this.targets=el('signalTargets');
    this.grid=el('signalActions');
    el('signalClose').onclick=()=>this.hide();
    this.expanded=false;
  }
  refresh(shot) {
    const calls=this.calls;
    const group=calls.group(shot);
    if(this.shot!==shot || group!==this.group) {
      this.shot=shot;
      this.group=group;
      this.hide(false);
    }
    const cue=calls.cueFor(shot);
    const hide=!group || !!cue || this.lens.expanded || this.expanded;
    if(this.open.hidden!==hide)this.open.hidden=hide;
    if(this.expanded && group==='company') {
      const current=calls.companionIndex();
      if(current!==this.index || this.targets.childElementCount!==
        1+Number(!!calls.target(group,1-current)))this.show();
    }
  }
  hide(focus=true) {
    this.panel.hidden=true;
    this.expanded=false;
    this.open.setAttribute('aria-expanded','false');
    if(focus) {
      this.open.hidden=false;
      this.open.focus({preventScroll:true});
    }
  }
  show() {
    const {calls,group,lens}=this;
    if(!group || group!==calls.group(lens.shot) || calls.cue)return;
    lens.profile(false);
    this.expanded=true;
    this.open.hidden=true;
    this.open.setAttribute('aria-expanded','true');
    this.panel.hidden=false;
    this.panel.scrollTop=0;
    this.index=group==='company'?calls.companionIndex():calls.chosen[group];
    this.targets.replaceChildren();
    for(let i=0;i<2;i++) {
      const target=calls.target(group,i);
      if(!target)continue;
      const b=button(this.targets,group==='nursery'?'Mother & pup':target.name,()=>{
        if(group==='company')calls.friend=i;
        else calls.chosen[group]=i;
        this.index=i;
        this.select();
      });
      b.dataset.index=String(i);
    }
    this.grid.replaceChildren();
    for(const action of actionsFor(group)) {
      const b=button(this.grid,signalLabel(action,group==='birds' ||
        lens.g.animal.species.id==='cockatoo'),()=>{
        if(!this.expanded || !calls.begin(action,this.index))return;
        this.hide(false);
        lens.caption(lens.shot);
        lens.ui.back.focus({preventScroll:true});
      });
      b.dataset.signal=action;
      b.prepend(glyph(action));
    }
    this.select();
    this.targets.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }
  select() {
    const {calls,index,group}=this;
    const target=calls.target(group,index);
    if(!target)return;
    for(const b of this.targets.children)b.setAttribute('aria-pressed',String(+b.dataset.index===index));
    const recent=calls.last?.name===target.name && calls.g.t-calls.last.end<12;
    const needsSpace=recent && calls.last.reply==='no';
    this.hint.textContent=group==='nursery'?'Listen for the pup’s reply.':
      calls.g.t<calls.watchful[group]?'On alert. Try a soft call.':
      needsSpace?'Give '+target.name+' a little space.':
      recent && calls.last.reply==='wait'?'Try a soft call before inviting play.':
      target.known?target.name+' knows your voice.':
      target.trait==='Shy'||target.trait==='Cautious'?'A soft call helps '+target.name+' settle.':
      target.trait==='Affectionate'?'Luma likes to preen with Kip.':target.name+' is curious about you.';
  }
}
