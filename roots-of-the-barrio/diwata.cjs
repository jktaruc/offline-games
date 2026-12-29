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
 const choice=name=>p.getByRole('button',{name}).tap({timeout:4500});
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const shot=async file=>{if(out)await p.screenshot({path:out+'/'+file+'.png',scale:'css',animations:'disabled'})};
 const arrive=async()=>{
  await p.evaluate(()=>{
   clearTimeout(toastTimer);$('toast').classList.remove('show');
   resize();updateHUD();update(0);draw();
  });
 };
 // Restore the same approach on every screen. Walking to the grove is
 // covered by the full bridge quest in benchmark.cjs and sightings.cjs.
 await p.evaluate('player.x=920;player.y=344;s.bridge=s.metLola=s.beaLight=true;s.projects=1;s.harvested=2;s.time=1068;s.energy=45;add("flower");save()');
 await p.context().setOffline(true);
 await p.goto(url+'?v=balete');await arrive();
 await check('lowEffects&&s.bridge&&!s.spirit&&gardenTarget().id==="tree"');
 if(out){
  fs.mkdirSync(out+'/work',{recursive:true});fs.mkdirSync(out+'/story',{recursive:true});
  await p.evaluate('s.time=1080;folklore()');
  for(let i=0;i<180;i++){
   const png=await p.evaluate(i=>{
    if(i)advanceResidents(1/30);
    if(i===72)vigil.action.click();
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=430;
    const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
    g.drawImage($('groveArt'),0,0,800,430);
    return canvas.toDataURL();
   },i);
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
  // Roll back only the disposable context used to capture the close-up.
  await p.evaluate('closePanel();s.spirit=false;s.time=1068;s.energy=45;s.coins=150;add("charm",-1);save()');
  await p.goto(url+'?v=story');await arrive();
 }
 for(let i=0;i<270;i++){
  if(i)await step(4);
  if(i===12)await p.tap('#actionBtn');
  if(i===18)await check('uiOpen&&!vigil&&s.time===1068');
  if(i===33)await choice(/^Wait here until dusk/);
  if(i===40)await check('!uiOpen&&!s.spirit&&s.time===1080&&load().time===1080');
  if(i===55)await p.tap('#actionBtn');
  if(i===56)await check('vigil&&!vigil.job&&!vigil.offering');
  if(i===82)await shot('welcome');
  if(i===103)await choice(/^Promise to care/);
  if(i===114)await shot('crossing');
  if(i===117)await check('!vigil.job.hit&&!s.spirit&&!amt("charm")&&!load().spirit&&s.energy===45&&s.coins===150');
  if(i===118){
   await check('vigil.job.hit&&s.spirit&&load().spirit&&amt("charm")===1&&s.energy===75&&s.coins===230&&s.time===1095');
   await shot('promise');
  }
  if(i===124)await shot('petals');
  if(i===147)await choice(/^Back to the grove/);
  if(i===158)await shot('hollow');
  if(i===162){
   await p.goto(url+'?v=promised');await arrive();
   await check('s.spirit&&s.beaLight&&s.bridge&&s.projects===1&&amt("charm")===1&&amt("flower")===1&&s.coins===230');
  }
  if(i===177)await p.tap('#actionBtn');
  if(i===185)await check('vigil.offering&&!vigil.job&&s.time===1095');
  if(i===205)await choice(/^Leave an offering/);
  if(i===217)await shot('flower');
  if(i===219)await check('!vigil.job.hit&&amt("flower")===1&&s.energy===75');
  if(i===220)await check('vigil.job.hit&&!amt("flower")&&s.energy===95&&s.time===1110&&s.coins===230&&amt("charm")===1');
  if(i===232)await shot('thanks');
  if(i===245)await choice(/^Back to the grove/);
  await shot('story/'+num(i));
 }
 await p.goto(url+'?v=offered');await arrive();await p.tap('#actionBtn');
 await check('vigil.offering&&vigil.action.disabled&&!amt("flower")&&s.energy===95&&s.time===1110&&amt("charm")===1');
 await p.keyboard.press('Escape');
 // A fresh tap must be intentional even when a dialog choice appears
 // directly below the finger that just released the Explore button.
 await p.evaluate('s=blank();s.bridge=s.metLola=true;s.time=1080;save()');
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,768],[1024,648],[1366,1024]]){
  await p.setViewportSize({width,height});await arrive();
  await p.tap('#actionBtn');await step(90);
  await check('uiOpen&&vigil&&!vigil.job&&!s.spirit&&document.activeElement===$("closeBtn")');
  await check(`(()=>{
   const panel=$('groveArt').closest('.panel');
   return panel.scrollWidth<=panel.clientWidth+1&&vigil.action.offsetHeight>=44&&
    getComputedStyle(panel).touchAction==='auto'&&getComputedStyle(vigil.action).touchAction==='manipulation';
  })()`);
  const promise=p.getByRole('button',{name:/^Promise to care/});
  await promise.scrollIntoViewIfNeeded();
  const r=await promise.boundingBox();
  const point={x:r.x+r.width/2,y:r.y+r.height/2,id:1};
  await touch('touchStart',point);await touch('touchCancel');await step(6);
  await check('!vigil.job&&!s.spirit');
  await promise.tap();
  await p.touchscreen.tap(point.x,point.y);
  await step(59);await check('!vigil.job.hit&&!s.spirit&&s.coins===150');
  await p.keyboard.press('Escape');await step(30);
  await check('!uiOpen&&!vigil&&!s.spirit&&!amt("charm")&&!load().spirit&&!joyPointer&&!pressedAction');
 }
 // Rotate with the vow in flight. Keyboard activation retains native focus.
 await p.keyboard.press('e');await step(95);
 await p.getByRole('button',{name:/^Promise to care/}).focus();await p.keyboard.press('Enter');
 await step(20);await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768',null,{polling:15,timeout:4000});
 await step(39);await check('!vigil.job.hit&&!s.spirit');
 await step(1);await check('vigil.job.hit&&s.spirit&&amt("charm")===1&&s.coins===230');
 await p.keyboard.press('Enter');await step(90);await check('amt("charm")===1&&s.coins===230&&s.time===1095');
 await p.keyboard.press('Escape');
 await p.evaluate('s.weather="rain";s.time=1200;updateHUD();draw()');
 await shot('rain');
 await p.context().setOffline(false);
 await p.reload();await arrive();
 await check('!!s.spirit&&amt("charm")===1&&!saveWarning');
 assert.deepEqual(errors,[]);
 await p.context().close();
 console.log('PASS dusk, two contacts, cancellation, rotation, keyboard, empty inventory, 8 layouts, offline reload and reconnection.');
}
async function measure(b){
 const p=await b.newPage({viewport:{width:768,height:1024},hasTouch:true,isMobile:true,deviceScaleFactor:2});
 await p.goto(url);await p.waitForFunction('elapsed>0&&lowEffects');
 for(const [width,height] of [[768,1024],[1024,648]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(([w,h])=>vw===w&&vh===h,[width,height]);
  await p.evaluate('s=blank();player.x=920;player.y=344;s.bridge=true;s.time=1080;add("flower");resize();updateHUD();update(0)');
  for(const offering of [false,true]){
   await p.tap('#actionBtn');
   const sample=await p.evaluate(async()=>{
    const v=vigil,frames=[];
    let prev=await new Promise(requestAnimationFrame);
    while(v.ms<1600){
     const t=await new Promise(requestAnimationFrame);
     frames.push(t-prev);prev=t;
    }
    return frames;
   });
   await p.getByRole('button',{name:offering?/^Leave an offering/:/^Promise to care/}).tap();
   const result=await p.evaluate(async()=>{
    const j=vigil.job;
    let prev=await new Promise(requestAnimationFrame),contact;
    const frames=[];
    while(j.ms<2100){
     const t=await new Promise(requestAnimationFrame);
     frames.push(t-prev);prev=t;
     if(j.hit&&contact===undefined)contact=t-j.start;
    }
    return {frames,contact};
   });
   const frames=sample.concat(result.frames).sort((a,b)=>a-b);
   assert(result.contact>=999.999);
   console.log(width,height,offering?'offering':'promise',frames.length,'frames, median/p95/contact (ms)',
    ...[frames[Math.floor(frames.length*.5)],frames[Math.floor(frames.length*.95)],result.contact].map(v=>v.toFixed(1)));
   await p.tap('#closeBtn');
  }
  assert(await p.evaluate('amt("charm")===1&&s.coins===230&&!amt("flower")&&s.time===1110'));
 }
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await visit(b);await measure(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
