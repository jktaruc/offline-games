// Trees (GPU instanced, 3-level LOD: full mesh / reduced mesh / impostor), wind, grass and leaf litter near the viewer.
import * as THREE from './vendor/three-bundle.min.js';

/* ---------------- leaf-card textures drawn at runtime (original artwork, no external assets) ---------------- */
function leafCard(kind) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  let s = { euc: 5, fig: 9, mel: 13 }[kind]; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const leaf = (x, y, ang, len, wid, col, curve) => {
    g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(wid, len * 0.35 + curve, curve * 0.6, len); g.quadraticCurveTo(-wid, len * 0.4 + curve, 0, 0);
    g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(40,40,20,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(curve * 0.2, len * 0.5, curve * 0.6, len); g.stroke(); g.restore();
  };
  const twig = (x0, y0, x1, y1) => { g.strokeStyle = '#6b5a45'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  if (kind === 'euc') {         // eucalypt: lanceolate, sickle-shaped, pendulous, dull grey-green, sparse clusters
    for (let k = 0; k < 7; k++) {
      const bx = 60 + r() * 390, by = 40 + r() * 120; twig(S / 2, S * 0.05, bx, by);
      for (let i = 0; i < 9; i++) {
        const hue = 78 + r() * 26, sat = 18 + r() * 18, lig = 34 + r() * 16;
        leaf(bx + (r() - .5) * 60, by + r() * 60, (r() - .5) * 0.9 + (r() < .5 ? -0.25 : 0.25), 120 + r() * 120, 13 + r() * 8, `hsl(${hue},${sat}%,${lig}%)`, (r() - .5) * 60);
      }
    }
  } else if (kind === 'fig') {   // Moreton Bay / Port Jackson fig: large elliptic glossy dark leaves, dense
    for (let i = 0; i < 46; i++) {
      const hue = 95 + r() * 25, lig = 18 + r() * 14;
      leaf(40 + r() * 430, 30 + r() * 400, r() * 6.28, 70 + r() * 50, 34 + r() * 14, `hsl(${hue},${35 + r() * 20}%,${lig}%)`, (r() - .5) * 20);
    }
  } else {                       // melaleuca (paperbark): small narrow leaves, dense, mid green
    for (let i = 0; i < 140; i++) {
      const hue = 85 + r() * 25, lig = 28 + r() * 14;
      leaf(30 + r() * 450, 30 + r() * 420, r() * 6.28, 34 + r() * 26, 6 + r() * 4, `hsl(${hue},${28 + r() * 15}%,${lig}%)`, (r() - .5) * 10);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------------- wind (shared) ---------------- */
// fade: optional (x, y, z, radius) — foliage within `radius` of that point dithers away (games use it to keep a perched animal visible). Off when radius = 0.
export const wind = { time: { value: 0 }, strength: { value: 1 }, fade: { value: new THREE.Vector4(0, 0, 0, 0) } };
function addWind(mat, amount, leaves, wind) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.wTime = wind.time; sh.uniforms.wStr = wind.strength;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float wTime, wStr;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
 vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
#else
 vec3 ip = vec3(0.0);
#endif
 float hgt = max(0.0, transformed.y);
 float ph = dot(ip.xz, vec2(0.11, 0.07));
 float sway = (sin(wTime * 0.9 + ph) * 0.6 + sin(wTime * 2.1 + ph * 1.7) * 0.25) * wStr;
 transformed.x += sway * ${amount.toFixed(4)} * hgt * hgt;
 transformed.z += sway * ${(amount * 0.6).toFixed(4)} * hgt * hgt;
 ${leaves ? 'transformed += normal * sin(wTime * 5.0 + dot(transformed, vec3(1.3, 0.7, 1.1))) * 0.04 * wStr;' : ''}`);
  };
  if (leaves) {        // inner and lower foliage is darker (crown self-shading, cheap stand-in for AO)
    const p2 = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => { p2(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCrown;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCrown = clamp(0.5 + length(position.xz) / 9.0 * 0.35 + (position.y - 9.0) / 22.0, 0.45, 1.05);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCrown;').replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= vCrown; reflectedLight.directDiffuse *= mix(1.0, vCrown, 0.6);');
      // near-viewer fade (dithered) so leaves next to a perched animal or the camera don't fill the screen
      sh.uniforms.wFade = wind.fade;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFadeW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_INSTANCING\n vFadeW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n vFadeW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 wFade; varying vec3 vFadeW;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (wFade.w > 0.0) { float fk = smoothstep(wFade.w * 0.45, wFade.w, distance(vFadeW, wFade.xyz)); if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > fk) discard; }');
    };
  }
  mat.customProgramCacheKey = () => 'wind' + amount + leaves;
}

/* ---------------- trees ---------------- */
const TYPES = ['gum_tall', 'gum_med', 'fig', 'paperbark', 'gum_spread'];
const NT = TYPES.length;
export class Trees {
  constructor(scene, renderer, gltfs, barkTex, data, H, preset, breeze = wind) {
    this.scene = scene; this.preset = preset; this.H = H;
    this.list = data.trees.map(([x, z, t, s, r]) => ({ x, z, t, s, r, y: H(x, z) - 0.15 }));
    this.colliders = this.list.map(o => ({ x: o.x, z: o.z, r: [0.45, 0.35, 1.0, 0.35, 0.6][o.t] * o.s }));
    if (barkTex.leafEuc) { barkTex.leafEuc.wrapS = barkTex.leafEuc.wrapT = THREE.ClampToEdgeWrapping; }
    const leafTex = { euc: barkTex.leafEuc || leafCard('euc'), fig: leafCard('fig'), mel: leafCard('mel') };
    const leafKind = ['euc', 'euc', 'fig', 'mel', 'euc'];
    const isGum = t => t === 0 || t === 1 || t === 4;
    const barkMats = TYPES.map((_, t) => {
      const fig = t === 2, m = new THREE.MeshStandardMaterial({ map: fig ? barkTex.fig : barkTex.gum, normalMap: preset.normalMaps ? (fig ? barkTex.figN : barkTex.gumN) : null, color: fig ? 0x9c9890 : [0xf4efe4, 0xeee8da, 0, 0xc9c0b0, 0xe8e0d0][t], roughness: 0.9 });
      addWind(m, 0.0009, false, breeze); return m;
    });
    const leafMats = TYPES.map((_, t) => {
      const m = new THREE.MeshStandardMaterial({ map: leafTex[leafKind[t]], alphaTest: 0.42, side: THREE.DoubleSide, roughness: t === 2 ? 0.55 : 0.82, color: isGum(t) ? 0xffffff : [0, 0, 0xd2d8c2, 0xc2c8aa][t], alphaToCoverage: preset.msaa });
      addWind(m, 0.0016, true, breeze); return m;
    });
    this.meshes = [];         // [type][lod] -> {bark, leaves}
    const mk = (geo, mat, cap, cast) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.castShadow = cast; m.receiveShadow = preset.shadows >= 2048; m.frustumCulled = false; scene.add(m); return m; };
    const counts = TYPES.map(() => 0); for (const o of this.list) counts[o.t]++;
    TYPES.forEach((name, t) => {
      this.meshes[t] = [0, 1].map(lod => {
        if (!counts[t]) return { bark: mk(new THREE.BufferGeometry(), barkMats[t], 0, false), leaves: mk(new THREE.BufferGeometry(), leafMats[t], 0, false), cap: 0 };
        const root = gltfs[name + (lod ? '_lo' : '')].scene; const part = {};
        root.traverse(o => { if (o.isMesh) part[o.name.startsWith('leaves') ? 'leaves' : 'bark'] = o.geometry; });
        const cap = Math.min(counts[t], lod ? 1400 : 500);
        const cast = preset.shadows > 0 && (lod === 0 || preset.shadows >= 2048);
        return { bark: mk(part.bark, barkMats[t], cap, cast), leaves: mk(part.leaves, leafMats[t], cap, cast), cap };
      });
    });
    this.buildImpostors(renderer, gltfs, barkMats, leafMats);
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.sc = new THREE.Vector3();
    this.frustum = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.acc = 1;
    this.sphere = new THREE.Sphere();
  }
  buildImpostors(renderer, gltfs, barkMats, leafMats) {
    // render each species once into an atlas (4 columns), lit neutrally; tinted by daylight at draw time
    const CW = 256, CH = 512, rt = new THREE.WebGLRenderTarget(CW * NT, CH, { samples: 4 });
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xdfe8f5, 0x6b6450, 1.4)); const d = new THREE.DirectionalLight(0xfff4e6, 2.4); d.position.set(0.4, 1, 0.8); sc.add(d);
    const prevTarget = renderer.getRenderTarget(), prevClear = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha(), prevTM = renderer.toneMapping;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.toneMapping = THREE.NoToneMapping;
    this.impSize = [];
    TYPES.forEach((name, t) => {
      const grp = new THREE.Group(); gltfs[name].scene.traverse(o => { if (o.isMesh) grp.add(new THREE.Mesh(o.geometry, o.name.startsWith('leaves') ? leafMats[t] : barkMats[t])); });
      sc.add(grp); const bb = new THREE.Box3().setFromObject(grp), sz = bb.getSize(new THREE.Vector3());
      const half = Math.max(sz.y / 2, Math.max(sz.x, sz.z) / 2 * CH / CW) * 1.02, cy = (bb.min.y + bb.max.y) / 2;
      const cam = new THREE.OrthographicCamera(-half * CW / CH, half * CW / CH, half, -half, 0.1, 300); cam.position.set(0, cy, 120); cam.lookAt(0, cy, 0);
      renderer.setViewport(t * CW, 0, CW, CH); renderer.setScissor(t * CW, 0, CW, CH); renderer.setScissorTest(true); renderer.render(sc, cam);
      this.impSize[t] = { w: half * 2 * CW / CH, h: half * 2, cy, bottom: cy - half };
      sc.remove(grp);
    });
    renderer.setScissorTest(false); renderer.setRenderTarget(prevTarget); renderer.setClearColor(prevClear, prevAlpha); renderer.toneMapping = prevTM;
    renderer.setViewport(0, 0, renderer.domElement.width / renderer.getPixelRatio(), renderer.domElement.height / renderer.getPixelRatio());
    this.atlas = rt.texture;
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
    const n = this.list.length;
    const cell = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); geo.setAttribute('aCell', cell);
    const mat = new THREE.MeshBasicMaterial({ map: this.atlas, alphaTest: 0.45, color: 0xffffff, side: THREE.DoubleSide });
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCell;')
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = vec2((uv.x + aCell) * ${(1 / NT).toFixed(6)}, uv.y);\n#endif`)
        .replace('#include <project_vertex>', `
 vec3 ctr = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vec3 scl = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), 1.0);
 vec3 toCam = cameraPosition - ctr; toCam.y = 0.0; vec3 fw = normalize(toCam); vec3 rt = vec3(fw.z, 0.0, -fw.x);
 vec3 wp = ctr + rt * position.x * scl.x + vec3(0.0, 1.0, 0.0) * position.y * scl.y;
 vec4 mvPosition = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mvPosition;`);
    };
    mat.customProgramCacheKey = () => 'impostor';
    this.imp = new THREE.InstancedMesh(geo, mat, n); this.imp.count = 0; this.imp.frustumCulled = false; this.scene.add(this.imp);
    this.impCell = cell;
  }
  setDaylight(day, night) { this.imp.material.color.setScalar(0.18 + 0.82 * day).lerp(new THREE.Color(0.25, 0.3, 0.42), night * 0.3); }
  update(camera, dt, force = false) {
    this.acc += dt; if (this.acc < 0.3 && !force) return; this.acc = 0;
    const P = this.preset, cp = camera.position;
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pm);
    const used = this.meshes.map(l => l.map(() => 0)); let ni = 0;
    for (const o of this.list) {
      const d = Math.hypot(o.x - cp.x, o.z - cp.z); if (d > P.treeFar) continue;
      this.sphere.center.set(o.x, o.y + 8 * o.s, o.z); this.sphere.radius = 14 * o.s;
      if (!this.frustum.intersectsSphere(this.sphere)) continue;
      let lod = d < P.treeHi ? 0 : d < P.treeLo ? 1 : 2;
      if (lod < 2 && used[o.t][lod] >= this.meshes[o.t][lod].cap) lod = lod === 0 && used[o.t][1] < this.meshes[o.t][1].cap ? 1 : 2;
      if (lod < 2) {
        this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, o.r); this.v.set(o.x, o.y, o.z); this.sc.setScalar(o.s);
        this.m4.compose(this.v, this.q, this.sc); const i = used[o.t][lod]++, m = this.meshes[o.t][lod];
        m.bark.setMatrixAt(i, this.m4); m.leaves.setMatrixAt(i, this.m4);
      } else {
        const sz = this.impSize[o.t]; this.v.set(o.x, o.y + sz.bottom * o.s, o.z); this.sc.set(sz.w * o.s, sz.h * o.s, 1);
        this.m4.compose(this.v, this.q.identity(), this.sc); this.imp.setMatrixAt(ni, this.m4); this.impCell.setX(ni, o.t); ni++;
      }
    }
    this.meshes.forEach((l, t) => l.forEach((m, lod) => { for (const k of ['bark', 'leaves']) { m[k].count = used[t][lod]; m[k].instanceMatrix.needsUpdate = true; } }));
    this.imp.count = ni; this.imp.instanceMatrix.needsUpdate = true; this.impCell.needsUpdate = true;
    this.stats = { hi: used.reduce((a, l) => a + l[0], 0), lo: used.reduce((a, l) => a + l[1], 0), imp: ni };
  }
}

