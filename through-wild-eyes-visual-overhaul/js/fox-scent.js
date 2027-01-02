import * as T from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// A short, local wisp at each flowering crown. The separate navigation cues
// still decide which tree Sniff identifies. Nothing here discovers food.
export class FoxScent {
  constructor(g) {
    this.g = g;
    this.phase = 0;
    this.limit = g.presetName === 'low' ? 2 : 4;
    this.steps = g.presetName === 'low' ? 18 : 28;
    this.sources = [];
    const geometry = new T.BufferGeometry(), count = this.limit * this.steps;
    this.points = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
    this.density = new T.BufferAttribute(new Float32Array(count), 1).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position', this.points);
    geometry.setAttribute('density', this.density);
    geometry.setDrawRange(0, 0);
    this.mesh = new T.Points(geometry, new T.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending,
      uniforms: {scale: {value: 1}, strength: {value: 0}},
      vertexShader: `
        uniform float scale, strength;
        attribute float density;
        varying float alpha;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position, 1.);
          float d = length(eye.xyz);
          alpha = density * strength * smoothstep(1., 6., d);
          gl_PointSize = clamp(530. / max(1., d), 5., 18.) * scale;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        varying float alpha;
        void main() {
          vec2 p = gl_PointCoord * 2. - 1.;
          float falloff = max(0., 1. - dot(p, p));
          gl_FragColor = vec4(1., .74, .36, alpha * falloff * falloff);
        }`,
    }));
    this.mesh.name = 'Blossom scent at the crown';
    this.mesh.visible = this.mesh.frustumCulled = false;
  }

  update(dt = 0, strength = 0) {
    const {g, mesh, sources, steps} = this;
    const {glow, scented, glowBoost = 0} = g.res || {};
    sources.length = 0;
    // Keep scent in the existing colour overlay. Reseeding the park replaces
    // the entire resource group, so never retain an obsolete parent.
    if (mesh.parent && (mesh.parent !== glow || !strength)) mesh.removeFromParent();
    mesh.visible = false;
    mesh.geometry.setDrawRange(0, 0);
    if (!strength || !glow?.visible || !scented || g.animal.species.id !== 'flyingfox' ||
        g.tour?.scenes?.stage || g.tour?.replay || (g.tour && g.autopilot?.on) || g.lens?.active || g.photo ||
        g.night?.plume?.visible) return;

    // Let the adventure lead to its chosen tree, with a clear skyline for
    // the Powerhouse reveal and the return flight.
    const destination = g.dusk?.site;
    if (g.dusk && g.dusk.step !== 'nectar' && g.dusk.step !== 'carry') return;
    const guided = g.instincts?.plume?.mesh?.visible ? g.instincts.node : null;
    const p = g.animal.pos, range = 180 + 170 * glowBoost;
    const distance = n => (n.x - p.x) ** 2 + (n.z - p.z) ** 2;
    for (const n of scented) {
      if (n.kind !== 'blossom' || n === guided || n.uses <= 0 || n.dormant ||
          g.eco?.closed?.has(n.tree) || g.env.branches?.closed?.has(n.tree) ||
          (g.dusk && n.tree !== destination?.tree) || distance(n) >= range * range) continue;
      sources.push(n);
    }
    if (!sources.length) return;
    if (sources.length > this.limit) {
      sources.sort((a, b) => distance(a) - distance(b));
      sources.length = this.limit;
    }
    const still = g.rig?.reduced || g.save?.settings?.reduced;
    const {x, z} = g.env.wind, speed = Math.hypot(x, z);
    const wind = !still && speed > .06;
    const dx = wind ? x / speed : 1, dz = wind ? z / speed : 0;
    const length = wind ? Math.min(25, 5 + 6 * speed) : 0;
    if (!still && !g.paused) this.phase += Math.min(.05, dt) * (.09 + .02 * Math.min(6, speed));
    const t = still ? 0 : this.phase;
    let count = 0;
    for (const n of sources) {
      const seed = n.tree * 2.4;
      const amount = (.5 + .5 * n.uses / n.max) *
        (1 - T.MathUtils.smoothstep(Math.sqrt(distance(n)), range * .62, range));
      for (let i = 0; i < steps; i++) {
        const u = ((i + .5) / steps + t) % 1;
        const curl = seed + 9 * u + 3 * t;
        const across = Math.sin(curl) * (1 + u) + Math.cos(i * 8) * (.4 + u);
        const along = length * u + Math.sin(seed + i * 5) * n.r * .33;
        this.points.setXYZ(count, n.x + dx * along - dz * across,
          n.y + .46 * n.r + 4 * u + .7 * Math.sin(curl * .7 + i),
          n.z + dz * along + dx * across);
        // Fade each mote in and out as it cycles back to the flowers.
        this.density.setX(count++, amount * 6 * u * (1 - u) ** 2);
      }
    }
    mesh.material.uniforms.scale.value = g.renderer.getPixelRatio();
    mesh.material.uniforms.strength.value = strength * (.21 + .25 * glowBoost);
    mesh.geometry.setDrawRange(0, count);
    this.points.needsUpdate = this.density.needsUpdate = true;
    if (!mesh.parent) glow.add(mesh);
    mesh.visible = true;
  }
}
