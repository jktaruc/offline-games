() => {
 const g=window.__twe, a=g.animal, $=id=>document.getElementById(id);
 const rect=e=>e.getBoundingClientRect(),seen=e=>e?.getClientRects().length>0&&getComputedStyle(e).opacity!=='0'&&getComputedStyle(e).visibility!=='hidden';
 const visible=[...document.querySelectorAll('#acts>button, #topR button,#stickBase, #obj,#status,#tip,#prompt.on,#toast.on,#mapWrap')].filter(seen);
 const hits=[],overlap=[],small=[],bad=[];
 for(const el of document.querySelectorAll('#prompt.on,#toast.on')){
   const b=rect(el);
   if(!seen(el)||b.top<0||b.left<0||b.right>innerWidth+1||b.bottom>innerHeight+1)bad.push(el.id);
 }
 for (let [i,el] of visible.entries()) {
   const r=rect(el), x=r.x+r.width/2,y=r.y+r.height/2;
   if(el.tagName==='BUTTON'){
    const cover=document.elementFromPoint(x,y);
    if(!el.contains(cover)) hits.push([el.id,cover?.id||cover?.parentElement?.id]);
    if(Math.min(r.width,r.height)<43.9)small.push(el.id);
    if (el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)bad.push(el.id);
   }
   for(const b of visible.slice(i+1)){
    const s=rect(b), dx=Math.min(r.right,s.right)-Math.max(r.left,s.left),dy=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);
    if(dx>3&&dy>3)overlap.push([el.id,b.id,Math.round(dx)+'×'+Math.round(dy)])
   }
 }
 return {size:[innerWidth,innerHeight],mode:g.mode,species:a.species.id,hits,overlap,small,bad};
}
