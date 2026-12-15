// Observe the production cue selector in all live fixed-step Showcase cases.
// Instrumentation exists only in the response served to this test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(__dirname+'/index.html','utf8')
  .replace('limiter.connect(t.destination);',`
    window.monitor = t.createAnalyser();
    window.mix=o;
    limiter.connect(monitor).connect(t.destination);`)
  .replace('const mix = te.get(t);','window.heard?.add(n); const mix = te.get(t);')
  .replace('  if (showcaseDev) {',`
  window.checkAudio=()=>{
    const trace=[];
    for(const scene of showcaseCases()){
      const d=scene.dungeon,b=new Ct(d,qt(d).route);
      window.heard=new Set();
      while(!b.done && b.elapsed<60000){
        const last=b.elapsed, step=b.step;
        b.tick(50);
        dungeonArt.hear(b,last,fe,Mt,step);
      }
      trace.push([scene.title,...heard]);
    }
    const effects=["victory","chapter","defeat","door","mire","web","spikes","fire","darts","treasure","gear","heal"];
    if(!effects.every(id=>dungeonArt.cueSound(id,fe,Mt)))throw Error("Missing result or device cue");
    return trace;
  };
  window.audioState=()=>fe?.state;
  if (showcaseDev) {`);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://game.test/**',r=>r.fulfill({body:source,contentType:'text/html'}));
  await page.goto('https://game.test/');
  await page.waitForSelector('body[data-graphics=ready]');
  await page.click('#menu-sound');
  await page.waitForFunction(()=>{
    if(!window.monitor)return false;
    const samples=new Float32Array(monitor.fftSize);
    monitor.getFloatTimeDomainData(samples);
    return samples.some(x=>Math.abs(x)>.0001);
  });
  const trace=await page.evaluate(()=>checkAudio());
  for(const scene of trace)console.log(scene.join(' | '));
  const observed=new Set(trace.flatMap(row=>row.slice(1)));
  for(const cue of ['Pack strike','Armour','spider','archer','Rage','wraith','mimic','Crush','troll',
    'necromancer','gargoyle','lich','dragon','breath','step','Firebolt'])assert(observed.has(cue),cue);
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction(()=>audioState()==='suspended');
  await page.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction(()=>audioState()==='running');
  assert.deepEqual(errors,[]);
  console.log('Non-silent output, ability selection, device/result cue scheduling and simulated visibility changes passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
