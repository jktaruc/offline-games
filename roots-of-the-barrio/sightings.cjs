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
  await p.evaluate('camera={x:667,y:510};zoom=8');
  for(let i=0;i<240;i++){
   const png=await p.evaluate(i=>{
    neighbours.bea=i*1000/30;elapsed=i/30;draw();
    const c=document.createElement('canvas');c.width=656;c.height=512;
    c.getContext('2d').drawImage(cvs,0,0);
    return c.toDataURL();
   },i);
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
 }
 // Start at the river just after the bridge has reopened. The trip from
 // the school to the guardian uses touch, pathfinding and the offline worker.
 await p.evaluate('player.x=646;player.y=596;s.time=1080;s.metLola=true;s.harvested=2;s.bridge=true;s.projects=1;save()');
 await p.context().setOffline(true);
 await p.goto(url+'?v=sighting');
 await p.evaluate('clearTimeout(toastTimer);$("toast").classList.remove("show");resize();update(0);draw()');
 await check('lowEffects&&!s.beaLight&&!s.trust.bea&&s.bridge&&!s.spirit');
 let paused;
 for(let i=0;i<255;i++){
  if(i)await step(4);
  if(i===10)await tap(691,550);
  if(i===11)await check('pending?.id==="bea"&&path.length>0');
  if(i===20){
   await check('conversation?.id==="bea"&&s.trust.bea===1&&s.time===1088');
   paused=await p.evaluate('neighbours.bea');
   await shot('greeting');
  }
  if(i===44)await choice(/^Look with Bea/);
  if(i===60)await shot('lights');
  if(i===66)await choice(/^Leaves/);
  if(i===78){
   await check('!sighting.solved&&!s.beaLight&&s.trust.bea===1&&sighting.note.textContent.includes("leaves")');
   await shot('retry');
  }
  if(i===97){
   await choice(/^Roots/);
   const r=await p.locator('#lights button').last().boundingBox();
   await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  }
  if(i===105)await check('!s.beaLight&&sighting.job.index===1&&!sighting.job.hit&&s.trust.bea===1');
  if(i===105)assert.equal(await p.evaluate('neighbours.bea'),paused);
  if(i===106){
   await check('sighting.job.hit&&sighting.solved&&s.beaLight&&load().beaLight&&s.trust.bea===2&&s.time===1088');
   assert.equal(await p.evaluate('neighbours.bea'),0);
   await shot('focus');
  }
  if(i===133)await choice(/^Walk to the balete/);
  if(i===134)await check('!uiOpen&&path.length&&!s.spirit');
  if(i===220){
   await check('!uiOpen&&!path.length&&gardenTarget()?.id==="tree"&&!s.spirit&&s.energy===100');
   await check('player.x<=923&&(310-FRAMES.baleteCrown[5]-camera.y)*zoom>$("area").getBoundingClientRect().bottom');
   await shot('grove');
   await p.tap('#actionBtn');
  }
  if(i===224)await shot('guardian');
  if(i===244)await choice(/^Promise to care/);
  await shot('story/'+num(i));
 }
 await check('vigil.job&&!vigil.job.hit&&!s.spirit');
 await step(24);await check('vigil.job.hit&&s.spirit');
 await p.goto(url+'?v=remember');await step(10);
 await check('!uiOpen&&s.beaLight&&s.trust.bea===2&&s.bridge&&s.spirit&&amt("charm")===1&&s.coins===230');
 await p.tap('#journalBtn');await choice(/^Bea ·/);await step(430);
 await check('!uiOpen&&!path.length&&gardenTarget()?.id==="bea"');
 await p.tap('#actionBtn');await choice(/^Look with Bea/);
 await check('sighting.solved&&sighting.note.textContent.includes("too")&&s.trust.bea===2');
 await p.keyboard.press('Escape');await step(2);
 await p.evaluate('s=blank();player.x=672;player.y=584;s.metLola=true;updateHUD();resize();update(0);draw()');
 for(const [width,height] of [[768,1024],[390,844],[320,568],[844,390],[1024,768],[1024,648]]){
  await p.setViewportSize({width,height});
  await p.evaluate('resize();neighbours.bea=3400;update(0);draw()');
  await check('[[691,545],[711,539]].every(([x,y])=>document.elementFromPoint((x-camera.x)*zoom,(y-camera.y)*zoom)===cvs)');
  await shot('school-'+width+'-'+height);
  await tap(711,539);await step(12);
  await choice(/^Look with Bea/);await step(2);
  await check('!!sighting&&$("sightArt").closest(".panel").scrollWidth<=$("sightArt").closest(".panel").clientWidth');
  await check('sighting.choices.every(b=>b.offsetHeight>=46&&b.offsetWidth>=44&&getComputedStyle(b).touchAction==="manipulation")');
  await shot('panel-'+width+'-'+height);
  await p.keyboard.press('Escape');await step(2);
 }
 await tap(659,510);await step(100);
 await choice(/^Find Bea/);await step(60);
 await choice(/^Look with Bea/);
 const roots=p.getByRole('button',{name:/^Roots/});
 const r=await roots.boundingBox();
 const finger={id:7,x:r.x+r.width/2,y:r.y+r.height/2};
 await touch('touchStart',finger);await touch('touchCancel');await step(60);
 await check('!sighting.job&&!s.beaLight&&s.trust.bea===1');
 await roots.tap();await step(12);
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768',null,{polling:20,timeout:3000});
 await p.evaluate('update(.399);draw()');
 await check('!sighting.job.hit&&!s.beaLight');
 await p.tap('#closeBtn');await step(60);
 await check('!uiOpen&&!pressedAction&&!joyPointer&&s.trust.bea===1&&!load().beaLight');
 await p.tap('#actionBtn');await choice(/^Look with Bea/);
 await roots.focus();await p.keyboard.press('Enter');await step(36);
 await check('sighting.job.hit&&s.beaLight&&!s.bridge&&!s.spirit');
 await choice(/^Walk to Lola/);await step(450);
 await check('conversation?.id==="lola"&&!s.bridge&&s.trust.bea===2');
 await p.keyboard.press('Escape');
 await p.evaluate('s.harvested=2;save()');
 await p.goto(url+'?v=prebridge');await step(1);
 await p.tap('#journalBtn');await choice(/^Bea ·/);await step(420);
 await p.tap('#actionBtn');await choice(/^Look with Bea/);
 await check('sighting.solved&&s.trust.bea===2');
 await choice(/^Walk to Mang Nestor/);await step(340);
 await check('conversation?.id==="nestor"&&!s.bridge&&!s.spirit&&s.trust.bea===2');
 await p.keyboard.press('Escape');
 assert.deepEqual(errors,[]);
 await p.context().setOffline(false);
 await p.context().close();
 console.log('PASS Bea offline, spyglass tap, retry, root light, bridge, guardian, reload, map, keyboard, cancel and tablet rotation.');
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
   s=blank();player.x=672;player.y=584;add('bamboo',3);resize();updateHUD();
   await new Promise(requestAnimationFrame);
   neighbours.bea=0;
   const stages={},times=[];
   let last;
   do{
    const now=await new Promise(requestAnimationFrame);
    if(last)times.push(now-last);
    last=now;
    const {pose,ms}=residentPose('bea');
    if(['fetch','open','low','focus','point'].includes(pose)&&!(pose in stages))stages[pose]=ms;
   }while(times.length<1500&&neighbours.bea<6900);
   times.sort((a,b)=>a-b);
   return {stages,count:times.length,median:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)]};
  });
  for(const [pose,t] of Object.entries({fetch:1500,open:2000,low:2500,focus:3300,point:6300})){
   if(pose in sample.stages)assert(sample.stages[pose]>=t);
  }
  console.log('Bea live clock, DPR 2, low effects',width,height,sample);
  assert(await p.evaluate('amt("bamboo")===3&&s.donations===0&&s.time===420'));
  await p.tap('#actionBtn');
  await p.getByRole('button',{name:/^Look with Bea/}).tap();
  await p.getByRole('button',{name:/^Roots/}).tap();
  const contact=await p.evaluate(async()=>{
   const j=sighting.job;
   for(let i=0;i<200;i++){
    const now=await new Promise(requestAnimationFrame);
    if(j.hit)return now-j.start;
   }
  });
  assert(contact>=599.999);
  console.log('First focus frame after click (ms)',contact.toFixed(1));
  await p.tap('#closeBtn');
  assert(await p.evaluate('s.trust.bea===2&&s.beaLight&&!s.bridge&&s.time===428'));
 }
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await visit(b);await measure(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
