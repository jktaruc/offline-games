'use strict';
// Touch-enabled desktop WebKit regression. This does not measure device FPS or iOS memory.
const assert = require('node:assert/strict');
const {webkit} = require(process.env.PW_MODULE || 'playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {once} = require('node:events');
const types = {html:'text/html',js:'application/javascript',css:'text/css',woff:'font/woff',mp3:'audio/mpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
// Serve only the production game directory. Stop the server before reopening.
// This makes all network requests fail without disabling WebKit's worker dispatch.
async function serve(){
 const server=http.createServer((req,res)=>{
  const route=new URL(req.url,'http://localhost').pathname;
  const file=route.match(/^\/bush-guardians\/([a-z0-9_./-]*)$/i)?.[1];
  if(file===undefined||file.includes('/')||file.includes('..')){res.writeHead(404);res.end();return}
  const name=file||'index.html';
  fs.readFile(path.join(__dirname,'../bush-guardians',name),(err,data)=>{
   if(err){res.writeHead(404);res.end();return}
   res.writeHead(200,{'content-type':types[name.split('.').pop()]||'application/octet-stream','cache-control':'no-store','content-length':data.length});res.end(data)
  });
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');return server
}
const portrait = {width:768,height:1024}, landscape = {width:1024,height:768};

async function main(){
 const browser = await webkit.launch({headless:true});
 const server=await serve();
 const url='http://127.0.0.1:'+server.address().port+'/bush-guardians/';
 try {
  const ctx = await browser.newContext({viewport:portrait, isMobile:true, hasTouch:true, deviceScaleFactor:2});
  const tab = await ctx.newPage();
  const errors = [];
  tab.on('pageerror',e=>{errors.push(e.message);console.error('Page error',e.message,e.stack)});
  tab.on('requestfailed',r=>console.error('Request failed',r.url(),r.failure()?.errorText));
  tab.on('response',r=>{if(r.status()>=400)console.error('Failed response',r.status(),r.url())});
  tab.on('console',msg=>{if(msg.type()==='error')console.error('WebKit console',msg.text())});
  tab.setDefaultTimeout(35000);
  const tap = async selector=>{
   console.log('Tap',selector);
   await tab.locator(selector).tap();
  };
  const action = id=>tap('#panel [data-do="'+id+'"]');
  const save = ()=>tab.evaluate(()=>JSON.parse(localStorage.getItem('ronin.bg.wild.1')));
  const view = async size=>{
   await tab.setViewportSize(size);
   await tab.waitForFunction(({width,height})=>innerWidth===width && innerHeight===height,size);
   await tab.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  };
  async function checkLayout(){
   const pads=await tab.evaluate(()=>['game','stick','dash','power','pause'].map(id=>{
    const node=document.getElementById(id);
    const b=node.getBoundingClientRect();
    const x=b.left+b.width/2,y=b.top+b.height/2;
    return {id,x,y,r:b.width/2,inside:b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1,
      hittable:node.contains(document.elementFromPoint(x,y)),touch:getComputedStyle(node).touchAction};
   }));
   assert(pads.every(b=>b.inside&&b.r>=15),JSON.stringify(pads));
   assert(pads.filter(b=>['pause','power','dash'].includes(b.id)).every(b=>b.hittable),JSON.stringify(pads));
   const [game,,dash,power]=pads;
   assert.equal(game.touch,'none');
   assert(Math.hypot(dash.x-power.x,dash.y-power.y)>=dash.r+power.r-1,'overlapping actions');
  }
  // WebKit's automation API only provides single-finger taps. Use one synthetic
  // touch pointer alongside real touchscreen taps. Only the capture of that
  // untrusted ID is shimmed, and only during pointerdown. Never alter game state.
  async function stick(type){
   await tab.evaluate(type=>{
    const canvas=document.getElementById('game');
    const rect=document.getElementById('stick').getBoundingClientRect();
    const id=9001, end=type==='pointerup'||type==='pointercancel';
    const event=new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:true,
      button:0,buttons:end?0:1,bubbles:true,cancelable:true,
      clientX:rect.x+rect.width/2+(type==='pointermove'?45:0),clientY:rect.y+rect.height/2});
    if(type==='pointerdown'){
     const capture=canvas.setPointerCapture;
     canvas.setPointerCapture=function(pointer){if(pointer!==id)return capture.call(canvas,pointer)};
    }
    try{canvas.dispatchEvent(event)}
    finally{if(type==='pointerdown')delete canvas.setPointerCapture}
   },type);
  }
  await tab.goto(url,{waitUntil:'load',timeout:60000});
  console.log('Loaded',await tab.evaluate(()=>[document.title,document.readyState,innerWidth,innerHeight,document.getElementById('begin')?.outerHTML.slice(-125)]));
  assert.deepEqual(errors,[],'WebKit boot: '+errors.join(' | '));
  await tab.locator('#begin [aria-label="Play"]').waitFor();
  await tap('#sound');
  await tap('#gear');
  for(let n=0;n<3&&!/Low/.test(await tab.locator('[data-do=quality]').innerText());n++)await action('quality');
  await view(landscape);
  const scrolled=await tab.locator('#panel').evaluate(el=>{
   el.scrollTop=el.scrollHeight;
   return el.scrollTop>0 && el.scrollWidth<=el.clientWidth+2;
  });
  assert(scrolled,'Settings should scroll vertically in landscape');
  await action('assist');
  await action('done');
  const settings=(await save()).settings;
  assert.equal(settings.assist,true);assert.equal(settings.quality,0);
  await view(portrait);
  await tap('#begin');await action('h2');await action('pick');await action('quick');await action('go');
  await tab.locator('#game').waitFor();
  await checkLayout();console.log("Gameplay layout",tab.viewportSize());
  const x0=await tab.evaluate(()=>run.p.x);
  await stick('pointerdown');await stick('pointermove');
  await tab.waitForFunction(x=>run.p.x>x+5,x0);
  await tap('#power');await tap('#dash');
  await tab.waitForFunction(()=>run.specials===1&&run.dodges===1&&axis.id===9001);
  await stick('pointercancel');
  await tab.waitForFunction(()=>axis.id===null&&!input.x&&!input.y&&!run.p.walk&&!document.getElementById('nub').style.transform);
  await stick('pointerdown');await stick('pointermove');
  await view(landscape);
  await tab.waitForFunction(()=>axis.id===null&&!input.x&&!input.y);
  await stick('pointerup');
  await checkLayout();console.log("Gameplay layout",tab.viewportSize());
  await tap('#pause');await action('exit');
  const stored=await save();
  assert.equal(stored.run.mode,'quick');assert.equal(stored.run.hero,2);
  assert.equal(stored.run.assist,true);assert.equal(stored.run.dodges,1);assert.equal(stored.run.specials,1);
  assert(stored.run.p.x>x0);
  await tab.reload({waitUntil:'load',timeout:60000});
  await tab.locator('#begin [aria-label="Continue"]').waitFor();
  assert.deepEqual((await save()).run,stored.run);
  await view(portrait);
  await tap('#begin');await action('go');
  console.log("Touch, rotation and reload passed");
  // Play through the actual first wave without clock changes, enemy manipulation or level skips.
  await tab.keyboard.down('ArrowUp');
  try {
   await tab.locator('#panel [data-do=c0]').waitFor({timeout:90000});
  } finally {await tab.keyboard.up('ArrowUp')}
  const wave=(await save()).run;
  assert.equal(wave.phase,'gift');assert(wave.kills>0&&wave.p.hp>0);
  await action('c0');
  await tab.waitForFunction(()=>run.wave===1&&run.phase==='fight');
  await tap('#pause');await action('exit');
  const savedWave=(await save()).run;
  assert.equal(savedWave.wave,1);
  console.log('WebKit tablet smoke passed. Portrait, landscape, low graphics, scrolling, movement, simultaneous actions, cancellation, save, reload and Quick Hunt wave 1.',{kills:wave.kills,hp:wave.p.hp});
  const supported=await tab.evaluate(()=>isSecureContext&&'serviceWorker' in navigator);
  if(supported){
   await tab.waitForFunction(()=>navigator.serviceWorker.controller&&document.getElementById('offline').textContent.includes('Offline ready'),null,{timeout:30000});
   const cached=await tab.evaluate(async()=>{const name=(await caches.keys()).find(k=>k.startsWith('ronin-bush-guardians-'));return (await (await caches.open(name)).keys()).length});
   assert(cached>=50,'Expected a complete offline cache');
   await new Promise(resolve=>{server.close(resolve);server.closeAllConnections()});
   await assert.rejects(fetch(url));
   console.log('Local server stopped. Reopening from',cached,'cached files.');
   await tab.goto('about:blank');
   const response=await tab.goto(url+'?v=offline-check',{waitUntil:'load',timeout:60000});
   assert(response?.ok());
    await tab.locator('#begin [aria-label="Continue"]').waitFor();
    assert.deepEqual((await save()).run,savedWave);
    await tap('#begin');await action('go');
    await tab.waitForFunction(()=>run.wave===1&&run.clock>0&&run.phase==='fight');
    await tap('#pause');
    console.log('Warm offline reopen resumed wave 2.');
  }else assert.fail('Missing service worker support in WebKit.');
  assert.deepEqual(errors,[],'WebKit page errors: '+errors.join(' | '));
 } finally {if(server.listening)server.close();await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
