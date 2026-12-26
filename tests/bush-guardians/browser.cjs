// node tests/browser.cjs [chromium|webkit] with Playwright installed.
// CHROMIUM_PATH may point at a system browser. Set BUSH_SHOTS to an existing
// temporary directory for visual review. All saves use isolated browser contexts.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const playwright=require('playwright'),serve=require('./serve.cjs');
const engine=process.argv[2]||'chromium',dist=path.resolve(__dirname,'../dist');
const game=fs.existsSync(path.join(dist,'app.js'))?dist:path.resolve(__dirname,'../../bush-guardians');
const legacy=require('./legacy.json');
const sizes=[[320,568],[390,844],[844,390],[1366,768],[768,1024],[1024,768]];
async function check(browser,url,[width,height],embed=false){
 const touch=width!==1366,label=width+'x'+height+(embed?'-frame':'');
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
 const tab=await context.newPage(),errors=[];
 tab.on('pageerror',e=>errors.push(e.stack||e.message));
 tab.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 tab.setDefaultTimeout(8000);
 try{
  await tab.goto(embed?new URL('/frame',url).href:url);
  const f=embed?tab.frames().find(o=>o.url()===url):tab.mainFrame();
  const el=s=>f.locator(s.startsWith('#')?s:'[data-do="'+s+'"]');
  const press=s=>touch?el(s).tap():el(s).click();
  const shot=async name=>{
   if(process.env.BUSH_SHOTS)await tab.screenshot({path:path.join(process.env.BUSH_SHOTS,label+'-'+name+'.png')})
  };
  const isPage=async name=>{
   const result=await f.evaluate(()=>[page,panel.clientWidth,panel.scrollWidth]);
   assert.equal(result[0],name,label+' expected '+name);
   assert(result[2]<=result[1]+1,label+' horizontal overflow in '+name)
  };
  await f.waitForFunction(()=>typeof profile!=='undefined'&&profile);
  await f.evaluate(async()=>{await document.fonts.ready});
  await isPage('home');await shot('home');
  await press('#help');await isPage('rules');
  const help=await el('#panel').innerText();
  for(const key of ['WASD','Shift','Space'])assert.equal(help.includes(key),!touch,label+' help '+key);
  if(touch)assert.match(help,/on-screen.*dodge.*special/i);
  await shot('help');await press('go');
  await press('#gear');await isPage('settings');
  // Check scrolling and editable fields without importing a save.
  const scroll=await f.evaluate(()=>{
   panel.scrollTop=panel.scrollHeight;
   return [panel.scrollTop,panel.scrollHeight-panel.clientHeight]
  });
  assert(Math.abs(scroll[0]-scroll[1])<2);
  if(height<=568)assert(scroll[0]>0);
  await press('transfer');await el('#panel summary').click();
  await el('#transferCode').fill('Save text');await tab.keyboard.press('Space');
  assert.equal(await el('#transferCode').inputValue(),'Save text ');
  await press('done');await press('done');
  await f.evaluate(()=>{profile.settings.quality=0;profile.settings.muted=true;applySettings()});
  await press('#begin');await isPage('select');await press('h1');await press('pick');await isPage('mode');
  await press('story');await isPage('rules');await press('go');await isPage('fight');
  await f.waitForFunction(()=>run.total>0);
  await shot('play');
  for(const id of ['stick','dash','power','pause','heroBar']){
   const b=await el('#'+id).boundingBox();
   assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,label+' '+id+' out of bounds')
  }
  if(touch&&engine==='chromium')await twoFingers(tab,f,width,height);
  else if(!touch){
   await tab.keyboard.down('ArrowRight');await tab.keyboard.press('Space');await tab.keyboard.press('Shift');
   await tab.keyboard.up('ArrowRight');
   assert.deepEqual(await f.evaluate(()=>[run.specials,run.dodges,Object.keys(held).length]),[1,1,0])
  }
  await f.evaluate(()=>{run.broken=1});
  await press('#pause');await isPage('pause');
  assert.match(await el('#panel').innerText(),/1 object smashed/);
  assert.equal(await el('#panel .forgeLine').count(),0);
  await shot('pause');
  if(embed)return console.log(label,'help, controls, text entry and pause passed');
  // Replay a seeded opening wave with the real step loop before injecting an offer.
  await press('go');
  await f.evaluate(()=>{
   run=profile.run=newRun(run.hero,run.mode,profile,1729);
   for(let i=0;i<2400&&run.phase==='fight';i++){
    if(run.mobs.length)special(run);
    step(run,1/60,Math.cos(run.clock),Math.sin(run.clock))
   }
   if(run.phase!=='gift')throw Error('Opening wave ended in '+run.phase);
   run.choices=['spark','speed','life'];intermission()
  });
  await isPage('between');
  assert.equal(await el('#panel .forgeLine,#panel .combine').count(),0);
  assert.doesNotMatch(await el('#panel').innerText(),/Thunderang/);
  await press('c1');await isPage('fight');
  // Resume a real mid-wave save with nonzero kills and missing HP. Snapshot
  // at the Resume click, before the next animation frame can apply damage.
  const before=await f.evaluate(()=>{
   for(let i=0;i<120;i++)step(run,1/60,.5,0);
   run.p.inv=0;hurt(run,2);pause();
   return [run.p.hp,run.kills,run.wave,run.hero,run.mode]
  });
  assert(before[0]<10&&before[1]>0);
  await tab.reload();await press('#begin');await isPage('resume');
  const resumed=await f.evaluate(()=>{
   panel.querySelector('[data-do=go]').click();
   return [run.p.hp,run.kills,run.wave,run.hero,run.mode]
  });
  assert.deepEqual(resumed,before);
  await f.evaluate(()=>{run.wave=2;run.phase='evolve';intermission()});
  assert.equal(await el('#panel .forgeLine,#panel .combine').count(),0);
  await press('c0');await press('#pause');
  assert.match(await el('#panel .forgeLine').innerText(),/Storm spark unlocks Thunderang/);
  await press('go');
  await f.evaluate(()=>{waveEnd(run);run.choices=['spark','speed','life'];intermission()});
  assert.match(await el('#panel .combine').innerText(),/Thunderang/);
  await press('c0');await isPage('fight');
  // Fixture wins/losses use the production finale, banking and retry handlers.
  await finish(f,'lost');await isPage('end');
  await el('again').scrollIntoViewIfNeeded();await shot('results');
  assert.equal(await el('#panel .primary').textContent(),'Retry');
  assert.equal(await el('change').textContent(),'Change guardian');
  const paid=await f.evaluate(()=>[profile.seeds,profile.runs,profile.kills]);
  await press('again');await isPage('fight');
  assert.deepEqual(await f.evaluate(()=>[run.hero,run.mode,run.wave,profile.seeds,profile.runs,profile.kills]),[1,'story',0,...paid]);
  assert.deepEqual(await f.evaluate(()=>{
   const p=JSON.parse(localStorage.getItem(keyName));
   return [p.run.hero,p.run.mode,p.run.wave,p.seeds,p.runs,p.kills]
  }),[1,'story',0,...paid]);
  await finish(f,'lost');await press('change');await isPage('select');
  assert.equal(await el('h1').getAttribute('aria-pressed'),'true');
  await press('h2');await press('pick');await press('quick');await isPage('fight');
  await press('#pause');await tab.reload();await press('#begin');await press('go');
  await finish(f,'won');await isPage('end');
  await el('again').scrollIntoViewIfNeeded();await shot('win');
  assert.equal(await el('#panel .primary').textContent(),'Play again');
  assert.equal(await el('change').textContent(),'Change guardian');
  const won=await f.evaluate(()=>[profile.seeds,profile.runs,profile.quick]);
  await press('again');await isPage('fight');
  assert.deepEqual(await f.evaluate(()=>[run.hero,run.mode,run.wave,profile.seeds,profile.runs,profile.quick]),[2,'quick',0,...won]);
  if(!touch)await specialFlows(f,press,isPage);
  await f.evaluate(data=>{home();localStorage.setItem(keyName,JSON.stringify(data))},legacy);
  await tab.reload();await press('#begin');await isPage('resume');
  assert.deepEqual(await f.evaluate(()=>[profile.seeds,profile.levels,profile.unlocked,profile.run.p.hp,profile.run.kills]),
   [legacy.seeds,legacy.levels,legacy.unlocked,legacy.run.p.hp,legacy.run.kills]);
  await press('go');await f.waitForFunction(()=>run.total>2.05);await press('#pause');await isPage('pause');
  assert.match(await el('#panel').innerText(),/0 objects smashed/);
  console.log(label,'passed, mid-wave HP/kills',before[0],before[1])
 }finally{
  await context.close();
  assert.deepEqual(errors,[],label+' console or page errors: '+errors.join('\n'))
 }
}
async function finish(f,phase){
 const previous=await f.evaluate(outcome=>{
  const old=[profile.seeds,profile.runs,profile.kills,run.kills];
  run.seeds+=7;
  if(outcome==='won'){run.wave=4;startWave(run);waveEnd(run)}
  else run.p.hp=0;
  return old
 },phase);
 await f.waitForFunction(()=>page==='end'||page==='trialresult');
 const result=await f.evaluate(()=>[profile.seeds,profile.runs,profile.kills,run.paid,run.phase,profile.run,!!run.trial]);
 const [wallet,runs,kills,defeats]=previous,payout=result[3];
 assert.deepEqual(result,[wallet+payout,runs+Number(!result[6]),kills+(result[6]?0:defeats),payout,phase,null,result[6]]);
 if(!result[6])assert(payout>=7)
}
async function specialFlows(f,press,isPage){
 for(const kind of ['daily','weekly','trial']){
  await f.evaluate(mode=>{
   home();profile.run=null;selectedMode=mode;
   if(mode==='trial'){
    profile.unlocked.push(4);run=createGuardianTrial(4);enterRun()
   }else beginRun()
  },kind);
  await finish(f,'lost');
  assert.equal(await f.locator('[data-do="change"]').count(),0);
  await press(kind==='trial'?'next':'again');
  await isPage(kind==='trial'?'guardiantrial':kind)
 }
}
async function twoFingers(tab,f,width,height){
 const cdp=await tab.context().newCDPSession(tab);
 const event=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const [move,power]=await Promise.all(['#stick','#power'].map(async(s,id)=>{
  const b=await f.locator(s).boundingBox();
  return {x:b.x+b.width/2,y:b.y+b.height/2,id:id+1}
 }));
 await event('touchStart',move);move.x+=24;await event('touchMove',move);
 await event('touchStart',move,power);
 await f.waitForFunction(()=>axis.x>0&&run.specials===1);
 await event('touchCancel');
 await f.waitForFunction(()=>axis.id===null&&axis.x===0);
 // Two rapid taps must not zoom or cause extra casts during cooldown.
 await tab.touchscreen.tap(power.x,power.y);
 await tab.touchscreen.tap(power.x,power.y);
 assert.deepEqual(await f.evaluate(()=>[visualViewport.scale,run.specials]),[1,1]);
 await event('touchStart',move);
 await f.waitForFunction(()=>axis.id!==null);
 await tab.setViewportSize({width:height,height:width});
 await f.waitForFunction(()=>axis.id===null&&input.x===0);
 await event('touchCancel');
 await tab.setViewportSize({width,height});
 await f.waitForFunction(size=>innerWidth===size,width);
 await cdp.detach()
}
(async()=>{
 const server=await serve(()=>game);
 let browser;
 try{
  browser=await playwright[engine].launch(engine==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  console.log(engine,browser.version());
  for(const viewport of sizes)await check(browser,server.url,viewport);
  await check(browser,server.url,[390,844],true)
 }finally{if(browser)await browser.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
