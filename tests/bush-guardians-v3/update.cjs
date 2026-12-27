// Run with PREVIOUS_DIST=/path/to/previous/game to test an earlier preview upgrade.
// Otherwise simulate an older worker in a temporary copy of the current game.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {chromium}=require('playwright'),serve=require('../bush-guardians/serve.cjs');
const current=fs.existsSync(path.join(__dirname,'../dist/app.js'))?path.resolve(__dirname,'../dist'):path.resolve(__dirname,'../../bush-guardians-v3');
const launch=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{};
async function test(){
 let dir=current,previous=process.env.PREVIOUS_DIST,temp;
 const server=await serve(()=>dir);
 let browser;
 try{
  if(!previous){
   temp=fs.mkdtempSync(path.join(os.tmpdir(),'bg-update-'));
   previous=path.join(temp,'previous');
   fs.cpSync(current,previous,{recursive:true});
   const worker=path.join(previous,'sw.js');
   fs.writeFileSync(worker,fs.readFileSync(worker,'utf8').replace(/version=prefix\+'[^']+'/, "version=prefix+'old-test'"))
  }
  browser=await chromium.launch(launch);
  const errors=[];
  async function open(){
   const page=await browser.newPage();
   page.setDefaultTimeout(20000);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await page.addInitScript(()=>{
    window.sawUpdate=false;
    new MutationObserver(()=>{if(document.querySelector('#patch:not([hidden])'))window.sawUpdate=true})
     .observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})
   });
   await page.goto(server.url);
   await page.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#offline').textContent.includes('Offline ready'));
   return page
  }
  const fresh=await open();
  assert.equal(await fresh.evaluate(()=>window.sawUpdate),false);
  assert.equal(await fresh.locator('#patch').isHidden(),true);
  const version=await fresh.locator('#offline').textContent();
  assert.match(version,/v3\.0 Preview 9$/);
  console.log('First install',version,'with no update prompt');
  await fresh.close();
  dir=previous;
  const page=await open();
  // A returning client starts under its active worker, with the same
  // registration the previous version obtained in offline().
  await page.reload();
  await page.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#offline').textContent.includes('Offline ready'));
  assert(await page.locator('#patch').isHidden());
  const before=await page.evaluate(()=>{
   profile.guide=false;profile.settings.muted=true;profile.seeds=381;
   profile.levels=[1,2,0,0,0,0];profile.unlocked.push(3);
   chosen=1;selectedMode='story';beginRun();
   for(let i=0;i<550;i++)step(run,1/60,Math.cos(i/64),Math.sin(i/64));
   // Keep the real mid-run health, gear, kills and live pack across the update.
   if(typeof naturalRivals!=='undefined'){
    run.wave=1;startWave(run);
    for(let i=0;i<360&&!run.mobs.some(e=>e.hunt&&e.arm<=0);i++)step(run,1/60,.1,0)
   }
   run.p.inv=0;hurt(run,2);
   pause();home();
   return JSON.parse(localStorage.getItem(keyName))
  });
  const hunters=before.run.mobs.filter(e=>e.hunt);
  if(before.run.wave===1)assert(hunters.some(e=>e.arm<=0&&e.hp>0));
  assert(before.run.kills>0&&before.run.p.hp<before.run.p.max);
  // Some old clients display the false prompt after first installation.
  // Verify that an actual waiting worker exists before clicking it.
  dir=current;
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
  await page.waitForFunction(async()=>{const reg=await navigator.serviceWorker.ready;return reg.active?.state==='activated'&&reg.waiting?.state==='installed'});
  const button=page.locator('#patch');
  await button.waitFor({state:'visible'});
  console.log('Update ready',await page.evaluate(()=>[document.querySelector('#offline').textContent,document.querySelector('#patch').hidden]));
  await Promise.all([page.waitForEvent('load'),button.click()]);
  await page.waitForFunction(v=>document.querySelector('#offline').textContent===v,version);
  await page.waitForFunction(async()=>{const reg=await navigator.serviceWorker.ready;return reg.active?.state==='activated'&&!reg.waiting});
  assert(await button.isHidden());
  await page.context().setOffline(true);
  await page.reload();
  assert.equal(await page.evaluate(()=>profile.assistLosses),0);
  await page.locator('#begin').click();
  const after=await page.evaluate(()=>{
   const saved=profile.run;
   document.querySelector('#panel [data-do="go"]').click();
   return {hunters:run.mobs.filter(e=>e.hunt),hp:run.p.hp,kills:run.kills,seed:run.seed,hero:run.hero,mode:run.mode,
    time:run.total,identical:saved===run,runSeeds:run.seeds,runLevels:run.levels,
    seeds:profile.seeds,levels:profile.levels,unlocked:profile.unlocked}
  });
  const r=before.run;
  assert.deepEqual(after,{hunters,hp:r.p.hp,kills:r.kills,seed:r.seed,hero:r.hero,mode:r.mode,time:r.total,
   identical:true,runSeeds:r.seeds,runLevels:r.levels,
   seeds:before.seeds,levels:before.levels,unlocked:before.unlocked});
  assert.deepEqual(errors,[]);
  console.log('Applied waiting update, reopened offline and resumed:',after)
 }finally{
  if(browser)await browser.close();
  server.close();
  if(temp)fs.rmSync(temp,{recursive:true,force:true})
 }
}
test().catch(e=>{console.error(e);process.exitCode=1});
