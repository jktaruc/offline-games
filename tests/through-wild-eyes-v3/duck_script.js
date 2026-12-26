// Phase 6 duck tests, driven through the real controls and the deterministic step(). Swimming routes follow a path
// found over the swimmable water (a coarse grid search), so the duck paddles round bends instead of into banks.
(() => {
  const g = window.__twe, E = g.env, I = g.input, out = {}, V = g.animal.pos.constructor;
  const sum = () => document.getElementById('summary').classList.remove('on');
  // ---- helpers
  const path = (sx, sz, tx, tz) => {                 // grid search (4 m cells) over swimmable water, within a window
    const C = 4, x0 = Math.min(sx, tx) - 90, z0 = Math.min(sz, tz) - 90, W = Math.ceil((Math.abs(tx - sx) + 180) / C), H = Math.ceil((Math.abs(tz - sz) + 180) / C);
    const id = (i, j) => j * W + i, ok = new Uint8Array(W * H), prev = new Int32Array(W * H).fill(-1);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) ok[id(i, j)] = E.swimmable(x0 + i * C, z0 + j * C) ? 1 : 0;
    const si = Math.round((sx - x0) / C), sj = Math.round((sz - z0) / C), ti = Math.round((tx - x0) / C), tj = Math.round((tz - z0) / C);
    const q = [id(si, sj)]; prev[id(si, sj)] = id(si, sj); ok[id(si, sj)] = 1; ok[id(ti, tj)] = 1;
    while (q.length) { const c = q.shift(), ci = c % W, cj = (c / W) | 0; if (ci === ti && cj === tj) break;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue; const n = id(ni, nj); if (!ok[n] || prev[n] !== -1) continue; prev[n] = c; q.push(n); } }
    if (prev[id(ti, tj)] === -1) return [{ x: tx, z: tz }];
    const pts = []; for (let c = id(ti, tj); c !== id(si, sj); c = prev[c]) pts.push({ x: x0 + (c % W) * C, z: z0 + ((c / W) | 0) * C }); pts.reverse(); pts.push({ x: tx, z: tz }); return pts.filter((p, i) => i % 2 === 1 || i === pts.length - 1);
  };
  const steer = (x, z) => { const a = g.animal, want = Math.atan2(-(x - a.pos.x), -(z - a.pos.z)), d = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)); I.keys.KeyA = d > 0.12; I.keys.KeyD = d < -0.12; return d; };
  const release = () => { for (const k of ['KeyA', 'KeyD', 'KeyW', 'ShiftLeft']) I.keys[k] = false; I.held.primary = false; };
  const swimTo = (x, z, r = 2, max = 4000, until) => {
    const a = g.animal; let k = 0; const P = path(a.pos.x, a.pos.z, x, z);
    for (const p of P) { const last = p === P[P.length - 1];
      while (Math.hypot(a.pos.x - p.x, a.pos.z - p.z) > (last ? r : 3) && k++ < max) { if (a.state !== 'swim') break; const d = steer(p.x, p.z); I.keys.KeyW = Math.abs(d) < 1.3; I.keys.ShiftLeft = true; g.step(1); if (until && until()) { release(); return k; } } }
    release(); return k;
  };
  const story = () => g.story?.step?.id || (g.story === null ? 'none' : 'end');
  try {
    // ---- 1. River Morning, played through
    sum(); g.setSpecies('duck', { quiet: true }); g.setMode('story'); const a = g.animal, S = g.story, f = S.flags, log = [];
    out.storyStart = [g.storyDef.id, a.state, g.eco.mode];
    // paddle 30 m along the river
    const R = g.W.data.F.river.flat().filter(([x, z]) => g.W.inPark(x, z) && Math.hypot(x - a.pos.x, z - a.pos.z) > 50 && Math.hypot(x - a.pos.x, z - a.pos.z) < 90)[0];
    const w1 = R ? g.kit.riverSpot(a.pos, 50, 90) : null; if (w1) swimTo(w1.x, w1.z, 3, 3000, () => story() !== 'paddle'); log.push(['paddle', story(), +f.swum.toFixed(1)]);
    // dabble at the water plants
    const n = g.res.nearest(a.pos, 'duck', x => x.kind === 'weed'); swimTo(n.x, n.z, 1.2); g.step(3); g.onAction('land'); g.step(130); log.push(['dabble', story(), f.count['feed:weed'] || 0]);
    // drink (away from the plants)
    let wd = null; for (const r of [5, 7, 9]) { for (let j = 0; j < 12 && !wd; j++) { const t = j * 0.5236, x = n.x + Math.cos(t) * r, z = n.z + Math.sin(t) * r; if (E.swimmable(x, z) && E.swimmable(x + Math.cos(t) * 3, z + Math.sin(t) * 3)) wd = { x, z }; } if (wd) break; }
    if (wd) swimTo(wd.x, wd.z, 1); g.step(20); g.onAction('land'); g.step(90); log.push(['drink', story(), f.drank, a.state]);
    // spring off the water
    g.onAction('primary-down'); g.step(20); log.push(['takeoff', story(), a.state]);
    // fly to the marker downstream and land on the water there
    const L = g.kit.landSpot; let k = 0;
    while (L && a.state === 'fly' && k++ < 1500) { steer(L.x, L.z); const d = Math.hypot(L.x - a.pos.x, L.z - a.pos.z), h = a.pos.y - E.waterLevel; I.held.primary = h < 10 || a.speed < 12;
      if (d < 45) { a.act('land', { site: { water: true, top: new V(L.x, E.waterLevel, L.z), yaw: a.yaw } }); break; } g.step(1); }
    release(); k = 0; while (a.state === 'approach' && k++ < 900) g.step(1); g.step(20); log.push(['land', story(), a.state, L && Math.round(Math.hypot(L.x - a.pos.x, L.z - a.pos.z))]);
    // swim to the ducklings
    const B = g.kit.broodAt; if (B) swimTo(B.x, B.z, 2.5, 4000, () => story() !== 'brood'); g.step(10); log.push(['brood', story(), !!g.ducklings]);
    // lead them to a quiet bank and stay
    for (let tries = 0; tries < 4 && story() === 'quiet'; tries++) {
      const Q = g.kit.quietBank; if (!Q) break; let wq = null; for (const r of [2, 3, 4, 5]) { for (let j = 0; j < 12 && !wq; j++) { const t = j * 0.5236, x = Q.x + Math.cos(t) * r, z = Q.z + Math.sin(t) * r; if (E.swimmable(x, z)) wq = { x, z }; } if (wq) break; }
      if (!wq) break; swimTo(wq.x, wq.z, 1.5, 6000); let w = 0; while (story() === 'quiet' && w++ < 30) g.step(15);
      log.push(['quiet-try', tries, story(), +f.quietT.toFixed(1), g.ducklings ? g.ducklings.allNear(a.pos, 7) : null]);
    }
    out.story = { log, done: document.getElementById('summary').classList.contains('on'), text: document.getElementById('sumBody').textContent.slice(0, 60), rec: g.save.species.duck.story?.riverMorning };
    sum(); g.setMode('free'); g.dyn.next = 1e9; g.dyn.cur = null;
    // ---- 2. movement checks: paddling momentum, bank walk-out and walk-in, springing take-off, a glide-in landing
    // face the longest stretch of open water from the start
    let bestYaw = 0, bestRun = 0; for (let j = 0; j < 16; j++) { const y = j / 16 * 6.2832; let run = 0; for (let d = 2; d <= 30; d += 2) { if (E.swimmable(g.duckHome.x - Math.sin(y) * d, g.duckHome.z - Math.cos(y) * d)) run = d; else break; } if (run > bestRun) { bestRun = run; bestYaw = y; } }
    a.placeOnWater(g.duckHome.x, g.duckHome.z, bestYaw); release(); g.step(2); out.openRun = bestRun;
    I.keys.KeyW = true; g.step(90); const v1 = a.speed; I.keys.KeyW = false; g.step(30); const v2 = a.speed; g.step(90); const v3 = a.speed;
    a.placeOnWater(g.duckHome.x, g.duckHome.z, bestYaw); g.step(2); I.keys.KeyW = true; I.keys.ShiftLeft = true; g.step(75); const vr = a.speed; release(); g.step(120);
    out.paddle = { cruise: +v1.toFixed(2), coast1s: +v2.toFixed(2), coast4s: +v3.toFixed(2), rush: +vr.toFixed(2) };
    // find a low bank, swim at it and walk out; then walk back in
    const ring = g.W.data.F.river.flat().filter(([x, z]) => g.W.inPark(x, z)); let bank = null, water = null;
    for (const [x, z] of ring) { for (let j = 0; j < 8 && !bank; j++) { const t = j * 0.785, bx = x + Math.cos(t) * 2.5, bz = z + Math.sin(t) * 2.5, wx = x - Math.cos(t) * 4, wz = z - Math.sin(t) * 4;
      if (!E.overWater(bx, bz) && E.roofAt(bx, bz) === -Infinity && E.floor(bx, bz) < E.waterLevel + 0.45 && E.swimmable(wx, wz) && E.swimmable(x - Math.cos(t) * 2, z - Math.sin(t) * 2)) { bank = { x: bx, z: bz }; water = { x: wx, z: wz }; } } if (bank) break; }
    if (bank) { a.placeOnWater(water.x, water.z, Math.atan2(-(bank.x - water.x), -(bank.z - water.z))); g.step(2); I.keys.KeyW = true; let j = 0; while (a.state === 'swim' && j++ < 400) g.step(1); const ashore = a.state; g.step(10); release();
      a.yaw = a.faceYaw = Math.atan2(-(water.x - a.pos.x), -(water.z - a.pos.z)); I.keys.KeyW = true; j = 0; while (a.state === 'ground' && j++ < 400) g.step(1); release();
      out.bank = { ashore, backIn: a.state, waterLevelOK: Math.abs(a.pos.y - E.waterLevel) < 1e-6 }; } else out.bank = 'no low bank found';
    // take-off: up first, then forward
    a.placeOnWater(g.duckHome.x, g.duckHome.z, 0); g.step(2); const y0 = a.pos.y, x0 = a.pos.x, z0 = a.pos.z; g.onAction('primary-down'); g.step(15);
    out.takeoff = { state: a.state, up: +(a.pos.y - y0).toFixed(2), along: +Math.hypot(a.pos.x - x0, a.pos.z - z0).toFixed(2) };
    // a glide-in landing on open water with the stick held down (no assisted approach)
    a.placeOnWater(g.duckHome.x, g.duckHome.z, 0); g.step(2); g.onAction('primary-down'); I.held.primary = true; g.step(60); I.held.primary = false;
    k = 0; while (a.state === 'fly' && k++ < 900) { const w = E.swimmable(a.pos.x, a.pos.z) && E.swimmable(a.pos.x - Math.sin(a.yaw) * 8, a.pos.z - Math.cos(a.yaw) * 8); steer(g.duckHome.x, g.duckHome.z); I.held.primary = !w; I.keys.KeyS = w; g.step(1); } release(); I.keys.KeyS = false;
    out.glideIn = { state: a.state, frames: k };
    // ---- 3. the Flight Lab finishes on the water
    g.setMode('lab'); const Lb = g.lab; g.onAction('primary-down'); g.step(5);
    for (const r of Lb.rings) { a.pos.copy(r.c).addScaledVector(r.n, -1.5); a.yaw = Math.atan2(-r.n.x, -r.n.z); a.speed = 14; a.vy = 0; a.state = 'fly'; g.step(10); }
    const G = Lb.goal(); a.state = 'fly'; a.pos.set(G.x + 20, E.waterLevel + 8, G.z); a.yaw = Math.atan2(20, 0); a.speed = 14;
    a.act('land', { site: { water: true, top: new V(G.x, E.waterLevel, G.z), yaw: a.yaw } }); k = 0; while (a.state === 'approach' && k++ < 600) g.step(1); g.step(2);
    out.lab = { hits: Lb.rings.filter(x => x.done).length, result: Lb.result, best: g.save.species.duck.records.lab };
    document.getElementById('labEnd')?.classList.remove('on'); g.setMode('free'); g.dyn.next = 1e9;
    // ---- 4. the AI ducks: they paddle and dabble on their own, a dog at the water's edge flushes them, a quack joins them
    g.ducks.reset(g.duckHome); a.placeOnWater(g.duckHome.x + 10, g.duckHome.z, 0); g.ducks.joined = false; const acts = new Set();
    for (let i = 0; i < 120 && !(acts.has('paddle') && [...acts].some(m => m.includes('feed'))); i++) { g.step(30); for (const b of g.ducks.birds) acts.add(b.brain.mode + (b.feedT > 0 ? '+feed' : '')); }
    out.aiDucks = { modes: [...acts], onWater: g.ducks.birds.every(b => b.state === 'swim' || b.state === 'fly' || b.state === 'approach') };
    const db = g.ducks.birds[0]; g.eco.forced.dogs = true; g.eco.forced.offLead = true; g.step(3); const D = g.eco.humans.dogs[0]; let flushed = false;
    if (D) { for (let i = 0; i < 60 && !flushed; i++) { D.dpos.set(db.pos.x + 4, 0, db.pos.z); D.chase = null; g.step(2); flushed = g.ducks.birds.some(b => b.state === 'fly' || b.state === 'approach'); } }
    delete g.eco.forced.dogs; delete g.eco.forced.offLead; if (D) { D.leaving = true; D.pos.set(9999, 0, 9999); }
    k = 0; while (g.ducks.birds.some(b => b.state === 'fly' || b.state === 'approach') && k++ < 60) g.step(30);
    out.aiDucks.dog = { flushed, backOnWater: g.ducks.birds.every(b => b.state === 'swim') };
    const nb = g.ducks.birds[0]; a.placeOnWater(nb.pos.x + 4, nb.pos.z + 2, 0); g.step(2); g.onAction('call'); I.keys.KeyW = true; g.step(150); release(); g.step(90);
    out.aiDucks.join = { joined: g.ducks.joined, following: g.ducks.birds.filter(b => b.brain.mode === 'follow').length, near: g.ducks.nearPlayer(a, 12) };
    // ---- 5. survival on the river, a storm shelter target on the water, and the cost per frame
    sum(); g.save.settings.intensity = 'normal'; g.setMode('survival'); out.survival = { state: a.state, needs: g.needs.level };
    g.setMode('free'); g.eco.forced.storm = 1; g.step(10); g.dyn.cur = null; g.dyn.stormShown = false; g.dyn.update(0.1); const st = g.dyn.cur; const tgt = st?.target?.();
    out.storm = { obj: st?.id, text: st?.text, target: !!tgt, onWater: tgt ? E.swimmable(tgt.x, tgt.z) : null }; g.eco.forced = {}; g.step(30); g.dyn.cur = null;
    let t0 = performance.now(); for (let i = 0; i < 300; i++) g.ducks.update(1 / 30, g.camera, a, {}, null); out.ms = { aiDucks: +((performance.now() - t0) / 300).toFixed(3) };
    t0 = performance.now(); for (let i = 0; i < 300; i++) g.fx.update(1 / 30); out.ms.waterFx = +((performance.now() - t0) / 300).toFixed(3);
    out.tris = { player: a.model.tris, ai: g.ducks.birds[0].model.tris };
  } catch (e) { out.err = String(e.stack || e).slice(0, 900); }
  release(); return out;
})()
