// Run in the repository root against a localhost static server.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const host=process.env.RONIN_URL||'http://127.0.0.1:8770';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu','--js-flags=--expose-gc','--enable-precise-memory-info']});
 try{
  const embedded=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const p=await embedded.newPage(),pageErrors=[];
  p.on('pageerror',e=>pageErrors.push(e.message));
  const server=require('node:http').createServer((req,res)=>{
   res.writeHead(200,{'Content-Type':'text/html'}).end('<meta name="viewport" content="width=device-width"><body style="height:180vh;margin:0"><iframe style="border:0;width:100vw;height:100vh" src="'+host+'/bush-guardians-v3/"></iframe>')
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));server.unref();
  p.on('requestfailed',req=>console.log(req.url(),req.failure()));
  await p.addInitScript(()=>{
   if(self!==top)Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}})
  });
  await p.goto('http://localhost:'+server.address().port+'/blocked-host');
  const frame=p.frames().find(f=>f.parentFrame());
  console.log(await frame.evaluate(()=>[location.href,document.title,typeof profile]),pageErrors);
  await frame.waitForFunction(()=>typeof profile!=='undefined'&&profile&&!saveAvailable);
  assert.match(await frame.locator('#snack').textContent(),/temporary/);
  await frame.locator('#begin').tap();
  for(const key of ['h0','pick','quick','go'])await frame.locator('[data-do="'+key+'"]').tap();
  await frame.waitForFunction(()=>page==='fight'&&run.total>0);
  await frame.locator('#game').tap({position:{x:132,y:220}});
  for(const key of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'])await p.keyboard.press(key);
  console.log(await frame.evaluate(()=>[document.hasFocus(),page,run.specials,run.total]),await p.evaluate(()=>[document.activeElement.tagName,scrollY]));
  await frame.waitForFunction(()=>run.specials>0,null,{timeout:3000});
  assert.equal(await p.evaluate(()=>scrollY),0);
  assert.equal(await frame.locator('#patch').isHidden(),true);
  assert.deepEqual(pageErrors,[]);
  console.log('Cross-site blocked storage + worker, temporary-save notice, key focus and no scroll passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
