// Phase 10 checks: the Free Roam autopilot (each animal goes about its life by itself; steering or an action takes over)
// and the riverfront (the map continues down the river to the city and the white-lattice museum).
(() => {
  const g = window.__twe, E = g.env, I = g.input, out = {}, $ = id => document.getElementById(id);
  const run = (sp, time, secs, prep) => { const o = {};
    $('summary').classList.remove('on'); g.setSpecies(sp, { quiet: true }); g.save.settings.time = time; g.setMode('free'); g.applyModeRules(); g.step(2); if (prep) prep();
    const a = g.animal, rec = g.rec(), f0 = rec.stats.feeds || 0, p0 = a.pos.clone(), s0 = g._skimT || 0; let path = 0; const last = a.pos.clone();
    g.autopilot.log = []; g.autopilot.t = 0; g.autopilot.fails = 0; g.onAction('autopilot'); o.started = g.autopilot.on;
    for (let i = 0; i < secs; i++) { g.step(30); path += a.pos.distanceTo(last); last.copy(a.pos); if (!g.autopilot.on) break; }
    Object.assign(o, { stillOn: g.autopilot.on, feeds: (rec.stats.feeds || 0) - f0, path: Math.round(path), skimmed: (g._skimT || 0) !== s0, state: a.state, denned: !!a.denned,
      acts: [...new Set(g.autopilot.log.map(x => x[1].replace(/ \(\d+ m\)/, '')))].slice(0, 12) });
    if (g.autopilot.on) g.onAction('autopilot'); return o; };
  try {
    out.cockatoo = run('cockatoo', null, 60);
    out.flyingfox = run('flyingfox', 'dusk', 60, () => { if (g.needs.on) g.needs.v.water = 10; g.autopilot.cycle = 2; });
    out.possumDay = run('possum', 'midday', 45);
    out.ibisNight = run('ibis', 'night', 40); out.ibisNight.roostTree = g.ibises.roostTree; out.ibisNight.tree = g.animal.site?.tree;
    // taking over
    const t = out.takeover = {}; $('summary').classList.remove('on'); g.setSpecies('cockatoo', { quiet: true }); g.save.settings.time = null; g.setMode('free'); g.step(2);
    g.hud.acc = 1; g.hud.update(0.2); t.button = !$('bAuto').hidden; $('bAuto').click(); g.step(20); t.on = g.autopilot.on; g.hud.acc = 1; g.hud.update(0.2); t.status = $('objHead').textContent.startsWith('Autopilot') && $('objText').textContent.length > 3;
    g.onAction('camera'); g.onAction('vision'); g.step(3); t.keptOnCameraAndVision = g.autopilot.on; g.onAction('vision'); g.rig.set('third');
    I.keys.KeyA = true; g.step(2); I.keys.KeyA = false; t.steerTakesOver = !g.autopilot.on;
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyO' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyO' })); g.step(5); t.keyO = g.autopilot.on; g.onAction('call'); t.actionTakesOver = !g.autopilot.on;
    g.onAction('autopilot'); g.setMode('career', { def: g.M.careerDef('sc_perch') }); g.step(3); g.hud.acc = 1; g.hud.update(0.2); t.offInCareer = !g.autopilot.on && $('bAuto').hidden && !document.body.classList.contains('freeauto');
    $('summary').classList.remove('on'); g.setMode('free'); g.step(2);
    // the riverfront
    const R = g.riverfront, rf = out.riverfront = {}; let meshes = 0; R?.traverse(o => { if (o.isMesh) meshes++; });
    rf.meshes = meshes; rf.seam = Math.max(...[-100, 0, 100, 200, 300].map(z => Math.abs(E.H(894, z) - E.H(897, z)))).toFixed(2);
    rf.groundEast = +(E.H(1060, 60) - E.waterLevel).toFixed(1); rf.museumRoof = Math.round(E.roofAt(1040, 277) - E.H(1040, 277)); g.animal.placeOnGround(1000, 175, 0); g.step(45); rf.placeMuseum = g.placeText; g.animal.placeOnGround(1150, 330, 0); g.step(45); rf.placeCity = g.placeText; rf.groundState = g.animal.state;
  } catch (e) { out.err = String(e.stack || e).slice(0, 700); }
  try { g.save.settings.time = null; $('summary').classList.remove('on'); g.setMode('free'); } catch (e) { /* restored as far as possible */ }
  return out;
})()
