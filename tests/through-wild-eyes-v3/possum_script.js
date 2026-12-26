// Phase 7 possum tests, driven through the real controls and the deterministic step(). Within one tree the test
// sometimes puts the possum on a chosen branch (the branch nearest the next tree) instead of searching the crown for
// it; every climb, leap, run, feed and den uses the game's own controls. Each step reports how it got there.
(() => {
  const g = window.__twe, E = g.env, I = g.input, out = {}, V = g.animal.pos.constructor;
  const sum = () => document.getElementById('summary').classList.remove('on');
  const release = () => { for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft']) I.keys[k] = false; };
  const steer = (x, z) => { const a = g.animal, want = Math.atan2(-(x - a.pos.x), -(z - a.pos.z)), d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); I.keys.KeyA = d > 0.12; I.keys.KeyD = d < -0.12; return d; };
  const story = () => g.story?.step?.id || (g.story === null ? 'none' : 'end');
  const sites = (ti, minR = 0.02) => E.branches.siblings({ tree: ti, id: -1 }).filter(s => s.r >= minR);
  // down to the ground: on to the trunk, climb down
  const toGround = () => { const a = g.animal; if (a.denned) g.onAction('primary-down'); if (a.state === 'perch') { g.onAction('alt'); let j = 0; while (a.state === 'perch' && j++ < 300) g.step(1); } let k = 0; while (a.state === 'climb' && k++ < 900) { I.keys.KeyS = true; g.step(1); } release(); g.step(2); return a.state; };
  // run on the ground to a tree trunk and climb it, then up to a branch (or to the height of a hollow)
  const runTo = (x, z, r = 1.2, max = 4000) => { const a = g.animal; let k = 0; while (Math.hypot(a.pos.x - x, a.pos.z - z) > r && k++ < max && a.state === 'ground') { const d = steer(x, z); I.keys.KeyW = Math.abs(d) < 1.3; I.keys.ShiftLeft = Math.hypot(a.pos.x - x, a.pos.z - z) > 4; g.step(1); } release(); return Math.hypot(a.pos.x - x, a.pos.z - z); };
  const climbTree = (ti, toY) => {
    const a = g.animal, t = E.trees[ti]; runTo(t.x, t.z, E.branches.trunkR(t, 0.5) + 1.0);
    let k = 0; while (a.state === 'ground' && k++ < 60) { steer(t.x, t.z); g.step(1); if (k % 10 === 0) g.onAction('primary-down'); } release(); if (a.state !== 'climb') return false;
    k = 0; while (a.state === 'climb' && k++ < 900) { const b = a.climbM.branchAt(a, E); if (toY !== undefined ? Math.abs(a.pos.y - toY) < 0.4 : (b && !b.hollow && a.climb.h > 3)) break; I.keys.KeyW = toY === undefined || a.pos.y < toY; I.keys.KeyS = toY !== undefined && a.pos.y > toY; g.step(1); }
    release(); g.onAction('primary-down'); g.step(40); return a.state === 'perch';
  };
  try {
    // ---- 1. Night Out, played through
    sum(); g.setSpecies('possum', { quiet: true }); g.setMode('story'); g.step(2); const a = g.animal, S = g.story, f = S.flags, log = [];
    out.storyStart = [g.storyDef.id, a.state, a.denned, a.site === g.possums.playerDen, +g.clock.h.toFixed(1), +(g.clock.sunset).toFixed(1)];
    // out of the den: Leave hollow, on to the trunk, climb to a branch and step on to it
    g.onAction('primary-down'); g.step(2); g.onAction('alt'); g.step(3); const climbed0 = a.state;
    let k = 0; while (a.state === 'climb' && k++ < 600) { const b = a.climbM.branchAt(a, E); if (b && !b.hollow) break; I.keys.KeyW = true; g.step(1); } release();
    g.onAction('primary-down'); g.step(40); log.push(['out', story(), climbed0, a.state, a.site && +a.site.height.toFixed(1)]);
    // eat leaves in this tree (or the nearest tree with leaves)
    let n = g.kit.possumFood(['leaves']); if (!g.food || g.food.kind !== 'leaves') { toGround(); climbTree(n.tree); }
    const fk = g.food?.kind; g.onAction('land'); g.step(150); log.push(['leaves', story(), fk, f.count['feed:leaves'] || 0]);
    // cross to the neighbouring tree with a leap from the branch nearest it
    const c = g.possums.crossing; let pair = null, bd = 1e9;
    for (const s of sites(c.a)) for (const o of sites(c.b)) { if (Math.abs(s.top.y - o.top.y) > 1.5) continue; const d = s.top.distanceTo(o.top); if (d < bd) { bd = d; pair = [s, o]; } }
    if (a.site?.tree !== c.a && a.site?.tree !== c.b) { toGround(); climbTree(c.a); }
    const [from, to] = a.site?.tree === c.b ? [pair[1], pair[0]] : pair; a.placeOnSite(from); const fv = to.top.clone().sub(from.top); g.step(1); const want = Math.atan2(-fv.x, -fv.z); a.lookYaw = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));   // look towards the next tree
    const lt = a.branch.leapTarget(a, E); g.onAction('primary-down'); g.step(40);
    log.push(['cross', story(), { gap: +bd.toFixed(2), target: lt && lt.tree, landed: a.site?.tree, crossings: f.count.crossTree || 0 }]);
    // get past the neighbour's tree on the ground and away again
    const nb = g.kit.possumNeighbour(), tr = g.possums.territory(nb); toGround();
    const away = new V(a.pos.x - tr.x, 0, a.pos.z - tr.z).normalize(); runTo(tr.x + away.z * 10, tr.z - away.x * 10, 1.5); runTo(tr.x - away.x * 30, tr.z - away.z * 30, 2);
    log.push(['neighbour', story(), { passed: f.count.passedNeighbour || 0, disputes: f.disputes || 0 }]);
    // something sweet: run to a flowering gum (or a fig), climb into it and feed
    n = g.kit.possumFood(['blossom', 'fig']); const dist = Math.round(Math.hypot(n.x - a.pos.x, n.z - a.pos.z)), up = climbTree(n.tree); const sk = g.food?.kind; g.onAction('land'); g.step(150);
    log.push(['sweet', story(), { kind: n.kind, dist, up, food: sk, fed: (f.count['feed:blossom'] || 0) + (f.count['feed:fig'] || 0), h: +g.clock.h.toFixed(1) }]);
    // dawn: a free hollow; climb to it, step in and den
    const den = g.kit.freeDen(); toGround(); const inTree = climbTree(den.tree, den.top.y); const atDen = a.site === den; if (!a.denned && a.site?.hollow) g.onAction('land'); g.step(5);
    log.push(['den', story(), { free: !den.occupied, inTree, atDen, denned: a.denned, h: +g.clock.h.toFixed(1) }]);
    out.story = { log, done: document.getElementById('summary').classList.contains('on'), text: document.getElementById('sumBody').textContent.slice(0, 100), rec: g.save.species.possum.story?.nightOut };
    sum(); g.setMode('free'); g.dyn.next = 1e9; g.dyn.cur = null;
    // ---- 2. movement: climbing speed and height, trunk to branch and back, walking the branches, wobbling on a thin one
    g.clock.set(g.clock.sunset + 1, 0); g.applyLighting(); g.placeAtStart(a); g.onAction('primary-down'); g.onAction('alt'); g.step(2);
    let h0 = a.climb.h; I.keys.KeyW = true; g.step(30); const climbV = (a.climb.h - h0); k = 0; while (k++ < 900 && a.climb.h < 30) { const hh = a.climb.h; g.step(5); if (a.climb.h - hh < 0.01) break; } release();
    const t0 = E.trees[a.climb.ti], top = +(a.climb.h / (t0.y + 1e-9 ? 1 : 1)).toFixed(1);
    k = 0; while (k++ < 400 && !(a.climbM.branchAt(a, E) && !a.climbM.branchAt(a, E).hollow)) { I.keys.KeyS = true; g.step(1); } release(); g.onAction('primary-down'); g.step(40);
    const onBranch = a.state === 'perch' && !a.site?.hollow; let p0 = a.pos.clone(), steps = 0; const st0 = a.site?.id;
    I.keys.KeyW = true; for (let i = 0; i < 120; i++) { g.step(1); if (a.hop?.walk) steps++; } release(); const walked = +a.pos.distanceTo(p0).toFixed(2);
    I.keys.KeyS = true; g.step(2); release(); const turned = a.bdir;
    for (let i = 0; i < 200 && !a.branch.trunkNear(a, E); i++) { I.keys.KeyS = i < 2; I.keys.KeyW = i >= 4; g.step(1); } release(); g.onAction('alt'); for (let i = 0; i < 300 && a.state === 'perch'; i++) g.step(1); const backOnTrunk = a.state === 'climb';
    out.move = { climbV: +climbV.toFixed(2), top, onBranch, walked, scampers: steps, turned: !!turned, backOnTrunk };
    // a thin branch: hurrying makes it wobble and stop
    const thin = E.branches.siblings({ tree: t0 ? a.climb?.ti ?? g.possums.playerDen.tree : 0, id: -1 }).concat(sites(g.possums.crossing.b, 0)).find(s => s.r < 0.045 && s.r >= 0.02);
    let wob = null; if (thin) { a.placeOnSite(thin); a.bdir = 1; const w0 = (f.count?.wobble || 0); let seen = false; const ev = []; I.keys.KeyW = true; I.keys.ShiftLeft = true; for (let i = 0; i < 150 && !seen; i++) { g.step(1); if (a.steady > 0) seen = true; } release(); wob = { r: +thin.r.toFixed(3), steadied: seen }; }
    out.wobble = wob;
    // leap across the gap between the two neighbouring trees, both ways
    const lp = []; for (const [fs, ts] of [pair, [pair[1], pair[0]]]) { a.placeOnSite(fs); const v = ts.top.clone().sub(fs.top); g.step(1); const wy = Math.atan2(-v.x, -v.z); a.lookYaw = Math.atan2(Math.sin(wy - a.yaw), Math.cos(wy - a.yaw)); const c0 = g.rec().stats.crossings || 0; const ok = a.act('leap'); g.step(40); lp.push({ ok, landed: a.site?.tree === ts.tree, counted: (g.rec().stats.crossings || 0) - c0 }); }
    out.leap = lp;
    // ---- 3. dens: a neighbour's den isn't free; a free den is safe; daylight out of a den is not
    g.needs.set('normal'); g.needs.reset(70);
    const taken = E.dens.find(d => d.occupied), free = E.dens.find(d => !d.occupied && d !== g.possums.playerDen);
    a.placeOnSite(taken); g.step(1); g.onAction('land'); g.step(2); const takenRefused = !a.denned;
    a.placeOnSite(free); g.step(1); g.onAction('land'); g.step(2); const freeOk = a.denned; g.clock.set(12, 0); g.applyLighting(); g.step(2); const safeDenDay = g.safetyTarget();
    g.onAction('primary-down'); g.step(2); g.onAction('alt'); g.step(2); I.keys.KeyW = true; g.step(20); release(); const exposedDay = g.safetyTarget();
    g.clock.set(23, 0); g.applyLighting(); g.step(2); const climbNight = g.safetyTarget(); toGround(); const groundNight = g.safetyTarget();
    out.dens = { takenRefused, freeOk, safeDenDay, exposedDay, climbNight, groundNight, notes: ['pm_dens'].filter(x => g.save.codex.includes(x)) };
    // ---- 4. a neighbour at night: it growls, then lunges if you stay close; safety drops
    g.possums.reset(); g.clock.set(23, 0); g.applyLighting(); let nbr = null; for (let i = 0; i < 80 && !nbr; i++) { g.step(30); nbr = g.possums.list.find(b => !b.denned && b.state === 'perch' && !b.site?.hollow && !b.hop); }
    let disp = null;
    if (nbr) { const near = sites(nbr.site.tree).filter(s => s.top.distanceTo(nbr.pos) > 0.8 && s.top.distanceTo(nbr.pos) < 3.2)[0] || nbr.site; a.placeOnSite(near); const s0 = g.needs.v.safety, d0 = g.disputes || 0; let growled = false;
      let minS = s0; for (let i = 0; i < 180; i++) { g.step(1); if (nbr.call > 0) growled = true; minS = Math.min(minS, g.needs.v.safety); } disp = { growled, disputes: (g.disputes || 0) - d0, dropped: +(s0 - minS).toFixed(1), note: g.save.codex.includes('pm_territory') }; }
    out.dispute = disp || { none: true };
    // ---- 5. the neighbours: in their dens by day, out at night, home again at dawn
    g.possums.reset(); g.clock.set(13, 0); g.applyLighting(); g.step(60); const dayDen = g.possums.list.filter(b => b.denned).length;
    g.clock.set(22, 0); g.applyLighting(); let outN = 0; for (let i = 0; i < 60; i++) { g.step(30); outN = Math.max(outN, g.possums.list.filter(b => !b.denned).length); }
    const roamed = g.possums.list.map(b => b.brain.mode);
    g.clock.set(g.clock.sunrise + 0.5, 0); g.applyLighting(); for (let i = 0; i < 120 && !g.possums.list.every(b => b.denned); i++) g.step(30);
    out.ai = { count: g.possums.list.length, dayDen, outAtNight: outN, roamed, homeAtDawn: g.possums.list.filter(b => b.denned).length };
    // ---- 6. the Flight Lab is for flyers; Survival starts in the den at dusk; objectives; cost
    g.setMode('lab'); out.lab = { mode: g.mode }; g.save.settings.intensity = 'normal'; g.setMode('survival'); out.survival = { state: a.state, denned: a.denned, night: g.clock.h > 17 }; g.setMode('free'); g.dyn.next = 1e9;
    g.clock.set(22, 0); g.applyLighting(); g.placeAtStart(a); g.onAction('primary-down'); g.step(2); out.objectives = g.dyn.candidates().map(x => x.id);
    let t1 = performance.now(); for (let i = 0; i < 300; i++) g.possums.update(1 / 30, g.camera, a, { night: true }); out.ms = { aiPossums: +((performance.now() - t1) / 300).toFixed(3) };
    out.tris = { player: a.model.tris, ai: g.possums.list[0]?.model.tris };
    out.notes = g.save.codex.filter(x => x.startsWith('pm_'));
  } catch (e) { out.err = String(e.stack || e).slice(0, 900); }
  release(); return out;
})()
