// Two illustrative views of the same park. Material cues follow the animal,
// foliage and food. The final screen pass leaves captions and controls alone.
import {foxSight, NightMeter} from './fox-light.js?v=4830a810e6';
import {FoxScent} from './fox-scent.js?v=4830a810e6';
import { cockatooUV } from './cockatoo-uv.js?v=4830a810e6';
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

export const VISION = {
  cockatoo: {
    name: 'Cockatoo vision', key: 'cockatooVision', sat: 1.19, soft: 0, nightGain: 0.88, tint: [0.79, 0.87, 1.04],
    // Art direction for a three-channel display. Preserve neutral plumage
    // while separating the gold of seed heads and crests from the canopy.
    cones: [1.10, -0.045, -0.055, -0.045, 1.10, -0.055, 0.03, -0.12, 1.09],
    rods: [0.23, 0.63, 0.14],
    note: 'Cockatoos see ultraviolet light. Violet suggests UV patterns on feathers and leaves. Gold marks seeds and gum nuts.',
  },
  flyingfox: {
    key: 'vision', // Preserve the original setting in existing saves.
    name: 'Flying-fox vision', sat: 0.5, soft: 1.15, nightGain: 1.14, tint: [0.50, 0.72, 1.0],
    // two cone types: a protanope-style matrix (rows are output R, G, B in linear light)
    cones: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
    rods: [0.05, 0.56, 0.39],
    note: 'Flying foxes use sight and smell at night. Silver edges help you see branches. Tap Sniff to follow the scent of blossoms.',
  },
};

