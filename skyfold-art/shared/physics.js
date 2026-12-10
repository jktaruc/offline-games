// Shared (from Skyfold): physics: the player is a capsule made of three stacked spheres, pushed out of the world (terrain + colliders).
// Contract: needs a global WORLD with query(x,y,z,r), groundAt, hAt (see skyfold/world.js). Third-person controller games reuse it as is.
// Walkable contacts (up to 55°) push straight up so the player never slides on slopes; steeper ones are walls.
window.PHYS = (() => {
  const W = WORLD, R = 0.35, SPH = [R, 0.85, 1.3];   // sphere centres above the feet: the capsule spans 0 to 1.65 m
  const C = { ground: false, gkind: 'grass', wall: false, wnx: 0, wny: 0, wnz: 1, wkind: 'stone', wd: 1e9, ceil: false };
  function resolve(p, v) {
    C.ground = false; C.ceil = false;
    for (let it = 0; it < 4; it++) {
      let moved = false;
      for (let s = 0; s < SPH.length; s++) {
        const q = W.query(p.x, p.y + SPH[s], p.z, R);
        if (s === 0 && q.gd < R + 0.03) { C.ground = true; C.gkind = q.gkind; }
        if (q.wd < R + 0.06 && q.wd < C.wd) { C.wd = q.wd; C.wall = true; C.wnx = q.wnx; C.wny = q.wny; C.wnz = q.wnz; C.wkind = q.wkind; }
        if (q.d >= R) continue;
        const pen = R - q.d;
        if (q.ny >= W.WALK) { p.y += Math.min(pen / q.ny, 0.6); if (v.y < 0) v.y = 0; if (s === 0) { C.ground = true; C.gkind = q.kind; } }
        else {
          p.x += q.nx * pen; p.y += q.ny * pen; p.z += q.nz * pen;
          const vn = v.x * q.nx + v.y * q.ny + v.z * q.nz;
          if (vn < 0) { v.x -= q.nx * vn; v.y -= q.ny * vn; v.z -= q.nz * vn; }
          if (q.ny < -0.4) C.ceil = true;
        }
        moved = true;
      }
      if (!moved) break;
    }
  }
  // move by v*dt in sub-steps short enough that nothing tunnels; contact flags describe the whole move
  function move(p, v, dt) {
    C.wall = false; C.wd = 1e9;
    const n = Math.max(1, Math.ceil(Math.hypot(v.x, v.y, v.z) * dt / 0.2));
    for (let k = 0; k < n; k++) { p.x += v.x * dt / n; p.y += v.y * dt / n; p.z += v.z * dt / n; resolve(p, v); }
    return C;
  }
  // is a capsule at p free of the world (with a little margin)?
  const free = (x, y, z, m = 0.02) => SPH.every(o => W.dist(x, y + o, z, R) > R - m);
  return { R, SPH, C, resolve, move, free };
})();
