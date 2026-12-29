// Run from the repo root. Compare against the former preview on the tagged v2.11 release.
// The old and new crops are real Playwright screenshots, at 1 CSS pixel per pixel.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright'),serve=require('../bush-guardians/serve.cjs');
const out=path.resolve(process.argv[2]||'tests/bush-guardians-v3/.results/screens');
const viewports=[[390,844],[1366,768],[320,568],[844,390],[820,1180]];
fs.mkdirSync(out,{recursive:true});
async function inspect(browser,folder,old){
 const server=await serve(()=>path.resolve(folder));
 const p=await browser.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 const errs=[],label=old?'before':'after';
 p.on('pageerror',e=>errs.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 p.on('response',r=>{if(!r.ok())errs.push([r.url(),r.status()])});
 try{
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f)});
  await p.goto(server.url);
  await p.evaluate(async()=>{
   await document.fonts.ready;
   await Promise.all([0,1,2,3].map(n=>daylight.load(n).decode()));
   $('home').hidden=true;$('play').hidden=false;
   window.paint=(id,e,k,hit=false)=>{
    const r=run=newRun(id,'story',profile,399);
    r.wave=k*5+1;r.evo=e;compute(r);startWave(r);
    for(let j=0;j<138;j++)step(r,1/60,.1,0);
    if(hit){r.p.inv=0;hurt(r,1);if(!(r.p.flash>0&&Math.sin(r.total*55)>0))throw Error('Expected peak hit')}
    const raw=JSON.stringify(r);
    configureHUD();draw(r,profile.settings);
    if(!arena.painted||JSON.stringify(r)!==raw)throw Error('Unpainted floor or simulation changed')
   }
  });
  let frames=0;
  for(const [width,height] of old?viewports.slice(0,2):viewports){
   await p.setViewportSize({width,height});
   await p.waitForFunction(w=>innerWidth===w,width);
   for(const q of old?[1]:[0,1,2]){
    await p.evaluate(q=>{profile.settings.quality=q;resize()},q);
    for(let k=0;k<4;k++){
     frames+=await p.evaluate(({k,old})=>{
      if(old){paint(0,-1,k);return 1}
      for(let id=0;id<heroes.length;id++)for(let e=-1;e<3;e++)paint(id,e,k);
      return heroes.length*4
     },{k,old});
     if(q===1&&(width===390||width===1366)){
      await p.evaluate(k=>paint(0,-1,k),k);
      const clip=width===390?{x:35,y:143,width:320,height:178}:{x:200,y:132,width:370,height:198};
      await p.screenshot({path:path.join(out,label+'-'+width+'-'+k+'.png'),clip})
     }
    }
    if(!old)await p.screenshot({path:path.join(out,width+'x'+height+'-q'+q+'.png')});
    if(width===390&&q===1){
     await p.evaluate(()=>paint(0,-1,3,true));
     await p.screenshot({path:path.join(out,label+'-hit.png'),clip:{x:115,y:330,width:160,height:130}})
    }
   }
   console.log(label,width,height,frames,'form and region frames checked')
  }
  if(!old){
   const result=await p.evaluate(()=>{
    const bytes=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const equal=(a,b)=>bytes(a).every((n,i)=>n===b[i]);
    const z={x:100,y:100,rad:34},other={x:160,y:100,rad:34};
    if(overlaps(z,[z])||!overlaps(z,[z,other])||overlaps(z,[z,{...other,x:169}]))throw Error('Intersection');
    for(const hit of [false,true]){
     const a=zonePlate(z.rad,hit),b=zonePlate(z.rad,hit,true);
     if(!equal(a.rim,bytes(b.rim))||!hit&&!equal(a.urgent,bytes(b.urgent)))throw Error('Rims changed');
     const x=a.offset-20,y=a.offset+10;
     const alpha=c=>c.getContext('2d').getImageData(x,y,1,1).data[3];
     if(!(alpha(b.image)<alpha(a.image)&&alpha(b.image)>0))throw Error('Fill contrast')
    }
    // Compare both cached layers to individual stamps. Verify each rim
    // through the urgent transition and abandon the group on impact.
    const line=[0,1,2,3,4].map(i=>({x:30.4+i*43,y:40,rad:23,t:.9,max:1}));
    function checkBatch(){
     const batch=warningLayers(line);
     if(!batch)throw Error('Missing line of warnings');
     const ground=stampCanvas(batch.ground.width,batch.ground.height);
     const rim=stampCanvas(batch.edge.width,batch.edge.height);
     for(const z of line){
      const plate=zonePlate(z.rad,false,true);
      const x=Math.round(z.x)-plate.offset-batch.left,y=z.y-plate.offset-batch.top;
      ground.drawImage(plate.image,x,y);
      rim.drawImage(z.t<.55?plate.urgent:plate.rim,x,y)
     }
     if(!equal(ground.canvas,bytes(batch.ground))||!equal(rim.canvas,bytes(batch.edge)))throw Error('Incorrect grouped warning');
     return batch
    }
    const batch=checkBatch();
    line[1].t=.6;
    if(batch!==warningLayers(line))throw Error('Countdown invalidated static artwork');
    line[1].t=.54;
    if(batch===checkBatch())throw Error('Urgent rim missing');
    // A falling branch moves each tick. Compare its full ground pass against
    // the individual path and reuse just the stationary rim layer.
    const normalEdge=bytes(warningLayers(line).edge);
    line[0].branch=true;
    const mixed=warningLayers(line);
    if(!mixed||mixed.ground||!equal(mixed.edge,normalEdge))throw Error('Branch batching');
    const renderLine=group=>{
     ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#302029';ctx.fillRect(0,0,260,95);
     line.forEach((z,i)=>zone(z,0,line,group?.items[i].plate));
     ctx.restore();return ctx.getImageData(0,0,260,95).data
    };
    for(const t of [.82,.63]){
     line[0].t=t;
     if(mixed!==warningLayers(line))throw Error('Branch invalidated static rims');
     const a=renderLine(),b=renderLine(mixed);
     if(!a.every((n,i)=>n===b[i]))throw Error('Branch ground order changed')
    }
    line[1].hit=true;
    if(warningLayers(line))throw Error('Stale group on impact');
    let edges=0;
    for(const kind of ['bat','wisp','thorn','moth','owl','shadowOwl','shadowDingo','rivalDevil','stag']){
     const e={kind,id:1,boss:kind==='stag'};
     const a=bytes(fauna.frame(e,1,false)),b=bytes(fauna.frame(e,1,true));
     let changed=0;
     for(let i=0;i<a.length;i+=4){
      if(a[i+3]!==b[i+3])throw Error('Shape changed');
      if(b[i]!==a[i]){
       if(b[i]!==148||b[i+1]!==175||b[i+2]!==221)throw Error('Unexpected edge colour');
       changed++
      }
     }
     if(!changed)throw Error('Missing moonlight '+kind);
     edges+=changed
    }
    return edges
   });
   console.log('Overlap fills, grouped and individual warning rims, 9 Moonfall species,',result,'edge pixels passed');
   assert.equal(frames,2400)
  }
  assert.deepEqual(errs,[]);console.log(label,'no browser or response errors')
 }finally{await p.close();server.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
 try{
  const {tree,tag}=require('../bush-guardians/baseline.js');
  await inspect(browser,tree(tag,'bush-guardians-v3'),true);
  await inspect(browser,'bush-guardians',false)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
