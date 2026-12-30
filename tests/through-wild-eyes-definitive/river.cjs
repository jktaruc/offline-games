const assert = require('node:assert/strict');
module.exports = async (p) => {
  await p.evaluate(() => {
    g.onAction('autopilot');
    window.record = [];
  });
  let city = false;
  for (let n = 0; n < 36; n++) {
    const r = await p.evaluate(() => {
      const a = g.animal;
      for (let i = 0; i < 200 && g.dusk; i++) {
        const d = g.dusk;
        if (record[record.length - 1] !== d.step) record.push(d.step);
        if (a.state === 'hang' && !a.feedT) {
          if (
            (d.step === 'nectar' || d.step === 'carry') &&
            g.food?.kind === 'blossom' &&
            g.lastBlossomTree !== a.site.tree
          )
            g.onAction('land');
          else g.onAction('primary-down');
        }
        if (d.step === 'scent') g.onAction('sense');
        if (a.state === 'fly' && d.landing() && g.target?.tree === d.site.tree) g.onAction('land');
        g.step(1, 0.05);
        if (d.step === 'city' && !window.shot && a.pos.x > 970) {
          window.shot = true;
          g.hud.acc = 1;
          g.frame();
          return 'city';
        }
      }
      return g.dusk ? null : [record, g.rec().story.dusk, g.rec().stats.pollinated, g.animal.state];
    });
    if (r === 'city') {
      city = true;
      // After an orientation change let pending resize observers run before
      // rendering the capture. The real-time animation loop is stopped.
      await p.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        for (let i = 0; i < 3; ++i) {
          g.hud.acc = 1;
          g.frame();
          await new Promise(requestAnimationFrame);
        }
        if (g.renderer.getContext().isContextLost()) throw Error('lost WebGL context');
      });
      await p.screenshot({
        path: (process.env.SHOTS || require('node:path').resolve('..', 'shots')) + '/city.jpg',
      });
      continue;
    }
    if (r) {
      console.log(r);
      assert(
        city &&
          r[0].length === 7 &&
          r[1].done &&
          r[1].best >= 3 &&
          r[1].best <= 5 &&
          r[2] >= 1 &&
          r[3] === 'hang',
      );
      return;
    }
  }
  throw Error(await p.evaluate(() => [record, g.animal.state, g.animal.pos.toArray()]));
};
