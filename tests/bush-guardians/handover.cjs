// Run from the repository root. Use "installed" under a virtual display for
// Chromium's real desktop PWA install and relaunch. All profiles are disposable.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),serve=require('./serve.cjs');
const {tag,tree,source,temp}=require('./baseline.js'),expedition=require('./expedition.js');
const old=tree(),current=path.resolve('bush-guardians'),other=path.resolve('bush-guardians-v3');
const installed=process.argv[2]==='installed',shots=process.env.BUSH_HANDOVER_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const options={executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']};
const key='ronin.bg.wild.1',separate='ronin.bg.living-preview.1',undo='.beforeTransfer';
const read=page=>page.evaluate(()=>JSON.parse(JSON.stringify(profile)));
const stored=(page,k=key)=>page.evaluate(k=>localStorage.getItem(k),k);
async function unchanged(p,expected,label){
 assert.deepEqual(await read(p),expected,label+' loaded profile');
 assert.deepEqual(JSON.parse(await stored(p)),expected,label+' persisted profile')
}
async function ready(p,version){
 await p.waitForFunction(v=>navigator.serviceWorker.controller&&
  document.getElementById('offline')?.textContent==='Offline ready · '+v,version,{timeout:60000});
 assert((await p.title()).includes(version));
 assert(await p.locator('#patch').isHidden())
}
async function apply(p,version,beforeClick){
 await p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update()});
 await p.waitForFunction(async()=>{const r=await navigator.serviceWorker.ready;return r.waiting?.state==='installed'});
 const patch=p.locator('#patch');
 await patch.waitFor({state:'visible'});
 if(beforeClick)await beforeClick();
 let loads=0;const count=()=>loads++;
 p.on('load',count);
 await Promise.all([p.waitForEvent('load'),patch.click()]);
 await ready(p,version);
 await p.waitForFunction(async()=>{const reg=await navigator.serviceWorker.ready;return reg.active?.state==='activated'&&!reg.waiting});
 p.off('load',count);assert.equal(loads,1)
}
async function seed(p,snapshot=null){
 await p.evaluate(r=>{
  Object.assign(profile,{seeds:843,levels:[4,4,3,3,2,2],last:0,guide:false,runs:27,kills:1834,wins:6,record:402,
   unlocked:[0,1,2,3,4,5,6,7,8,9],masters:[0,1],forms:[0,1,2,4,5],bestWave:27,bestChain:33,
   talents:{0:{branch:1,leaf:2,skin:true}},target:'master1',seen:{bat:54,shade:6},saved:[0,1],cleared:[0,1],
   board:{day:today().stamp,progress:{kills:33},earned:1,evolved:[1]},daily:{'2026-01-12':{score:2250,won:true}},
   paths:['hunt','market'],works:[0,1],rivalBook:{shadowDingo:{faced:27,alphas:3,regions:15}}});
  Object.assign(profile.settings,{left:true,quality:2,assist:true,shake:false,music:false,sfx:false});
  legacyState(profile).tales[0]={part:1,n:1};
  localStorage.setItem(previousKey,exportProgress(fresh()));
  if(r){
   run=profile.run=r;enterRun();pause();
   if(page!=='pause')throw Error('Did not pause');
   panel.querySelector('[data-do="exit"]').click()
  }else{save();home()}
 },snapshot);
 const initial=await read(p);await unchanged(p,initial,'tagged initial state');return initial
}
async function floors(p){
 const results=await p.evaluate(async()=>{
  const sample=c=>{
   const w=c.width,h=c.height,pixels=c.getContext('2d').getImageData(0,0,w,h).data;
   let dark=0,n=0;
   for(let y=9;y<h;y+=19)for(let x=9;x<w;x+=19){
    const i=(y*w+x)*4;n++;if(pixels[i]+pixels[i+1]+pixels[i+2]<24)dark++
   }
   return dark/n
  };
  const r=newRun(0,'story',fresh(),90001),results=[];
  for(let k=0;k<4;k++){
   if(k){
    r.wave=5*k-1;compute(r);startWave(r);draw(r,profile.settings);
    waveEnd(r);if(r.phase!=='region')throw Error('Missing handoff');
    takeChoice(r,0)
   }
   let dark=0;
   for(let i=0;i<26;i++){
    draw(r,profile.settings);
    if(r.region!==k)throw Error('Wrong region');
    dark=Math.max(dark,sample(cv),sample(arena.canvas));
    await new Promise(resolve=>requestAnimationFrame(resolve))
   }
   if(!arena.painted||dark>=.02)throw Error('Black or unfinished floor '+k+' '+dark);
   results.push(dark)
  }
  return results
 });
 console.log('Offline 26 frames per region, maximum dark pixel fractions',results)
}
async function resume(p,before,reference,label){
 const r=before.run;
 await p.click('#begin');
 await p.click('[data-do="go"]');
 const actual=await p.evaluate(()=>JSON.parse(JSON.stringify(run)));
 assert.deepEqual(actual,r,label+' resume');
 const {result}=await p.evaluate(expedition,{snapshot:actual});
 assert.deepEqual(result,reference,label+' final state');
 assert.equal(result.phase,'won');
 console.log(label,'wave',r.wave+1,'HP',r.p.hp,'kills',r.kills,'gift types',Object.keys(r.buffs).length,'full state identical, finished',result.phase)
}
function legacy(){
 const code=source(tree('a1965b4'));
 const api=new Function('$',code+'\nreturn {fresh,newRun,step}')(()=>null);
 const p=api.fresh();p.seeds=243;p.levels[0]=3;p.unlocked.push(3);p.guide=false;
 const r=p.run=api.newRun(1,'story',p,42);
 for(let i=0;i<411;i++)api.step(r,1/60,.15,0);
 return JSON.parse(JSON.stringify(p))
}
async function launchApp(cdp,ctx,url){
 const pending=ctx.waitForEvent('page');
 await cdp.send('PWA.launch',{manifestId:url});
 const app=await pending;await app.waitForLoadState();
 await app.waitForFunction(()=>matchMedia('(display-mode: standalone)').matches);
 return app
}
async function coexist(ctx,p,peer,before,oldPreview){
 await apply(peer,'v3.0 Preview 9');
 await unchanged(p,before,'both game paths');
 assert.equal(await stored(p,separate),oldPreview);
 assert.equal(await peer.locator('#handover a').textContent(),'v3 is now the main game');
 assert.equal(await peer.locator('#handover a').getAttribute('href'),'../bush-guardians/');
 const data=JSON.parse(oldPreview);
 for(const [width,height] of [[320,568],[390,844],[844,390],[820,1180],[1366,768]]){
  await peer.setViewportSize({width,height});
  await peer.waitForFunction(w=>innerWidth===w,width);
  if(shots)await peer.screenshot({path:path.join(shots,'handover-'+width+'.png')})
  assert(await peer.evaluate(()=>['#handover a','#exportPreview','#begin','#gear','#help','#missions','#sanctuary'].every(s=>{
   const e=document.querySelector(s),b=e.getBoundingClientRect();
   return b.top>=0&&b.bottom<=innerHeight&&b.left>=0&&b.right<=innerWidth&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
  })),width+' handover controls obstructed');
 }
 const [download]=await Promise.all([peer.waitForEvent('download'),peer.click('#exportPreview')]);
 const file=await download.path(),text=fs.readFileSync(file,'utf8');
 assert.deepEqual(JSON.parse(text).profile,data);
 const review=async()=>{
  await p.click('#gear');await p.click('[data-do="transfer"]')
 };
 const upload=()=>p.setInputFiles('#readSave',{name:'saved.json',mimeType:'application/json',buffer:Buffer.from(text)});
 await review();await upload();await p.waitForSelector('[data-do="confirm"]');
 const backup=await stored(p,key+undo);
 await unchanged(p,before,'before confirmation');
 await p.click('[data-do="cancel"]');await unchanged(p,before,'cancelled import');
 assert.equal(await stored(p,key+undo),backup);
 await upload();await p.click('[data-do="confirm"]');
 await unchanged(p,data,'approved import');
 assert.deepEqual(JSON.parse(await stored(p,key+undo)).profile,before);
 await review();await p.click('[data-do="undo"]');await p.click('[data-do="confirm"]');
 await unchanged(p,before,'undo import');
 assert.equal(await stored(p,separate),oldPreview);
 await ctx.setOffline(true);await peer.reload();await ready(peer,'v3.0 Preview 9');
 assert.deepEqual(await read(peer),data);
 await p.reload();await ready(p,'v3.0');await unchanged(p,before,'independent offline caches');
 console.log('Both paths, title link, export, cancel, confirmation, undo backup and independent offline saves passed')
}
async function handover(browser,label,scenes){
 let dir=old,previewDir=tree(tag,'bush-guardians-v3');
 const host=await serve(()=>dir,()=>previewDir);
 const ctx=installed?await chromium.launchPersistentContext('',{...options,headless:false}):
  await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];
 ctx.setDefaultTimeout(45000);
 ctx.on('page',p=>{
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 });
 await ctx.addInitScript(()=>{
  // Stop only the automatic game loop. Steps, input, worker and network remain real.
  const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(fn)
 });
 const url=host.url;
 let p=await ctx.newPage(),peer,oldPreview,cdp;
 try{
  console.log('Starting',label);
  await p.goto(url);await ready(p,'v2.11');
  assert.deepEqual(await p.evaluate(()=>[keyName,previousKey]),[key,key+undo]);
  if(installed){
   cdp=await ctx.browser().newBrowserCDPSession();
   const manifestId=url;
   await cdp.send('PWA.install',{manifestId,installUrlOrBundleUrl:url});
   await cdp.send('PWA.changeAppUserSettings',{manifestId,displayMode:'standalone'});
   const app=await launchApp(cdp,ctx,url);await p.close();p=app;await ready(p,'v2.11')
  }
  if(!Object.keys(scenes).length){
   const generated=await p.evaluate(expedition,{seed:90001});
   assert.equal(generated.result.phase,'won');assert.equal(Object.keys(generated.scenes).length,12);
   Object.assign(scenes,generated.scenes)
  }
  let expected,reference;
  if(label==='new'){
   assert.equal(await stored(p),null);expected=await read(p);
   assert.equal(expected.seeds,0);assert.equal(expected.run,null)
  }else if(label==='legacy'){
   const raw=legacy();
   await p.evaluate(raw=>localStorage.setItem(keyName,JSON.stringify(raw)),raw);
   await p.reload();await ready(p,'v2.11');
   expected=await read(p);
   assert.deepEqual(expected,{...raw,assistLosses:0})
  }else{
   const snapshot=scenes[label]||(['installed','rollback','tabs','offline','separate'].includes(label)?scenes.rival1:null);
   expected=await seed(p,snapshot);
   if(scenes[label]){
    const k=Number(label.at(-1)),r=expected.run;
    assert.equal(r.region,k);assert.equal(r.phase,'fight');assert(r.kills>0&&Object.keys(r.buffs).length>0);
    if(!label.startsWith('rival'))assert(r.activeBoss&&r.mobs.some(e=>e.boss&&e.hp>0&&e.arm<=0));
    if(!label.startsWith('boss'))assert(r.mobs.some(e=>e.hunt&&e.hp>0&&e.arm<=0));
    reference=(await p.evaluate(expedition,{snapshot:r})).result;
    assert.equal(reference.phase,'won')
   }
  }
  const originalUndo=await stored(p,key+undo);
  if(label==='tabs'){
   peer=await ctx.newPage();await peer.goto(url);await ready(peer,'v2.11');
   await unchanged(peer,expected,'second v2.11 tab');
   // Only the second tab has the latest progress. The first must never
   // get the legacy Apply button with a stale profile in memory.
   await peer.evaluate(()=>{profile.seeds+=87;profile.settings.large=!profile.settings.large;save()});
   const latest=await read(peer);
   assert.equal(latest.seeds,expected.seeds+87);
   await unchanged(peer,latest,'progress saved by second tab');
   assert.deepEqual(await read(p),expected);
   expected=latest;
   dir=current;
   await p.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update()});
   await p.waitForFunction(async count=>{
    const name=(await caches.keys()).find(k=>k.endsWith('3.0.0-release-input4'));
    return name&&(await (await caches.open(name)).keys()).length===count
   },fs.readdirSync(current).length);
   const deferred=async tab=>{
    assert(await tab.isHidden('#patch'));
    assert(await tab.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return !r.waiting&&r.installing?.state==='installing'}));
    assert.deepEqual(JSON.parse(await stored(tab)),expected)
   };
   await deferred(peer);await peer.close();
   await p.waitForTimeout(1300);await deferred(p);
   await p.reload();await p.waitForSelector('#begin [data-px=Continue]');
   await unchanged(p,expected,'reopened with latest save')
  }
  if(label==='separate'){
   peer=await ctx.newPage();await peer.goto(url.replace('bush-guardians/','bush-guardians-v3/'));
   await ready(peer,'v3.0 Preview 9');
   assert.equal(await peer.evaluate(()=>keyName),separate);assert.equal(await stored(peer,separate),null);
   await peer.evaluate(()=>{
    profile.seeds=1729;profile.unlocked.push(5);profile.guide=false;
    const r=profile.run=newRun(1,'story',profile,90001);r.wave=1;startWave(r);
    for(let i=0;i<310;i++)step(r,1/60,.1,0);
    save();home()
   });
   oldPreview=await stored(peer,separate);
   assert(JSON.parse(oldPreview).run.mobs.some(e=>e.hunt));
   await unchanged(p,expected,'separate v2.11 and old preview')
  }
  if(label==='offline'){
   await ctx.setOffline(true);dir=current;
   await p.reload();await ready(p,'v2.11');await unchanged(p,expected,'offline during release');
   await ctx.setOffline(false)
  }
  if(label==='interrupted'){
   // Break a required download. The still-active old cache must be complete.
   const handle=host.listeners('request')[0];
   let missed=0;
   host.removeListener('request',handle);
   const fail=(req,res)=>{if(req.url.endsWith('/marsh.webp')){missed++;res.writeHead(503).end()}else handle(req,res)};
   host.on('request',fail);dir=current;
   await p.evaluate(async()=>{
    const r=await navigator.serviceWorker.ready;await r.update();
    const sw=r.installing;
    if(sw&&sw.state!=='redundant')await new Promise(resolve=>sw.addEventListener('statechange',()=>{if(sw.state==='redundant')resolve()}))
   });
   assert(missed);assert(await p.isHidden('#patch'));
   await ctx.setOffline(true);await p.reload();await ready(p,'v2.11');await unchanged(p,expected,'interrupted install');
   host.removeListener('request',fail);host.on('request',handle);
   await ctx.setOffline(false)
  }
  dir=current;previewDir=other;
  if(label==='tabs'){
   // A second window can also open after the waiting worker is ready.
   await apply(p,'v3.0',async()=>{
    peer=await ctx.newPage();await peer.goto(url);
    assert((await peer.title()).includes('v2.11'));
    await unchanged(peer,expected,'window opened after download')
   })
  }else await apply(p,'v3.0');
  await unchanged(p,expected,label);
  assert.equal(await stored(p,key+undo),originalUndo,'undo slot changed');
  assert.deepEqual(await p.evaluate(()=>[keyName,previousKey]),[key,key+undo]);
  if(label==='tabs'){
   await peer.reload();await ready(peer,'v3.0');await unchanged(peer,expected,'other upgraded tab');
   await p.evaluate(()=>{profile.settings.large=!profile.settings.large;save()});
   const newer=await read(p);
   await peer.evaluate(()=>{profile.settings.shake=!profile.settings.shake;save()});
   assert.equal(await peer.evaluate(()=>saveAvailable),false,'stale writer accepted');
   await unchanged(p,newer,'protected against stale write');
   await peer.reload();await ready(peer,'v3.0');await unchanged(peer,newer,'updated second tab')
  }else if(label==='separate'){
   await coexist(ctx,p,peer,expected,oldPreview)
  }else if(label==='rollback'){
   // Genuine post-upgrade progress. Only change the tagged worker's revision.
   await p.click('#begin');await p.click('[data-do="go"]');
   await p.evaluate(()=>{
    for(let i=0;i<334;i++)step(run,1/60,.2,.1);
    pause();panel.querySelector('[data-do="exit"]').click()
   });
   const latest=await read(p);assert(latest.run.total>expected.run.total);
   await unchanged(p,latest,'before rollback');
   dir=path.join(temp,'rollback');fs.cpSync(old,dir,{recursive:true});
   const sw=path.join(dir,'sw.js');
   fs.writeFileSync(sw,fs.readFileSync(sw,'utf8').replace('2.11.0-release-input4','3.0.1-rollback-2.11-input4'));
   await apply(p,'v2.11');await unchanged(p,latest,'rollback');
   await ctx.setOffline(true);await p.reload();await ready(p,'v2.11');
   await unchanged(p,latest,'offline rollback');assert.equal(await stored(p,key+undo),originalUndo);
   assert(await p.evaluate(async()=>(await caches.keys()).some(k=>k.endsWith('3.0.1-rollback-2.11-input4'))));
   await p.click('#begin');await p.click('[data-do="go"]');
   assert.deepEqual(await p.evaluate(()=>JSON.parse(JSON.stringify(run))),latest.run)
  }else{
   await ctx.setOffline(true);
   if(installed){
    assert(await p.evaluate(()=>matchMedia('(display-mode: standalone)').matches));
    await p.close();p=await launchApp(cdp,ctx,url)
   }else await p.reload();
   await ready(p,'v3.0');await unchanged(p,expected,label+' offline');
   if(label==='offline'){await floors(p);await unchanged(p,expected,label+' after all regions')}
   if(reference)await resume(p,expected,reference,label)
  }
  assert.deepEqual(errors,[]);console.log(label,'passed')
 }finally{
  if(cdp)await cdp.send('PWA.uninstall',{manifestId:url}).catch(()=>{});
  await ctx.close();host.close()
 }
}
(async()=>{
 const b=installed?null:await chromium.launch(options);
 const labels=['normal','new','legacy','offline','interrupted','tabs','separate','rollback'];
 for(let i=0;i<4;i++)labels.push('rival'+i,'boss'+i,'combined'+i);
 const scenes={};
 try{for(const label of process.argv.length>2?process.argv.slice(2):labels)await handover(b,label,scenes)}
 finally{await b?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
