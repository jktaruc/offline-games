import { attention } from '../ronin-wildlife/anatomy.js?v=2c8fe7f5c1';
import { cockatooUV } from '../cockatoo-uv.js?v=2c8fe7f5c1';
// Sulphur-crested cockatoo model. Ported, with permission of the same repository owner, from Codex's prototype
// (wild-parramatta-park/cockatoo.js, three r128). Changes for Through Wild Eyes:
//   * ES module on three r187; MeshStandardMaterial with vertex colours so the bird is lit by the park's sun, sky and
//     night lighting (the original used a fixed key light in a custom shader);
//   * `detail` (0.4–1) lowers sphere, plume and tube resolution for AI birds at a distance;
//   * separate leg groups, so the bird walks with alternating steps; crest raise for calls; head bob for feeding.
// Local frame: bill points down −Z, +Y up, origin at the foot contact point. Wingspan about 1 m.
import * as THREE from '../../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export function makeCockatoo(detail = 1) {
  const T = THREE, V = T.Vector3, D = detail, pi = Math.PI, sin = Math.sin, cos = Math.cos;
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.82, metalness: 0 });
  // Distant flock birds use a lighter rig than the painted player. One
  // byte along each vane carries the same icy shoulder and lilac band.
  // Zero marks unpainted parts, including the face, crest and feet.
  material.customProgramCacheKey = () => 'cockatoo-flock-uv-v1';
  material.onBeforeCompile = shader => {
    shader.uniforms.cockatooUV = cockatooUV;
    shader.vertexShader = 'attribute float vane; uniform float cockatooUV;\n' +
      shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
        if(cockatooUV>0. && vane>0.){
          float band=1.-smoothstep(.06,.24,abs(vane-.76));
          vec3 tint=mix(vec3(.44,.96,1.19),vec3(.60,.46,1.17),band);
          vColor.rgb*=mix(vec3(1.),tint,cockatooUV*(1.-smoothstep(.85,1.,vane)));
        }`);
  };
  const legGroups = [];
  const white = 0xfffcf1,
    pearl = 0xe6e5de,
    cream = 0xffedb4,
    golden = 0xffc220,
    slate = 0x2c3343;
  const color = (c) => new T.Color(c);   // THREE.Color(hex) converts sRGB hex to linear working space in r152+
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  // Accumulate indexed surfaces with custom colour gradients.
  const batches = new Map();
  function part(parent, geo, tone, vane) {
    let b = batches.get(parent);
    if (!b) {
      b = { p: [], n: [], c: [], vane: [], ix: [] };
      batches.set(parent, b);
    }
    const { position: p, normal: n } = geo.attributes,
      k = b.p.length / 3;
    const col = typeof tone === "function" ? tone : () => color(tone);
    for (let i = 0; i < p.count; i++) {
      const c = col(i);
      b.p.push(p.getX(i), p.getY(i), p.getZ(i));
      b.n.push(n.getX(i), n.getY(i), n.getZ(i));
      b.c.push(c.r, c.g, c.b);
      b.vane.push(vane ? vane(i) : 0);
    }
    for (const i of geo.index.array) b.ix.push(k + i);
    geo.dispose();
  }
  function oval(parent, c, x, y, z, rx, ry, rz, tilt = 0) {
    const g = new T.SphereGeometry(1, Math.max(8, Math.round(22 * D)), Math.max(6, Math.round(16 * D)));
    g.scale(rx, ry, rz);
    g.rotateX(tilt);
    g.translate(x, y, z);
    const col = color(c);
    part(parent, g, (i) => col.clone().multiplyScalar(0.89 + 0.11 * g.attributes.normal.getY(i)));
  }
  function surface(parent, rows, cols, point, feather = false) {
    const p = [],
      idx = [],
      colors = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [v, c] = point(j / rows, i / cols);
        const n = p.length / 3;
        p.push(v.x, v.y, v.z);
        colors.push(c);
        if (i && j) idx.push(n - cols - 2, n - cols - 1, n, n, n - 1, n - cols - 2);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    part(parent, g, (i) => colors[i], feather ?
      i => 1 + Math.round(254 * Math.floor(i / (cols + 1)) / rows) : null);
  }
  function plume(parent, from, to, span, w, curve, c, base = pearl) {
    const a = new V(...from),
      b = new V(...to),
      d = new V(...span).normalize(),
      bend = new V(...curve);
    const root = color(base),
      tip = color(c),
      dir = b.clone().sub(a).normalize();
    const norm = new V().crossVectors(dir, d).normalize();
    if (norm.y < 0) norm.negate();
    surface(parent, Math.max(3, Math.round(10 * D)), D < 0.7 ? 2 : 4, (t, u) => {
      const edge = u * 2 - 1,
        width = Math.pow(0.001 + sin(pi * t), 0.43) * w * (0.71 + 0.43 * t);
      const v = a
        .clone()
        .lerp(b, t)
        .addScaledVector(bend, sin(pi * t))
        .addScaledVector(d, edge * width)
        .addScaledVector(norm, (1 - Math.abs(edge)) * width * 0.22);
      return [
        v,
        root
          .clone()
          .lerp(tip, t * 0.78 + 0.22)
          .multiplyScalar((1 - 0.14 * Math.abs(edge)) * (0.9 + 0.1 * t)),
      ];
    }, true);
  }
  function tube(parent, c, path, r) {
    const g = new T.TubeGeometry(
      new T.CatmullRomCurve3(path.map((p) => new V(...p))),
      Math.max(3, Math.round(9 * D)),
      r,
      Math.max(4, Math.round(7 * D)),
      false,
    );
    part(parent, g, c);
  }
  const root = new T.Group(),
    body = group(root),
    head = group(root),
    crest = group(head),
    legs = group(root),
    tail = group(body, 0, -0.005, 0.092);
  const folded = group(body),
    wings = [];
  oval(body, white, 0, 0, 0, 0.083, 0.092, 0.165, 0.1);
  oval(body, white, 0, 0.01, -0.07, 0.081, 0.092, 0.099);
  oval(body, pearl, 0, 0.011, 0.091, 0.062, 0.059, 0.079);
  oval(head, white, 0, 0.009, 0.004, 0.071, 0.078, 0.078);
  oval(head, white, 0, -0.028, 0.009, 0.072, 0.068, 0.079, 0.19);
  // Pale bare orbital skin, iris and catchlight.
  for (const s of [-1, 1]) {
    oval(head, 0xfff6d7, 0.052 * s, -0.021, -0.021, 0.023, 0.044, 0.046);
    oval(head, 0xaebdca, 0.062 * s, 0.016, -0.032, 0.012, 0.019, 0.02);
    oval(head, 0x695340, 0.07 * s, 0.016, -0.033, 0.0075, 0.0135, 0.0135);
    oval(head, 0x0c121b, 0.073 * s, 0.016, -0.034, 0.007, 0.0118, 0.0118);
    oval(head, 0xffffff, 0.079 * s, 0.02, -0.038, 0.0018, 0.003, 0.0029);
    for (let i = 0; i < 6; i++) {
      const x = s * (0.041 + i * 0.004);
      plume(
        head,
        [x, 0.012, -0.028],
        [x * 0.88, -0.045 + i * 0.002, 0.08],
        [1, 0, -0.32 * s],
        0.013,
        [s * 0.013, 0, 0.003],
        white,
      );
    }
  }
  // Curved maxilla and mandible, defined by elliptical cross sections.
  function bill(rings, c) {
    surface(head, rings.length - 1, Math.max(8, Math.round(22 * D)), (t, u) => {
      const [y, z, w, d] = rings[Math.round(t * (rings.length - 1))];
      return [
        new V(w * cos(2 * pi * u), y, z + d * sin(2 * pi * u)),
        color(c).multiplyScalar(1.12 - t * 0.66),
      ];
    });
  }
  oval(head, 0x282f3b, 0, -0.032, -0.072, 0.033, 0.028, 0.032);
  bill(
    [
      [0.017, -0.061, 0.016, 0.009],
      [0.01, -0.074, 0.028, 0.016],
      [-0.001, -0.079, 0.033, 0.025],
      [-0.013, -0.086, 0.032, 0.028],
      [-0.033, -0.101, 0.026, 0.018],
      [-0.052, -0.11, 0.014, 0.009],
      [-0.067, -0.101, 0.001, 0.001],
    ],
    slate,
  );
  for (const s of [-1, 1]) oval(head, 0x141b24, 0.025 * s, -0.004, -0.095, 0.003, 0.003, 0.004);
  // Recurved sulphur plumes. Each ribbon narrows and rolls away at its tip.
  for (let i = -4; i <= 4; i++) {
    const f = 1 - Math.abs(i) / 5,
      x = i * 0.0066;
    surface(crest, Math.max(5, Math.round(16 * D)), D < 0.7 ? 2 : 4, (t, u) => {
      const edge = 2 * u - 1,
        width = (0.012 + 0.002 * f) * Math.pow(0.002 + sin(pi * t), 0.55);
      const z = -0.032 + 0.154 * t - 0.036 * sin(pi * t) - edge * width * 0.5;
      const y =
        0.047 +
        (0.042 + 0.073 * f) * t +
        0.027 * sin(pi * t * 1.5) +
        0.039 * t ** 5 +
        edge * width * 0.99;
      return [
        new V(x * (1 + t) + edge * width, y - Math.abs(edge) * 0.002, z + i * 0.003),
        color(0xff9e02).lerp(color(0xffdf0b), t),
      ];
    });
  }
  for (let i = -3; i <= 3; i++)
    plume(
      head,
      [i * 0.009, 0.058, -0.044],
      [i * 0.014, 0.078, 0.058],
      [1, 0, 0],
      0.018,
      [0, 0.016, 0],
      white,
    );
  for (let i = -5; i <= 5; i++) {
    const k = Math.abs(i) / 5;
    plume(
      tail,
      [i * 0.005, -0.006, 0.004],
      [i * 0.017, -0.015 - k * 0.008, 0.209 - k * 0.031],
      [1, 0, 0],
      0.022,
      [0, 0.007, 0],
      k > 0.7 ? cream : white,
      0xc9c6b6,
    );
  }
  for (const s of [-1, 1]) {
    const arm = group(body, s * 0.047, 0.04, -0.043),
      wrist = group(arm, 0.182, 0.012, -0.018);
    arm.scale.x = s;
    wings.push({ arm, wrist, s });
    // Rounded leading edge and trailing coverts over the secondary flight feathers.
    oval(arm, white, 0.095, 0, 0, 0.12, 0.032, 0.064);
    oval(wrist, white, 0.052, 0, -0.003, 0.094, 0.021, 0.046);
    for (let j = 0; j < 12; j++) {
      const f = j / 11;
      plume(
        arm,
        [f * 0.168, 0, -0.031],
        [0.016 + f * 0.206, -0.024, 0.209 - 0.056 * f],
        [1, 0, -0.1],
        0.03,
        [0.001, 0.009, 0],
        white,
        cream,
      );
    }
    for (let j = 0; j < 10; j++) {
      const f = j / 9;
      plume(
        wrist,
        [0.008 + 0.064 * f, -0.003 + 0.005 * f, -0.016],
        [0.035 + 0.237 * Math.pow(f, 0.78), -0.047 + 0.066 * f, 0.169 - 0.201 * f ** 2],
        [0.85 - f, 0, -0.15 - f],
        0.031,
        [0.022, 0.008, -0.006],
        f < 2 / 9 ? cream : white,
        0xffe19b,
      );
    }
    for (let row = 0; row < 2; row++)
      for (let j = 0; j < 16; j++) {
        const f = j / 15,
          part = f < 0.65 ? arm : wrist,
          dx = f * 0.283 - (part === arm ? 0 : 0.182);
        plume(
          part,
          [dx, 0.013, -0.042],
          [dx + 0.034 + 0.029 * f, 0.011 + row * 0.009, 0.151 - 0.071 * f - 0.049 * row],
          [1, 0, -0.16],
          0.022,
          [0, 0.016, 0],
          white,
          0xd7d8ce,
        );
      }
    // A folded wing has a different outline and feather overlap.
    oval(folded, pearl, s * 0.059, 0.015, 0.013, 0.028, 0.062, 0.115, -0.03);
    for (let j = 0; j < 10; j++) {
      const f = j / 9;
      plume(
        folded,
        [s * 0.072, -0.048 + f * 0.103, -0.02],
        [s * (0.058 - 0.017 * f), 0.011 + 0.041 * f, 0.208 - 0.02 * f],
        [0, 1, 0.18],
        0.018,
        [s * 0.013, 0, 0],
        white,
      );
    }
    for (let j = 0; j < 8; j++) {
      const f = j / 7;
      plume(
        folded,
        [s * 0.075, -0.036 + f * 0.087, -0.065],
        [s * 0.081, -0.047 + f * 0.107, 0.119 - f * 0.026],
        [0, 1, 0.17],
        0.017,
        [s * 0.021, 0, 0],
        white,
      );
    }
    const leg = group(legs, s * 0.037, 0, 0); legGroups.push(leg);
    tube(
      leg,
      0x59616a,
      [
        [0, 0.088, 0.012],
        [0, 0.047, 0.017],
        [0, 0.01, 0],
      ],
      0.009,
    );
    for (const x of [-1, 1])
      for (const f of [-1, 1]) {
        const t = x * 0.014;
        tube(
          leg,
          slate,
          [
            [0, 0.009, 0],
            [t, 0.007, 0.022 * f],
            [t * 1.27, -0.002, 0.036 * f],
          ],
          0.005,
        );
        tube(
          leg,
          0x202834,
          [
            [t * 1.27, -0.002, 0.036 * f],
            [t * 1.3, -0.009, 0.038 * f],
            [t * 1.3, -0.018, 0.039 * f],
          ],
          0.0022,
        );
      }
  }
  for (const [parent, b] of batches) {
    const g = new T.BufferGeometry();
    for (const [n, v] of [
      ["position", b.p],
      ["normal", b.n],
      ["color", b.c],
    ])
      g.setAttribute(n, new T.Float32BufferAttribute(v, 3));
    g.setAttribute('vane', new T.BufferAttribute(new Uint8Array(b.vane), 1, true));
    g.setIndex(b.ix);
    const m = new T.Mesh(g, material);
    parent.add(m);
  }
  batches.clear();
  let fold = 1, power = 0, beat = 0, walkPh = 0;
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  let tris = 0; root.traverse(o => { if (o.isMesh) tris += o.geometry.index.count / 3; });
  /* s: { dt, time, rest (perched/standing), flapping, flare (landing), roll, pitch, first (hide in 1st person),
          walk (m/s on the ground), call (0..1 crest raise), feed (0..1 head down), look (head yaw) } */
  const scan=attention();
  function pose(s) {
    const dt = s.dt, time = s.time, rest = s.rest, flare = s.flare || 0, roll = s.roll || 0, pitch = s.pitch || 0;
    root.visible = !s.first;
    const target = rest ? 1 : 0;
    fold += Math.sign(target - fold) * Math.min(Math.abs(target - fold), dt * 3.9);
    power += ((s.flapping ? 1 : 0) - power) * (1 - Math.exp(-dt * 9));
    beat += dt * (17.6 + 2.4 * power);
    const stroke = sin(beat) * power;
    walkPh += dt * (s.walk || 0) * 13;
    const step = (s.walk || 0) > 0.02 ? 1 : 0, sway = sin(walkPh) * 0.09 * step;
    body.position.y = 0.159 + sin(time * 3) * 0.002 * fold - 0.009 * stroke + Math.abs(sin(walkPh)) * 0.012 * step;
    body.rotation.x = pitch + 0.63 * fold + 0.3 * flare + 0.039 * stroke - 0.25 * (s.feed || 0);
    body.rotation.z = roll + sway;
    head.position.set(0, 0.205 + fold * 0.083 + pitch * 0.113 - 0.09 * (s.feed || 0), -0.148 + fold * 0.063 - 0.05 * (s.feed || 0));
    head.rotation.set(
      pitch * 0.4 + sin(time * 2.8) * 0.043 * fold + 0.9 * (s.feed || 0) * (0.8 + 0.2 * sin(time * 9)) - 0.25 * (s.call || 0),
      (s.look || 0) + fold * (0.43 * sin(time * 1.67) + 0.18 * cos(time * 4)) * (1 - (s.call || 0)),
      roll * 0.47 + sway * 0.5,
      "YXZ",
    );
    crest.rotation.x = 0.76 * (1 - fold) + fold * (0.082 + 0.14 * sin(time * 2.3)) - 1.05 * (s.call || 0);
    tail.rotation.x = 0.17 * flare - 0.19 * fold + 0.038 * stroke;
    tail.scale.x = 1 + 0.53 * flare - 0.22 * fold;
    folded.visible = fold > 0.54;
    legs.rotation.x = (1 - fold) * (1 - flare) * -0.58;
    legs.position.set(0, 0.073 * (1 - fold) * (1 - flare), 0.122 * (1 - fold) * (1 - flare));
    legs.scale.y = 1 - 0.49 * (1 - fold) * (1 - flare);
    legGroups.forEach((g, i) => { g.rotation.x = step * sin(walkPh + i * pi) * 0.45; g.position.y = step * Math.max(0, sin(walkPh + i * pi)) * 0.02; });
    const spread = 1 - Math.pow(fold, 1.6);
    for (const { s: sd, arm, wrist } of wings) {
      arm.visible = fold < 0.86;
      arm.scale.x = sd * Math.max(0.06, spread);
      arm.rotation.order = "YZX";
      // The left arm is mirrored with a negative x scale, so its z and y rotations must be negated (a mirror flips
      // the sense of rotation about the other axes). Without this the wings beat alternately instead of together.
      arm.rotation.z = sd * (0.095 + stroke * 0.79 + 0.09 * flare + 0.038 * sin(time * 2.4));
      arm.rotation.y = sd * (-fold * 1.12 - 0.1 * power);
      wrist.rotation.z = -0.1 + 0.58 * power * sin(beat - 0.94) + 0.11 * flare;
      wrist.rotation.y = -0.08 - 0.19 * power * (1 - cos(beat));
    }
    const f=scan(s);
    head.rotation.y+=f.yaw*.83+f.groom*1.17;
    head.rotation.z+=f.yaw*.29;
    head.rotation.x-=f.groom*(.62+.07*sin(time*11));
    body.scale.y=1+.014*f.breath;
    return stroke;
  }
  return { root, pose, tris, eye: 0.24, wings };
}
