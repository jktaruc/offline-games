/* Serve repo on 127.0.0.1:8770. Pass an output directory for screenshots. */
const {chromium}=require(process.env.PW_MODULE||'playwright');
const fs=require('node:fs'), assert=require('node:assert/strict');
const root=(process.env.RONIN_URL||'http://127.0.0.1:8770')+'/roots-of-the-barrio/';
const out=process.argv[2];
if(out)fs.mkdirSync(out,{recursive:true});
async function run(browser){
 const errors=[];
 console.log(browser.version());
 for(const [name,width,height] of [['desktop',1280,800],['portrait',390,844],['landscape',844,390],['tablet',768,1024]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:name!=='desktop',hasTouch:name!=='desktop',deviceScaleFactor:1});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(root);
  await p.waitForFunction('typeof elapsed==="number" && elapsed>0');
  const shot=async id=>{if(out)await p.screenshot({path:out+'/'+name+'-'+id+'.png'})};
  await shot('arrival');
  const stats=await p.evaluate(async()=>{
    const t=[];
    for(let i=0;i<61;i++)t.push(await new Promise(requestAnimationFrame));
    const dt=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b);
    return {loadMs:performance.getEntriesByType('navigation')[0].loadEventEnd,median:dt[29],p95:dt[56],zoom};
  });
  console.log(name,stats);
  await p.evaluate("clearTimeout(toastTimer);$('toast').classList.remove('show')");
  await p.waitForTimeout(270);
  for(const [time,id] of [[420,'day'],[1080,'dusk']]){
   await p.evaluate('s.time='+time+';updateHUD();draw()');
   await shot(id);
   if(out&&name==='desktop'){
    const url=await p.evaluate(()=>{
      const c=document.createElement('canvas');c.width=720;c.height=390;
      const z=zoom, cam=camera;zoom=1;camera={x:155,y:108};elapsed=1;draw();
      c.getContext('2d').drawImage(cvs,0,0);zoom=z;camera=cam;draw();return c.toDataURL();
    });
    fs.writeFileSync(out+'/native-'+id+'.png',Buffer.from(url.split(',')[1],'base64'));
   }
  }
  await p.evaluate('s.time=420;updateHUD()');
  if(name==='portrait'){
   if(out){
    const frames=await p.evaluate(()=>{
     const snapshots=[];
     // Exercise the moving camera and the same sprite renderer at known stride phases.
     keys.d=true;
     for(let i=0;i<4;i++){
      elapsed=(i+.5)/14;update(1/28);update(1/28);draw();
      snapshots.push(cvs.toDataURL());
     }
     keys.d=false;
     return snapshots;
    });
    frames.forEach((url,i)=>fs.writeFileSync(out+'/step-'+i+'.png',Buffer.from(url.split(',')[1],'base64')));
   }
   for(const [x,y,id] of [[533,323,'shop'],[736,374,'river']]){
    await p.evaluate('player.x='+x+';player.y='+y+';resize();update(.01);draw()');
    await shot(id);
   }
  }
  if(name==='desktop'){
   await p.keyboard.down('d');await p.waitForFunction('player.x>330');await p.keyboard.up('d');
   const tap=async (x,y)=>{
    const [u,v]=await p.evaluate(([x,y])=>[(x-camera.x)*zoom,(y-camera.y)*zoom],[x,y]);
    await p.mouse.click(u,v);
    await p.waitForFunction('!path.length&&!work');
   };
   await tap(372,315);
   assert(await p.evaluate('s.metLola && uiOpen'));
   await p.click('#closeBtn');
   await tap(240,385);await tap(272,385);await tap(304,385);
   assert(await p.evaluate('s.harvested===2 && s.plots[2].watered'));
   await p.click('#inventoryBtn');await shot('bag');await p.click('#closeBtn');
   // Advance ordinary path following at a fixed step between distant stops.
   const visit=async id=>p.evaluate(id=>{
    let t=targets().find(t=>t.id===id);moveTo(t,t);
    for(let i=0;i<600&&(path.length||work?.kind==="cut");i++)update(1/60);
    if(path.length)throw Error('Unfinished route');
   },id);
   assert(await p.evaluate('!findPath(specials[2]) && !passable(278,242)'));
   for(const id of ['bamboo0','bamboo1','bamboo2','nestor'])await visit(id);
   await p.getByText(/^Restore bridge/).click();
   assert(await p.evaluate('s.bridge && !uiOpen && document.activeElement===actionButton'));
   await shot('restored');
   await visit('fish');
   await p.waitForFunction(()=>{if(readyToReel()&&inZone(work.pos)){$('actionBtn').click();return true}});
   await p.waitForFunction('!work');
   assert.equal(await p.evaluate('amt("fish")'),1);
   await visit('tree');
   await p.getByText('Wait here until dusk').click();
   await p.click('#actionBtn');await p.getByText(/^Promise/).click();
   await p.waitForFunction('vigil?.job?.hit&&s.spirit&&load().spirit');
   await p.reload();await p.waitForFunction('typeof s==="object"');
   assert(await p.evaluate('s.bridge&&s.metLola&&s.trust.lola===1&&s.spirit&&amt("charm")===1&&s.x>900&&s.plots[2].watered'));
   console.log('PASS movement, NPC, tapping plots, route, repair, fishing, dusk, reload');
  }
  await p.context().close();
 }
 assert.deepEqual(errors,[]);
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--disable-gpu']});
 try{await run(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
