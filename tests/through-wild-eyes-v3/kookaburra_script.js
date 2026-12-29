// Phase 7 laughing kookaburra tests, driven through the real controls and the deterministic step(). Flights use the
// game's flight controls (take off, steer, flap) until the bird is within 25 m of the branch it is heading for; the
// test then lands on that branch directly instead of lining up the landing marker. Watching, pouncing and steering the
// dive, bashing, swallowing, laughing, patrolling and looking into hollows all use the game's own controls. To look
// towards a particular prey animal the test turns the third-person camera, as a player would.
(() => {
  const g = window.__twe, E = g.env, I = g.input, out = {};
  const sum = () => document.getElementById('summary').classList.remove('on');
  const release = () => { for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft', 'Space']) I.keys[k] = false; };
  const story = () => g.story?.step?.id || (g.story === null ? 'none' : 'end');
  const still = n => { release(); g.step(n); };
  const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  // fly to a site: take off and steer with the flight controls until close, then land on it
  const flyTo = (site, max = 2400) => {
    const a = g.animal; if (!site) return false; if (a.state === 'perch' && a.site === site) return true;
    if (a.state === 'perch' && a.pounceTarget) g.onAction('alt'); else if (a.state === 'perch' || a.state === 'ground') g.onAction('primary-down'); let k = 0;   // with prey marked, Take off is on Q
    while (a.state === 'fly' && k++ < max) { const p = site.top, dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), dy = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
      I.keys.KeyA = dy > 0.08; I.keys.KeyD = dy < -0.08; I.keys.Space = a.pos.y < p.y + 3 || a.speed < 8; I.keys.KeyW = a.pos.y < p.y + 1; I.keys.KeyS = a.pos.y > p.y + 9;
      g.step(1); if (d < 25 && a.act('perchAt', { site })) break; }
    release(); k = 0; while (a.state === 'approach' && k++ < 600) g.step(1); g.step(2); return a.state === 'perch' && a.site === site;
  };
  const lookAt = p => { const a = g.animal; g.rig.yawOff = Math.atan2(Math.sin(Math.atan2(-(p.x - a.pos.x), -(p.z - a.pos.z)) - a.yaw), Math.cos(Math.atan2(-(p.x - a.pos.x), -(p.z - a.pos.z)) - a.yaw)); };
  const watchFor = (max = 60, want = null) => { const a = g.animal; let k = 0; while (!(a.pounceTarget && (!want || a.pounceTarget === want)) && k++ < max) { if (want) lookAt(want); still(15); } return a.pounceTarget; };
  // pounce on the marked prey and steer the dive on to it (as a player would, following the ring)
  const pounce = (steer = true, during = null) => {
    const a = g.animal, p = a.pounceTarget; if (!p) return null; const c0 = g.rec().stats.catches || 0; g.onAction('primary-down'); let k = 0, steered = 0;
    while (a.state === 'pounce' && k++ < 120) { const P = a.pounce; during?.(k, p, P);
      if (steer) { const fx = (P.start.x - P.from.x) / P.hl, fz = (P.start.z - P.from.z) / P.hl, ex = p.x - P.aim.x, ez = p.z - P.aim.z, rr = -fz * ex + fx * ez, ff = fx * ex + fz * ez;
        I.keys.KeyD = rr > 0.06; I.keys.KeyA = rr < -0.06; I.keys.KeyW = ff > 0.06; I.keys.KeyS = ff < -0.06; if (I.keys.KeyA || I.keys.KeyD || I.keys.KeyW || I.keys.KeyS) steered++; }
      g.step(1); }
    release(); g.step(2); return { kind: p.kind, caught: (g.rec().stats.catches || 0) > c0, steered, state: a.state };
  };
  const perchNear = p => { const L = g.kookas.perches.concat(E.branches.treesNear(p.x, p.z, 25).flatMap(ti => E.branches.siblings({ tree: ti, id: -1 }))).filter(s => { const h = s.top.y - E.floor(p.x, p.z), d = dist(s.top, p); return s.r >= 0.015 && !s.hollow && h > 2 && d > 2 && d < 5 + h * 1.6; }); return L.sort((u, v) => dist(u.top, p) - dist(v.top, p))[0] || null; };
  const bashIt = () => { const a = g.animal; if (a.state !== 'perch' || a.site?.nest) flyTo(g.kit.huntPerch()); const lab = g.kookaLand(); g.onAction('land'); g.step(70); return lab; };
  try {
    // ---- 1. Home Ground, played through
    sum(); g.setSpecies('kookaburra', { quiet: true }); g.setMode('story'); g.step(2); const a = g.animal, K = g.kookas, f = g.story.flags, log = [];
    out.storyStart = [g.storyDef.id, a.state, a.site?.tree === K.roostTree, +(g.clock.h - g.clock.sunrise).toFixed(2), K.list.filter(b => b.site?.tree === K.roostTree).length];
    g.onAction('call'); g.step(40); log.push(['chorus', story(), { chorus: f.count.chorus || 0, laughing: K.list.filter(b => b.call > 0).length }]);
    const hp = g.kit.huntPerch(), flew = flyTo(hp); let w = 0; while ((f.count.huntPerch || 0) < 1 && w++ < 60) still(15);
    log.push(['perch', story(), { flew, h: +hp.height.toFixed(1), found: f.count.huntPerch || 0, s: w * 0.5 }]);
    let tries = 0; const pounces = [];
    while ((f.count.catch || 0) < 2 && tries++ < 14) {
      if (g.catch) { bashIt(); continue; }
      if (a.state !== 'perch') flyTo(g.kit.huntPerch());
      if (!watchFor(50)) { flyTo(g.kit.huntPerch(true) || g.kit.huntPerch()); continue; }
      pounces.push(pounce());
    }
    log.push(['hunt', story(), { catches: f.count.catch || 0, misses: f.count.miss || 0, pounces }]);
    tries = 0; let skinkPounce = null;
    while ((f.count.bashed || 0) < 1 && tries++ < 10) {
      if (g.catch) { const lab = bashIt(); log.push(['bash', lab, g.catch, f.count.bashed || 0]); continue; }
      const sk = g.kit.skink; if (!sk || sk.caught) { g.kit.kookaSkink(); continue; }
      const s = perchNear(sk); if (s) flyTo(s); if (watchFor(60, sk) === sk) skinkPounce = pounce(); else g.kit.kookaSkink();
    }
    log.push(['bash', story(), { skinkPounce, bashed: f.count.bashed || 0 }]);
    tries = 0; while ((f.kSectors?.size || 0) < 3 && tries++ < 8) { const t = g.kit.sectorTarget(f); if (!t) break; const s = K.perches.filter(p => K.sectorOf(p.top.x, p.top.z) === t.i).sort((u, v) => dist(u.top, t) - dist(v.top, t))[0]; flyTo(s); }
    log.push(['patrol', story(), { sectors: [...(f.kSectors || [])], home: Math.round(g.homeGround) }]);
    const rv = K.rival; let k = 0; while (rv.state !== 'perch' && k++ < 1200) g.step(1); const inT = K.inTerritory(rv.pos.x, rv.pos.z);
    const near = E.branches.nearest(rv.pos, 0, 12, 'top', 0.015, rv.site?.id); flyTo(near); const dR = +rv.pos.distanceTo(a.pos).toFixed(1); g.onAction('call'); g.step(60);
    log.push(['rival', story(), { landedInside: inT, dR, gone: !K.intruding, off: f.count.rivalOff || 0 }]);
    const checked = []; tries = 0;
    while ((f.count.goodNest || 0) < 1 && tries++ < 5) { const n = K.nests.list.filter(x => !x.inspected).sort((u, v) => u.top.distanceTo(a.pos) - v.top.distanceTo(a.pos))[0]; if (!n) break; const ok = flyTo(n); checked.push([n.kind, n.quality, ok, g.kookaLand()]); }
    log.push(['nest', story(), { checked, nest: K.nest?.quality }]);
    tries = 0; g.step(5); const hatched = !!K.chicks;
    while ((f.count.chickFeed || 0) < 2 && tries++ < 16) {
      if (g.catch) { if (g.catch === 'skink' && !g.catchBashed) { bashIt(); continue; } flyTo(K.nest); continue; }
      if (a.state !== 'perch' || a.site?.nest) flyTo(g.kit.huntPerch());
      if (!watchFor(50)) { flyTo(g.kit.huntPerch(true) || g.kit.huntPerch()); continue; } pounce();
    }
    log.push(['feed', story(), { hatched, fed: f.count.chickFeed || 0 }]);
    out.story = { log, done: document.getElementById('summary').classList.contains('on'), text: document.getElementById('sumBody').textContent.slice(0, 120), rec: g.save.species.kookaburra.story?.homeGround };
    sum(); g.setMode('free'); g.dyn.next = 1e9; g.dyn.cur = null; g.clock.set(10, 0); g.applyLighting();
    // ---- 2. watching: moving on the branch spots nothing; keeping still marks prey; the view looks down; marks fade in cover
    const P = g.prey, sw = g.kit.huntPerch(); a.placeOnSite(sw); g.dropCatch(); g.step(2); for (const p of P.near) { p.marked = false; p.seen = 0; }
    I.keys.KeyA = true; g.step(60); I.keys.KeyD = true; I.keys.KeyA = false; g.step(60); release(); const movingMarks = P.near.filter(p => p.marked).length, movingStill = +g.stillT.toFixed(1);
    let t0 = 0; while (!a.pounceTarget && t0 < 40) { still(15); t0 += 0.5; } const pitch = +g.rig.pitch.toFixed(2);
    out.watch = { movingMarks, movingStill, firstMarkS: t0, watching: a.watch, pitch, kinds: [...new Set(P.near.map(p => p.kind))].sort(), active: P.near.filter(p => !p.hidden).length, of: P.near.length };
    // ---- 3. the dive: a beetle that darts a metre to the side is missed without steering and caught with it
    const as0 = g.save.settings.assist; g.save.settings.assist = false; const dart = [];
    for (const steer of [false, true]) {
      a.placeOnSite(sw); g.dropCatch(); g.step(2); const b = g.kit.plantNear('beetle', sw, 30); for (const p of P.near) if (p !== b) { p.marked = false; p.seen = 0; }
      lookAt(b); b.marked = true; g.step(1); const tgt = a.pounceTarget === b;
      const r = pounce(steer, (k2, p, Pp) => { if (k2 === 6) { const fx = (Pp.start.x - Pp.from.x) / Pp.hl, fz = (Pp.start.z - Pp.from.z) / Pp.hl; p.dart = { at: 0, t: 0, dur: 0.15, fx: p.x, fz: p.z, tx: p.x - fz * 1.1, tz: p.z + fx * 1.1 }; } });
      dart.push({ steer, tgt, ...r }); g.dropCatch();
    }
    // a worm seen from far off pulls back into the ground before a long dive arrives
    a.placeOnSite(sw); g.step(2); const wm = P.plant('worm', sw.top.x - Math.sin(sw.yaw) * 14, sw.top.z - Math.cos(sw.yaw) * 14, 30); let worm = null;
    if (wm) { for (const p of P.near) if (p !== wm) { p.marked = false; p.seen = 0; } lookAt(wm); wm.marked = true; g.step(1); if (a.pounceTarget === wm) worm = pounce(true); }
    g.save.settings.assist = as0;
    out.dive = { dart, worm };
    // ---- 4. a skink is too big to swallow on the ground; on a branch E bashes it, then it is swallowed (food goes up)
    g.needs.set('relaxed'); g.needs.reset(40); a.placeOnGround(sw.top.x + 8, sw.top.z, 0); g.step(2); g.catch = 'skink'; g.catchBashed = false; g.showCatch('skink');
    const groundLabel = g.kookaLand(); g.onAction('land'); g.step(5); const stillCarrying = g.catch; a.placeOnSite(sw); g.step(2); const perchLabel = g.kookaLand(), f0 = g.needs.v.food;
    g.onAction('land'); g.step(20); const midBash = a.bashing && g.bashT > 0; g.step(60);
    out.bash = { groundLabel, stillCarrying, perchLabel, midBash, done: !g.catch, foodGain: +(g.needs.v.food - f0).toFixed(1), note: g.save.codex.includes('kb_bash') };
    g.needs.set('off');
    // ---- 5. prey takes cover from a bird on the ground; nothing out at night; safety high on a perch, low on the ground
    a.placeOnSite(sw); g.step(2); const act0 = P.near.find(p => !p.hidden && !p.caught); let hid = null;
    if (act0) { a.placeOnGround(act0.x + 2, act0.z, 0); g.step(3); hid = act0.hidden; }
    const sGround = g.safetyTarget(); a.placeOnSite(sw); g.step(2); const sPerch = g.safetyTarget();
    g.clock.set(23, 0); g.applyLighting(); g.step(200); const nightActive = P.near.filter(p => !p.hidden).length, nightTarget = !!a.pounceTarget; g.clock.set(10, 0); g.applyLighting(); g.step(2);
    out.world = { hid, sGround, sPerch, nightActive, nightTarget };
    // ---- 6. the family: they hunt from perches (and pounce), laugh with you, roost together at night, laugh at dawn
    K.reset(); let aiPounce = 0, aiMoves = 0; const s0 = K.list.map(b => b.site?.id); for (let i = 0; i < 1800; i++) { g.step(1); aiPounce += K.list.filter(b => b.state === 'pounce').length > 0 ? 1 : 0; } aiMoves = K.list.filter((b, i) => b.site?.id !== s0[i]).length;
    const famIn = K.list.filter(b => Math.hypot(b.pos.x - K.home.x, b.pos.z - K.home.z) < K.R + 12).length;   // in the territory (a flight or dive can cross its edge for a moment)
    const fb = K.list[0]; a.placeOnSite(E.branches.nearest(fb.pos, 0, 25, 'top', 0.015, fb.site?.id) || sw); g.step(2); const ch0 = g.rec().stats.choruses || 0; g.onAction('call'); let laughs = 0; for (let i = 0; i < 90; i++) { g.step(1); laughs = Math.max(laughs, K.list.filter(b => b.call > 0).length); }
    const chorus = (g.rec().stats.choruses || 0) - ch0;
    g.clock.set(21.5, 40); g.applyLighting(); for (let i = 0; i < 2400; i++) g.step(1); const roosting = K.list.filter(b => b.state === 'perch' && b.site?.tree === K.roostTree).length;
    let dawnLaughs = 0; K.chorusDay = -1; const evs = []; const oe = K.onEvent; K.onEvent = e => { if (e.type === 'laugh') dawnLaughs++; evs.push(e.type); oe(e); };
    g.clock.set(g.clock.sunrise - 0.1, 40); g.applyLighting(); for (let i = 0; i < 600; i++) g.step(1); K.onEvent = oe;
    out.family = { count: K.list.length, aiPounceFrames: aiPounce, aiMoves, inTerritory: famIn, chorus, laughs, roosting, dawnLaughs, dawnChorus: evs.includes('dawnChorus') };
    // ---- 7. the neighbour: with the territory neglected it moves in (Free Roam); laughing close to it sends it home
    g.clock.set(10, 0); g.applyLighting(); K.reset(); a.placeOnSite(sw); g.step(2); g.homeGround = 20; g._intrT = -1e9; g.step(3); const intruded = K.intruding, objective = g.dyn.candidates().some(x => x.id === 'rival'); k = 0; while (K.rival.state !== 'perch' && k++ < 1500) g.step(1);
    const rIn = K.inTerritory(K.rival.pos.x, K.rival.pos.z); a.placeOnSite(E.branches.nearest(K.rival.pos, 0, 12, 'top', 0.015, K.rival.site?.id)); g.step(2); g.onAction('call'); g.step(30);
    out.rival = { intruded, landedInside: rIn, gone: !K.intruding, home: Math.round(g.homeGround), objective };
    // ---- 8. territory: the hold fades over time and perching in a new part of it restores it
    g.homeGround = 50; a.placeOnSite(sw); still(300); const faded = +(50 - g.homeGround).toFixed(1); g.sectorT = []; const before = g.homeGround;
    const sp2 = K.perches.find(s => K.sectorOf(s.top.x, s.top.z) >= 0 && K.sectorOf(s.top.x, s.top.z) !== K.sectorOf(a.pos.x, a.pos.z)); flyTo(sp2); out.territory = { faded, gain: +(g.homeGround - before).toFixed(1) };
    // ---- 9. nest candidates: a roomy hollow, one too small, one taken, and a termite nest
    out.nests = K.nests.list.map(n => [n.kind, n.quality, Math.round(n.height), K.inTerritory(n.top.x, n.top.z)]);
    // ---- 10. Flight Lab, Survival, objectives, notes, cost
    g.setMode('lab'); out.lab = { mode: g.mode, rings: g.lab.rings?.length || 0 }; g.save.settings.intensity = 'normal'; g.setMode('survival'); out.survival = { state: a.state, day: g.clock.h > 6 && g.clock.h < 9, hunt: !!g.kit.huntPerch() }; g.setMode('free'); g.dyn.next = 1e9;
    g.clock.set(10, 0); g.applyLighting(); g.placeAtStart(a); g.step(2); g.sectorT = []; out.objectives = g.dyn.candidates().map(x => x.id);
    let t1 = performance.now(); for (let i = 0; i < 300; i++) K.update(1 / 30, g.camera, a, {}); out.ms = { aiKookaburras: +((performance.now() - t1) / 300).toFixed(3) };
    t1 = performance.now(); for (let i = 0; i < 300; i++) { P.update(1 / 30, a.pos, { threats: [], player: a }); P.spot(a, 20, 1 / 30, a.yaw); } out.ms.prey = +((performance.now() - t1) / 300).toFixed(3);
    out.tris = { player: a.model.tris, ai: K.list[0]?.model.tris };
    out.notes = g.save.codex.filter(x => x.startsWith('kb_'));
  } catch (e) { out.err = String(e.stack || e).slice(0, 900); }
  release(); return out;
})()
