// Serve the repo root on localhost:8770. Optional argument is an evidence directory.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const out=process.argv[2];
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
async function test(browser){
 const errors=[];
 const p=await browser.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 p.on('pageerror',e=>errors.push(e.stack));
 await p.addInitScript(()=>{delete Object.hasOwn;window.requestAnimationFrame=()=>0});
 await p.goto(url);
 await p.waitForFunction('navigator.serviceWorker.controller',null,{polling:40});
 const run=expr=>p.evaluate(expr);
 const check=async expr=>assert(await run(expr),expr);
 const step=n=>p.evaluate(n=>{for(let i=0;i<n;i++){elapsed+=1/60;update(1/60)}draw()},n);
 const shot=async name=>{if(out)await p.screenshot({path:out+'/'+name+'.png',scale:'css',animations:'disabled'})};
 const choose=name=>p.getByRole('button',{name}).tap({timeout:4000});
 const view=async(width,height)=>{await p.setViewportSize({width,height});await run('resize();updateHUD();update(0);draw()')};
 const scene=async(x,y,day,time)=>{await run(`closePanel();s=blank();s.day=${day};s.time=${time};s.weather=s.day%4?'sun':'rain';s.metLola=true;air.rain=s.weather==='rain'?1:0;player.x=${x};player.y=${y};resetLola();resetBank();selectTool('hand');resize();updateHUD();update(0);draw()`)};
 const loop=async(name,x,y,count,scale=4)=>{
  if(!out)return;
  fs.mkdirSync(out+'/'+name,{recursive:true});
  for(let i=0;i<count;i++){
   if(i)await step(4);
   const img=await p.evaluate(([x,y,scale])=>{
    const z=zoom,cam=camera;camera={x:x-320/scale,y:y-240/scale};zoom=scale;draw();
    const c=document.createElement('canvas');c.width=640;c.height=480;c.getContext('2d').drawImage(cvs,0,0);
    camera=cam;zoom=z;return c.toDataURL();
   },[x,y,scale]);
   fs.writeFileSync(out+'/'+name+'/'+String(i).padStart(3,'0')+'.png',Buffer.from(img.split(',')[1],'base64'));
  }
  await step(0);
 };
 await p.context().setOffline(true);
 await scene(397,521,4,525);
 await loop('drain',427,491,120);
 await p.tap('#actionBtn');await choose('Check the drainage');await choose('Cover the leaves');
 await check('$("drainNote").textContent.includes("roots")');
 await choose('Clear a channel');await step(72);await p.keyboard.press('Escape');await step(10);
 await check('!s.drain&&amt("seed_sitaw")===2');
 await p.tap('#actionBtn');await choose('Check the drainage');await choose('Clear a channel');
 await view(768,1024);await step(72);await shot('mika');
 await run('advanceResidents(.009)');
 await check('!s.drain&&s.trust.mika===1');await run('advanceResidents(.001)');
 await check('s.drain===4&&amt("seed_sitaw")===3&&s.trust.mika===2');
 await step(260);await choose('See the sitaw page');await shot('note');
 await check('fieldbook.index===1&&$("fieldTip").textContent.includes("channel")');
 await p.goto(url+'?v=homecoming');await step(1);
 await check('s.drain===4&&amt("seed_sitaw")===3&&!saveWarning&&lowEffects');
 await p.tap('#actionBtn');await check('!$("panelContent").textContent.includes("Check the drainage")');
 await p.tap('#closeBtn');await p.tap('#journalBtn');await shot('map');await p.tap('#closeBtn');
 console.log('PASS Mika drainage, cancelled stroke, contact at 1210ms, rotation, field note, map and offline reload');
 await view(1024,768);
 // Next chapter
 assert.deepEqual(errors,[]);
 await p.context().close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await test(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
