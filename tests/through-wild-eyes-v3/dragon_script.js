// Phase 7 water dragon tests, driven through the real controls and the deterministic step(). Within one tree the test
// puts the dragon on the branch nearest the water instead of searching the crown for it; every walk, swim, dive,
// climb, bask and drop uses the game's own controls.
(() => {
  const g = window.__twe, E = g.env, I = g.input, out = {};
  const sum = () => document.getElementById('summary').classList.remove('on');
  const release = () => { for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft']) I.keys[k] = false; };
  const steer = (x, z) => { const a = g.animal, want = Math.atan2(-(x - a.pos.x), -(z - a.pos.z)), d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); I.keys.KeyA = d > 0.1; I.keys.KeyD = d < -0.1; return d; };
  const story = () => g.story?.step?.id || (g.story === null ? 'none' : 'end');
  const walkTo = (x, z, r = 0.8, max = 2400) => { const a = g.animal; let k = 0; while (Math.hypot(a.pos.x - x, a.pos.z - z) > r && k++ < max && (a.state === 'ground' || a.state === 'swim')) { const d = steer(x, z); I.keys.KeyW = Math.abs(d) < 1.3; I.keys.ShiftLeft = a.state === 'ground' && Math.hypot(a.pos.x - x, a.pos.z - z) > 6; g.step(1); } release(); return +Math.hypot(a.pos.x - x, a.pos.z - z).toFixed(2); };
  const still = (n) => { release(); g.step(n); };
  const nearestWater = () => { const a = g.animal; let best = null, bd = 1e9; for (const p of g.dragons.spots) { const d = Math.hypot(p.water.x - a.pos.x, p.water.z - a.pos.z); if (d < bd) { bd = d; best = p; } } return best; };
  const intoWater = () => { const a = g.animal, p = nearestWater(); if (a.state === 'ground') { walkTo(p.x, p.z, 0.8); let k = 0; while (a.state === 'ground' && k++ < 400) { steer(p.water.x, p.water.z); I.keys.KeyW = true; g.step(1); } release(); } return a.state; };
  const ashore = () => { const a = g.animal; let k = 0; while (a.state === 'swim' && k++ < 900) { if (a.submerged) g.onAction('primary-down'); if (!a.act('ashore')) { const p = nearestWater(); steer(p.x, p.z); I.keys.KeyW = true; } g.step(1); } release(); return a.state; };
  try {
    // ---- 1. Sun on the River, played through
    sum(); g.setSpecies('waterdragon', { quiet: true }); g.setMode('story'); g.step(2); const a = g.animal, S = g.story, f = S.flags, log = [];
    out.storyStart = [g.storyDef.id, a.state, Math.round(g.warmth), +g.clock.h.toFixed(1), +a.groundK?.toFixed?.(2) || null];
    // warm up: to a sunny spot, then keep still
    const ss = g.kit.sunnySpot(); if (ss && !g.dragonSun(a.pos.x, a.pos.z)) walkTo(ss.x, ss.z, 0.6); const cold = +(a.groundK || 1).toFixed(2);
    let k = 0; while (g.warmth < 60 && k++ < 60) still(15); log.push(['warm', story(), { cold, warmth: Math.round(g.warmth), basked: a.basking || f.count.bask > 0, s: k * 0.5 }]);
    // insects on the bank
    let n = g.res.nearest(a.pos, 'waterdragon', x => x.kind === 'insects'); walkTo(n.x, n.z, 1.2); g.step(2); const fk = g.food?.kind; g.onAction('land'); g.step(110);
    log.push(['insects', story(), fk, f.count['feed:insects'] || 0]);
    // a dog: into the river and dive
    g.step(10); const dog = g.eco.humans.dogs.length; intoWater(); const swam = a.state; g.onAction('primary-down'); g.step(240);
    log.push(['escape', story(), { dog, swam, sub: a.submerged, escaped: f.count.escaped || 0 }]);
    // out, up a tree beside the water, on to the branch nearest the water, and bask
    const wb = g.kit.waterBranch(); ashore(); const t = E.trees[wb.tree]; walkTo(t.x, t.z, E.branches.trunkR(t, 0.5) + 0.9);
    k = 0; while (a.state === 'ground' && k++ < 60) { steer(t.x, t.z); g.step(1); if (k % 10 === 0) g.onAction('primary-down'); } release(); const climbed = a.state;
    k = 0; while (a.state === 'climb' && k++ < 600 && a.pos.y < wb.top.y - 0.3) { I.keys.KeyW = true; g.step(1); } release(); g.onAction('primary-down'); g.step(3);
    if (a.state === 'perch') a.placeOnSite(wb); const overW = !!a.waterBelow(); k = 0; while ((f.count.baskBranch || 0) < 1 && k++ < 30) still(15);
    log.push(['branch', story(), { climbed, perch: a.state, overW, sunny: a.basking, basked: f.count.baskBranch || 0 }]);
    // evening: stay on the branch over the water
    k = 0; while (story() === 'roost' && k++ < 60) still(15); log.push(['roost', story(), { h: +g.clock.h.toFixed(1), roost: f.count.nightRoost || 0 }]);
    out.story = { log, done: document.getElementById('summary').classList.contains('on'), text: document.getElementById('sumBody').textContent.slice(0, 90), rec: g.save.species.waterdragon.story?.sunRiver };
    sum(); g.setMode('free'); g.dyn.next = 1e9; g.dyn.cur = null;
    // ---- 2. warmth: basking warms, water cools, cold slows, too hot warns; keeping still raises safety
    g.clock.set(11, 0); g.applyLighting(); g.placeAtStart(a); g.step(2); g.warmth = 20; still(2); const coldK = a.groundK; const w0 = g.warmth; still(150); const baskGain = +(g.warmth - w0).toFixed(1);
    const sMove = (() => { I.keys.KeyW = true; g.step(20); release(); return g.safetyTarget(); })(); still(90); const sStill = g.safetyTarget();
    intoWater(); const w1 = g.warmth; g.step(150); const waterLoss = +(w1 - g.warmth).toFixed(1); g.warmth = 95; g.step(2); const hotPrompt = g.promptText();
    out.warmth = { coldK: +coldK.toFixed(2), baskGain, waterLoss, hotPrompt, sMove, sStill };
    // ---- 3. diving: under, out of breath brings it up, then a branch drop into the river
    g.warmth = 60; g.onAction('primary-down'); g.step(10); const under = a.submerged, depth = +(E.waterLevel - a.pos.y).toFixed(2); a.breath = 1; g.step(60); const forced = !a.submerged;
    ashore(); const wb2 = g.kit.waterBranch(); a.placeOnSite(wb2); g.step(2); const acts = a.actions().map(x => x.id); g.onAction('primary-down'); g.step(60);
    out.dive = { under, depth, forcedUp: forced, acts, dropped: a.state === 'swim' && (a.submerged || f.count?.dropIn >= 0), sub: a.submerged };
    // ---- 4. the other dragons: a dog sends them into the water; a big male displays at a young dragon close by
    ashore(); g.dragons.reset(); const b = g.dragons.list[0]; g.eco.forced.dogs = true; g.eco.forced.offLead = true; g.step(3); const D = g.eco.humans.dogs[0]; let fled = false, under2 = false;
    if (D) for (let i = 0; i < 300 && !under2; i++) { D.dpos.set(b.pos.x + 5, 0, b.pos.z); D.pos.set(b.pos.x + 7, 0, b.pos.z); g.step(1); fled ||= b.brain.mode === 'flee'; under2 = b.brain.mode === 'under'; }
    delete g.eco.forced.dogs; delete g.eco.forced.offLead; if (D) { D.pos.set(9999, 0, 9999); D.dpos.set(9999, 0, 9999); }
    g.dragons.reset(); const m = g.dragons.list.find(x => x.brain.male); a.placeOnGround(m.pos.x + 1.6, m.pos.z + 0.6, 0); let shown = false; for (let i = 0; i < 240 && !shown; i++) { g.step(1); shown = m.call > 0 && m.brain.dispT > 0; }
    out.ai = { count: g.dragons.list.length, fled, under: under2, display: shown, notes: ['dr_display'].filter(x => g.save.codex.includes(x)) };
    // ---- 5. no Flight Lab; Survival; objectives; cost
    g.setMode('lab'); out.lab = { mode: g.mode }; g.save.settings.intensity = 'normal'; g.setMode('survival'); out.survival = { state: a.state, day: g.clock.h > 6 && g.clock.h < 9 }; g.setMode('free'); g.dyn.next = 1e9;
    g.clock.set(11, 0); g.applyLighting(); g.placeAtStart(a); g.warmth = 30; g.step(2); out.objectives = g.dyn.candidates().map(x => x.id);
    let t1 = performance.now(); for (let i = 0; i < 300; i++) g.dragons.update(1 / 30, g.camera, a, { threats: [] }); out.ms = { aiDragons: +((performance.now() - t1) / 300).toFixed(3) };
    t1 = performance.now(); for (let i = 0; i < 300; i++) g.dragonSun(a.pos.x + i * 0.1, a.pos.z); out.ms.sun = +((performance.now() - t1) / 300).toFixed(3);
    out.tris = { player: a.model.tris, ai: g.dragons.list[0]?.model.tris };
    out.notes = g.save.codex.filter(x => x.startsWith('dr_'));
  } catch (e) { out.err = String(e.stack || e).slice(0, 900); }
  release(); return out;
})()
