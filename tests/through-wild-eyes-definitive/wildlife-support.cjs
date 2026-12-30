const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('assert/strict');
const [url, label] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 1024, height: 768 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
    });
    p.setDefaultTimeout(120000);
    await p.addInitScript(() => {
      let seed = 8123;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    });
    await p.goto(url + '?q=low&autostart=1&species=flyingfox');
    await p.waitForFunction(() => window.__twe?.started);
    const result = await p.evaluate(async () => {
      const g = __twe,
        r = g.renderer,
        tree = g.W.trees,
        c = g.camera;
      r.setAnimationLoop(null);
      g.W.P.dyn = false;
      g.advance = () => {};
      g.clock.base = new Date('2026-04-10T00:00:00Z');
      g.clock.set(20.5, 0);
      g.applyLighting();
      g.t = 6;
      g.setSpecies('flyingfox', { quiet: true });
      g.placeAtStart(g.animal);
      g.rig.set('third');
      g.rig.pos = null;
      g.step(5);
      g.rig.update(0.04, g.animal, g.input.read());
      const point = g.animal.site.tree,
        trunk = tree.list[point];
      const source = performance
        .getEntriesByType('resource')
        .find((row) => row.name.includes('/ronin-wildlife/contact.js'));
      const { barkSupport, barkProfile } = await import(source.name);
      const branches = g.env.branches,
        treeSite = g.animal.site;
      const mesh = branches.bark[treeSite.type],
        branch = branches.local[treeSite.type][treeSite.id % 64];
      const contact = barkSupport(g.animal);
      const samples = barkProfile(mesh, branch, true);
      const support = {
        correction: contact.centre,
        slope: contact.slope,
        hits: samples.filter((x) => x !== 0).length,
      };
      const contains = () =>
        tree.meshes[trunk.t].some(({ bark }) => {
          const m = bark.instanceMatrix.array;
          for (let i = 0; i < bark.count; i++)
            if (Math.hypot(m[i * 16 + 12] - trunk.x, m[i * 16 + 14] - trunk.z) < 0.005) return true;
          return false;
        });
      const pos = c.position.clone(),
        rot = c.quaternion.clone();
      const draw = () => {
        g.frame();
        return {
          present: contains(),
          image: r.domElement.toDataURL().split(',')[1],
          calls: r.info.render.calls,
        };
      };
      const settled = draw();
      c.position.x -= 800;
      c.updateMatrixWorld();
      g.frame();
      tree.update(c, 0, true);
      const absent = !contains();
      c.position.copy(pos);
      c.quaternion.copy(rot);
      const instant = draw();
      tree.update(c, 0, true);
      const full = draw(),
        version = tree.imp.instanceMatrix.version;
      g.frame();
      return {
        support,
        point,
        absent,
        instant,
        full,
        settled,
        quiet: tree.imp.instanceMatrix.version === version,
        gl: r.getContext().getError(),
        pos: pos.toArray(),
        rot: rot.toArray(),
      };
    });
    for (const k of ['instant', 'full', 'settled']) {
      fs.writeFileSync(label + '-' + k + '.png', Buffer.from(result[k].image, 'base64'));
      delete result[k].image;
    }
    fs.writeFileSync(label + '.json', JSON.stringify(result, null, 2));
    console.log(result);
    assert(
      result.support.hits > 0 &&
        Math.abs(result.support.correction) <= 0.009 &&
        Number.isFinite(result.support.slope),
    );
    assert(result.absent && result.full.present && result.instant.present && result.quiet && !result.gl);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
