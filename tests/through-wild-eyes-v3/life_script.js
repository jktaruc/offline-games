// Deterministic scripted play-through of every Life Story chapter (used by test_twe.py). Returns a log per chapter.
(sp) => {
  const g = window.__twe, E = g.env, V = g.animal.pos.constructor, out = [];
  const run = (n) => g.step(n);
  const flyTo = (site, kind) => { const a = g.animal; a.state = 'fly'; a.site = null; a.feedT = 0; const p = kind === 'top' ? site.top : site.bottom; a.pos.set(p.x + 6, p.y + 2, p.z + 6); a.yaw = Math.atan2(6, 6); a.speed = 5; a.vy = 0; a.act('perchAt', { site }); let k = 0; while (a.state === 'approach' && k++ < 900) run(1); run(2); };
  const feedAt = (n) => { const a = g.animal; if (n.kind === 'blossom' || n.kind === 'fig') { const s = E.branches.siblings({ tree: n.tree, id: -1 }).find(x => x.r > 0.01); flyTo(s, 'bottom'); } else { a.placeOnGround(n.x, n.z, 0); run(2); } g.onAction('land'); run(100); };
  // skim along the river: face the direction with the longest stretch of open water
  const skim = () => { const rp = g.riverPoint(), a = g.animal; let by = 0, bn = -1; for (let k = 0; k < 16; k++) { const y = k / 16 * Math.PI * 2; let n = 0; for (let d = 3; d <= 24; d += 3) if (E.overWater(rp.x - Math.sin(y) * d, rp.z - Math.cos(y) * d)) n++; else break; if (n > bn) { bn = n; by = y; } }
    a.state = 'fly'; a.site = null; a.pos.set(rp.x, E.waterLevel + 0.5, rp.z); a.yaw = a.faceYaw = by; a.speed = 6; a.vy = 0; run(15); return rp; };
  const landGround = (x, z) => { const a = g.animal; a.state = 'fly'; a.site = null; a.pos.set(x + 5, E.floor(x, z) + 4, z + 5); a.speed = 5; a.act('landAt', { pos: new V(x, E.floor(x, z), z) }); let k = 0; while (a.state === 'approach' && k++ < 900) run(1); run(2); };
  const S = () => g.story, step = () => g.story?.step?.id, log = (m) => out[out.length - 1].log.push([m, step(), g.animal.state, g.clock.text]);
  const done = () => document.getElementById('summary').classList.contains('on');
  const next = () => { document.getElementById('summary').classList.remove('on'); };
  g.setSpecies(sp, { quiet: true }); const rec = g.rec(); rec.life = { gen: 1, chapter: 0, done: [] };
  for (let ch = 0; ch < 5; ch++) {
    next(); g.setMode('life'); const def = g.storyDef; out.push({ ch: def.id, title: def.title, log: [] }); const f = S().flags; run(2);
    try {
      if (def.id === 'c1') {
        for (let k = 0; k < 10 && (f.count.clamber || 0) < 2; k++) { g.animal.faceYaw += 0.9; run(8); g.onAction('alt'); run(40); } log('hopped');
        let k = 0; log('parent at ' + g.kit.parent.at);
        const ps = E.branches.nearest(g.kit.parent.pos, 0, 6, 'top', 0.01, g.kit.parent.a.site?.id); flyTo(ps, 'top'); log('beside parent');
        k = 0; while (g.kit.parent.at !== 'lawn' && k++ < 80) run(30); log('parent ' + g.kit.parent.at);
        const lp = g.kit.parent.pos; g.animal.placeOnGround(lp.x - 1, lp.z, 0); run(3); log('on grass');
        g.onAction('land'); run(100); log('foraged');
      }
      if (def.id === 'c2' || def.id === 'f2') {
        if (sp === 'cockatoo') {
          const t0 = g.animal.site.tree; g.onAction('primary-down'); run(30); let s = null, k = 0; while ((!s || s.tree === t0) && k++ < 40) { run(5); s = E.branches.nearest(g.animal.pos, g.animal.yaw, 60, 'top', 0.02); } flyTo(s, 'top');
          g.senseReady = 0; g.onAction('sense'); run(2); feedAt(g.res.nearest(g.animal.pos, 'cockatoo', x => x.kind === 'lawn')); feedAt(g.res.nearest(g.animal.pos, 'cockatoo', x => x.kind === 'water'));
          const c = g.flock.centre(); g.animal.placeOnSite(E.branches.nearest(new V(c.x, E.H(c.x, c.z) + 12, c.z), 0, 40, 'top', 0.02)); run(2); g.onAction('call'); k = 0; while (step() === 'flock' && k++ < 60) run(30);
          k = 0; while (step() === 'roost' && S().step.wait(g) && k++ < 200) run(30); g.animal.placeOnSite(E.branches.siblings({ tree: g.flock.roostTree, id: -1 }).filter(x => x.height > 5)[0]); run(30);
        } else {
          g.onAction('primary-down'); g.input.held.primary = true; run(40); g.input.held.primary = false; g.animal.pos.set(g.animal.pos.x - 120, g.animal.pos.y + 5, g.animal.pos.z + 120); run(20);
          g.senseReady = 0; g.onAction('sense'); run(2); const bl = g.res.nodes.filter(n => n.kind === 'blossom' && n.found); feedAt(bl[0]); feedAt(bl[1]);
          skim();
          flyTo(g.camp.sites.find(s => s.height > 5), 'bottom');
        }
        log('story steps');
      }
      if (def.id === 'c3') {
        for (const l of g.landmarks.slice(0, 3)) { const a = g.animal; a.state = 'fly'; a.site = null; a.pos.set(l.x, E.floor(l.x, l.z) + 10, l.z); a.speed = 6; run(20); } log('places ' + f.places.size);
        for (const n of g.res.nodes.filter(n => n.kind === 'lawn' || n.kind === 'gumnut').slice(0, 3)) feedAt(n); log('spots ' + f.feedSpots.size);
        const r = g.kit.nearestRoof(); landGround(r.x, r.z); log('roof ' + (f.count.roof || 0));
        run(2); const RR = g.kit.ringRun; for (const r2 of RR.rings) { const a = g.animal; a.state = 'fly'; a.site = null; a.pos.copy(r2.c).addScaledVector(r2.n, -1.5); a.yaw = Math.atan2(-r2.n.x, -r2.n.z); a.speed = 9; a.vy = 0; run(12); if (!r2.done) log('missed ring at ' + r2.c.toArray().map(v => v.toFixed(1)) + ' bird ' + a.pos.toArray().map(v => v.toFixed(1)) + ' ' + a.state + ' v' + a.speed.toFixed(1) + ' keys ' + JSON.stringify(g.input.keys) + ' held ' + JSON.stringify(g.input.held)); } log('rings ' + (f.count.ring || 0));
      }
      if (def.id === 'c4') {
        let k = 0; while (g.flock.birds.filter(b => b.state === 'ground').length < 1 && k++ < 60) run(30); log('flock feeding ' + g.flock.birds.filter(b => b.state === 'ground').length);
        const P = g.kit.patch, hi = E.branches.treesNear(P.x, P.z, 34).flatMap(ti => E.branches.siblings({ tree: ti, id: -1 })).filter(s => s.height > 6.5 && s.r > 0.015 && Math.hypot(s.top.x - P.x, s.top.z - P.z) < 30)[0];
        g.animal.placeOnSite(hi); run(2); g.onAction('call'); run(30); log('joined ' + f.joined);
        k = 0; while (step() === 'watch' && k++ < 60) run(30); log('watched ' + Math.round(f.watchT));
        k = 0; while (step() === 'alarm' && !(g.kit.walkerObj && Math.hypot(g.kit.walkerObj.pos.x - P.x, g.kit.walkerObj.pos.z - P.z) < 48) && k++ < 400) run(5); g.onAction('call'); run(10); log('alarm ' + f.alarmed);
        run(3); const P2 = g.kit.patch2; landGround(P2.x, P2.z); k = 0; while (step() === 'lead' && k++ < 120) run(30); log('led near=' + g.flock.nearPlayer(g.animal, 18));
      }
      if (def.id === 'c5') {
        const c = g.flock.centre(); g.animal.placeOnSite(E.branches.nearest(new V(c.x, E.H(c.x, c.z) + 12, c.z), 0, 40, 'top', 0.02)); run(2); g.onAction('call'); run(20); log('paired ' + f.paired);
        const h = g.kit.hollows.list[0]; h.found = true; flyTo(h, 'top'); log('at hollow ' + f.atHollow);
        for (let i = 0; i < 3; i++) { feedAt(g.res.nearest(g.animal.pos, 'cockatoo', n => n.kind === 'lawn' || n.kind === 'gumnut')); flyTo(h, 'top'); } log('hollow feeds ' + (f.count.hollowFeed || 0));
        let k = 0; while (step() === 'fledge' && k++ < 80) run(30); log('fledged ' + !!g.kit.fledgling2?.landed);
      }
      if (def.id === 'f1') {
        const trees = new Set(); for (const s of g.camp.sites) { if (trees.size >= 5) break; if (trees.has(s.tree) || s.height < 4 || s.height > 15) continue; if (Math.hypot(s.bottom.x - 372, s.bottom.z + 472) > 60) continue; trees.add(s.tree); flyTo(s, 'bottom'); } log('camp trees ' + f.campTrees.size);
        { const a = g.animal, s = a.site; let nc = 0, nb = 9e9; for (const ti of E.branches.treesNear(a.pos.x, a.pos.z, 14)) { const n = E.branches.local[E.trees[ti].t].length; for (let i = 0; i < n; i++) { const o = E.branches.site(ti, i); if (!o || o.id === s.id) continue; const d = o.bottom.distanceTo(a.pos); nb = Math.min(nb, d); if (d <= 3.2 && d >= 0.35 && o.r >= 0.012) nc++; } } log('site h ' + s.height.toFixed(1) + ' r ' + s.r.toFixed(4) + ' cands ' + nc + ' nearest ' + nb.toFixed(2) + ' hop ' + a.branch.c.hop + ' hopObj ' + !!a.hop); }
        if (!g.animal.actions().some(x => x.id === 'clamber')) { const t = g.camp.sites.find(o => { g.animal.placeOnSite(o); return g.animal.actions().some(x => x.id === 'clamber'); }); log('moved to a site with reach ' + !!t); }
        for (let k = 0; k < 14 && (f.count.clamber || 0) < 1; k++) { g.animal.faceYaw += 0.9; run(8); g.onAction('alt'); run(60); } log('climbed ' + (f.count.clamber || 0));
        g.onAction('call'); run(5); log('called'); run(5);
        const ms = E.branches.nearest(g.kit.mother.pos, 0, 3.4, 'bottom', 0.005, g.kit.mother.a.site?.id); flyTo(ms, 'bottom'); log('beside mother');
      }
      if (def.id === 'f3') {
        const bl = g.res.nodes.filter(n => n.kind === 'blossom'); for (const n of bl.slice(0, 3)) { n.found = true; feedAt(n); } log('gums ' + f.blossomTrees.size);
        const fg = g.res.nodes.find(n => n.kind === 'fig'); fg.found = true; feedAt(fg); log('fig');
        const a = g.animal; a.state = 'fly'; a.site = null; a.pos.set(372 - 500, 30, -472 + 450); a.speed = 6; run(20); log('far ' + Math.round(f.maxDist));
        flyTo(g.camp.sites.find(s => s.height > 5), 'bottom'); log('home');
      }
      if (def.id === 'f4') {
        const hi = g.camp.sites.find(s => s.height > 8.5 && Math.hypot(s.bottom.x - 372, s.bottom.z + 472) < 35); g.animal.placeOnSite(hi); run(5); log('claimed');
        const lo = g.camp.sites.find(s => s.height < 6.5 && s.height > 3 && Math.hypot(s.bottom.x - 372, s.bottom.z + 472) < 60); g.animal.placeOnSite(lo); run(5); log('shade');
        let k = 0; while (step() === 'rest' && k++ < 200) run(30); log('rested');
        const rp = skim(); log('drank ' + E.overWater(rp.x, rp.z) + ' ' + f.skimmed);
      }
      if (def.id === 'f5') {
        const bl = g.res.nodes.filter(n => n.kind === 'blossom'); bl.forEach(n => n.found = true); feedAt(bl[0]); feedAt(bl[1]); log('carry feeds');
        g.animal.placeOnSite(g.kit.crecheSpot); run(5); log('pup left ' + f.pupLeft);
        feedAt(bl[2]); feedAt(bl[3]); log('more feeds');
        const ns = E.branches.nearest(g.kit.pupHanger.pos, 0, 3.4, 'bottom', 0.005, g.kit.crecheSpot.id) || g.kit.crecheSpot; flyTo(ns, 'bottom'); log('reunited');
        const a = g.animal; g.onAction('primary-down'); g.input.held.primary = true; run(30); g.input.held.primary = false;
        for (let i = 0; i < 40 && g.kit.pupF.flown < 130; i++) { g.input.keys.KeyD = true; run(15); g.input.keys.KeyD = false; if (Math.hypot(a.pos.x - 372, a.pos.z + 472) > 70) { a.yaw = Math.atan2(-(372 - a.pos.x), -(-472 - a.pos.z)); } } log('pup flown ' + Math.round(g.kit.pupF.flown));
        flyTo(g.camp.sites.find(s => s.height > 5 && s.bottom.distanceTo(a.pos) < 60) || g.camp.sites[3], 'bottom'); let k = 0; while (step() === 'pupflight' && k++ < 60) run(30); log('pup ' + g.kit.pupF.a.state);
      }
    } catch (e) { log('ERROR ' + e.message); }
    run(2); out[out.length - 1].done = done(); out[out.length - 1].summary = document.getElementById('sumBody').textContent.slice(0, 90); out[out.length - 1].step = step();
    if (!done()) break;
    if (ch < 4) document.getElementById('sumAgain').click(); else { out.push({ lineage: document.getElementById('sumAgain').textContent }); document.getElementById('sumAgain').click(); out.push({ after: g.rec().life }); }
  }
  return out;
}
