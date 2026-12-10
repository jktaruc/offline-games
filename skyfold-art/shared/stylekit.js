// Shared look-and-feel kit (from Skyfold): painterly toon materials, wind-swaying and BotW-style grass shaders, baked-geometry helpers,
// canvas textures (cloud sheets, soft blobs, bricks). Needs THREE loaded first. Games take what they need.
// Grass: mat = STYLE.botw(new THREE.MeshToonMaterial/Lambert...) on an InstancedMesh; call STYLE.push(x,y,z,dt) and STYLE.tick(dt) every frame.
// Haze: loading this file replaces three.js fog_fragment with a warm-near / cool-far curve.
window.STYLE = (() => {
  const PUSH = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 0)) }, pushT = { t: 0, i: 1 };   // grass pushers: live player + 3 fading footprints
  const WINDG = { value: 0.15 }, wg = { t: -1, next: 4, dur: 2, peak: 1 };   // gust strength: calm stretches broken by short strong puffs at irregular gaps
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
      sh.uniforms.uT = WINDT; sh.uniforms.uG = WINDG; sh.uniforms.uPush = PUSH;
      sh.vertexShader = `uniform float uT; uniform float uG; uniform vec4 uPush[4]; varying float vGust;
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
        off *= uG;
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
  function push(x, y, z, dt) {   // call every frame with the player's position
    const P = PUSH.value; P[0].set(x, y, z, 1); pushT.t += dt;
    for (let i = 1; i < 4; i++) P[i].w = Math.max(0, P[i].w - dt * 0.9);
    if (pushT.t > 0.28) { pushT.t = 0; P[pushT.i].set(x, y, z, 0.85); pushT.i = pushT.i % 3 + 1; }
  }
  const tick = dt => {
    WINDT.value += dt * 0.6;   // the wind clock runs at 60 %
    if (wg.t < 0) { wg.next -= dt; if (wg.next <= 0) { wg.t = 0; wg.dur = 1.5 + Math.random() * 3; wg.peak = 0.6 + Math.random() * 0.8; } }
    let tar = 0.15; if (wg.t >= 0) { wg.t += dt; const e = Math.sin(Math.PI * Math.min(1, wg.t / wg.dur)); tar += wg.peak * e * e; if (wg.t > wg.dur) { wg.t = -1; wg.next = 3 + Math.pow(Math.random(), 1.6) * 27; } }
    WINDG.value += (tar - WINDG.value) * Math.min(1, dt * 3);
  };
  return { WINDT, WINDG, PUSH, toon, paint, sway, botw, bake, mat4, grad, brickTex, softTex, cloudTex, outline, push, tick };
})();
