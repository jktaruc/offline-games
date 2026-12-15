// Emulate an embedded HTML5 player with no external game asset requests.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const source=execFileSync('unzip',['-p',__dirname+'/greed-and-graves-19-itch.zip','index.html'],{maxBuffer:32*1024*1024});
assert(source.equals(require('node:fs').readFileSync(__dirname+'/index.html')));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
   const page=await browser.newPage({viewport:{width:960,height:540}});
   const errors=[],external=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
     const url=route.request().url();
     if(url==='https://host.test/')return route.fulfill({contentType:'text/html',body:'<body style="margin:0"><iframe style="width:100%;height:100%;border:none" src="https://game.test/index.html" allow="autoplay; fullscreen"></iframe>'});
     if(url==='https://game.test/index.html')return route.fulfill({contentType:'text/html',body:source});
     external.push(url.slice(0,90));return route.abort();
   });
   await page.goto('https://host.test/');
   const frame=page.frameLocator('iframe');
   await frame.locator('body[data-graphics=ready]').waitFor();
   await page.context().setOffline(true);
   for(const id of ['allModes','enterClassic','invade'])await frame.locator('#'+id).click();
   await frame.locator('#speeds button').last().click();
   await frame.locator('body.resolved').waitFor({timeout:45000});
   await frame.locator('#analysis').click();
   await frame.locator('#sheet[open]').waitFor();
   assert.deepEqual(errors,[]);
   assert.deepEqual(external,[]);
   console.log('ZIP root matches index.html. Cross-origin embedded player loaded and completed Classic offline with zero external game requests.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
