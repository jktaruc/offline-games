// Skyfold player: the Novice. States, the FEEL table (every movement number lives here) and the procedural rig.
window.PLAYER = (() => {
  const W = WORLD, PH = PHYS, V3 = THREE.Vector3;
  const FEEL = {
    walk: 4.5, sprint: 7.5, tired: 3, accelT: 0.15, turn: 720, air: 0.4,
    jumpH: 1.5, jumpT: 0.4, coyote: 0.1, grabDelay: 0.12, buffer: 0.1, jumpCut: 0.5, maxFall: 45,
    climbAngle: 56, climb: 1.8, climbSprint: 2.6, climbJump: 1.6, climbJumpT: 0.25, mantle: 1.2,
    glideMinH: 2.5, glide: 7, sink: 1.6, glideTurn: 170,
    stam: 100, stSprint: 15, stClimb: 10, stClimbSprint: 18, stClimbJump: 20, stGlide: 7, stRefill: 35, stDelay: 0.6, stLow: 25,
    heavyFall: 6, heavyT: 0.35,
    dodgeT: 0.42, dodgeV: 16, dodgeIF: [0.02, 0.3], stDodge: 18, fallHurt: 12, fallKO: 30,
  };
  const GRAV = 2 * FEEL.jumpH / FEEL.jumpT ** 2, JUMPV = 2 * FEEL.jumpH / FEEL.jumpT;
  const P = {
    pos: new V3(), prev: new V3(), vel: new V3(), yaw: 0, state: 'ground', stam: FEEL.stam, exhausted: false, drainT: 9,
    coyote: 0, buffer: 0, jumping: false, fallTop: 0, wall: new V3(0, 0, 1), wallKind: 'stone', wallMiss: 0, regrab: 0,
    dashT: 0, dashDir: new V3(), mantle: null, landT: 0, groundKind: 'grass', groundT: 0, safe: new V3(), safeT: 0,
    fade: 0, respawn: 0, sprinting: false, events: [], stepPhase: 0, climbPhase: 0, hag: 0, pushT: 0, airT: 0, glideT: 0, turnRate: 0,
    act: null, dodge: null, hurtT: 0, faceYaw: null, inv: false, dead: false,
  };
  const ev = (type, o = {}) => P.events.push(Object.assign({ type }, o));
  const angTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  const turn = (target, rateDeg, dt) => { const d = angTo(P.yaw, target), m = rateDeg * Math.PI / 180 * dt; P.yaw += Math.max(-m, Math.min(m, d)); P.turnRate = d; };

  function drain(n) {
    if (n <= 0) return;
    P.stam = Math.max(0, P.stam - n); P.drainT = 0;
    if (P.stam <= 0 && !P.exhausted) { P.exhausted = true; ev('exhausted'); }
  }
  const canStamina = () => !P.exhausted && P.stam > 0;
  function heightAboveGround() { const g = W.groundAt(P.pos.x, P.pos.z, P.pos.y + 0.1); return g.y <= W.NONE ? 1e9 : P.pos.y - g.y; }

  // ease-out acceleration: 0 to full speed in FEEL.accelT, quick at first (snappy) then settling
  function accelH(tx, tz, k, dt) {
    const dx = tx - P.vel.x, dz = tz - P.vel.z, d = Math.hypot(dx, dz); if (d < 1e-6) return;
    const vmax = Math.max(FEEL.walk, Math.hypot(tx, tz), Math.hypot(P.vel.x, P.vel.z));
    const a = 2 * vmax / FEEL.accelT * Math.sqrt(Math.min(1, Math.max(0.03, d / vmax))) * k;
    const s = Math.min(1, a * dt / d); P.vel.x += dx * s; P.vel.z += dz * s;
  }

  function place(x, z, yaw = 0, y) {
    const g = W.groundAt(x, z, y === undefined ? 1e9 : y + 0.5);
    P.pos.set(x, y === undefined ? g.y : Math.max(g.y, y), z); P.prev.copy(P.pos); P.vel.set(0, 0, 0); P.yaw = yaw;
    P.state = 'ground'; P.mantle = null; P.landT = 0; P.dashT = 0; P.buffer = 0; P.coyote = 0; P.jumping = false; P.fallTop = P.pos.y; P.regrab = 0; P.act = null; P.dodge = null; P.hurtT = 0;
    PH.resolve(P.pos, P.vel); P.safe.copy(P.pos); P.groundT = 1;
  }

  function doJump() {
    P.vel.y = JUMPV; P.state = 'air'; P.jumping = true; P.walkOff = false; P.buffer = 0; P.coyote = 0; P.fallTop = P.pos.y; P.airT = 0;
    ev('jump', { kind: P.groundKind });
  }
  function startClimb(C) {
    P.state = 'climb'; P.climbY0 = P.climbBest = P.pos.y; P.climbBestT = 0; P.wall.set(C.wnx, C.wny, C.wnz).normalize(); P.wallKind = C.wkind; P.wallMiss = 0; P.dashT = 0;
    P.vel.set(0, 0, 0); P.jumping = false; ev('climbStart', { kind: C.wkind });
  }
  function startMantle(tx, ty, tz) {
    const h = ty - P.pos.y;
    P.mantle = { from: P.pos.clone(), to: new V3(tx, ty + 0.02, tz), t: 0, dur: 0.18 + 0.22 * Math.max(0, h) };
    P.state = 'mantle'; P.vel.set(0, 0, 0); ev('mantle', { h });
  }
  // a ledge within FEEL.mantle above the feet, just past the wall, with room to stand?
  // top: at the top of a climb, look further and higher, and take a slightly rounded lip (no jump needed to get over a cliff edge)
  function ledge(nx, nz, maxH = FEEL.mantle, top = false) {
    const l = Math.hypot(nx, nz); if (l < 0.2) return null; nx /= l; nz /= l;
    // top: first pass wants proper footing, second takes a slightly too steep lip; a rounded rim may sit level with the feet already
    for (const slack of top ? [0, 0.12] : [0]) for (const reach of top ? [0.3, 0.45, 0.75, 1.1, 1.5, 2, 2.5] : [0.45, 0.75]) {
      const px = P.pos.x - nx * (PH.R + reach), pz = P.pos.z - nz * (PH.R + reach);
      const g = W.groundAt(px, pz, P.pos.y + maxH);
      if (g.y <= W.NONE || g.ny < W.WALK - slack) continue;
      const h = g.y - P.pos.y; if (h < (top && !slack && P.pos.y - P.climbY0 > 1 ? -0.3 : 0.15) || h > maxH) continue;   // level with the feet only after a real climb
      if (PH.free(px, g.y + 0.05, pz)) return [px, g.y, pz];
    }
    return null;
  }
  // walked off a drop of 3 m or more onto a climbable face: turn and hang on it (climb down, or let go with Dodge / Jump)
  function edgeGrab() {
    if (!canStamina()) return false;
    const vl = Math.hypot(P.vel.x, P.vel.z); if (vl < 0.5) return false;
    const dx = P.vel.x / vl, dz = P.vel.z / vl, x0 = P.pos.x, y0 = P.pos.y, z0 = P.pos.z;
    const g = W.groundAt(x0 + dx * 0.8, z0 + dz * 0.8, y0 + 0.2); if (g.y > W.NONE && g.y > y0 - 2.5) return false;
    for (const down of [1.4, 1.8, 1.0]) for (const back of [0.15, 0, -0.2, -0.45, -0.7, -0.95]) {
      const x = x0 + dx * back, z = z0 + dz * back, y = y0 - down, q = W.query(x, y + PH.SPH[1], z, PH.R + 0.5);
      if (q.wd > PH.R + 0.5 || q.wny >= W.WALK || q.wkind === 'noclimb' || q.wnx * dx + q.wnz * dz < 0.3) continue;
      const n = { wnx: q.wnx, wny: q.wny, wnz: q.wnz, wkind: q.wkind }, k = q.wd - PH.R - 0.03;
      P.pos.set(x - q.wnx * k, y, z - q.wnz * k); if (!PH.free(P.pos.x, P.pos.y, P.pos.z, 0.3)) { P.pos.set(x0, y0, z0); continue; }   // a sloped face sticks out below: allow a little overlap, the climb pushes out
      P.yaw = Math.atan2(-q.wnx, -q.wnz); startClimb(n); P.regrab = 0; ev('edgeGrab'); return true;
    }
    return false;
  }
  // the wall ran out under you just above a lip (a narrow ledge, a ring around a spire): step onto the footing there rather than drop
  function lip(nx, nz) {
    const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    for (const reach of [0.15, 0.3, 0.6, 0.9, 1.2, 1.5]) {
      const px = P.pos.x - nx * (PH.R + reach), pz = P.pos.z - nz * (PH.R + reach), g = W.groundAt(px, pz, P.pos.y + 1);
      if (g.y <= W.NONE || g.ny < W.WALK) continue;
      const h = g.y - P.pos.y; if (h < -1 || h > 1) continue;
      if (PH.free(px, g.y + 0.05, pz)) return [px, g.y, pz];
    }
    return null;
  }
  // lost touch with the wall on a bend (a rounded spire, a bulge): find the face again close by instead of letting go
  function resnap() {
    let q = null;
    for (const o of PH.SPH) { const r = W.query(P.pos.x, P.pos.y + o, P.pos.z, PH.R + 0.4); if (r.wd <= PH.R + 0.4 && r.wny < W.WALK && r.wkind !== 'noclimb' && (!q || r.wd < q.wd)) q = { ...r }; }
    if (!q) {   // the terrain query can miss a sharp inside corner: if the ground straight ahead still rises above you, keep hold of it
      const n = P.wall, nl = Math.hypot(n.x, n.z) || 1;
      for (const d of [0.25, 0.6, 1]) {   // ...or a step-and-shelf at the foot of a higher wall: reach across the shelf to the wall behind it
        const s = W.sample(P.pos.x - n.x / nl * (PH.R + d), P.pos.z - n.z / nl * (PH.R + d), true);
        if (s.h > P.pos.y + 0.3 + d * 0.5 && s.ny < W.WALK && Math.hypot(s.nx, s.nz) > 0.2) { P.wall.set(s.nx, s.ny, s.nz).normalize(); return true; }
      }
      return false;
    }
    const k = Math.max(0, q.wd - PH.R - 0.02); P.pos.x -= q.wnx * k; P.pos.y -= q.wny * k; P.pos.z -= q.wnz * k;
    P.wall.set(q.wnx, q.wny, q.wnz).normalize(); P.wallKind = q.wkind; return true;
  }
  function land(C) {
    const fall = P.fallTop - P.pos.y, heavy = fall > FEEL.heavyFall, speed = -Math.min(0, P.vel.y);
    P.state = heavy ? 'land' : 'ground'; P.landT = heavy ? FEEL.heavyT : 0; P.jumping = false; P.groundT = 0;
    if (heavy) { P.vel.x *= 0.2; P.vel.z *= 0.2; }
    P.vel.y = 0; P.groundKind = C.gkind;
    ev('land', { heavy, fall, speed, kind: C.gkind, from: P.state0 });
  }

  // ---- combat states (combat.js starts them; movement lives here) ----
  const ACTIVE = new Set(['ground', 'land', 'act', 'dodge', 'hurt', 'down']);
  function startAct(sk, face) {
    P.state = 'act'; P.act = { sk, t: 0, face, air: false, landed: -1, done: {} }; P.mantle = null; P.dodge = null; P.jumping = false;
    if (!sk.keepV) { P.vel.x *= 0.6; P.vel.z *= 0.6; }
  }
  function startDodge(dx, dz) {
    const l = Math.hypot(dx, dz); if (l < 0.1) { dx = -Math.sin(P.yaw); dz = -Math.cos(P.yaw); } else { dx /= l; dz /= l; }
    P.state = 'dodge'; P.dodge = { t: 0, x: dx, z: dz, back: l < 0.1 }; P.act = null; drain(FEEL.stDodge);
    if (l >= 0.1) P.yaw = Math.atan2(dx, dz);
    ev('dodge', { back: l < 0.1 });
  }
  function hurt(kx, kz, power, t = 0.32) {
    if (P.state === 'climb' || P.state === 'glide') { P.regrab = 0.5; if (P.state === 'glide') ev('glideClose', { quiet: true }); }
    P.state = 'hurt'; P.hurtT = t; P.act = null; P.dodge = null; P.mantle = null; P.jumping = false;
    P.vel.set(kx * power, power > 4 ? 3.5 : 1.5, kz * power); P.fallTop = P.pos.y;
  }
  const knockDown = t => { hurt(0, 0, 0, t); P.state = 'down'; P.vel.set(0, 0, 0); };
  // shared move for combat states: gravity, collide, and stick to the ground over small dips
  function slide(dt) {
    P.vel.y -= GRAV * dt;
    const C = PH.move(P.pos, P.vel, dt);
    if (!C.ground && P.vel.y <= 0) {
      const g = W.groundAt(P.pos.x, P.pos.z, P.pos.y + 0.05);
      if (g.y > W.NONE && P.pos.y - g.y < 0.3 && g.ny >= W.WALK) { P.pos.y = g.y; PH.resolve(P.pos, P.vel); C.ground = true; C.gkind = g.kind; }
    }
    if (C.ground) { if (P.vel.y < 0) P.vel.y = 0; P.groundKind = C.gkind; P.fallTop = P.pos.y; }
    return C;
  }
  const toAir = () => { P.state = 'air'; P.airT = 0.1; P.coyote = 0; P.jumping = false; P.act = null; P.dodge = null; };

  function step(dt, inp, camYaw) {
    P.prev.copy(P.pos); P.events.length = Math.min(P.events.length, 64); P.state0 = P.state;
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    const mx = fx * inp.ay - fz * inp.ax, mz = fz * inp.ay + fx * inp.ax, mag = Math.min(1, Math.hypot(inp.ax, inp.ay));
    if (inp.jump) P.buffer = FEEL.buffer; else P.buffer = Math.max(0, P.buffer - dt);
    P.regrab = Math.max(0, P.regrab - dt); P.drainT += dt;
    P.hag = heightAboveGround();
    P.sprinting = false;
    let C;

    if (P.respawn > 0) {   // fading out over the clouds, then back to the last safe ground
      P.respawn += dt; P.fade = Math.min(1, P.respawn / 0.5);
      if (P.respawn >= 0.5) { place(P.safe.x, P.safe.z, P.yaw, P.safe.y); P.respawn = -0.5; ev('respawn'); }
    } else if (P.respawn < 0) { P.respawn = Math.min(0, P.respawn + dt); P.fade = -P.respawn / 0.5; }

    switch (P.state) {
      case 'ground': case 'land': {
        const heavy = P.state === 'land';
        if (heavy) { P.landT -= dt; if (P.landT <= 0) P.state = 'ground'; }
        const sprintKey = inp.sprint && mag > 0.1 && !P.exhausted && !heavy;
        const maxV = heavy ? 0 : P.exhausted ? FEEL.tired : sprintKey ? FEEL.sprint : FEEL.walk;
        accelH(mx * maxV, mz * maxV, heavy ? 0.5 : 1, dt);
        const hs = Math.hypot(P.vel.x, P.vel.z);
        if (sprintKey && hs > FEEL.walk * 0.6) { P.sprinting = true; drain(FEEL.stSprint * dt); }
        if (P.faceYaw !== null && !P.sprinting && !heavy) turn(P.faceYaw, FEEL.turn, dt);
        else if (mag > 0.1 && !heavy) turn(Math.atan2(mx, mz), FEEL.turn, dt);
        P.vel.y = -2;
        if (P.buffer > 0 && !heavy) { doJump(); break; }
        const gx0 = P.pos.x, gz0 = P.pos.z;
        C = PH.move(P.pos, P.vel, dt);
        // how far you actually got over the last quarter second (bouncing in an inside corner moves a lot per frame but goes nowhere)
        const NM = P.nm || (P.nm = { x: gx0, z: gz0, t: 0, v: 9 }); NM.t += dt;
        if (NM.t >= 0.25) { NM.v = Math.hypot(P.pos.x - NM.x, P.pos.z - NM.z) / NM.t; NM.x = P.pos.x; NM.z = P.pos.z; NM.t = 0; }
        const moved = Math.min(Math.hypot(P.pos.x - gx0, P.pos.z - gz0) / dt, NM.v);
        if (!C.ground && P.vel.y <= 0) {   // stick to the ground over small dips and down slopes
          const g = W.groundAt(P.pos.x, P.pos.z, P.pos.y + 0.05);
          if (g.y > W.NONE && P.pos.y - g.y < 0.55 && g.ny >= W.WALK) { P.pos.y = g.y; PH.resolve(P.pos, P.vel); C.ground = true; C.gkind = g.kind; }
        }
        P.vel.y = 0;
        if (!C.ground) { P.walkOff = !P.sprinting; P.state = 'air'; P.coyote = FEEL.coyote; P.fallTop = P.pos.y; P.airT = 0; P.jumping = false; break; }
        P.groundKind = C.gkind; P.groundT += dt;
        // footsteps
        const ph0 = P.stepPhase; P.stepPhase += hs * dt / (P.sprinting ? 1.05 : 0.78);
        if (Math.floor(P.stepPhase) !== Math.floor(ph0) && hs > 0.6) ev('step', { kind: P.groundKind, sprint: P.sprinting, speed: hs });
        // walking into a wall: hop up a low ledge, or start climbing
        if (C.wall && !heavy && mag > 0.1 && C.wny < W.WALK) {
          const into = -(mx * C.wnx + mz * C.wnz) / (Math.hypot(C.wnx, C.wnz) || 1) / Math.max(mag, 1e-3), nc = C.wkind === 'noclimb';
          // straight into it, or pressed into a corner (each face at a glancing angle, but you can't move): climb
          if (into > 0.4 || (into > 0.15 && moved < 0.6)) {
            P.pushT += dt;
            // town things allow a low step up (a quick mantle), never a climb
            const l = ledge(C.wnx, C.wnz, nc ? 0.6 : FEEL.mantle);
            if (l) startMantle(...l);
            else if (!nc && P.pushT > 0.06 && canStamina()) startClimb(C);
          } else P.pushT = Math.max(0, P.pushT - dt * 0.5);   // an inside corner alternates faces frame to frame: let the push build up
        } else P.pushT = mag > 0.1 && moved < 0.6 ? Math.max(0, P.pushT - dt * 0.5) : 0;
        break;
      }
      case 'air': {
        P.airT += dt; P.coyote = Math.max(0, P.coyote - dt);
        // just walked off an edge (not a jump, not a sprint): catch the cliff face in the first moment of the fall
        if (P.walkOff && !P.jumping && P.buffer <= 0 && P.airT >= FEEL.grabDelay && P.airT < 0.45 && P.vel.y <= 0 && edgeGrab()) { P.walkOff = false; break; }
        if (P.coyote > 0 && P.buffer > 0) { doJump(); }
        else if (inp.jump && P.hag >= FEEL.glideMinH && canStamina() && P.airT > 0.05) {
          P.state = 'glide'; P.buffer = 0; P.glideT = 0; P.jumping = false; ev('glideOpen'); break;
        }
        if (P.jumping && !inp.jumpHeld && P.vel.y > 0) { P.vel.y *= FEEL.jumpCut; P.jumping = false; }
        if (mag > 0.1) {
          const hs = Math.hypot(P.vel.x, P.vel.z), tv = Math.max(P.exhausted ? FEEL.tired : inp.sprint ? FEEL.sprint : FEEL.walk, Math.min(hs, FEEL.sprint));
          accelH(mx * tv, mz * tv, FEEL.air, dt); turn(Math.atan2(mx, mz), FEEL.turn * 0.6, dt);
        }
        P.vel.y -= GRAV * dt * 0.5;
        C = PH.move(P.pos, P.vel, dt);
        P.vel.y = Math.max(-FEEL.maxFall, P.vel.y - GRAV * dt * 0.5);
        if (P.vel.y <= 0) P.jumping = false;
        P.fallTop = Math.max(P.fallTop, P.pos.y);
        if (C.ground && P.vel.y <= 0.01) { land(C); break; }
        if (C.wall && C.wny < W.WALK && C.wkind !== 'noclimb' && P.regrab <= 0 && canStamina() && mag > 0.1) {
          const into = -(mx * C.wnx + mz * C.wnz) / (Math.hypot(C.wnx, C.wnz) || 1) / mag;
          if (into > 0.3) { const l = ledge(C.wnx, C.wnz); if (l) startMantle(...l); else startClimb(C); }
        }
        break;
      }
      case 'glide': {
        P.glideT += dt;
        if (inp.jump && P.glideT > 0.1) { P.state = 'air'; P.airT = 0.1; P.fallTop = P.pos.y; ev('glideClose'); break; }
        if (mag > 0.1) turn(Math.atan2(mx, mz), FEEL.glideTurn, dt); else P.turnRate *= 0.9;
        const hs = Math.hypot(P.vel.x, P.vel.z), sp = hs + (FEEL.glide - hs) * (1 - Math.exp(-dt * 3.5));
        P.vel.x = Math.sin(P.yaw) * sp; P.vel.z = Math.cos(P.yaw) * sp;
        P.vel.y += (-FEEL.sink - P.vel.y) * (1 - Math.exp(-dt * 5));
        drain(FEEL.stGlide * dt); P.fallTop = P.pos.y;
        C = PH.move(P.pos, P.vel, dt);
        if (P.exhausted) { P.state = 'air'; P.airT = 0.1; ev('glideClose', { tired: true }); break; }
        if (C.ground) { land(C); break; }
        if (C.wall && C.wny < W.WALK && C.wkind !== 'noclimb' && canStamina()) {
          const into = -(Math.sin(P.yaw) * C.wnx + Math.cos(P.yaw) * C.wnz) / (Math.hypot(C.wnx, C.wnz) || 1);
          if (into > 0.4) { ev('glideClose', { quiet: true }); startClimb(C); }
        }
        break;
      }
      case 'climb': {
        const n = P.wall, nl = Math.hypot(n.x, n.z) || 1, nhx = n.x / nl, nhz = n.z / nl;
        const ux0 = -n.x * n.y, uy0 = 1 - n.y * n.y, uz0 = -n.z * n.y, ul = Math.hypot(ux0, uy0, uz0) || 1;
        const ux = ux0 / ul, uy = uy0 / ul, uz = uz0 / ul, rx = nhz, rz = -nhx;   // up along the wall, and the climber's right
        turn(Math.atan2(-nhx, -nhz), 900, dt);
        P.fallTop = P.pos.y;
        if (P.exhausted || P.stam <= 0) { P.state = 'air'; P.airT = 0; P.regrab = 0.5; P.vel.set(nhx * 1.2, 0, nhz * 1.2); ev('letGo', { tired: true }); break; }
        if (inp.drop) { P.state = 'air'; P.airT = 0; P.regrab = 0.4; P.vel.set(nhx * 1.5, 0, nhz * 1.5); ev('drop'); break; }
        if (inp.jump && P.dashT <= 0) {
          const dx = ux * inp.ay + rx * inp.ax, dy = uy * inp.ay, dz = uz * inp.ay + rz * inp.ax, dl = Math.hypot(dx, dy, dz);
          if (dl > 0.1) P.dashDir.set(dx / dl, dy / dl, dz / dl); else P.dashDir.set(ux, uy, uz);
          P.dashT = FEEL.climbJumpT; drain(FEEL.stClimbJump); ev('climbJump');
          if (P.exhausted) { P.dashT = 0; break; }
        }
        let moving = 0;
        if (P.dashT > 0) {
          const s = FEEL.climbJump / FEEL.climbJumpT; P.dashT -= dt;
          P.vel.set(P.dashDir.x * s, P.dashDir.y * s, P.dashDir.z * s); moving = 1; P.climbPhase += s * dt;
        } else {
          const fast = inp.sprint && mag > 0.1, sp = fast ? FEEL.climbSprint : FEEL.climb;
          P.vel.set((ux * inp.ay + rx * inp.ax) * sp, uy * inp.ay * sp, (uz * inp.ay + rz * inp.ax) * sp);
          moving = mag;
          if (mag > 0.1) { drain((fast ? FEEL.stClimbSprint : FEEL.stClimb) * dt * mag); P.climbPhase += sp * mag * dt; }
        }
        P.vel.x -= n.x * 1.5; P.vel.y -= n.y * 1.5; P.vel.z -= n.z * 1.5;   // keep hugging the wall
        const ph0 = P.climbPhase, cy0 = P.pos.y;
        C = PH.move(P.pos, P.vel, dt);
        // climbing down over a bulge that blocks the feet: ease out from the wall a touch so you keep going down
        if (inp.ay < -0.1 && P.dashT <= 0 && cy0 - P.pos.y < 0.004) { P.pos.x += n.x * 0.06; P.pos.z += n.z * 0.06; P.pos.y -= 0.02; }
        if (Math.floor(ph0 / 0.55) !== Math.floor(P.climbPhase / 0.55)) ev('grip', { kind: P.wallKind });
        const goingUp = P.dashT > 0 ? P.dashDir.y > 0.2 : inp.ay > 0.1;
        // top-out: near the rim, pull up onto it on your own (no jump). If the climb stalls going up (a rounded or
        // nearly walkable lip), look higher and further in for footing.
        P.climbStall = goingUp && P.pos.y - cy0 < 0.004 ? (P.climbStall || 0) + dt : 0;
        if (goingUp) { const l = ledge(nhx, nhz, FEEL.mantle + (P.climbStall > 0.15 || n.y > W.WALK - 0.2 ? 1 : 0.5), true); if (l) { startMantle(...l); break; } }
        // no real height gained for a while going up (hovering over an odd lip): stand on the footing right there
        if (!goingUp || P.pos.y > P.climbBest + 0.1) { P.climbBest = P.pos.y; P.climbBestT = 0; } else P.climbBestT += dt;
        if (P.climbBestT > 0.5) { P.climbBestT = 0; const l = lip(nhx, nhz) || lip(-nhx, -nhz); if (l) { startMantle(...l); break; } }
        if (C.wall && C.wny < W.WALK) {
          P.wall.set(C.wnx, C.wny, C.wnz).normalize(); P.wallKind = C.wkind; P.wallMiss = 0;
        } else if (inp.ay > -0.1 && resnap()) { P.wallMiss = 0; }
        else if (++P.wallMiss > 4) {
          // the wall ran out at the top: pull up onto whatever is there instead of falling off
          if (goingUp) { const l = ledge(nhx, nhz, FEEL.mantle + 0.9, true) || lip(nhx, nhz); if (l) { startMantle(...l); break; } }
          if (C.ground) { P.state = 'ground'; P.vel.set(0, 0, 0); ev('land', { heavy: false, fall: 0, speed: 1, kind: C.gkind }); }
          else { P.state = 'air'; P.airT = 0; P.regrab = 0.25; P.vel.set(nhx, 0, nhz); }
          break;
        }
        // climbing down: step off only onto flat ground right under your feet (not the lip you just hung from)
        if (C.ground && inp.ay < -0.1 && P.dashT <= 0) { const g = W.groundAt(P.pos.x, P.pos.z, P.pos.y + 0.3); if (g.y > W.NONE && g.ny >= W.WALK && P.pos.y - g.y < 0.35) { P.state = 'ground'; P.vel.set(0, 0, 0); P.groundKind = C.gkind; } }
        P.moving = moving;
        break;
      }
      case 'act': {   // an attack or skill: turn toward the target in the wind-up, lunge on the strike, settle in the recovery
        const A = P.act, S = A.sk; A.t += dt * (P.aspd || 1);   // attack speed from gear and stats
        if (A.face !== null && A.t < (S.turnT || S.wind + 0.06)) { const d = angTo(P.yaw, A.face); P.yaw += d * (1 - Math.exp(-dt * 24)); P.turnRate = d; }   // eased turn toward the target
        let sp = 0;
        if (S.lunge && A.t >= S.lunge[0] && A.t < S.lunge[1]) { const u = (A.t - S.lunge[0]) / (S.lunge[1] - S.lunge[0]); sp = S.lunge[2] * (1 - u * u) * (1 - u * 0.3); }
        if (sp !== 0) { const k = 1 - Math.exp(-dt * 40); P.vel.x += (Math.sin(P.yaw) * sp - P.vel.x) * k; P.vel.z += (Math.cos(P.yaw) * sp - P.vel.z) * k; }   // ease into the lunge
        else { const k = Math.exp(-dt * 10); P.vel.x *= k; P.vel.z *= k; }
        if (S.rise && !A.rose && A.t >= S.rise[0]) { A.rose = true; A.air = true; P.vel.y = S.rise[1]; }
        if (S.slam && !A.slammed && A.t >= S.slam[0]) { A.slammed = true; P.vel.y = S.slam[1]; }
        if (A.air && !A.slammed) P.vel.y += GRAV * dt * 0.35;   // floaty at the top of the leap
        C = slide(dt);
        if (A.air && C.ground && A.slammed) { A.air = false; A.landed = A.t; ev('actLand', { kind: C.gkind }); }
        if (!A.air && !C.ground && P.vel.y < -3) { toAir(); P.fallTop = P.pos.y; break; }   // lunged off a ledge
        if (A.t >= S.dur && !A.air) { P.state = 'ground'; P.act = null; P.groundT = 0.3; }
        else if (A.t > S.dur + 2) toAir();
        break;
      }
      case 'dodge': {   // a quick roll: fast start, eased stop, untouchable in the middle
        const D = P.dodge; D.t += dt; const u = Math.min(1, D.t / FEEL.dodgeT), sp = FEEL.dodgeV * (1 - u) ** 1.6 + 1.2 * (1 - u);
        P.vel.x = D.x * sp; P.vel.z = D.z * sp;
        C = slide(dt);
        if (!C.ground && P.vel.y < -3) { toAir(); P.fallTop = P.pos.y; break; }
        if (D.t >= FEEL.dodgeT) { P.state = 'ground'; P.dodge = null; P.groundT = 0.3; }
        break;
      }
      case 'hurt': case 'down': {   // knocked back (no control), or lying down after a big fall or a faint
        P.hurtT -= dt; const k = Math.exp(-dt * 5); P.vel.x *= k; P.vel.z *= k;
        C = slide(dt);
        if (P.hurtT <= 0 && !P.dead) { if (C.ground) { P.state = 'ground'; P.groundT = 0; ev('recover'); } else toAir(); }
        break;
      }
      case 'mantle': {
        const M = P.mantle; M.t += dt; const t = Math.min(1, M.t / M.dur);
        const ty = 1 - (1 - Math.min(1, t / 0.7)) ** 3, txz = t < 0.35 ? 0 : (t - 0.35) / 0.65, exz = txz * txz * (3 - 2 * txz);
        P.pos.set(M.from.x + (M.to.x - M.from.x) * exz, M.from.y + (M.to.y - M.from.y) * ty, M.from.z + (M.to.z - M.from.z) * exz);
        if (t >= 1) { P.state = 'ground'; P.mantle = null; P.vel.set(0, 0, 0); P.groundT = 0; P.fallTop = P.pos.y; PH.resolve(P.pos, P.vel); }
        break;
      }
    }

    P.inv = (P.state === 'dodge' && P.dodge.t >= FEEL.dodgeIF[0] && P.dodge.t <= FEEL.dodgeIF[1]) || (P.state === 'act' && !!P.act.sk.inv && P.act.t >= P.act.sk.inv[0] && P.act.t <= P.act.sk.inv[1]) || P.state === 'down';
    // stamina refills on the ground after a short pause; exhaustion lasts until the wheel is full
    const grounded = ACTIVE.has(P.state) && P.state !== 'act';
    if (grounded && P.drainT >= FEEL.stDelay && P.stam < FEEL.stam) {
      P.stam = Math.min(FEEL.stam, P.stam + FEEL.stRefill * dt);
      if (P.stam >= FEEL.stam) { if (P.exhausted) { P.exhausted = false; ev('recovered'); } ev('full'); }
    }
    // remember safe ground (with ground all around) to come back to after a fall into the clouds
    P.safeT += dt;
    if (P.state === 'ground' && P.groundT > 0.3 && P.safeT > 0.25) {
      P.safeT = 0;
      const ok = [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].every(([ox, oz]) => { const g = W.groundAt(P.pos.x + ox, P.pos.z + oz, P.pos.y + 1); return g.y > W.NONE && Math.abs(g.y - P.pos.y) < 1 && g.ny >= W.WALK; });
      if (ok) P.safe.copy(P.pos);
    }
    if (P.pos.y < W.CLOUD_Y + 3 && P.respawn === 0) { P.respawn = 1e-6; ev('fallout'); }
  }

  // ---------------- the Novice: a small rig of joint groups, animated in code ----------------
  const rig = {}; let built = false;
  function build(lite) {
    const rimPatch = m => {   // warm sun-side rim light, stepped like the rest of the cel shading
      m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float rimD = 1.0 - saturate(dot(normalize(vViewPosition), normal));
        float rimM = smoothstep(0.58, 0.66, rimD) * (0.35 + 0.65 * saturate(normal.y * 0.6 + 0.5));
        gl_FragColor.rgb += vec3(1.0, 0.82, 0.58) * rimM * 0.3;`); };
      m.customProgramCacheKey = () => 'rim'; return m;
    };
    const T = (c, extra) => rimPatch(W.toon(c, extra));
    const mats = { skin: T(0xffd9b8), hair: T(0x6b4a3a), leaf: T(0x7fd05f), tunic: T(0x4aa3c9), trim: T(0xfff2d6), belt: T(0x7a4f3a),
      boot: T(0x7a4f3a), cape: T(0xf08a3c, { side: THREE.DoubleSide }), capeIn: T(0xffc27a, { side: THREE.DoubleSide }), bag: T(0xc98d4f), eye: new THREE.MeshBasicMaterial({ color: 0x2c2340 }),
      glint: new THREE.MeshBasicMaterial({ color: 0xffffff }), cheek: new THREE.MeshBasicMaterial({ color: 0xff9f9a, transparent: true, opacity: 0.7 }) };
    const olCache = {};
    const olMat = w => olCache[w] || (olCache[w] = (() => {   // inverted hull pushed out along the normals: an even line on smooth parts
      const m = new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide });
      m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * ' + w + ';'); };
      m.customProgramCacheKey = () => 'ol' + w; return m; })());
    const olFlat = new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide });
    const mesh = (geo, mat, parent, x = 0, y = 0, z = 0, outline = 1.07) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !lite; parent.add(m);
      if (outline) {
        const smooth = /Sphere|Capsule|Cylinder|Lathe/.test(geo.type);
        const o = new THREE.Mesh(geo, smooth ? olMat(Math.max(0.008, (outline - 1) * 0.2).toFixed(3)) : olFlat); if (!smooth) o.scale.setScalar(outline); m.add(o);
      }
      return m;
    };
    const root = new THREE.Group(), squash = new THREE.Group(), body = new THREE.Group();
    root.add(squash); squash.add(body); body.position.y = 0.55;
    // torso + belt + satchel
    const torso = mesh(new THREE.CapsuleGeometry(0.2, 0.18, 8, 16), mats.tunic, body, 0, 0.2, 0);
    torso.scale.set(1, 1, 0.85);
    mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.07, 12), mats.belt, body, 0, 0.06, 0, 0);
    const skirtPts = [[0.2, 0.1], [0.23, 0.02], [0.27, -0.1], [0.285, -0.17], [0.25, -0.2]].map(([x, y]) => new THREE.Vector2(x, y));
    const skirt = mesh(new THREE.LatheGeometry(skirtPts, 16), mats.tunic, body, 0, 0.02, 0, 1.06); skirt.scale.set(1, 1, 0.9);
    const bag = mesh(new THREE.SphereGeometry(0.1, 12, 10), mats.bag, body, -0.2, 0.03, 0.06); bag.scale.set(1, 0.95, 0.6); bag.rotation.y = -0.5;
    const strap = mesh(new THREE.CapsuleGeometry(0.018, 0.46, 3, 6), mats.belt, body, 0.0, 0.22, 0.17, 0); strap.rotation.z = 0.62;
    // head: about a third of the height, with a leaf-shaped tuft
    const head = new THREE.Group(); head.position.y = 0.58; body.add(head);
    mesh(new THREE.SphereGeometry(0.27, 18, 14), mats.skin, head, 0, 0, 0, 1.05);
    const hair = mesh(new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.hair, head, 0, 0.02, -0.025, 0); hair.rotation.x = -0.35;
    const hairBack = mesh(new THREE.SphereGeometry(0.2, 12, 10), mats.hair, head, 0, -0.04, -0.17, 0); hairBack.scale.set(1.15, 1.05, 0.8);
    for (const sd of [-1, 1]) { const lock = mesh(new THREE.SphereGeometry(0.07, 8, 6), mats.hair, head, 0.235 * sd, -0.06, 0.02, 0); lock.scale.set(0.7, 1.5, 0.9); }
    const fringe = mesh(new THREE.SphereGeometry(0.1, 8, 6), mats.hair, head, 0.1, 0.17, 0.17, 0); fringe.scale.set(1.3, 0.6, 0.8);
    const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.14, 0.12, 0, 0.34); leafShape.quadraticCurveTo(-0.14, 0.12, 0, 0);
    const leafG = new THREE.ExtrudeGeometry(leafShape, { depth: 0.03, bevelEnabled: false }); leafG.translate(0, 0, -0.015);
    const tuft = mesh(leafG, mats.leaf, head, 0, 0.26, 0.02, 1.12); tuft.rotation.set(-0.5, 0.3, 0.15);
    const tuft2 = mesh(leafG, mats.leaf, head, 0.04, 0.25, -0.04, 1.12); tuft2.scale.setScalar(0.6); tuft2.rotation.set(-1.1, -0.8, -0.4);
    const eyeG = new THREE.SphereGeometry(0.045, 10, 8);
    for (const s of [-1, 1]) {
      const e = mesh(eyeG, mats.eye, head, 0.1 * s, -0.01, 0.235, 0); e.scale.set(0.8, 1.15, 0.5);
      mesh(new THREE.SphereGeometry(0.014, 6, 4), mats.glint, e, 0.012 * s, 0.022, 0.03, 0);
      const ch = mesh(new THREE.CircleGeometry(0.04, 10), mats.cheek, head, 0.165 * s, -0.08, 0.2, 0); ch.rotation.y = 0.6 * s;
    }
    // arms (pivot at the shoulder), hands
    const arm = s => {
      const g = new THREE.Group(); g.position.set(0.25 * s, 0.33, 0); body.add(g);
      mesh(new THREE.CapsuleGeometry(0.065, 0.16, 4, 8), mats.tunic, g, 0, -0.13, 0);
      mesh(new THREE.SphereGeometry(0.075, 10, 8), mats.skin, g, 0, -0.29, 0);
      return g;
    };
    const legG = new THREE.CapsuleGeometry(0.075, 0.2, 4, 8), bootG = new THREE.SphereGeometry(0.11, 14, 10);
    const leg = s => {
      const g = new THREE.Group(); g.position.set(0.1 * s, 0.02, 0); body.add(g);
      mesh(legG, mats.trim, g, 0, -0.2, 0);
      const b = mesh(bootG, mats.boot, g, 0, -0.45, 0.05, 1.08); b.scale.set(0.95, 0.68, 1.45); g.userData.boot = b;
      return g;
    };
    // cape: two halves hanging from the shoulders; they spread into the glider
    const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.lineTo(0.2, 0.02); wingShape.quadraticCurveTo(0.3, -0.3, 0.26, -0.52); wingShape.lineTo(0.12, -0.46); wingShape.lineTo(0, -0.54); wingShape.lineTo(0, 0);
    const wingG = (() => {   // a tessellated cape half with a scalloped hem and soft folds
      const cols = 6, rows = 9, P = [], I = [], sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
        const u = c / cols, v = r / rows, edge = 0.2 + 0.07 * Math.sin(v * Math.PI * 0.5), hem = 0.54 - 0.1 * sm(0, 0.5, u) + 0.08 * sm(0.5, 1, u) - 0.03 * Math.sin(u * 12) * v;
        P.push(u * edge, (1 - v) * 0.02 * u - v * hem, Math.sin(u * 9 + v * 2.2) * 0.022 * v);
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * (cols + 1) + c; I.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    })();
    const capeRoot = new THREE.Group(); capeRoot.position.set(0, 0.4, -0.17); body.add(capeRoot);
    const wing = s => {
      const g = new THREE.Group(); capeRoot.add(g);
      const m = mesh(wingG, mats.cape, g, 0, 0, 0, 0); m.scale.x = s;
      const back = mesh(wingG, mats.capeIn, g, 0, 0, 0.006, 0); back.scale.x = s;
      return g;
    };
    // the Novice's training sword, in the right hand: a wrist group tilts it, base/tip markers feed the slash ribbon
    const armR = arm(-1); armR.rotation.order = 'YXZ';
    const wrist = new THREE.Group(); wrist.position.set(0, -0.29, 0); wrist.rotation.x = -0.6; armR.add(wrist);
    const steel = T(0xdfe8f2), wood = T(0x8a5a3c), brass = T(0xf2c14e);
    const gripM = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), wood, wrist, 0, 0.0, 0);
    const guardM = mesh(new THREE.BoxGeometry(0.2, 0.04, 0.06), brass, wrist, 0, -0.08, 0, 1.15);
    const bladeG = new THREE.CylinderGeometry(0.018, 0.04, 0.5, 4, 1); bladeG.rotateY(Math.PI / 4); bladeG.scale(1.6, 1, 0.45);
    const bladeM = mesh(bladeG, steel, wrist, 0, -0.35, 0, 1.12);
    const tipM = mesh(new THREE.ConeGeometry(0.046, 0.08, 4).rotateY(Math.PI / 4).rotateX(Math.PI).scale(1.6, 1, 0.45), steel, wrist, 0, -0.64, 0, 1.12);
    const sBase = new THREE.Object3D(), sTip = new THREE.Object3D(); sBase.position.y = -0.14; sTip.position.y = -0.66; wrist.add(sBase, sTip);
    const wL = wing(1), wR = wing(-1), tips = [wL, wR].map((g, i) => { const t = new THREE.Object3D(); t.position.set(0.27 * (i ? -1 : 1), -0.5, 0); g.add(t); return t; });
    Object.assign(rig, { tuft, tuft2, fringe, hairBack, skirt, tips, root, squash, body, torso, head, armL: arm(1), armR, wrist, sBase, sTip, legL: leg(1), legR: leg(-1), capeRoot, wingL: wL, wingR: wR,
      w: { run: 0, air: 0, climb: 0, glide: 0, crouch: 0, sprint: 0, act: 0, roll: 0, hurt: 0, down: 0 }, pose: {}, sq: 1, sqv: 0, t: 0, bank: 0,
      cs: { x: 0, v: 0 }, cz: { x: 0, v: 0 }, hx: { x: 0, v: 0 }, hz: { x: 0, v: 0 }, wo: { x: 0, v: 0 }, lk: { x: 0, v: 0 }, jk: { x: 0, v: 0 }, pv: new V3(), yaw: undefined, wl: 0, lastPos: new V3() });
    // shield (shown when one is equipped): a round shell plate on the left forearm
    const shield = new THREE.Group(); shield.position.set(0.085, -0.2, 0.02); shield.rotation.set(0, Math.PI / 2, 0); rig.armL.add(shield); shield.visible = false;
    const shM = T(0x9a8a7a), shRim = T(0xf2c14e);
    mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 16).rotateX(Math.PI / 2), shM, shield, 0, 0, 0, 1.1);
    mesh(new THREE.TorusGeometry(0.16, 0.02, 6, 18), shRim, shield, 0, 0, 0.02, 0);
    mesh(new THREE.SphereGeometry(0.05, 8, 6), shRim, shield, 0, 0, 0.03, 1.1);
    Object.assign(rig, { shield, steel, shM, shRim, brass, bladeM, tipM, mats, swordParts: [gripM, guardM, bladeM, tipM] }); rig.w.sit = 0;
    if (window.GEAR) GEAR.init(rig, { mesh, T, THREE, lite });   // gear.js: models for what is equipped
    built = true;
    return root;
  }

  const ease = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
  function onEventForRig(e) {
    if (e.type === 'jump') { rig.sq = 0.78; rig.sqv = 6; rig.jk.x = 1; rig.jk.v = 0; }
    if (e.type === 'land') { const k = Math.min(1, (e.speed || 0) / 16); rig.sq = 1 - 0.15 - 0.2 * k - (e.heavy ? 0.12 : 0); rig.sqv = 0; rig.lk.x = 0.3 + 0.7 * k; rig.lk.v = 0; }
    if (e.type === 'glideOpen') { rig.sq = 1.12; rig.sqv = -2; }
    if (e.type === 'climbJump') { rig.sq = 1.15; }
    if (e.type === 'mantle') { rig.sq = 0.85; }
  }
  const spr = (s, target, k, c, dt) => { s.v += ((target - s.x) * k - s.v * c) * dt; s.x += s.v * dt; };
  const sst = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  function animate(dt, renderPos) {
    if (!built) return;
    const R = rig, w = R.w, st = P.state; R.t += dt;
    const sdt = Math.min(dt, 0.05);
    const hs = Math.hypot(P.vel.x, P.vel.z), onGround = st === 'ground' || st === 'land';
    // blended state weights (every transition eases; none snaps)
    w.run = ease(w.run, onGround ? Math.min(1, hs / FEEL.walk) : 0, 12, dt);
    w.sprint = ease(w.sprint, P.sprinting ? 1 : 0, 6, dt);
    w.air = ease(w.air, st === 'air' ? 1 : 0, 10, dt);
    w.climb = ease(w.climb, st === 'climb' || st === 'mantle' ? 1 : 0, 12, dt);
    w.glide = ease(w.glide, st === 'glide' ? 1 : 0, 9, dt);
    w.tired = ease(w.tired || 0, P.exhausted ? 1 : 0, 4, dt);
    w.crouch = ease(w.crouch, st === 'land' ? 1 : st === 'mantle' ? 0.4 : 0, st === 'land' ? 30 : 8, dt);
    w.rise = ease(w.rise || 0, st === 'air' && P.vel.y > 0.5 ? 1 : 0, 14, dt);   // arms up while rising, spread while falling
    // combat poses crossfade in fast and out a little slower; the last sampled pose holds while it fades
    w.act = ease(w.act, st === 'act' ? 1 : 0, st === 'act' ? 32 : 9, dt);
    w.roll = st === 'dodge' ? 1 : ease(w.roll, 0, 18, dt);
    w.hurt = ease(w.hurt, st === 'hurt' ? 1 : 0, st === 'hurt' ? 30 : 8, dt);
    w.down = ease(w.down, st === 'down' ? 1 : 0, st === 'down' ? 14 : 5, dt);
    if (st === 'act' && P.act) samplePose(P.act.sk.keys, P.act.t, R.pose);
    const K = R.pose, wa = w.act, nc = 1 - Math.max(wa, w.roll * 0.8);
    // squash and stretch spring (stretch while rising)
    const target = st === 'air' ? 1 + Math.max(-0.06, Math.min(0.1, P.vel.y * 0.014)) : 1;
    R.sqv += ((target - R.sq) * 260 - R.sqv * 16) * sdt; R.sq += R.sqv * sdt;
    const sq = Math.max(0.6, Math.min(1.3, R.sq));
    R.squash.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    // render yaw is eased: corners and climbing turns never pop
    if (R.yaw === undefined || R.lastPos.distanceToSquared(renderPos) > 9) R.yaw = P.yaw; else R.yaw += angTo(R.yaw, P.yaw) * (1 - Math.exp(-dt * (w.climb > 0.5 ? 14 : 28)));
    R.lastPos.copy(renderPos);
    R.root.position.copy(renderPos); R.root.rotation.y = R.yaw + (K.spin || 0) * wa;
    // local acceleration drives the secondary motion (cape, hair)
    const ax = dt > 0 ? Math.max(-40, Math.min(40, (P.vel.x - R.pv.x) / Math.max(dt, 1 / 120))) : 0, az = dt > 0 ? Math.max(-40, Math.min(40, (P.vel.z - R.pv.z) / Math.max(dt, 1 / 120))) : 0, ay = dt > 0 ? Math.max(-40, Math.min(40, (P.vel.y - R.pv.y) / Math.max(dt, 1 / 120))) : 0;
    R.pv.copy(P.vel);
    const sy = Math.sin(R.yaw), cy = Math.cos(R.yaw), aF = ax * sy + az * cy, aS = ax * cy - az * sy, vF = P.vel.x * sy + P.vel.z * cy;
    const run = w.run * (1 - w.climb) * (1 - wa), ph = P.stepPhase * Math.PI; R.br = (R.br || 0) + dt * (2.3 + w.tired * 5); const breathe = Math.sin(R.br);
    const swing = Math.sin(ph) * (0.7 + 0.35 * w.sprint) * run;
    spr(R.lk, 0, 120, 11, sdt); spr(R.jk, 0, 90, 9, sdt);
    const mU = st === 'mantle' && P.mantle ? Math.min(1, P.mantle.t / P.mantle.dur) : 0;
    // body: bob, lean, glide pitch, bank
    R.bank = ease(R.bank, st === 'glide' ? Math.max(-0.6, Math.min(0.6, P.turnRate * 1.2)) : 0, 5, dt);
    R.wl = ease(R.wl, st === 'climb' ? Math.asin(Math.max(-0.9, Math.min(0.9, P.wall.y))) : 0, 10, dt);   // lean with the wall's slope
    R.body.position.y = 0.55 + Math.abs(Math.cos(ph)) * 0.06 * run - w.crouch * 0.22 + w.glide * 0.35 - R.lk.x * 0.13 - R.jk.x * 0.05;
    R.body.rotation.x = (0.08 + 0.18 * w.sprint) * run + w.glide * 1.25 + w.crouch * 0.35 - w.climb * 0.1 + w.tired * 0.22 * (1 - w.climb) * (1 - w.glide)
      + R.lk.x * 0.22 + w.climb * R.wl * 0.9 + Math.sin(mU * Math.PI) * 0.35 + Math.max(-0.12, Math.min(0.12, -aF * 0.004)) * run;
    R.body.rotation.z = -R.bank + Math.max(-0.08, Math.min(0.08, aS * 0.003)) * (1 - w.glide) * (1 - w.climb);
    R.body.position.z = w.climb * 0.05;
    R.torso.scale.y = 1 + breathe * (0.02 + w.tired * 0.04) * (1 - run * 0.5);
    R.head.rotation.x = -R.body.rotation.x * 0.5 + breathe * (0.02 + w.tired * 0.05) - w.glide * 0.2 + w.tired * 0.3 * (1 - w.climb);
    R.head.rotation.y = Math.sin(R.t * 0.6) * 0.12 * (1 - run) * (1 - w.climb) * (1 - w.glide);
    // climbing: hand over hand, legs pushing; the mantle reaches up, then presses down to push off the ledge
    const cp = P.climbPhase / 0.55 * Math.PI, cl = w.climb;
    const climbArm = s => st === 'mantle' ? -2.5 + 2.1 * sst((mU - 0.35) / 0.5) : -2.5 + Math.sin(cp + (s > 0 ? 0 : Math.PI)) * 0.55;
    for (const [arm, s] of [[R.armL, 1], [R.armR, -1]]) {
      const runA = swing * s * 1.1, idleA = Math.sin(R.t * 2.3 + s) * 0.05;
      arm.rotation.x = (runA + idleA) * (1 - cl) * (1 - w.glide) + climbArm(s) * cl - (w.air * 0.5 + w.rise * 0.8 + R.jk.x * 0.7) * (1 - w.glide) * (1 - cl) + w.glide * 0.2;
      arm.rotation.z = s * (0.12 + w.air * (0.5 + 0.4 * (1 - w.rise)) * (1 - cl) + w.glide * 1.15 + w.crouch * 0.4 + R.lk.x * 0.35) * (1 - cl * 0.6);
    }
    // legs: swing, lift on the forward stroke, boots stay flatter on the ground (foot IK-lite)
    for (const [leg, s] of [[R.legL, 1], [R.legR, -1]]) {
      const climbL = (st === 'mantle' ? 0.7 * (1 - mU) - 0.35 : Math.sin(cp + (s > 0 ? Math.PI : 0)) * 0.5 - 0.35);
      const lift = Math.max(0, Math.cos(ph) * s) * (0.05 + 0.04 * w.sprint) * run;
      leg.position.y = 0.02 + lift;
      leg.rotation.x = -swing * s * (1 - cl) + climbL * cl + w.air * (s > 0 ? -0.7 : 0.25) * (1 - w.glide) * (0.6 + 0.4 * w.rise) + w.glide * 0.15 - w.crouch * 0.9 - R.lk.x * 0.5 - R.jk.x * 0.4 * s;
      leg.rotation.z = s * 0.05 * w.glide;
      leg.userData.boot.rotation.x = swing * s * 0.75 * (1 - cl) + R.lk.x * 0.4 + w.air * 0.25;
    }
    // cape and hair: spring-driven secondary motion that overshoots on starts, stops and turns
    const flap = Math.sin(R.t * (st === 'glide' ? 16 : 5)) * (st === 'glide' ? 0.04 : 0.08);
    spr(R.cs, 0.15 + run * (0.35 + 0.4 * w.sprint) + w.air * 0.8 - w.glide * 0.15 - aF * 0.012 - ay * 0.006 * (1 - w.glide), 70, 7, sdt);
    spr(R.cz, -aS * 0.01, 60, 6, sdt);
    R.capeRoot.rotation.x = R.cs.x + flap * (1 - w.glide); R.capeRoot.rotation.z = R.cz.x * (1 - w.glide);
    R.wo.v += (((st === 'glide' ? 1 : 0) - R.wo.x) * 150 - R.wo.v * 11) * sdt; R.wo.x += R.wo.v * sdt;   // wings open with a little overshoot, close with a settle
    const wo = Math.max(-0.05, R.wo.x);
    for (const [wg, s] of [[R.wingL, 1], [R.wingR, -1]]) {
      wg.rotation.z = s * (0.05 + wo * 1.35) + flap * w.glide * s - R.cz.x * 0.2 * (1 - w.glide);
      wg.rotation.y = -s * wo * 0.15 - R.bank * s * 0.18 * w.glide;
      wg.rotation.x = -wo * 0.25 - R.bank * s * 0.25 * w.glide + Math.sin(R.t * 3 + s) * 0.03 * w.glide;
      wg.scale.set((1 + wo * 2.6) * (1 + R.bank * s * 0.12 * w.glide), 1 + wo * 0.45, 1);
    }
    spr(R.hx, -aF * 0.02 - ay * 0.01 - run * 0.25 - w.glide * 0.5, 120, 9, sdt); spr(R.hz, -aS * 0.02, 120, 9, sdt);
    const hf = Math.sin(R.t * 3.1) * 0.06;
    R.tuft.rotation.set(-0.5 + R.hx.x + hf, 0.3, 0.15 + R.hz.x); R.tuft2.rotation.set(-1.1 + R.hx.x * 1.4 - hf, -0.8, -0.4 + R.hz.x * 1.4);
    R.hairBack.rotation.x = R.hx.x * 0.7; R.hairBack.rotation.z = R.hz.x * 0.5; R.skirt.rotation.x = R.hx.x * 0.25; R.skirt.rotation.z = R.hz.x * 0.25;
    R.fringe.rotation.z = R.hz.x * 0.5; R.fringe.rotation.x = R.hx.x * 0.4;
    // ---- combat overlay: attack poses, the dodge roll, flinch and lying down ----
    const L = (a, b, k) => a + (b - a) * k;
    R.body.rotation.y = (K.tw || 0) * wa;
    R.body.rotation.x += (K.ln || 0) * wa - w.hurt * 0.45;
    R.body.position.y -= (K.cr || 0) * 0.22 * wa;
    R.head.rotation.x += w.hurt * 0.35;
    const aR = R.armR, aL = R.armL;
    aR.rotation.y = (K.ay || 0) * wa;
    aR.rotation.x = L(aR.rotation.x, K.ap === undefined ? -0.3 : K.ap, wa) - w.hurt * 0.6;
    aR.rotation.z = L(aR.rotation.z, K.az || 0, wa) - w.hurt * 0.7;
    R.wrist.rotation.x = L(-0.6 + 0.5 * w.climb + 0.6 * w.glide, K.wr === undefined ? -0.6 : K.wr, wa);
    aL.rotation.x = L(aL.rotation.x, K.la === undefined ? -0.5 : K.la, wa) - w.hurt * 0.6;
    aL.rotation.z = L(aL.rotation.z, 0.5, wa) + w.hurt * 0.7;
    R.legL.rotation.x = L(R.legL.rotation.x, -0.5 - (K.cr || 0) * 0.5, wa); R.legR.rotation.x = L(R.legR.rotation.x, 0.35 - (K.cr || 0) * 0.3, wa);
    if (w.roll > 0.01) {   // a tucked forward roll (or a back roll when there is no direction)
      const u = P.dodge ? Math.min(1, P.dodge.t / FEEL.dodgeT) : 1, a = sst(u) * Math.PI * 2 * (P.dodge && P.dodge.back ? -1 : 1), k = w.roll;
      R.body.rotation.x = L(R.body.rotation.x, a, k); R.body.position.y = L(R.body.position.y, 0.42, k * Math.sin(u * Math.PI));
      for (const [lg, s] of [[R.legL, 1], [R.legR, -1]]) lg.rotation.x = L(lg.rotation.x, -1.6, k);
      for (const am of [aL, aR]) { am.rotation.x = L(am.rotation.x, -1.2, k); am.rotation.z *= 1 - k * 0.7; }
    }
    if (w.down > 0.01) { R.body.rotation.x = L(R.body.rotation.x, -1.45, w.down); R.body.position.y = L(R.body.position.y, 0.26, w.down); aL.rotation.z = L(aL.rotation.z, 1.3, w.down); aR.rotation.z = L(aR.rotation.z, -1.3, w.down); }
    // sitting to rest: drop down, legs out, hands on the knees
    w.sit = ease(w.sit, P.sit ? 1 : 0, P.sit ? 7 : 12, dt);
    if (w.sit > 0.01) {
      const k = w.sit; R.body.position.y = L(R.body.position.y, 0.2, k); R.body.rotation.x = L(R.body.rotation.x, -0.12 + breathe * 0.02, k);
      for (const lg of [R.legL, R.legR]) { lg.rotation.x = L(lg.rotation.x, -1.45, k); lg.userData.boot.rotation.x = L(lg.userData.boot.rotation.x, 0.4, k); }
      for (const [am, s] of [[aL, 1], [aR, -1]]) { am.rotation.x = L(am.rotation.x, -0.9, k); am.rotation.z = L(am.rotation.z, 0.25 * s, k); }
      R.head.rotation.x = L(R.head.rotation.x, 0.1 + Math.sin(R.t * 0.8) * 0.05, k);
    }
  }
  // gear visuals: blade colour per weapon, shield on the left arm
  function setGear() { if (built && window.GEAR) GEAR.show(rig, LOOT.eqIds()); }
  // keyframes: [[t, { ay, ap, az, wr, tw, ln, cr, la, spin }], ...]; smoothstep between keys, missing values carry over
  // smooth curves through the keys (Catmull-Rom style tangents), so a swing keeps its speed through a key instead of stopping there
  const resolved = new WeakMap();
  function resolve(keys) {
    let r = resolved.get(keys); if (r) return r;
    const cur = {}; r = keys.map(([t, v]) => { Object.assign(cur, v); return [t, { ...cur }]; });
    for (const [, v] of r) for (const k in cur) if (v[k] === undefined) v[k] = r.find(q => q[1][k] !== undefined)[1][k];
    resolved.set(keys, r); return r;
  }
  function samplePose(keys, t, out) {
    const r = resolve(keys), n = r.length;
    if (t <= r[0][0]) { Object.assign(out, r[0][1]); return out; }
    if (t >= r[n - 1][0]) { Object.assign(out, r[n - 1][1]); return out; }
    let i = 0; while (i < n - 2 && t >= r[i + 1][0]) i++;
    const [t0, a] = r[i], [t1, b] = r[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
    const pa = r[i - 1], pb = r[i + 2];
    for (const k in b) {
      const ma = pa ? (b[k] - pa[1][k]) / (t1 - pa[0]) * h : 0, mb = pb ? (pb[1][k] - a[k]) / (pb[0] - t0) * h : 0;
      out[k] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * mb;
    }
    return out;
  }

  return { P, FEEL, GRAV, JUMPV, step, place, build, animate, onEventForRig, rig, heightAboveGround, drain, startAct, startDodge, hurt, knockDown, angTo, setGear, lip, ledge };
})();
