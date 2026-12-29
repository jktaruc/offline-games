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
 const shot=async file=>{if(out)await p.screenshot({path:out+'/'+file+'.png',scale:'css',animations:'disabled'})};
 if(out){
  fs.mkdirSync(out+'/work',{recursive:true});fs.mkdirSync(out+'/story',{recursive:true});
  await p.evaluate('camera={x:522,y:494};zoom=8');
  for(let i=0;i<240;i++){
   const png=await p.evaluate(i=>{
    neighbours.tomas=i*1000/30;elapsed=i/30;draw();
    const c=document.createElement('canvas');c.width=688;c.height=536;
    c.getContext('2d').drawImage(cvs,0,0);
    return c.toDataURL();
   },i);
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
 }
 // Stage an established village just before dusk. All three donations
 // and the trip to the captain below use native touch, offline.
 await p.evaluate('player.x=509;player.y=579;s.time=1045;s.metLola=true;s.harvested=2;s.bridge=true;s.projects=1;add("bamboo",3);s.carried="bamboo";save()');
 await p.context().setOffline(true);
 await p.goto(url+'?v=parol');
 await p.evaluate('clearTimeout(toastTimer);$("toast").classList.remove("show");resize();update(0);draw()');
 await check('lowEffects&&!s.donations&&!s.trust.tomas&&amt("bamboo")===3');
 let paused;
 for(let i=0;i<210;i++){
  if(i)await step(4);
  if(i===10)await tap(582,542);
  if(i===11)await check('pending?.id==="tomas"&&path.length>0');
  if(i===21){
   await check('conversation?.id==="tomas"&&s.trust.tomas===1&&s.time===1053');
   paused=await p.evaluate('neighbours.tomas');
   await shot('greeting');
  }
  if(i===40)await choice(/^Community projects/);
  if(i===50)await shot('start');
  for(const [n,at] of [56,88,120].entries()){
   if(i===at){
    await choice(/^Donate 1/);
    if(!n){
     const r=await p.locator('#parolActions .primary:visible').boundingBox();
     await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    }
   }
   if(i===at+11){
    assert.equal(await p.evaluate('neighbours.tomas'),paused);
    await check('porch.pose==="loop"&&!porch.job.tied&&porch.give.disabled');
    assert.equal(await p.evaluate('s.donations'),n);
   }
   if(i===at+12){
    await check('porch.pose==="knot"&&porch.job.tied');
    assert.equal(await p.evaluate('s.donations'),n+1);
    assert.equal(await p.evaluate('load().donations'),n+1);
    assert.equal(await p.evaluate('amt("bamboo")'),2-n);
    assert.equal(await p.evaluate('s.time'),1063+10*n);
    assert.equal(await p.evaluate('s.projects'),n===2?2:1);
    await shot('knot-'+(n+1));
   }
  }
  if(i===155){
   await check('porch.pose==="show"&&porch.frame===4&&!s.carried&&s.bridge&&s.projects===2');
   await shot('lift');
  }
  if(i===175){
   await check('porch.give.disabled&&!porch.job&&s.energy===100&&s.coins===150');
   await p.tap('#closeBtn');
  }
  if(i===180)await shot('thanks');
  if(i===204)await shot('lit');
  await shot('story/'+num(i));
 }
 await p.goto(url+'?v=lit');await step(10);
 await check('!uiOpen&&!work&&s.bridge&&s.time===1083&&s.projects===2&&s.donations===3&&!amt("bamboo")&&s.trust.tomas===1');
 await p.tap('#actionBtn');
 await check('conversation?.id==="tomas"&&$("panelContent").textContent.includes("count lanterns")');
 await choice(/^Community projects/);
 await check('porch.frame===4&&porch.give.disabled&&porch.walk.hidden');
 await p.keyboard.press('Escape');await step(2);
 for(const [w,h] of [[768,1024],[390,844],[320,568],[844,390],[1024,768],[1024,648]]){
  await p.setViewportSize({width:w,height:h});
  await p.evaluate('resize();update(0);draw()');
  await check('[[556,530],[582,542]].every(([x,y])=>document.elementFromPoint((x-camera.x)*zoom,(y-camera.y)*zoom)===cvs)');
  if(w>=768&&h>=560)await check('(444-camera.y)*zoom-28>$("area").getBoundingClientRect().bottom');
  await shot('hall-'+w+'-'+h);
  await tap(556,530);await step(16);
  await choice(/^Community projects/);await step(2);
  await check('!!porch&&$("parolArt").closest(".panel").scrollWidth<=$("parolArt").closest(".panel").clientWidth');
  if(h>=560)await check('porch.give.getBoundingClientRect().bottom<=vh&&porch.give.offsetHeight>=44');
  await shot('panel-'+w+'-'+h);
  await p.keyboard.press('Escape');await step(2);
 }
 // A second fixture starts with no bamboo. Keep the player tool separate
 // from the suggested action and never collect automatically on arrival.
 await p.evaluate('s=blank();player.x=326;player.y=328;selectTool("hand");resize();updateHUD();update(0);draw()');
 await p.tap('#journalBtn');await choice(/^Tomas ·/);await step(350);
 await check('!uiOpen&&!path.length&&gardenTarget()?.id==="tomas"');
 await p.tap('#actionBtn');await choice(/^Community projects/);
 await choice(/^Walk to bamboo/);await step(160);
 await check('!uiOpen&&!work&&!amt("bamboo")&&gardenTarget()?.type==="bamboo"');
 await p.tap('#actionBtn');await step(45);
 await check('amt("bamboo")===1&&s.carried==="bamboo"&&s.energy===95');
 await tap(582,542);await step(170);
 await choice(/^Community projects/);
 const donate=p.getByRole('button',{name:/^Donate 1/});
 const r=await donate.boundingBox();
 const finger={id:7,x:r.x+r.width/2,y:r.y+r.height/2};
 await touch('touchStart',finger);await touch('touchCancel');await step(60);
 await check('!porch.job&&amt("bamboo")===1&&!s.donations');
 await donate.tap();await step(12);
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768',null,{polling:20,timeout:3000});
 await p.evaluate('update(.599);draw()');
 await check('porch.pose==="loop"&&!porch.job.tied&&!s.donations&&amt("bamboo")===1');
 await p.tap('#closeBtn');await step(80);
 await check('!uiOpen&&!pressedAction&&!joyPointer&&amt("bamboo")===1&&!s.donations&&load().inv.bamboo===1');
 // The door opens the same project without another chat or trust gain.
 await tap(559,469);await step(60);
 await check('!!porch');
 await donate.focus();await p.keyboard.press('Enter');await step(48);
 await check('porch.job.tied&&!amt("bamboo")&&s.donations===1');
 await p.keyboard.press('Escape');
 await p.goto(url+'?v=first-knot');await step(1);
 await check('!uiOpen&&!s.projects&&s.donations===1&&!amt("bamboo")&&s.trust.tomas===1');
 await p.evaluate('s.weather="rain";neighbours.tomas=3800;resize();update(0);draw()');
 await check('residentPose("tomas").pose==="admire"');
 await shot('rain');
 assert.deepEqual(errors,[]);
 await p.context().setOffline(false);
 await p.context().close();
 console.log('PASS offline Tomas, three knots, lit hall, save and reload, map, bamboo, cancellation, rotation, keyboard, rain and tablet controls.');
}
// Real frame timestamps are independent of the step-by-step recordings.
async function measure(b){
 const p=await b.newPage({viewport:{width:768,height:1024},hasTouch:true,isMobile:true,deviceScaleFactor:2});
 await p.goto(url);
 await p.waitForFunction('elapsed>0&&lowEffects');
 for(const [width,height] of [[768,1024],[1024,648]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(([w,h])=>vw===w&&vh===h,[width,height]);
  const sample=await p.evaluate(async()=>{
   s=blank();player.x=536;player.y=560;add('bamboo',3);resize();updateHUD();
   await new Promise(requestAnimationFrame);
   neighbours.tomas=0;
   const stages={},times=[];
   let last;
   do{
    const now=await new Promise(requestAnimationFrame);
    if(last)times.push(now-last);
    last=now;
    const {pose,ms}=residentPose('tomas');
    // The first and last raised frames reuse the same hand position.
    if(pose==='raise'&&ms>=3500)continue;
    if(['knot','raise','light','show','rest'].includes(pose)&&!(pose in stages))stages[pose]=ms;
   }while(times.length<1500&&neighbours.tomas<6350);
   times.sort((a,b)=>a-b);
   return {stages,count:times.length,median:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)]};
  });
  for(const [pose,t] of Object.entries({knot:1500,raise:3400,light:3800,show:4120,rest:6000})){
   if(pose in sample.stages)assert(sample.stages[pose]>=t);
  }
  console.log('Tomas live clock, DPR 2, low effects',width,height,sample);
  assert(await p.evaluate('amt("bamboo")===3&&s.donations===0&&s.time===420'));
  await p.tap('#actionBtn');
  await p.getByRole('button',{name:/^Community projects/}).tap();
  const contacts=[];
  for(let i=0;i<3;i++){
   await p.getByRole('button',{name:/^Donate 1/}).tap();
   const elapsed=await p.evaluate(async()=>{
    const j=porch.job;
    for(;;){
     const now=await new Promise(requestAnimationFrame);
     if(j.tied)return now-j.start;
    }
   });
   assert(elapsed>=799.999);
   contacts.push(elapsed.toFixed(1));
   assert.equal(await p.evaluate('load().donations'),i+1);
   if(i<2)await p.waitForFunction('!porch.job');
  }
  console.log('First knot frame after click (ms)',contacts);
  await p.tap('#closeBtn');
  assert(await p.evaluate('s.time===458&&!amt("bamboo")&&s.energy===100&&s.projects===1&&!porch'));
 }
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await visit(b);await measure(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
