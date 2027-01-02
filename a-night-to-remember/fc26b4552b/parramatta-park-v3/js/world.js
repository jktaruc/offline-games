// Terrain, water, sky/atmosphere and data-driven generic structures for Parramatta Park v3.
import * as THREE from './vendor/three-bundle.min.js';
import { Sky } from './vendor/three-bundle.min.js';
import { sunPosition, sunDirection } from './sun.js';

/* ------------------------------------------------------------------ heights */
export class HeightField {
  constructor(meta, buf) {
    Object.assign(this, meta);
    this.data = new Uint16Array(buf);
  }
  sample(x, z) {                                   // bilinear; samples sit at cell centres
    const u = (x - this.x0) / this.px - 0.5, v = (z - this.z0) / this.px - 0.5;
    const i = Math.max(0, Math.min(this.w - 1.001, u)), j = Math.max(0, Math.min(this.h - 1.001, v));
    const i0 = Math.floor(i), j0 = Math.floor(j), a = i - i0, b = j - j0, w = this.w, d = this.data;
    const h00 = d[j0 * w + i0], h10 = d[j0 * w + i0 + 1], h01 = d[(j0 + 1) * w + i0], h11 = d[(j0 + 1) * w + i0 + 1];
    return this.base + this.scale * ((h00 * (1 - a) + h10 * a) * (1 - b) + (h01 * (1 - a) + h11 * a) * b);
  }
  contains(x, z, m = 0) { return x > this.x0 + this.px + m && z > this.z0 + this.px + m && x < this.x0 + (this.w - 1) * this.px - m && z < this.z0 + (this.h - 1) * this.px - m; }
}
export function makeHeight(slice, park) {
  return (x, z) => slice.contains(x, z) ? slice.sample(x, z) : park.sample(x, z);
}

/* ------------------------------------------------------------------ textures */
export function texLoader(manager, base, opts) {
  const L = new THREE.TextureLoader(manager);
  const cache = {};
  return (name, srgb = true, repeat = true) => {
    const key = name + srgb;
    if (cache[key]) return cache[key];
    const t = L.load(`${base}${name}?v=${opts.build}`);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = opts.anisotropy;
    return (cache[key] = t);
  };
}

/* ------------------------------------------------------------------ terrain */
function gridGeometry(hf, step, x0, z0, x1, z1, push = null, skipQuad = null) {
  const cols = Math.floor((x1 - x0) / (hf.px * step)) + 1, rows = Math.floor((z1 - z0) / (hf.px * step)) + 1;
  const pos = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + c * hf.px * step, z = z0 + r * hf.px * step, k = r * cols + c;
    let y = hf.sample(x, z); if (push) y += push(x, z);
    pos.set([x, y, z], k * 3); uv.set([(x - x0) / (x1 - x0), (z - z0) / (z1 - z0)], k * 2);
  }
  const idx = new Uint32Array((cols - 1) * (rows - 1) * 6); let n = 0;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
    if (skipQuad && skipQuad(pos[a * 3], pos[a * 3 + 2], pos[e * 3], pos[e * 3 + 2])) continue;
    idx.set([a, d, b, b, d, e], n); n += 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx.subarray(0, n), 1));
  g.computeVertexNormals();
  return g;
}

// Splat-blended PBR ground for the vertical slice. Splat channels: R gravel (compacted paths), G asphalt/concrete, B river mud, A leaf litter.
export function buildSliceTerrain(hf, splatTex, tex, preset, noiseTex) {
  const bounds = [hf.x0 + hf.px, hf.z0 + hf.px, hf.x0 + (hf.w - 1) * hf.px, hf.z0 + (hf.h - 1) * hf.px];
  const geo = gridGeometry(hf, preset.terrainStep, ...bounds);
  const useN = preset.normalMaps;
  const T = k => tex(`${k}_d.jpg`);
  const N = k => tex(`${k}_n.jpg`, false);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, map: T('grass') });
  if (useN) { mat.normalMap = N('grass'); mat.normalScale.set(0.9, 0.9); }
  const u = {
    splat: { value: splatTex }, noiseT: { value: noiseTex },
    tGrass2: { value: T('grass2') }, tGravel: { value: T('gravel') }, tAsphalt: { value: T('asphalt') },
    tMud: { value: T('riverbank') }, tLitter: { value: T('litter') },
    nGravel: { value: useN ? N('gravel') : null }, nAsphalt: { value: useN ? N('asphalt') : null },
    nMud: { value: useN ? N('riverbank') : null }, nLitter: { value: useN ? N('litter') : null },
    wetLevel: { value: 0 },
  };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec2 vSp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz; vSp = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP; varying vec2 vSp;
