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
  await p.evaluate('camera={x:384,y:465};zoom=8');
  for(let i=0;i<240;i++){
   const png=await p.evaluate(i=>{
    neighbours.mika=i*1000/30;elapsed=i/30;draw();
    const c=document.createElement('canvas');c.width=664;c.height=520;
    c.getContext('2d').drawImage(cvs,0,0);
    return c.toDataURL();
   },i);
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
 }
 // Stage only the starting position and journal. Native input from here.
 await p.evaluate('player.x=365;player.y=532;s.metLola=true;s.harvested=2;save()');
 await p.context().setOffline(true);
 await p.goto(url+'?v=mika');
 await p.evaluate('clearTimeout(toastTimer);$("toast").classList.remove("show");resize();update(0);draw()');
 await check('lowEffects&&!s.trust.mika&&!s.plots[2].watered');
 let frozen;
 for(let i=0;i<195;i++){
  if(i)await step(4);
  if(i===12)await tap(444,500);
  if(i===13)await check('pending?.id==="mika"&&path.length>0');
  if(i===23){
   await check('conversation?.id==="mika"&&s.trust.mika===1&&s.time===428');
   frozen=await p.evaluate('neighbours.mika');
   await shot('greeting');
  }
  if(i===45)await choice(/^Read Mika/);
  if(i===60){
   await check('fieldbook.index===0&&$("fieldName").textContent==="Pechay"&&$("fieldBed").textContent.includes("Ready to pick")');
   await shot('pechay');
  }
  if(i===70){await choice(/^Next/);await choice(/^Next/)}
  if(i===72)await check('fieldbook.index===0&&fieldbook.walk.disabled');
  if(i===73)await check('fieldbook.index===1&&fieldbook.pose==="turn4"');
  if(i===76)await check('!fieldbook.turn&&!fieldbook.walk.disabled&&$("fieldBed").textContent.includes("Water before bed")');
  if(i===86)await shot('leaf');
  if(i===105)await shot('notes');
  if(i===117){
   assert.equal(await p.evaluate('neighbours.mika'),frozen);
   await choice(/^Walk to sitaw/);
  }
  if(i===158)await check('!uiOpen&&!path.length&&gardenTarget()?.index===2&&!work&&!s.plots[2].watered&&s.time===428&&s.energy===100');
  if(i===163)await p.tap('#actionBtn');
  if(i===166)await check('!s.plots[2].watered&&s.energy===100');
  if(i===167){
   await check('s.plots[2].watered&&s.energy===98&&s.time===434');
   await shot('watering');
  }
  await shot('story/'+num(i));
 }
 await p.goto(url+'?v=garden');await step(2);
 await check('!uiOpen&&!work&&s.plots[2].watered&&s.trust.mika===1&&s.energy===98&&s.time===434');
 await p.tap('#journalBtn');await choice(/^Mika · Gardener/);await step(240);
 await check('!uiOpen&&!path.length&&gardenTarget()?.id==="mika"');
 await p.tap('#actionBtn');await choice(/^Read Mika/);
 const nav=p.getByRole('button',{name:/^Next/});
 const r=await nav.boundingBox();
 await touch('touchStart',{id:5,x:r.x+r.width/2,y:r.y+r.height/2});
 await touch('touchCancel');await step(45);
 await check('fieldbook.index===0&&!fieldbook.turn');
 await nav.tap();await step(6);
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768',null,{polling:20,timeout:3000});
 await step(16);
 await check('fieldbook.index===1&&!fieldbook.turn&&$("fieldBed").textContent.includes("Watered today")&&!joyPointer&&!pressedAction');
 await shot('portrait');
 for(const [w,h] of [[390,844],[320,568],[844,390],[1024,768],[1024,648]]){
  await p.setViewportSize({width:w,height:h});
  await p.evaluate('resize();update(0);draw()');
  // The pressed button scales to 96% for touch feedback. Its unscaled
  // navigation row must stay still when text and illustration change.
  const row=p.locator('#fieldNav');
  const y=(await row.boundingBox()).y;
  for(let i=0;i<6;i++){
   await nav.tap();await step(22);
   await check('fieldbook.index==='+((i+2)%6)+'&&$("fieldName").textContent===crops[pages[fieldbook.index]].name');
   await check('$("fieldArt").closest(".panel").scrollWidth<=$("fieldArt").closest(".panel").clientWidth');
   if(w>=768&&h>500){
    assert.equal((await row.boundingBox()).y,y,'fixed page controls');
    assert(await nav.evaluate(b=>b.offsetHeight>=44));
    await check('fieldbook.walk.getBoundingClientRect().bottom<vh&&fieldbook.walk.offsetHeight>=44');
   }
   if(i===3)await shot('squash-'+w+'-'+h);
  }
 }
 await nav.focus();await p.keyboard.press('Enter');await step(5);
 await check('!!fieldbook.turn');
 await p.keyboard.press('Escape');await step(60);
 await check('!fieldbook&&!uiOpen&&!work&&!path.length&&s.energy===98&&s.trust.mika===1');
 await p.evaluate('s.weather="rain";neighbours.mika=3400;update(0);draw()');
 await check('residentPose("mika").pose==="hold"');
 await shot('rain');
 await tap(420,496);await step(60);
 await check('conversation?.id==="mika"&&$("panelContent").textContent.includes("rains")');
 await choice(/^Read Mika/);await choice(/Previous/);await step(30);
 await check('fieldbook.index===5');
 await p.tap('#closeBtn');await step(2);
 await check('!uiOpen&&!pressedAction&&!joyPointer&&s.time===434');
 assert.deepEqual(errors,[]);
 await p.context().setOffline(false);
 await p.context().close();
 console.log('PASS offline Mika, tap plant, page timing, repeated and cancelled touches, garden walk, watering, reload, map, rotation, six pages, keyboard and rain.');
}
// Use real frame timestamps separately from the fixed-step captures. The
// measured times are the first displayed samples after each threshold.
async function measure(b){
 const p=await b.newPage({viewport:{width:768,height:1024},hasTouch:true,isMobile:true,deviceScaleFactor:2});
 await p.goto(url);
 await p.waitForFunction('elapsed>0&&lowEffects');
 for(const [width,height] of [[768,1024],[1024,648]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(([w,h])=>vw===w&&vh===h,[width,height]);
  const before=await p.evaluate('s.time');
  const sample=await p.evaluate(async()=>{
   player.x=365;player.y=532;resize();
   await new Promise(requestAnimationFrame);
   neighbours.mika=0;
   const stages={},intervals=[];
   let last;
   do{
    const now=await new Promise(requestAnimationFrame);
    if(last)intervals.push(now-last);
    last=now;
    const a=residentPose('mika');
    if(['left','turn1','smooth','touch','ink1','ink6','hug'].includes(a.pose)&&!(a.pose in stages))stages[a.pose]=Math.floor(neighbours.mika+1e-6);
   }while(neighbours.mika<7600&&intervals.length<1500);
   intervals.sort((a,b)=>a-b);
   return {stages,intervals:intervals.length,median:intervals[Math.floor(intervals.length*.5)],p95:intervals[Math.floor(intervals.length*.95)]};
  });
  assert.equal(await p.evaluate('s.time'),before);
  for(const [key,t] of Object.entries({left:800,turn1:2100,smooth:2600,touch:3400,ink1:4500,ink6:5000,hug:7390})){
   if(key in sample.stages)assert(sample.stages[key]>=t);
  }
  console.log('Mika live clock, DPR 2, low effects',width,height,sample);
  // Also sample the actual interaction clock from the native click through
  // the first changed illustration and the first frame safe to walk.
  await p.evaluate('player.x=400;player.y=520;resize();actNearby()');
  await p.getByRole('button',{name:/^Read Mika/}).tap();
  for(let i=0;i<3;i++){
   await p.getByRole('button',{name:/^Next/}).tap();
   const times=await p.evaluate(async()=>{
    const turn=fieldbook.turn;
    let changed,settled;
    do{
     const t=(await new Promise(requestAnimationFrame))-turn.start;
     if(turn.changed&&changed===undefined)changed=t;
     if(!fieldbook.turn)settled=t;
    }while(settled===undefined);
    return [changed,settled];
   });
   assert(times[0]>=199.999&&times[1]>=349.999);
   console.log('Page change and ready (ms)',times.map(t=>t.toFixed(1)));
  }
  await p.tap('#closeBtn');
  assert(await p.evaluate('!work&&s.energy===100&&!s.plots[2].watered&&s.trust.mika===1&&s.time===428'));
 }
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await visit(b);await measure(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
