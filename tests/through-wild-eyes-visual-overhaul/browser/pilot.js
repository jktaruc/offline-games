() => {
 const g=window.__twe, $=id=>document.getElementById(id), rad=x=>Math.atan2(Math.sin(x),Math.cos(x)), clamp=x=>Math.max(-1,Math.min(1,x));
 const press=id=>$(id).click();
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
 window.pilot=(goal='meal',t=50)=>{
   const a=g.animal,bird=a.species.id==='cockatoo', trip=g.pair.company?.trip;
   const n=goal==='meal'?trip?.meal:goal==='home'?trip?.home?.point:g.objTarget;
   if(!n)return 'no route';
   const lawn=n.kind==='lawn',tree=goal==='home'?trip.home.tree:n.tree;
   const info=()=>[a.state,Math.round(dist(a.pos,n)),a.site?.tree,g.food?.kind,Math.round(a.pos.y-g.env.floor(a.pos.x,a.pos.z)),g.pair.company?.trip?.state.step];
   const trail=[info()];
   if(a.state!=='fly')g.onAction('primary-down');
   let min=Infinity, land=false;
   for(let i=0;i<t*30;i++){
     if(a.state==='fly') {
       const d=dist(a.pos,n);
       const heading=Math.atan2(a.pos.x-n.x,a.pos.z-n.z), dy=rad(heading-a.yaw);
       const h=g.env.floor(n.x,n.z)+(lawn?7:12);
       g.input.stick.id=991; g.input.stick.x=clamp(-dy*1.5+a.roll*.60);
       g.input.stick.y=clamp((h-a.pos.y)*.13-a.vy*.12);
       g.input.held.primary=a.pos.y<h+2||a.speed<4;
       if(d<min)min=d;
       if(lawn&&d<33&&i%2===0){
         const dest=a.groundSite();
         if(dest && dist(dest,n)<n.r-.4){press('bAlt');land=true;}
       }else if(!lawn&&g.target?.tree===tree){press('bLand');land=true;}
     } else if(a.state!=='approach'&&i>30) break;
     g.advance(1/30);
     if(i%120===0)trail.push(info());
   }
   g.input.stick.id=null;g.input.held.primary=false;g.hud.update(.25);
   return [info(),Math.round(min),land,trail.slice(-5)];
 };
 window.setupTrip=sp=>{
   if(g.paused)g.hud.closeMenu();
   g.setMode('free');g.setSpecies(sp);g.placeAtStart(g.animal);
   tick(2);
   press('bMenu');$('wildGuide').open=true;
   const btn=Array.from($('wildBody').querySelectorAll('button')).find(b=>/Nearest|Familiar stop|Resume family/.test(b.textContent));
   if(!btn)return $('wildBody').innerText;
   btn.click();tick(4);
   return [g.mode,g.dyn.cur?.id,btn.textContent];
 };
}
