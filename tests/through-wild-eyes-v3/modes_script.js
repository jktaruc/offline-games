// Phase 8 mode tests, driven through the real controls and the deterministic step(). Simple bot players fly, swim
// and walk with the game's controls; within the last 25 m of a branch they land on it directly instead of lining up
// the landing marker. Their times were used to set the Wildlife Career medal thresholds.
(() => {
  const g = window.__twe, E = g.env, I = g.input, out = {}, M = g.M, V = g.animal.pos.constructor;
  const sum = () => document.getElementById('summary').classList.remove('on');
  const release = () => { for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft', 'Space']) I.keys[k] = false; };
  const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
  const steerTo = (p, a = g.animal) => { const dy = wrap(Math.atan2(-(p.x - a.pos.x), -(p.z - a.pos.z)) - a.yaw); I.keys.KeyA = dy > 0.08; I.keys.KeyD = dy < -0.08; return dy; };
  const steer2 = (x, z) => steerTo({ x, z });
  const takeoff = () => { const a = g.animal; if (a.state === 'perch' && a.pounceTarget) g.onAction('alt'); else if (a.state === 'perch' || a.state === 'hang' || a.state === 'ground' || a.state === 'swim') g.onAction('primary-down'); };
  const flyAt = (p, y0, exact) => { const a = g.animal, y = exact ? y0 : Math.max(y0, E.floor(a.pos.x, a.pos.z) + 8); steerTo(p);   // never below 8 m over the ground beneath (targets can be lower than a hill in between)
    I.keys.Space = a.pos.y < y + 1 || a.speed < 9; I.keys.KeyW = a.pos.y < y - 0.5; I.keys.KeyS = a.pos.y > y + 1; };
  const flyTo = (site, kind = 'top', max = 2400) => { const a = g.animal; if (!site) return false; if ((a.state === 'perch' || a.state === 'hang') && a.site === site) return true; takeoff(); let k = 0;
    while (a.state === 'fly' && k++ < max) { const p = kind === 'top' ? site.top : site.bottom, d = Math.hypot(p.x - a.pos.x, p.z - a.pos.z); flyAt(p, p.y + 3); g.step(1); if (d < 25 && a.act('perchAt', { site })) break; }
    release(); k = 0; while (a.state === 'approach' && k++ < 600) g.step(1); g.step(2); return (a.state === 'perch' || a.state === 'hang') && a.site === site; };
  const until = (fn, max) => { let k = 0; while (!fn() && k++ < max) g.step(1); return k; };
  const career = (id, bot) => { sum(); g.setMode('career', { def: M.careerDef(id) }); g.step(2); const run = g.run, t0 = g.t; try { bot(run); } catch (e) { return { err: String(e).slice(0, 200) }; } release(); until(() => g.run !== run, 30 * 5); const r = g.save.career?.[id]; sum(); return { done: g.run !== run, secs: +(g.t - t0).toFixed(1), best: r?.best ?? null, medal: r?.medal || '' }; };
  // ibis helpers (from ibis_script.js): fly to a spot and land on the ground; walk; perch in a given tree
  const st2 = (x, z) => steerTo({ x, z });
  const hop = (x, z) => { const a = g.animal; if (a.state !== 'fly') { g.onAction('primary-down'); I.held.primary = true; g.step(25); }
    let k = 0; while (a.state === 'fly' && k++ < 1200) { st2(x, z); const d = Math.hypot(x - a.pos.x, z - a.pos.z), h = a.pos.y - E.H(a.pos.x, a.pos.z); I.held.primary = h < 9 || a.speed < 9; I.keys.KeyW = d < 25 && h > 4;
      if (d < 6) { release(); I.held.primary = false; if (g.animal.act('ground')) break; } g.step(1); }
    release(); I.held.primary = false; k = 0; while (a.state !== 'ground' && k++ < 600) g.step(1); return a.state === 'ground'; };
  const walkI = (x, z, r = 1.2) => { const a = g.animal; let k = 0, best = 1e9, stuck = 0; if (Math.hypot(a.pos.x - x, a.pos.z - z) > 40) hop(x, z);
    while (Math.hypot(a.pos.x - x, a.pos.z - z) > r && k++ < 2400) { if (a.state !== 'ground') break; const d = st2(x, z); I.keys.KeyW = Math.abs(d) < 1.2; I.keys.ShiftLeft = Math.hypot(a.pos.x - x, a.pos.z - z) > 4; g.step(1);
      const dist = Math.hypot(a.pos.x - x, a.pos.z - z); if (dist < best - 0.05) { best = dist; stuck = 0; } else if (++stuck > 45) { release(); hop(x, z); stuck = 0; best = 1e9; } } release(); };
  const perchIn = ti => { const a = g.animal, t = E.trees[ti], sib = E.branches.siblings({ tree: ti, id: -1 }).filter(s => s.height > 5 && s.r > 0.025);
    if (a.state !== 'fly') { g.onAction('primary-down'); I.held.primary = true; g.step(25); }
    let k = 0; while (a.state === 'fly' && k++ < 1500) { st2(t.x, t.z); const d = Math.hypot(t.x - a.pos.x, t.z - a.pos.z), h = a.pos.y - E.H(a.pos.x, a.pos.z); I.held.primary = h < 14 || a.speed < 9;
      if (d < 30 && sib.length) { release(); I.held.primary = false; const s = sib.sort((u, v) => u.top.distanceTo(a.pos) - v.top.distanceTo(a.pos))[0]; if (a.act('perchAt', { site: s })) break; } g.step(1); }
    release(); I.held.primary = false; k = 0; while (a.state === 'approach' && k++ < 900) g.step(1); g.step(3); };
  // possum helpers (from possum_script.js): down to the ground, run, climb a tree to a height
  const toGround = () => { const a = g.animal; if (a.denned) g.onAction('primary-down'); if (a.state === 'perch') { g.onAction('alt'); let j = 0; while (a.state === 'perch' && j++ < 300) g.step(1); } let k = 0; while (a.state === 'climb' && k++ < 900) { I.keys.KeyS = true; g.step(1); } release(); g.step(2); };
  const runTo = (x, z, r = 1.2) => { const a = g.animal; let k = 0; while (Math.hypot(a.pos.x - x, a.pos.z - z) > r && k++ < 4000 && a.state === 'ground') { const d = st2(x, z); I.keys.KeyW = Math.abs(d) < 1.3; I.keys.ShiftLeft = Math.hypot(a.pos.x - x, a.pos.z - z) > 4; g.step(1); } release(); };
  const climbTree = (ti, toY) => { const a = g.animal, t = E.trees[ti]; runTo(t.x, t.z, E.branches.trunkR(t, 0.5) + 1.0);
    let k = 0; while (a.state === 'ground' && k++ < 60) { st2(t.x, t.z); g.step(1); if (k % 10 === 0) g.onAction('primary-down'); } release(); if (a.state !== 'climb') return false;
    k = 0; while (a.state === 'climb' && k++ < 900) { const b = a.climbM.branchAt(a, E); if (toY !== undefined ? Math.abs(a.pos.y - toY) < 0.4 : (b && !b.hollow && a.climb.h > 3)) break; I.keys.KeyW = toY === undefined || a.pos.y < toY; I.keys.KeyS = toY !== undefined && a.pos.y > toY; g.step(1); }
    release(); g.onAction('primary-down'); g.step(40); return a.state === 'perch'; };
  try {
    // ---- 0. every Wildlife Career challenge starts for its own animal, with an objective and a marker
    out.starts = {}; for (const [sp, L] of Object.entries(M.CAREER)) for (const d of L) { sum(); g.setMode('career', { def: M.careerDef(d.id) }); g.step(3); g.hud.acc = 1; g.hud.update(1 / 30); out.starts[d.id] = [g.animal.species.id === sp, !!g.run, (g.run?.text() || '').length > 5, document.getElementById('objHead').textContent.startsWith('Wildlife Career')]; g.setMode('free'); }
    // ---- 1. Wildlife Career: courses flown, swum and patrolled by bots; counts and a hold played for real
    const C = out.career = {};
    C.sc_agility = career('sc_agility', run => { const a = g.animal; takeoff(); let k = 0; while (g.run === run && k++ < 30 * 220) { const c = run.cur(); if (!c) break;
      if (c.type === 'ring') flyAt(c.c, c.c.y, true); else { release(); const s = E.branches.nearest(a.pos, a.yaw, 40, 'top', 0.02); if (s && a.state === 'fly' && a.act('perchAt', { site: s })) until(() => a.state !== 'approach', 600); else I.keys.Space = true; } g.step(1); } });
    C.sc_perch = career('sc_perch', run => { for (const c of run.cps) if (g.run === run) flyTo(c.site); });
    C.kb_patrol = career('kb_patrol', run => { const K = g.kookas; for (let i = 0; i < 8 && g.run === run; i++) { const a = g.animal, c = run.cps.filter(x => !x.done).sort((u, v) => Math.hypot(u.p.x - a.pos.x, u.p.z - a.pos.z) - Math.hypot(v.p.x - a.pos.x, v.p.z - a.pos.z))[0]; if (!c) break;
      const s = K.perches.filter(x => K.sectorOf(x.top.x, x.top.z) === c.sector).sort((u, v) => Math.hypot(u.top.x - c.p.x, u.top.z - c.p.z) - Math.hypot(v.top.x - c.p.x, v.top.z - c.p.z))[0]; flyTo(s); } });
    C.dk_river = career('dk_river', run => { const a = g.animal; for (const c of run.cps) { let k = 0; while (g.run === run && !c.done && k++ < 30 * 60) { if (a.state !== 'swim') { if (a.state === 'fly') { flyAt(c.p, E.waterLevel + 5, true); if (Math.hypot(c.p.x - a.pos.x, c.p.z - a.pos.z) < 30) { release(); a.act('perchAt', { site: { water: true, top: c.p.clone(), bottom: c.p.clone(), yaw: a.yaw, r: 1, tree: -1, id: -1 } }); until(() => a.state !== 'approach', 600); } } else takeoff(); }
      else { steerTo(c.p); I.keys.KeyW = true; I.keys.ShiftLeft = true; if (Math.hypot(c.p.x - a.pos.x, c.p.z - a.pos.z) > 22) { release(); takeoff(); } } g.step(1); } release(); } });
    C.dk_landing = career('dk_landing', run => { const a = g.animal; for (const c of run.cps) { let k = 0; while (g.run === run && !c.done && k++ < 30 * 70) { if (a.state === 'swim') { if (Math.hypot(c.p.x - a.pos.x, c.p.z - a.pos.z) < 12 && k > 20) { steerTo(c.p); I.keys.KeyW = true; } else { release(); takeoff(); } }
      else if (a.state === 'fly') { flyAt(c.p, E.waterLevel + 8, true); if (Math.hypot(c.p.x - a.pos.x, c.p.z - a.pos.z) < 35) { release(); a.act('perchAt', { site: { water: true, top: c.p.clone(), bottom: c.p.clone(), yaw: a.yaw, r: 1, tree: -1, id: -1 } }); until(() => a.state !== 'approach', 600); } } g.step(1); } release(); } });
    // counts, played for real: walk (or swim) to the nearest food of the right kind and feed, until time runs out
    const walkTo = (x, z, r = 1, max = 30 * 60) => { const a = g.animal; let k = 0; while (Math.hypot(a.pos.x - x, a.pos.z - z) > r && k++ < max && (a.state === 'ground' || a.state === 'swim')) { const d = steerTo({ x, z }); I.keys.KeyW = Math.abs(d) < 1.3; I.keys.ShiftLeft = Math.hypot(a.pos.x - x, a.pos.z - z) > 5; g.step(1); } release(); };
    const forage = (id, kinds) => career(id, run => { const a = g.animal; let k = 0, skip = new Set();
      while (g.run === run && k++ < 80) { const n = g.res.nodes.filter(x => kinds.includes(x.kind) && x.uses > 0 && !skip.has(x)).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0]; if (!n) break;
        walkTo(n.x, n.z, 0.9); if (g.run !== run) break; g.step(2); const f = g.food; if (!f) { skip.add(n); continue; } g.onAction('land'); let w = 0; while (g.run === run && w++ < 300 && (a.feedT > 0 || w < 8)) g.step(1); } });
    C.ib_forage = forage('ib_forage', ['grubs', 'shallows']);
    C.dr_hunt = forage('dr_hunt', ['insects', 'yabbies']);
    C.ff_forage = career('ff_forage', run => { const a = g.animal; let k = 0, last = null;
      while (g.run === run && k++ < 24) { const n = g.res.nodes.filter(x => x.kind === 'blossom' && x.uses > 0 && x.tree !== last).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0]; if (!n) break;
        const site = E.branches.siblings({ tree: n.tree, id: -1 }).filter(x => x.r > 0.012 && x.height > 4).sort((u, v) => Math.hypot(u.bottom.x - n.x, u.bottom.z - n.z) - Math.hypot(v.bottom.x - n.x, v.bottom.z - n.z))[0]; if (!site || !flyTo(site, 'bottom')) { last = n.tree; continue; }
        g.step(3); if (g.food) { g.onAction('land'); let w = 0; while (g.run === run && w++ < 400 && (a.feedT > 0 || w < 8)) g.step(1); } last = n.tree; } });
    // Phase 9: the four challenges timed by bots for the first time
    // Dawn return (flying-fox): let go, fly low over the river until it skims a drink, then to the camp and hang (lands directly from 25 m)
    C.ff_return = career('ff_return', run => { const a = g.animal, L = E.waterLevel, rp = run.cps[0].p; takeoff(); let k = 0;
      while (g.run === run && !run.cps[0].done && k++ < 30 * 120) { const d = Math.hypot(rp.x - a.pos.x, rp.z - a.pos.z); if (a.state !== 'fly') takeoff(); steerTo(rp); const ty = d < 45 ? L + 0.5 : L + 14; I.keys.Space = a.pos.y < ty + 0.5 || a.speed < 6; I.keys.KeyW = a.pos.y < ty - 0.5; I.keys.KeyS = a.pos.y > ty + 1.2; g.step(1); }
      out.ffSkim = [run.cps[0].done, a.state, +(a.pos.y - L).toFixed(1), +a.speed.toFixed(1), Math.round(Math.hypot(rp.x - a.pos.x, rp.z - a.pos.z)), E.overWater(rp.x, rp.z)];
      release(); const camp = run.cps[1].p, s = E.branches.nearest(new V(camp.x, E.H(camp.x, camp.z) + 10, camp.z), 0, 80, 'bottom', 0.012); flyTo(s, 'bottom', 9000); });
    // Nest builder (ibis): walk to the nearest sticks, pick some up, fly up into the colony tree (which delivers them), repeat
    C.ib_sticks = career('ib_sticks', run => { const a = g.animal; let k = 0;
      while (g.run === run && k++ < 30) { const n = g.res.nodes.filter(x => x.kind === 'sticks' && x.uses > 0).sort((u, v) => Math.hypot(u.x - a.pos.x, u.z - a.pos.z) - Math.hypot(v.x - a.pos.x, v.z - a.pos.z))[0]; if (!n) break;
        if (a.state !== 'ground') hop(n.x + 2, n.z + 2); walkI(n.x, n.z, 1.2); g.step(2); if (g.run !== run) break; g.onAction('land'); g.step(5); if (g.carry !== 'stick') continue; perchIn(g.ibises.roostTree); g.step(10); } });
    // Hollow hunt (possum): down the trunk, run to the nearest free hollow's tree, climb to it, go in (as possum_script.js does)
    C.pm_den = career('pm_den', run => { const a = g.animal, den = g.kit.freeDen(); if (!den) return; toGround(); climbTree(den.tree, den.top.y); if (!a.denned && a.site?.hollow) g.onAction('land'); g.step(5); });
    // Canopy navigation (possum): the leap into the next tree uses one shortcut (it waits as long as hurrying along the branches to the
    // leap point would take, at 1.5 m/s, is placed there and leaps with the real control); the rest is real: down, run, climb
    C.pm_canopy = career('pm_canopy', run => { const a = g.animal, c = g.possums.crossing, leap = 3.2; const sitesOf = ti => E.branches.siblings({ tree: ti, id: -1 }).filter(s => s.r >= 0.02);
      const first = run.cps[0]; const ft = c ? (a.site?.tree === c.b ? c.a : c.b) : null; let best = null, bd = 1e9;
      for (const s of sitesOf(a.site.tree)) for (const o of sitesOf(ft)) { const d = o.top.distanceTo(s.top), dy = o.top.y - s.top.y; if (d <= leap * 0.95 && d >= 0.8 && dy <= 1.4 && dy >= -2.8) { const w = s.top.distanceTo(a.pos) + d; if (w < bd) { bd = w; best = [s, o]; } } }
      if (best) { const [from, to] = best; g.step(Math.max(1, Math.round(from.top.distanceTo(a.pos) / 1.5 * 30))); a.placeOnSite(from); const v = to.top.clone().sub(from.top); g.step(1); const wy = Math.atan2(-v.x, -v.z); a.lookYaw = Math.atan2(Math.sin(wy - a.yaw), Math.cos(wy - a.yaw)); g.onAction('primary-down'); g.step(36); }
      out.canopyLeap = [!!best, a.site?.tree === ft, first.done];
      for (const cp of run.cps.slice(1)) { if (g.run !== run) break; const ti = E.branches.treesNear(cp.p.x, cp.p.z, 3).sort((u, v) => Math.hypot(E.trees[u].x - cp.p.x, E.trees[u].z - cp.p.z) - Math.hypot(E.trees[v].x - cp.p.x, E.trees[v].z - cp.p.z))[0]; toGround(); climbTree(ti); g.step(5); }
      out.canopyRoute = run.cps.map(c => c.done); });
    C.kb_hunt = career('kb_hunt', run => { const a = g.animal; let k = 0; while (g.run === run && k++ < 400) { if (g.catch) { if (a.state !== 'perch') flyTo(g.kit.huntPerch()); g.onAction('land'); g.step(70); continue; }
      if (a.state !== 'perch') { flyTo(g.kit.huntPerch()); continue; } let w = 0; while (g.run === run && !a.pounceTarget && w++ < 40) { release(); g.step(15); } if (g.run !== run) break; if (!a.pounceTarget) { flyTo(g.kit.huntPerch(true) || g.kit.huntPerch()); continue; }
      const p = a.pounceTarget; g.onAction('primary-down'); let j = 0; while (a.state === 'pounce' && j++ < 120) { const P = a.pounce, fx = (P.start.x - P.from.x) / P.hl, fz = (P.start.z - P.from.z) / P.hl, ex = p.x - P.aim.x, ez = p.z - P.aim.z; I.keys.KeyD = -fz * ex + fx * ez > 0.06; I.keys.KeyA = -fz * ex + fx * ez < -0.06; I.keys.KeyW = fx * ex + fz * ez > 0.06; I.keys.KeyS = fx * ex + fz * ez < -0.06; g.step(1); } release(); g.step(2); } });
    // the hold: bask in the sun, cool off in the river when too warm, dive under when the dog comes
    const nearestWater = () => { const a = g.animal; let best = null, bd = 1e9; for (const p of g.dragons.spots) { const d = Math.hypot(p.water.x - a.pos.x, p.water.z - a.pos.z); if (d < bd) { bd = d; best = p; } } return best; };
    C.dr_habitat = career('dr_habitat', run => { const a = g.animal; let k = 0, edge = null;
      while (g.run === run && k++ < 30 * 200) { const W = g.warmth, dog = g.eco.threats.some(t => t.kind === 'dog' && Math.hypot(t.x - a.pos.x, t.z - a.pos.z) < 24); release();
        if (a.state === 'swim') { edge = null; if (dog) { if (!a.submerged) g.onAction('primary-down'); } else if (W < 52) { if (a.submerged) g.onAction('primary-down'); if (!a.act('ashore')) { const p = nearestWater(); steer2(p.x, p.z); I.keys.KeyW = true; } } }
        else if (a.state === 'ground') { if (dog || W > 80) { const p = edge || nearestWater(); if (!edge && Math.hypot(p.x - a.pos.x, p.z - a.pos.z) < 0.9) edge = p; steer2(edge ? p.water.x : p.x, edge ? p.water.z : p.z); I.keys.KeyW = true; I.keys.ShiftLeft = dog; }
          else { const s = g.kit.sunnySpot(); if (s && !g.dragonSun(a.pos.x, a.pos.z) && Math.hypot(s.x - a.pos.x, s.z - a.pos.z) > 0.8) { const dy = steer2(s.x, s.z); I.keys.KeyW = Math.abs(dy) < 1.3; } } }
        g.step(1); } });
    // ---- 2. Daily Challenge: deterministic per date; a route played by a bot; a storm shelter; records and streak
    const P = Object.keys(g.animals).length ? ['cockatoo', 'flyingfox', 'duck', 'ibis', 'possum', 'waterdragon', 'kookaburra'] : [];
    const d1 = M.dailyDef('2027-03-14', P), d2 = M.dailyDef('2027-03-14', P), dates = []; for (let i = 0; i < 40; i++) { const dt = new Date(2027, 0, 1 + i), k = M.dateKey(dt), d = M.dailyDef(k, P); dates.push(d.species + ':' + d.task); }
    out.daily = { same: d1.species === d2.species && d1.task === d2.task && d1.seed === d2.seed, kinds: [...new Set(dates)].length, species: [...new Set(dates.map(x => x.split(':')[0]))].length };
    { const keys = []; for (let i = 0; i < 60 && keys.length < 6; i++) { const k = M.dateKey(new Date(2027, 0, 1 + i)), d = M.dailyDef(k, P); if (['route', 'perches', 'river', 'discover'].includes(d.task) && !keys.some(x => x[1] === d.species + d.task)) keys.push([k, d.species + d.task]); }
      const snap = k => { sum(); g.setMode('daily', { def: M.dailyDef(k, P) }); g.step(2); const r = g.run, v = r ? r.cps.map(c => [Math.round(c.p.x), Math.round(c.p.z)]).join(';') + '|' + r.def.tiers.join('/') : 'none'; g.setMode('free'); return v; };
      out.daily.stable = keys.map(([k]) => { const a1 = snap(k); g.setSpecies('kookaburra', { quiet: true }); g.setMode('free'); g.animal.placeOnGround(100, -200, 1); g.clock.day += 2; g.step(20); return a1 === snap(k) && a1 !== 'none'; }); }
    let rk = null; for (let i = 0; i < 400 && !rk; i++) { const k = M.dateKey(new Date(2027, 0, 1 + i)), d = M.dailyDef(k, P); if (d.species === 'cockatoo' && d.task === 'route') rk = k; }
    sum(); g.setMode('daily', { def: M.dailyDef(rk, P) }); g.step(2); { const run = g.run, a = g.animal, t0 = g.t, spots = run.cps.map(c => c.p.clone()); const pos0 = spots.map(p => [Math.round(p.x), Math.round(p.z)]);
      const dbg = []; for (const c of run.cps) { if (g.run !== run) break; let k = 0, tries = 0; while (g.run === run && Math.hypot(c.p.x - a.pos.x, c.p.z - a.pos.z) > 6 && tries++ < 5) { takeoff(); while (a.state === 'fly' && k++ < 2400) { flyAt(c.p, c.p.y + 10); g.step(1); if (Math.hypot(c.p.x - a.pos.x, c.p.z - a.pos.z) < 20) { release(); a.act('landAt', { pos: new V(c.p.x + 1, E.floor(c.p.x + 1, c.p.z), c.p.z) }); until(() => a.state !== 'approach', 600); break; } } release(); g.step(2); }
        release(); g.step(3); const fk = g.food?.kind || null; g.onAction('land'); g.step(120); dbg.push([a.state, +Math.hypot(c.p.x - a.pos.x, c.p.z - a.pos.z).toFixed(1), fk, c.done, k, tries]); }
      until(() => g.run !== run, 30 * 3); g.setMode('daily', { def: M.dailyDef(rk, P) }); g.step(2); const again = g.run.cps.map(c => [Math.round(c.p.x), Math.round(c.p.z)]);
      const rec = g.save.daily?.[rk]; out.daily.route = { dbg, key: rk, done: !!rec && rec.best !== null, secs: rec?.best ?? null, medal: rec?.medal || '', tiers: rec?.tiers, sameTargets: JSON.stringify(pos0) === JSON.stringify(again) }; g.setMode('free'); sum(); }
    let sk = null; for (let i = 0; i < 400 && !sk; i++) { const k = M.dateKey(new Date(2027, 0, 1 + i)), d = M.dailyDef(k, P); if (d.species === 'cockatoo' && d.task === 'storm') sk = k; }
    sum(); g.setMode('daily', { def: M.dailyDef(sk, P) }); g.step(2); { const run = g.run, a = g.animal; g.step(60); const storm = +g.eco.weather.storm.toFixed(2); const s = g.eco.shelterSite(a.pos, 140, false, 'top', 0.02); flyTo(s); until(() => g.run !== run, 30 * 20);
      const rec = g.save.daily?.[sk]; out.daily.storm = { key: sk, storm, sheltered: !!rec && rec.best !== null, secs: rec?.best ?? null, cleared: g.eco.forced.storm === undefined }; sum(); g.setMode('free'); }
    g.save.daily ||= {}; const today = M.dateKey(), yd = M.dateKey(new Date(Date.now() - 86400000)); const keep = { t: g.save.daily[today], y: g.save.daily[yd] };
    g.save.daily[today] = { medal: 'Gold', best: 50, runs: 1 }; g.save.daily[yd] = { medal: 'Bronze', best: 90, runs: 2 }; out.daily.streak = g.dailyStreak(); if (keep.t) g.save.daily[today] = keep.t; else delete g.save.daily[today]; if (keep.y) g.save.daily[yd] = keep.y; else delete g.save.daily[yd];
    // ---- 3. Scenic Journey: the autopilot flies the cockatoo's route and paddles the duck's; the possum's is steered by hand
    out.journey = {};
    for (const sp of ['cockatoo', 'flyingfox', 'duck', 'ibis', 'kookaburra']) { sum(); g.setMode('journey', { def: { ...M.JOURNEYS[sp], species: sp } }); g.step(2); const J = g.journey, minimal = document.body.classList.contains('journey') && document.body.classList.contains('auto') && getComputedStyle(document.getElementById('status')).display === 'none';
      const cams = g.rig.mode, n = J.wps.length; let caps = 0, k = 0; while (g.journey === J && k++ < 30 * 300) { if (J.captionT > 6.9) caps++; g.step(1); } out.journey[sp] = { done: g.journey !== J && document.getElementById('summary').classList.contains('on'), waypoints: n, captions: caps, minimal, camera: cams, mins: +(J.t / 60).toFixed(1) }; sum(); }
    g.setMode('journey', { def: { ...M.JOURNEYS.possum, species: 'possum' } }); g.step(2); out.journey.possum = { auto: g.journey.auto, button: document.getElementById('jAuto').hidden, waypoints: g.journey.wps.length }; g.setMode('free');
    sum(); g.setMode('journey', { def: { ...M.JOURNEYS.cockatoo, species: 'cockatoo' } }); g.step(60); I.keys.KeyA = true; g.step(2); release(); out.journey.takeover = !g.journey.auto && !document.body.classList.contains('auto'); g.setMode('free'); out.journey.cleared = !document.body.classList.contains('journey');
    // ---- 4. Discovery: places, behaviours seen in other animals, combos, the journal; only in the exploring modes
    sum(); g.save.discovery = []; g.setSpecies('ibis', { quiet: true }); g.setMode('story'); const l = g.landmarks.find(x => x.id === 'ogh'); g.animal.placeOnGround(l.x + 2, l.z + 2, 0); g.step(30); const inStory = g.discovery.has('l_house');
    g.setMode('discovery'); const pins = Object.values(g.discovery.pins).filter(m => m.visible).length; g.animal.placeOnGround(l.x + 2, l.z + 2, 0); g.step(30); const house = g.discovery.has('l_house');
    const rv = g.landmarks.find(x => x.id === 'river'); g.animal.placeOnGround(rv.x, rv.z, 0); g.step(30); g.setSpecies('cockatoo', { quiet: true }); g.setMode('discovery'); g.clock.set(10, 0); g.applyLighting(); g.step(30 * 15); const ib = g.ibises.birds.find(b => b.state === 'ground' && ['rest', 'feed', 'walk'].includes(b.brain.mode)) || g.ibises.birds[0]; out.discClock = +g.clock.h.toFixed(1); g.animal.placeOnGround(ib.pos.x + 3, ib.pos.z, 0); ib.startFeed(8); g.step(20);
    g.animal.placeOnGround(340, 205, 0); g.step(10); g.eco.forced.picnic = true; g.eco.forced.picnicAt = { x: g.animal.pos.x + 8, z: g.animal.pos.z, from: { x: g.animal.pos.x + 20, z: g.animal.pos.z + 5 } }; g.step(60); delete g.eco.forced.picnic; delete g.eco.forced.picnicAt; g.eco.humans.endPicnic();
    g.hud.renderProgress(); const box = document.getElementById('discBox').textContent;
    out.discovery = { inStory, pins, house, river: g.discovery.has('h_river'), probe: g.discovery.has('b_probe'), people: g.discovery.has('e_people'), combo: g.discovery.has('c_pests'), found: g.discovery.found.length, journal: box.includes('Landmarks') && box.includes('The big white house on the rise'), target: !!g.objTarget, hidePin: !g.discovery.pins.l_house.visible };
    g.setMode('free');
    // ---- 5. Sandbox: the settings take effect, an animal switch keeps the world, leaving restores your own settings
    sum(); const S0 = { assist: g.save.settings.assist, weather: g.save.settings.weather };
    g.setMode('sandbox', { cfg: { species: 'cockatoo', start: 'dairy', time: 'golden', weather: 'storm', needs: 'relaxed', wildlife: 'quiet', people: 'none', food: 'plenty', assist: !S0.assist } }); g.step(90);
    const lm = g.landmarks.find(x => x.id === 'dairy'), parked = g.flock.birds.filter(b => b.parked).length + g.ibises.birds.filter(b => b.parked).length;
    const sb = { species: g.animal.species.id, nearStart: Math.hypot(g.animal.pos.x - lm.x, g.animal.pos.z - lm.z) < 60, storm: +g.eco.weather.storm.toFixed(2), needs: g.needs.on, assist: g.save.settings.assist !== S0.assist, parked, people: g.life.people.filter(p => p.m.visible).length + g.eco.humans.dogs.length, lawnUses: Math.max(...g.res.nodes.filter(n => n.kind === 'lawn').map(n => n.max)) };
    g.setSpecies('duck', { quiet: true }); g.step(5); sb.switched = [g.mode, g.animal.species.id, +g.eco.weather.storm.toFixed(2)];
    g.setMode('sandbox', { cfg: { species: 'duck', start: 'home', time: 'morning', weather: 'calm', needs: 'off', wildlife: 'busy', people: 'busy', food: 'scarce', assist: true } }); g.step(120);
    sb.busy = { extra: g.extraOn && g.extraLife[0].birds.length + g.extraLife[1].birds.length, picnic: !!g.eco.humans.picnic, dogs: g.eco.humans.dogs.length, weedUses: Math.max(...g.res.nodes.filter(n => n.kind === 'weed').map(n => n.max)) };
    g.setMode('free'); g.step(5); sb.restored = { assist: g.save.settings.assist === S0.assist, weather: g.save.settings.weather === S0.weather, storm: g.eco.forced.storm === undefined, parked: g.flock.birds.filter(b => b.parked).length, extra: !!g.extraOn, noPeople: !!g.noPeople, forcedPeople: Object.keys(g.eco.forced).filter(k => ['picnic', 'dogs', 'joggers', 'crew'].includes(k)).length };
    out.sandbox = sb;
    // ---- 6. the menu sheets build for every animal
    out.sheets = {}; for (const sp of P) { g.setSpecies(sp, { quiet: true }); for (const k of ['career', 'daily', 'journey', 'sandbox']) { g.hud.openSheet(k); out.sheets[sp + ':' + k] = document.getElementById('modeBody').querySelectorAll('button').length; } document.getElementById('modeSheet').classList.remove('on'); }
    g.setMode('free');
  } catch (e) { out.err = String(e.stack || e).slice(0, 900); }
  release(); return out;
})()