uniform sampler2D splat, noiseT, tGrass2, tGravel, tAsphalt, tMud, tLitter;
${useN ? 'uniform sampler2D nGravel, nAsphalt, nMud, nLitter;' : ''}
vec4 SPL; float MAC;`)
      .replace('#include <map_fragment>', `
SPL = texture2D(splat, vSp);
MAC = texture2D(noiseT, vWP.xz * 0.0045).r * 0.65 + texture2D(noiseT, vWP.xz * 0.021).r * 0.35;
vec2 gu = vWP.xz * 0.28;
vec3 g1 = texture2D(map, gu).rgb, g2 = texture2D(tGrass2, vWP.xz * 0.19 + 0.31).rgb;
vec3 col = mix(g1, g2, smoothstep(0.42, 0.68, MAC));
col *= mix(0.86, 1.08, MAC);
col = mix(col, texture2D(tLitter, vWP.xz * 0.35).rgb, SPL.a * 0.85);
col = mix(col, texture2D(tMud, vWP.xz * 0.3).rgb, SPL.b);
col = mix(col, texture2D(tGravel, vWP.xz * 0.42).rgb * vec3(1.04, 1.0, 0.94), SPL.r);
col = mix(col, texture2D(tAsphalt, vWP.xz * 0.22).rgb * 0.92, SPL.g);
diffuseColor.rgb *= col;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness;
roughnessFactor = mix(roughnessFactor, 0.88, SPL.g); roughnessFactor = mix(roughnessFactor, 0.72, SPL.b * smoothstep(5.2, 4.5, vWP.y));`)
      .replace('#include <normal_fragment_maps>', useN ? `
vec3 mapN = texture2D(normalMap, vWP.xz * 0.28).xyz * 2.0 - 1.0;
mapN = mix(mapN, texture2D(nLitter, vWP.xz * 0.35).xyz * 2.0 - 1.0, SPL.a * 0.8);
mapN = mix(mapN, texture2D(nMud, vWP.xz * 0.3).xyz * 2.0 - 1.0, SPL.b);
mapN = mix(mapN, texture2D(nGravel, vWP.xz * 0.42).xyz * 2.0 - 1.0, SPL.r);
mapN = mix(mapN, texture2D(nAsphalt, vWP.xz * 0.22).xyz * 2.0 - 1.0, SPL.g);
mapN.xy *= normalScale; normal = normalize(tbn * mapN);` : '#include <normal_fragment_maps>');
  };
  mat.customProgramCacheKey = () => 'sliceTerrain' + useN;
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true; m.name = 'terrain-slice';
  return m;
}

// Whole-park context terrain (5 m DEM) with OSM-painted albedo; pushed under the slice to avoid z-fighting.
export function buildParkTerrain(hf, slice, groundTex, groundMeta, tex, preset) {
  const [sx0, sz0, sx1, sz1] = [slice.x0 + 6, slice.z0 + 6, slice.x0 + (slice.w - 1) * slice.px - 6, slice.z0 + (slice.h - 1) * slice.px - 6];
  // drop context-terrain quads that lie entirely under the detailed slice (overlap strip keeps the seam closed)
  const skip = (ax, az, bx, bz) => ax > sx0 && bx < sx1 && az > sz0 && bz < sz1;
  const x1 = hf.x0 + (hf.w - 1) * hf.px, z1 = hf.z0 + (hf.h - 1) * hf.px;
  const geo = gridGeometry(hf, preset.parkStep, hf.x0 + hf.px, hf.z0 + hf.px, x1, z1, null, skip);
  const uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - groundMeta.x0) / groundMeta.w, (p.getZ(i) - groundMeta.z0) / groundMeta.h);
  groundTex.colorSpace = THREE.SRGBColorSpace; groundTex.flipY = true;
  const mat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
  const det = tex('grass_d.jpg');
  mat.onBeforeCompile = sh => {
    sh.uniforms.det = { value: det };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D det;')
      .replace('#include <map_fragment>', `vec4 sampledDiffuseColor = texture2D(map, vec2(vMapUv.x, 1.0 - vMapUv.y));
