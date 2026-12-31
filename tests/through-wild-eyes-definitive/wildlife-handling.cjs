// Exercise real food nodes and the normal consumption and interruption paths.
// Use a fresh, disposable context. Only the launch point is chosen by the test.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.RONIN_URL || 'http://127.0.0.1:8776';

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BINARY || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader'],
  });
  try {
    const page = await browser.newPage({
      hasTouch:true, isMobile:true, viewport:{width:960,height:540}, serviceWorkers:'block',
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(120000);
    await page.goto(base + '/through-wild-eyes-visual-overhaul/?q=low&species=flyingfox&autostart=1');
    await page.waitForFunction(() => window.__twe?.started);
    await page.evaluate(() => {
      __twe.renderer.setAnimationLoop(null);
      __twe.clock.set(14, 0);
    });
    for (const [id, food] of [['flyingfox','fig'], ['cockatoo','gumnut']]) {
      const result = await page.evaluate(({id, food}) => {
        const g=__twe;
        g.setSpecies(id,{quiet:true});
        const a=g.animal, {branches,trees}=g.env;
        const node=g.res.nodes.find(n => n.kind===food && n.uses>1);
        if (!node) throw Error('No food available for '+id);
        const candidates=branches.local[trees[node.tree].t];
        const site=candidates.map((_,i)=>branches.site(node.tree,i)).find(s=>s && s.r>.025 && !s.hollow);
        if(!site) throw Error('No usable branch in '+node.tree);
        a.placeOnSite(site);
        g.rig.set('third');
        g.step(18);
        if(g.food!==node || !g.interact()) throw Error('No feeding action at site '+site.id);
        const prop=a.model.head.getObjectByName('Food · '+food);
        const initial=node.uses;
        g.step(34);
        const moving=id==='flyingfox' ? a.model.captureBend()[10]<-.7 :
          a.model.root.getObjectByName('Left tarsus').position.y>.12;
        const held=prop.visible && moving;
        g.step(90);
        const finished=!prop.visible && !a.feedT && node.uses===initial-1;
        if(!g.interact()) throw Error('Could not start a second bout');
        g.step(24);
        const resumed=prop.visible;
        const launched=a.act('takeoff');
        g.step(17);
        g.frame();
        let finite=true;
        a.model.root.traverse(o=>{finite &&= o.matrixWorld.elements.every(Number.isFinite)});
        return {id,food,held,finished,resumed,launched,finite,
          hidden:!prop.visible,remaining:node.uses,initial,state:a.state,gl:g.renderer.getContext().getError()};
      },{id,food});
      console.log(result);
      assert(result.held && result.finished && result.resumed && result.launched && result.finite);
      assert(result.hidden && result.state==='fly' && result.remaining===result.initial-1 && !result.gl);
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
