// From the loopback server used by benchmark.cjs. Optional argument records
// fixed-step gameplay at 30 Hz. Real-time input and cadence run separately.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PW_MODULE||'playwright');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2],errors=[];
async function phone(b,w,h,fixed=true){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
 p.on('pageerror',e=>errors.push(e.message));
 if(fixed)await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
 await p.goto(url);
 if(!fixed)await p.waitForFunction('elapsed>0');
 return p;
}
function write(name,png){
 fs.writeFileSync(out+'/'+name+'.png',Buffer.from(png.split(',')[1],'base64'));
}
async function capture(b){
 fs.mkdirSync(out+'/frames',{recursive:true});
 const p=await phone(b,390,844);
 await p.evaluate('s.metLola=true;player.x=433;player.y=343;resize();updateHUD()');
 for(let i=0;i<480;i++){
  const png=await p.evaluate(i=>{
   elapsed=i/30;update(i?1/30:0);
   const c=document.createElement('canvas'),z=zoom,cam=camera;
   c.width=640;c.height=288;zoom=4;
   for(const [n,u,offset] of [[npcs[0],0,30],[npcs[2],320,49]]){
    camera={x:n.x-offset,y:n.y-54};draw();
    c.getContext('2d').drawImage(cvs,0,0,320,288,u,0,320,288);
   }
   zoom=z;camera=cam;
   return c.toDataURL();
  },i);
  write('frames/'+String(i).padStart(3,'0'),png);
 }
 await p.context().close();
}
async function controls(b,w,h){
 const p=await phone(b,w,h);
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const check=async src=>assert(await p.evaluate(src),w+'x'+h+' '+src);
 const step=dt=>p.evaluate(dt=>{update(dt);draw()},dt);
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'-'+w+'.png'})};
 const pos=async(selector,id)=>{
  const box=await p.locator(selector).boundingBox();
  return {id,x:box.x+box.width/2,y:box.y+box.height/2};
 };
 const center=await pos('#joystick',1),action=await pos('#actionBtn',2);
 const east={...center,x:center.x+10};
 const at=async(x,y)=>p.evaluate(([x,y])=>[(x-camera.x)*zoom,(y-camera.y)*zoom],[x,y]);
 for(const [id,x,y,dx] of [['lola',372,326,25],['nestor',589,386,25],['lila',690,286,17],['jun',720,459,20],['mika',420,513,24],['tomas',556,551,26],['bea',691,565,0],['cora',495,285,-18]]){
  await p.evaluate(({id,x,y})=>{
   s=blank();s.metLola=id==='cora';add('flower',2);clearTimeout(toastTimer);$('toast').classList.remove('show');
   player.x=x+(id==='cora'?54:-56);player.y=y+18;
   neighbours[id]=1600;updateHUD();resize();update(0);draw();
  },{id,x,y});
  // Tap the work surface from out of range, then let the ordinary route finish.
  await p.touchscreen.tap(...await at(x+dx,y-9));
  await check('pending?.id==="'+id+'"&&path.length>0');
  for(let i=0;i<40&&await p.evaluate('!uiOpen');i++)await step(.05);
  await check('conversation?.id==="'+id+'"&&document.activeElement===$("closeBtn")');
  const paused=await p.evaluate('JSON.stringify(neighbours)');
  await step(.2);
  assert.equal(await p.evaluate('JSON.stringify(neighbours)'),paused);
  await check('conversation.pose==="wave"&&s.time===428&&s.energy===100');
  await check(`(()=>{
   const el=$('portrait'),panel=el.closest('.panel'),name=panel.querySelector('h2');
   const text=document.createRange();text.selectNodeContents(name);
   return getComputedStyle(el).touchAction==='auto'&&getComputedStyle(panel).touchAction==='auto'
    &&el.getBoundingClientRect().right<=text.getBoundingClientRect().left
    &&panel.scrollWidth<=panel.clientWidth+1
    &&Array.from(panel.querySelectorAll('.choice')).every(b=>b.clientHeight>=42);
  })()`);
  if(id==='nestor'){
   assert(await p.getByRole('button',{name:/^Restore bridge/}).isDisabled());
   await check('player.x<570&&$("panelContent").textContent.includes("pechay")');
  }
  await shot(id+'-talk');
  await step(.45);
  await check('conversation.pose==="'+(id==='lola'?'dear':id==='nestor'?'thumb':'wink')+'"');
  await step(.4);
  await check('conversation.pose==="say"');
  await p.keyboard.press('Escape');await step(.05);
  await check('!uiOpen&&!conversation&&document.activeElement===actionButton&&gardenTarget()?.id==="'+id+'"');
  await p.evaluate('resize();update(0);draw()');
  await shot(id+'-work');
  // Release outside, cancel two contacts, then tap Talk while moving.
  await touch('touchStart',action);
  await touch('touchMove',{...action,x:action.x-100});
  await touch('touchEnd');
  await check('!uiOpen&&!pressedAction');
  await touch('touchStart',east);await touch('touchStart',east,action);
  await check('pressedAction?.target?.id==="'+id+'"&&joy.x>0');
  await touch('touchCancel');
  // Chromium can acknowledge dispatch before delivering both pointercancels.
  await p.waitForFunction('joyPointer===null&&!pressedAction',null,{polling:10,timeout:1500});
  await check('!uiOpen&&!joyPointer&&!pressedAction');
  await touch('touchStart',east);await touch('touchStart',east,action);
  await step(.02);await check('player.walk');
  await touch('touchEnd',action);
  await check('uiOpen&&!joyPointer&&!pressedAction&&!player.walk&&s.time===428');
  await touch('touchEnd');
  const give=p.getByRole('button',{name:/^Give /});
  await give.scrollIntoViewIfNeeded();
  await check('document.querySelector(".panel").scrollWidth<=document.querySelector(".panel").clientWidth+1');
  await give.tap();await step(.3);
  await check('!uiOpen&&gratitude?.id==="'+id+'"&&s.trust.'+id+'===3&&amt("flower")===1&&s.time===433');
  await check('residentPose(gratitude.id).pose==="'+(id==='lola'?'dear':'bow')+'"');
  await shot(id+'-gift');
  await p.keyboard.press('e');
  assert(await give.isDisabled());
  await check('s.time===433&&s.trust.'+id+'===3&&amt("flower")===1');
  if(id==='cora'){
   await p.getByRole('button',{name:'Visit sari-sari store'}).tap();
   await check('!conversation&&uiOpen&&!$("portrait")');
   await p.getByRole('button',{name:/Talong seeds/}).tap();
   await check('s.coins===137&&amt("seed_talong")===1');
  }
  await p.tap('#closeBtn');await step(1.3);
  await check('!uiOpen&&!gratitude&&!player.walk');
  await p.touchscreen.tap(...await at(x,y-18));
  await check('conversation?.id==="'+id+'"');
  await p.keyboard.press('Escape');
 }
 await p.touchscreen.tap(...await at(524,276));
 await p.evaluate('for(let i=0;i<30&&!uiOpen;i++)update(.05)');
 await check('!conversation&&uiOpen&&$("panelContent").textContent.includes("Seeds & supplies")');
 await p.reload();await step(.12);
 await check('!conversation&&!gratitude&&s.gifts.cora===1&&s.trust.cora===3&&amt("flower")===1&&s.coins===137');
 // Hold the same Talk press while moving out of range. Releasing is free.
 await p.evaluate('player.x=405;player.y=326;resize();update(0);draw()');
 await touch('touchStart',east);await touch('touchStart',east,action);
 await check('pressedAction?.target?.id==="lola"');
 await step(.5);await touch('touchEnd',action);await touch('touchEnd');
 await check('!uiOpen&&!joyPointer&&!pressedAction&&s.trust.lola===undefined');
 await p.context().close();
 console.log('PASS route, talk, two thumbs, cancellation, gift, shop, keyboard and reload',w,h);
}
async function cadence(b){
 const p=await phone(b,390,844,false);
 const stats=await p.evaluate(async()=>{
  player.x=430;player.y=318;resize();
  const t=[];
  for(let i=0;i<361;i++)t.push(await new Promise(requestAnimationFrame));
  const dt=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b);
  return {intervals:dt.length,median:dt[179],p95:dt[341],load:performance.getEntriesByType('navigation')[0].loadEventEnd};
 });
 console.log('390x844 both residents, live animation clock',stats);
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{
  console.log('Chromium',b.version());
  if(out)await capture(b);
  for(const [w,h] of [[320,568],[390,844],[568,320],[667,375],[844,390],[768,1024]])await controls(b,w,h);
  await cadence(b);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