diffuseColor *= sampledDiffuseColor; diffuseColor.rgb *= mix(vec3(1.0), texture2D(det, vW*0.25).rgb*2.1, 0.55);`);
  };
  mat.customProgramCacheKey = () => 'parkTerrain';
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = preset.shadows > 0; m.name = 'terrain-park';
  return m;
}

/* ------------------------------------------------------------------ noise textures */
export function noiseTexture(size = 256, seed = 7) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const grid = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
  const oct = [[4, .5], [8, .25], [16, .15], [32, .1]].map(([n, w]) => [n, w, grid(n)]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0;
    for (const [n, w, a] of oct) {
      const fx = x / size * n, fy = y / size * n, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, t = fy - j;
      const sm = k => k * k * (3 - 2 * k), A = (ii, jj) => a[((jj + n) % n) * n + ((ii + n) % n)];
      v += w * ((A(i, j) * (1 - sm(u)) + A(i + 1, j) * sm(u)) * (1 - sm(t)) + (A(i, j + 1) * (1 - sm(u)) + A(i + 1, j + 1) * sm(u)) * sm(t));
    }
    const k = (y * size + x) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = v * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  return t;
}
export function waterNormalTexture(size = 256) {      // tileable normal map from summed sine waves
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  const waves = []; let s = 3; const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 18; i++) waves.push([1 + Math.floor(r() * 9), Math.floor(r() * 9) - 4, r() * 6.28, 0.4 + r()]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = 0, dy = 0;
    for (const [kx, ky, ph, a] of waves) { const t = (kx * x + ky * y) / size * 6.2832 + ph, c2 = Math.cos(t) * a / (kx + Math.abs(ky)); dx += c2 * kx; dy += c2 * ky; }
    const n = new THREE.Vector3(-dx * 0.18, -dy * 0.18, 1).normalize(), k = (y * size + x) * 4;
    img.data[k] = (n.x * 0.5 + 0.5) * 255; img.data[k + 1] = (n.y * 0.5 + 0.5) * 255; img.data[k + 2] = (n.z * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  return t;
}

/* ------------------------------------------------------------------ water */
export function buildWater(rings, level, normalTex) {
  const shapes = rings.map(r => new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z))));
  const geo = new THREE.ShapeGeometry(shapes, 4); geo.rotateX(-Math.PI / 2); geo.translate(0, level, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x343422, roughness: 0.28, metalness: 0.0, normalMap: normalTex, envMapIntensity: 0.32 });
  mat.normalScale.set(0.32, 0.32);
  const u = { time: { value: 0 } };
  mat.onBeforeCompile = sh => {
    sh.uniforms.time = u.time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWxz;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWxz=(modelMatrix*vec4(transformed,1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWxz; uniform float time;')
      .replace('#include <normal_fragment_maps>', `
