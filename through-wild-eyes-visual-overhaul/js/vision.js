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
  flyingfox: {
    name: 'Flying-fox vision', sat: 0.5, soft: 1.1, nightGain: 1.18, tint: [0.84, 0.97, 1.1],
    // two cone types: a protanope-style matrix (rows are output R, G, B in linear light)
    cones: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
    rods: [0.05, 0.56, 0.39],
    note: 'Flying-fox vision, a game visualisation. Flying-foxes see well in dim light but with little colour: at night only the rods work, and by day they have just two cone types. Trees in flower show by their scent.',
  },
};

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FRAG = `
uniform sampler2D tFrame; uniform vec2 off; uniform float night, sat, gain; uniform mat3 cones; uniform vec3 rods, tint;
varying vec2 vUv;
void main() {
  // soft focus: two bilinear taps (each blends four pixels); squaring approximates the screen's gamma, which is cheap
  vec3 a = texture2D(tFrame, vUv - off).rgb, b = texture2D(tFrame, vUv + vec2(off.x, -off.y)).rgb;
  vec3 c = 0.5 * (a * a + b * b);
  vec3 d = max(cones * c, 0.0);
  d = mix(vec3(dot(d, vec3(0.2126, 0.7152, 0.0722))), d, sat);
  vec3 n = vec3(dot(c, rods)) * tint * gain;
  gl_FragColor = vec4(sqrt(clamp(mix(d, n, night), 0.0, 1.0)), 1.0);
}`;

export class Vision {
  constructor(g) {
    this.g = g; const W = g.W, base = W.render;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tFrame: { value: null }, off: { value: new THREE.Vector2() }, night: { value: 0 }, sat: { value: 1 }, gain: { value: 1 },
        cones: { value: new THREE.Matrix3() }, rods: { value: new THREE.Vector3() }, tint: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.size = new THREE.Vector2(); this.tex = null; this.frames = 0;
    W.render = dt => {
      const V = this.active(); if (!V) return base(dt);
      const glow = g.res?.glow, gv = !!glow?.visible; if (glow) glow.visible = false;
      base(dt); this.post(V);
      if (glow && gv) { glow.visible = true; this.overlay(glow); }
    };
  }
  // the view for the current animal, when it is switched on
  active() { const g = this.g; return g.save?.settings?.vision ? VISION[g.animal?.species.id] || null : null; }
  set(V) {
    const u = this.mat.uniforms; if (this.V === V) return; this.V = V;
    u.cones.value.set(...V.cones); u.rods.value.set(...V.rods); u.tint.value.set(...V.tint); u.sat.value = V.sat;
  }
  post(V) {
    const r = this.g.W.renderer, u = this.mat.uniforms; this.set(V);
    r.getDrawingBufferSize(this.size); const w = this.size.x | 0, h = this.size.y | 0;
    if (!this.tex || this.tex.image.width !== w || this.tex.image.height !== h) {
      this.tex?.dispose(); this.tex = new THREE.FramebufferTexture(w, h); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; u.tFrame.value = this.tex;
    }
    r.setRenderTarget(null); r.copyFramebufferToTexture(this.tex);
    const px = V.soft * r.getPixelRatio(); u.off.value.set(px / w, px / h);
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
