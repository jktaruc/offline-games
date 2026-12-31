// Serve the repository root over HTTP and run with Node and Playwright.
// Advance the display clock, use the same keyboard and buttons as a player,
// and read the issued hints. The test never sets a position or a score.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PW_MODULE||'playwright');
const origin=process.env.RONIN_URL||'http://127.0.0.1:8784';
const url=origin+'/through-wild-eyes-25d/'+(process.env.RIVER_QUERY||'');
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,
    ...(process.env.RIVER_PROXY?{proxy:{server:process.env.RIVER_PROXY}}:{})});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    p.on('response',res=>{if(!res.ok()&&res.status()>=400)errors.push(res.url());});
    await p.addInitScript(()=>{
      const queue=[];
      let time=10;
      window.requestAnimationFrame=callback=>queue.push(callback);
      window.framesForTest=n=>{
        for(let i=0;i<n;i++){
          time+=100;
          for(const f of queue.splice(0))f(time);
        }
        return window.river.get();
      };
    });
    const open=async()=>{
      const res=await p.goto(url,{waitUntil:'domcontentloaded'});
      assert.ok(res.ok());
      await p.waitForFunction(()=>window.river?.get().phase==='menu',null,{polling:100});
    };
    const press=id=>p.evaluate(id=>document.getElementById(id).click(),id);
    const frames=n=>p.evaluate(n=>window.framesForTest(n),n);
    await open();
    for(const species of ['cockatoo','fox']){
      await press(species);await press('play');
      const s=await frames(12);assert.ok(!s.auto);assert.equal(s.species,species);
      await p.keyboard.down('Space');
      const higher=await frames(5);assert.ok(higher.altitude<s.altitude);
      await press('pause');
      const stopped=await frames(8);
      assert.equal(stopped.progress,higher.progress);assert.equal(stopped.held,0);
      await p.keyboard.up('Space');await press('resume');await press('vision');
      const out=await p.evaluate(()=>{
        let held=false;
        function hold(value){
          if(value===held)return;
          held=value;
          window.dispatchEvent(new KeyboardEvent(value?'keydown':'keyup',{code:'Space'}));
        }
        let ticks=0;
        for(;ticks<270;ticks++){
          const state=window.framesForTest(2);
          if(state.phase==='done')break;
          const message=document.getElementById('message').textContent;
          if(message.includes('↑'))hold(true);
          else if(message.includes('↓'))hold(false);
          else hold(ticks%5<2);
        }
        hold(false);return window.river.get();
      });
      console.log('Manual',species,out.food,'of 6');
      assert.equal(out.phase,'done');
      assert.ok(!out.assisted && out.food>=4);
      assert.equal(out.best,out.food);
      await press('home');
    }
    await open();
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('twe-river-flight-v1')));
    assert.ok(saved.cockatooSolo>=4 && saved.foxSolo>=4);
    await press('cockatoo');await press('guide');
    for(const species of ['cockatoo','fox']){
      if(species==='fox')await press('switch');
      const end=await frames(483);
      assert.equal(end.species,species);assert.equal(end.phase,'done');
      assert.equal(end.food,6);assert.ok(end.assisted);
      console.log('Guide',species,end.food,'of 6');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