vec3 n1 = texture2D(normalMap, vWxz*0.045 + vec2(time*0.012, time*0.004)).xyz*2.0-1.0;
vec3 n2 = texture2D(normalMap, vWxz*0.11 - vec2(time*0.006, -time*0.015)).xyz*2.0-1.0;
vec3 mapN = normalize(vec3(n1.xy + n2.xy*0.6, n1.z*n2.z)); mapN.xy *= normalScale;
normal = normalize(tbn * mapN);`)
      // turbid urban river: slightly brighter olive body colour at grazing angles is handled by Fresnel env reflection
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.85 + 0.15*sin(vWxz.x*0.01+vWxz.y*0.013);');
  };
  mat.customProgramCacheKey = () => 'water';
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = 'water';
  m.userData.uniforms = u;
  return m;
}

/* ------------------------------------------------------------------ sky, sun, atmosphere */
export class Atmosphere {
  constructor(renderer, scene, preset) {
    this.renderer = renderer; this.scene = scene; this.preset = preset;
    this.sky = new Sky(); this.sky.scale.setScalar(4500); scene.add(this.sky);
    const su = this.sky.material.uniforms;
    su.turbidity.value = 3.2; su.rayleigh.value = 1.1; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.82;
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.name = 'sun';
    this.sun.castShadow = preset.shadows > 0;
    if (preset.shadows) {
      this.sun.shadow.mapSize.set(preset.shadows, preset.shadows);
      const R = preset.shadowRange; Object.assign(this.sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 900 });
      this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.04;
    }
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xbcd3ec, 0x5d5a3e, 0.5); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xb9c8d6, preset.fog);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene(); this.envSky = new Sky(); this.envSky.scale.setScalar(1000); this.envScene.add(this.envSky);
    this.stars = this.makeStars(); scene.add(this.stars);
    this.clouds = preset.clouds ? this.makeClouds() : null; if (this.clouds) scene.add(this.clouds);
    this.dir = new THREE.Vector3(); this.night = 0;
  }
  makeStars() {
    const n = 1400, p = new Float32Array(n * 3); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const a = r() * 6.283, e = Math.asin(r() * 0.98 + 0.02); p.set([Math.cos(a) * Math.cos(e) * 3000, Math.sin(e) * 3000, Math.sin(a) * Math.cos(e) * 3000], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 }));
    m.frustumCulled = false; m.renderOrder = -1; return m;
  }
  makeClouds() {
    const geo = new THREE.PlaneGeometry(9000, 9000, 1, 1); geo.rotateX(Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      uniforms: { time: { value: 0 }, sunCol: { value: new THREE.Color(1, 1, 1) }, shade: { value: new THREE.Color(0.7, 0.74, 0.8) }, cover: { value: 0.46 } },
      vertexShader: 'varying vec2 vP; varying float vD; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vP=w.xz; vD=length(w.xz-cameraPosition.xz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec2 vP; varying float vD; uniform float time, cover; uniform vec3 sunCol, shade;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=0.5;}return v;}
void main(){ vec2 p=vP*0.0011+vec2(time*0.004,time*0.0017); float d=fbm(p); float c=smoothstep(cover,cover+0.22,d);
 float edge=1.0-smoothstep(1500.0,4200.0,vD); float l=fbm(p*1.7+0.3);
 vec3 col=mix(shade, sunCol, smoothstep(0.35,0.75,l)); gl_FragColor=vec4(col, c*0.85*edge);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    });
    const m = new THREE.Mesh(geo, mat); m.position.y = 1300; m.frustumCulled = false; m.renderOrder = -1;
    return m;
  }
  set(date) {
    const { alt, az } = sunPosition(date);
    const [x, y, z] = sunDirection(alt, az);
    this.dir.set(x, y, z);
    const day = THREE.MathUtils.smoothstep(Math.sin(alt), -0.1, 0.12);    // 0 night .. 1 day
    this.night = 1 - day;
    const lowSun = 1 - THREE.MathUtils.smoothstep(Math.sin(alt), 0.02, 0.4);
    for (const s of [this.sky, this.envSky]) s.material.uniforms.sunPosition.value.copy(this.dir);
    this.sky.visible = day > 0.02;
    this.sky.material.uniforms.rayleigh.value = 1.1 + lowSun * 1.2;
    // sun light: warm and weak near the horizon, moonlight-ish at night
    const warm = new THREE.Color().setHSL(0.08, 0.85, 0.62), white = new THREE.Color(1, 0.97, 0.92);
    this.sun.color.copy(white).lerp(warm, lowSun);
    this.sun.intensity = 2.6 * THREE.MathUtils.smoothstep(Math.sin(alt), -0.02, 0.25) + 0.25 * this.night;
    if (y < 0.02) { this.dir.set(-0.35, 0.8, 0.45).normalize(); this.sun.color.setRGB(0.55, 0.62, 0.85); }
    this.hemi.intensity = 0.08 + 0.12 * day;
    this.hemi.color.setRGB(0.62 + 0.1 * day, 0.72 + 0.08 * day, 0.86).multiplyScalar(day * 0.9 + 0.25);
    const fogDay = new THREE.Color(0xbccad6), fogGold = new THREE.Color(0xd8c3a5), fogNight = new THREE.Color(0x0d1423);
    const fc = fogDay.clone().lerp(fogGold, lowSun * day).lerp(fogNight, this.night);
    this.scene.fog.color.copy(fc);
    this.scene.background = this.sky.visible ? null : fogNight.clone();
    this.stars.material.opacity = THREE.MathUtils.smoothstep(this.night, 0.6, 1.0) * 0.9;
    if (this.clouds) {
      const cu = this.clouds.material.uniforms;
      cu.sunCol.value.copy(white).lerp(new THREE.Color(1, 0.72, 0.5), lowSun).multiplyScalar(0.25 + 0.95 * day);
      cu.shade.value.setRGB(0.62, 0.66, 0.74).multiplyScalar(0.18 + 0.82 * day).lerp(new THREE.Color(0.75, 0.55, 0.5), lowSun * day * 0.5);
    }
    this.renderer.toneMappingExposure = 0.8 + this.night * 1.1 + lowSun * day * 0.3;
    // Wild mode: flying-foxes see well in low light, so the night is lifted with cool moonlight instead of going black
    const nv = (this.nightVision || 0) * this.night;
    if (nv > 0) {
      this.hemi.intensity += 0.55 * nv; this.hemi.color.lerp(new THREE.Color(0.55, 0.66, 0.9), nv * 0.6);
      this.sun.intensity += 0.9 * nv; this.renderer.toneMappingExposure += 1.4 * nv;
      this.scene.fog.color.lerp(new THREE.Color(0x24324a), nv); if (!this.sky.visible) this.scene.background = this.scene.fog.color.clone();
    }
    // environment for PBR reflections / ambient (water, glass, all materials)
    if (this.env) this.env.dispose();
    this.envSky.material.uniforms.turbidity.value = 3.2; this.envSky.material.uniforms.rayleigh.value = 1.1 + lowSun;
    this.env = this.pmrem.fromScene(this.envScene, 0.02);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.03 + 0.09 * day;
    return { alt, az, day };
  }
  follow(target, dt, t) {           // keep shadow frustum around the viewer, snapped to texels to avoid shimmer
    const R = this.preset.shadowRange || 50;
    const snap = (2 * R) / (this.preset.shadows || 1024);
    const cx = Math.round(target.x / snap) * snap, cz = Math.round(target.z / snap) * snap;
    this.sun.target.position.set(cx, target.y, cz);
    this.sun.position.set(cx + this.dir.x * 400, target.y + this.dir.y * 400, cz + this.dir.z * 400);
    if (this.clouds) this.clouds.material.uniforms.time.value = t;
  }
}

/* ------------------------------------------------------------------ generic buildings from OSM footprints */
function windowTexture(wall = '#cfc8bb', glass = '#38434c') {   // one floor x one bay (3.0 m x 3.3 m): spandrel band, glazing, mullion
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`; g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3); }
  const grd = g.createLinearGradient(0, 34, 0, 98); grd.addColorStop(0, glass); grd.addColorStop(1, '#5d6b74');
  g.fillStyle = grd; g.fillRect(16, 34, 96, 64);
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(16, 34, 96, 10);
  g.fillStyle = wall; g.fillRect(62, 34, 4, 64);
  g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, 104, 128, 5);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function ringArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length]; a += x1 * z2 - x2 * z1; } return a / 2; }
