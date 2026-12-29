// Private origin with two successive worker revisions. Never touches a player's storage.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const http=require('node:http'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir='/roots-of-the-barrio/';
let revision=0;
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/probe'){
  res.setHeader('Content-Type','text/html');
  return res.end('<title>Update observer outside the worker scope</title>');
 }
 if(url.pathname==='/embed'){
  res.setHeader('Content-Type','text/html');
  return res.end('<iframe width="844" height="390" src="'+dir+'"></iframe>');
 }
 let file=url.pathname.slice(dir.length)||'index.html';
 const type={png:'image/png',html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json'}[file.split('.').at(-1)];
 if(!url.pathname.startsWith(dir)||!type||!fs.existsSync(__dirname+'/'+file)){
  res.writeHead(404);return res.end();
 }
 res.setHeader('Content-Type',type);
 res.setHeader('Cache-Control','no-store');
 let body=fs.readFileSync(__dirname+'/'+file);
 if(file==='sw.js'&&revision)body=body.toString().replace('roots-barrio-v1-',revision===1?'roots-barrio-v1-update-':'roots-barrio-v1-fresh-');
 res.end(body);
});
// Poll resolved values. A Promise returned by a predicate must not be
// mistaken for the worker actually finishing its install or activation.
async function waitForWorker(page,condition){
 const deadline=Date.now()+12000;
 while(!await page.evaluate(condition,dir)){
  assert(Date.now()<deadline,'Timed out waiting for worker transition');
  await new Promise(resolve=>setTimeout(resolve,40));
 }
}
async function test(browser){
 const root='http://127.0.0.1:'+server.address().port;
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];
 ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 let p=await ctx.newPage();
 const ready=async()=>p.waitForFunction(()=>navigator.serviceWorker.controller&&elapsed>0);
 await p.goto(root+dir);await ready();
 assert.equal(await p.evaluate(async()=>(await navigator.serviceWorker.ready).scope),root+dir);
 assert(await p.evaluate(async()=>{
  await caches.open('sibling-test');
  const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('roots-barrio-v1-')));
  const urls=(await cache.keys()).map(r=>r.url);
  return [...document.querySelectorAll('[src],link[href]')].every(e=>urls.includes(e.src||e.href))&&
    Object.values(FRAMES).every(([x,y,w,h])=>x>=0&&y>=0&&x+w<=atlas.naturalWidth&&y+h<=atlas.naturalHeight);
 }));
 const cdp=await ctx.newCDPSession(p);
 const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const plot=await p.evaluate(()=>({x:(240-camera.x)*zoom,y:(385-camera.y)*zoom,id:1}));
 await touch('touchStart',[plot]);await touch('touchCancel',[]);
 assert(await p.evaluate('!path.length&&!s.harvested'));
 await p.touchscreen.tap(plot.x,plot.y);
 await p.waitForFunction('s.harvested===1');
 const stick={x:80,y:730,id:2},action={x:340,y:740,id:3};
 await touch('touchStart',[stick]);await touch('touchStart',[stick,action]);
 assert(await p.evaluate('joy.x>0 && RoninMobileInput.active.activePointers===2'));
 await touch('touchCancel',[]);
 assert(await p.evaluate('joy.x===0 && joyPointer===null && s.harvested===1 && !uiOpen'));
 for(const type of ['blur','orientationchange','lostpointercapture']){
  await touch('touchStart',[stick]);
  await p.evaluate(type=>{
   if(type==='lostpointercapture')$('joystick').dispatchEvent(new PointerEvent(type,{pointerId:joyPointer}));
   else window.dispatchEvent(new Event(type));
  },type);
  assert(await p.evaluate('joy.x===0 && joyPointer===null'));
  await touch('touchCancel',[]);
 }
 await p.evaluate('shop()');
 await p.getByText(/Talong seeds/).tap();
 assert(await p.evaluate('amt("seed_talong")===1 && s.coins===137'));
 await p.click('#closeBtn');await p.click('#inventoryBtn');
 assert(await p.evaluate('document.querySelectorAll(".item .pixel").length===4'));
 await p.click('#closeBtn');
 await ctx.setOffline(true);
 await p.goto(root+dir+'?v=cold-query');await ready();
 assert(await p.evaluate('s.harvested===1 && amt("seed_talong")===1 && atlas.naturalWidth===512 && ground.naturalWidth===W'));
 assert(await p.evaluate(async()=> (await fetch('./art/lane.png?v=2')).ok && !(await fetch('../sibling.js').catch(()=>null))));
 await p.evaluate('moveTo(plots[2],plots[2])');
 await p.waitForFunction('s.plots[2].watered');
 await p.reload();await ready();
 assert(await p.evaluate('s.plots[2].watered'));
 await p.tap('[data-tool=hoe]');
 const lastBed=await p.evaluate(()=>({x:(plots[6].x-camera.x)*zoom,y:(plots[6].y-camera.y)*zoom}));
 await p.touchscreen.tap(lastBed.x,lastBed.y);
 await p.waitForFunction('s.plots[6].tilled&&!work',null,{timeout:4500});
 await p.tap('[data-tool=seed]');
 await p.tap('#actionBtn');
 await p.getByRole('button',{name:/^Talong/}).tap({timeout:2500});
 await p.waitForFunction('s.plots[6].crop==="talong"',null,{timeout:2000});
 await p.goto(root+dir+'?v=sown');await ready();
 assert(await p.evaluate('s.plots[6].crop==="talong"&&!amt("seed_talong")&&!work'));
 await p.evaluate('player.x=86;player.y=356;selectTool("hand");resize();update(0)');
 await p.tap('#actionBtn');
 await p.waitForFunction('s.gathered.bamboo0&&!work');
 await p.evaluate('player.x=736;player.y=488;resize();update(0)');
 await p.tap('[data-tool=rod]');
 await p.tap('#actionBtn');
 await p.waitForFunction(()=>{if(readyToReel()&&inZone(work.pos)){$('actionBtn').click();return true}});
 await p.waitForFunction('s.fishCaught===1');
 await p.goto(root+dir+'?v=river');await ready();
 assert(await p.evaluate('s.gathered.bamboo0&&amt("bamboo")===1&&s.fishCaught===1&&amt("fish")===1&&!work'));
 assert(await p.evaluate('s.carried==="fish"'));
 await p.tap('#inventoryBtn');
 await p.getByRole('button',{name:/^Carry Bamboo/}).tap();
 await p.goto(root+dir+'?v=carry');await ready();
 assert(await p.evaluate('s.carried==="bamboo"&&amt("bamboo")===1&&!work'));
 // Exercise the new script, atlas and portrait with the network still off.
 assert(await p.evaluate(async()=>(await fetch('./seedporch.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./tindahan.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./lugaw.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./art/barrio.js?v=test')).ok&&(await fetch('./art/barrio.png?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./workshop.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./residents.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./kitchen.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./fisherman.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./parol.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./sightings.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./diwata.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./environment.js?v=test')).ok));
 assert(await p.evaluate(async()=>(await fetch('./fieldbook.js?v=test')).ok));
 await p.evaluate('player.x=350;player.y=330;resize();update(0);draw()');
 await p.tap('#actionBtn');
 await p.waitForFunction('conversation?.id==="lola"&&conversation.ms>=150');
 await p.tap('#closeBtn');
 await p.evaluate('player.x=736;player.y=488;resize();update(0);save()');
 await p.goto(root+dir+'?v=neighbours');await ready();
 assert(await p.evaluate('s.metLola&&s.trust.lola===1&&s.carried==="bamboo"&&!conversation'));
 await ctx.setOffline(false);
 await p.evaluate('inventory()');
 revision++;
 await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
 await waitForWorker(p,async()=>!!(await navigator.serviceWorker.ready).waiting);
 assert(await p.evaluate('uiOpen && !!document.querySelector(".item-grid")'));
 await p.waitForFunction('updateRegistration?.waiting&&$("menuBtn").classList.contains("has-update")');
 const other=await ctx.newPage();await other.goto(root+'/embed');
 const frame=other.frames()[1];await frame.waitForFunction('elapsed>0');
 assert(await frame.evaluate('s.harvested===1 && vw===844 && vh===390 && s.fishCaught===1 && s.carried==="bamboo"'));
 await frame.tap('#actionBtn');
 await frame.waitForFunction('readyToReel()');
 await frame.tap('#lineCancel');
 assert(await frame.evaluate('!work&&$("fishMeter").hidden&&s.fishCaught===1'));
 await p.evaluate('closePanel();menu();applyUpdate()');
 await p.waitForFunction('!applyingUpdate&&updateRegistration?.waiting&&uiOpen');
 await p.getByText('Close other Barrio tabs',{exact:false}).waitFor({state:'visible'});
 await p.getByRole('button',{name:'Back to menu'}).tap();
 await other.close();
 // Observe activation from outside the game scope. Reopening the game
 // immediately can pin the previous worker while its last client closes.
 const next=await ctx.newPage();await next.goto(root+'/probe');
 assert(await next.evaluate('!navigator.serviceWorker.controller'));
 await p.close();p=next;
 await waitForWorker(p,async dir=>{
  const reg=await navigator.serviceWorker.getRegistration(dir);
  if(!reg||reg.waiting||reg.active?.state!=='activated')return false;
  const keys=await caches.keys();
  return keys.includes('sibling-test')&&keys.filter(k=>k.startsWith('roots-barrio-v1-')).length===1&&keys.some(k=>k.includes('v1-update-'));
 });
 await p.goto(root+dir);await ready();
 assert(await p.evaluate('s.gathered.bamboo0&&amt("bamboo")===1&&s.fishCaught===1&&amt("fish")===1&&s.carried==="bamboo"'));
 assert(await p.evaluate('s.plots[2].watered && s.harvested===1 && s.plots[6].crop==="talong" && !amt("seed_talong")'));
 revision++;
 const saved=await p.evaluate('JSON.stringify(s)');
 await p.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
 await p.waitForFunction('updateRegistration?.waiting');
 let reloads=0;
 p.on('framenavigated',frame=>{if(frame===p.mainFrame())reloads++});
 await p.tap('#menuBtn');
 await p.getByRole('button',{name:'Save & install update'}).tap();
 await p.waitForFunction('elapsed>0&&!applyingUpdate&&performance.getEntriesByType("navigation")[0].type==="reload"');
 await ready();
 await waitForWorker(p,async()=> (await caches.keys()).some(k=>k.includes('v1-fresh-')));
 assert.equal(reloads,1);assert.deepEqual(await p.evaluate('s'),JSON.parse(saved));
 console.log('PASS update badge, busy iframe guard, explicit install, one controlled reload and preserved save');
 await p.addInitScript(()=>{if(!sessionStorage.fixture){sessionStorage.fixture='1';localStorage.setItem('ronin-roots-barrio-save-v1','bad-data')}});
 await p.reload();await ready();
 assert(await p.evaluate('uiOpen && !save() && localStorage.getItem(STORE)==="bad-data"'));
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}}));
 await p.reload();await ready();
 assert(await p.evaluate('uiOpen && !save() && !!saveWarning'));
 await p.getByRole('button',{name:'Play temporarily'}).click();
 assert.deepEqual(errors,[]);
 console.log('PASS touch cancellation, joystick resets, trading, icons, offline watering, hoeing, seed choice, bamboo, fishing and queries, cache isolation, save/reload, waiting update, iframe, damaged and blocked storage.');
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await test(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
