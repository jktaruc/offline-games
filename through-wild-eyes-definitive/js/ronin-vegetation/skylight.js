// Project one tile of canopy openings on a slant through the understorey.
// The offset is relative to a fixed elevation so no pattern follows the
// camera or slips when the host moves its directional light's target.
export const skylight = `
uniform vec4 rvSky;
uniform vec3 rvWarmth;
vec2 rvGlade(vec3 p) {
  vec2 q=p.xz+(8.-p.y)*rvSky.xy;
  return mat2(.154,.046,-.046,.154)*q+vec2(.057,-.031)+rvSky.z*vec2(.002,.003);
}
float rvOpening(float coverage) {
  // A broad penumbra surrounds smaller pools of direct sun.
  float edge=smoothstep(.407,.707,coverage);
  return edge*(.26+.74*edge)*rvSky.w;
}`;

// Extinction at the tree's foot keeps the two tree representations in
// agreement through camera orbits. The colour is linear, before host fog.
export const woodlandAir = `
uniform vec4 rvAir;
uniform vec3 rvSun;
float rvDepth(float range) {
  float metres=max(0.,range-6.);
  return rvAir.w*metres/(metres+89.);
}`;

export function canopyLight(T, tile) {
  const sky = { value: new T.Vector4(0, 0, 0, 1) };
  const warmth = { value: new T.Vector3(1, 1, 1) };
  const air = { value: new T.Vector4(0, 0, 0, 0) };
  const sun = { value: new T.Vector3() },
    clock = { value: 0 };
  return {
    sky,
    air,
    warmth,
    sun,
    time: clock,
    tile: { value: tile },
    update(direction, daylight, time, strength) {
      sun.value.copy(direction);
      const amber = 1 - T.MathUtils.smoothstep(direction.y, 0.04, 0.51);
      warmth.value.set(1 + 0.39 * amber, 1 - 0.01 * amber, 1 - 0.38 * amber);
      const day = Math.max(0, Math.min(1, daylight));
      // Cool skylight separates successive crowns. Warm the scattering
      // at low sun, but leave the host's moonlight and weather in charge.
      air.value.set(0.136 + amber * 0.15, 0.211 + amber * 0.027, 0.229 - amber * 0.087, 0.55 * day);
      clock.value = time;
      const d = 1 / Math.max(0.62, direction.y);
      sky.value.set(direction.x * d, direction.z * d, Math.sin(time * 0.73) * Math.min(1, strength), day);
    },
  };
}

// Reuse the terrain detail texture's alpha. Its colour stays on the ground.
// Project world coordinates in the vertex shader on both rooted and swaying meshes.
export function lightPatch(shader, light, kind) {
  shader.uniforms.rvOpenings = light.tile;
  shader.uniforms.rvSky = light.sky;
  shader.uniforms.rvWarmth = light.warmth;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\n' + skylight + '\nvarying vec2 rvPoint;')
    .replace(
      '#include <project_vertex>',
      `
      vec4 rvP=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        rvP=instanceMatrix*rvP;
      #endif
      rvPoint=rvGlade((modelMatrix*rvP).xyz);
      #include <project_vertex>`,
    );
  const foliage = kind === 'fern';
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\n' + skylight + '\nuniform sampler2D rvOpenings; varying vec2 rvPoint;',
    )
    .replace(
      '#include <opaque_fragment>',
      `
      float shaft=rvOpening(texture2D(rvOpenings,rvPoint).a);
      float canopy=${kind === 'wood' ? '1.-smoothstep(2.4,9.,vWood.y)' : '1.'};
      vec3 ambient=mix(vec3(1.),vec3(.34,.48,.65),rvSky.w);
      outgoingLight*=mix(vec3(1.),mix(ambient,vec3(3.68,3.42,2.37)*rvWarmth,shaft),canopy);
      ${foliage ? `outgoingLight+=diffuseColor.rgb*vec3(.96,.97,.39)*shaft+diffuseColor.rgb*vec3(.058,.103,.132)*rvSky.w;` : ''}
      #include <opaque_fragment>`,
    );
}

// Three r187 rotates its five PCF samples with screen-space noise. A
// stationary triangle of hardware-filtered comparisons avoids that noise
// on tiny leaves. Only patch the local material, and keep the original
// chunk on other Three revisions if the expected PCF block is absent.
export function stableShadows(T, shader, profile) {
  if (profile.simple) return;
  const src = T.ShaderChunk.shadowmap_pars_fragment;
  const block =
    /float phi = interleavedGradientNoise\( gl_FragCoord.xy \) \* PI2;\s*shadow = \([^;]*vogelDiskSample\( 4, 5, phi \)[^;]+\) \* 0\.2;/;
  const local = src.replace(
    block,
    `
    shadow = (
      texture(shadowMap,vec3(shadowCoord.xy+vec2(.0,.73)*radius,shadowCoord.z))+
      texture(shadowMap,vec3(shadowCoord.xy+vec2(-.632,-.365)*radius,shadowCoord.z))+
      texture(shadowMap,vec3(shadowCoord.xy+vec2(.632,-.365)*radius,shadowCoord.z))
    )*(1./3.);`,
  );
  if (local !== src)
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', local);
}

// The host's normal override has no alpha test or instanced wind. Solid
// rectangles in this pass darken clear sky and create spurious edges on
// the soil. Leave solid wood and terrain in the pass. All foliage still
// participates in the regular colour, directional shadow and depth passes.
export function skipSolidCards(mesh, profile) {
  if (profile.mobile) return;
  const before = mesh.onBeforeRender,
    after = mesh.onAfterRender;
  let count;
  mesh.onBeforeRender = function (...args) {
    before.apply(this, args);
    if (!args[1].overrideMaterial?.isMeshNormalMaterial) return;
    count = this.count;
    this.count = 0;
  };
  mesh.onAfterRender = function (...args) {
    if (count !== undefined) {
      this.count = count;
      count = undefined;
    }
    after.apply(this, args);
  };
  return () => {
    mesh.onBeforeRender = before;
    mesh.onAfterRender = after;
  };
}

// The park draws its lit scene immediately before GTAO. The normal buffer
// needs depth and surface direction only. A second automatic shadow render
// would resubmit all casters, including the same instanced crowns.
export function reuseSceneShadows(aoPass) {
  if (!aoPass?.normalMaterial || typeof aoPass.render !== 'function') return () => {};
  const original = aoPass.render;
  const local = function (renderer, ...args) {
    const shadows = renderer.shadowMap;
    if (!shadows?.enabled || !shadows.autoUpdate || shadows.needsUpdate)
      return original.call(this, renderer, ...args);
    const auto = shadows.autoUpdate;
    try {
      shadows.autoUpdate = false;
      return original.call(this, renderer, ...args);
    } finally {
      shadows.autoUpdate = auto;
    }
  };
  aoPass.render = local;
  return () => {
    if (aoPass.render === local) aoPass.render = original;
  };
}
