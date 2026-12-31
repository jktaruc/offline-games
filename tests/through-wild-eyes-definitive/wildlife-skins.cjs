// Run against the isolated two-species preview. The high path exercises
// real skinning shaders and the offline cache. Simulate one broken asset
// in a second, worker-free context so the fault cannot reach a user cache.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=(process.env.RONIN_URL||'http://127.0.0.1:8776')+'/through-wild-eyes-visual-overhaul/';
(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME_BINARY||'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
  });
  try {
    for(const mode of ['high','fault','low']) {
      const context=await browser.newContext({viewport:{width:800,height:600},
        hasTouch:true,serviceWorkers:mode==='high'?'allow':'block'});
      const page=await context.newPage(), errors=[], requests=[];
      page.setDefaultTimeout(180000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{
        if(m.type()==='error' && /WebGL|Shader|GL_INVALID/.test(m.text())) errors.push(m.text());
      });
      page.on('request',r=>{if(r.url().startsWith(url+'wildlife/') && r.url().includes('.glb'))requests.push(r.url())});
      if(mode==='fault') await page.route('**/wildlife/flyingfox.glb',r=>r.fulfill({status:200,body:'truncated'}));
      const preset=mode==='fault'?'medium':mode;
      if(mode==='high'){
        await page.goto(url+'?q=high',{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>navigator.serviceWorker.controller && window.TWE?.tReady);
        await context.setOffline(true);
      }
      const nav=await page.goto(url+'?autostart=1&species=flyingfox&q='+preset,{waitUntil:'domcontentloaded'});
      if(mode==='high')assert(nav.fromServiceWorker());
      await page.waitForFunction(()=>window.__twe?.started);
      const result=await page.evaluate(()=>{
        const g=window.__twe;
        g.renderer.setAnimationLoop(null);
        g.renderer.info.autoReset=false;
        g.advance=()=>{};
        const out={build:TWE.build,preset:g.presetName,online:navigator.onLine};
        for(const id of ['flyingfox','cockatoo']){
          g.setSpecies(id,{quiet:true});
          const a=g.animal,m=a.model;
          g.placeAtStart(a);
          g.rig.set('third');
          g.step(4);
          g.frame();
          const skin=m.skin;
          if(skin) {
            m.detail(12,false);m.detail(12,false);
            const reduced=skin.geometry.drawRange.count;
            m.detail(12,true);
            if(!(reduced<skin.geometry.drawRange.count))throw Error('No detail recovery');
          }
          if(!a.act('takeoff')) throw Error('Takeoff failed');
          g.input.held.primary=true;
          g.step(20);
          g.renderer.info.reset();
          g.frame();
          const gl=g.renderer.getContext();
          out[id]={bones:skin?.skeleton.bones.length||0,draws:g.renderer.info.render.calls,
            uploaded:!!skin?.skeleton.boneTexture, state:a.state,error:gl.getError()};
        }
        return out;
      });
      console.log(mode,JSON.stringify(result));
      assert.equal(result.preset,preset);
      if(mode==='high') assert(!result.online);
      if(mode==='low') assert.deepEqual(requests,[]);
      for(const id of ['flyingfox','cockatoo']){
        const r=result[id], detailed=mode==='high'||(mode==='fault'&&id==='cockatoo');
        assert.equal(r.bones,detailed?8:0);
        assert.equal(r.uploaded,detailed);
        assert(r.draws>0 && !r.error && r.state==='fly');
      }
      assert.deepEqual(errors,[]);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
