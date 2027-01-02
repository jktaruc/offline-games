// Run on the complete package with the same TWE_URL and CHROME_BINARY as
// cockatoo-vision.cjs. Press the actual transfer button from both starts.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.TWE_URL||'http://127.0.0.1:8770/through-wild-eyes-visual-overhaul/';
const quality=process.env.QUALITY||'low';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,
   args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-compositing']});
 try {
   const errors=[];
   const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}});
   p.setDefaultTimeout(180000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(/shader error|INVALID_OPERATION/i.test(m.text()))errors.push(m.text())});
   await p.addInitScript(()=>{
     const raf=requestAnimationFrame;
     window.requestAnimationFrame=cb=>raf(t=>{
       if(!window.__twe?.started)cb(t);
       else __twe.renderer.setAnimationLoop(null);
     });
   });
   await p.goto(base+'?mode=free&species=flyingfox&autostart=1&q='+quality,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.TWE?.started||window.TWE?.failed,null,{polling:150});
   for(const species of ['flyingfox','cockatoo']){
     const inspect=species=>p.evaluate(species=>{
       const g=__twe;
       if(g.animal.species.id!==species)g.setSpecies(species);
       g.hud.tipClose();
       for(let i=0;i<2;i++)g.advance(1/30);
       g.hud.update(.2);
       const a=g.animal,b=document.getElementById('bAlt');
       const r=b.getBoundingClientRect();
       window.blocked=g.env.gripSpace.near(a).map(o=>({kind:o.kind,p:o.pos.clone()}));
       return {species:a.species.id,start:a.site.id,available:!b.hidden,
         name:b.getAttribute('aria-label'),xy:[r.x+r.width/2,r.y+r.height/2],
         size:Math.min(r.width,r.height)};
     },species);
     let initial=await inspect(species);
     console.log('Opening branch',initial);
     assert.equal(initial.species,species);
     if(!initial.available){
       // A busy flock can legitimately block every route.
       assert.equal(await p.evaluate(()=>__twe.animal.act('clamber')),false);
       // Wait for the two neighbours to leave for the lawn. No forced
       // moves or change of perch should be needed to refresh the HUD.
       const time=await p.evaluate(()=>{
         const g=__twe;
         for(let i=0;i<35*30;i++){
           g.advance(1/30);
           if(i%6===5){
             g.hud.update(.2);
             if(!document.getElementById('bAlt').hidden)return (i+1)/30;
           }
         }
         return null;
       });
       console.log('Space reopened at',time);
       initial=await inspect(species);
       assert.ok(initial.available);
     }
     assert.ok(initial.size>=44);
     assert.equal(initial.name,species==='flyingfox'?'Climb across':'Hop across');
     await p.touchscreen.tap(...initial.xy);
     const result=await p.evaluate(()=>{
       const g=__twe,a=g.animal,h=a.hop;
       if(!h)throw Error('Transfer not accepted');
       g.advance(1/30);
       const same=!a.act('clamber')&&a.hop===h;
       g.hud.update(.2);
       const hidden=document.getElementById('bAlt').hidden;
       const bottom=a.state==='hang';
       let clearance=Infinity;
       for(let i=0;i<76&&a.hop;i++){
         g.advance(1/30);
         for(const o of window.blocked){
           if(o.kind!==(bottom?'bottom':'top'))continue;
           if(Math.abs(o.p.y-a.pos.y)<(bottom?.34:.31))
             clearance=Math.min(clearance,Math.hypot(a.pos.x-o.p.x,a.pos.z-o.p.z));
         }
       }
       return {same,hidden,finished:!a.hop,to:a.site?.id,clearance};
     });
     console.log('Crossing',result);
     assert.ok(result.same&&result.hidden&&result.finished);
     assert.ok(result.clearance>=(species==='flyingfox'?.199:.269));
     assert.notEqual(result.to,initial.start);
   }
   assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
