/* Serve repository root with python3 -m http.server 8770. Node + Playwright required.
   BROWSER=webkit is optional. CHROME_BINARY can select an installed Chromium.
   Tablet layouts are emulated, not tests on an iPad mini 4. */
const assert=require('node:assert/strict');
const pw=require(process.env.PW_MODULE||'playwright');
const url=(process.env.RONIN_URL||'http://localhost:8770')+'/through-wild-eyes-powerhouse/';
const {execFileSync}=require('node:child_process');
const isWebKit=process.env.BROWSER==='webkit';
(async()=>{
 const browser=await (isWebKit?pw.webkit:pw.chromium).launch(isWebKit?{}:{
  executablePath:process.env.CHROME_BINARY||undefined,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:1024,height:768},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p=await ctx.newPage(), errors=[];p.on('pageerror',e=>errors.push(e.message));
  await ctx.addInitScript(()=>{localStorage.setItem('twe-v3-save','unchanged');});
  await p.goto(url+'?autostart=1&mode=river&q=low');
  await p.waitForFunction(()=>window.__twe?.journey||document.querySelector('#ldStatus')?.textContent.includes('not available'),{},{timeout:60000});
  const has3D=await p.evaluate(()=>!!window.__twe?.journey);
  if(has3D){
   const base=await p.evaluate(()=>{const g=window.__twe;g.renderer.setAnimationLoop(null); return {id:g.animal.species.id,mode:g.mode,roofs:[g.env.roofAt(995,219),g.env.roofAt(1040,277)],build:g.W.scene.getObjectByName('Riverfront corridor')?.children.length};});
   assert.equal(base.id,'flyingfox');assert.equal(base.mode,'journey');assert.ok(base.build>2);assert.ok(base.roofs[0]>70&&base.roofs[1]>25);
   await p.locator('#bCam').tap();assert.equal(await p.evaluate(()=>window.__twe.rig.mode),'first');
   await p.locator('#jAuto').tap();assert.equal(await p.evaluate(()=>window.__twe.journey.auto),false);
   await p.setViewportSize({width:768,height:1024});assert.ok(await p.locator('#bSense').isVisible());
   await p.locator('#jAuto').tap();assert.equal(await p.evaluate(()=>window.__twe.journey.auto),true);
   const finish=await p.evaluate(()=>{const g=window.__twe;for(let i=0;g.journey&&i<10000;i++)g.step(1);return {text:document.querySelector('#sumBody').innerText,x:g.animal.pos.x,y:g.animal.pos.y,save:JSON.parse(localStorage.getItem('twe-river-save')).current,original:localStorage.getItem('twe-v3-save')};});
   assert.match(finish.text,/River to the City: journey complete/);assert.ok(finish.x>1000&&finish.y>20);assert.equal(finish.save,'flyingfox');assert.equal(finish.original,'unchanged');
   await p.locator('#sumAgain').tap();assert.equal(await p.evaluate(()=>window.__twe.journey.def.id),'jr_river_city');
   console.log('PASS 3D low: full route; camera; autopilot toggle; tablet rotation; isolated save; replay');
  }else console.log('3D unavailable in this runtime; testing playable fallback');
  await p.goto(url+'?fallback=1');await p.locator('#mapFlight').tap();
  await p.locator('#mfGuide').tap();
  await p.waitForFunction(()=>document.getElementById('mfStatus')?.textContent.includes('Checkpoint 2'),{},{timeout:20000});
  await p.locator('#mfReset').tap();
  assert.match(await p.locator('#mfStatus').innerText(),/Checkpoint 1/);
  await p.waitForFunction(async()=>{const reg=await navigator.serviceWorker.getRegistration();return !!reg?.active&&navigator.serviceWorker.controller?.state==='activated';},{},{timeout:90000});
  // Stop the local origin for WebKit when requested; WebKit's emulated offline
  // mode can stop service-worker navigations before the worker sees the request.
  if (process.env.RONIN_STOP_TEST_SERVER) execFileSync('kill',[process.env.RONIN_STOP_TEST_SERVER]);
  else await ctx.setOffline(true);
  await p.reload();await p.locator('#mapFlight').tap();
  // The map comes from a dynamic import even when the worker serves it.
  await p.locator('#mfGuide').waitFor({state:'visible',timeout:10000});
  await p.locator('#mfGuide').tap();
  await p.waitForFunction(()=>document.getElementById('mfStatus')?.textContent.includes('Checkpoint 2'),{},{timeout:20000});
  if(has3D){
   await p.goto(url+'?autostart=1&mode=river&q=low');await p.waitForFunction(()=>window.__twe?.journey,{},{timeout:60000});
   assert.equal(await p.evaluate(()=>window.__twe.animal.species.id),'flyingfox');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS map flight start, guide, reset, tablet layout, warm offline on supported paths, no page errors');
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
