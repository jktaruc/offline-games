// Serve the repo on 127.0.0.1:8770. An optional output folder gets real
// canvas frames from a deterministic 30 Hz clock and normal HUD screenshots.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PW_MODULE||'playwright');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2],errors=[];
async function page(browser,w,h,fixed=false){
 const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>errors.push(e.message));
 if(fixed)await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
 await p.goto(url);
 if(!fixed)await p.waitForFunction('elapsed>0');
 return p;
}
async function record(browser,fish){
 const dir=out+(fish?'/fish':'/bamboo');
 fs.mkdirSync(dir,{recursive:true});
 const p=await page(browser,390,844,true);
 await p.evaluate(fish=>{
  s.metLola=true;s.harvested=2;
  player.x=fish?736:64;player.y=fish?488:352;player.dir=1;
  selectTool(fish?'rod':'hand');updateHUD();resize();update(0);draw();
 },fish);
 for(let i=0;i<(fish?108:60);i++){
  const frame=await p.evaluate(({i,fish})=>{
   elapsed=i/30;
   update(1/30);
   if(fish&&(i===10||i===65))actNearby();
   if(!fish&&i===7)moveTo(bamboos[0],bamboos[0]);
   update(0);
   const z=zoom,cam=camera;
   zoom=3;camera=fish?{x:700,y:425}:{x:31,y:290};
   draw();
   const c=document.createElement('canvas');c.width=390;c.height=270;
   c.getContext('2d').drawImage(cvs,0,0);
   zoom=z;camera=cam;draw();
   return c.toDataURL();
  },{i,fish});
  fs.writeFileSync(dir+'/'+String(i).padStart(3,'0')+'.png',Buffer.from(frame.split(',')[1],'base64'));
  if((fish?[15,20,30,39,65,73,78,85]:[18,22,25,30,39]).includes(i))
   await p.screenshot({path:dir+'-'+i+'.png'});
 }
 assert(await p.evaluate(fish?'s.energy===92&&s.fishCaught===1&&amt("fish")===1':'s.energy===95&&s.gathered.bamboo0&&amt("bamboo")===1'));
 await p.context().close();
 console.log('PASS capture',dir);
}
async function controls(browser,w,h){
 const p=await page(browser,w,h,true);
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 async function point(selector,id,dx=0){
  const b=await p.locator(selector).boundingBox();
  return {id,x:b.x+b.width/2+dx,y:b.y+b.height/2};
 }
 const stick=await point('#joystick',1,7),button=await point('#actionBtn',2);
 const step=dt=>p.evaluate(dt=>{update(dt);draw()},dt);
 const check=async expr=>assert(await p.evaluate(expr),w+'×'+h+' '+expr);
 const action=()=>p.tap('#actionBtn');
 async function cancelPress(){
  await touch('touchStart',button);
  await check('!!pressedAction');
  // CDP may acknowledge touchCancel before Chromium dispatches pointercancel.
  // Wait for the event itself, then check the game on the same fixed frame.
  await p.evaluate(()=>{
   window.sawCancel=false;
   document.addEventListener('pointercancel',()=>{window.sawCancel=true},{once:true,capture:true});
  });
  await touch('touchCancel');
  await p.waitForFunction('window.sawCancel',null,{polling:10,timeout:1500});
 }
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'-'+w+'.png'})};
 await p.evaluate('player.x=86;player.y=356;player.dir=1;s.metLola=true;s.harvested=2;updateHUD();resize();update(0);draw()');
 await p.tap('[data-tool=hoe]');await action();
 await check('!work && s.energy===100');
 await p.tap('[data-tool=hand]');
 // Let the wrong-tool hint expire before starting the visual fixture.
 await p.evaluate("clearTimeout(toastTimer);$('toast').classList.remove('show')");
 await p.waitForFunction(()=>getComputedStyle($('toast')).opacity==='0',null,{polling:50,timeout:1500});
 await cancelPress();
 await check('!pressedAction&&!work');
 await touch('touchStart',button);
 await p.evaluate('player.x=62;update(0)');
 await touch('touchEnd');
 await check('!work && s.energy===100');
 await p.evaluate('player.x=86;resize();update(0);draw()');
 await touch('touchStart',stick);
 await touch('touchStart',stick,button);
 await check('joy.x>0 && pressedAction.target===bamboos[0]');
 await touch('touchEnd',button);await step(.239);
 await check('!work.hit && s.energy===100 && !amt("bamboo") && player.x===86');
 await step(.001);
 await check('work.hit && s.energy===95 && amt("bamboo")===1 && load().gathered.bamboo0');
 await check(`[player,bamboos[0]].every(p=>[0,14,29].every(dy=>
  document.elementFromPoint((p.x-camera.x)*zoom,(p.y-camera.y-dy)*zoom)===cvs))`);
 await shot('strike');
 await step(.09);
 await check('player.walk && player.x>86 && !work');
 await touch('touchEnd');await step(1);
 await check('!joyPointer&&!pressedAction&&!work&&amt("bamboo")===1');
 await p.evaluate('player.x=736;player.y=488;resize();update(0);draw()');
 await p.tap('[data-tool=rod]');await action();await action();await step(.499);
 await check('work.kind==="cast"&&!readyToReel()&&$("fishMeter").hidden');
 // A press started before splashdown cannot turn into a reel.
 await touch('touchStart',button);await step(.001);await touch('touchEnd');
 await check('readyToReel()&&!$("fishMeter").hidden&&s.energy===95');
 await step(.44);
 await check('inZone(work.pos)&&$("biteCue").textContent==="Reel now!"');
 await check(`[...document.querySelectorAll('.tool,#joystick,.small-action,#actionBtn,#lineCancel,#biteZone')].every(el=>{
  const b=el.getBoundingClientRect(),m=$('fishMeter').getBoundingClientRect();
  return b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&
    ($('fishMeter').contains(el)||b.right<=m.left||b.left>=m.right||b.top>=m.bottom||b.bottom<=m.top)&&
    el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))
 })`);
 await shot('bite');
 await cancelPress();
 await check('readyToReel()&&!pressedAction');
 await touch('touchStart',button);
 await touch('touchMove',{...button,x:button.x-95});await touch('touchEnd');
 await check('readyToReel()&&!pressedAction');
 await touch('touchStart',button);
 await p.evaluate(()=>$('actionBtn').dispatchEvent(new PointerEvent('lostpointercapture',
  {pointerId:pressedAction.id,bubbles:true})));
 await touch('touchEnd');
 await check('readyToReel()&&!pressedAction');
 await touch('touchStart',stick);await touch('touchStart',stick,button);
 await check('joy.x>0 && pressedAction.cast===work && inZone(pressedAction.pos)');
 await step(.4);
 await check('!inZone(work.pos)&&$("biteCue").textContent==="Reel now!"&&player.x===736');
 await touch('touchEnd',button);await step(.189);
 await check('work.kind==="reel"&&!work.hit&&!s.fishCaught&&s.energy===95');
 await step(.001);await check('work.hit&&s.energy===87&&s.fishCaught===1&&load().inv.fish===1');
 await step(.09);await touch('touchEnd');
 await check('!work&&player.walk&&!pressedAction&&!joyPointer');
 await p.reload();
 await check('s.energy===87&&s.time===457&&s.fishCaught===1&&amt("fish")===1&&s.gathered.bamboo0&&!work');
 if(w===390||w===844){
  await p.evaluate('player.x=736;player.y=488;resize();update(0);draw()');
  await p.tap('[data-tool=rod]');await action();await step(.94);
  await p.tap('#lineCancel');await step(1);
  await check('!work&&$("fishMeter").hidden&&s.energy===87');
  await p.keyboard.press('e');await step(.6);await p.keyboard.press('Escape');
  await check('!work&&!uiOpen');
  for(const event of ['blur','orientationchange','pagehide','visibilitychange']){
   await action();await step(.94);await action();await step(.189);
   await check('work.kind==="reel"');
   await p.evaluate(type=>{
    if(type==='visibilitychange'){
     Object.defineProperty(document,'hidden',{value:true,configurable:true});
     document.dispatchEvent(new Event(type));delete document.hidden;
    }else window.dispatchEvent(new Event(type));
   },event);
   await step(1);
   await check('!work&&!pressedAction&&s.energy===87&&s.fishCaught===1');
  }
  await p.keyboard.press('e');await step(.5);await p.keyboard.press('e');await step(.28);
  await check('work.hit&&!work.caught&&s.fishCaught===1&&s.energy===79');
  await shot('miss');await step(.6);
  await p.tap('[data-tool=rod]');await action();await step(.94);
  const bobber=await p.evaluate(()=>({x:(landing.x-camera.x)*zoom,y:(landing.y-camera.y)*zoom,id:5}));
  await touch('touchStart',bobber);await step(.45);
  await check('pressedAction?.onWater&&inZone(pressedAction.pos)&&!inZone(work.pos)');
  await touch('touchEnd');await step(.19);
  await check('s.fishCaught===2&&s.energy===71');
  await action();await step(.8);
  await check('!work&&amt("fish")===2&&s.time===507');
 }
 await p.context().close();
 console.log('PASS contacts, two thumbs, cancel, held reel, HUD and save',w,h);
}
async function directions(browser){
 const p=await page(browser,390,844,true);
 const sheet=await p.evaluate(()=>{
  const c=document.createElement('canvas');c.width=960;c.height=720;
  const g=c.getContext('2d');
  zoom=3;
  for(const [col,[dx,dy]] of [[-18,0],[0,-18],[18,0],[0,18]].entries()){
   stopWork();s=blank();player.x=106+dx;player.y=356+dy;interact(bamboos[0]);
   for(const [row,dt] of [.135,.105,.08].entries()){
    update(dt);camera={x:66,y:301};draw();
    g.drawImage(cvs,0,0,240,240,col*240,row*240,240,240);
   }
   if(!s.gathered.bamboo0||amt('bamboo')!==1)throw Error('Missing cut');
  }
  return c.toDataURL();
 });
 if(out)fs.writeFileSync(out+'/directions.png',Buffer.from(sheet.split(',')[1],'base64'));
 await p.context().close();
}
async function cadence(browser){
 const p=await page(browser,390,844);
 const sample=await p.evaluate(async()=>{
  const times=[],hits=[];
  function start(t,x,y){
   player.x=x;player.y=y;resize();interact(t);
  }
  start(bamboos[0],86,356);
  for(let i=0;i<3;i++){
   for(const kind of ['cut','cast','reel']){
    if(kind==='cast')start(specials[1],736,488);
    if(kind==='reel')actNearby();
    const a=work;
    let hit=false;
    do{
     times.push(await new Promise(requestAnimationFrame));
     if(!hit&&a.hit){hits.push([kind,Math.round(a.ms)]);hit=true}
    }while(kind==='cast'?!readyToReel()||!inZone(a.pos):!!work);
    if(!hit)throw Error('No '+kind+' contact');
   }
   if(i<2)start(bamboos[i+1],bamboos[i+1].x-18,bamboos[i+1].y);
  }
  const dt=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);
  return {hits,frames:dt.length,median:dt[Math.floor(dt.length/2)],p95:dt[Math.floor(dt.length*.95)],fish:s.fishCaught};
 });
 console.log('390x844 real animation clock',sample);assert.equal(sample.fish,3);
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{
  if(out){await record(b,true);await record(b,false)}
  await directions(b);
  for(const [w,h] of [[390,844],[844,390],[320,568],[568,320],[667,375],[768,1024]])await controls(b,w,h);
  await cadence(b);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
