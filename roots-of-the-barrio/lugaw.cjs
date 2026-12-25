// Serve the repository on port 8770. Optional output records the real
// canvas at 30 Hz and touch visit at 15 Hz, sampled from 60 Hz updates.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2],num=i=>String(i).padStart(3,'0');
async function visit(b){
 const errors=[];
 const p=await b.newPage({viewport:{width:1024,height:648},hasTouch:true,isMobile:true,deviceScaleFactor:2});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{delete Object.hasOwn;window.requestAnimationFrame=()=>0});
 await p.goto(url);
 await p.waitForFunction('navigator.serviceWorker.controller',null,{polling:30,timeout:8000});
 const check=async expr=>assert(await p.evaluate(expr),expr);
 const step=n=>p.evaluate(n=>{
  for(let i=0;i<n;i++){elapsed+=1/60;update(1/60)}
  draw();
 },n);
 const tap=async(x,y)=>p.touchscreen.tap(...await p.evaluate(([x,y])=>[(x-camera.x)*zoom,(y-camera.y)*zoom],[x,y]));
 const choice=name=>p.getByRole('button',{name}).tap({timeout:4500});
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const action=async()=>{
  const r=await p.locator('#actionBtn').boundingBox();
  return {id:3,x:r.x+r.width/2,y:r.y+r.height/2};
 };
 const shot=async file=>{if(out)await p.screenshot({path:out+'/'+file+'.png',scale:'css',animations:'disabled'})};
 const arrive=()=>p.evaluate(()=>{
  clearTimeout(toastTimer);$('toast').classList.remove('show');
  resize();updateHUD();update(0);draw();
 });
 // Day four in a disposable v1 game. Preserve both earlier wet-day gifts
 // and the original prices, coins, inventory and story flags.
 await p.evaluate('s.day=4;s.parcelDay=4;s.seedDay=4;s.metLola=true;s.harvested=2;s.time=525;s.weather="rain";player.x=647;player.y=312;save()');
 await p.context().setOffline(true);
 const enter=async()=>{
  await p.goto(url+'?v=lugaw');await arrive();
  await check('lowEffects&&air.rain===1&&s.seedDay===4&&s.energy===100');
 };
 await enter();
 if(out){
  for(const name of ['work','story'])fs.mkdirSync(out+'/'+name,{recursive:true});
  for(let i=0;i<240;i++){
   if(i)await step(2);
   const png=await p.evaluate(()=>{
    const z=zoom,view=camera;
    camera={x:578,y:153};zoom=4;draw();
    const c=document.createElement('canvas');c.width=800;c.height=640;
    c.getContext('2d').drawImage(cvs,0,0);
    camera=view;zoom=z;
    return c.toDataURL();
   });
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
  await enter();
 }
 for(let i=0;i<270;i++){
  if(i)await step(4);
  if(i===38)await tap(707,274);
  if(i===55){
   await check('conversation?.id==="lila"&&s.time===533&&s.trust.lila===1');
   await shot('morning');
  }
  if(i===83)await choice('Season the lugaw');
  if(i===96)await shot('toppings');
  if(i===112)await choice('Spring onions');
  if(i===127){
   await check('lugaw.pose==="pour"&&!s.lugaw');
   await shot('pour');
  }
  if(i===143){
   await check('lugaw.pose==="rice_dust"&&!s.lugaw&&s.trust.lila===1');
   await shot('falling');
  }
  if(i===144)await check('lugaw.done&&load().lugaw.topping==="onion"&&s.trust.lila===2');
  if(i===158)await shot('onions');
  if(i===177)await choice('Back to the carinderia');
  if(i===212)await enter();
  if(i===222)await tap(690,268);
  if(i===240){
   await check('conversation?.id==="lila"&&s.trust.lila===2&&s.time===533&&$("panelContent").textContent.includes("green rings")&&!$("panelContent").textContent.includes("Season the lugaw")');
   await shot('remembered');
  }
  if(i===259)await p.tap('#closeBtn');
  await shot('story/'+num(i));
 }
 await check('todayGarnish()==="onion"&&s.parcelDay===4&&s.coins===150&&s.energy===100&&!uiOpen');
 const button=await action(),r=await p.locator('#joystick').boundingBox();
 const stick={id:2,x:r.x+r.width/2+18,y:r.y+r.height/2};
 await touch('touchStart',stick);await touch('touchStart',stick,button);
 await check('joyPointer&&pressedAction?.target?.id==="lila"');
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768&&!pressedAction&&!joyPointer',null,{polling:25});
 await touch('touchCancel');await step(5);
 await check('!uiOpen&&s.trust.lila===2');
 // The door still opens the regular recipe even when the pot is serving rice.
 await tap(659,276);await step(90);
 await check('kitchen?.context&&kitchen.cook.disabled&&!conversation');
 await p.keyboard.press('Escape');
 await p.evaluate('sleep();player.x=680;player.y=312');await arrive();
 await p.tap('#actionBtn');await step(24);
 await check('conversation?.id==="lila"&&$("panelContent").textContent.includes("onion roots")');
 await shot('clearing');await p.keyboard.press('Escape');
 await p.evaluate('s.day=7;sleep();s.time=1092;save()');await arrive();
 await p.keyboard.press('m');await choice(/Ate Lila · Lugaw pot/);await step(310);
 await check('!uiOpen&&!path.length&&gardenTarget()?.id==="lila"');
 await p.keyboard.press('e');await step(12);await shot('dusk-line');
 await check('$("panelContent").textContent.includes("tricycle")');
 await choice('Season the lugaw');
 const garlic=await p.getByRole('button',{name:'Toasted garlic'}).boundingBox();
 await touch('touchStart',{id:4,x:garlic.x+25,y:garlic.y+20});await touch('touchCancel');await step(150);
 await check('!lugaw.kind&&s.lugaw.day===4');
 await choice('Toasted garlic');await step(125);
 await p.keyboard.press('Escape');await step(20);
 await check('!uiOpen&&!lugaw&&s.lugaw.day===4&&s.trust.lila===4');
 await p.evaluate('player.x=688;player.y=268;resize()');await step(40);
 await check('ctx.globalAlpha===1');await shot('behind');
 await p.evaluate('player.x=680;player.y=312;resize()');
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1024,648],[1366,1024]]){
  await p.setViewportSize({width,height});await arrive();
  await check('gardenTarget()?.id==="lila"&&document.elementFromPoint((707-camera.x)*zoom,(273-camera.y)*zoom)===cvs');
  await tap(707,273);await step(15);
  await check('conversation?.id==="lila"&&s.trust.lila===4');
  await choice('Season the lugaw');await step(8);
  await check('getComputedStyle(document.querySelector(".panel")).touchAction==="auto"&&[lugaw.garlic,lugaw.onion].every(b=>b.getBoundingClientRect().height>=44&&b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().right<=vw)');
  await shot('choice-'+width+'-'+height);
  await choice('Toasted garlic');await step(60);
  await check('lugaw.garlic.disabled&&lugaw.onion.disabled&&lugaw.pose==="pour"');
  if(width===1366){
   await p.setViewportSize({width:1024,height:648});await arrive();await step(120);
   await check('lugaw.done&&load().lugaw.day===8&&todayGarnish()==="garlic"&&s.trust.lila===5');
   await shot('garlic');
  }
  await p.tap('#closeBtn');
  console.log('PASS rainy cook, choices and return',width,height);
 }
 await p.context().setOffline(false);await p.reload();await arrive();
 await check('!saveWarning&&todayGarnish()==="garlic"&&s.trust.lila===5&&s.parcelDay===4&&s.seedDay===4&&s.coins===150');
 assert.deepEqual(errors,[]);
 console.log('PASS lid, pour, onions, garlic, cancellation, two contacts, map, evening, clearing, doorway, online and offline saves');
 await p.context().close();
}

