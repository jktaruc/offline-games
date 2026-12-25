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
 // Day four in a disposable v1 game. Preserve earlier rainy-day activities
 // and the original prices, coins, inventory and story flags.
 await p.evaluate('s.day=4;s.parcelDay=4;s.seedDay=4;s.lugaw={day:4,topping:"onion"};add("bamboo",6);s.metLola=true;s.harvested=2;s.time=525;s.weather="rain";player.x=543;player.y=406;save()');
 await p.context().setOffline(true);
 const enter=async()=>{
  await p.goto(url+'?v=workshop');await arrive();
  await check('lowEffects&&air.rain===1&&s.seedDay===4&&s.lugaw.topping==="onion"');
 };
 await enter();
 if(out){
  for(const name of ['work','story'])fs.mkdirSync(out+'/'+name,{recursive:true});
  for(let i=0;i<240;i++){
   if(i)await step(2);
   const png=await p.evaluate(()=>{
    const z=zoom,view=camera;
    camera={x:498,y:278};zoom=4;draw();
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
  if(i===27)await tap(613,377);
  if(i===45){
   await check('conversation?.id==="nestor"&&s.time===533&&s.trust.nestor===1&&$("panelContent").textContent.includes("my knees")');
   await shot('morning');
  }
  if(i===58)await choice('Help at the workbench');
  if(i===78)await choice('Pass the oilcloth');
  if(i===103){
   await check('workshop.shine&&!s.binding');
   await shot('glint');
  }
  if(i===125)await shot('cords');
  if(i===136)await choice('Bind with red cord');
  if(i===167){
   await check('workshop.turns===3&&!s.binding&&s.trust.nestor===1');
   await shot('pull');
  }
  if(i===168)await check('workshop.stage==="done"&&load().binding.cord==="red"&&s.trust.nestor===2');
  if(i===177)await shot('red');
  if(i===187)await choice('Back to the plaza');
  if(i===195)await tap(613,377);
  if(i===205){
   await check('!s.bridge&&s.coins===150&&s.energy===100&&amt("bamboo")===6&&s.trust.nestor===2&&s.time===533&&$("panelContent").textContent.includes("red ties")&&!$("panelContent").textContent.includes("Help at the workbench")');
   await shot('remembered');
  }
  if(i===210)await choice(/Restore bridge/);
  if(i===222)await tap(788,328);
  if(i===269)await shot('bridge');
  await shot('story/'+num(i));
 }
 await check('s.bridge&&s.coins===90&&s.energy===95&&amt("bamboo")===3&&s.trust.nestor===4&&s.time===578&&!uiOpen&&player.x>760');
 await p.evaluate('save()');
 await enter();
 await check('s.binding.cord==="red"&&s.bridge&&s.trust.nestor===4&&player.x>760');
 await shot('offline-bridge');
 await p.keyboard.press('m');await choice(/Mang Nestor · Rain workshop/);await step(220);
 await check('!uiOpen&&!path.length&&gardenTarget()?.id==="nestor"');
 const button=await action(),r=await p.locator('#joystick').boundingBox();
 const stick={id:2,x:r.x+r.width/2+18,y:r.y+r.height/2};
 await touch('touchStart',stick);await touch('touchStart',stick,button);
 await check('joyPointer&&pressedAction?.target?.id==="nestor"');
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768&&!pressedAction&&!joyPointer',null,{polling:25});
 await touch('touchCancel');await step(5);
 await check('!uiOpen&&s.trust.nestor===4');
 await p.tap('#actionBtn');await step(24);
 await check('conversation?.id==="nestor"&&$("panelContent").textContent.includes("red ties")');
 await p.keyboard.press('Escape');
 await p.evaluate('sleep();player.x=568;player.y=392');await arrive();
 await p.tap('#actionBtn');await step(24);
 await check('conversation?.id==="nestor"&&$("panelContent").textContent.includes("held through the night")');
 await shot('clearing');await p.keyboard.press('Escape');
 await p.evaluate('s.day=7;sleep();s.time=1092;save()');await arrive();
 await p.keyboard.press('m');await choice(/Mang Nestor · Rain workshop/);await step(310);
 await check('!uiOpen&&!path.length&&gardenTarget()?.id==="nestor"');
 await p.keyboard.press('e');await step(12);await shot('dusk-line');
 await check('$("panelContent").textContent.includes("dry bench")');
 await choice('Help at the workbench');await choice('Pass the oilcloth');await step(140);
 const blue=await p.getByRole('button',{name:'Bind with blue cord'}).boundingBox();
 await touch('touchStart',{id:4,x:blue.x+25,y:blue.y+20});await touch('touchCancel');await step(150);
 await check('workshop.stage==="choose"&&s.binding.day===4');
 await choice('Bind with blue cord');await step(125);
 await p.keyboard.press('Escape');await step(20);
 await check('!uiOpen&&!workshop&&s.binding.day===4&&s.trust.nestor===6');
 await p.evaluate('player.x=620;player.y=365;resize()');await step(40);
 await check('ctx.globalAlpha===1');await shot('behind');
 await p.evaluate('player.x=568;player.y=392;resize()');
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1024,648],[1366,1024]]){
  await p.setViewportSize({width,height});await arrive();
  await check('gardenTarget()?.id==="nestor"&&document.elementFromPoint((613-camera.x)*zoom,(365-camera.y)*zoom)===cvs');
  await tap(613,365);await step(15);
  await check('conversation?.id==="nestor"&&s.trust.nestor===6');
  await choice('Help at the workbench');await choice('Pass the oilcloth');await step(140);
  await check('getComputedStyle(document.querySelector(".panel")).touchAction==="auto"&&[workshop.blue,workshop.red].every(b=>b.getBoundingClientRect().height>=44&&b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().right<=vw)');
  await shot('choice-'+width+'-'+height);
  await choice('Bind with blue cord');await step(60);
  await check('workshop.blue.disabled&&workshop.red.disabled&&workshop.turns===2');
  if(width===1366){
   await p.setViewportSize({width:1024,height:648});await arrive();await step(120);
   await check('workshop.stage==="done"&&load().binding.day===8&&s.binding.cord==="blue"&&s.trust.nestor===7');
   await shot('blue');
  }
  await p.tap('#closeBtn');
  console.log('PASS rainy workshop, choices and return',width,height);
 }
 await p.context().setOffline(false);await p.reload();await arrive();
 await check('!saveWarning&&s.binding.cord==="blue"&&s.trust.nestor===7&&s.parcelDay===4&&s.seedDay===4&&s.lugaw.topping==="onion"&&s.coins===90&&s.bridge');
 assert.deepEqual(errors,[]);
 console.log('PASS chisel, red and blue cord, knot, cancellation, two contacts, map, evening, clearing, bridge and online and offline saves');
 await p.context().close();
}

