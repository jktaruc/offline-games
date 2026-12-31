// Serve the repo root at RONIN_URL. These checks advance the display clock
// and operate the game's own controls. Scores and positions are read-only.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PW_MODULE||'playwright');
const root=process.env.RONIN_URL||'http://127.0.0.1:8784';
const url=process.env.PARK_URL||root+'/parramatta-park-25d/';
async function run(){
  const browser=await chromium.launch({
    executablePath:process.env.CHROME_BINARY||undefined,
    ...(process.env.PARK_PROXY?{proxy:{server:process.env.PARK_PROXY}}:{})
  });
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    await page.addInitScript(()=>{
      const queue=[];
      let ms=0;
      window.requestAnimationFrame=f=>queue.push(f);
      window.runFrames=n=>{
        for(let i=0;i<n;i++){
          ms+=125;
          for(const f of queue.splice(0))f(ms);
        }
        return window.parkState();
      };
    });
    const press=selector=>page.evaluate(s=>document.querySelector(s).click(),selector);
    const advance=n=>page.evaluate(n=>window.runFrames(n),n);
    async function load(){
      const res=await page.goto(url,{waitUntil:'domcontentloaded'});
      assert.ok(res.ok());
      await page.waitForFunction(()=>window.parkState?.().phase==='menu',null,{polling:80});
    }
    await load();
    await press('#cockatoo');await press('#play');
    const start=await advance(3);
    assert.equal(start.stops,1);
    await page.keyboard.down('ArrowLeft');
    const moved=await advance(4);
    assert.ok(moved.x<start.x);
    await press('#pause');await page.keyboard.up('ArrowLeft');
    const paused=await advance(6);
    assert.equal(paused.x,moved.x);assert.equal(paused.held,0);
    await press('#resume');await press('#atlas');
    assert.equal((await advance(1)).phase,'atlas');
    assert.equal(await page.locator('#places button').count(),7);
    await press('#places button:last-child');
    const dairy=await advance(61);
    assert.equal(dairy.stops,2);assert.equal(dairy.z,-375);
    await press('#hands');assert.equal((await advance(3)).auto,true);
    await press('#hands');assert.equal((await advance(3)).auto,false);
    await load();
    assert.equal((await advance(1)).seen,2);
    await press('#fox');assert.equal((await advance(1)).seen,0);
    console.log('Manual flight, pause, atlas, takeover and separate species records passed');
    await press('#guide');
    for(const species of ['fox','cockatoo']){
      if(species==='cockatoo')await press('#switch');
      for(const [i,ticks] of [35,96,96,88,72,80,176].entries()){
        const now=await advance(ticks);
        assert.equal(now.species,species);
        assert.equal(now.phase,'play');
        assert.equal(now.stops,i+1);
      }
      const done=await advance(40);
      assert.equal(done.phase,'done');assert.equal(done.seen,7);
      console.log('Guided flight',species,done.stops,'of 7');
    }
    await load();
    assert.equal((await advance(1)).seen,7);
    await press('#fox');assert.equal((await advance(1)).seen,7);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
