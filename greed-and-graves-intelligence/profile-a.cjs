// Run sequentially on an otherwise idle machine. No profiling hooks ship.
const {chromium} = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const measure = `
const stats={};
let combatStart=0, lastDraw=0, intervals=[], active=false;
function timed(name,fn){
  return function(...args){
    if (!active) return fn.apply(this,args);
    const before=performance.now();
    try {return fn.apply(this,args)}
    finally {
      const elapsed=performance.now()-before;
      const metric=stats[name]??={ms:0,calls:0};
      metric.calls++;
      metric.ms+=elapsed;
    }
  };
}
function report(){
  intervals.sort((a,b)=>a-b);
  const result={graphicsReadyMs:Math.round(readyTime),simulatedClockMs:window.battle.elapsed,
    fire:window.battle.skills.burn,draws:intervals.length+1,
    drawsPerSec:Math.round(10000*intervals.length/(lastDraw-combatStart))/10,
    gapP95:Math.round(intervals[Math.floor(intervals.length*.95)])};
  for(const [name,item] of Object.entries(stats))
    result[name+'Ms']=+item.ms.toFixed(2);
  result.renderMsPerDraw=+(stats.render.ms/(intervals.length+1)).toFixed(3);
  return result;
}
let readyTime;
`;
async function play(browser,phase,width,height,quality){
 const page=await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600,serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 page.on('dialog',d=>d.accept());
 const source=fs.readFileSync(__dirname+'/../greed-and-graves-'+phase+'/index.html','utf8')
  .replace('var dungeonArt =',measure+'var dungeonArt =')
  .replace('  return Ho(Hr);',`  Kn=timed('torch',Kn); Yn=timed('dust',Yn);
  Ze=timed('audio',Ze); yn=timed('audio',yn); Ke=timed('audio',Ke);
  return Ho(Hr);`)
  .replace('i = qn($)','i = timed("render",qn($))')
  .replace('document.body.dataset.graphics = "ready"','document.body.dataset.graphics = "ready", readyTime=performance.now()')
  .replace('let H = e.battle;',`let H = e.battle;
    if(!H.done){
      const now=performance.now();
      if(lastDraw) intervals.push(now-lastDraw);
      else combatStart=now;
      lastDraw=now;
    }`)
  .replace('  if (showcaseDev) {',`  Ct.prototype.play=timed("simulation",Ct.prototype.play);
  if (showcaseDev) {`)
  .replace('function Vt() {\n    if (!q) return;',`function Vt() {
    if (!q) return;
    window.battle=q;
    active=!q.done;`);
 await page.route('https://game.test/**',r=>{
   const name=new URL(r.request().url()).pathname.slice(1);
   if(!name)return r.fulfill({body:source,contentType:'text/html'});
   const file=__dirname+'/../greed-and-graves-'+phase+'/'+name;
   return fs.existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404});
 });
 await page.addInitScript(({phase,quality})=>{
   localStorage.setItem('ronin.greeds-'+(phase==='0.9.1'?'19':phase)+'.quality',quality);
 },{phase,quality});
 await page.goto('https://game.test/');
 await page.waitForSelector('body[data-graphics=ready]');
 for(const id of ['menu-sound','allModes','enterClassic','presets'])await page.click('#'+id);
 await page.locator('article').filter({hasText:'Elite Encounters'}).getByText('Load',{exact:true}).click();
 await page.click('#invade');
 await page.waitForSelector('body.resolved',{timeout:85000});
 const sample=await page.evaluate(()=>report());
 assert.deepEqual(errors,[]);
 assert.equal(sample.simulatedClockMs,20450);
 assert.equal(sample.fire,102);
 assert(sample.audioMs>0);
 console.log(JSON.stringify({phase,width,height,quality,...sample}));
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  for(const phase of ['0.9.1','intelligence'])await play(browser,phase,390,844,'medium');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
