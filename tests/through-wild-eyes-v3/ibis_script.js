// Phase 7 ibis tests, driven through the real controls and the deterministic step(). Walking routes go straight at
// the target; if the ibis is blocked (a trunk, a wall, a steep bank) for a second it takes off, flies over and lands
// on the ground again, as a player would. Each route reports how it got there.
(() => {
  const g = window.__twe, E = g.env, I = g.input, out = {}, V = g.animal.pos.constructor;
  const sum = () => document.getElementById('summary').classList.remove('on');
  const steer = (x, z) => { const a = g.animal, want = Math.atan2(-(x - a.pos.x), -(z - a.pos.z)), d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); I.keys.KeyA = d > 0.12; I.keys.KeyD = d < -0.12; return d; };
  const release = () => { for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft']) I.keys[k] = false; I.held.primary = false; };
  const feed = () => { g.onAction('land'); g.step(2); if (!(g.animal.feedT > 0)) { g.onAction('call'); g.step(3); g.onAction('land'); } };
  const story = () => g.story?.step?.id || (g.story === null ? 'none' : 'end');
  // fly to (x, z) and land on the ground there (Land on ground), with the real flight controls
  const hop = (x, z) => {
    const a = g.animal; if (a.state !== 'fly') { g.onAction('primary-down'); I.held.primary = true; g.step(25); }
    let k = 0; while (a.state === 'fly' && k++ < 1200) { steer(x, z); const d = Math.hypot(x - a.pos.x, z - a.pos.z), h = a.pos.y - E.H(a.pos.x, a.pos.z); I.held.primary = h < 9 || a.speed < 9; I.keys.KeyW = d < 25 && h > 4;
      if (d < 6) { release(); if (g.animal.act('ground')) break; } g.step(1); }
    release(); k = 0; while (a.state !== 'ground' && k++ < 600) g.step(1); return a.state === 'ground';
  };
  const walkTo = (x, z, r = 1, max = 2400, run = true) => {
    const a = g.animal; let k = 0, best = 1e9, stuck = 0, hops = 0;
    if (Math.hypot(a.pos.x - x, a.pos.z - z) > 40) { hops++; hop(x, z); }     // a long way: fly most of it, as a player would
    while (Math.hypot(a.pos.x - x, a.pos.z - z) > r && k++ < max) {
      if (a.state !== 'ground') break; const d = steer(x, z); I.keys.KeyW = Math.abs(d) < 1.2; I.keys.ShiftLeft = run && Math.hypot(a.pos.x - x, a.pos.z - z) > 4; g.step(1);
      const dist = Math.hypot(a.pos.x - x, a.pos.z - z); if (dist < best - 0.05) { best = dist; stuck = 0; } else if (++stuck > 45) { release(); hops++; hop(x, z); stuck = 0; best = 1e9; }
    }
    release(); return { k, hops, d: +Math.hypot(a.pos.x - x, a.pos.z - z).toFixed(2) };
  };
  // fly into a given tree and perch on one of its branches with the Land control
  const perchIn = (ti) => {
    const a = g.animal, t = E.trees[ti], sib = E.branches.siblings({ tree: ti, id: -1 }).filter(s => s.height > 5 && s.r > 0.025).sort((u, v) => v.height - u.height);
    if (a.state !== 'fly') { g.onAction('primary-down'); I.held.primary = true; g.step(25); }
    let k = 0; while (a.state === 'fly' && k++ < 1500) { steer(t.x, t.z); const d = Math.hypot(t.x - a.pos.x, t.z - a.pos.z), h = a.pos.y - E.H(a.pos.x, a.pos.z); I.held.primary = h < 14 || a.speed < 9;
      if (d < 30 && sib.length) { release(); const s = sib.sort((u, v) => u.top.distanceTo(a.pos) - v.top.distanceTo(a.pos))[0]; if (a.act('perchAt', { site: s })) break; } g.step(1); }
    release(); k = 0; while (a.state === 'approach' && k++ < 900) g.step(1); g.step(3); return { state: a.state, tree: a.site?.tree };
  };
  try {
    // ---- 1. City Ibis, played through
    sum(); g.setSpecies('ibis', { quiet: true }); g.setMode('story'); const a = g.animal, S = g.story, f = S.flags, log = [];
    g.step(1); out.storyStart = [g.storyDef.id, a.state, g.eco.mode, +g.clock.h.toFixed(1)];
    // probe the soft lawn
    let n = g.res.nearest(a.pos, 'ibis', x => x.kind === 'grubs'); let w = walkTo(n.x, n.z, 2); g.step(3); const food1 = g.food?.kind; feed(); g.step(130);
    log.push(['probe', story(), food1, w.hops, f.count['feed:grubs'] || 0]);
    // wade into the shallows: walk to the bank beside the node, then into the water
    n = g.res.nearest(a.pos, 'ibis', x => x.kind === 'shallows'); let bank = null;
    for (const r of [2, 3, 4, 5, 6, 8]) { for (let j = 0; j < 16 && !bank; j++) { const t = j * 0.3927, x = n.x + Math.cos(t) * r, z = n.z + Math.sin(t) * r; if (!E.overWater(x, z) && E.floor(x, z) < E.waterLevel + 1.2 && E.roofAt(x, z) === -Infinity) bank = { x, z }; } if (bank) break; }
    w = walkTo(bank.x, bank.z, 1.2); const wd0 = a.wading;
    k0: { let k = 0; while (k++ < 600) { const d = steer(n.x, n.z); I.keys.KeyW = Math.abs(d) < 1.2; g.step(1); if (a.wading && Math.hypot(a.pos.x - n.x, a.pos.z - n.z) < n.r * 0.7) break; } release(); } g.step(3);
    const wade = { wading: a.wading, before: wd0, food: g.food?.kind, depth: +(E.waterLevel - a.pos.y).toFixed(2), bed: +(E.waterLevel - E.H(a.pos.x, a.pos.z)).toFixed(2) };
    feed(); g.step(130); log.push(['wade', story(), wade, w.hops, f.count['feed:shallows'] || 0]);
    // fly up and land in a tree (the colony tree is close)
    const p1 = perchIn(g.ibises.roostTree); log.push(['perch', story(), p1.state, p1.tree === g.ibises.roostTree]);
    // the picnic: wait for people to sit, then walk close past the blanket and away again
    let k = 0; while (!(g.eco.humans.picnic?.people.some(p => p.state === 'sit')) && k++ < 120) g.step(15);
    const P = g.eco.humans.picnic, seated = P ? P.people.filter(p => p.state === 'sit').length : 0, waitS = k * 0.5;
    if (P) { const dx = P.x - a.pos.x, dz = P.z - a.pos.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, sx = -uz, sz = ux;
      hop(P.x - ux * 18 + sx * 4, P.z - uz * 18 + sz * 4);
      walkTo(P.x + sx * 9, P.z + sz * 9, 1, 900);                        // round to the side of the blanket
      walkTo(P.x + sx * 3.8, P.z + sz * 3.8, 0.8, 900, false);           // close past it (inside 5 m, outside the 2.6 m shoo ring)
      walkTo(P.x + ux * 20 + sx * 3, P.z + uz * 20 + sz * 3, 1.5, 1500); g.step(5); }
    log.push(['picnic', story(), { picnic: !!P, seated, waitS, crossed: f.count.picnicCrossed || 0, shooed: f.shooed || 0 }]);
    // gather two sticks for the colony tree
    for (let s = 0; s < 2 && story() === 'sticks'; s++) {
      n = g.res.nearest(a.pos, 'ibis', x => x.kind === 'sticks'); if (a.state !== 'ground') hop(n.x + 2, n.z + 2); w = walkTo(n.x, n.z, 1.2); g.step(2); const fk = g.food?.kind; g.onAction('land'); const carry = g.carry;
      const p = perchIn(g.ibises.roostTree); log.push(['stick', s, story(), fk, carry, p.state, p.tree === g.ibises.roostTree, f.count.stickDelivered || 0, w.hops]);
    }
    out.story = { log, done: document.getElementById('summary').classList.contains('on'), text: document.getElementById('sumBody').textContent.slice(0, 90), rec: g.save.species.ibis.story?.cityIbis };
    sum(); g.setMode('free'); g.dyn.next = 1e9; g.dyn.cur = null; g.eco.humans.clear(); g.clock.set(10, 0); g.applyLighting();   // daytime, whatever earlier tests left
    // ---- 2. movement: walk and run speeds, wading in and stopping at deeper water, and walking out again
    const lawn = g.res.nearest(new V(336, 0, 214), 'ibis', x => x.kind === 'grubs'); a.placeOnGround(lawn.x, lawn.z, 0); release(); g.step(2);
    let q0 = a.pos.clone(); I.keys.KeyW = true; g.step(60); const vw = a.pos.distanceTo(q0) / 2; q0 = a.pos.clone(); I.keys.ShiftLeft = true; g.step(60); const vr = a.pos.distanceTo(q0) / 2; release(); g.step(20);
    const sh = g.res.nodes.filter(x => x.kind === 'shallows')[0]; let bk = null, dir = null;
    for (const r of [2, 3, 4, 5, 6, 8]) { for (let j = 0; j < 16 && !bk; j++) { const t = j * 0.3927, x = sh.x + Math.cos(t) * r, z = sh.z + Math.sin(t) * r; if (!E.overWater(x, z) && E.floor(x, z) < E.waterLevel + 1.2 && E.roofAt(x, z) === -Infinity) { bk = { x, z }; dir = Math.atan2(-(sh.x - x), -(sh.z - z)); } } if (bk) break; }
    a.placeOnGround(bk.x, bk.z, dir); g.step(2); I.keys.KeyW = true; let wadeSeen = false; for (let i = 0; i < 240; i++) { g.step(1); if (a.wading) wadeSeen = true; } release();
    const stop = { state: a.state, wading: a.wading, bedBelow: +(E.waterLevel - E.H(a.pos.x, a.pos.z)).toFixed(2), legsIn: +(E.waterLevel - a.pos.y).toFixed(2), fromBank: +Math.hypot(a.pos.x - bk.x, a.pos.z - bk.z).toFixed(1), reach: SPECIES_REACH() };
    a.yaw = a.faceYaw = dir + Math.PI; I.keys.KeyW = true; let outT = 0; while (a.wading && outT++ < 300) g.step(1); release(); g.step(5);
    out.move = { walk: +vw.toFixed(2), run: +vr.toFixed(2), wadeSeen, stop, walkedOut: !a.wading && a.state === 'ground' };
    function SPECIES_REACH() { return a.species.wade; }
    // take-off from the ground and a ground landing
    a.placeOnGround(lawn.x, lawn.z, 0); g.step(2); const y0 = a.pos.y; g.onAction('primary-down'); g.step(20); out.takeoff = { state: a.state, up: +(a.pos.y - y0).toFixed(2) };
    out.groundLanding = hop(lawn.x + 30, lawn.z);
    // ---- 3. food choices: a natural feed vs a bin (people food costs a little health), and a shoo when people are near
    g.needs.set('normal'); g.needs.reset(70); const gr = g.res.nearest(a.pos, 'ibis', x => x.kind === 'grubs' && x.uses > 0 && !g.ibises.birds.some(b => Math.hypot(b.pos.x - x.x, b.pos.z - x.z) < 12)); a.placeOnGround(gr.x, gr.z, 0); g.step(2); let h0 = g.needs.v.health, f0 = g.needs.v.food, nat0 = g.rec().stats.natural || 0;
    g.onAction('land'); g.step(130); const natural = { food: +(g.needs.v.food - f0).toFixed(1), health: +(g.needs.v.health - h0).toFixed(1), stat: (g.rec().stats.natural || 0) - nat0 };
    const bin = g.res.nodes.find(x => x.kind === 'bin' && x.uses > 0); a.placeOnGround(bin.x + 1, bin.z + 0.6, 0); g.eco.humans.clear(); g.step(2); const binFood = g.food?.kind; h0 = g.needs.v.health; f0 = g.needs.v.food; const j0 = g.rec().stats.junk || 0;
    g.onAction('land'); g.step(130); const binFeed = { node: binFood, food: +(g.needs.v.food - f0).toFixed(1), health: +(g.needs.v.health - h0).toFixed(1), junk: (g.rec().stats.junk || 0) - j0 };
    g.eco.forced.picnic = true; g.eco.forced.picnicAt = { x: bin.x + 3, z: bin.z + 1, size: 3 }; g.step(5); const s0 = g.needs.v.safety, u0 = bin.uses; g.onAction('land'); g.step(130);
    const binShoo = { near: g.peopleNear(5), uses: bin.uses - u0, safety: +(g.needs.v.safety - s0).toFixed(1), feeding: g.animal.feedT > 0 };
    delete g.eco.forced.picnic; delete g.eco.forced.picnicAt; g.eco.humans.clear(); g.step(2);
    // the picnic blanket: hanging about beside seated picnickers gets you shooed
    g.eco.forced.picnic = true; g.eco.forced.picnicAt = { x: lawn.x + 12, z: lawn.z + 12, size: 4, from: { x: lawn.x + 20, z: lawn.z + 18 } }; g.step(3); k = 0; while (!(g.eco.humans.picnic?.people.some(p => p.state === 'sit')) && k++ < 200) g.step(10);
    const Pc = g.eco.humans.picnic; a.placeOnGround(Pc.x + 1.5, Pc.z + 0.5, 0); const sb = g.needs.v.safety, sh0 = g.shoos || 0; g.step(75);
    const blanket = { seated: Pc.people.filter(p => p.state === 'sit').length, shoos: (g.shoos || 0) - sh0, safety: +(g.needs.v.safety - sb).toFixed(1), waving: Pc.people.some(p => p.shooT > 0) };
    delete g.eco.forced.picnic; delete g.eco.forced.picnicAt; g.eco.humans.clear(); g.step(2);
    out.food = { natural, binFeed, binShoo, blanket, notes: ['ib_probe', 'ib_bins'].filter(id => g.save.codex.includes(id)) };
    // ---- 4. a contested feeding spot: blocked, then won with a display (Call)
    const spot = g.res.nodes.find(x => x.kind === 'grubs' && x.uses > 1 && Math.hypot(x.x - gr.x, x.z - gr.z) > 20) || gr; spot.uses = spot.max;
    const rival = g.ibises.birds[0]; rival.placeOnGround(spot.x + 0.5, spot.z, 0); rival.brain.node = spot; rival.brain.mode = 'feed'; rival.brain.rest = 20; rival.brain.dom = 0.5; rival.feedT = 30; rival.feedFrom = 'ground';
    a.placeOnGround(spot.x - 0.8, spot.z, 0); g.step(1); const blocked = !g.interact(); const holder0 = !!g.ibises.holder(spot);
    g.onAction('call'); g.step(2); const won = !g.ibises.holder(spot); const fed = g.interact();
    out.contest = { holder0, blocked, won, fed, rivalMode: rival.brain.mode };
    g.step(130);
    // ---- 5. the AI ibis: probing, wading and bins on their own; a picnic draws a ring; a dog sends them up; night at the colony tree
    g.ibises.reset(g.ibisHome); a.placeOnGround(g.ibisHome.x + 30, g.ibisHome.z + 30, 0); const acts = new Set();
    for (let i = 0; i < 160 && !(acts.has('walk') && [...acts].some(m => m.includes('+feed'))); i++) { g.step(30); for (const b of g.ibises.birds) acts.add(b.brain.mode + (b.feedT > 0 ? '+feed' : '') + (b.brain.node ? ':' + b.brain.node.kind : '')); }
    out.ai = { modes: [...acts].slice(0, 12), count: g.ibises.birds.length };
    const lw = g.res.nearest(new V(g.ibisHome.x, 0, g.ibisHome.z), 'ibis', x => x.kind === 'grubs');
    g.eco.forced.picnic = true; g.eco.forced.picnicAt = { x: lw.x + 3, z: lw.z, size: 4, from: { x: lw.x + 12, z: lw.z + 8 } }; g.step(3); k = 0; while (!(g.eco.humans.picnic?.people.some(p => p.state === 'sit')) && k++ < 200) g.step(10);
    const Pk = g.eco.humans.picnic; let ring = [];
    for (let i = 0; i < 40; i++) { g.step(30); ring = g.ibises.birds.filter(b => b.brain.atPicnic).map(b => +Math.hypot(b.pos.x - Pk.x, b.pos.z - Pk.z).toFixed(1)); if (ring.length >= 2 && ring.every(d => d < 9)) break; }
    out.ai.picnic = { at: ring.length, dists: ring, onBlanket: ring.filter(d => d < 2).length };
    delete g.eco.forced.picnic; delete g.eco.forced.picnicAt; g.eco.humans.clear(); g.step(30);
    const gb = g.ibises.birds.find(b => b.state === 'ground') || g.ibises.birds[0]; g.eco.forced.dogs = true; g.eco.forced.offLead = true; g.step(3); const D = g.eco.humans.dogs[0]; let fled = false;
    if (D) for (let i = 0; i < 60 && !fled; i++) { D.dpos.set(gb.pos.x + 4, 0, gb.pos.z); D.chase = gb; g.step(2); fled = g.ibises.birds.some(b => b.state === 'fly' || b.state === 'approach' || b.brain.run || b.brain.fled > 0); }
    delete g.eco.forced.dogs; delete g.eco.forced.offLead; if (D) { D.leaving = true; D.pos.set(9999, 0, 9999); D.dpos.set(9999, 0, 9999); }
    out.ai.dog = { fled };
    g.clock.set(21, 0); g.applyLighting(); for (let i = 0; i < 80 && !g.ibises.birds.every(b => b.state === 'perch'); i++) g.step(30);
    out.ai.night = { perched: g.ibises.birds.filter(b => b.state === 'perch').length, inColony: g.ibises.birds.filter(b => b.site?.tree === g.ibises.roostTree).length };
    // morning: they leave the roost (some may already be flying off to feed, so count those no longer perched in the colony tree)
    g.clock.set(9.5, 0); g.applyLighting(); let left = 0; for (let i = 0; i < 90 && left < g.ibises.birds.length; i++) { g.step(30); left = Math.max(left, g.ibises.birds.filter(b => !(b.state === 'perch' && b.site?.tree === g.ibises.roostTree)).length); }
    out.ai.morning = { leftRoost: left, onGround: g.ibises.birds.filter(b => b.state === 'ground').length };
    // ---- 6. rain brings the worms up: grubs refill and a Free Roam objective points at them
    for (const x of g.res.nodes) if (x.kind === 'grubs') x.uses = 0; a.placeOnGround(lawn.x, lawn.z, 0); g.dyn.cur = null; g.dyn.next = 1e9;
    g.eco.forced.storm = 1; g.step(40); g.eco.forced.storm = 0; g.step(60); delete g.eco.forced.storm; g.dyn.update(0.1);
    out.rain = { refilled: g.res.nodes.filter(x => x.kind === 'grubs' && x.uses === x.max).length, of: g.res.nodes.filter(x => x.kind === 'grubs').length, objective: g.dyn.cur?.id, text: g.dyn.cur?.text };
    g.dyn.cur = null; g.step(5);
    // ---- 7. Free Roam objectives for the ibis, the Flight Lab, survival, and the cost per frame
    a.placeOnGround(lawn.x, lawn.z, 0); g.step(2); out.objectives = g.dyn.candidates().map(c => c.id);
    g.setMode('lab'); const Lb = g.lab; g.onAction('primary-down'); g.step(5);
    for (const r of Lb.rings) { a.pos.copy(r.c).addScaledVector(r.n, -1.5); a.yaw = Math.atan2(-r.n.x, -r.n.z); a.speed = 13; a.vy = 0; a.state = 'fly'; g.step(10); }
    const G = Lb.goal(); const gs = E.branches.siblings({ tree: Lb.goalTree, id: -1 }).filter(s => s.height > 4 && s.r > 0.02)[0];
    a.state = 'fly'; a.pos.set(G.x + 20, E.H(G.x, G.z) + 14, G.z); a.yaw = Math.atan2(20, 0); a.speed = 13; if (gs) a.act('perchAt', { site: gs }); k = 0; while (a.state === 'approach' && k++ < 600) g.step(1); g.step(2);
    out.lab = { hits: Lb.rings.filter(x => x.done).length, result: Lb.result, best: g.save.species.ibis.records.lab, state: a.state };
    document.getElementById('labEnd')?.classList.remove('on'); sum();
    g.save.settings.intensity = 'normal'; g.setMode('survival'); out.survival = { state: a.state, needs: g.needs.level }; g.setMode('free'); g.dyn.next = 1e9;
    let t0 = performance.now(); for (let i = 0; i < 300; i++) g.ibises.update(1 / 30, g.camera, a, {}, null); out.ms = { aiIbis: +((performance.now() - t0) / 300).toFixed(3) };
    t0 = performance.now(); for (let i = 0; i < 300; i++) g.res.at(a); out.ms.resAt = +((performance.now() - t0) / 300).toFixed(3);
    out.tris = { player: a.model.tris, ai: g.ibises.birds[0].model.tris };
    out.notes = g.save.codex.filter(id => id.startsWith('ib_'));
  } catch (e) { out.err = String(e.stack || e).slice(0, 900); }
  release(); return out;
})()
