// Serve the repository on port 8770. Optional folder receives a 30 Hz
// close-up and a 15 Hz offline visit sampled from 60 Hz game updates.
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
 // Start on the first rainy day. All subsequent visits use the cached
 // game, including the new roof and both sides of Jun's walk.
 await p.evaluate('s.day=4;s.weather="rain";s.time=830;s.metLola=true;s.harvested=2;player.x=688;player.y=424;save()');
 await p.context().setOffline(true);
 await p.goto(url+'?v=silong');await arrive();
 await check('lowEffects&&bank.position===0&&gardenTarget()?.id==="jun"&&air.rain===1');
 if(out){
  for(const name of ['work','story'])fs.mkdirSync(out+'/'+name,{recursive:true});
  const initial=await p.evaluate('localStorage.getItem(STORE)');
  for(let i=0;i<330;i++){
   if(i)await step(2);
   if(i===30){await p.tap('#actionBtn');await choice('Fish beside Jun')}
   const png=await p.evaluate(()=>{
    const z=zoom,view=camera;
    camera={x:640,y:340};zoom=4;draw();
    const c=document.createElement('canvas');c.width=800;c.height=640;
    c.getContext('2d').drawImage(cvs,0,0);
    camera=view;zoom=z;
    return c.toDataURL();
   });
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
  // Rewind only this disposable test context for the HUD recording.
  await p.evaluate(value=>localStorage.setItem(STORE,value),initial);
 }
 await p.goto(url+'?v=shelter-map');await arrive();
 const button=await action(),r=await p.locator('#joystick').boundingBox();
 const stick={id:2,x:r.x+r.width/2-18,y:r.y+r.height/2};
 for(let i=0;i<270;i++){
  if(i)await step(4);
  if(i===8)await p.tap('#journalBtn');
  if(i===30)await choice(/^Jun · Fisherman · River shelter/);
  if(i===48){
   await check('!path.length&&gardenTarget()?.id==="jun"&&!uiOpen');
   await p.tap('#actionBtn');
  }
  if(i===57){
   await check('conversation?.id==="jun"&&s.trust.jun===1&&s.time===838&&$("panelContent").textContent.includes("Tuloy ka")');
   await shot('welcome');
  }
  if(i===84)await choice('Fish beside Jun');
  if(i===96){
   await check('residentPose("jun").stage==="walk"&&bank.guide&&selected==="rod"');
   await shot('outbound');
  }
  if(i===114){
   await check('residentPose("jun").pose==="point"&&!work&&!path.length&&gardenTarget()?.id==="fish"');
   await shot('pointing');
  }
  if(i===119)await p.tap('#actionBtn');
  if(i===126)await check('work?.kind==="cast"&&!work.hit');
  if(i===127)await check('readyToReel()&&!$("fishMeter").hidden');
  if(i===133){
   await check('inZone(work.pos)&&residentPose("jun").pose.startsWith("up")');
   await touch('touchStart',stick);await touch('touchStart',stick,button);
   await check('joy.x<0&&pressedAction.cast===work&&inZone(pressedAction.pos)');
   await shot('reel');
  }
  if(i===139){
   await check('!inZone(work.pos)&&inZone(pressedAction.pos)');
   await touch('touchEnd',button);
  }
  if(i===141)await check('!work.hit&&s.energy===100&&!amt("fish")');
  if(i===142){
   await check('work.hit&&s.energy===92&&s.fishCaught===1&&load().inv.fish===1');
   await touch('touchEnd');
  }
  if(i===146)await shot('catch');
  if(i===157)await check('!walkingBank()&&bank.position===0&&!work&&s.time===863');
  if(i===173){
   await p.goto(url+'?v=after-trip');await arrive();
   await check('!walkingBank()&&bank.position===0&&s.weather==="rain"&&s.time===863&&s.energy===92&&s.trust.jun===1&&s.fishCaught===1&&amt("fish")===1');
  }
  if(i===203)await tap(728,406);
  if(i===222)await check('conversation?.id==="jun"&&s.time===863&&s.trust.jun===1');
  if(i===238)await p.tap('#closeBtn');
  await shot('story/'+num(i));
 }
 // Tap a moving person, travel to either basket and rotate with two
 // contacts held. A cancelled Talk must not become a cast or a gift.
 await p.tap('#actionBtn');await choice('Fish beside Jun');await step(75);
 await check('!path.length&&bank.guide&&bank.position>0');
 const pos=await p.evaluate('junPosition()');
 await tap(pos.x,pos.y-18);await step(65);
 await check('conversation?.id==="jun"&&s.trust.jun===1&&s.time===863');
 await p.tap('#closeBtn');await step(280);
 await check('!walkingBank()&&gardenTarget()?.id==="jun"');
 await touch('touchStart',stick);await touch('touchStart',stick,button);
 await check('!!joyPointer&&pressedAction.target.id==="jun"');
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768&&!pressedAction&&!joyPointer',null,{polling:25});
 await touch('touchCancel');await step(10);
 await check('!work&&!uiOpen&&s.trust.jun===1&&s.fishCaught===1&&amt("fish")===1');
 await tap(740,450);await step(100);
 await check('conversation?.id==="jun"');
 await p.keyboard.press('Escape');
 // The roof can cover the farmer only when it fades. A background
 // frame must leave the canvas opacity intact for the next camera.
 await p.evaluate('player.x=695;player.y=391;s.time=1092;resize();updateHUD()');
 await step(40);await check('ctx.globalAlpha===1');await shot('behind');
 await p.evaluate('player.x=688;player.y=424;s.time=830;resize();updateHUD()');
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1024,648],[1366,1024]]){
  await p.setViewportSize({width,height});await arrive();
  const start=await p.evaluate("({time:s.time,pulse})");
  await check('gardenTarget()?.id==="jun"&&document.elementFromPoint((708-camera.x)*zoom,(398-camera.y)*zoom)===cvs');
  await tap(708,398);await step(4);
  await check('conversation?.id==="jun"&&s.trust.jun===1');
  await choice('Fish beside Jun');await step(110);
  await check('!path.length&&!uiOpen&&gardenTarget()?.id==="fish"&&bank.guide');
  await step(180);
  await p.tap('#actionBtn');await step(56);
  // After the first tilapia, a rainy cast is hito. It hesitates 180 ms.
  await check('readyToReel()&&work.species==="hito"&&!inZone(work.pos)');
  await step(16);
  await check('readyToReel()&&inZone(work.pos)&&!bank.guide&&bank.position===0');
  await shot('cast-'+width+'-'+height);
  await p.tap('#lineCancel');await step(8);
  await p.keyboard.press('m');await choice(/^Jun · Fisherman/);await step(100);
  await check('!work&&gardenTarget()?.id==="jun"&&s.energy===92&&amt("fish")===1');
  // Six accumulated seconds on foot advance the village by three minutes.
  const end=await p.evaluate('({time:s.time,pulse})');
  assert.equal(end.time,start.time+(end.pulse<start.pulse?3:0));
  console.log('PASS rainy cast and map',width,height,end.time);
 }
 await p.context().setOffline(false);await p.reload();await arrive();
 await check('!saveWarning&&s.trust.jun===1&&s.fishCaught===1&&amt("fish")===1&&bank.position===0');
 assert.deepEqual(errors,[]);
 console.log('PASS shelter map, two creels, walk, gesture, moving tap, two contacts, one catch, rotation, offline save and return, eight layouts');
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await visit(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
