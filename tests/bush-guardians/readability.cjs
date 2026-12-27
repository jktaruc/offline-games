// From repository root. Set PREVIOUS_DIST to the unmodified game for paired captures.
'use strict';
const {chromium}=require('playwright'),serve=require('./serve.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(process.env.REVIEW_DIR||'tests/bush-guardians/.results/visual');
const mode=process.argv[2]||'after';
const current=process.env.CURRENT_DIST||'bush-guardians';
const scenes=[['grove',0,11,1472],['range',1,11,1943],['marsh',2,11,996],['vale',6,7,948]];
const previous=process.env.PREVIOUS_DIST||path.join(out,'v29');
async function fixture(browser,old){
 const host=await serve(()=>path.resolve(old?previous:current));
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await page.addInitScript(()=>{
  const raf=requestAnimationFrame;window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(fn);
  const fixed=Date.UTC(2026,5,3,12);
  window.Date=class extends Date{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return fixed}}
 });
 await page.goto(host.url);await page.evaluate(async()=>{
  await document.fonts.ready;profile.settings.muted=true;profile.settings.quality=1;applySettings();
  // Decode the optional illustrated maps before freezing a preview scene.
  if(typeof daylight!=='undefined')await Promise.all([0,1,2,3].map(n=>daylight.load(n).decode()));
  window.fight=([name,hero,route,last],region)=>{
   profile.levels=[3,0,0,0,0,0];
   const r=run=profile.run=newRun(hero,'legend',profile,90001);
   r.wave=region*5+3;r.evo=region-1;compute(r);startWave(r);
   for(let j=0;j<=last;j++){
    const angle=j/(36+route*4),speed=.25+.23*(route%4);
    step(r,1/60,speed*Math.cos(angle),speed*Math.sin(angle))
   }
   if(r.phase!=='fight')throw Error(name+' ended early');
   return r
  };
  window.present=()=>{
   enterRun();updateHUD();
   const state=JSON.stringify(run);
   draw(run,profile.settings);
   if(state!==JSON.stringify(run))throw Error('Draw changed simulation');
   return state
  }
 });
 const close=async()=>{await page.close();host.close();assert.deepEqual(errors,[])};
 return {page,close,host}
}
async function capture(browser,old){
 const {page,close}=await fixture(browser,old);
 const dir=out+'/'+(old?'before':'after');fs.mkdirSync(dir,{recursive:true});
 const shot=async(name,state)=>{
  if(old)fs.writeFileSync(dir+'/'+name+'.json',state);
  else if(fs.existsSync(out+'/before/'+name+'.json'))assert.equal(state===fs.readFileSync(out+'/before/'+name+'.json','utf8'),true,name+' run parity');
  // Separate actual canvas pixels from browser anti-aliasing at the HUD edges.
  if(process.env.CHECK_RASTER){
   const pixels=await page.evaluate(()=>cv.toDataURL());
   const png=Buffer.from(pixels.split(',')[1],'base64'),file=dir+'/'+name+'.canvas.png';
   if(process.env.CHECK_RASTER==='compare')assert(png.equals(fs.readFileSync(file)),name+' canvas repeatability');
   else fs.writeFileSync(file,png)
  }
  await page.screenshot({path:dir+'/'+name+'.png',animations:'disabled'});
 };
 try{
  for(const [k,scene] of scenes.entries()){
   const json=await page.evaluate(({scene,k})=>{fight(scene,k);return present()},{scene,k});
   const r=JSON.parse(json);assert.equal(r.region,k);assert(r.mobs.length>=30);
   if(k===0)assert(r.effects.some(f=>f.kind==='arc')&&r.p.swing>0);
   else assert(r.mobs.some(e=>e.hunt&&e.warn>0));
   await shot(scene[0],json);console.log(scene[0],r.mobs.length,r.clock)
  }
  for(let k=0;k<4;k++){
   for(const hit of [0,1,2,3]){
    const json=await page.evaluate(({k,hit})=>{
     const r=run=profile.run=newRun(0,'story',profile,399);
     r.wave=k*5+1;compute(r);startWave(r);
     for(let j=0;j<172;j++)step(r,1/60,.1,0);
     if(hit)smash(r,r.objects[4],1,Math.min(2,hit));
     for(let j=0;j<(hit===3?32:6);j++)step(r,1/60,0,0);
     return present()
    },{k,hit});
    const r=JSON.parse(json);
    if(hit>=2)assert.deepEqual(r.drops.map(d=>d.kind),['seed','heart']);
    await shot('chest-'+k+'-'+hit,json)
   }
  }
 }finally{await close()}
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']});
 try{
  if(mode==='bench')await bench(browser);
  else if(mode==='matrix')await matrix(browser);
  else await capture(browser,mode==='before')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

// Interleave paired samples to balance CPU warm-up. Flush the canvas once per
// block, since timing only JS command submission misses deferred raster work.
async function bench(browser){
 const trials=[await fixture(browser,true),await fixture(browser,false)],times=[[],[]];
 try{
  const states=[];
  for(const {page} of trials){
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   states.push(await page.evaluate(()=>{
    const r=fight(['crowd',0,11,1920],0);
    if(r.mobs.length!==36)throw Error('Expected 36 enemies');
    const data=present();
    window.block=()=>{
     const t=performance.now();
     for(let i=0;i<45;i++)draw(run,profile.settings);
     ctx.getImageData(0,0,1,1);
     return (performance.now()-t)/45
    };
    block();block();return data
   }))
  }
  assert.equal(states[0]===states[1],true);
  for(let k=0;k<12;k++)for(const i of (k%2?[1,0]:[0,1])){
   await trials[i].page.bringToFront();
   times[i].push(await trials[i].page.evaluate(()=>block()))
  }
  const median=times.map(t=>{const s=t.slice().sort((a,b)=>a-b);return (s[5]+s[6])/2});
  console.log({median,times});
  fs.writeFileSync(out+'/draw.json',JSON.stringify({median,times},null,2));
  assert(median[1]<=median[0],'Draw cost increased')
 }finally{for(const {close} of trials)await close()}
}

// Render all forms and conditions through the production renderer. A successful
// state comparison also detects accidental gameplay RNG consumption by effects.
async function matrix(browser){
 const {page,close}=await fixture(browser,false);
 const shots=out+'/checks';fs.mkdirSync(shots,{recursive:true});
 try{
  const checks=await page.evaluate(()=>{
   const r=run=profile.run=newRun(0,'story',profile,90001),seen=[];
   const original=ctx.fillText;
   ctx.fillText=function(label,...rest){seen.push(label);original.call(this,label,...rest)};
   for(let i=0;i<5;i++){
    r.drops=[];dropLoot(r,'seed',{x:r.p.x-99,y:r.p.y+80},0);dropLoot(r,'heart',{x:r.p.x+99,y:r.p.y+80},0);
    const state=JSON.stringify(r);
    for(let k=0;k<2;k++)dropSigns(r,r.total,profile.settings,{x:250,y:0});
    if(state!==JSON.stringify(r))throw Error('Drop labelling changed run');
    if(seen.length!==Math.min(i+1,3)*4)throw Error('Label budget');
   }
   ctx.fillText=original;
   if(!allowLabel(newRun(0,'story',profile,90001),r.drops[0]))throw Error('Labels did not reset');
   const objects=r.objects;r.drops=[];
   smash(r,objects[1],1,1);if(objects[1].hp!==1||r.drops.length)throw Error('First impact');
   smash(r,objects[1],1,1);
   if(r.drops.map(d=>d.kind).join()!=='seed,seed')throw Error('Paired seeds');
   smash(r,objects[0],1,2);
   if(r.drops.map(d=>d.kind).join()!=='seed,seed,seed,heart')throw Error('Heart drop');
   profile.settings.lootLabels=false;draw(r,profile.settings);profile.settings.lootLabels=true;
   return seen
  });
  assert.deepEqual(checks,Array(6).fill(['SEED','HEAL']).flat());
  let total=0;
  for(const [width,height] of [[390,844],[320,568],[844,390],[1366,768]]){
   await page.setViewportSize({width,height});await page.waitForFunction(w=>innerWidth===w,width);
   for(let k=0;k<4;k++){
    const counts=await page.evaluate(k=>{
     const states=[];
     for(const hero of heroes){
      for(let evo=-1;evo<3;evo++){
       const r=newRun(hero.index,'story',profile,90001);
       r.wave=k*5+3;r.evo=evo;compute(r);startWave(r);
       for(let j=0;j<245;j++)step(r,1/60,.12,0);
       special(r);step(r,1/60,0,0);states.push(r)
      }
     }
     const gallery=document.createElement('canvas');gallery.width=10*98;gallery.height=4*92;
     const g=gallery.getContext('2d');g.imageSmoothingEnabled=false;
     for(const q of [0,2,1]){
      profile.settings.quality=q;resize();
      for(const r of states){
       run=profile.run=r;
       if(r.region!==k||r.phase!=='fight')throw Error('Fixture');
       const raw=JSON.stringify(r);
       draw(r,profile.settings);
       if(JSON.stringify(r)!==raw)throw Error('Mutation '+r.hero+' '+r.evo);
       if(q===1&&innerWidth===390&&k===0){
        const sx=cv.width/VW,sy=cv.height/VH;
        g.drawImage(cv,(Math.round(VW/2)-48)*sx,(Math.round(VH*.51)-64)*sy,96*sx,90*sy,r.hero*98,(r.evo+1)*92,96,90)
       }
      }
     }
     return [states.length*3,innerWidth===390&&k===0?gallery.toDataURL():'']
    },k);
    total+=counts[0];if(counts[1])fs.writeFileSync(shots+'/forms.png',Buffer.from(counts[1].split(',')[1],'base64'));
   }
   await page.evaluate(()=>{fight(['crowd',0,11,1920],0);present()});
   await page.screenshot({path:shots+'/'+width+'x'+height+'.png',animations:'disabled'});
   console.log(width,height,'all 40 forms, 4 regions and 3 graphics settings')
  }
  assert.equal(total,1920);
  await page.setViewportSize({width:390,height:844});
  for(const type of ['ward','hit','invulnerable','cage','cave','carrier']){
   await page.evaluate(type=>{
    const r=run=profile.run=newRun(0,'story',profile,399);r.wave=type==='cave'?5:1;
    if(type==='cave')r.travel.pending='cave';
    startWave(r);
    for(let i=0;i<158;i++)step(r,1/60,type==='cage'?-.22:.1,0);
    if(type==='ward')r.p.wards=1;
    if(type==='hit')hurt(r,1);
    if(type==='invulnerable'){hurt(r,1);for(let i=0;i<21;i++)step(r,1/60,0,0)}
    if(type==='carrier')r.mobs[0].role='carrier';
    present()
   },type);
   await page.screenshot({path:shots+'/'+type+'.png'})
  }
  console.log('Passed',total,'renderings, no run mutation, drop pairs, per-run captions and defensive states')
 }finally{await close()}
}
