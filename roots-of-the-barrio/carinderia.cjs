// Serve the repository on localhost:8770. Optional argument records the
// in-game chore at 30 Hz and a touch walkthrough every four 60 Hz updates.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2];
const num=i=>String(i).padStart(3,'0');
async function test(browser){
 const p=await browser.newPage({viewport:{width:1024,height:648},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{delete Object.hasOwn;window.requestAnimationFrame=()=>0});
 await p.goto(url);
 await p.waitForFunction('navigator.serviceWorker.controller',null,{polling:30,timeout:8000});
 const check=async expr=>assert(await p.evaluate(expr),expr);
 const tap=async(x,y)=>p.touchscreen.tap(...await p.evaluate(([x,y])=>[(x-camera.x)*zoom,(y-camera.y)*zoom],[x,y]));
 const choice=name=>p.getByRole('button',{name}).tap({timeout:4000});
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'.png',scale:'css',animations:'disabled'})};
 const step=n=>p.evaluate(n=>{
  for(let i=0;i<n;i++){elapsed+=1/60;update(1/60)}
  draw();
 },n);
 const layout=async(width,height)=>{
  await p.setViewportSize({width,height});
  await p.evaluate('resize();update(0);draw()');
  await check(`(()=>{
   const panel=$('kitchenArt').closest('.panel');
   return panel.scrollWidth<=panel.clientWidth+1&&getComputedStyle(panel).touchAction==='auto'
    &&getComputedStyle($('kitchenArt')).touchAction==='auto'
    &&Array.from(panel.querySelectorAll('.choice')).every(b=>b.clientHeight>=44)
    &&(vw<768||vh<560||panel.scrollHeight<=panel.clientHeight+1);
  })()`);
 };
 if(out){
  fs.mkdirSync(out+'/work',{recursive:true});
  fs.mkdirSync(out+'/story',{recursive:true});
  await p.evaluate('camera={x:651,y:237};zoom=6');
  for(let i=0;i<240;i++){
   const data=await p.evaluate(i=>{
    neighbours.lila=i*1000/30;elapsed=i/30;draw();
    const c=document.createElement('canvas');c.width=516;c.height=372;
    c.getContext('2d').drawImage(cvs,0,0);
    return c.toDataURL();
   },i);
   fs.writeFileSync(out+'/work/'+num(i)+'.png',Buffer.from(data.split(',')[1],'base64'));
  }
 }
 // Stage only the initial bag and position. Approach, order, cancel, serve
 // and eat via the game's controls on a disconnected, query-string reload.
 await p.evaluate(`s.metLola=true;s.harvested=2;player.x=680;player.y=312;
 s.time=710;s.energy=45;add("fish");add("pechay");s.carried="fish";save()`);
 await p.context().setOffline(true);
 await p.goto(url+'?v=lila');
 await p.evaluate('clearTimeout(toastTimer);$("toast").classList.remove("show");resize();update(0);draw()');
 await check('lowEffects&&amt("pechay")===1&&s.carried==="fish"&&s.cooked===0');
 await tap(659,276);await step(60);
 await check('kitchen?.context&&!conversation&&s.time===710');
 await layout(768,1024);
 const client=await p.context().newCDPSession(p);
 const button=await p.getByRole('button',{name:'Cook sinigang'}).boundingBox();
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:button.x+32,y:button.y+20}]});
 await client.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
 await step(80);await check('!kitchen.order&&!s.cooked');
 await choice('Cook sinigang');await step(30);
 await layout(1024,768);
 await p.evaluate('advanceResidents(.499)');
 await check('kitchen.pose==="tip"&&!s.cooked&&kitchen.eat.disabled&&kitchen.cook.disabled');
 await p.tap('#closeBtn');await step(90);
 await check('!kitchen&&!uiOpen&&amt("fish")===1&&amt("pechay")===1&&s.energy===45&&s.time===710&&s.cooked===0');
 await p.setViewportSize({width:1024,height:648});
 await p.evaluate('player.x=642;player.y=318;neighbours.lila=0;resize();update(0);draw()');
 for(let i=0;i<150;i++){
  if(i)await step(4);
  if(i===16)await tap(707,277);
  if(i===31){
   await check('conversation?.id==="lila"&&s.trust.lila===1&&s.time===718');
   await shot('greeting');
  }
  if(i===45)await choice('Cook a meal');
  if(i===56){await layout(1024,648);await shot('recipe')}
  if(i===68)await choice('Cook sinigang');
  if(i===71){
   const box=await p.locator('.choice.primary').boundingBox();
   for(let j=0;j<3;j++)await p.touchscreen.tap(box.x+28,box.y+18);
  }
  if(i===82)await check('kitchen.pose==="tip"&&s.time===718&&s.energy===45&&!amt("meal")&&amt("pechay")===1');
  if(i===83)await check('kitchen.pose==="pour"&&s.time===743&&s.energy===41&&amt("meal")===1&&s.cooked===1&&!amt("fish")&&!amt("pechay")&&!s.carried');
  if(i===92)await shot('serving');
  if(i===108)await choice(/^Eat sinigang/);
  if(i===129)await p.tap('#closeBtn');
  await shot('story/'+num(i));
 }
 await check('!uiOpen&&s.time===748&&s.energy===86&&!amt("meal")&&!joyPointer&&!pressedAction');
 await p.goto(url+'?v=served');await step(1);
 await check('!kitchen&&s.time===748&&s.cooked===1&&s.energy===86&&s.trust.lila===1&&!amt("meal")&&!amt("fish")&&!amt("pechay")');
 await tap(659,276);await step(60);
 await check('kitchen.cook.disabled&&kitchen.eat.disabled&&$("soupNote").textContent.includes("pechay")');
 for(const [width,height] of [[768,1024],[390,844],[320,568],[844,390],[568,320]]){
  await layout(width,height);await shot('recipe-'+width);
 }
 await p.keyboard.press('Escape');
 await check('!uiOpen&&!joyPointer&&!pressedAction&&document.activeElement===actionButton');
 await p.context().setOffline(false);
 assert.deepEqual(errors,[]);
 await p.context().close();
 console.log('PASS offline doorway, pot route, touch cancel, 999 ms close across rotation, repeated taps, exact contact, eating, save, reload and layouts');
}
// Keep the real frame clock separate from the deterministic recording.
// Report the first sample on or after contact, without imposing a device FPS.
async function measure(browser){
 const p=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true,isMobile:true,deviceScaleFactor:2});
 await p.goto(url);
 await p.waitForFunction('lowEffects&&elapsed>0');
 await p.evaluate('player.x=680;player.y=311;resize();s.metLola=true;add("fish",6);add("pechay",6);cook(true)');
 for(const [width,height] of [[768,1024],[1024,648]]){
  await p.setViewportSize({width,height});
  const samples=[];
  for(let i=0;i<3;i++){
   await p.getByRole('button',{name:'Cook sinigang'}).tap();
   const sample=await p.evaluate(async()=>{
    const order=kitchen.order;
    let previous;
    while(!order.served){
     previous=order.ms;
     await new Promise(requestAnimationFrame);
    }
    return {previous,contact:order.ms,pose:kitchen.pose};
   });
   assert(sample.previous<1000&&sample.contact>=1000);
   if(sample.contact<1110)assert.equal(sample.pose,'pour');
   samples.push(sample.contact.toFixed(1));
   await p.waitForFunction('!kitchen.order');
  }
  console.log(width,height,'first serving frame (ms)',samples);
 }
 assert(await p.evaluate('s.cooked===6&&amt("meal")===6&&!amt("fish")&&!amt("pechay")&&s.energy===76'));
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await test(browser);await measure(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