// walls with (u = metres along wall, v = metres up) so façade textures tile at real scale
export function extrudeFootprint(pts, h0, h1) {
  let r = pts.slice(); if (r.length > 2 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r.pop();
  if (ringArea(r) > 0) r = r.reverse();
  const P = [], U = [], I = []; let u = 0;
  for (let i = 0; i < r.length; i++) {
    const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length], L = Math.hypot(x2 - x1, z2 - z1), k = P.length / 3;
    P.push(x1, h0, z1, x2, h0, z2, x2, h1, z2, x1, h1, z1); U.push(u, h0, u + L, h0, u + L, h1, u, h1);
    I.push(k, k + 1, k + 2, k, k + 2, k + 3); u += L;
  }
  const wall = new THREE.BufferGeometry();
  wall.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); wall.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  wall.setIndex(I); wall.computeVertexNormals();
  const shape = new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z)));
  const roof = new THREE.ShapeGeometry(shape); roof.rotateX(-Math.PI / 2); roof.translate(0, h1, 0);
  return { wall, roof, ring: r };
}
// oriented bounding rectangle (for hip roofs on simple footprints)
export function orientedRect(pts) {
  let best = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]), c = Math.cos(a), s = Math.sin(a);
    let mnu = 1e9, mxu = -1e9, mnv = 1e9, mxv = -1e9;
    for (const [x, z] of pts) { const u = x * c + z * s, v = -x * s + z * c; mnu = Math.min(mnu, u); mxu = Math.max(mxu, u); mnv = Math.min(mnv, v); mxv = Math.max(mxv, v); }
    const area = (mxu - mnu) * (mxv - mnv);
    if (!best || area < best.area) best = { area, a, L: mxu - mnu, W: mxv - mnv, cu: (mnu + mxu) / 2, cv: (mnv + mxv) / 2 };
  }
  const c = Math.cos(best.a), s = Math.sin(best.a);
  best.cx = best.cu * c - best.cv * s; best.cz = best.cu * s + best.cv * c;
  return best;
}
export function hipRoof(L, W, pitch, overhang, ridgeFrac = 1) {   // centred, long axis along +x
  const l = L / 2 + overhang, w = W / 2 + overhang, h = w * Math.tan(pitch), r = Math.max(0, l - w) * ridgeFrac;
  const P = [-l, 0, -w, l, 0, -w, l, 0, w, -l, 0, w, -r, h, 0, r, h, 0];
  const I = [0, 4, 5, 0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3, 3, 4, 0];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  // planar uv in metres along slope for tile textures
  const p = ng.attributes.position, uv = new Float32Array(p.count * 2), n = ng.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const nx = n.getX(i), nz = n.getZ(i); const horiz = Math.abs(nx) > Math.abs(nz) ? p.getZ(i) : p.getX(i);
    const run = Math.abs(nx) > Math.abs(nz) ? Math.abs(p.getX(i)) : Math.abs(p.getZ(i));
    uv[i * 2] = horiz; uv[i * 2 + 1] = -run / Math.cos(pitch);
  }
  ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return ng;
}

