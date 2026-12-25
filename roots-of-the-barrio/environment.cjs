// Serve the repo on port 8770. Optional output folder receives actual
// game frames at 30 Hz (river detail) and 15 Hz (tablet, offline).
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2],num=i=>String(i).padStart(3,'0');
const tablet={viewport:{width:1024,height:648},hasTouch:true,isMobile:true,deviceScaleFactor:2};
async function visit(b){
 const errors=[];
 const p=await b.newPage(tablet);
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{delete Object.hasOwn;window.requestAnimationFrame=()=>0});
 await p.goto(url);
 await p.waitForFunction('navigator.serviceWorker.controller',null,{polling:30,timeout:12000});
 const check=async expr=>assert(await p.evaluate(expr),expr);
 const step=n=>p.evaluate(n=>{
  for(let i=0;i<n;i++){elapsed+=1/60;update(1/60)}
  draw();
 },n);
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'.png',scale:'css',animations:'disabled'})};
 await p.evaluate(()=>{
  s.day=3;s.time=750;s.bridge=s.metLola=true;s.projects=1;s.harvested=2;s.trust.jun=2;
  player.x=746;player.y=424;save();
 });
 await p.context().setOffline(true);
 await p.goto(url+'?v=shallow');
 await check('s.bridge&&lowEffects&&s.day===3&&air.rain===0');
 if(out){
  for(const name of ['work','story'])fs.mkdirSync(out+'/'+name,{recursive:true});
  for(let i=0;i<270;i++){
   const png=await p.evaluate(i=>{
    // Three lighting fixtures at a fixed camera, one continuous cast.
    if(i===60){s.weather='rain';s.time=830;air.rain=1}
    if(i===156){s.weather='sun';s.time=1092;air.rain=0}
    if(i){elapsed+=1/30;update(1/30)}
    zoom=4;camera={x:684,y:368};draw();
    const c=document.createElement('canvas');c.width=800;c.height=500;
    c.getContext('2d').drawImage(cvs,0,0);
    return c.toDataURL();
   },i);
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(png.split(',')[1],'base64'));
  }
  await p.goto(url+'?v=morning');
 }
 const arrive=()=>p.evaluate(()=>{
  clearTimeout(toastTimer);$('toast').classList.remove('show');
  resize();updateHUD();update(0);draw();
 });
 await arrive();
 // Three offline visits. Stage day and position only. The touch controls
 // and the fishing meter own all action timing, costs and rewards.
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 async function point(selector,id,dy=0){
  const r=await p.locator(selector).boundingBox();
  return {x:r.x+r.width/2,y:r.y+r.height/2+dy,id};
 }
 const stick=await point('#joystick',1,20),action=await point('#actionBtn',2);
 for(let i=0;i<270;i++){
  if(i)await step(4);
  if(i===17)await touch('touchStart',stick);
  if(i===26)await touch('touchEnd');
  if(i===34)await check('player.y>430&&!joyPointer&&!work');
  if(i===60){
   await p.evaluate('sleep();player.x=736;player.y=488;player.dir=1;s.time=830;save()');
   await arrive();
  }
  if(i===72)await check('air.rain>.5&&air.rain<1&&s.weather==="rain"&&s.plots[0].watered');
  if(i===85)await p.tap('[data-tool=rod]');
  if(i===94)await p.tap('#actionBtn');
  if(i===101)await check('work?.kind==="cast"&&!work.hit&&air.rain===1');
  if(i===102)await check('readyToReel()&&!$("fishMeter").hidden');
  if(i===108){
   await check('inZone(work.pos)');
   await touch('touchStart',stick);await touch('touchStart',stick,action);
   await check('joyPointer!==null&&pressedAction.cast===work&&inZone(pressedAction.pos)');
   await shot('two-thumbs');
  }
  if(i===114){
   await check('!inZone(work.pos)&&inZone(pressedAction.pos)');
   await touch('touchEnd',action);
  }
  if(i===116)await check('work.kind==="reel"&&!work.hit&&s.energy===100&&!amt("fish")');
  if(i===117){
   await check('work.hit&&s.energy===92&&amt("fish")===1&&s.fishCaught===1&&load().inv.fish===1');
   await touch('touchEnd');
  }
  if(i===121)await shot('catch');
  if(i===144){
   await p.goto(url+'?v=catch');await arrive();
   await check('lowEffects&&air.rain===1&&s.day===4&&s.time===855&&amt("fish")===1&&s.trust.jun===2');
  }
  if(i===172){
   await p.evaluate('sleep();player.x=746;player.y=424;s.time=1092;save()');
   await arrive();
  }
  if(i===201)await check('air.rain===0&&s.day===5&&s.bridge&&s.fishCaught===1&&s.time===1092');
  if(i===215)await touch('touchStart',stick);
  if(i===230)await touch('touchEnd');
  if(i===238)await shot('night-walk');
  await shot('story/'+num(i));
 }
 await touch('touchStart',stick);await touch('touchStart',stick,action);
 await check('!!pressedAction&&!!joyPointer');
 await p.setViewportSize({width:768,height:1024});
 await p.waitForFunction('vw===768&&vh===1024&&!joyPointer&&!pressedAction',null,{polling:25});
 await touch('touchCancel');await step(20);
 await check('!uiOpen&&!work&&s.energy===100&&s.time===1092&&s.fishCaught===1&&amt("fish")===1');
 await p.context().setOffline(false);
 await p.reload();await arrive();
 await check('s.day===5&&s.time===1092&&s.trust.jun===2&&amt("fish")===1&&s.bridge&&!saveWarning');
 assert.deepEqual(errors,[]);
 await p.context().close();
 console.log('PASS offline weather changes, walking, two contacts, frozen bite, one tilapia, rotation, query reload and online return');
}

async function measure(b){
 const p=await b.newPage(tablet);
 await p.goto(url);await p.waitForFunction('elapsed>0&&lowEffects');
 console.log('Chromium',b.version(),'load ms',await p.evaluate("performance.getEntriesByType('navigation')[0].loadEventEnd"));
 for(const [width,height] of [[768,1024],[1024,648]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(([w,h])=>vw===w&&vh===h,[width,height]);
  for(const low of [true,false]){
   const stats=await p.evaluate(async low=>{
    s.time=1092;s.weather='rain';s.day=4;s.bridge=true;
    player.x=746;player.y=424;air.rain=1;lowEffects=low;
    $('game').classList.toggle('low-effects',low);resize();updateHUD();
    let prev=await new Promise(requestAnimationFrame);
    const frames=[];
    for(let i=0;i<132;i++){
     const t=await new Promise(requestAnimationFrame);
     if(i>=12)frames.push(t-prev);
     prev=t;
    }
    frames.sort((a,b)=>a-b);
    return [frames[59],frames[113],frames[119]].map(x=>x.toFixed(1));
   },low);
   console.log(width,height,low?'low':'standard','120 intervals, median/p95/max (ms)',...stats);
  }
 }
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await visit(b);await measure(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