const {profile}=require('./tindahan.cjs');
// Measure the production clock separately from the stepped capture. Older
// checkpoints support the identical camera sample but have no topping UI.
async function profileKitchen(b){
 await profile(b,658,321);
 const p=await b.newPage({viewport:{width:768,height:1024},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});
 await p.goto(url);
 await p.waitForFunction('elapsed>0');
 if(await p.evaluate('typeof chooseGarnish==="function"')){
  for(const [width,height] of [[768,1024],[1024,768],[1024,648]]){
   await p.setViewportSize({width,height});
   await p.waitForFunction(([w,h])=>vw===w&&vh===h,[width,height]);
   await p.evaluate(()=>{
    s.day=(s.lugaw?.day||0)+4;s.weather='rain';s.time=525;s.metLola=true;air.rain=1;
    player.x=680;player.y=312;resize();updateHUD();draw();
   });
   await p.tap('#actionBtn');
   await p.getByRole('button',{name:'Season the lugaw'}).tap({timeout:5000});
   await p.evaluate(()=>{
    const paint=paintLugaw;
    window.landing=null;
    paintLugaw=p=>{
     paint(p);
     if(p.done){
      window.landing=performance.now()-p.start;
      paintLugaw=paint;
     }
    };
   });
   await p.getByRole('button',{name:'Spring onions'}).tap();
   await p.waitForFunction('window.landing!==null');
   const ms=await p.evaluate('window.landing');
   assert(ms>=2089&&await p.evaluate('lowEffects&&todayGarnish()==="onion"&&load().lugaw.day===s.day'));
   console.log('Tap to first garnished frame (ms)',width,height,ms.toFixed(1));
   await p.tap('#closeBtn');
  }
 }
 await p.context().close();
}

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await (out==='--profile'?profileKitchen:visit)(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
