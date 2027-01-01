// Animal vision (Phase 10): a view of the world filtered towards what the animal is thought to see. It is a game
// visualisation built on the research notes in docs/ANIMAL_SENSES.md, not a claim of exactly what the animal sees.
// The shared park renderer is not changed: after the normal frame is drawn, it is copied and redrawn through a filter.
//
//   flying-fox: about 0.5% of its light cells are cones, of two types (blue, and one green long-wave cone), so by day
//     colour is muted and reds and greens merge (a two-cone colour model, Machado et al. 2009). At night it sees with
//     rods: one channel, most sensitive to blue-green light, so the night is grey and blue-green with no colour. Detail
//     is softer than ours. Trees in flower show by scent: their scent glow stays in colour on top of the filter.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export const VISION = {
  cockatoo: {
    name: 'Cockatoo vision', key: 'cockatooVision', sat: 1.24, soft: 0, nightGain: 0.88, tint: [0.79, 0.87, 1.04],
    // Art direction for a three-channel display. Preserve neutral plumage
    // while separating the gold of seed heads and crests from the canopy.
    cones: [1.07, 0.03, -0.10, -0.06, 1.13, -0.07, 0.06, -0.14, 1.08],
    rods: [0.23, 0.63, 0.14],
    note: 'Cockatoo vision · Look for gold among the grass and under gums. Tap Look for names and distances.',
  },
  flyingfox: {
    key: 'vision', // Preserve the original setting in existing saves.
    name: 'Flying-fox vision', sat: 0.5, soft: 1.1, nightGain: 1.18, tint: [0.84, 0.97, 1.1],
    // two cone types: a protanope-style matrix (rows are output R, G, B in linear light)
    cones: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
    rods: [0.05, 0.56, 0.39],
    note: 'Flying-fox vision, a game visualisation. Flying-foxes see well in dim light but with little colour: at night only the rods work, and by day they have just two cone types. Trees in flower show by their scent.',
  },
};

// A single, depth-tested batch sits on the actual edible instances. It never
// reveals a goal, grants food or shows through branches. The usual Look action
// still handles discovery. Spent portions disappear along with the food.
export class SeedHighlights {
  constructor(scene) {
    const geometry = new THREE.BufferGeometry();
    this.xyz = new THREE.BufferAttribute(new Float32Array(96 * 3), 3);
    this.xyz.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.xyz);
    geometry.setDrawRange(0, 0);
    this.mesh = new THREE.Points(geometry, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      uniforms: { scale: { value: 1 } },
      vertexShader: `
        uniform float scale;
        varying float alpha;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position, 1.0);
          float dist = length(eye.xyz);
          alpha = smoothstep(0.25, 1.1, dist) * (1.0 - smoothstep(25.0, 68.0, dist));
          gl_PointSize = clamp(48.0 / max(1.0, dist), 6.0, 14.0) * scale;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        varying float alpha;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = abs(p.x) + 0.72 * abs(p.y);
          float core = 1.0 - smoothstep(0.08, 0.26, d);
          float haze = 1.0 - smoothstep(0.0, 0.5, length(p));
          // Dark diamond edge against sunlit soil, pale centre in shade.
          // The point still depth-tests against the trunk and undergrowth.
          float rim = 1.0 - smoothstep(.235, .34, d);
          vec3 shell = mix(vec3(.108,.072,.045), vec3(1., .87, .54), core);
          gl_FragColor = vec4(shell, alpha * (.78 * rim + .22 * haze));
        }`,
    }));
    this.mesh.name = 'Seed heads and gum nuts';
    this.mesh.visible = this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  update(g) {
    const { mesh, xyz } = this;
    const pos = g.animal.pos;
    let count = 0;
    for (const n of g.res.nodes) {
      if (n.kind !== 'lawn' && n.kind !== 'gumnut') continue;
      if (!n.uses || n.dormant || !n.mesh?.visible || g.eco.closed?.has(n.tree)) continue;
      if ((n.x - pos.x) ** 2 + (n.z - pos.z) ** 2 > 74 ** 2) continue;
      const shown = Math.ceil(n.per * n.uses / n.max);
      for (let i = 0; i < shown && count < xyz.count; i += 4) {
        const e = n.mesh.userData.base[n.first + i].elements;
        xyz.setXYZ(count++, e[12], e[13] + (n.kind === 'lawn' ? 0.2 : 0.08), e[14]);
      }
      if (count === xyz.count) break;
    }
    mesh.material.uniforms.scale.value = g.renderer.getPixelRatio();
    mesh.geometry.setDrawRange(0, count);
    xyz.needsUpdate = count > 0;
    mesh.visible = count > 0;
  }
}

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FRAG = `
uniform sampler2D tFrame; uniform vec2 off; uniform float night, sat, gain; uniform mat3 cones; uniform vec3 rods, tint;
uniform bool sharp;
varying vec2 vUv;
void main() {
  // soft focus: two bilinear taps (each blends four pixels); squaring approximates the screen's gamma, which is cheap
  vec3 c;
  if (sharp) {
    vec3 center = texture2D(tFrame, vUv).rgb;
    vec3 fringe = 0.5 * (texture2D(tFrame, vUv - off).rgb + texture2D(tFrame, vUv + off).rgb);
    vec3 detail = clamp(center - fringe, -0.10, 0.10);
    vec3 plumage = clamp(center + 0.38 * detail, 0.0, 1.0);
    c = plumage * plumage;
  } else {
    vec3 a = texture2D(tFrame, vUv - off).rgb, b = texture2D(tFrame, vUv + vec2(off.x, -off.y)).rgb;
    c = 0.5 * (a * a + b * b);
  }
  vec3 d = max(cones * c, 0.0);
  d = mix(vec3(dot(d, vec3(0.2126, 0.7152, 0.0722))), d, sat);
  vec3 n = vec3(dot(c, rods)) * tint * gain;
  gl_FragColor = vec4(sqrt(clamp(mix(d, n, night), 0.0, 1.0)), 1.0);
}`;

