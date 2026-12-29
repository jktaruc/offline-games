// Serve the repository on localhost:8770. Use --baseline on the previous bundle.
// Real Chromium touch contacts, CSS pixels at DPR 2. No device FPS inference.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const baseline=process.argv.includes('--baseline');
const out=process.argv.slice(2).find(arg=>arg!=='--baseline');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
async function run(browser){
 const ctx=await browser.newContext({hasTouch:true,isMobile:true,deviceScaleFactor:2,viewport:{width:1024,height:768}});
 const errors=[];
 ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
 await ctx.addInitScript(()=>{
  // Storage reads can still work when the browser subsequently refuses writes.
  const write=Storage.prototype.setItem;
  window.writes=0;
  Storage.prototype.setItem=function(key,value){
   if(key==='ronin-roots-barrio-save-v1'){
    if(window.full)throw new DOMException('Full','QuotaExceededError');
    window.writes++;
   }
   return write.call(this,key,value);
  };
 });
 const p=await ctx.newPage();
 const shot=async(name,page=p)=>{
  if(out){
   fs.mkdirSync(out,{recursive:true});
   await page.screenshot({path:out+'/'+name+'.png',scale:'css'});
  }
 };
 const ready=page=>page.waitForFunction('navigator.serviceWorker.controller&&elapsed>0&&lowEffects');
 await p.goto(url);await ready(p);
 const metrics=await p.evaluate(async()=>{
  const routeTimes=[];
  s.bridge=true;
  for(let i=0;i<40;i++){
   const t=performance.now(),route=findPath(specials[2]);
   if(!route)throw Error('No route to the balete');
   routeTimes.push(performance.now()-t);
  }
  s.bridge=false;
  const frame=()=>new Promise(requestAnimationFrame);
  const original=draw;
  let paints=0;
  draw=()=>{paints++;original()};
  menu();await frame();await frame();paints=0;
  for(let i=0;i<90;i++)await frame();
  draw=original;closePanel();
  const before=writes;
  for(let i=0;i<4;i++)window.dispatchEvent(new Event('blur'));
  const warm=routeTimes.slice(1).sort((a,b)=>a-b);
  return {coldRouteMs:+routeTimes[0].toFixed(2),warmRouteMedianMs:+warm[19].toFixed(2),
   warmRouteP95Ms:+warm[37].toFixed(2),menuPaints:paints,idleWrites:writes-before};
 });
 console.log(browser.version(),JSON.stringify(metrics));
 await ctx.setOffline(true);
 const cdp=await ctx.newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const point=async(selector,id,dx=0)=>{
  const r=await p.locator(selector).boundingBox();
  return {id,x:r.x+r.width/2+dx,y:r.y+r.height/2};
 };
 await p.evaluate('player.x=350;player.y=332;resize();update(0)');
 const stick=await point('#joystick',1,14),act=await point('#actionBtn',2);
 await touch('touchStart',stick);await touch('touchStart',stick,act);
 assert(await p.evaluate('joyPointer!==null&&pressedAction?.target?.id==="lola"'));
 await p.setViewportSize({width:1024,height:648});
 await p.waitForFunction('vh===648');
 const held=await p.evaluate('!!(joyPointer!==null||pressedAction||joy.x||joy.y)');
 console.log('Contacts still held after height-only resize:',held);
 await touch('touchCancel');
 assert(await p.evaluate('!uiOpen&&!s.metLola&&!joyPointer&&!pressedAction'));
 await p.evaluate('player.x=224;player.y=385;resize();update(0);save()');
 const older=await ctx.newPage();
 await older.goto(url+'?v=other');await ready(older);
 await p.bringToFront();await p.tap('#actionBtn');
 await p.waitForFunction('s.harvested===1&&!work');
 const saved=await p.evaluate('localStorage.getItem(STORE)');
 assert.equal(JSON.parse(saved).inv.pechay,1);
 await shot('harvest');
 // A second, older tab is suspended after the first tab saved a harvest.
 await older.evaluate('window.dispatchEvent(new Event("pagehide"))');
 const kept=await p.evaluate('localStorage.getItem(STORE)')===saved;
 console.log('Newer offline harvest survived pagehide in the older tab:',kept);
 if(!baseline){
  assert.equal(held,false);
  assert(kept);
  assert.equal(metrics.menuPaints,0);
  assert.equal(metrics.idleWrites,0);
  assert(await older.evaluate('!save()&&!!saveWarning'));
  await older.bringToFront();
  await older.tap('#menuBtn');await shot('conflict',older);
  const navigation=older.waitForNavigation();
  await older.getByRole('button',{name:'Open latest save'}).tap();
  await navigation;await ready(older);
  assert(await older.evaluate('s.harvested===1&&amt("pechay")===1&&!saveWarning'));
 }
 await older.close();
 if(!baseline){
  await p.bringToFront();
  await p.setViewportSize({width:768,height:1024});
  await p.waitForFunction('vw===768');
  await p.evaluate('window.full=true');
  await p.tap('[data-tool=water]');
  assert(await p.evaluate('saveWarning===writeError'));
  assert.equal(await p.evaluate('localStorage.getItem(STORE)'),saved);
  await p.tap('#menuBtn');
  await p.getByRole('button',{name:'Save progress'}).tap();
  assert(await p.evaluate('uiOpen&&saveWarning===writeError&&selected==="water"'));
  await shot('paused');
  await p.evaluate('window.full=false');
  await p.getByRole('button',{name:'Save progress'}).tap();
  assert(await p.evaluate('!saveWarning&&load().tool==="water"'));
  await p.goto(url+'?v=retry');await ready(p);
  assert(await p.evaluate('selected==="water"&&s.harvested===1&&s.energy===97&&amt("pechay")===1'));
  await shot('resumed');
  // Simulate a suspended document resuming before a storage event is delivered.
  const changed=await p.evaluate(`(()=>{
   const newer=JSON.stringify({...s,coins:s.coins+22});
   localStorage.setItem(STORE,newer);
   window.dispatchEvent(new Event('pagehide'));
   return saveWarning!==''&&!save()&&localStorage.getItem(STORE)===newer;
  })()`);
  assert(changed);
  console.log('PASS offline tab conflict, manual recovery, full storage retry, portrait reopen and delayed storage event');
 }
 assert.deepEqual(errors,[]);
 await ctx.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