export function buildGenericBuildings(features, H, tex, skipIds, preset) {
  const group = new THREE.Group(); group.name = 'buildings-generic';
  const colliders = [];
  const towerMats = [['#cfc6b5', '#2f3a42'], ['#b9b3a8', '#3a454d'], ['#a8826a', '#2e3439'], ['#d8d4cc', '#46525a'], ['#8e8a84', '#2b3238']].map(([wc, gc]) => {
    const t = windowTexture(wc, gc); t.repeat.set(1 / 3.0, 1 / 3.3); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, metalness: 0.05 });
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8d8b86, roughness: 0.9 });
  const plaster = tex('plaster_d.jpg'); const brick = tex('brick_d.jpg'); const slate = tex('roof_slate_d.jpg');
  const heritageWall = new THREE.MeshStandardMaterial({ map: plaster, color: 0xefe3c6, roughness: 0.9 });
  const brickWall = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 });
  const heritageRoof = new THREE.MeshStandardMaterial({ map: slate, color: 0x8a7d70, roughness: 0.85, side: THREE.DoubleSide });
  for (const b of features.buildings) {
    if (skipIds.has(b.id) || b.b === 'roof') continue;
    let ymin = 1e9; for (const [x, z] of b.pts) ymin = Math.min(ymin, H(x, z));
    const park = b.hist || /cottage|gatehouse/.test(b.b) || b.h <= 3.6;
    const top = ymin + (park ? (b.hist ? 4.2 : 3.4) : b.h);
    const { wall, roof } = extrudeFootprint(b.pts, ymin - 1.5, top);
    const wm = b.hist ? heritageWall : (park ? brickWall : towerMats[Math.abs(b.id) % towerMats.length]);
    const mw = new THREE.Mesh(wall, wm); mw.castShadow = mw.receiveShadow = true; mw.userData.collide = true; group.add(mw);
    if (park) {
      const o = orientedRect(b.pts); const pitch = b.hist ? 0.42 : 0.35;
      const rg = hipRoof(o.L, o.W, pitch, 0.45); rg.rotateY(-o.a); rg.translate(o.cx, top, o.cz);
      const mr = new THREE.Mesh(rg, b.hist ? heritageRoof : roofMat); mr.castShadow = true; group.add(mr);
      const cap = new THREE.Mesh(roof, roofMat); group.add(cap);
    } else {
      const mr = new THREE.Mesh(roof, roofMat); mr.receiveShadow = true; group.add(mr);
    }
    colliders.push({ poly: b.pts });
  }
  return { group, colliders };
}

