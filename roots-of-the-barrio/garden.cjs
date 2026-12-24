/* Run on the same loopback server as benchmark.cjs. Optional argument writes
   actual game frames (30 Hz, magnified camera) and phone screenshots. */
const {chromium}=require(process.env.PW_MODULE||'playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2];
const errors=[];
async function phone(browser,width,height,fixed=false){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
 p.on('pageerror',err=>errors.push(err.message));
 if(fixed)await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
 await p.goto(url);
 if(!fixed)await p.waitForFunction('elapsed>0');
 return p;
}
async function record(browser){
 fs.mkdirSync(out+'/frames',{recursive:true});
 const p=await phone(browser,390,844,true);
 const write=(id,data)=>fs.writeFileSync(out+'/'+id+'.png',Buffer.from(data.split(',')[1],'base64'));
 await p.evaluate(()=>{
  player.x=256;player.y=385;player.dir=1;s.metLola=true;updateHUD();resize();update(0);draw();
 });
 // Run the simulation in 1/30 second steps, even on slow CI workers.
 for(let i=0;i<150;i++){
  const frame=await p.evaluate(i=>{
   elapsed=i/30;
   update(1/30);
   if(i===12)moveTo(plots[1],plots[1]);
   if(i===49){selectTool('water');moveTo(plots[2],plots[2])}
   if(i===93){selectTool('hand');moveTo(plots[0],plots[0])}
   update(0);
   const z=zoom,cam=camera;
   zoom=3;camera={x:206,y:320};
   draw();
   const c=document.createElement('canvas');c.width=390;c.height=270;
   c.getContext('2d').drawImage(cvs,0,0);
   zoom=z;camera=cam;draw();
   return c.toDataURL();
  },i);
  write('frames/'+String(i).padStart(3,'0'),frame);
  if([15,19,26,56,62,70,83].includes(i))await p.screenshot({path:out+'/phone-'+i+'.png'});
 }
 console.log('Recorded',await p.evaluate('[s.harvested,s.plots[2].watered,s.energy]'));
 assert(await p.evaluate('s.harvested===2&&s.plots[2].watered&&s.energy===92&&!work&&!feedback'));
 const views=await p.evaluate(()=>{
  const sheet=document.createElement('canvas');
  sheet.width=4*240;sheet.height=4*240;
  const brush=sheet.getContext('2d');
  zoom=3;
  for(const [col,[dx,dy]] of [[-18,0],[0,-16],[18,0],[0,18]].entries()){
   for(const i of [0,2]){
    s=blank();stopWork();selectTool(i?'water':'hand');
    const plot=plots[i];
    player.x=plot.x+dx;player.y=plot.y+dy;
    doPlot(plot);
    for(const [row,dt] of (i?[.18,.12]:[.18,.164]).entries()){
     update(dt);camera={x:plot.x-40,y:plot.y-53};draw();
     brush.drawImage(cvs,0,0,240,240,col*240,(i+row)*240,240,240);
    }
   }
  }
  return sheet.toDataURL();
 });
 write('directions',views);
 await p.context().close();
}
async function recordSowing(browser){
 fs.mkdirSync(out+'/sowing',{recursive:true});
 const p=await phone(browser,390,844,true);
 const write=(id,data)=>fs.writeFileSync(out+'/'+id+'.png',Buffer.from(data.split(',')[1],'base64'));
 const shot=name=>p.screenshot({path:out+'/'+name+'.png'});
 await p.evaluate(()=>{
  player.x=200;player.y=448;player.dir=1;s.metLola=true;
  selectTool('hoe');updateHUD();resize();update(0);draw();
 });
 for(let i=0;i<135;i++){
  if(i===48){
   await p.evaluate('selectTool("seed");actNearby();update(0);draw()');
   await shot('choose');
   await p.evaluate('document.querySelector("#panelContent button.primary").click()');
  }
  const frame=await p.evaluate(i=>{
   elapsed=i/30;
   update(i===48?0:1/30);
   if(i===8)moveTo(plots[6],plots[6]);
   if(i===89){selectTool('water');actNearby()}
   update(0);
   const z=zoom,cam=camera;
   zoom=3;camera={x:174,y:385};
   draw();
   const c=document.createElement('canvas');c.width=390;c.height=270;
   c.getContext('2d').drawImage(cvs,0,0);
   zoom=z;camera=cam;draw();
   return c.toDataURL();
  },i);
  write('sowing/'+String(i).padStart(3,'0'),frame);
  if([19,24,26,34,51,54,58,65,78,100].includes(i))await shot('sow-'+i);
 }
 assert(await p.evaluate('s.plots[6].crop==="pechay"&&s.plots[6].watered&&amt("seed_pechay")===3&&s.energy===93&&s.time===442&&!feedback'));
 const views=await p.evaluate(()=>{
  const sheet=document.createElement('canvas');
  sheet.width=4*240;sheet.height=4*240;
  const brush=sheet.getContext('2d');
  zoom=3;
  for(const [col,[dx,dy]] of [[-18,0],[0,-16],[18,0],[0,18]].entries()){
   for(const plant of [false,true]){
    s=blank();stopWork();selectTool(plant?'seed':'hoe');
    const plot=plots[6];
    player.x=plot.x+dx;player.y=plot.y+dy;
    s.plots[plot.index].tilled=plant;
    doPlot(plot,plant?'pechay':null);
    for(const [row,dt] of (plant?[.20,.14]:[.14,.16]).entries()){
     update(dt);camera={x:plot.x-40,y:plot.y-58};draw();
     brush.drawImage(cvs,0,0,240,240,col*240,(plant*2+row)*240,240,240);
    }
   }
  }
  return sheet.toDataURL();
 });
 write('sowing-views',views);
 console.log('PASS recorded till, choose, sow and water');
 await p.context().close();
}
async function controls(browser,w,h){
 const p=await phone(browser,w,h);
 const cdp=await p.context().newCDPSession(p);
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 async function point(selector,id,dx=0){
  const b=await p.locator(selector).boundingBox();
  return {id,x:b.x+b.width/2+dx,y:b.y+b.height/2};
 }
 const stick=await point('#joystick',1,6),button=await point('#actionBtn',2);
 await p.evaluate(()=>{
  player.x=227;player.y=385;s.metLola=true;updateHUD();resize();update(0);draw();
 });
 assert(await p.evaluate(()=>{
  const controls=[...document.querySelectorAll('.tool,#joystick,.small-action,#actionBtn,.status>div')];
  return controls.every(el=>{
   const b=el.getBoundingClientRect();
   return b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&
    el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
  });
 }),'controls outside the viewport or covered at '+w);
 if(out)await p.screenshot({path:out+'/ready-'+w+'.png'});
 await touch('touchStart',stick);
 await touch('touchStart',stick,button);
 assert(await p.evaluate('joy.x>0 && pressedAction?.target.id==="plot0"'));
 if(out)await p.screenshot({path:out+'/held-'+w+'.png'});
 // End just the second contact using the CDP touch points that changed.
 await touch('touchEnd',button);
 assert(await p.evaluate('work?.plot.id==="plot0" && joy.x>0 && !pressedAction'));
 await p.waitForFunction('s.harvested===1&&player.walk',null,{timeout:2500});
 await touch('touchEnd');
 assert(await p.evaluate('!joy.x && !joyPointer && s.harvested===1 && amt("pechay")===1 && s.energy===97'));
 await p.evaluate('player.x=321;player.y=385;resize();update(0);draw()');
 await p.tap('[data-tool=water]');
 await touch('touchStart',stick);await touch('touchStart',stick,button);
 await touch('touchEnd',button);
 await p.waitForFunction('s.plots[2].watered&&player.walk',null,{timeout:2500});
 await touch('touchEnd');
 assert(await p.evaluate('!joy.x && s.energy===95 && s.time===438'));
 await p.evaluate('player.x=272;player.y=367;resize();update(0);draw()');
 await p.tap('#actionBtn');
 assert(await p.evaluate('!work && s.plots[1].crop==="pechay"'));
 await p.tap('[data-tool=hand]');
 await touch('touchStart',button);await touch('touchCancel');
 assert(await p.evaluate('!pressedAction&&!work'));
 await touch('touchStart',button);
 await p.evaluate(()=>$('actionBtn').dispatchEvent(new PointerEvent('lostpointercapture',
   {pointerId:pressedAction.id,bubbles:true})));
 await touch('touchEnd');
 assert(await p.evaluate('!pressedAction&&!work'));
 await touch('touchStart',button);
 await p.evaluate('player.x=240;player.y=385;update(0)');
 await touch('touchEnd');
 assert(await p.evaluate('!work&&!uiOpen&&s.harvested===1'));
 await p.evaluate('player.x=272;player.y=367;resize();update(0);draw()');
 await p.tap('#actionBtn');
 await p.tap('#actionBtn');
 await p.waitForFunction('!work');
 assert(await p.evaluate('s.harvested===2 && amt("pechay")===2 && s.energy===92&&!uiOpen'));
 await p.reload();
 assert(await p.evaluate('s.harvested===2 && s.plots[2].watered && s.energy===92 && !work'));
 // Pressing the toolbar, then the action button, must not lose the
 // second pointer to a focus change. The seed list is a native dialog.
 await p.evaluate('player.x=224;player.y=449;resize();update(0);draw()');
 await p.tap('[data-tool=seed]');
 await p.tap('#actionBtn');
 assert(await p.evaluate('!uiOpen&&!work&&!s.plots[6].tilled'));
 await p.tap('[data-tool=hoe]');
 await touch('touchStart',stick);
 await touch('touchStart',stick,button);
 assert(await p.evaluate('joy.x>0&&pressedAction?.action.kind==="till"'));
 await touch('touchEnd',button);
 await p.waitForFunction('s.plots[6].tilled&&player.walk',null,{timeout:2500});
 await touch('touchEnd');
 assert(await p.evaluate('s.energy===89&&s.time===458&&!joy.x&&!s.plots[7].tilled'));
 await p.tap('[data-tool=seed]');
 await touch('touchStart',stick);
 await touch('touchStart',stick,button);
 await touch('touchEnd',button);
 await touch('touchEnd');
 assert(await p.evaluate('uiOpen&&!joy.x&&!joyPointer&&amt("seed_pechay")===4'));
 await p.getByRole('button',{name:'Cancel'}).tap();
 assert(await p.evaluate('!uiOpen&&!work&&s.energy===89'));
 await p.tap('#actionBtn');
 await p.getByRole('button',{name:/^Pechay/}).tap({timeout:2500});
 await touch('touchStart',stick);
 await p.waitForFunction('s.plots[6].crop==="pechay"&&player.walk',null,{timeout:2500});
 await touch('touchEnd');
 assert(await p.evaluate('!joy.x&&amt("seed_pechay")===3&&s.energy===87&&s.time===466'));
 await p.reload();
 assert(await p.evaluate('s.plots[6].crop==="pechay"&&amt("seed_pechay")===3&&s.energy===87&&!work'));
 console.log('PASS',w,h,'two thumbs, four strokes, seed choice, tool guard, cancel, range, rapid tap and reload');
 await p.context().close();
}
async function interruptions(browser){
 // Hold the game clock still so OS interruptions always land before contact.
 const p=await phone(browser,390,844,true);
 await p.evaluate('player.x=224;player.y=385;resize();update(0);draw();save()');
 for(const event of ['blur','orientationchange','visibilitychange','pagehide']){
  await p.keyboard.press('e');
  assert(await p.evaluate('work?.kind==="harvest"'));
  await p.evaluate(event=>{
   advanceWork(.214);
   if(event==='visibilitychange'){
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    document.dispatchEvent(new Event(event));
    delete document.hidden;
   }else window.dispatchEvent(new Event(event));
   update(.6);
  },event);
  assert(await p.evaluate('!work&&!pressedAction&&!joy.x&&s.energy===100&&!load().harvested'));
 }
 await p.keyboard.press('3');
 await p.keyboard.press('e');
 assert(await p.evaluate('selected==="water"&&!work'));
 await p.keyboard.press('1');
 await p.focus('#actionBtn');
 await p.keyboard.press('Enter');
 assert(await p.evaluate('work?.kind==="harvest"'));
 await p.evaluate('advanceWork(.215);window.dispatchEvent(new Event("blur"))');
 await p.reload();
 assert(await p.evaluate('s.harvested===1 && amt("pechay")===1 && s.energy===97 && !work'));
 await p.keyboard.press('i');await p.keyboard.press('3');await p.keyboard.press('ArrowRight');
 assert(await p.evaluate('uiOpen && selected==="hand" && !keys.arrowright'));
 await p.context().close();
 console.log('PASS keyboard, menu focus, interrupted actions, reload at contact');
}
async function seedList(browser){
 const p=await phone(browser,667,375);
 await p.evaluate(()=>{
  player.x=226;player.y=417;s.weather='rain';
  for(const id in crops)s.inv['seed_'+id]=1;
  selectTool('seed');resize();update(0);draw();
 });
 await p.tap('#actionBtn');
 assert(await p.evaluate(`uiOpen&&document.querySelectorAll('#panelContent .primary').length===6&&
  getComputedStyle(document.querySelector('.panel')).touchAction==='auto'`));
 const cdp=await p.context().newCDPSession(p);
 const swipe=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{id:1,x:300,y}]:[]});
 await swipe('touchStart',300);
 for(let y=275;y>=60;y-=25)await swipe('touchMove',y);
 await swipe('touchEnd');
 await p.waitForFunction('document.querySelector(".panel").scrollTop>90',null,{timeout:2000});
 assert(await p.evaluate('uiOpen&&!work&&s.energy===100'));
 await p.getByRole('button',{name:/^Kalabasa/}).tap({timeout:3000});
 await p.waitForFunction('s.plots[3].crop==="kalabasa"',null,{timeout:2000});
 assert(await p.evaluate('s.plots[3].watered&&!amt("seed_kalabasa")&&s.energy===98'));
 await p.context().close();
 console.log('PASS native six-seed scroll, last choice and rain watering');
}
async function focusAndTiming(browser){
 const p=await browser.newPage({viewport:{width:1280,height:800}});
 p.on('pageerror',err=>errors.push(err.message));
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
 await p.goto(url);
 await p.evaluate('player.x=224;player.y=448;resize();update(0);draw()');
 const clickTool=id=>p.click('[data-tool='+id+']');
 const clickAction=()=>p.click('#actionBtn');
 await clickTool('hoe');
 await clickAction();
 assert(await p.evaluate('work?.kind==="till"'));
 await p.evaluate('update(.259);window.dispatchEvent(new Event("blur"));update(1)');
 assert(await p.evaluate('!work&&!s.plots[6].tilled&&s.energy===100'));
 await clickAction();
 await clickAction();
 await p.evaluate('update(.26);window.dispatchEvent(new Event("blur"))');
 await p.reload();
 assert(await p.evaluate('s.plots[6].tilled&&s.energy===97&&!work'));
 await clickTool('seed');
 await clickAction();
 const seed=p.getByRole('button',{name:/^Sitaw/});
 await seed.click({timeout:2500});
 // Give the browser a turn to deliver focus events from the hidden chooser.
 await p.waitForTimeout(80);
 assert(await p.evaluate('work?.seed==="sitaw" && document.activeElement===actionButton'));
 await p.evaluate('update(.244);window.dispatchEvent(new Event("orientationchange"));update(.6)');
 assert(await p.evaluate('!work&&!s.plots[6].crop&&s.energy===97&&amt("seed_sitaw")===2'));
 await p.keyboard.press('e');
 await p.keyboard.press('Tab');
 await p.keyboard.press('Tab');
 assert(await p.evaluate('document.activeElement.textContent.startsWith("Sitaw")'));
 await p.keyboard.press('Enter');
 await p.evaluate('update(.245);window.dispatchEvent(new Event("blur"))');
 await p.reload();
 assert(await p.evaluate('s.plots[6].crop==="sitaw"&&amt("seed_sitaw")===1&&s.energy===95&&s.time===436'));
 await p.context().close();
 console.log('PASS desktop toolbar, double press, seed chooser focus, keyboard and interruptions at contact');
}
async function cadence(browser){
 const p=await phone(browser,390,844);
 const stats=await p.evaluate(async()=>{
  const intervals=[],contact={harvest:[],water:[],till:[],plant:[]};
  for(let round=0;round<3;round++)for(const [i,tool] of [[0,'hand'],[2,'water'],[6,'hoe'],[3,'seed']]){
   s=blank();stopWork();player.x=plots[i].x-14;player.y=plots[i].y;
   selectTool(tool);resize();update(0);
   let last=await new Promise(requestAnimationFrame);
   actNearby();
   if(uiOpen)document.querySelector('#panelContent button.primary').click();
   const kind=work.kind;
   let hit=null;
   while(work){
    const t=await new Promise(requestAnimationFrame);
    intervals.push(t-last);last=t;
    if(hit===null&&feedback)hit=t-feedback.start+strokes[feedback.kind].contact;
   }
   contact[kind].push(hit);
   if(!hit||s.energy!==100-strokes[kind].energy)throw Error('missing garden contact');
  }
  intervals.sort((a,b)=>a-b);
  const percentile=q=>intervals[Math.ceil(q*intervals.length)-1];
  return {frames:intervals.length,median:percentile(.5),p95:percentile(.95),contact};
 });
 console.log('390x844 active intervals and first contact frame (ms)',stats);
 await p.context().close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{
  await seedList(browser);
  await focusAndTiming(browser);
  await interruptions(browser);
  await cadence(browser);
  if(out){await recordSowing(browser);await record(browser)}
  for(const [w,h] of [[390,844],[844,390],[320,568],[667,375],[568,320],[768,1024]])await controls(browser,w,h);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
