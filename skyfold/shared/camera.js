// Shared (from Skyfold): orbit camera: 5 m behind and 1.6 m up, pitch -60°..+70°, sphere cast so walls never get between it and the player.
// Contract: needs a global WORLD with query(x,y,z,r), groundAt, hAt (see skyfold/world.js). Third-person controller games reuse it as is.
window.CAMERA = (() => {
  const W = WORLD, D2R = Math.PI / 180;
  const C = { yaw: Math.PI / 2, pitch: 14 * D2R, want: 5, dist: 5, cur: 5, fov: 60, tgt: new THREE.Vector3(), pos: new THREE.Vector3(),
    shake: 0, dip: 0, dipV: 0, R: 0.25, HEIGHT: 1.6, PMIN: -60 * D2R, PMAX: 70 * D2R, hit: 99, cam: null, tGlide: 0, la: new THREE.Vector3(), roll: 0, fovK: 0, gy: 0 };
  const clampP = () => { C.pitch = Math.max(C.PMIN, Math.min(C.PMAX, C.pitch)); };
  C.look = (dyaw, dpitch) => { C.yaw += dyaw; C.pitch += dpitch; clampP(); };
  C.zoom = n => { C.want = Math.max(3, Math.min(8, C.want + n * 0.5)); };
  C.set = (yaw, pitch, dist) => { C.yaw = yaw; if (pitch !== undefined) C.pitch = pitch; if (dist !== undefined) C.want = C.dist = C.cur = dist; clampP(); };
  C.kick = (shake, dip = 0) => { C.shake = Math.max(C.shake, shake); C.dipV -= dip; };
  C.pulse = n => { C.fovK = Math.max(C.fovK, n); };   // a brief FOV punch (glider opens, big jumps)

  // march a sphere from the player's head toward the wanted camera spot; returns the free distance
  function cast(ox, oy, oz, dx, dy, dz, maxD) {
    let t = 0.2;
    while (t < maxD) {
      const d = W.dist(ox + dx * t, oy + dy * t, oz + dz * t, C.R);
      if (d < C.R) return Math.max(0.2, t - (C.R - d) - 0.05);
      t += Math.min(0.5, Math.max(0.08, d - C.R));
    }
    const d = W.dist(ox + dx * maxD, oy + dy * maxD, oz + dz * maxD, C.R);
    return d < C.R ? Math.max(0.2, maxD - (C.R - d) - 0.05) : maxD;
  }
  C.cast = cast;

  function update(dt, P, renderPos, snap) {
    const p = renderPos, hy = C.HEIGHT - (P.state === 'land' ? 0.25 : 0);
    if (snap) C.tgt.set(p.x, p.y + hy, p.z);
    else {
      // damped follow: a little softer on the ground (steps and ledges do not jitter), tighter in the air
      const air = P.state === 'air' || P.state === 'glide', kx = 1 - Math.exp(-dt * (air ? 16 : 18)), ky = 1 - Math.exp(-dt * (P.state === 'climb' || P.state === 'mantle' ? 5 : air ? 9 : 7));
      C.tgt.x += (p.x - C.tgt.x) * kx; C.tgt.z += (p.z - C.tgt.z) * kx; C.tgt.y += (p.y + hy - C.tgt.y) * ky;
      if (Math.abs(p.y + hy - C.tgt.y) > 4) C.tgt.y = p.y + hy;   // respawn teleport
    }
    // heavy-landing dip (a spring) and impact shake
    C.dipV += (-C.dip * 120 - C.dipV * 14) * dt; C.dip += C.dipV * dt;
    C.shake *= Math.exp(-dt * 9);
    C.dist += (C.want - C.dist) * (1 - Math.exp(-dt * 10));
    // lock-on: swing around behind the player to frame the target, and look a little toward it
    let lx = 0, lz = 0;
    C.lk = (C.lk || 0) + ((C.lockOn ? 1 : 0) - (C.lk || 0)) * (1 - Math.exp(-dt * 6));
    if (C.lockOn) {
      const ex = C.lockOn.x - C.tgt.x, ez = C.lockOn.z - C.tgt.z, el = Math.hypot(ex, ez);
      if (el > 0.8) { let d = (Math.atan2(ex, ez) - C.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; C.yaw += d * (1 - Math.exp(-dt * 5)); }
      const close = Math.max(0, Math.min(1, (5.5 - el) / 4)); C.lkc = (C.lkc || 0) + (close - (C.lkc || 0)) * (1 - Math.exp(-dt * 4));   // a near target: look down a bit more and step further aside, so the player doesn't hide it
      C.pitch += (0.24 + 0.14 * C.lkc - C.pitch) * (1 - Math.exp(-dt * 2.5)); const k = Math.min(2.5, el * 0.35) / (el || 1); C.lkx = ex * k; C.lkz = ez * k;
    }
    lx = (C.lkx || 0) * C.lk; lz = (C.lkz || 0) * C.lk;
    const cp = Math.cos(C.pitch), dx = -Math.sin(C.yaw) * cp, dy = Math.sin(C.pitch), dz = -Math.cos(C.yaw) * cp;
    const ty = C.tgt.y + C.dip;
    C.hit = cast(C.tgt.x, ty, C.tgt.z, dx, dy, dz, C.dist);
    if (snap || C.hit < C.cur) C.cur = C.hit;   // pull in at once, ease back out over about 0.25 s
    else C.cur += (C.hit - C.cur) * (1 - Math.exp(-dt / 0.06));
    C.pos.set(C.tgt.x + dx * C.cur, ty + dy * C.cur, C.tgt.z + dz * C.cur);
    const sh = (0.85 + 0.55 * (C.lkc || 0)) * C.lk, shx = -Math.cos(C.yaw) * sh, shz = Math.sin(C.yaw) * sh; C.pos.x += shx; C.pos.z += shz;   // over the shoulder while locked on
    const wide = P.sprinting || P.state === 'glide';
    C.fovK *= Math.exp(-dt * 5);
    C.fov += ((wide ? 68 : 60) - C.fov) * (snap ? 1 : 1 - Math.exp(-dt * 3));
    // look-ahead: the view leans toward where the player is heading; the sphere cast above still starts at the player
    const sp = Math.hypot(P.vel.x, P.vel.z), lk = Math.min(1.4, sp * 0.14) * (P.state === 'climb' ? 0.3 : 1);
    C.la.x += (P.vel.x / (sp || 1) * lk - C.la.x) * (snap ? 1 : 1 - Math.exp(-dt * 2.5)); C.la.z += (P.vel.z / (sp || 1) * lk - C.la.z) * (snap ? 1 : 1 - Math.exp(-dt * 2.5));
    C.roll += ((P.state === 'glide' ? Math.max(-0.1, Math.min(0.1, -P.turnRate * 0.12)) : 0) - C.roll) * (snap ? 1 : 1 - Math.exp(-dt * 3));
    if (C.cam) {
      const s = C.shake, j = () => (Math.random() - 0.5) * s;
      C.cam.position.set(C.pos.x + j(), C.pos.y + j(), C.pos.z + j());
      C.cam.lookAt(C.tgt.x + C.la.x + lx + shx, ty, C.tgt.z + C.la.z + lz + shz);
      if (Math.abs(C.roll) > 1e-4) C.cam.rotateZ(C.roll);
      const asp = C.cam.aspect || 1.78, fv = Math.min(100, (C.fov + C.fovK) * (1 + Math.max(0, 1.4 - asp) * 0.5));   // taller view on portrait screens
      if (Math.abs(C.cam.fov - fv) > 0.01) { C.cam.fov = fv; C.cam.updateProjectionMatrix(); }
    }
  }
  C.update = update;
  return C;
})();
