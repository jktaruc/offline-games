// Surface detail for toon materials: small generated tileable normal maps (height in alpha for cavity darkening) and a shader
// patch that applies them without needing UVs. Needs THREE. Games set DETAIL.cfg before building materials.
//   DETAIL.apply(mat, kind, { mode, scale, str, ao, rep, mask })
//   kind: rock | cobble | plank | bark | shingle | plaster | brick | bumpy | scale | weave
//   mode: 'world' (triplanar in world space: terrain, rocks, instanced things), 'obj' (triplanar in the mesh's own space: moving
//         monsters, so the pattern sticks to them), 'uv' (the mesh's UVs times rep: roofs, planks, walls)
//   scale: texture tiles per metre (world/obj); str: bump strength; ao: how dark the grooves get (0-1)
//   mask: GLSL that sets float dM (0-1) from vec3 dP (pattern position) and vec3 dN (world or object normal): where detail shows
// cfg.on false (Low quality) leaves materials untouched; cfg.res is the texture size (128 on phones, 256 elsewhere).
window.DETAIL = (() => {
  const touchy = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)),   // phones and iPads: off until verified on a real device (build 6 stuck on iOS Safari)
    cfg = { on: !touchy && !/[?&]nodetail/.test(location.search), res: 256 }, tex = {}, stats = { textures: 0, bytes: 0 };
  // ---------- tileable noise ----------
  const hash = (i, j, s) => { let h = (i * 374761393 + j * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const wrap = (a, P) => ((a % P) + P) % P;
  function vn(x, y, Px, Py, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const x0 = wrap(xi, Px), x1 = wrap(xi + 1, Px), y0 = wrap(yi, Py), y1 = wrap(yi + 1, Py);
    const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  // fractal noise over the unit tile: Px x Py lattice cells at the first octave
  function fbm(u, v, Px, Py, s, oct = 4) { let t = 0, a = 0.5, f = 1, n = 0; for (let o = 0; o < oct; o++) { t += a * vn(u * Px * f, v * Py * f, Px * f, Py * f, s + o * 17); n += a; a *= 0.5; f *= 2; } return t / n; }
  function vor(u, v, Gx, Gy, s) {   // tileable cellular noise: [F1, F2, cell id]
    const x = u * Gx, y = v * Gy, xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j, wx = wrap(cx, Gx), wy = wrap(cy, Gy), px = cx + 0.15 + 0.7 * hash(wx, wy, s), py = cy + 0.15 + 0.7 * hash(wx, wy, s + 7), d = Math.hypot(px - x, py - y);
      if (d < f1) { f2 = f1; f1 = d; id = hash(wx, wy, s + 13); } else if (d < f2) f2 = d;
    }
    return [f1, f2, id];
  }
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const fr = x => x - Math.floor(x);

  // ---------- height fields (u, v in 0..1; v runs up the surface for 'uv' and side faces) ----------
  const H = {
    rock(u, v) {   // layered strata: warped ledges, wide flat slabs split by short vertical joints, fine grain
      const w = fbm(u, v, 3, 3, 1) - 0.5, b = fr(v * 6 + w * 0.8 + (fbm(u, v, 6, 2, 9) - 0.5) * 0.3);
      const ledge = ss(0, 0.1, b) * (1 - 0.6 * b);
      const [f1, f2] = vor(u, v + w * 0.04, 3, 12, 3), crack = ss(0.0, 0.05, f2 - f1);
      return 0.55 * ledge + 0.22 * crack * (0.6 + 0.4 * fbm(u, v, 8, 8, 4)) + 0.23 * fbm(u, v, 24, 24, 5);
    },
    cobble(u, v) {   // rounded stones with deep joints
      const w = (fbm(u, v, 4, 4, 2) - 0.5) * 0.1, [f1, f2, id] = vor(u + w, v - w, 6, 6, 11), e = f2 - f1;
      return e < 0.06 ? 0.0 : Math.pow(ss(0.06, 0.4, e), 0.45) * (0.65 + 0.35 * id) + 0.07 * fbm(u, v, 16, 16, 6);
    },
    plank(u, v) {   // four boards across v, grain along u, a butt joint per board, the odd knot
      const N = 4, r = Math.floor(v * N), fy = fr(v * N), seam = fr(u + hash(r, 0, 21));
      const groove = ss(0, 0.07, fy) * ss(1, 0.93, fy) * ss(0, 0.012, seam) * ss(1, 0.988, seam);
      const grain = fbm(u, v, 2, 40, 23 + r, 3), kx = fr(u * 2 + hash(r, 1, 3)) - 0.5, ky = fy - 0.5, k = Math.exp(-(kx * kx * 90 + ky * ky * 40));
      return groove * (0.62 + 0.25 * grain + 0.08 * hash(r, 2, 5)) - k * 0.12 + 0.06 * Math.sin((grain + k) * 40);
    },
    bark(u, v) {   // vertical ridges that wander, broken by cross cracks
      const x = u * 9 + (fbm(u, v, 3, 2, 31) - 0.5) * 3, ridge = 1 - Math.abs(Math.sin(Math.PI * x));
      const brk = ss(0.02, 0.1, Math.abs(fr(v * 6 + hash(Math.floor(x) & 7, 0, 3)) - 0.5));
      return 0.55 * Math.pow(ridge, 0.6) * (0.6 + 0.4 * brk) + 0.3 * fbm(u, v, 18, 6, 33) + 0.15 * brk;
    },
    shingle(u, v) {   // staggered roof tiles with round bottoms; v runs up the roof
      const R = 8, r = Math.floor(v * R), fy = fr(v * R), fx = fr(u * 8 + (r % 2) * 0.5), cx = fx * 2 - 1;
      const edge = 0.32 * (1 - Math.sqrt(Math.max(0, 1 - cx * cx)));   // rounded lower edge
      const on = fy > edge ? 1 : 0, h = on ? 0.35 + 0.65 * (1 - (fy - edge) / (1 - edge)) : 0.25 * fy / Math.max(0.01, edge);
      const side = ss(0, 0.05, fx) * ss(1, 0.95, fx);
      return h * (0.75 + 0.25 * side) * (0.85 + 0.15 * hash(Math.floor(u * 8 + (r % 2) * 0.5) & 7, r, 41)) + 0.08 * fbm(u, v, 16, 16, 42);
    },
    plaster(u, v) { const [f1, f2] = vor(u, v, 4, 4, 51); return 0.7 * fbm(u, v, 5, 5, 52) + 0.2 * fbm(u, v, 20, 20, 53) + 0.1 * ss(0, 0.04, f2 - f1); },
    brick(u, v) {   // offset brick rows with mortar
      const R = 8, r = Math.floor(v * R), fy = fr(v * R), o = ((r + 1) % 2) * 0.5, fx = fr(u * 5 + o);   // lines up with STYLE.brickTex (5 per row)
      const m = ss(0, 0.12, fy) * ss(1, 0.88, fy) * ss(0, 0.07, fx) * ss(1, 0.93, fx);
      return m * (0.7 + 0.15 * hash(Math.floor(u * 5 + o) % 5, r, 61) + 0.15 * fbm(u, v, 12, 12, 62));
    },
    bumpy(u, v) { const [f1] = vor(u, v, 10, 10, 71); return 0.55 * (1 - ss(0, 0.6, f1)) + 0.45 * fbm(u, v, 12, 12, 72); },   // moss, soft lumpy skin
    scale(u, v) { const [f1, f2] = vor(u, v, 9, 9, 81); return 0.8 * Math.sqrt(ss(0, 0.3, f2 - f1)) + 0.2 * fbm(u, v, 16, 16, 82); },   // shell plates, hide
    weave(u, v) { const a = Math.sin(u * Math.PI * 48), b = Math.sin(v * Math.PI * 48); return 0.5 + 0.25 * (Math.floor(u * 24) + Math.floor(v * 24) & 1 ? a : b) + 0.25 * fbm(u, v, 8, 8, 91); },
  };
  const STR = { rock: 6, cobble: 5, plank: 4, bark: 5, shingle: 5, plaster: 2.5, brick: 4, bumpy: 3.5, scale: 4, weave: 2 };

  // ---------- textures: RGB normal (tangent space, +v up), A height ----------
  function texture(kind) {
    const key = kind + cfg.res; if (tex[key]) return tex[key];
    const N = cfg.res, h = new Float32Array(N * N), d = new Uint8Array(N * N * 4), fn = H[kind];
    let lo = 1e9, hi = -1e9;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = fn((i + 0.5) / N, (j + 0.5) / N); h[j * N + i] = x; if (x < lo) lo = x; if (x > hi) hi = x; }
    const sc = 1 / Math.max(1e-5, hi - lo), k = STR[kind] * N / 256;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const at = (a, b) => h[((b + N) % N) * N + (a + N) % N];
      const dx = (at(i + 1, j) - at(i - 1, j)) * sc * k, dy = (at(i, j + 1) - at(i, j - 1)) * sc * k, l = Math.hypot(dx, dy, 1), o = (j * N + i) * 4;
      d[o] = (-dx / l * 0.5 + 0.5) * 255; d[o + 1] = (-dy / l * 0.5 + 0.5) * 255; d[o + 2] = (1 / l * 0.5 + 0.5) * 255; d[o + 3] = (h[j * N + i] - lo) * sc * 255;
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    stats.textures++; stats.bytes += Math.round(N * N * 4 * 4 / 3);
    return (tex[key] = t);
  }

  // ---------- shader patch ----------
  const TRI = `
    #ifndef DET_TRI
    #define DET_TRI
    vec3 dTri(sampler2D t, vec3 p, vec3 n, float s, float k, out float hgt) {
      vec3 w = pow(abs(n), vec3(4.0)); w /= dot(w, vec3(1.0));
      vec4 tx = texture2D(t, p.zy * s), ty = texture2D(t, p.xz * s), tz = texture2D(t, p.xy * s);
      hgt = tx.a * w.x + ty.a * w.y + tz.a * w.z;
      vec3 nx = tx.xyz * 2.0 - 1.0, ny = ty.xyz * 2.0 - 1.0, nz = tz.xyz * 2.0 - 1.0;
      nx.xy *= k; ny.xy *= k; nz.xy *= k;
      nx = vec3(nx.xy + n.zy, abs(nx.z) * n.x); ny = vec3(ny.xy + n.xz, abs(ny.z) * n.y); nz = vec3(nz.xy + n.xy, abs(nz.z) * n.z);   // whiteout blend
      return normalize(nx.zyx * w.x + ny.xzy * w.y + nz.xyz * w.z);
    }
    #endif`;
  const COT = `
    #ifndef DET_COT
    #define DET_COT
    mat3 dCot(vec3 ep, vec3 N, vec2 uv) {
      vec3 q0 = dFdx(ep), q1 = dFdy(ep); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
      vec3 q1p = cross(q1, N), q0p = cross(N, q0), T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
      float det = max(dot(T, T), dot(B, B)); return mat3(T * (det == 0.0 ? 0.0 : inversesqrt(det)), B * (det == 0.0 ? 0.0 : inversesqrt(det)), N);
    }
    #endif`;
  function apply(mat, kind, o = {}) {
    if (!cfg.on || !mat || !H[kind]) return mat;
    const mode = o.mode || 'world', s = (o.scale || 0.5).toFixed(4), k = (o.str ?? 1).toFixed(3), ao = (o.ao ?? 0.35).toFixed(3), rep = o.rep || [1, 1];
    const n = mat.userData.detN = (mat.userData.detN || 0) + 1, t = texture(kind), mask = o.mask || 'dM = 1.0;', prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.onBeforeCompile = (sh, r) => {
      if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, r);
      sh.uniforms['uDet' + n] = { value: t };
      const V = mode === 'world' ? `vec4 dw4${n} = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
          dw4${n} = instanceMatrix * dw4${n};
          #endif
          vDP${n} = (modelMatrix * dw4${n}).xyz;` : mode === 'obj' ? `vDP${n} = transformed; vDN${n} = objectNormal;` : '';
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vDP${n}; varying vec3 vDN${n};`)
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + V);
      if (mode === 'uv') { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vDU${n};`).replace('#include <project_vertex>', `#include <project_vertex>\nvDU${n} = uv;`); }
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D uDet${n}; varying vec3 vDP${n}; varying vec3 vDN${n}; ${mode === 'uv' ? `varying vec2 vDU${n};` : (n === 1 ? 'uniform mat3 normalMatrix;' : '')}
        ${mode === 'uv' ? COT : TRI}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float dH = 1.0, dM = 1.0;
          ${mode === 'world' ? `vec3 dN = normalize((vec4(normal, 0.0) * viewMatrix).xyz); vec3 dP = vDP${n}; ${mask}
            vec3 dW = dTri(uDet${n}, dP, dN, ${s}, ${k} * dM, dH); normal = normalize((viewMatrix * vec4(dW, 0.0)).xyz);`
          : mode === 'obj' ? `vec3 dN = normalize(vDN${n}); vec3 dP = vDP${n}; ${mask}
            vec3 dO = dTri(uDet${n}, dP, dN, ${s}, ${k} * dM, dH); normal = normalize(normalMatrix * dO); normal *= faceDirection;`
          : `vec3 dP = vec3(vDU${n}, 0.0), dN = vec3(0.0, 0.0, 1.0); ${mask}
            vec4 dT = texture2D(uDet${n}, vDU${n} * vec2(${rep[0].toFixed(3)}, ${rep[1].toFixed(3)})); dH = dT.a;
            vec3 tn = dT.xyz * 2.0 - 1.0; tn.xy *= ${k} * dM; normal = normalize(dCot(-vViewPosition, normal, vDU${n}) * tn);`}
          diffuseColor.rgb *= mix(1.0, mix(1.0 - ${ao}, 1.0, smoothstep(0.08, 0.6, dH)), dM);
        }`);
    };
    const dk = [kind, mode, s, k, ao, rep.join('x'), mask].join('/');
    mat.customProgramCacheKey = () => key + '|det' + dk;
    return mat;
  }
  // ---------- merge static meshes: one draw per material (and shadow flag) under root; subtrees with userData.keep stay as they are ----------
  function merge(root) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), groups = new Map(), m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3();
    const walk = o => { if (o.userData.keep) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && o.geometry.attributes.normal) {
      const k = o.material.uuid + (o.castShadow ? 's' : ''); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } for (const c of o.children) walk(c); };
    walk(root);
    let before = 0, after = 0;
    for (const list of groups.values()) {
      before += list.length; if (list.length < 2) { after++; continue; }
      const uv = list.every(o => o.geometry.attributes.uv), pos = [], nor = [], uvs = [];
      for (const o of list) {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
        m4.multiplyMatrices(inv, o.matrixWorld); n3.getNormalMatrix(m4); const v = new THREE.Vector3();
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
          if (uv) uvs.push(U.getX(i), U.getY(i));
        }
        if (m4.determinant() < 0) for (let i = pos.length - P.count * 3; i < pos.length; i += 9) for (let c = 0; c < 3; c++) { const t = pos[i + 3 + c]; pos[i + 3 + c] = pos[i + 6 + c]; pos[i + 6 + c] = t; }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; root.add(m); after++;
      for (const o of list) {   // children (kept or merged later) move to an empty stand-in with the same transform
        const par = o.parent; if (o.children.length) { const e = new THREE.Object3D(); e.position.copy(o.position); e.quaternion.copy(o.quaternion); e.scale.copy(o.scale); for (const c of [...o.children]) e.add(c); par.add(e); }
        par.remove(o);
      }
    }
    return { before, after };
  }
  return { cfg, apply, texture, stats, H, merge };
})();
