// Capture the same simulation and camera on both editions. Run from the repo root.
'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=process.argv[2]||'bush-guardians-v3',out=process.argv[3]||'captures',scope=process.argv[4]||'all';
const serve=require('../bush-guardians/serve.cjs');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const host=await serve(()=>require('node:path').resolve(dir)),errors=[];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--enable-precise-memory-info','--js-flags=--expose-gc']});
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 const shot=async name=>{await page.screenshot({path:out+'/'+name+'.png',animations:'disabled'});console.log(name)};
 page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 try{
 await page.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(fn)});
 await page.goto(host.url);await page.evaluate(async()=>{await document.fonts.ready;profile.settings.muted=true;applySettings()});
 const stats=await page.evaluate(()=>({ua:navigator.userAgent,load:performance.getEntriesByType('navigation')[0].loadEventEnd,quality:profile.settings.quality}));
 const size=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForFunction(w=>innerWidth===w,width)};
 const scene=async(name,hero=0,wave=1,time=5.85,evo=-1,ability=false,route='',mode='story')=>{
  let info=await page.evaluate(async({hero,wave,time,evo,ability,route,mode})=>{
   const r=run=profile.run=newRun(hero,mode,profile,399);r.wave=wave;r.evo=evo;
   if(route)r.travel.pending=route;
   compute(r);startWave(r);
   if(typeof daylight!=='undefined')await daylight.load(r.region).decode();
   for(let j=0;j<Math.round(time*60);j++)step(r,1/60,.1,0);
   if(ability){special(r);for(let j=0;j<8;j++)step(r,1/60,0,0)}
   enterRun();updateHUD();draw(r,profile.settings);
   return [r.phase,r.region,r.mobs.length,r.seed,cv.width,cv.height]
  },{hero,wave,time,evo,ability,route,mode});
  assert.equal(info[0],'fight');await shot(name);assert.deepEqual(errors,[])
 };
 if(scope==='all'){
  await shot('title');await page.evaluate(()=>pickHero());await shot('select');
  await page.evaluate(()=>{home();openVillage()});await page.waitForTimeout(750);await shot('sanctuary');
  await page.reload();await page.evaluate(async()=>{await document.fonts.ready;profile.settings.muted=true;applySettings()});
 }
 await scene('grove');await scene('sword',0,1,3.4);await scene('quake',0,1,5.85,-1,true);
 await scene('king',0,19,4.5);await size(390,844);await scene('phone');
 await size(844,390);
 if(scope==='all'){
  for(let h=0;h<10;h++){
   await scene('hero-'+h,h,1,4.75);
   for(let i=0;i<3;i++)await scene('form-'+h+'-'+i,h,3,4.9,i)
  }
  for(let i=0;i<4;i++){
   await scene('region-'+i,i,i*5+1,6);
   await scene('boss-'+i,0,i*5+4,2.5);
  }
  for(const name of ['hunt','cave','market','rescue'])await scene(name,0,5,4,-1,false,name);
  await size(320,568);await scene('small');await size(768,1024);await scene('tablet');await size(1024,768);await scene('wide');
  await size(844,390)
 }
 if(scope!=='art'){
  stats.bench=await page.evaluate(async()=>{
   const records=[];
   for(const q of [1,0,2]){
    profile.settings.quality=q;resize();
    const r=run=profile.run=newRun(0,'story',profile,399);r.wave=1;startWave(r);
    for(let j=0;j<366;j++)step(r,1/60,.1,0);
    const before=JSON.stringify(r),points=[],heaps=[],intervals=[];
    let prev=0;
    for(let j=0;j<310;j++){
     if(j===10||j===155||j===309){window.gc?.();heaps.push(performance.memory.usedJSHeapSize)}
     const t=await new Promise(resolve=>requestAnimationFrame(resolve));
     const start=performance.now();
     const time=r.total;r.total+=j/60;draw(r,profile.settings);r.total=time;updateHUD();
     if(j>=10){points.push(performance.now()-start);intervals.push(t-prev)}
     prev=t
    }
    if(before!==JSON.stringify(r))throw Error('Renderer mutated save or simulation');
    const quant=a=>{a.sort((x,y)=>x-y);return [a[150],a[285]].map(x=>+x.toFixed(2))};
    records.push({q,drawMs:quant(points),frameMs:quant(intervals),heap:heaps,canvas:[cv.width,cv.height]})
   }
   return records
  });
  stats.bytes=fs.readdirSync(dir).reduce((s,n)=>s+fs.statSync(dir+'/'+n).size,0);
  fs.writeFileSync(out+'/metrics.json',JSON.stringify(stats,null,2));console.log(stats)
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