/* ------------------------------------------------------------------ street furniture, fences, kerbs, bridges */
function nearestPathDir(features, x, z) {
  let best = 1e9, dir = [1, 0];
  for (const p of features.paths) for (let i = 0; i < p.pts.length - 1; i++) {
    const [ax, az] = p.pts[i], [bx, bz] = p.pts[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < best) { best = d; const l = Math.sqrt(L); dir = [dx / l, dz / l, ax + dx * t - x, az + dz * t - z]; }
  }
  return dir;
}
function mergeGeos(list) {
  const out = []; for (const [g, m] of list) { const c = g.clone(); c.applyMatrix4(m); out.push(c.index ? c.toNonIndexed() : c); }
  let n = 0; for (const g of out) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
  for (const g of out) { if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return r;
}
const M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx, sy, sz));
export function buildFurniture(features, H, tex) {
  const g = new THREE.Group(); g.name = 'furniture'; const colliders = [];
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // Park bench: timber slats on dark cast frame (1.8 m), merged into two meshes per type
  const slats = [], frame = [], bins = [], binLids = [], boards = [], posts = [], bbq = [], taps = [];
  const timberMat = new THREE.MeshStandardMaterial({ map: tex('timber_d.jpg'), color: 0xb08a62, roughness: 0.8 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x23302a, roughness: 0.55, metalness: 0.6 });
  const binMat = new THREE.MeshStandardMaterial({ color: 0x2f4a35, roughness: 0.6 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex('sandstone_d.jpg'), roughness: 0.9 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x1f3b30, roughness: 0.5 });
  for (const p of features.points) {
    const y = H(p.x, p.z);
    if (p.k === 'bench') {
      const [dx, dz, ox = 0, oz = 0] = nearestPathDir(features, p.x, p.z); const ry = Math.atan2(-dz, dx);
      const face = Math.sign(-dz * ox + dx * oz) || 1;
      const base = M4(p.x, y, p.z, ry); const flip = new THREE.Matrix4().makeRotationY(face > 0 ? 0 : Math.PI);
      const W = (m) => base.clone().multiply(flip).multiply(m);
      for (let i = 0; i < 4; i++) slats.push([B(1.8, 0.035, 0.09), W(M4(0, 0.45, -0.18 + i * 0.12))]);
      for (let i = 0; i < 3; i++) slats.push([B(1.8, 0.09, 0.03), W(new THREE.Matrix4().compose(new THREE.Vector3(0, 0.62 + i * 0.12, -0.26 - i * 0.02), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, 0)), new THREE.Vector3(1, 1, 1)))]);
      for (const sx of [-0.75, 0.75]) { frame.push([B(0.06, 0.45, 0.5), W(M4(sx, 0.225, -0.05))]); frame.push([B(0.06, 0.45, 0.06), W(M4(sx, 0.7, -0.3))]); }
      colliders.push({ x: p.x, z: p.z, r: 0.6 });
    } else if (p.k === 'waste_basket') {
      bins.push([new THREE.CylinderGeometry(0.28, 0.25, 0.95, 12), M4(p.x, y + 0.475, p.z)]); binLids.push([new THREE.CylinderGeometry(0.3, 0.3, 0.06, 12), M4(p.x, y + 0.98, p.z)]);
      colliders.push({ x: p.x, z: p.z, r: 0.35 });
    } else if (p.k === 'info') {
      const [dx, dz] = nearestPathDir(features, p.x, p.z); const ry = Math.atan2(-dz, dx);
      boards.push([B(1.4, 0.95, 0.06), M4(p.x, y + 1.25, p.z, ry)]);
      for (const s of [-0.62, 0.62]) posts.push([B(0.08, 1.7, 0.08), M4(p.x + Math.cos(ry) * s, y + 0.85, p.z - Math.sin(ry) * s, ry)]);
      colliders.push({ x: p.x, z: p.z, r: 0.5 });
    } else if (p.k === 'bbq') {
      bbq.push([B(1.6, 0.85, 0.8), M4(p.x, y + 0.425, p.z)]); colliders.push({ x: p.x, z: p.z, r: 0.9 });
    } else if (p.k === 'tap') {
      taps.push([new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8), M4(p.x, y + 0.45, p.z)]);
    }
  }
  const add = (list, mat, cast = true) => { if (!list.length) return; const m = new THREE.Mesh(mergeGeos(list), mat); m.castShadow = cast; m.receiveShadow = true; g.add(m); };
  add(slats, timberMat); add(frame, ironMat); add(bins, binMat); add(binLids, ironMat); add(boards, boardMat); add(posts, ironMat); add(bbq, stoneMat); add(taps, ironMat);
  // OSM fences: painted steel palisade (generic approximation of fence type)
  const pick = [], rails = [];
  for (const f of features.fences) {
    if (f.k !== 'fence') continue;
    for (let i = 0; i < f.pts.length - 1; i++) {
      const [ax, az] = f.pts[i], [bx, bz] = f.pts[i + 1], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
      for (let s = 0; s < L; s += 0.13) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; pick.push([B(0.018, 1.05, 0.018), M4(x, H(x, z) + 0.525, z)]); }
      for (const hy of [0.12, 0.95]) rails.push([B(L, 0.04, 0.03), M4((ax + bx) / 2, H((ax + bx) / 2, (az + bz) / 2) + hy, (az + bz) / 2, ry)]);
      colliders.push({ seg: [ax, az, bx, bz] });
    }
  }
  add(pick, ironMat, false); add(rails, ironMat, false);
  // Kerbs along streets (primary/tertiary) — concrete 300 x 150
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0xb9b6ad, roughness: 0.85 }); const kerbs = [];
  for (const p of features.paths) {
    if (!/primary|secondary|tertiary/.test(p.h)) continue;
    for (let i = 0; i < p.pts.length - 1; i++) {
      const [ax, az] = p.pts[i], [bx, bz] = p.pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L, ry = Math.atan2(-(bz - az), bx - ax);
      for (const sd of [-1, 1]) { const ox = nx * sd * p.w / 2, oz = nz * sd * p.w / 2, mx = (ax + bx) / 2 + ox, mz = (az + bz) / 2 + oz; kerbs.push([B(L + 0.1, 0.3, 0.3), M4(mx, H(mx, mz) - 0.05, mz, ry)]); }
    }
  }
  add(kerbs, kerbMat, false);
  return { group: g, colliders };
}