export class Vision {
  constructor(g) {
    this.g = g; const W = g.W, base = W.render;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { sharp: { value: false }, tFrame: { value: null }, off: { value: new THREE.Vector2() }, night: { value: 0 }, sat: { value: 1 }, gain: { value: 1 },
        cones: { value: new THREE.Matrix3() }, rods: { value: new THREE.Vector3() }, tint: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.size = new THREE.Vector2(); this.tex = null; this.frames = 0;
    W.render = dt => {
      const V = this.active();
      if (V === VISION.cockatoo) {
        this.seeds ||= new SeedHighlights(g.scene);
        this.seeds.update(g);
      } else if (this.seeds) this.seeds.mesh.visible = false;
      if (!V) return base(dt);
      const glow = g.res?.glow, gv = !!glow?.visible; if (glow) glow.visible = false;
      base(dt); this.post(V);
      if (glow && gv) { glow.visible = true; this.overlay(glow); }
    };
  }
  // the view for the current animal, when it is switched on
  active() {
    const g = this.g, v = VISION[g.animal?.species.id];
    return v && g.save?.settings?.[v.key] ? v : null;
  }
  set(V) {
    const u = this.mat.uniforms; if (this.V === V) return; this.V = V;
    u.sharp.value = V === VISION.cockatoo;
    u.cones.value.set(...V.cones); u.rods.value.set(...V.rods); u.tint.value.set(...V.tint); u.sat.value = V.sat;
  }
  post(V) {
    const r = this.g.W.renderer, u = this.mat.uniforms; this.set(V);
    r.getDrawingBufferSize(this.size); const w = this.size.x | 0, h = this.size.y | 0;
    if (!this.tex || this.tex.image.width !== w || this.tex.image.height !== h) {
      this.tex?.dispose(); this.tex = new THREE.FramebufferTexture(w, h); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; u.tFrame.value = this.tex;
    }
    r.setRenderTarget(null); r.copyFramebufferToTexture(this.tex);
    const px = u.sharp.value ? 0.8 : V.soft * r.getPixelRatio(); u.off.value.set(px / w, px / h);
    const night = THREE.MathUtils.clamp(this.g.W.atmo?.night ?? 0, 0, 1); u.night.value = night; u.gain.value = 1 + (V.nightGain - 1) * night;
    const ac = r.autoClear; r.autoClear = false; r.render(this.quad, this.cam); r.autoClear = ac; this.frames++;
  }
  // the scent glow is a sense, not sight: it is drawn in colour on top of the filtered view
  // (a little larger and stronger than usual, since the view leans on it)
  overlay(glow) {
    const r = this.g.W.renderer, m = glow.material, ac = r.autoClear, op = m.opacity, sz = m.size;
    m.opacity = Math.min(1, op * 1.5 + 0.1); m.size = sz * 1.35; r.autoClear = false;
    if (this.g.W.composer) r.clearDepth();   // the ambient-occlusion path ends with a full-screen pass that fills the depth buffer
    r.render(glow, this.g.camera); r.autoClear = ac; m.opacity = op; m.size = sz;
  }
}
