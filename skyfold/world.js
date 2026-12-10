// Skyfold test island: one heightfield (main island + islet) plus tower/rock/tree colliders.
// Physics, camera and rendering all read the same data: hAt (terrain), query (sphere contact), groundAt (support below).
window.WORLD = (() => {
  const CELL = 1, X0 = -72, Z0 = -72, NX = 233, NZ = 145, NONE = -1000;
  const WALK = Math.cos(55 * Math.PI / 180);   // steeper than 55° = wall (climbable)
  const CLOUD_Y = -22, FALL_Y = -26;
  const ISLANDS = [
    { cx: 0, cz: 0, r: 58, wob: [[3, 3.5, 0.3], [5, 2.2, 1.7], [8, 1.2, 0.4], [13, 0.6, 2.0]], depth: 46 },
    { cx: 125, cz: 0, r: 23, wob: [[2, 1.6, 1.1], [5, 1.1, 2.3], [9, 0.5, 0.2]], depth: 26 },
  ];
  const TOWER = { x: 35, z: 0, r1: 5, h1: 12, r2: 4, h2: 22 };
  const MESA = { x: -22, z: -20, r: 11, h: 13, w: 4.2 };
  const SPIRE = { x: -30, z: 27, r1: 9, r2: 4.5, h: 11, w: 2.3 };
  const HILL = { x: 14, z: 34, h: 6, r: 10.4 };
  const SPAWN = { x: 14, z: 8, yaw: Math.PI / 2 };

  const sstep = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const face = (r, rIn, w) => { const t = (rIn + w - r) / w; return t <= 0 ? 0 : t >= 1 ? 1 : 0.55 * t + 0.45 * sstep(t); };
  const bump = (dx, dz, r) => sstep(1 - Math.hypot(dx, dz) / r);
  const islR = (I, a) => I.r + I.wob.reduce((s, [k, amp, ph]) => s + amp * Math.sin(k * a + ph), 0);
  function islandF(x, z) {   // f < 1 inside an island (f = distance / rim radius)
    let best = { f: 9, I: null };
    for (const I of ISLANDS) { const dx = x - I.cx, dz = z - I.cz, f = Math.hypot(dx, dz) / islR(I, Math.atan2(dz, dx)); if (f < best.f) best = { f, I }; }
    return best;
  }
  const mesaR = a => MESA.r + 1.8 * Math.sin(3 * a + 0.5) + 0.9 * Math.sin(5 * a + 2);
  function H(x, z) {   // designed height (before the grid)
    const { f, I } = islandF(x, z);
    let h;
    if (I === ISLANDS[0]) {
      const flat = 1 - Math.max(bump(x - TOWER.x, z - TOWER.z, 14), bump(x - SPAWN.x, z - SPAWN.z, 10));
      h = 1.2 + flat * (0.7 * Math.sin(x * 0.08 + 0.5) * Math.cos(z * 0.07) + 0.4 * Math.sin(x * 0.15 - z * 0.12));
      let dx = x - MESA.x, dz = z - MESA.z;
      h += MESA.h * face(Math.hypot(dx, dz), mesaR(Math.atan2(dz, dx)), MESA.w);
      dx = x - SPIRE.x; dz = z - SPIRE.z; const rs = Math.hypot(dx, dz), wa = 0.6 * Math.sin(4 * Math.atan2(dz, dx));
      h += SPIRE.h * (face(rs, SPIRE.r1 + wa, SPIRE.w) + face(rs, SPIRE.r2 + wa * 0.5, SPIRE.w));
      const rh = Math.hypot(x - HILL.x, z - HILL.z), g = HILL.h / HILL.r;
      h += rh >= HILL.r ? 0 : rh < 2 ? HILL.h - g * (1 + rh * rh / 4) : HILL.h - g * rh;
    } else {
      h = 4 + 1.6 * bump(x - I.cx - 4, z - I.cz, 13) + 0.3 * Math.sin(x * 0.3) * Math.cos(z * 0.25);
    }
    if (f > 0.9) h -= 2.5 * ((f - 0.9) / 0.1) ** 2;   // rounded rim
    return h;
  }

  // ---------- grid ----------
  const hs = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * CELL, z = Z0 + j * CELL;
    hs[j * NX + i] = islandF(x, z).f < 1 ? H(x, z) : NONE;
  }
  const gv = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NZ) ? NONE : hs[j * NX + i];
  // triangle interpolation (same split as the render mesh: diagonal from (i,j) to (i+1,j+1))
  const tri = { h: NONE, nx: 0, ny: 1, nz: 0 };
  function sample(x, z, wantN) {
    const fx0 = (x - X0) / CELL, fz0 = (z - Z0) / CELL, i = Math.floor(fx0), j = Math.floor(fz0), fx = fx0 - i, fz = fz0 - j;
    const a = gv(i, j), b = gv(i + 1, j), c = gv(i, j + 1), d = gv(i + 1, j + 1);
    if (a <= NONE || b <= NONE || c <= NONE || d <= NONE) { tri.h = NONE; return tri; }
    let gx, gz;
    if (fx > fz) { gx = b - a; gz = d - b; } else { gx = d - c; gz = c - a; }
    tri.h = a + gx * fx + gz * fz;
    if (wantN) { const l = Math.hypot(gx, CELL, gz); tri.nx = -gx / l; tri.ny = CELL / l; tri.nz = -gz / l; }
    return tri;
  }
  const hAt = (x, z) => sample(x, z, false).h;

  // ---------- colliders ----------
  const cols = [];
  const TB = H(TOWER.x, TOWER.z);
  TOWER.y = TB; TOWER.top = TB + TOWER.h2; TOWER.mid = TB + TOWER.h1;
  cols.push({ t: 'cyl', x: TOWER.x, z: TOWER.z, r: TOWER.r1, y0: TB - 4, y1: TB + TOWER.h1, kind: 'stone' });
  cols.push({ t: 'cyl', x: TOWER.x, z: TOWER.z, r: TOWER.r2, y0: TB + TOWER.h1 - 1, y1: TB + TOWER.h2, kind: 'stone' });
  cols.push({ t: 'cyl', x: TOWER.x, z: TOWER.z, r: 0.12, y0: TB + TOWER.h2 - 0.1, y1: TB + TOWER.h2 + 4.2, kind: 'wood', pole: true });
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const clearOf = (x, z, pad) => {
    const near = (px, pz, r) => Math.hypot(x - px, z - pz) < r + pad;
    if (near(TOWER.x, TOWER.z, 7) || near(MESA.x, MESA.z, 18) || near(SPIRE.x, SPIRE.z, 13) || near(HILL.x, HILL.z, 12) || near(SPAWN.x, SPAWN.z, 6)) return false;
    if (Math.abs(z) < 4 && x > 8 && x < 120) return false;   // the walk/glide line from spawn to the islet stays open
    if (islandF(x, z).f > 0.82) return false;
    const s = sample(x, z, true); return s.h > NONE && s.ny > 0.93;
  };
  const trees = [], rocks = [];
  for (let k = 0; trees.length < 14 && k < 400; k++) {
    const x = -50 + rnd() * 100, z = -50 + rnd() * 100;
    if (clearOf(x, z, 2) && trees.every(t => Math.hypot(t.x - x, t.z - z) > 7)) trees.push({ x, z, y: hAt(x, z), s: 0.8 + rnd() * 0.5 });
  }
  for (const [x, z] of [[118, 9], [131, -7], [136, 6]]) trees.push({ x, z, y: hAt(x, z), s: 0.9 });
  trees.push({ x: SPIRE.x, z: SPIRE.z, y: hAt(SPIRE.x, SPIRE.z), s: 0.7 });
  for (const t of trees) cols.push({ t: 'cyl', x: t.x, z: t.z, r: 0.4 * t.s, y0: t.y - 1, y1: t.y + 3.2 * t.s, kind: 'wood', tree: true });
  for (let k = 0; rocks.length < 9 && k < 400; k++) {
    const x = -50 + rnd() * 100, z = -50 + rnd() * 100;
    if (clearOf(x, z, 1.5) && trees.concat(rocks).every(t => Math.hypot(t.x - x, t.z - z) > 5)) {
      const s = 0.7 + rnd() * 1.1; rocks.push({ x, z, y: hAt(x, z) - 0.2, sx: s * (1 + rnd() * 0.6), sy: s * 0.8, sz: s, rot: rnd() * 3 });
    }
  }
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3, x = 125 + Math.cos(a) * 9, z = Math.sin(a) * 9; rocks.push({ x, z, y: hAt(x, z) - 0.3, sx: 0.55, sy: 1.5, sz: 0.55, rot: a, standing: true }); }
  for (const r of rocks) cols.push({ t: 'ell', x: r.x, y: r.y, z: r.z, sx: r.sx * 0.92, sy: r.sy * 0.92, sz: r.sz * 0.92, kind: 'stone' });

  function sdf(c, x, y, z) {
    if (c.t === 'cyl') {
      const dx = Math.hypot(x - c.x, z - c.z) - c.r, dy = Math.max(c.y0 - y, y - c.y1);
      return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
    }
    const px = (x - c.x) / c.sx, py = (y - c.y) / c.sy, pz = (z - c.z) / c.sz;
    const k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / c.sx, py / c.sy, pz / c.sz);
    return k1 < 1e-6 ? -Math.min(c.sx, c.sy, c.sz) : k0 * (k0 - 1) / k1;
  }
  const colReach = c => c.t === 'cyl' ? c.r : Math.max(c.sx, c.sz);

  // ---------- sphere contact ----------
  // out: d/n of the deepest contact, gd = closest walkable surface, wd/wn* = closest wall (steeper than 55°)
  const PAT = [[0, 0]];
  for (const rr of [0.25, 0.5, 0.75]) for (let k = 0; k < 8; k++) PAT.push([Math.cos(k * Math.PI / 4 + rr) * rr, Math.sin(k * Math.PI / 4 + rr) * rr]);
  const Q = { d: 1e9, nx: 0, ny: 1, nz: 0, kind: 'grass', gd: 1e9, gkind: 'grass', wd: 1e9, wnx: 0, wny: 0, wnz: 0, wkind: 'grass', col: null };
  function consider(d, nx, ny, nz, kind, col) {
    if (d < Q.d) { Q.d = d; Q.nx = nx; Q.ny = ny; Q.nz = nz; Q.kind = kind; Q.col = col; }
    if (ny >= WALK) { if (d < Q.gd) { Q.gd = d; Q.gkind = kind; } }
    else if (ny > -0.4 && d < Q.wd) { Q.wd = d; Q.wnx = nx; Q.wny = ny; Q.wnz = nz; Q.wkind = kind; }
  }
  function query(x, y, z, r = 0.35) {
    Q.d = Q.gd = Q.wd = 1e9; Q.col = null;
    const hc = sample(x, z, true);
    if (hc.h > NONE && y < hc.h) consider((y - hc.h) * hc.ny, hc.nx, hc.ny, hc.nz, hc.ny < 0.8 ? 'stone' : 'grass', null);
    else {
      const sc = (r + 0.4) / 0.75;
      for (const [ox, oz] of PAT) {
        const sx = x + ox * sc, sz = z + oz * sc, s = sample(sx, sz, true);
        if (s.h <= NONE) continue;
        const d = (x - sx) * s.nx + (y - s.h) * s.ny + (z - sz) * s.nz;
        if (d > r + 0.5) continue;
        // the closest point on this plane must lie near the sample, or the plane does not describe the surface here
        const px = x - s.nx * d - sx, py = y - s.ny * d - s.h, pz = z - s.nz * d - sz;
        if (px * px + py * py + pz * pz > 0.8 * 0.8) continue;
        consider(d, s.nx, s.ny, s.nz, s.ny < 0.8 ? 'stone' : 'grass', null);
      }
    }
    for (const c of cols) {
      const reach = colReach(c) + r + 1;
      if (Math.abs(x - c.x) > reach || Math.abs(z - c.z) > reach) continue;
      const d = sdf(c, x, y, z); if (d > r + 0.5) continue;
      const e = 0.01, gx = sdf(c, x + e, y, z) - sdf(c, x - e, y, z), gy = sdf(c, x, y + e, z) - sdf(c, x, y - e, z), gz = sdf(c, x, y, z + e) - sdf(c, x, y, z - e);
      const l = Math.hypot(gx, gy, gz) || 1;
      consider(d, gx / l, gy / l, gz / l, c.kind, c);
    }
    return Q;
  }
  const dist = (x, y, z, r) => query(x, y, z, r).d;

  // highest support at or below yMax under (x, z): { y, ny, kind } (y = NONE: nothing)
  const G = { y: NONE, ny: 1, kind: 'grass' };
  function groundAt(x, z, yMax = 1e9) {
    G.y = NONE; G.ny = 1; G.kind = 'grass';
    const s = sample(x, z, true);
    if (s.h > NONE && s.h <= yMax + 0.05) { G.y = s.h; G.ny = s.ny; G.kind = s.ny < 0.8 ? 'stone' : 'grass'; }
    for (const c of cols) {
      let top, ny = 1;
      if (c.t === 'cyl') { if (Math.hypot(x - c.x, z - c.z) > c.r) continue; top = c.y1; }
      else { const u = 1 - ((x - c.x) / c.sx) ** 2 - ((z - c.z) / c.sz) ** 2; if (u <= 0) continue; top = c.y + c.sy * Math.sqrt(u); ny = Math.sqrt(u); }
      if (top <= yMax + 0.05 && top > G.y) { G.y = top; G.kind = c.kind; G.ny = ny; }
    }
    return G;
  }

  // ---------- rendering ----------
  const PUSH = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 0)) }, pushT = { t: 0, i: 1 };   // grass pushers: live player + 3 fading footprints
  const WINDT = { value: 0 };   // shared wind clock (grass shader, leaves)
  // distance haze: a smoother curve, warm near and cool far (atmospheric perspective)
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    float fogF = smoothstep( fogNear, fogFar, vFogDepth ); fogF = fogF * fogF * ( 3.0 - 2.0 * fogF ) * 0.5 + fogF * 0.5;
    vec3 fogC = mix( fogColor * vec3( 1.05, 1.0, 0.95 ), fogColor * vec3( 0.9, 0.96, 1.08 ), fogF );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogF );
  #endif`;
  let toonGrad;
  function toon(color, extra = {}) {   // four-band cel ramp
    if (!toonGrad) {
      const d = new Uint8Array([88, 88, 88, 255, 150, 150, 150, 255, 214, 214, 214, 255, 255, 255, 255, 255]);
      toonGrad = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); toonGrad.minFilter = toonGrad.magFilter = THREE.NearestFilter; toonGrad.needsUpdate = true;
    }
    return new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: toonGrad }, extra));
  }
  // painterly colour variation: world-space value noise (blotches plus stretched brush strokes) multiplies the albedo
  function paint(mat, scale = 0.35, amt = 0.2) {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP;
        float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float pn = vn(vWP * ${scale.toFixed(3)}) * 0.55 + vn(vWP * ${(scale * 2.7).toFixed(3)}) * 0.25 + vn(vec3(vWP.x * ${(scale * 1.2).toFixed(3)}, vWP.y * ${(scale * 7).toFixed(3)}, vWP.z * ${(scale * 1.2).toFixed(3)})) * 0.2;
        diffuseColor.rgb *= 1.0 + (pn - 0.5) * ${(amt * 2).toFixed(3)};
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 0.97, 0.9), smoothstep(0.5, 0.8, pn) * 0.5);`);
    };
    mat.customProgramCacheKey = () => 'paint' + scale + amt;
    return mat;
  }
  const sway = (mat, amp, key) => {   // wind sway of instanced grass / flowers: tips move, bases stay
    mat.onBeforeCompile = sh => {
      sh.uniforms.uT = WINDT;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3]);
        float swy = max(transformed.y, 0.0) * ${amp};
        float gu = sin(uT * 2.1 + ip.x * 0.35 + ip.z * 0.22) + 0.5 * sin(uT * 3.7 + ip.x * 0.8 - ip.z * 0.6) + 0.6 * sin(uT * 0.5 + ip.x * 0.05);
        transformed.x += gu * 0.07 * swy; transformed.z += cos(uT * 1.7 + ip.z * 0.3) * 0.045 * swy;
        #endif`);
    };
    mat.customProgramCacheKey = () => 'sway' + key; return mat;
  };
  // BotW-style grass: tapered curved blades, root-to-tip gradient, wind from a scrolling noise field
  // (the whole meadow ripples in travelling gusts, with light and dark waves), tips bend most.
  const botw = (mat, flower) => {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uT = WINDT; sh.uniforms.uPush = PUSH;
      sh.vertexShader = `uniform float uT; uniform vec4 uPush[4]; varying float vGust;
        #ifndef FLOWER
        attribute float aR;
        #endif
        float gh(vec2 p){ p = fract(p * vec2(0.3183, 0.3678)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
        float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gh(i), gh(i + vec2(1,0)), f.x), mix(gh(i + vec2(0,1)), gh(i + vec2(1,1)), f.x), f.y); }
        ` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vGust = 0.0;
        #ifdef USE_INSTANCING
        vec3 ip = vec3(instanceMatrix[3]);
        float cd = distance(ip, cameraPosition);
        float keepF = mix(1.0, 0.2, smoothstep(24.0, 72.0, cd));          // fraction of tufts kept at this distance
        #ifdef FLOWER
        float kp = 1.0;
        #else
        float kp = 1.0 - smoothstep(keepF - 0.12, keepF, aR);
        #endif             // soft per-tuft fade: no visible density band
        float dfade = (1.0 - smoothstep(70.0, 100.0, cd)) * kp; transformed *= mix(0.0, 1.0, dfade);
        float hh = max(transformed.y, 0.0), bend = hh * hh * 3.2;
        float g1 = gn(ip.xz * 0.06 + vec2(uT * 0.9, uT * 0.35)), g2 = gn(ip.xz * 0.23 - vec2(uT * 1.8, -uT * 0.7));
        float g = g1 * 0.75 + g2 * 0.25; vGust = g;
        vec2 wd = vec2(0.85, 0.5);
        float fl = sin(uT * 4.2 + ip.x * 1.7 + ip.z * 1.3) * 0.22;
        vec2 off = wd * (g - 0.3) * 1.5 * bend + vec2(fl * 0.8, -fl * 0.5) * bend;
        for (int j = 0; j < 4; j++) {   // blades lean away from the player and flatten, then spring back as the footprint fades
          vec2 dd = ip.xz - uPush[j].xz; float dl = length(dd), f = (1.0 - smoothstep(0.2, 1.7, dl)) * uPush[j].w;
          off += dd / max(dl, 0.05) * f * 0.55 * hh * 2.2; transformed.y *= 1.0 - 0.45 * f;
        }
        transformed.x += off.x; transformed.z += off.y; transformed.y -= length(off) * 0.35 * hh;
        #endif`);
      sh.fragmentShader = 'varying float vGust;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 0.88 + vGust * 0.34; diffuseColor.rgb += vec3(0.05, 0.07, 0.0) * smoothstep(0.55, 0.85, vGust);`);
    };
    if (flower) mat.defines = { FLOWER: 1 };
    mat.customProgramCacheKey = () => 'sway-botw' + (flower ? 'F' : ''); return mat;
  };
  const col3 = (h) => new THREE.Color(h);
  const GRASS = [col3(0x7cc757), col3(0xb2dc68), col3(0x5aaa55)], ROCK = col3(0xc9ae92), ROCK2 = col3(0x9a7f74), EARTH = col3(0x8b6a55), MOSS = col3(0x7fb85c);
  const vis = { wisps: [], wispM: null, grass: [], cam: new THREE.Vector3(0, 0, 0), flag: null, clouds: [], layers: [], roots: [], sea: null, t: 0 };

  // merge small parts into one BufferGeometry with baked vertex colours: parts = [[geo, matrix, fn(x,y,z,nx,ny,nz) -> Color]]
  function bake(parts) {
    const pos = [], nor = [], col = [], v = new THREE.Vector3();
    for (const [g0, m, fn] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(m);
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const c = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
        pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), S4 = new THREE.Vector3(), P4 = new THREE.Vector3();
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => M4.clone().compose(P4.set(x, y, z), Q4.setFromEuler(E4.set(rx, ry, rz)), S4.set(sx, sy, sz));
  const grad = (a, b, y0, y1) => y => new THREE.Color().copy(a).lerp(b, Math.max(0, Math.min(1, (y - y0) / (y1 - y0))));

  const dHdx = (x, z) => { const e = 0.6; return [(H(x + e, z) - H(x - e, z)) / (2 * e), (H(x, z + e) - H(x, z - e)) / (2 * e)]; };
  const tc = new THREE.Color(), tc2 = new THREE.Color();
  function terrainColor(x, y, z, ny, f) {
    const n = Math.sin(x * 0.21) * Math.cos(z * 0.17) + Math.sin(x * 0.05 + z * 0.09);
    tc.copy(GRASS[0]).lerp(GRASS[1], sstep((n - 0.1) / 1.1)).lerp(GRASS[2], sstep((-n - 0.1) / 1.1));
    const band = 0.5 + 0.5 * Math.sin(y * 1.4 + Math.sin(x * 0.3) * 0.8);
    tc2.copy(ROCK).lerp(ROCK2, band * 0.7);
    tc.lerp(tc2, 1 - sstep((ny - 0.72) / 0.14));
    if (f > 0.93) tc.lerp(EARTH, sstep((f - 0.94) / 0.06) * 0.85);
    return tc;
  }

  function terrainMesh() {
    // indexed, smooth analytic normals; cells touching the rim are left out and replaced by a polar band (smooth rim, no zigzag)
    const FC = 0.9, pos = new Float32Array(NX * NZ * 3), nor = new Float32Array(NX * NZ * 3), colr = new Float32Array(NX * NZ * 3), fok = new Uint8Array(NX * NZ), idx = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = X0 + i * CELL, z = Z0 + j * CELL, h = hs[k]; if (h <= NONE) continue;
      const { f, I } = islandF(x, z); if (f > FC) continue; fok[k] = 1;
      const [gx, gz] = dHdx(x, z), l = Math.hypot(gx, 1, gz), ny = 1 / l, c = terrainColor(x, h, z, ny, f);
      pos.set([x, h, z], k * 3); nor.set([-gx / l, ny, -gz / l], k * 3); colr.set([c.r, c.g, c.b], k * 3);
    }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
      if (fok[a] && fok[b] && fok[c] && fok[d]) idx.push(a, d, b, a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, paint(toon(0xffffff, { vertexColors: true }), 0.3, 0.26)); m.receiveShadow = true; m.name = 'terrain';
    return m;
  }

  function rimBand(I) {   // polar strip from the grid's edge out to the exact rim, tucked down onto the underside
    const SEG = 200, K = 10, fs = Math.max(0.74, 0.9 - 2.4 / I.r), pos = [], nor = [], colr = [], idx = [];
    for (let k = 0; k <= K; k++) for (let s = 0; s < SEG; s++) {
      const a = s / SEG * Math.PI * 2, R = islR(I, a), t = k / K, last = k === K;
      const fr = last ? 1 - 0.05 / R : fs + (1 - fs) * t, r = R * fr, x = I.cx + Math.cos(a) * r, z = I.cz + Math.sin(a) * r;
      const tuck = last ? 1.2 : 1.2 * sstep((fr - 0.95) / 0.05), h = H(x, z) - tuck;
      const [gx, gz] = dHdx(x, z), l = Math.hypot(gx, 1, gz), c = terrainColor(x, h, z, 1 / l, fr);
      pos.push(x, h, z); nor.push(-gx / l, 1 / l, -gz / l); colr.push(c.r, c.g, c.b);
    }
    for (let k = 0; k < K; k++) for (let s = 0; s < SEG; s++) {
      const a = k * SEG + s, b = k * SEG + (s + 1) % SEG, c = a + SEG, d = b + SEG; idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx);
    const p = g.attributes.position, ia = idx[0] * 3, ib = idx[1] * 3, ic = idx[2] * 3;   // face up? else flip
    const ux = p.array[ib] - p.array[ia], uz = p.array[ib + 2] - p.array[ia + 2], vx = p.array[ic] - p.array[ia], vz = p.array[ic + 2] - p.array[ia + 2];
    if (uz * vx - ux * vz < 0) { for (let q = 0; q < idx.length; q += 3) { const t = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t; } g.setIndex(idx); }
    const mt = paint(toon(0xffffff, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0.3, 0.26);
    const m = new THREE.Mesh(g, mt); m.receiveShadow = true; m.name = 'rim'; return m;
  }

  function undersideMesh(I) {
    const SEG = 72, RINGS = 8, pos = [], colr = [], idx = [], tc3 = new THREE.Color(), top = col3(0x8b6a55), mid = col3(0x6d5678), bot = col3(0x4d4670), band = col3(0xa88268);
    for (let k = 0; k <= RINGS; k++) {
      const t = k / RINGS;
      for (let s = 0; s < SEG; s++) {
        const a = s / SEG * Math.PI * 2, R = islR(I, a) - 0.05, wob = 1 + (0.1 * Math.sin(a * 7 + k * 1.3) + 0.06 * Math.sin(a * 13 + k * 2.1)) * t;
        const rr = R * (1 - Math.pow(t, 1.35) * 0.97) * wob, bx = I.cx + Math.cos(a) * R, bz = I.cz + Math.sin(a) * R, y0 = H(bx, bz) - 1.2;
        const y = y0 - I.depth * Math.pow(t, 0.9) - (k ? 1.8 * Math.sin(a * 5 + k) + 1.0 * Math.sin(a * 11 + k * 3) : 0);
        pos.push(I.cx + Math.cos(a) * rr, y, I.cz + Math.sin(a) * rr);
        tc3.copy(top).lerp(mid, Math.min(1, t * 1.6)).lerp(bot, Math.max(0, t - 0.4) / 0.6);
        const st = 0.5 + 0.5 * Math.sin(y * 0.8 + Math.sin(a * 3) * 1.4 + Math.sin(a * 9) * 0.5);   // strata
        tc3.lerp(band, st * 0.28 * (1 - t * 0.6)).multiplyScalar(0.9 + 0.2 * (((s * 7 + k * 3) % 5) / 4));
        colr.push(tc3.r, tc3.g, tc3.b);
      }
    }
    for (let k = 0; k < RINGS; k++) for (let s = 0; s < SEG; s++) {
      const a = k * SEG + s, b = k * SEG + (s + 1) % SEG, c = a + SEG, d = b + SEG; idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, paint(toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), 0.22, 0.2));
  }

  function brickTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#d9cdb8'; x.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 5; k++) {
      const off = (r % 2) * 13, w = 26;
      x.fillStyle = ['#e9e0cf', '#d8ccb6', '#e1d5c0', '#cdbfa8', '#ded2d0'][(r * 3 + k * 5) % 5];
      x.fillRect(k * w + off - w + 2, r * 16 + 2, w - 3, 13); x.fillRect(k * w + off + 2 + 104, r * 16 + 2, w - 3, 13);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  function softTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  }

  function cloudTex(alpha, seed = 11) {   // tileable cloud sheet: opaque lavender-white, or soft white blobs on transparent with a shaded underside
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    if (!alpha) { x.fillStyle = '#e6e8f8'; x.fillRect(0, 0, S, S); }
    let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const blobs = alpha ? 70 : 220;
    for (let pass = 0; pass < (alpha ? 2 : 1); pass++) {
      sd = seed;
      for (let k = 0; k < blobs; k++) {
        const px = r() * S, py = r() * S + (alpha && pass === 0 ? 5 : 0), rad = alpha ? 10 + r() * 30 : 8 + r() * 34, a = alpha ? 0.5 : 0.05 + r() * 0.12, tone = r();
        for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
          const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rad);
          const shade = alpha ? (pass === 0 ? '178,172,222' : tone < 0.3 ? '255,246,236' : '255,255,255') : (tone < 0.5 ? '255,255,255' : '201,196,236');
          g.addColorStop(0, `rgba(${shade},${a})`); g.addColorStop(1, `rgba(${shade},0)`);
          x.fillStyle = g; x.fillRect(px + ox - rad, py + oy - rad, rad * 2, rad * 2);
        }
      }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function outline(mesh, s = 1.05) {   // unused on scenery (outlines are for characters); kept tiny
    const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0x2c2340, side: THREE.BackSide })); o.scale.setScalar(s); mesh.add(o); return o;
  }

  function build(scene, lite, dens) {
    scene.add(terrainMesh());
    for (const I of ISLANDS) { scene.add(undersideMesh(I), rimBand(I)); }
    // hanging rocks and swaying roots under the islands
    const spike = bake([[new THREE.ConeGeometry(1, 1, 6, 1), mat4(0, -0.5, 0, Math.PI, 0, 0), (x, y) => tc.copy(col3(0x8a6f6c)).lerp(col3(0x4f4470), Math.max(0, Math.min(1, -y)))]]);
    const spMat = paint(toon(0xffffff, { vertexColors: true }), 0.4, 0.2);
    for (const I of ISLANDS) for (let k = 0; k < (I.r > 30 ? (lite ? 6 : 14) : 5); k++) {
      const a = rnd() * Math.PI * 2, rr = I.r * (0.15 + rnd() * 0.5), m = new THREE.Mesh(spike, spMat);
      const s = 1.6 + rnd() * 3.6; m.scale.set(s, s * (2.4 + rnd() * 1.6), s); m.rotation.set((rnd() - 0.5) * 0.25, rnd() * 3, (rnd() - 0.5) * 0.25);
      m.position.set(I.cx + Math.cos(a) * rr, H(I.cx, I.cz) - I.depth * (0.5 + rnd() * 0.32), I.cz + Math.sin(a) * rr); scene.add(m);
    }
    const rootCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25, -1.3, 0), new THREE.Vector3(-0.2, -2.7, 0.1), new THREE.Vector3(0.15, -4, 0)]);
    const rootG = new THREE.TubeGeometry(rootCurve, 8, 0.1, 5, false), rootM = paint(toon(0x7b5a48), 0.5, 0.2);
    for (const I of ISLANDS) for (let k = 0; k < (lite ? 6 : I.r > 30 ? 26 : 8); k++) {
      const a = rnd() * Math.PI * 2, R = islR(I, a) - 0.4, bx = I.cx + Math.cos(a) * R, bz = I.cz + Math.sin(a) * R, g = new THREE.Group(), m = new THREE.Mesh(rootG, rootM);
      const L = 0.7 + rnd() * 1.3; m.scale.set(L * 0.8, L, L * 0.8); g.add(m); g.position.set(bx, H(bx, bz) - 1.6 - rnd() * 1.5, bz); g.rotation.y = a;
      scene.add(g); vis.roots.push({ g, ph: rnd() * 6.28, amp: 0.05 + rnd() * 0.06 });
    }
    // tower: two stacked drums, a walkable rest ledge at 12 m, windows, a flag on top
    const bt = brickTex(), stone = (ry) => { const t = bt.clone(); t.needsUpdate = true; t.repeat.set(6, ry); return paint(toon(0xffffff, { map: t }), 0.5, 0.14); };
    const T = TOWER, low = new THREE.Mesh(new THREE.CylinderGeometry(T.r1, T.r1 + 0.3, T.h1 + 4, 24, 1), stone(4));
    low.position.set(T.x, T.y - 4 + (T.h1 + 4) / 2, T.z);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(T.r2, T.r2, T.h2 - T.h1, 20, 1), stone(3)); up.position.set(T.x, T.y + (T.h1 + T.h2) / 2, T.z);
    const trimMat = paint(toon(0xb9a98f), 0.6, 0.12), cap = toon(0x8a7fa8);
    const lip1 = new THREE.Mesh(new THREE.CylinderGeometry(T.r1 + 0.15, T.r1 + 0.15, 0.35, 24), trimMat); lip1.position.set(T.x, T.mid - 0.17, T.z);
    const lip2 = new THREE.Mesh(new THREE.CylinderGeometry(T.r2 + 0.18, T.r2 + 0.12, 0.4, 20), trimMat); lip2.position.set(T.x, T.top - 0.2, T.z);
    const lip3 = new THREE.Mesh(new THREE.CylinderGeometry(T.r1 + 0.1, T.r1 + 0.28, 0.5, 24), trimMat); lip3.position.set(T.x, T.y + 0.1, T.z);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(T.r2 - 0.05, T.r2 - 0.05, 0.05, 20), cap); floor.position.set(T.x, T.top + 0.01, T.z);
    for (const m of [low, up, lip1, lip2, lip3, floor]) { m.castShadow = !lite; m.receiveShadow = true; scene.add(m); }
    const winM = new THREE.MeshBasicMaterial({ color: 0x3b2f4e }), glowM = new THREE.MeshBasicMaterial({ color: 0xffd98a });
    for (const [wy, wr, wa] of [[5.5, T.r1, 0.6], [5.5, T.r1, 2.7], [8.6, T.r1, 4.4], [17, T.r2, 1.2], [17, T.r2, 3.6], [17, T.r2, 5.4]]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.5), winM), gl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.34), glowM);
      for (const m of [w, gl]) { m.position.set(T.x + Math.cos(wa) * (wr + (m === w ? 0.02 : 0.05)), T.y + wy, T.z + Math.sin(wa) * (wr + (m === w ? 0.02 : 0.05))); m.rotation.y = -wa; scene.add(m); }
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.2, 6), toon(0x6b4a3a)); pole.position.set(T.x, T.top + 2.1, T.z); scene.add(pole);
    const fg = new THREE.PlaneGeometry(2.2, 1.2, 10, 3); fg.translate(1.1, 0, 0);
    const flag = new THREE.Mesh(fg, toon(0xf08a3c, { side: THREE.DoubleSide })); flag.position.set(T.x + 0.1, T.top + 3.55, T.z); scene.add(flag);
    vis.flag = flag; vis.flagBase = Float32Array.from(fg.attributes.position.array);
    // trees: soft, domed canopies lit from above, with painterly noise
    const trunkG = new THREE.CylinderGeometry(0.28, 0.4, 3.4, 7); trunkG.translate(0, 1.7, 0);
    // canopy blob: a dark inner core plus a shell of small pointed leaf cards. Card normals follow the sphere (soft painted shading),
    // colour is darker inside / low, lighter and yellower at the top, with random variation per card.
    const leafG = (() => {
      const P = [], Nn = [], C = [], rr = (() => { let z = 7; return () => { z = (z * 16807) % 2147483647; return (z - 1) / 2147483646; }; })(), core = new THREE.IcosahedronGeometry(0.62, 1).toNonIndexed(), cp = core.attributes.position, cn = core.attributes.normal;
      for (let i = 0; i < cp.count; i++) { P.push(cp.getX(i), cp.getY(i), cp.getZ(i)); Nn.push(cn.getX(i), cn.getY(i), cn.getZ(i)); C.push(0.3, 0.42, 0.5); }
      const cards = lite ? 45 : 90, v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), qq = new THREE.Quaternion(), qz = new THREE.Quaternion(), tmp = new THREE.Vector3();
      for (let i = 0; i < cards; i++) {
        const u = rr() * 2 - 1, a = rr() * Math.PI * 2, rad = Math.sqrt(1 - u * u); v.set(rad * Math.cos(a), u, rad * Math.sin(a));
        const R = 0.74 + rr() * 0.3, len = 0.42 + rr() * 0.24, w = 0.17 + rr() * 0.08;
        qq.setFromUnitVectors(up, tmp.copy(v).add(new THREE.Vector3((rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9, (rr() - 0.5) * 0.9)).normalize()); qz.setFromAxisAngle(v, rr() * 6.28); qq.premultiply(qz);
        // a pointed leaf: stem, two widest points, a curled tip; six triangles-worth of outline in 4 triangles
        const lp = [[0, 0, 0], [-w, len * 0.38, 0.05], [w, len * 0.38, 0.05], [-w * 0.55, len * 0.75, 0.16], [w * 0.55, len * 0.75, 0.16], [0, len, 0.3]].map(q => new THREE.Vector3(...q).applyQuaternion(qq).addScaledVector(v, R));
        const top = Math.max(0, v.y), pick = rr(), lum = 0.62 + 0.38 * (v.y * 0.5 + 0.5) + (rr() - 0.5) * 0.4;
        const hue = pick < 0.2 ? [1.0, 0.95, 0.45] : pick < 0.45 ? [0.7, 1.0, 0.6] : [0.55, 0.9, 0.55];   // some yellow-green, some bright, some deep leaves
        const lv = [0.7, 0.95, 0.95, 1.15, 1.15, 1.3];
        for (const k of [0, 1, 2, 1, 4, 2, 1, 3, 4, 3, 5, 4]) {
          P.push(lp[k].x, lp[k].y, lp[k].z); Nn.push(v.x * 0.5, v.y * 0.5 + 0.5, v.z * 0.5);
          C.push(Math.min(1.2, hue[0] * lum * lv[k]), Math.min(1.2, hue[1] * lum * lv[k] * (0.9 + 0.2 * top)), hue[2] * lum * lv[k] * 0.8);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    })();
    const flutter = (m) => {   // each leaf card trembles in the wind; the farther from the trunk, the more
      const prev = m.onBeforeCompile; m.onBeforeCompile = sh => {
        prev(sh); sh.uniforms.uT = WINDT;
        sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float lr = clamp(length(position) - 0.5, 0.0, 1.0);
          float ph = dot(position, vec3(9.1, 13.7, 7.3));
          transformed += lr * 0.09 * vec3(sin(uT * 3.3 + ph), sin(uT * 2.7 + ph * 1.3) * 0.6, cos(uT * 3.9 + ph * 0.7)) + lr * 0.05 * vec3(sin(uT * 1.2 + position.y * 2.0), 0.0, cos(uT * 1.0 + position.x * 2.0));`);
      };
      const key = m.customProgramCacheKey; m.customProgramCacheKey = () => key.call(m) + 'flut'; return m;
    };
    const trunkM = paint(toon(0x8a5a3c), 0.7, 0.2), leafM = [0x5fb35a, 0x79c95f, 0x4f9f58].map(c => flutter(paint(toon(c, { vertexColors: true, side: THREE.DoubleSide }), 0.45, 0.2)));
    for (const t of trees) {
      const g = new THREE.Group(); g.position.set(t.x, t.y - 0.2, t.z); g.scale.setScalar(t.s); g.rotation.y = t.x * 1.7; g.userData.ph = t.x * 0.7 + t.z;
      const tr = new THREE.Mesh(trunkG, trunkM); tr.castShadow = !lite; g.add(tr);
      for (const [px, py, pz, s] of [[0, 3.8, 0, 1.9], [0.8, 3.3, 0.4, 1.3], [-0.7, 3.4, -0.5, 1.35], [0.1, 4.9, -0.1, 1.2]]) {
        const l = new THREE.Mesh(leafG, leafM[(Math.abs(px * 10) | 0) % 3]); l.position.set(px, py, pz); l.scale.setScalar(s); l.castShadow = !lite; g.add(l);
      }
      scene.add(g); vis.trees = (vis.trees || []).concat(g);
    }
    // rocks: faceted, mossy on top, lighter on the sun side
    const rockG = bake([[new THREE.DodecahedronGeometry(1, 0), new THREE.Matrix4(), (x, y, z, nx, ny) => tc.copy(ROCK).lerp(ROCK2, 0.5 - 0.5 * ny + 0.15).lerp(MOSS, ny > 0.55 ? 0.7 : 0)]]);
    const rockM = [1, 0.93, 1.06].map(k => paint(toon(new THREE.Color(k, k * 0.98, k * 0.96), { vertexColors: true }), 0.5, 0.22));
    rocks.forEach((r, k) => {
      const m = new THREE.Mesh(rockG, rockM[k % 3]); m.position.set(r.x, r.y, r.z); m.scale.set(r.sx * 1.12, r.sy * 1.12, r.sz * 1.12); m.rotation.y = r.rot;
      m.castShadow = !lite; m.receiveShadow = true; scene.add(m);
    });
    // wind-swaying grass tufts (three blades each) and flowers with stems
    // one tuft = 5 curved tapered blades (3 height segments; 2 in lite), colour darker/earthier at the root, bright at the tip
    const cB = col3(0x3a7d44), cT = col3(0xcdea6e), SEGS = lite ? 2 : 3, NB = lite ? 3 : 4;
    const bp = [], bn = [], bc = [];
    for (let b = 0; b < NB; b++) {
      const ang = b / NB * Math.PI * 2 + 0.6, ca = Math.cos(ang), sa = Math.sin(ang), r0 = 0.05 + (b % 2) * 0.04, hgt = 0.34 + (b % 3) * 0.08, wid = 0.034, lean = 0.1 + (b % 2) * 0.07;
      const rowv = [];
      for (let k = 0; k <= SEGS; k++) {
        const t = k / SEGS, w = wid * (1 - t * t * 0.97) * (k === SEGS ? 0.02 : 1), d = r0 + lean * t * t * hgt * 3, y = hgt * t;
        const cx = ca * d, cz = sa * d, px = -sa * w, pz = ca * w, c = new THREE.Color().copy(cB).lerp(cT, Math.pow(t, 0.8));
        rowv.push([[cx - px, y, cz - pz], [cx + px, y, cz + pz], c]);
      }
      const nx = sa, nz = -ca;
      for (let k = 0; k < SEGS; k++) {
        const [l0, r0v, c0] = rowv[k], [l1, r1, c1] = rowv[k + 1];
        for (const [v, c] of [[l0, c0], [r0v, c0], [l1, c1], [r0v, c0], [r1, c1], [l1, c1]]) { bp.push(...v); bn.push(nx * 0.5, 0.85, nz * 0.5); bc.push(c.r, c.g, c.b); }
      }
    }
    const tuftG = new THREE.BufferGeometry();
    tuftG.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); tuftG.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3)); tuftG.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
    // dense continuous meadow: ~4x more tufts, split into 6 map chunks so off-screen ground is frustum-culled
    const N = lite ? 2400 : Math.round(110000 * (dens || 1)), CS = 24, grassMat = botw(toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
    const CX = 9, CZ = 6, chunks = Array.from({ length: CX * CZ }, () => ({ m: [], c: [], r: [] }));
    const FCOL = [0xffffff, 0xffd84d, 0xff9fc8, 0xb9a8ff, 0xff8a4d, 0x7fc4ff], FPER = lite ? 40 : Math.round(750 * (dens || 1)), flows = FCOL.map(c => {
      const head = [new THREE.IcosahedronGeometry(0.075, 0), mat4(0, 0.26, 0, 0, 0, 0, 1, 0.55, 1), () => col3(c)], eye = [new THREE.IcosahedronGeometry(0.035, 0), mat4(0, 0.285, 0), () => col3(0xffe58a)];
      const stem = [new THREE.CylinderGeometry(0.01, 0.014, 0.26, 4), mat4(0, 0.13, 0), () => col3(0x4f9c4a)];
      return new THREE.InstancedMesh(bake([stem, head, eye]), botw(toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), true), FPER);
    });
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(), fn = [0, 0, 0, 0, 0, 0];
    let n = 0; const tcol = new THREE.Color();
    for (let k = 0; k < 1200000 && (n < N || fn.some(c => c < FPER)); k++) {
      const x = -62 + rnd() * 210, z = -62 + rnd() * 124, s = sample(x, z, true);
      if (s.h <= NONE || s.ny < 0.9 || islandF(x, z).f > 0.88) continue;
      const clump = Math.sin(x * 0.13) * Math.cos(z * 0.11) + Math.sin(x * 0.05 - z * 0.07);
      if (n < N && (clump > -1.5 || rnd() < 0.6)) {
        e.set((rnd() - 0.5) * 0.3, rnd() * 3, (rnd() - 0.5) * 0.3); q.setFromEuler(e); const k2 = 0.7 + rnd() * 0.8; sc.set(k2, k2 * (0.8 + rnd() * 0.7), k2);
        const ch = chunks[Math.min(CX - 1, Math.floor((x + 62) / CS)) * CZ + Math.min(CZ - 1, Math.floor((z + 62) / CS))]; ch.m.push(mtx.compose(p.set(x, s.h - 0.03, z), q, sc).clone()); n++; ch.r.push(rnd()); ch.c.push(tcol.setHSL(0.27 + rnd() * 0.07 - Math.max(0, clump) * 0.02, 0.4 + rnd() * 0.25, 0.78 + rnd() * 0.2).clone());
      }
      if (rnd() < 0.05 && fn.some(c => c < FPER)) {   // flower clusters of 2-6 spread through the meadow
        const cnt = 2 + Math.floor(rnd() * 5), fc = Math.floor(rnd() * 6);
        for (let j = 0; j < cnt; j++) {
          const fi = rnd() < 0.7 ? fc : Math.floor(rnd() * 6); if (fn[fi] >= FPER) continue;
          const fx = x + (rnd() - 0.5) * 1.4, fz = z + (rnd() - 0.5) * 1.4, fs = sample(fx, fz, true); if (fs.h <= NONE || fs.ny < 0.9) continue;
          e.set(0, rnd() * 3, 0); q.setFromEuler(e); const k3 = 0.8 + rnd() * 0.8;
          flows[fi].setMatrixAt(fn[fi]++, mtx.compose(p.set(fx, fs.h - 0.02, fz), q, sc.set(k3, k3 * (0.9 + rnd() * 0.5), k3)));
        }
      }
    }
    // chunks: each tuft gets a random rank r; chunks are sorted by r so the nearest chunks show everything and far chunks only a prefix
    for (let ci = 0; ci < chunks.length; ci++) {
      const ch = chunks[ci]; if (!ch.m.length) continue;
      const ord = ch.m.map((_, i) => i).sort((i, j) => ch.r[i] - ch.r[j]), g = tuftG.clone();
      g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(ord.map(i => ch.r[i])), 1));
      const im = new THREE.InstancedMesh(g, grassMat, ord.length); ord.forEach((src, i) => { im.setMatrixAt(i, ch.m[src]); im.setColorAt(i, ch.c[src]); });
      im.computeBoundingSphere(); im.boundingSphere.radius += 3; im.frustumCulled = true;
      im.userData = { cx: -62 + (Math.floor(ci / CZ) + 0.5) * CS, cz: -62 + ((ci % CZ) + 0.5) * CS, rs: Float32Array.from(ord.map(i => ch.r[i])) };
      scene.add(im); vis.grass.push(im);
    }
    flows.forEach((f, i) => { f.count = fn[i]; scene.add(f); });
    // cloud sea: a deep violet base, two soft translucent sheets above it, then floating cloud banks
    const baseT = cloudTex(false); baseT.repeat.set(10, 10);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({ map: baseT, color: 0xa9aedc, fog: true }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = CLOUD_Y - 16; scene.add(sea); vis.sea = sea;
    const sheetT = cloudTex(true, 23);
    for (const [dy, rep, op, vx, vy] of [[-9, 8, 0.95, 0.011, 0.005], [0, 12, 0.88, 0.019, 0.007]].slice(0, lite ? 1 : 2)) {
      const t = sheetT.clone(); t.needsUpdate = true; t.repeat.set(rep, rep); t.offset.set(rep * 0.37 * (dy + 12), rep * 0.2);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false, fog: true }));
      m.rotation.x = -Math.PI / 2; m.position.y = CLOUD_Y + dy; m.renderOrder = -1; scene.add(m); vis.layers.push({ m, vx, vy });
    }
    // clouds: billowy puff clusters with flat bottoms (white tops, grey-lilac undersides), plus thin high wisps; they drift, breathe and shrink away at the edges
    const puffGeo = new THREE.IcosahedronGeometry(1, 2);
    { const pp = puffGeo.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); if (y < -0.25) pp.setY(i, -0.25 + (y + 0.25) * 0.3); } }
    const puffG = bake([[puffGeo, new THREE.Matrix4(), (x, y, z, nx, ny) => { const k = Math.max(0, Math.min(1, (y + 0.3) / 1.3)); return tc.setRGB(0.66 + 0.34 * k, 0.67 + 0.33 * k, 0.8 + 0.2 * k); }]]);
    const BANKS = lite ? 8 : 22, PER = lite ? 7 : 11, puffs = new THREE.InstancedMesh(puffG, toon(0xffffff, { vertexColors: true, emissive: 0x9a96c0, emissiveIntensity: 0.25 }), BANKS * PER);
    for (let k = 0; k < BANKS; k++) {
      const a = rnd() * Math.PI * 2, rr = 140 + rnd() * 330, big = 0.7 + rnd() * 1.1, bank = { x: 40 + Math.cos(a) * rr, y: CLOUD_Y + 3 + rnd() * 26, z: Math.sin(a) * rr, v: 0, lf: 0.03 + rnd() * 0.04, ph: rnd() * 6.28, b: [] };
      bank.v = 1.4 + (bank.y - CLOUD_Y) / 29 * 2.6;   // higher clouds ride faster wind
      const nb = Math.ceil(PER * 0.45);
      for (let b = 0; b < PER; b++) {
        const base = b < nb, sz = (base ? 3.6 + rnd() * 2.6 : 2.8 + rnd() * 3.4) * big, f = base ? (b / (nb - 1) - 0.5) : rnd() - 0.5;
        const taper = base ? 1 : 1 - Math.abs(f) * 0.9;
        bank.b.push([f * 15 * big + (rnd() - 0.5) * 2, base ? rnd() * 0.8 : (2.2 + rnd() * 3.4) * big * taper, (rnd() - 0.5) * 5 * big, sz * 1.35, sz * (base ? 0.6 : 0.85), sz, rnd() * 6.28]);
      }
      vis.clouds.push(bank);
    }
    vis.puffs = puffs; scene.add(puffs); puffs.frustumCulled = false;
    const WISPS = lite ? 6 : 16, wispM = new THREE.InstancedMesh(puffG, new THREE.MeshBasicMaterial({ color: 0xf4f2ff, transparent: true, opacity: 0.32, depthWrite: false, fog: true, vertexColors: false }), WISPS);
    for (let k = 0; k < WISPS; k++) vis.wisps.push({ x: -300 + rnd() * 700, y: CLOUD_Y + 70 + rnd() * 70, z: -520 + rnd() * 1040, v: 6 + rnd() * 3, s: 40 + rnd() * 60, ph: rnd() * 6.28 });
    vis.wispM = wispM; wispM.frustumCulled = false; wispM.renderOrder = -1; scene.add(wispM); updateClouds(0);
    return vis;
  }
  const cm = new THREE.Matrix4(), cq = new THREE.Quaternion(), cp = new THREE.Vector3(), cs = new THREE.Vector3();
  const WDIR = [0.86, 0.51], fadeZ = z => { const t = Math.min(1, Math.max(0, (z + 520) / 100)) * Math.min(1, Math.max(0, (520 - z) / 100)); return t * t * (3 - 2 * t); };
  const fadeEdge = x => { const t = Math.min(1, Math.max(0, (x + 320) / 90)) * Math.min(1, Math.max(0, (400 - x) / 90)); return t * t * (3 - 2 * t); };
  function updateClouds(dt) {
    let i = 0; const t = vis.t, gust = 1 + 0.6 * Math.max(0, Math.sin(t * 0.045)) * Math.max(0, Math.sin(t * 0.021 + 1));   // slow, occasional gusts speed every cloud up together
    for (const c of vis.clouds) {
      const sp = c.v * gust; c.x += WDIR[0] * sp * dt; c.z += WDIR[1] * sp * dt; if (c.x > 400) c.x -= 720; if (c.z > 520) c.z -= 1040;
      const fd = fadeEdge(c.x) * fadeZ(c.z), life = 0.62 + 0.38 * Math.sin(t * c.lf + c.ph);   // clouds slowly form and thin out
      for (const b of c.b) {
        const br = 1 + 0.1 * Math.sin(t * 0.22 + b[6]) + 0.12 * Math.sin(t * 0.07 + b[6] * 1.7), k = fd * br * (b[1] > 1.5 ? life : 0.5 + 0.5 * life);
        vis.puffs.setMatrixAt(i++, cm.compose(cp.set(c.x + b[0] + Math.sin(t * 0.09 + b[6]) * 0.9, c.y + b[1] + Math.sin(t * 0.17 + b[6]) * 0.25, c.z + b[2]), cq, cs.set(b[3] * k, b[4] * k, b[5] * k)));
      }
    }
    vis.puffs.instanceMatrix.needsUpdate = true;
    if (vis.wispM) {
      let j = 0;
      for (const w of vis.wisps) { w.x += WDIR[0] * w.v * gust * dt; w.z += WDIR[1] * w.v * gust * dt; if (w.x > 400) w.x -= 720; if (w.z > 520) w.z -= 1040; const k = fadeEdge(w.x) * fadeZ(w.z) * (1 + 0.1 * Math.sin(t * 0.12 + w.ph)); vis.wispM.setMatrixAt(j++, cm.compose(cp.set(w.x, w.y, w.z), cq, cs.set(w.s * 1.6 * k, w.s * 0.07 * k, w.s * 0.35 * k))); }
      vis.wispM.instanceMatrix.needsUpdate = true;
    }
  }

  function lodGrass(cx, cy, cz) {   // show each chunk only as many tufts as its nearest point needs (matches the shader's keep fraction)
    for (const im of vis.grass) {
      const u = im.userData, h = 12, dx = Math.max(0, Math.abs(cx - u.cx) - h), dz = Math.max(0, Math.abs(cz - u.cz) - h);
      const t = Math.min(1, Math.max(0, (Math.hypot(dx, dz) - 24) / 48)), f = 1 - 0.8 * t * t * (3 - 2 * t) + 0.02;
      let lo = 0, hi = u.rs.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (u.rs[mid] < f) lo = mid + 1; else hi = mid; }
      im.count = lo; im.visible = Math.hypot(dx, dz) < 105;
    }
  }
  function push(x, y, z, dt) {   // call every frame with the player's position
    const P = PUSH.value; P[0].set(x, y, z, 1); pushT.t += dt;
    for (let i = 1; i < 4; i++) P[i].w = Math.max(0, P[i].w - dt * 0.9);
    if (pushT.t > 0.28) { pushT.t = 0; P[pushT.i].set(x, y, z, 0.85); pushT.i = pushT.i % 3 + 1; }
  }
  function tick(dt) {
    vis.t += dt; WINDT.value = vis.t;
    if (vis.sea) { vis.sea.material.map.offset.x += dt * 0.006; vis.sea.material.map.offset.y += dt * 0.003; }
    for (const l of vis.layers) { l.m.material.map.offset.x += dt * l.vx; l.m.material.map.offset.y += dt * l.vy; }
    if (vis.puffs) updateClouds(dt);
    if (vis.trees) for (const g of vis.trees) { const w = Math.sin(vis.t * 0.9 + g.userData.ph) + 0.5 * Math.sin(vis.t * 2.3 + g.userData.ph * 2), gu = Math.sin(vis.t * 0.35 + g.position.x * 0.05) * 0.5 + 0.5; g.rotation.z = (w * 0.018 + gu * 0.03); g.rotation.x = Math.sin(vis.t * 1.1 + g.userData.ph) * 0.012; }
    for (const r of vis.roots) r.g.rotation.z = Math.sin(vis.t * 0.8 + r.ph) * r.amp;
    if (vis.flag) {
      const a = vis.flag.geometry.attributes.position, b = vis.flagBase;
      for (let k = 0; k < a.count; k++) { const x = b[k * 3]; a.array[k * 3 + 2] = Math.sin(x * 2.2 - vis.t * 7) * 0.18 * x / 2.2 + Math.sin(x * 4 - vis.t * 11) * 0.04 * x; }
      a.needsUpdate = true; vis.flag.geometry.computeVertexNormals();
    }
  }

  // places the player can reach for a reward sting the first time
  const SUMMITS = [
    { name: 'Old Tower', sub: '22 m up', x: TOWER.x, z: TOWER.z, r: TOWER.r2, y: TOWER.top - 0.3 },
    { name: 'Tablerock', sub: 'the high mesa', x: MESA.x, z: MESA.z, r: MESA.r - 1, y: H(MESA.x, MESA.z) - 1.5 },
    { name: 'Needle Spire', sub: 'the tallest stone', x: SPIRE.x, z: SPIRE.z, r: SPIRE.r2 - 1, y: H(SPIRE.x, SPIRE.z) - 1.5 },
    { name: 'Lower Islet', sub: 'a long glide', x: 125, z: 0, r: 22, y: 1 },
  ];
  const mesaEdge = (() => {   // QA: a spot facing the east face of the mesa (about 70°)
    const r = mesaR(0) + MESA.w + 2.5; return { x: MESA.x + r, z: MESA.z, dx: -1, dz: 0 };
  })();

  return { CELL, NONE, WALK, CLOUD_Y, FALL_Y, ISLANDS, TOWER, MESA, SPIRE, HILL, SPAWN, SUMMITS, mesaEdge, cols, trees, rocks,
    hAt, sample, query, dist, groundAt, islandF, H, build, tick, push, lodGrass, toon, paint, softTex, outline, WINDT, vis };
})();