const {profile}=require('./tindahan.cjs');
// Measure the production clock separately from the stepped capture. Older
// checkpoints support the identical camera sample but have no workshop UI.
async function profileWorkshop(b){
 await profile(b,561,402);
 const p=await b.newPage({viewport:{width:768,height:1024},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});
 await p.goto(url);
 await p.waitForFunction('elapsed>0');
 if(await p.evaluate('typeof helpNestor==="function"')){
  for(const [width,height] of [[768,1024],[1024,768],[1024,648]]){
   await p.setViewportSize({width,height});
   await p.waitForFunction(([w,h])=>vw===w&&vh===h,[width,height]);
   await p.evaluate(()=>{
    s.day=(s.binding?.day||0)+4;s.weather='rain';s.time=525;s.metLola=true;air.rain=1;
    player.x=568;player.y=392;resize();updateHUD();draw();
   });
   await p.tap('#actionBtn');
   await p.getByRole('button',{name:'Help at the workbench'}).tap({timeout:5000});
   await p.getByRole('button',{name:'Pass the oilcloth'}).tap();
   await p.waitForFunction('workshop?.stage==="choose"');
   await p.evaluate(()=>{
    const paint=paintWorkshop;
    window.landing=null;
    paintWorkshop=p=>{
     paint(p);
     if(p.stage==='done'){
      window.landing=performance.now()-p.start;
      paintWorkshop=paint;
     }
    };
   });
   await p.getByRole('button',{name:'Bind with blue cord'}).tap();
   await p.waitForFunction('window.landing!==null');
   const ms=await p.evaluate('window.landing');
   assert(ms>=2099&&await p.evaluate('lowEffects&&s.binding.cord==="blue"&&load().binding.day===s.day'));
   console.log('Tap to first tied knot (ms)',width,height,ms.toFixed(1));
   await p.tap('#closeBtn');
  }
 }
 await p.context().close();
}

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await (out==='--profile'?profileWorkshop:visit)(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
