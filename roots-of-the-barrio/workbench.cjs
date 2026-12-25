// Run with the repo on localhost:8770. Optionally save a 30 Hz close-up
// and a 15 Hz touch walkthrough at iPad mini 4 landscape dimensions.
const {chromium}=require(process.env.PW_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2];
async function test(b){
 const errors=[];
 const p=await b.newPage({viewport:{width:1024,height:648},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
 await p.goto(url);
 await p.waitForFunction('navigator.serviceWorker.controller',null,{polling:30,timeout:5000});
 const check=async expr=>assert(await p.evaluate(expr),expr);
 const tap=async(x,y)=>p.touchscreen.tap(...await p.evaluate(([x,y])=>[(x-camera.x)*zoom,(y-camera.y)*zoom],[x,y]));
 const step=async ticks=>p.evaluate(n=>{
  for(let i=0;i<n;i++){elapsed+=1/60;update(1/60)}
  draw();
 },ticks);
 const shot=async file=>{if(out)await p.screenshot({path:out+'/'+file+'.png',scale:'css',animations:'disabled'})};
 if(out){
  fs.mkdirSync(out+'/work',{recursive:true});
  fs.mkdirSync(out+'/story',{recursive:true});
  await p.evaluate('camera={x:543,y:337};zoom=6');
  for(let i=0;i<240;i++){
   const data=await p.evaluate(i=>{
    neighbours.nestor=i*1000/30;draw();
    const c=document.createElement('canvas');c.width=648;c.height=408;
    c.getContext('2d').drawImage(cvs,0,0);
    return c.toDataURL();
   },i);
   fs.writeFileSync(out+'/work/'+String(i).padStart(3,'0')+'.png',Buffer.from(data.split(',')[1],'base64'));
  }
  await p.evaluate('resize()');
 }
 // Simulate an old, repair-ready v1 save with enough resources to pay twice.
 await p.evaluate('s.metLola=true;s.harvested=2;s.time=480;add("bamboo",6);save()');
 await p.context().setOffline(true);
 await p.goto(url+'?v=bench');
 await check('s.harvested===2&&amt("bamboo")===6&&!s.bridge&&lowEffects');
 await p.tap('#journalBtn');
 await p.getByRole('button',{name:/Mang Nestor/}).tap();
 await check('!uiOpen&&path.length>0');
 await step(200);
 await check('!path.length&&player.x===568&&player.y===392&&gardenTarget().id==="nestor"&&!s.talked.nestor');
 await p.evaluate('neighbours.nestor=0;clearTimeout(toastTimer);$("toast").classList.remove("show");resize();draw()');
 for(let i=0;i<204;i++){
  if(i===52)await tap(614,379);
  if(i===62){
   await check('conversation?.id==="nestor"&&conversation.pose==="thumb"&&s.time===488&&s.trust.nestor===1');
   await shot('proposal');
  }
  if(i===92){
   await check('!s.bridge&&s.coins===150&&s.projects===0');
   await p.getByRole('button',{name:/Restore bridge/}).tap();
   await check('!uiOpen&&s.bridge&&s.projects===1&&amt("bamboo")===3&&s.coins===90&&s.energy===95&&s.time===533&&s.trust.nestor===3');
  }
  if(i===99){
   await check('residentPose("nestor").pose==="thumb"&&gratitude.bridge');
   await shot('thanks');
  }
  if(i===111)await tap(788,328);
  if(i===156){
   await check('!path.length&&player.x>760&&s.bridge');
   await shot('crossing');
  }
  if(i===158)await tap(880,328);
  if(i===187)await check("!path.length&&player.x===880&&s.bridge");
  if(out)await shot('story/'+String(i).padStart(3,'0'));
  await step(4);
 }
 // Return by the map, then check the new conversation after an offline reload.
 await p.tap('#journalBtn');
 await p.getByRole('button',{name:/Mang Nestor/}).tap();await step(220);
 await p.evaluate('save()');
 await p.goto(url+'?v=restored');await step(1);
 await check('s.bridge&&s.projects===1&&s.trust.nestor===3&&amt("bamboo")===3&&!gratitude&&s.coins===90');
 await p.tap('#actionBtn');await step(12);
 await check('conversation.id==="nestor"&&$("panelContent").textContent.includes("Footsteps")');
 assert.equal(await p.getByRole('button',{name:/Restore bridge/}).count(),0);
 await shot('return');
 await p.tap('#closeBtn');
 await p.evaluate('s.weather="rain";neighbours.nestor=1800;draw()');await shot('rain');
 await p.evaluate('s.weather="sun";s.time=1140;neighbours.nestor=2400;updateHUD();draw()');await shot('evening');
 await tap(613,378);await check('conversation.id==="nestor"');
 assert.deepEqual(errors,[]);
 await p.context().close();
 console.log('PASS mini 4 map, bench, bridge payment, thanks, crossing, offline v1 reload, repeat talk and evening access');
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await test(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