/* ---------------- grass blades and fallen leaves near the viewer ---------------- */
export class Grass {
  constructor(scene, H, splatSampler, preset, waterLevel) {
    this.H = H; this.splat = splatSampler; this.preset = preset; this.water = waterLevel;
    const per = preset.grass; this.tile = 12; this.R = 1;              // 3x3 tiles of 12 m around the viewer
    this.perTile = per; const n = per * 9;
    // blade: 3 segments, tapered, slightly curved
    const g = new THREE.BufferGeometry(), P = [], I = [], U = [];
    const segs = 2; for (let i = 0; i <= segs; i++) { const t = i / segs, w = 0.011 * (1 - t * 0.8); P.push(-w, t, 0, w, t, 0); U.push(0, t, 1, t); }
    for (let i = 0; i < segs; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide, vertexColors: false });
    this.uCam = { value: new THREE.Vector3() };
    mat.onBeforeCompile = sh => {
      sh.uniforms.wTime = wind.time; sh.uniforms.camP = this.uCam;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float wTime; uniform vec3 camP; varying float vT; varying float vTint;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
 vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
 float d = distance(ip.xz, camP.xz); float fade = 1.0 - smoothstep(${(this.tile * 1.05).toFixed(1)}, ${(this.tile * 1.45).toFixed(1)}, d);
 float t = transformed.y; vT = t; vTint = fract(sin(dot(ip.xz, vec2(12.9898,78.233)))*43758.5);
 transformed.y *= fade;
 float b = sin(wTime * 1.7 + ip.x * 0.35 + ip.z * 0.21) * 0.5 + 0.5;
 transformed.x += (0.02 + 0.03 * b) * t * t; transformed.z += 0.01 * sin(wTime * 2.3 + ip.z) * t * t;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT; varying float vTint;')
        .replace('#include <color_fragment>', `#include <color_fragment>
 vec3 base = mix(vec3(0.16, 0.20, 0.08), vec3(0.23, 0.26, 0.11), vTint);
 vec3 tip = mix(vec3(0.42, 0.44, 0.20), vec3(0.52, 0.47, 0.25), vTint);
 diffuseColor.rgb *= mix(base, tip, vT) * 0.95;`);
    };
    mat.customProgramCacheKey = () => 'grass';
    this.mesh = new THREE.InstancedMesh(g, mat, n); this.mesh.frustumCulled = false; this.mesh.receiveShadow = preset.shadows >= 2048; scene.add(this.mesh);
    // fallen eucalypt leaves (flat cards) under trees, near the viewer
    const lg = new THREE.PlaneGeometry(0.11, 0.035); lg.rotateX(-Math.PI / 2);
    this.leaves = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.9, side: THREE.DoubleSide }), Math.floor(n / 3));
    this.leaves.frustumCulled = false; scene.add(this.leaves);
    let s = 3; this.rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.offsets = Array.from({ length: per }, () => [this.rnd() * this.tile, this.rnd() * this.tile, 0.06 + this.rnd() * 0.1, this.rnd() * 6.28]);
    this.lastTile = '';
  }
  update(pos) {
    this.uCam.value.copy(pos);
    const tx = Math.floor(pos.x / this.tile), tz = Math.floor(pos.z / this.tile), key = tx + ',' + tz;
    if (key === this.lastTile) return; this.lastTile = key;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(); let k = 0, kl = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const ox = (tx + i) * this.tile, oz = (tz + j) * this.tile;
      for (const [dx, dz, h, r] of this.offsets) {
        const x = ox + dx, z = oz + dz, sp = this.splat(x, z);
        if (!sp) continue;
        const y = this.H(x, z);
        const lawn = 1 - Math.max(sp[0], sp[1], sp[2]);
        if (sp[3] > 0.45 && kl < this.leaves.count && ((dx * 7.1 + dz) % 1) < 0.35) { q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r); m.compose(v.set(x, y + 0.02, z), q, s.set(1, 1, 1)); this.leaves.setMatrixAt(kl++, m); }
        if (lawn < 0.6 || y < this.water + 0.3) continue;
        const hh = h * (1 - sp[3] * 0.7);
        q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r); m.compose(v.set(x, y - 0.02, z), q, s.set(1, hh, 1)); this.mesh.setMatrixAt(k++, m);
      }
    }
    this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = true;
    this.leaves.count = kl; this.leaves.instanceMatrix.needsUpdate = true;
  }
}
