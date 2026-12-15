// Run the shipped browser code with read-only test probes in this response only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const {engine,start,build,plans}=require('./simulate.cjs');
const source = fs.readFileSync(__dirname+'/index.html','utf8')
  .replace('  if (showcaseDev) {',`  window.probe=()=>({bounds:zt.bounds(),d:it,clock:q?.elapsed,tool:gt,
  phase:ht.wave,audio:fe?.state,voice:Mt.volume,quality:document.querySelector('#graphics')?.value});
  if (showcaseDev) {`);
const sizes=[[320,568],[375,667],[390,844],[430,932],[768,1024],[1366,768]];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--autoplay-policy=user-gesture-required']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',err=>{console.error(err.message);errors.push(err.message)});
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(20000);
  const url='https://game.test/greed-and-graves-19/';
  await page.route(url+'**',route=>route.fulfill({body:source,contentType:'text/html'}));
  await page.goto(url);
  const click=id=>page.locator('#'+id).tap();
  const probe=()=>page.evaluate(()=>window.probe());
  const resize=async (width,height)=>{
    await page.setViewportSize({width,height});
    await page.waitForTimeout(220);
  };
  const shot=async name=>{
    if(process.env.CAPTURES)await page.screenshot({path:process.env.CAPTURES+'/'+name+'.png'});
  };
  const bounds=async(...ids)=>{
    for(const id of ids){
      const box=await page.locator('#'+id).boundingBox(), {width,height}=page.viewportSize();
      assert(box && box.x>=-1 && box.y>=-1 && box.x+box.width<=width+1 && box.y+box.height<=height+1,
        JSON.stringify([id,width,height,box]));
    }
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
  };
  await page.waitForSelector('body[data-graphics=ready]');
  assert.equal((await probe()).audio,undefined);
  for(const [w,h] of sizes)for(const [width,height] of w===1366?[[w,h]]:[[w,h],[h,w]]){
    await resize(width,height);
    await bounds('firstLesson','allModes','titleSettings','creditsLink');
    if([320,390,1366].includes(width))await shot('menu'+width);
  }
  await resize(390,844);
  await click('titleSettings');
  assert(await page.isChecked('#opt-motion'));
  await click('opt-motion');
  await click('opt-sound');
  await page.waitForFunction(()=>probe().audio==='running');
  for(const [id,value] of [['volume',29],['music',15],['ambience',10]]){
    await page.fill('#'+id,String(value));
    await page.dispatchEvent('#'+id,'change');
  }
  for(const quality of ['low','medium','high'])await page.selectOption('#graphics',quality);
  await shot('settings');
  await click('close');
  await click('menu-sound');
  await page.waitForFunction(()=>probe().audio==='suspended');
  await click('menu-sound');
  await page.waitForFunction(()=>probe().audio==='running');
  await page.reload();
  await page.waitForSelector('body[data-graphics=ready]');
  assert.equal((await probe()).audio,undefined);
  await click('titleSettings');
  for(const [id,value] of Object.entries({graphics:'high',music:'15',volume:'29',ambience:'10'}))
    assert.equal(await page.inputValue('#'+id),value);
  await click('close');
  console.log('Menu bounds, reduced motion, user activation, saved audio mix, resume and quality passed');
  const original=(await probe()).d;
  const begin=Date.now();
  await click('firstLesson');
  await click('learn-next');
  assert.match(await page.innerText('#sheetBody'),/Rogue/);
  await click('close');
  const cell=async tile=>{
    const {d,bounds:{x,y,s}}=await probe(), box=await page.locator('#map canvas').boundingBox();
    return [box.x+x+(tile%d.width+.5)*s,box.y+y+(Math.floor(tile/d.width)+.5)*s];
  };
  const tap=async tile=>page.touchscreen.tap(...await cell(tile));
  const dev=await page.context().newCDPSession(page);
  const touch=(type,...points)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
  const pinch=async()=>{
    const [x,y]=await cell(30);
    await touch('touchStart',[x,y],[x+25,y]);
    await touch('touchMove',[x-25,y],[x+50,y]);
    await touch('touchEnd');
    assert((await probe()).bounds.s > 40);
    await click('fit');
  };
  await pinch();
  assert(!(await probe()).d.tiles[30]);
  await tap(30);
  assert((await probe()).d.tiles[30]);
  for(const [tile,id] of [[33,'orc'],[28,'spikes'],[31,'common']]){
    await click('learn-next');
    assert.equal((await probe()).tool,id);
    if(tile===33){
      await shot('practice');
      const [x,y]=await cell(tile);
      await touch('touchStart',[x,y]); await touch('touchMove',[x-51,y]); await touch('touchEnd');
      await touch('touchStart',[x,y]); await touch('touchCancel');
      assert(!(await probe()).d.entities[33]);
    }
    await tap(tile);
    assert.equal((await probe()).d.entities[tile],id);
  }
  await click('invade');
  const ms=Date.now()-begin;
  assert(ms<180000);
  await page.locator('#speeds button').last().tap();
  await page.waitForSelector('body.resolved');
  await click('analysis');
  await page.waitForSelector('.lesson-result');
  await click('editResult');
  await click('learn-next');
  await tap(32);
  assert.equal((await probe()).d.entities[32],'spikes');
  await click('learn-next');
  await page.waitForSelector('#loadStarter');
  await click('loadStarter');
  console.log('Guided practice to invasion in '+ms+' ms (automation), report, second trap, campaign handoff, pinch, drag and touch cancel passed');
  for(const [w,h] of sizes)for(const [width,height] of w===1366?[[w,h]]:[[w,h],[h,w]]){
    await resize(width,height);
    await bounds('invade','mission','Monsters','floor','remove','settings','map');
    if(!await page.isVisible('#goblin'))await click('Monsters');
    await bounds('goblin');
    assert(await page.evaluate(()=>Array.from(document.querySelectorAll('#list button')).every(e=>e.scrollHeight<=e.clientHeight+2)), 'Clipped Arsenal '+width);
    if([390,844,1366,568,768].includes(width))await shot('arsenal'+width);
    await click('goblin');
    if([320,375,390,430,768,844,1366,568].includes(width))await shot('editor'+width);
    console.log(width,height,'editor, arsenal, controls passed');
  }
  await resize(390,844);
  await click('modes');
  assert.equal(await page.locator('#openLab').count(),0);
  await click('mode-classic');
  await click('close');
  assert.deepEqual((await probe()).d,original);
  await click('modes');
  const code=await page.inputValue('#code');
  assert(code.startsWith('GG2-'));
  await page.fill('#code','GG2-invalid');
  await click('importCode');
  assert.deepEqual((await probe()).d,original);
  await page.fill('#code',code);
  await click('importCode');
  assert.deepEqual((await probe()).d,original);
  await click('files');await click('save');
  if(!await page.isVisible('#load'))await click('files');
  await click('load');
  console.log('Practice isolation, lab hidden, preset code round trip, malformed code rejection and manual save/load passed');
  const old=engine(__dirname+'/../greed-and-graves-18/index.html')();
  const state=start(old,42);
  build(old,state,plans.crown);
  old.Rs(state,state.dungeon);
  await page.evaluate(data=>{localStorage.clear(); Object.assign(localStorage,data);},old.storage);
  await page.reload();
  await click('allModes');await click('campaignPlay');await click('close');
  const save=()=>page.evaluate(()=>localStorage.getItem('ronin.greeds-19.modes.campaign'));
  const prior=await save();
  await click('invade');
  await page.waitForFunction(()=>probe().clock>=200);
  await page.reload();
  assert.equal(await save(),prior);
  await click('continueGame');
  await click('close');
  assert.equal((await probe()).phase,1);
  assert.deepEqual((await probe()).d.entities,state.dungeon.entities);
  console.log('Migration from Phase 18 and mid-combat refresh restored pre-battle checkpoint without settlement');
  assert.deepEqual(errors,[]);
 } finally {await browser.close()}
})().catch(err=>{console.error(err); process.exitCode=1});