// A single, depth-tested batch sits on the actual edible instances. It never
// reveals a goal, grants food or shows through branches. The usual Look action
// still handles discovery. Spent portions disappear along with the food.
export class SeedHighlights {
  constructor(scene) {
    const geometry = new THREE.BufferGeometry();
    this.nearby = [];
    this.xyz = new THREE.BufferAttribute(new Float32Array(96 * 3), 3);
    this.xyz.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.xyz);
    geometry.setDrawRange(0, 0);
    this.mesh = new THREE.Points(geometry, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      uniforms: { scale: { value: 1 }, strength: cockatooUV },
      vertexShader: `
        uniform float scale, strength;
        varying float alpha;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position, 1.0);
          float dist = length(eye.xyz);
          alpha = strength * smoothstep(0.18, 0.75, dist) * (1.0 - smoothstep(21.0, 55.0, dist));
          gl_PointSize = clamp(72.0 / max(1.0, dist), 8.0, 17.0) * scale;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        varying float alpha;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          // A small oat-shaped glint with a dark rim reads on both soil
          // and grass. It stays attached to the seed as the camera moves.
          float d = length(vec2(1.35 * (p.x + .32 * p.y), .85 * p.y));
          float rim = 1.0 - smoothstep(.27, .37, d);
          float kernel = 1.0 - smoothstep(.17, .26, d);
          vec3 gold = mix(vec3(1., .61, .07), vec3(1., .99, .77), 1. - smoothstep(.04, .18, d));
          gl_FragColor = vec4(mix(vec3(.20, .10, .025), gold, kernel), alpha * rim);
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
    const near = this.nearby;
    near.length = 0;
    const distance = n => (n.x - pos.x) ** 2 + (n.z - pos.z) ** 2;
    for (const n of g.res.nodes) {
      if (n.kind !== 'lawn' && n.kind !== 'gumnut') continue;
      if (!n.uses || n.dormant || !n.mesh?.visible || g.eco.closed?.has(n.tree)) continue;
      if (distance(n) <= 74 ** 2) near.push(n);
    }
    // Prefer close patches when more than 96 seed heads are in range.
    if (near.length > 9) near.sort((a,b) => distance(a) - distance(b));
    for (const n of near) {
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
uniform bool sharp; uniform float strength, foxFade; uniform sampler2D exposure;
varying vec2 vUv;
void main() {
  // All samples come from the same frame. Keep a sharp centre when the view fades.
  vec3 c, original;
  float contour=0.;
  if (sharp) {
    vec3 center = texture2D(tFrame, vUv).rgb;
    original = center;
    vec3 fringe = 0.5 * (texture2D(tFrame, vUv - off).rgb + texture2D(tFrame, vUv + off).rgb);
    vec3 detail = clamp(center - fringe, -0.10, 0.10);
    vec3 plumage = clamp(center + 0.38 * detail, 0.0, 1.0);
    c = plumage * plumage;
  } else {
    original = texture2D(tFrame,vUv).rgb;
    vec2 across=vec2(off.x,-off.y);
    vec3 around=.25*(texture2D(tFrame,vUv-off).rgb+texture2D(tFrame,vUv+off).rgb
      +texture2D(tFrame,vUv-across).rgb+texture2D(tFrame,vUv+across).rgb);
    contour=clamp(dot(original-around,rods),-.085,.085);
    vec3 eye=mix(original,around,.14);
    c=eye*eye;
  }
  vec3 d = max(cones * c, 0.0);
  d = mix(vec3(dot(d, vec3(0.2126, 0.7152, 0.0722))), d, sat);
  vec3 n = vec3(dot(c, rods)) * tint * gain;
  if (sharp) {
    // Separate yellow food and crests from the green background, leaving
    // whites neutral. Lift dim edges without changing the sky or HUD.
    float green = smoothstep(.005, .11, c.g - max(c.r, c.b));
    d = mix(d, vec3(.48*d.r, .96*d.g, .8*d.b + .47*d.g), green);
    d += max(c - d, 0.) * .28;
  } else {
    // Compress glare, open shaded detail, keep a black point. Silver at
    // the bright end and blue in the shadows suggest moonlit water.
    float light=texture2D(exposure,vec2(.5)).r;
    float luma=sqrt(max(0.,dot(c,rods)));
    float lift=mix(.165,.025,light)*smoothstep(.014,.18,luma);
    float value=clamp(luma*sqrt(gain)+lift*(1.-luma)+.58*contour,0.,1.);
    value-=.075*smoothstep(.66,1.,value);
    vec3 silver=mix(tint,vec3(.96,1.,1.),smoothstep(.08,.79,value));
    n=silver*value;
    n*=n;
  }
  vec3 viewColour = sqrt(clamp(mix(d, n, night), 0.0, 1.0));
  gl_FragColor = vec4(mix(original, viewColour, sharp ? strength : foxFade), 1.0);
}`;

export class Vision {
  constructor(g) {
    this.g = g; const W = g.W, base = W.render;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { strength: cockatooUV, foxFade:{value:0}, exposure:{value:null}, sharp: { value: false }, tFrame: { value: null }, off: { value: new THREE.Vector2() }, night: { value: 0 }, sat: { value: 1 }, gain: { value: 1 },
        cones: { value: new THREE.Matrix3() }, rods: { value: new THREE.Vector3() }, tint: { value: new THREE.Vector3(1, 1, 1) } },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.size = new THREE.Vector2(); this.tex = null; this.frames = 0;
    W.render = dt => {
      const V = this.advance(dt);
      // Cutaways are staged at a different place in the park. Only show
      // the real seeds in that shot, never distant gameplay markers.
      if (V === VISION.cockatoo && !g.tour?.scenes?.stage && !g.lens?.active) {
        this.seeds ||= new SeedHighlights(g.scene);
        this.seeds.update(g);
      } else if (this.seeds) this.seeds.mesh.visible = false;
      const fox=V === VISION.flyingfox;
      if(fox && !this.scent) this.scent=new FoxScent(g);
      this.scent?.update(dt,fox ? this.mat.uniforms.foxFade.value : 0);
      if(!fox) this.meter?.reset();
      if (!V) return base(dt);
      const glow = g.res?.glow, gv = !!glow?.visible; if (glow) glow.visible = false;
      try { base(dt); this.post(V,dt); }
      finally {if(glow)glow.visible=gv;}
      if (gv && !g.tour?.scenes?.stage && !g.lens?.active) this.overlay(glow);
    };
  }
  // The simulation can be paused during a documentary comparison.
  // Use the render clock and reverse from the current amount on rapid taps.
  advance(dt) {
    const g = this.g, id = g.animal?.species.id, requested = this.active();
    const bird = id === 'cockatoo';
    const target = requested ? 1 : 0;
    if (this.species !== id || g.rig?.reduced || g.save.settings.reduced) this.amount = target;
    else {
      const step = THREE.MathUtils.clamp(dt || 0, 0, .05) / .42;
      this.amount += THREE.MathUtils.clamp(target - this.amount, -step, step);
    }
    this.species = id;
    const t = this.amount;
    const fade=t*t*(3-2*t);
    cockatooUV.value = bird ? fade : 0;
    const fox=id==='flyingfox' ? fade : 0;
    this.mat.uniforms.foxFade.value=fox;
    foxSight.value=fox*THREE.MathUtils.clamp(g.W.atmo?.night ?? 0,0,1);
    return t>0 ? VISION[id] : requested;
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
  post(V,dt) {
    const r = this.g.W.renderer, u = this.mat.uniforms; this.set(V);
    r.getDrawingBufferSize(this.size); const w = this.size.x | 0, h = this.size.y | 0;
    if (!this.tex || this.tex.image.width !== w || this.tex.image.height !== h) {
      this.tex?.dispose(); this.tex = new THREE.FramebufferTexture(w, h); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; u.tFrame.value = this.tex;
    }
    r.setRenderTarget(null); r.copyFramebufferToTexture(this.tex);
    if(V===VISION.flyingfox){
      this.meter ||= new NightMeter();
      u.exposure.value=this.meter.update(r,this.cam,this.tex,dt);
    }
    const px = u.sharp.value ? 0.8 : Math.max(1,V.soft * r.getPixelRatio()); u.off.value.set(px / w, px / h);
    const night = THREE.MathUtils.clamp(this.g.W.atmo?.night ?? 0, 0, 1); u.night.value = night; u.gain.value = 1 + (V.nightGain - 1) * night;
    const ac = r.autoClear; r.autoClear = false; r.render(this.quad, this.cam); r.autoClear = ac; this.frames++;
  }
  // the scent glow is a sense, not sight: it is drawn in colour on top of the filtered view
  // (a little larger and stronger than usual, since the view leans on it)
  overlay(glow) {
    const r = this.g.W.renderer, m = glow.material, ac = r.autoClear, op = m.opacity, sz = m.size;
    const fade=this.mat.uniforms.foxFade.value;
    m.opacity = Math.min(1, op*(1+.22*fade)); m.size=sz*(1+.18*fade); r.autoClear = false;
    if (this.g.W.composer) r.clearDepth();   // the ambient-occlusion path ends with a full-screen pass that fills the depth buffer
    try { r.render(glow, this.g.camera); }
    finally { r.autoClear = ac; m.opacity = op; m.size = sz; }
  }
}
