// Phase 9 checks: tip cards, sound cues, text size, reduced motion, the scene optimisations, far-away animals animating,
// landing transitions (pose cross-fade, camera easing, leaves), and the invalid-position guards.
(() => {
  const g = window.__twe, E = g.env, out = {}, $ = id => document.getElementById(id), sum = () => $('summary').classList.remove('on');
  try {
    // ---- tip cards: one for the animal and one for a Phase 8 mode, shown once; Show tips again; No more tips
    sum(); window.__TWE_NO_TIPS = false; g.save.settings.tips = true; g.save.tutorials = {}; g.setSpecies('ibis', { quiet: true }); g.setMode('free'); g.step(2); g.hud.acc = 1; g.hud.update(0.2);
    const t1 = [$('tip').classList.contains('on'), $('tipHead').textContent]; $('tipOk').click(); const t2 = $('tip').classList.contains('on');
    g.setMode('career', { def: g.M.careerDef('ib_forage') }); g.step(2); g.hud.acc = 1; g.hud.update(0.2); const t3 = [$('tip').classList.contains('on'), $('tipHead').textContent]; $('tipOk').click();
    g.setMode('free'); g.step(2); g.hud.acc = 1; g.hud.update(0.2); const t4 = $('tip').classList.contains('on');            // already seen: no card
    $('qTips').click(); const t5 = Object.keys(g.save.tutorials).length === 0; g.hud.acc = 1; g.hud.update(0.2); const t6 = $('tip').classList.contains('on'); $('tipOff').click();
    g.save.tutorials = {}; g.hud.acc = 1; g.hud.update(0.2); const t7 = $('tip').classList.contains('on');
    out.tips = { animal: t1, closes: !t2, mode: t3, once: !t4, replay: t5 && t6, off: g.save.settings.tips === false && !t7 };
    g.save.settings.tips = true; window.__TWE_NO_TIPS = true; $('tip').classList.remove('on');
    // ---- sound cues (subtitles on): shown, then held back for their gap
    g.save.settings.subtitles = true; g.hud.cues = {}; g.voices.cue('alarm', '[Cockatoos screech an alarm]', 12); const c1 = $('toast').textContent; $('toast').textContent = ''; g.voices.cue('alarm', '[Cockatoos screech an alarm]', 12); const c2 = $('toast').textContent;
    g.save.settings.subtitles = false; g.hud.cues = {}; g.voices.cue('thunder', '[Thunder rumbles]', 20); const c3 = $('toast').textContent; g.save.settings.subtitles = true;
    out.cues = { shown: c1.includes('alarm'), gap: c2 === '', offWithSubtitles: !c3.includes('Thunder') };
    // ---- text size
    $('qText').value = 'larger'; $('qText').onchange(); const fs = parseFloat(getComputedStyle($('prompt')).fontSize); $('qText').value = 'normal'; $('qText').onchange(); const fs0 = parseFloat(getComputedStyle($('prompt')).fontSize);
    out.textSize = { larger: fs, normal: fs0 };
    // ---- reduced motion: the cinematic camera holds a steady angle
    g.rig.reduced = true; g.rig.set('cinematic'); const o0 = g.rig.orbit; g.step(60); out.reduced = { orbitStill: g.rig.orbit === o0 }; g.rig.reduced = false; g.rig.set('third');
    // ---- scene optimisations
    const bl = g.res.group.children[0], bridges = g.scene.children.find(c => c.name === 'bridges');
    g.setSpecies('cockatoo', { quiet: true }); g.animal.placeOnGround(340, 205, 0); g.step(3); const campFar = g.camp.roost.visible;
    g.setSpecies('flyingfox', { quiet: true }); g.setMode('free'); g.step(3); const campNear = g.camp.roost.visible;
    out.scene = { blossomTris: bl.geometry.index ? bl.geometry.index.count / 3 : bl.geometry.attributes.position.count / 3, bridgeMeshes: bridges ? bridges.children.length : -1, campFar, campNear };
    // ---- far-away AI animals keep animating (the model follows the animal), every one of them
    g.setSpecies('cockatoo', { quiet: true }); g.animal.placeOnGround(340, 205, 0); g.step(90);
    const lag = L => L.filter(b => !b.parked).map(b => +b.model.root.position.distanceTo(b.pos).toFixed(2)); out.farSync = { ducks: lag(g.ducks.birds), ibis: lag(g.ibises.birds), kookas: lag(g.kookas.list), cockatoos: lag(g.flock.birds) };
    out.shadowsFar = g.ducks.birds.filter(b => b.pos.distanceTo(g.camera.position) > 40).every(b => b._shadowOn === false);
    // ---- landing: the pose cross-fades, the camera eases, leaves fall
    const a = g.animal, s = E.branches.nearest(new a.pos.constructor(330, E.H(330, 200) + 8, 200), 0, 60, 'top', 0.02); a.placeOnSite(s); g.step(5); a.act('takeoff'); g.step(2); const xfTake = !!a._xs; g.step(45);
    a.act('perchAt', { site: s }); let k = 0; while (a.state === 'approach' && k++ < 400) g.step(1); const xfLand = !!a._xs, ease = g.rig.easeT > 0, leaves = g.leafFx.mesh.count; g.step(12); const xfDone = !a._xs;
    out.landing = { state: a.state, xfTake, xfLand, xfDone, ease, leaves };
    out.guards = { cameraFixes: g.rig.fixes || 0, positionFixes: g.nanFixes || 0 };
    // the guard itself: a NaN position is repaired on the next step
    g.animal.pos.set(NaN, NaN, NaN); g.step(2); out.guardWorks = Number.isFinite(g.animal.pos.x + g.animal.pos.y + g.animal.pos.z) && g.nanFixes === out.guards.positionFixes + 1;
    g.setMode('free');
  } catch (e) { out.err = String(e.stack || e).slice(0, 900); }
  return out;
})()
