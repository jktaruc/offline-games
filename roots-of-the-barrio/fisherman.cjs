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
 if(out){
  fs.mkdirSync(out+'/work',{recursive:true});fs.mkdirSync(out+'/story',{recursive:true});
  await p.evaluate('camera={x:686,y:393};zoom=5');
  for(let i=0;i<240;i++){
   const png=await p.evaluate(i=>{
    neighbours.jun=i*1000/30;elapsed=i/30;draw();
    const c=document.createElement('canvas');c.width=660;c.height=410;
    c.getContext('2d').drawImage(cvs,0,0);
    return c.toDataURL();
   },i);
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
 }
 // Only stage the starting position and journal. All player actions in
 // the visit are native touch events, including a held Reel press.
 await p.evaluate('player.x=651;player.y=483;s.metLola=true;s.harvested=2;save()');
 await p.context().setOffline(true);
 await p.goto(url+'?v=upstream');
 await p.evaluate('clearTimeout(toastTimer);$("toast").classList.remove("show");resize();update(0);draw()');
 await check('lowEffects&&!s.fishCaught&&!amt("fish")&&!s.trust.jun');
 let frozen;
 for(let i=0;i<195;i++){
  if(i)await step(4);
  if(i===8)await tap(740,450);
  if(i===9)await check('pending?.id==="jun"&&path.length>0');
  if(i===23){
   await check('conversation?.id==="jun"&&s.trust.jun===1&&s.time===428&&$("panelContent").textContent.includes("gold marker")');
   frozen=await p.evaluate('neighbours.jun');
   await shot('greeting');
  }
  if(i===52){
   assert.equal(await p.evaluate('neighbours.jun'),frozen);
   await choice('Fish beside Jun');
  }
  if(i===66)await check('!uiOpen&&!work&&!path.length&&selected==="rod"&&gardenTarget()?.type==="fish"&&s.energy===100');
  if(i===67)await p.tap('#actionBtn');
  if(i===74)await check('work.kind==="cast"&&!readyToReel()&&$("fishMeter").hidden');
  if(i===75)await check('readyToReel()&&!$("fishMeter").hidden&&!amt("fish")');
  if(i===81){
   await touch('touchStart',await action());
   await check('pressedAction.cast===work&&inZone(pressedAction.pos)');
   await shot('two-lines');
  }
  if(i===89){await touch('touchEnd');await check('work.caught&&!work.hit')}
  if(i===91)await check('!amt("fish")&&s.time===428&&s.energy===100');
  if(i===92)await check('work.hit&&amt("fish")===1&&s.fishCaught===1&&s.time===453&&s.energy===92');
  if(i===96)await shot('catch');
  if(i===116){
   await check('!work&&s.carried==="fish"&&load().inv.fish===1');
   await tap(720,440);
  }
  if(i===140){
   await check('conversation?.id==="jun"&&$("panelContent").textContent.includes("sinigang")');
   await shot('return');
  }
  if(i===156)await choice('Give Tilapia');
  if(i===161){
   await check('residentPose("jun").pose==="bow"&&!amt("fish")&&s.trust.jun===3&&s.gifts.jun===1');
   await shot('thanks');
  }
  await shot('story/'+num(i));
 }
 await p.goto(url+'?v=gift');await step(2);
 await check('!uiOpen&&!work&&!s.carried&&!amt("fish")&&s.fishCaught===1&&s.trust.jun===3&&s.time===458&&s.energy===92');
 await p.tap('#journalBtn');await choice(/^Jun · Fisherman/);await step(90);
 await check('!path.length&&!uiOpen&&gardenTarget()?.id==="jun"');
 await p.tap('#actionBtn');
 assert(await p.getByRole('button',{name:'Fish beside Jun'}).isEnabled());
 await choice('Fish beside Jun');await step(60);
 await p.tap('#actionBtn');await step(56);
 await touch('touchStart',await action());
 await check('inZone(pressedAction.pos)');
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768&&!pressedAction&&!work',null,{polling:20,timeout:3000});
 await touch('touchEnd');await step(120);
 await check('!joyPointer&&!pressedAction&&!work&&!amt("fish")&&s.fishCaught===1&&s.energy===92');
 await p.evaluate('neighbours.jun=2060;update(0);draw()');
 await p.tap('#actionBtn');await step(56);
 await check('readyToReel()&&inZone(work.pos)&&residentPose("jun").stage==="wait"');
 await shot('portrait');
 await p.tap('#lineCancel');await step(20);
 await check('!work&&!amt("fish")&&s.energy===92');
 for(const [w,h] of [[390,844],[320,568],[844,390],[1024,768]]){
  await p.setViewportSize({width:w,height:h});
  await p.evaluate('resize();neighbours.jun=4500;update(0);draw()');
  await check(`[[720,440],[740,450],[734,488]].every(([x,y])=>
   document.elementFromPoint((x-camera.x)*zoom,(y-camera.y)*zoom)===cvs)`);
  await shot('river-'+w);
 }
 await p.evaluate('s.time=1150;updateHUD();update(0);draw()');
 await check('residentPose("jun").stage==="rest"');
 await tap(740,450);await step(60);
 await check('conversation?.id==="jun"&&$("panelContent").textContent.includes("knots")');
 await p.keyboard.press('Escape');await step(5);await shot('evening');
 await check('!uiOpen&&!pressedAction&&!joyPointer&&s.gifts.jun===1&&s.trust.jun===3');
 assert.deepEqual(errors,[]);
 await p.context().setOffline(false);
 await p.context().close();
 console.log('PASS offline Jun, approach, separate casts, held Reel, one catch, gift, reload, map, rotation cancel, jetty access, evening.');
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
  const sample=await p.evaluate(async()=>{
   player.x=736;player.y=488;resize();selectTool('rod');
   await new Promise(requestAnimationFrame);
   neighbours.jun=0;
   const stages={},intervals=[];
   let last;
   do{
    const now=await new Promise(requestAnimationFrame);
    if(last)intervals.push(now-last);
    last=now;
    const a=residentPose('jun');
    if(!(a.stage in stages))stages[a.stage]=a.ms;
   }while(neighbours.jun<6200&&intervals.length<1500);
   intervals.sort((a,b)=>a-b);
   return {stages,intervals:intervals.length,median:intervals[Math.floor(intervals.length*.5)],p95:intervals[Math.floor(intervals.length*.95)]};
  });
  assert(await p.evaluate('!work&&!amt("fish")&&s.energy===100&&s.time===420'));
  for(const [key,t] of Object.entries({wait:1200,bite:3000,flight:3400,held:4000,drop:5600,basket:5800})){
   if(key in sample.stages)assert(sample.stages[key]>=t);
  }
  console.log('Jun live clock, DPR 2, low effects',width,height,sample);
 }
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await visit(b);await measure(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
