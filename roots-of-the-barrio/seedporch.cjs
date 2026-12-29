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
 // The cached day-three save predates seedDay. Wake up in the rain.
 await p.evaluate('s.day=3;s.metLola=true;s.harvested=2;s.bridge=true;s.projects=1;player.x=278;player.y=302;save()');
 await p.context().setOffline(true);
 const rainyMorning=async()=>{
  await p.goto(url+'?v=porch');await arrive();
  await p.tap('#actionBtn');await choice('Sleep until tomorrow');await arrive();
  await check('lowEffects&&s.day===4&&!lolaTravel&&s.plots[0].watered&&s.weather==="rain"');
 };
 await rainyMorning();
 if(out){
  for(const name of ['work','story'])fs.mkdirSync(out+'/'+name,{recursive:true});
  for(let i=0;i<330;i++){
   if(i)await step(2);
   const png=await p.evaluate(()=>{
    const z=zoom,view=camera;
    camera={x:218,y:182};zoom=4;draw();
    const c=document.createElement('canvas');c.width=800;c.height=640;
    c.getContext('2d').drawImage(cvs,0,0);
    camera=view;zoom=z;
    return c.toDataURL();
   });
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
  await p.evaluate('s.day=3;s.weather="sun";save()');
  await rainyMorning();
 }
 for(let i=0;i<270;i++){
  if(i)await step(4);
  if(i===43)await tap(355,269);
  if(i===62){
   await check('conversation?.id==="lola"&&s.time===428&&s.trust.lola===1');
   await shot('rain-dialogue');
  }
  if(i===84)await choice('Sort seeds with Lola');
  if(i===101)await choice(/^Red bowl/);
  if(i===109){
   await check('!seedLesson.moving&&$("seedNote").textContent.includes("blue")');
   await shot('retry');
  }
  if(i===120)await choice(/^Blue bowl/);
  if(i===145)await check('!seedLesson.moving&&!seedLesson.right&&amt("seed_sitaw")===2');
  if(i===163)await choice(/^Red bowl/);
  if(i===180)await check('!s.seedDay&&amt("seed_sitaw")===2');
  if(i===181)await check('seedLesson.done&&load().seedDay===4&&amt("seed_sitaw")===3');
  if(i===190)await shot('reward');
  if(i===202)await choice('Thank Lola');
  if(i===210)await shot('thanks');
  if(i===227){
   await p.goto(url+'?v=sorted');await arrive();
   await check('lolaTravel===porchMs&&amt("seed_sitaw")===3&&s.seedDay===4');
  }
  if(i===238)await p.tap('#actionBtn');
  if(i===250){
   await check('conversation?.id==="lola"&&s.time===428&&s.trust.lola===1&&!$("panelContent").textContent.includes("Sort seeds")');
   await shot('remembered');
  }
  if(i===262)await p.tap('#closeBtn');
  await shot('story/'+num(i));
 }
 const button=await action(),r=await p.locator('#joystick').boundingBox();
 const stick={id:2,x:r.x+r.width/2+18,y:r.y+r.height/2};
 await touch('touchStart',stick);await touch('touchStart',stick,button);
 await check('joyPointer&&pressedAction?.target?.id==="lola"');
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768&&!pressedAction&&!joyPointer',null,{polling:25});
 await touch('touchCancel');await step(5);
 await check('!uiOpen&&s.trust.lola===1&&amt("seed_sitaw")===3');
 // Find her during the walk back and from the original pot. Then
 // exercise the map and cancel the lesson before the final landing.
 await p.evaluate('sleep()');await arrive();await step(45);
 const pos=await p.evaluate('lolaPosition()');
 await tap(pos.x,pos.y-18);await step(80);
 await check('conversation?.id==="lola"&&$("panelContent").textContent.includes("sun")');
 await p.keyboard.press('Escape');await step(160);
 await check('lolaTravel===0&&s.trust.lola===2');
 await tap(397,316);await step(36);await check('conversation?.id==="lola"');
 await p.keyboard.press('Escape');
 await p.evaluate('s.day=7;sleep()');await arrive();await step(150);
 await p.keyboard.press('m');await choice(/Lola Ising · Home porch/);await step(80);
 await check('gardenTarget()?.id==="lola"&&!uiOpen&&s.seedDay===4');
 await p.keyboard.press('e');await choice('Sort seeds with Lola');await choice(/^Blue bowl/);
 await step(90);await choice(/^Red bowl/);await step(68);
 await p.keyboard.press('Escape');await step(75);
 await check('!uiOpen&&!seedLesson&&s.seedDay===4&&amt("seed_sitaw")===3');
 await p.evaluate('player.x=355;player.y=253;s.time=1092;resize();updateHUD()');
 await step(40);await check('ctx.globalAlpha===1');await shot('behind');
 await p.evaluate('player.x=328;player.y=296;resize();updateHUD()');
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1024,648],[1366,1024]]){
  await p.setViewportSize({width,height});await arrive();
  await check('gardenTarget()?.id==="lola"&&document.elementFromPoint((355-camera.x)*zoom,(263-camera.y)*zoom)===cvs');
  await tap(355,263);await step(4);
  await check('conversation?.id==="lola"&&s.trust.lola===3');
  if(width===768)await shot('dusk-line');
  await choice('Sort seeds with Lola');await step(4);
  await check('seedLesson.choices.every(b=>b.getBoundingClientRect().height>=44&&b.scrollWidth<=b.clientWidth+1)');
  await shot('lesson-'+width+'-'+height);
  await choice(/^Blue bowl/);await step(92);
  await check('!seedLesson.right&&!seedLesson.moving');
  await p.tap('#closeBtn');
  console.log('PASS porch, native choices and close',width,height);
 }
 await p.context().setOffline(false);await p.reload();await arrive();
 await check('!saveWarning&&s.trust.lola===3&&s.seedDay===4&&amt("seed_sitaw")===3&&lolaTravel===porchMs');
 assert.deepEqual(errors,[]);
 console.log('PASS porch, walking talk, pot, map, rotation, cancel, retry, two landings and one seed across offline reload');
 await p.context().close();
}
// Use --profile alone on an idle host. This intentionally runs the
// production animation clock instead of the deterministic capture clock.
// Each series reports median, p95 and maximum after 30 warm-up frames.
async function profile(b){
 const p=await b.newPage({viewport:{width:768,height:1024},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(url);await p.waitForFunction('elapsed>0');
 for(const [w,h] of [[768,1024],[1024,768],[1024,648]]){
  await p.setViewportSize({width:w,height:h});
  await p.waitForFunction(([w,h])=>vw===w&&vh===h,[w,h]);
  const data=await p.evaluate(async()=>{
   s.time=525;s.weather='rain';s.day=4;s.bridge=true;s.metLola=true;s.harvested=2;
   player.x=322;player.y=310;resetBank();air.rain=1;
   if(typeof resetLola==='function')resetLola(); // Also profile the previous build.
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
  });
  console.log(b.version(),w,h,JSON.stringify(data));
  assert(data.lowEffects);
 }
 assert.deepEqual(errors,[]);
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await (out==='--profile'?profile:visit)(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
