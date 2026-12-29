/* Integration checks for the two game-specific v2 control adapters.
   Serve the repository root on localhost, like tests/mobile-touch.cjs. */
const A=require('node:assert/strict');
const {chromium}=require(process.env.PW_MODULE||'playwright');
const root=(process.env.RONIN_URL||'http://127.0.0.1:8780')+'/';
const launch=()=>chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function ready(page,url){
 await page.goto(url,{waitUntil:'load',timeout:40000});
 await page.waitForFunction(()=>window.RoninMobileInput&&!document.querySelector('#start').disabled);
}
const point=(r,id)=>({x:r.x+r.width/2,y:r.y+r.height/2,id});
async function drive(b,w,h){
 const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
 try{
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await ready(p,root+'jeepney-city-ubelt/?map&touch');await p.locator('#start').tap();await p.locator('#pause').tap();
  await p.locator('#p-steer-mode').selectOption('wheel');await p.locator('#p-sensitivity').fill('65');
  await p.locator('.ronin-input-settings summary').tap();
  await p.locator('select[name=hand]').selectOption('right');
  await p.locator('select[name=size]').selectOption('large');
  await p.locator('#p-resume').tap();
  const wheel=p.locator('#virtual-wheel'),gas=p.locator('[data-key=gas]');
  const W=await wheel.boundingBox(),G=await gas.boundingBox();
  A.ok(W.x>G.x,'optional mirrored layout');A.ok(W.x>=0&&W.x+W.width<=w&&G.x>0&&G.x+G.width<=w);
  const cdp=await ctx.newCDPSession(p),touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const base=point(W,1),g=point(G,2);
  await touch('touchStart',[g]);await touch('touchStart',[g,base]);await touch('touchMove',[g,{...base,x:base.x-W.width*.5}]);
  A.match(await gas.getAttribute('class'),/\bon\b/);A.match(await wheel.getAttribute('style'),/-112deg/);
  await p.evaluate(()=>window.dispatchEvent(new Event('orientationchange')));await touch('touchCancel',[]);
  A.doesNotMatch(await gas.getAttribute('class'),/\bon\b/);A.match(await wheel.getAttribute('style'),/0deg/);
  await p.reload({waitUntil:'load'});await p.waitForFunction(()=>document.body.dataset.roninSteerSide==='right'&&document.body.dataset.roninControlSize==='large');
  A.deepEqual(errors,[]);
  console.log('University Belt: mirrored, full-lock 65%, gas + wheel, rotate clear, persists',w,h);
 }finally{await ctx.close();}
}
async function skyfold(b,w,h){
 const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
 try{
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(root+'skyfold/?touch&q=low',{waitUntil:'domcontentloaded',timeout:45000});
  await p.waitForFunction(()=>!!window.G?.IN?.touch,{},{timeout:40000});
  // This app already exposes G.start() for automated gameplay QA.
  await p.evaluate(()=>G.start());
  await p.waitForFunction(()=>!document.querySelector('#touch').hidden);
  if(await p.locator("#rot-ok").isVisible())await p.locator("#rot-ok").tap();
  const attack=p.locator('#tatk');const rect=await attack.boundingBox();
  const a=point(rect,2),g={id:1,x:w*.18,y:h*.76};
  const session=await ctx.newCDPSession(p),touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touch('touchStart',[g]);await touch('touchMove',[{...g,x:g.x+30}]);await touch('touchStart',[{...g,x:g.x+30},a]);
  await p.waitForFunction(()=>G.IN.touch.ax>.25&&G.IN.touch.atkHeld);
  await p.evaluate(()=>window.dispatchEvent(new Event('orientationchange')));await touch('touchCancel',[]);
  await p.waitForFunction(()=>!G.IN.touch.stick&&G.IN.touch.ax===0&&!G.IN.touch.atkHeld);
  // Existing pause entry point; use it to exercise the real input settings.
  await p.evaluate(()=>G.pause());
  const pause=p.locator('#pause');await pause.waitFor({state:'visible'});
  await pause.locator('.ronin-input-settings summary').tap();
  await pause.locator('[name=stick]').selectOption('fixed');
  await pause.locator('[name=sensitivity]').fill('1.4');
  await pause.locator('[name=camera]').fill('0.95');
  await p.locator('#resume').tap();
  const remembered=await p.evaluate(()=>RoninMobileInput.preferences('skyfold').get());
  A.equal(remembered.stick,'fixed');A.equal(remembered.sensitivity,1.4);A.equal(remembered.camera,.95);
  await p.reload({waitUntil:'load'});
  await p.waitForFunction(()=>!!window.G?.IN?.touch);
  A.equal(await p.evaluate(()=>RoninMobileInput.preferences('skyfold').get().stick),'fixed');
  A.deepEqual(errors,[]);
  console.log('Skyfold: move + attack, cancel on rotation, fixed-stick preference saved',w,h);
 }finally{await ctx.close();}
}
(async()=>{const b=await launch();try{
 for(const [w,h] of [[390,820],[852,393]]){await drive(b,w,h);}
 for(const [w,h] of [[390,820],[852,393]]){await skyfold(b,w,h);}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