export function buildBridges(features, H, level, tex) {
  const g = new THREE.Group(); g.name = 'bridges'; const decks = [];
  const deckMat = new THREE.MeshStandardMaterial({ map: tex('timber_d.jpg'), color: 0x9c8a74, roughness: 0.85 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x3c4a44, roughness: 0.5, metalness: 0.6 });
  const concMat = new THREE.MeshStandardMaterial({ color: 0x9d9a92, roughness: 0.85 });
  for (const p of features.paths) {
    if (!p.bridge) continue;
    const a = p.pts[0], b = p.pts[p.pts.length - 1]; const ya = H(a[0], a[1]), yb = H(b[0], b[1]);
    for (let i = 0; i < p.pts.length - 1; i++) {
      const [ax, az] = p.pts[i], [bx, bz] = p.pts[i + 1], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
      const yA = Math.max(level + 1.2, THREE.MathUtils.lerp(ya, yb, i / (p.pts.length - 1))), yB = Math.max(level + 1.2, THREE.MathUtils.lerp(ya, yb, (i + 1) / (p.pts.length - 1)));
      const w = Math.max(2.4, p.w), mx = (ax + bx) / 2, mz = (az + bz) / 2, my = (yA + yB) / 2;
      const d = new THREE.Mesh(new THREE.BoxGeometry(L, 0.25, w), deckMat); d.position.set(mx, my, mz); d.rotation.set(0, ry, Math.atan2(yB - yA, L)); d.castShadow = d.receiveShadow = true; g.add(d);
      if (/primary|secondary|tertiary|service/.test(p.h)) d.material = concMat;
      for (const s of [-1, 1]) {                      // open balustrade: posts + top and mid rails
        const ox = (-(bz - az) / L) * s * w / 2, oz = ((bx - ax) / L) * s * w / 2;
        for (const hy of [0.55, 1.05]) { const r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.05, 0.05), railMat); r.position.set(mx + ox, my + hy, mz + oz); r.rotation.copy(d.rotation); g.add(r); }
        for (let k = 0; k <= Math.floor(L / 1.6); k++) { const t = k * 1.6 / L, px = ax + (bx - ax) * t + ox, pz = az + (bz - az) * t + oz, py = yA + (yB - yA) * t;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), railMat); post.position.set(px, py + 0.55, pz); g.add(post); }
      }
      decks.push({ ax, az, bx, bz, yA, yB, w });
    }
  }
  return { group: g, decks };
}
