// The return notice survives the route card. Check its actual entrance,
// midpoint and resting bounds, including the separate landscape Vision row.
() => {
  const g=window.__twe, el=document.getElementById('toast');
  const sp=g.animal.species.id, name=sp==='flyingfox'?'Silk':'Cloud';
  const message=name+' learned the route. Social confidence improved to level 1.';
  const controls='#status,#obj,#mapWrap,#topR button,#acts>button,#stickBase,#prompt.on,#tip.on';
  const blocks=new Set();
  const sample=()=>{
    const b=el.getBoundingClientRect();
    for (const control of document.querySelectorAll(controls)) {
      if(!control.getClientRects().length || getComputedStyle(control).visibility==='hidden') continue;
      const r=control.getBoundingClientRect();
      if(Math.min(b.right,r.right)>Math.max(b.left,r.left) &&
          Math.min(b.bottom,r.bottom)>Math.max(b.top,r.top)) blocks.add(control.id);
    }
    if(b.left<0 || b.right>innerWidth || b.top<10 || b.bottom>innerHeight || !b.width || !b.height) blocks.add('viewport');
    return [b.left,b.top,b.right,b.bottom];
  };
  // Inspect the same live notice again after a viewport or hand change.
  const carried=el.classList.contains('on') && el.textContent===message ? sample() : null;
  // Reset the previous transition before sampling the next entrance.
  el.classList.remove('on');
  for(const anim of el.getAnimations()) anim.finish();
  g.hud.toast(message,60000);
  g.hud.update(.25);
  const entering=sample();
  for(const anim of el.getAnimations()) anim.currentTime=anim.effect.getTiming().duration/2;
  const middle=sample();
  for(const anim of el.getAnimations()) anim.finish();
  const box=sample();
  if(el.textContent!==message || getComputedStyle(el).opacity!=='1' || g.dyn.cur?.family) blocks.add('return');
  return {sp,w:innerWidth,h:innerHeight,lefty:g.save.settings.lefty,box,entering,middle,carried,blocks:[...blocks]};
}
