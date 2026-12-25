// Serve the repository on port 8770. Chromium touch emulation at 2x DPR.
// The optional output folder receives CSS-size PNGs. Real Safari still needs QA.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2];
async function tablet(browser,mini){
 const p=await browser.newPage({viewport:mini?{width:768,height:1024}:{width:1024,height:1366},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  // Keep the old Safari code path under test, including v1 inventory reads.
  delete Object.hasOwn;
  window.requestAnimationFrame=()=>0;
 });
 if(mini){
  // Simulate CSS ignored by early Safari 15. The game and service worker
  // are served normally, and offline reload uses the original cached sheet.
  await p.route('**/style.css',async route=>{
   const css=fs.readFileSync(__dirname+'/style.css','utf8')
    .replace(/(?:max-)?height:\d+dvh;?/g,'')
    .replace(/[^{}]*:has\([^{}]+\)\{[^{}]*\}/g,'');
   await route.fulfill({contentType:'text/css',body:css});
  });
 }
 const client=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
 const check=async expr=>assert(await p.evaluate(expr),JSON.stringify(p.viewportSize())+' '+expr);
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'.png',scale:'css',animations:'disabled'})};
 const step=ms=>p.evaluate(ms=>{elapsed+=ms/1000;update(ms/1000);draw()},ms);
 const pos=async(sel,id,shift=0)=>{
  const r=await p.locator(sel).boundingBox();
  return {id,x:r.x+r.width/2+shift,y:r.y+r.height/2};
 };
 const layout=async(width,height)=>{
  await p.setViewportSize({width,height});
  await p.waitForFunction(([w,h])=>vw===w&&vh===h,[width,height],{polling:20,timeout:2500});
  await step(0);
  await check('zoom*H>=vh-.01&&zoom*W>=vw-.01&&devicePixelRatio===2&&typeof Object.hasOwn==="undefined"');
  await check(`(()=>{
   const rect=q=>document.querySelector(q).getBoundingClientRect();
   const overlap=(a,b)=>a.width&&b.width&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
   if(uiOpen){const c=rect("#closeBtn");return c.top>=0&&c.bottom<=innerHeight&&document.elementFromPoint(c.x+20,c.y+20)===$("closeBtn");}
   if(overlap(rect('.area'),rect('.status'))||overlap(rect('#tools'),rect('#joystick')))return false;
   const big=vw>=744&&vh>=560;
   const compact=vw<900||vh<800;
   const buttons=[...document.querySelectorAll('.tool,#actionBtn,#joystick,#inventoryBtn,#journalBtn,#menuBtn,#questFold')];
   return (!big||zoom===2&&rect('#joystick').width===(compact?106:120)&&rect('#actionBtn').width===(compact?84:96))
    &&buttons.every(b=>{
     const r=b.getBoundingClientRect();
     return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&
      (!big||r.width>=44&&r.height>=44)&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
  })()`);
 };
 await p.goto(url);
 await p.waitForFunction('navigator.serviceWorker.controller',null,{polling:25,timeout:5000});
 await check('!/user-scalable|maximum-scale/.test(document.querySelector("meta[name=viewport]").content)');
 await p.evaluate('neighbours.lola=neighbours.cora=2167');
 const portrait=mini?[768,1024]:[1024,1366];
 const landscape=mini?[1024,768]:[1366,1024];
 if(mini){
  await check('lowEffects && $("game").classList.contains("low-effects")');
  const rules=await p.evaluate(()=>{
   const sheet=Array.from(document.styleSheets).find(s=>s.href?.endsWith('/style.css'));
   return Array.from(sheet.cssRules,r=>r.cssText).join(' ');
  });
  assert(!rules.includes('dvh')&&!rules.includes(':has('));
  for(const size of [[768,900],[1024,648],[1024,576],[1024,768],[768,1024]]){
   await layout(...size);
   await check(`plots.every(p=>document.elementFromPoint((p.x-camera.x)*zoom,(p.y-camera.y)*zoom)===cvs)`);
   await shot('mini4-'+size.join('x'));
  }
 }else{
  await layout(...portrait);await shot('ipad-air-portrait');
 }
 // Begin a Talk press with movement held. Changing width must only cancel.
 await p.evaluate('player.x=350;player.y=332;resize();update(0);draw()');
 let stick=await pos('#joystick',1,14),action=await pos('#actionBtn',2);
 await touch('touchStart',stick);await touch('touchStart',stick,action);
 await check('joy.x>0&&pressedAction.target.id==="lola"');
 await layout(...landscape);
 await touch('touchCancel');
 await check('!uiOpen&&!joyPointer&&!pressedAction&&!s.metLola&&!s.trust.lola');
 await p.tap('#actionBtn');await step(650);
 await check('uiOpen&&conversation.pose==="dear"&&s.metLola&&s.trust.lola===1');
 await layout(...(mini?portrait:[1032,1376]));await shot(mini?'mini4-lola':'ipad-pro-portrait');
 await check('getComputedStyle(document.querySelector(".panel")).touchAction==="auto"');
 await p.tap('#closeBtn');
 await p.evaluate('player.x=512;player.y=304;neighbours.cora=2167;resize();update(0);draw()');
 await layout(...(mini?[1024,648]:[1376,1032]));await shot(mini?'mini4-store':'ipad-pro-landscape');
 stick=await pos('#joystick',1,14);action=await pos('#actionBtn',2);
 await touch('touchStart',stick);await touch('touchStart',stick,action);await step(25);
 await check('player.walk&&pressedAction.target.id==="cora"');
 await touch('touchEnd',action);await touch('touchEnd');await step(650);
 await check('uiOpen&&!joyPointer&&!pressedAction&&conversation.pose==="wink"');
 await shot(mini?'mini4-cora':'ipad-cora');
 await p.getByRole('button',{name:'Visit sari-sari store'}).tap();
 await p.getByRole('button',{name:/Talong seeds/}).tap();
 await p.tap('#closeBtn');
 await p.evaluate('player.x=224;player.y=385;resize();update(0);draw()');
 await p.tap('#actionBtn');await step(214);await check('!s.harvested');
 await step(1);await check('s.harvested===1&&s.carried==="pechay"&&amt("pechay")===1');
 await step(500);
 if(!mini)for(const size of [[1024,1250],[1194,834],[900,700],[834,1194],[694,1024],[678,1024],[507,1366],[375,1376]]){
  await layout(...size);
  if(size[0]===507)await shot('ipad-split');
 }
 await layout(...portrait);
 await p.keyboard.press('i');
 await check('uiOpen&&document.querySelector(".item-grid")!==null');
 await p.keyboard.press('Escape');
 await p.evaluate('player.x=736;player.y=488;resize();update(0);draw()');
 await p.tap('[data-tool=rod]');await p.tap('#actionBtn');await step(940);
 await check('readyToReel()&&inZone(work.pos)&&$("fishMeter").getBoundingClientRect().bottom<$("tools").getBoundingClientRect().top');
 await shot(mini?'mini4-fishing':'ipad-fishing');
 await p.tap('#actionBtn');await step(190);await check('s.fishCaught===1');
 if(mini){
  await p.tap('#menuBtn');
  const saved=await p.evaluate('localStorage.getItem(STORE)');
  await p.getByRole('button',{name:'Low effects · On'}).tap();
  await check('!lowEffects && localStorage.getItem(EFFECTS)==="standard"');
  assert.equal(await p.evaluate('localStorage.getItem(STORE)'),saved);
  await p.tap('#closeBtn');
 }
 await p.context().setOffline(true);await p.goto(url+'?v=tablet');await step(100);
 await check('s.metLola&&s.trust.cora===1&&s.coins===137&&amt("seed_talong")===1&&s.harvested===1&&s.carried==="fish"&&amt("fish")===1&&!saveWarning');
 if(mini)await check('!lowEffects && !$("game").classList.contains("low-effects")');
 assert.deepEqual(errors,[]);
 await p.context().close();
 console.log('PASS',mini?'mini 4 with early Safari 15 fallbacks':'13-inch Air and Pro + split layouts', 'two thumbs, rotation, trade, harvest, keyboard, fishing and offline v1 save');
}
async function measure(browser,mini){
 // A resized Pro still has the Pro screen at boot. Start the mini separately
 // so this samples its actual default preset and measures a fresh navigation.
 const sizes=mini?[[768,1024],[1024,768],[1024,648]]:[[1032,1376],[1376,1032]];
 const p=await browser.newPage({viewport:{width:sizes[0][0],height:sizes[0][1]},deviceScaleFactor:2,hasTouch:true,isMobile:true});
 const client=await p.context().newCDPSession(p);
 if(!mini)await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:24,left:0,right:0,bottom:34}});
 await p.goto(url);
 await p.waitForFunction('elapsed>0');
 await p.evaluate('player.x=430;player.y=326;resize()');
 if(mini)assert(await p.evaluate('lowEffects'));
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});
  await p.waitForFunction(([w,h])=>vw===w&&vh===h,[width,height]);
  const stats=await p.evaluate(async()=>{
   const r=sel=>document.querySelector(sel).getBoundingClientRect();
   const top=r('#menuBtn').top;
   const gap=innerHeight-Math.max(r('#joystick').bottom,r('#actionBtn').bottom);
   const t=[];
   for(let i=0;i<241;i++)t.push(await new Promise(requestAnimationFrame));
   const dt=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b);
   return {top,gap,lowEffects,median:dt[119],p95:dt[227],load:performance.getEntriesByType('navigation')[0].loadEventEnd};
  });
  assert(mini?stats.top>=0&&stats.gap>=18:stats.top>=24&&stats.gap>=34);
  console.log('240 frame intervals, simulated insets, DPR 2',width,height,stats);
 }
 await p.context().close();
}
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await tablet(browser,true);await tablet(browser,false);await measure(browser,true);await measure(browser,false)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
