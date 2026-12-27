// Run in the repository root against a localhost static server.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const host=process.env.RONIN_URL||'http://127.0.0.1:8770';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu','--js-flags=--expose-gc','--enable-precise-memory-info']});
 try{
  const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];
  const tab=await context.newPage();
  tab.on('pageerror',e=>errors.push(e.message));
  tab.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await tab.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(fn)});
  async function open(sub){
   await tab.goto(host+'/'+sub+'/');
   await tab.waitForFunction(()=>navigator.serviceWorker.controller&&$('offline').textContent.includes('Offline ready'));
   assert.equal(await tab.locator('#patch').isHidden(),true)
  }
  await open('bush-guardians');
  const old=await tab.evaluate(()=>{
   const p=profile;p.levels=[1,1,1,1,0,0];p.seeds=758;
   const r=p.run=newRun(1,'story',p,90001);r.wave=1;startWave(r);
   for(let j=0;j<349;j++)step(r,1/60,.1,0);
   save();return {key:keyName,raw:localStorage.getItem(keyName),transfer:exportProgress(p)}
  });
  assert(JSON.parse(old.raw).run.mobs.some(m=>m.hunt));
  await open('bush-guardians-v3');
  const result=await tab.evaluate(old=>{
   if(localStorage.getItem(keyName)||keyName===old.key)throw Error('preview read the live profile');
   const copy=parseProgress(old.transfer);commitProgress(copy);
   return {old:localStorage.getItem(old.key),run:copy.run,scopes:navigator.serviceWorker.controller.scriptURL}
  },old);
  assert.equal(result.old,old.raw);assert.deepEqual(result.run,JSON.parse(old.raw).run);
  assert(result.scopes.endsWith('/bush-guardians-v3/sw.js'));
  await context.setOffline(true);await tab.reload();
  await tab.waitForFunction(()=>typeof profile!=='undefined'&&profile?.run);
  console.log('Migrated active v2.9 pack, independent profile and preview worker, offline resume passed.');
  const metrics=await tab.evaluate(async()=>{
   await Promise.all([0,1,2,3].map(n=>daylight.load(n).decode()));
   const verify=(v,label)=>{if(!v)throw Error(label)};
   const paint=(r,q)=>{
    profile.settings.quality=q;run=r;draw(r,profile.settings)
   };
   for(let region=0;region<4;region++){
    for(const route of [undefined,'hunt','cave','rescue','market']){
     const map=daylight.ground(region,route);
     verify(map.painted&&map.route===route&&map.trees.length===10,'arena missing');
     const tree=map.trees[0],r=newRun(0,'story',fresh(),399);
     r.objects=[];r.mobs=[];r.zones=[];r.drops=[];r.pod=null;
     const point={x:tree.x,y:tree.y-20};
     verify(scenery.occlusion(tree,r)===1,'scenery never appears');
     for(const k of ['drops','zones','mobs']){
      r[k]=[{...point,rad:12,size:32}];verify(scenery.occlusion(tree,r)===0,'occluded '+k);r[k]=[]
     }
     r.travel.active={status:'open',marks:[point]};verify(scenery.occlusion(tree,r)===0,'route mark');
     r.travel.active=null;Object.assign(r.p,point);verify(scenery.occlusion(tree,r)===0,'player')
    }
   }
   const fallback=makeArena(1,W,H,'cave');verify(fallback.canvas.width===W+296,'fallback');
   // Paint a warning across an opaque player effect. The arrowhead must
   // survive on the final pass and the little face aperture must remain clear.
   const demo=newRun(0,'story',fresh(),2);
   ctx.save();ctx.resetTransform();ctx.fillStyle='#000';ctx.fillRect(0,0,200,170);
   demo.mobs=[{hunt:{reach:100},warn:.1,aim:0,x:25,y:85,r:13}];
   demo.p.x=67;demo.p.y=112;demo.p.face=1;demo.zones=[];
   battleArt.indicators(demo,0);
   verify(ctx.getImageData(122,85,1,1).data[0]===255,'missing charge arrow');
   verify(ctx.getImageData(70,85,1,1).data[0]===0,'face aperture');ctx.restore();
   const modesChecked=[];
   for(const mode of Object.keys(modes)){
    for(const id of mode==='trial'?[3,4,5,6,7,8,9]:[0]){
     const sample=mode==='trial'?createGuardianTrial(id):newRun(id,mode,fresh(),90001);
     const states=[];
     for(const q of [0,1,2]){
      const r=JSON.parse(JSON.stringify(sample));
      profile.settings.quality=q;resize();
      for(let i=0;i<380;i++){
       if(i===145)special(r);if(i===210)dodge(r,1,0);
       step(r,1/60,Math.cos(i/40),Math.sin(i/40));
       if(i%23===0)paint(r,q)
      }
      states.push(JSON.stringify(r))
     }
     verify(states.every(s=>s===states[0]),'preset changed '+mode+' '+id);modesChecked.push([mode,id])
    }
   }
   const actions={idle:{},run:{},hit:{flash:.2},stagger:{flash:.04},strike:{swing:.1},cast:{cast:.4},rise:{ascend:.9},win:{won:1},fall:{dead:.7},dodge:{dash:.13}};
   for(let i=0;i<10;i++)for(const [action,p] of Object.entries(actions))
    verify(guardianArt.state(i,.2,action==='run',p).action===action,action);
   // Simulate 40 minutes, sampling the renderer at 2 Hz. Each fresh encounter
   // uses the shipping step function, switching guardian, region and mode.
   const heap=[],counts=[];let seconds=0,draws=0;
   profile.settings.quality=1;resize();
   for(let n=0;n<240;n++){
    const r=newRun(n%10,'story',fresh(),90001+n);r.wave=n%20;r.evo=n%4-1;compute(r);startWave(r);
    for(let i=0;i<600;i++){
     if(i%320===142)special(r);
     step(r,1/60,Math.cos(i/40),Math.sin(i/40));
     if(i%30===0){paint(r,1);draws++}
     if(r.phase!=='fight'){startWave(r);r.p.hp=r.p.max}
    }
    seconds+=10;
    if(n%20===19){
     // Let pending Canvas commands flush before reading the JS heap.
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     window.gc();await new Promise(done=>setTimeout(done,50));window.gc();
     heap.push(performance.memory.usedJSHeapSize);counts.push(BushArt.cells.size);
     verify(BushArt.cells.size<=BushArt.limit,'cache overflow')
    }
   }
   return {modesChecked,seconds,draws,counts,heap}
  });
  console.log(JSON.stringify(metrics));
  const raw=await tab.evaluate(k=>localStorage.getItem(k),old.key);
  assert.equal(old.raw,raw);
  await open('bush-guardians');
  assert.equal(await tab.evaluate(()=>keyName),old.key);
  assert.deepEqual(errors,[]);
  console.log('Offline production still loads. No page or console errors.');
  await context.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
