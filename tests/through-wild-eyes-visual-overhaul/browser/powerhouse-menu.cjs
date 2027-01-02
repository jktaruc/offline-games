// Run against the packaged edition at TWE_URL in a fresh Playwright profile.
// Keep the real DOM, input handlers, game state and cameras. Sample frames
// manually so software rendering speed cannot move the player past a cue.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const base = process.env.TWE_URL || 'http://127.0.0.1:8770/through-wild-eyes-visual-overhaul/';

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BINARY || undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-compositing']});
  try {
    const p = await browser.newPage({hasTouch:true,isMobile:true, viewport:{width:390,height:844}});
    p.setDefaultTimeout(180000);
    const errors = [];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      const raf = requestAnimationFrame;
      window.requestAnimationFrame = cb => raf(t=>{
        if (!window.__twe?.started) cb(t);
        else __twe.renderer.setAnimationLoop(null);
      });
    });
    const tap = async selector => {
      const b = await p.evaluate(s=>{
        const el=document.querySelector(s);
        el.scrollIntoView({block:'center'});
        const r=el.getBoundingClientRect();
        if(!r.width || !r.height || el.disabled) throw Error('Unavailable '+s);
        return [r.x+r.width/2,r.y+r.height/2];
      },selector);
      await p.touchscreen.tap(...b);
    };
    const sample = async name => {
      await p.evaluate(()=>{__twe.hud.update(.2);__twe.frame();});
      if(process.env.TWE_SHOTS) await p.screenshot({path:process.env.TWE_SHOTS+'/'+name+'.png'});
    };
    const current = async id=>{
      await tap('#bMenu');
      assert.equal(await p.locator('#modeChoices [aria-pressed=true]').count(),1);
      assert.equal(await p.getAttribute('#'+id,'aria-pressed'),'true');
      assert.equal(await p.locator('#modeChoices button:visible').count(),id==='mLab'?13:4);
    };
    await p.goto(base+'?q=low',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.TWE?.tReady || window.TWE?.failed,null,{polling:200});
    assert.equal(await p.evaluate(()=>!!TWE.failed),false);
    assert.match(await p.innerText('#ldRiver'), /pollen.*Mum/);
    assert.match(await p.innerText('#ldFeather'), /Pip.*home/);
    for(const viewport of [{width:844,height:390},{width:390,height:844}]){
      await p.setViewportSize(viewport);
      await tap('#ldFree');
      assert.match(await p.innerText('#ldFreeHelp'), /no finish line/);
      assert.ok(await p.isVisible('#ldFreeHelp'));
      assert.ok(!await p.isVisible('#ldTourHelp'));
      if(process.env.TWE_SHOTS) await p.screenshot({path:process.env.TWE_SHOTS+'/choose-'+viewport.width+'.png'});
      assert.ok(await p.evaluate(()=>document.getElementById('loader').scrollWidth<=innerWidth+1));
      await tap('#ldTour');
      assert.ok(await p.isVisible('#ldTourHelp'));
      assert.match(await p.innerText('#ldTourHelp'), /plays automatically/);
      assert.ok(!await p.isVisible('#ldFreeHelp'));
    }
    // A highlighted documentary selector must never hijack an adventure.
    await tap('#ldFeather');
    await sample('pip');
    assert.equal(await p.innerText('#objHead'),'Meet Pip');
    assert.match(await p.innerText('#objText'), /Pip.*home/);
    assert.equal(await p.getAttribute('#goalProgress','aria-valuenow'),'1');
    assert.match(await p.innerText('#obj #prompt'),/Share.*gumnut.*Keep/);
    assert.equal(await p.evaluate(()=>__twe.feather.step),'play');
    await current('mFeather');
    await p.evaluate(()=>{window.firstStory=__twe.story;});
    await tap('#mFeather');
    assert.ok(await p.evaluate(()=>!__twe.paused && firstStory===__twe.story));
    await current('mFeather');
    await tap('#moreModes summary');
    assert.equal(await p.locator('#modeChoices button:visible').count(),13);
    await tap('#mLab');
    await current('mLab');
    await tap('#mRiver');
    await sample('night');
    assert.equal(await p.innerText('#objHead'),'Leave the colony');
    assert.match(await p.innerText('#objText'),/pollen.*Mum/);
    assert.equal(await p.innerText('#obj #prompt'),'Hold Let go to fly');
    assert.equal(await p.innerText('#goalFeedback'),'');
    assert.equal(await p.evaluate(()=>__twe.dusk.step),'leave');
    assert.doesNotMatch(await p.locator('body').innerText(),/Flight Lab: fly through/);
    await p.keyboard.down('Space');
    await p.evaluate(()=>{for(let i=0;i<15;i++)__twe.advance(1/30);});
    await p.keyboard.up('Space');
    await p.evaluate(()=>__twe.hud.update(.2));
    assert.equal(await p.getAttribute('#goalProgress','aria-valuenow'),'2');
    assert.equal(await p.innerText('#objHead'),'Find the flowers');
    assert.match(await p.innerText('#goalFeedback'), /✓/);
    assert.equal(await p.innerText('#obj #prompt'),'Tap Sniff');
    await current('mRiver');
    await tap('#mRiver');
    assert.equal(await p.evaluate(()=>__twe.animal.state),'fly');
    await current('mRiver');
    await tap('#mFree');
    await sample('free');
    assert.ok(!await p.isVisible('#goalProgress'));
    assert.equal(await p.textContent('#goalFeedback'),'');
    assert.equal(await p.locator('#obj #prompt').count(),0);
    assert.equal(await p.evaluate(()=>__twe.mode),'free');
    assert.ok(!await p.isVisible('#fps'));
    assert.deepEqual(errors,[]);
    console.log('PASS launch, touch layout, 4 main choices, 9 more, active story, resume and clean transition');
  } finally { await browser.close(); }
}
check().catch(e=>{console.error(e);process.exitCode=1;});
