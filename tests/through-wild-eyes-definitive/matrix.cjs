const assert = require('node:assert/strict');
module.exports = async (p) => {
  const counts = await p.evaluate(() => {
    const ids = ['cockatoo', 'flyingfox', 'duck', 'possum', 'waterdragon', 'ibis', 'kookaburra'],
      M = g.M,
      counts = {};
    function check(mode, opts = {}) {
      g.setMode(mode, opts);
      g.step(10);
      const a = g.animal;
      g.hud.acc = 1;
      g.hud.update(0.1);
      if (
        g.mode !== mode ||
        !a.model.root.visible ||
        !Number.isFinite(a.pos.length() + g.camera.position.length())
      )
        throw Error(a.species.id + ': ' + mode);
      counts[mode] = (counts[mode] || 0) + 1;
    }
    for (const id of ids) {
      g.setMode('free');
      g.setSpecies(id);
      for (const mode of ['free', 'survival', 'story', 'discovery', 'sandbox']) check(mode);
      if (['cockatoo', 'flyingfox'].includes(id)) check('life');
      if (!g.animal.species.flight.none) check('lab');
      if (M.JOURNEYS[id]) check('journey', { def: { ...M.JOURNEYS[id], species: id } });
      for (const d of M.CAREER[id]) check('career', { def: M.careerDef(d.id) });
    }
    check('daily', { def: M.dailyDef(M.dateKey(), ids) });
    g.setMode('free');
    g.setSpecies('duck');
    g.placeAtStart(g.animal);
    g.input.keys.KeyW = true;
    g.step(60);
    g.input.keys.KeyW = false;
    if (g.animal.state !== 'swim' || !g.animal.speed) throw Error('paddle');
    g.onAction('primary-down');
    g.step(30);
    if (g.animal.state !== 'fly') throw Error('splash');
    g.setSpecies('cockatoo');
    g.placeAtStart(g.animal);
    const a = g.animal,
      t = g.env.trees[a.site.tree];
    a.site = null;
    a.state = 'fly';
    a.pos.set(t.x + 0.02, t.y + 2, t.z);
    a.speed = 5;
    a.yaw = 0;
    a.vy = 0;
    g.step(1);
    if (Math.hypot(a.pos.x - t.x, a.pos.z - t.z) < 0.2) throw Error('stem');
    g.rig.set('third');
    g.rig.update(0.05, a, g.input.read());
    if (g.rig.fixes) throw Error('bad camera');
    return counts;
  });
  console.log('modes, swim, takeoff, stem', counts);
  assert.equal(counts.career, 14);
  assert.equal(counts.story, 7);
};
