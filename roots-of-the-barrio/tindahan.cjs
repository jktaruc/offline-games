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
 // Day four in a disposable v1 game. Preserve Lola's independent activity
 // and the original prices, coins, inventory and story flags.
 await p.evaluate('s.day=4;s.seedDay=4;s.metLola=true;s.harvested=2;s.time=525;s.weather="rain";player.x=550;player.y=312;save()');
 await p.context().setOffline(true);
 const enter=async()=>{
  await p.goto(url+'?v=tindahan');await arrive();
  await check('lowEffects&&air.rain===1&&s.seedDay===4&&s.energy===100');
 };
 await enter();
 if(out){
  for(const name of ['work','story'])fs.mkdirSync(out+'/'+name,{recursive:true});
  for(let i=0;i<480;i++){
   if(i)await step(2);
   const png=await p.evaluate(()=>{
    const z=zoom,view=camera;
    camera={x:416,y:157};zoom=4;draw();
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
  if(i===35)await tap(473,265);
  if(i===55){
   await check('conversation?.id==="cora"&&s.time===533&&s.trust.cora===1');
   await shot('morning');
  }
  if(i===74)await choice(/^Help pack/);
  if(i===98)await choice(/^Hold the bag/);
  if(i===112)await check('parcel.moving&&parcel.ms>milkIn&&parcel.ms<coffeeIn');
  if(i===116)await shot('milk');
  if(i===136)await check('!parcel.moving&&parcel.ms===bagReady&&!s.parcelDay');
  if(i===140)await shot('both');
  if(i===154)await choice(/^Fold and tie/);
  if(i===167)await check('!s.parcelDay&&s.trust.cora===1');
  if(i===168)await check('parcel.done&&load().parcelDay===4&&s.trust.cora===2&&s.coins===150&&s.time===533');
  if(i===179)await shot('tied');
  if(i===190)await choice(/^Back to the stall/);
  if(i===202)await shot('thanks');
  if(i===214)await enter();
  if(i===224)await tap(465,274);
  if(i===236){
   await check('conversation?.id==="cora"&&s.trust.cora===2&&s.time===533&&!$("panelContent").textContent.includes("Help pack")');
   await shot('remembered');
  }
  if(i===248)await choice('Visit sari-sari store');
  if(i===258)await choice(/^Talong seeds/);
  if(i===265)await p.tap('#closeBtn');
  await shot('story/'+num(i));
 }
 await check('s.coins===137&&amt("seed_talong")===1&&s.parcelDay===4&&!uiOpen');
 const button=await action(),r=await p.locator('#joystick').boundingBox();
 const stick={id:2,x:r.x+r.width/2+18,y:r.y+r.height/2};
 await touch('touchStart',stick);await touch('touchStart',stick,button);
 await check('joyPointer&&pressedAction?.target?.id==="cora"');
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768&&!pressedAction&&!joyPointer',null,{polling:25});
 await touch('touchCancel');await step(5);
 await check('!uiOpen&&s.trust.cora===2&&s.coins===137');
 // Keep both routes independent. The counter talks, the door trades.
 await tap(524,276);await step(90);
 await check('uiOpen&&!conversation&&$("panelContent").textContent.includes("Rain will water")');
 await p.keyboard.press('Escape');
 await p.keyboard.press('m');await choice(/Aling Cora · Under/);await step(100);
 await check('gardenTarget()?.id==="cora"&&!uiOpen');
 await tap(509,275);await step(25);
 await check('conversation?.id==="cora"&&s.trust.cora===2');
 await p.keyboard.press('Escape');
 await p.evaluate('sleep();player.x=512;player.y=304');await arrive();
 await p.tap('#actionBtn');await step(24);
 await check('conversation?.id==="cora"&&$("panelContent").textContent.includes("twine")');
 await shot('clearing');
 await p.keyboard.press('Escape');
 await p.evaluate('s.day=7;sleep();player.x=496;player.y=320;s.time=1092;save()');await arrive();
 await p.keyboard.press('e');await choice(/^Help pack/);
 await choice(/^Hold the bag/);await step(150);
 await choice(/^Fold and tie/);await step(52);
 await p.keyboard.press('Escape');await step(80);
 await check('!uiOpen&&!parcel&&s.parcelDay===4&&s.trust.cora===4');
 await p.evaluate('player.x=496;player.y=263;resize()');
 await step(45);await check('ctx.globalAlpha===1');await shot('behind');
 await p.evaluate('player.x=496;player.y=320;resize()');
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1024,648],[1366,1024]]){
  await p.setViewportSize({width,height});await arrive();
  await check('gardenTarget()?.id==="cora"&&document.elementFromPoint((495-camera.x)*zoom,(268-camera.y)*zoom)===cvs');
  await tap(495,268);await step(18);
  await check('conversation?.id==="cora"&&s.trust.cora===4');
  if(width===768)await shot('dusk-line');
  await choice(/^Help pack/);await step(3);
  await check('parcel.action.getBoundingClientRect().height>=44&&parcel.action.scrollWidth<=parcel.action.clientWidth+1&&getComputedStyle(document.querySelector(".panel")).touchAction==="auto"');
  await choice(/^Hold the bag/);await step(149);
  await check('!parcel.moving&&parcel.ms===bagReady&&parcel.action.getBoundingClientRect().height>=44');
  // A touch can leave :hover active after the label changes. Retain contrast.
  await parcelHover(p);
  await shot('order-'+width+'-'+height);
  await p.tap('#closeBtn');
  console.log('PASS stall and native parcel choices',width,height);
 }
 await p.context().setOffline(false);await p.reload();await arrive();
 await check('!saveWarning&&s.trust.cora===4&&s.parcelDay===4&&s.seedDay===4&&s.coins===137&&amt("seed_talong")===1');
 assert.deepEqual(errors,[]);
 console.log('PASS flap, two packets, order, cancellation, two contacts, map, evening, dry return, trade and offline reload');
 await p.context().close();
}
async function parcelHover(p){
 const button=p.getByRole('button',{name:'Fold and tie the bag'});
 await button.hover();
 assert.deepEqual(await button.evaluate(b=>{
  const style=getComputedStyle(b);
  return [style.backgroundColor,style.color];
 }),['rgb(54, 94, 75)','rgb(255, 243, 211)']);
}
// Use --profile alone on an idle host. This intentionally runs the
// production animation clock instead of the deterministic capture clock.
// Each series reports median, p95 and maximum after 30 warm-up frames.
async function profile(b,x=522,y=306){
 const p=await b.newPage({viewport:{width:768,height:1024},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url);await p.waitForFunction('elapsed>0');
 for(const [w,h] of [[768,1024],[1024,768],[1024,648]]){
  await p.setViewportSize({width:w,height:h});
  await p.waitForFunction(([w,h])=>vw===w&&vh===h,[w,h]);
  const data=await p.evaluate(async([x,y])=>{
   s.time=525;s.weather='rain';s.day=4;s.bridge=true;s.metLola=true;s.harvested=2;
   player.x=x;player.y=y;resetBank();air.rain=1;
   resetLola();
   resize();updateHUD();
   const u=update,d=draw,frames=[],gaps=[],logic=[],paint=[],counts=[];
   let updateTime=0,drawTime=0,count=0;
   update=(...args)=>{const t=performance.now();u(...args);updateTime=performance.now()-t};
   draw=()=>{const t=performance.now();count=0;d();drawTime=performance.now()-t};
   const imageDraw=ctx.drawImage;ctx.drawImage=function(...args){count++;return imageDraw.apply(ctx,args)};
   let prev=await new Promise(requestAnimationFrame);
   for(let i=0;i<390;i++){
    const t=await new Promise(requestAnimationFrame);
    if(i>=30){
     frames.push(t-prev);logic.push(updateTime);paint.push(drawTime);counts.push(count);
     if(t-prev>40)gaps.push([i,+(t-prev).toFixed(1),+updateTime.toFixed(1),+drawTime.toFixed(1),+paint[paint.length-2]?.toFixed(1)]);
    }
    prev=t;
   }
   ctx.drawImage=imageDraw;update=u;draw=d;
   const stats=v=>{v.sort((a,b)=>a-b);return [179,341,359].map(i=>+v[i].toFixed(1))};
   return {atlas:atlas.naturalHeight,loadMs:Math.round(performance.getEntriesByType("navigation")[0].loadEventEnd),lowEffects,frames:stats(frames),logic:stats(logic),paint:stats(paint),images:stats(counts),gaps};
  },[x,y]);
  console.log(b.version(),w,h,JSON.stringify(data));
  assert(data.lowEffects);
 }
 assert.deepEqual(errors,[]);
 await p.context().close();
}
module.exports={profile};
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await (out==='--profile'?profile:visit)(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
