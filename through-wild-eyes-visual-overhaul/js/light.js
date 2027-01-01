import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

// The fine ironwork is 18 mm wide. Even at High, individual pickets skip
// pixels in a fly-by. Filter their coverage as a repeating 1.04 m tile,
// following the same fence segments and heights without changing collisions.
function ironwork(W) {
  const { group, colliders } = W.furn;
  const bars = group.children.filter(m => m.isMesh && !m.castShadow && m.material.metalness > .5);
  if (bars.length !== 2) return;
  const xyz = [], uv = [], indices = [];
  for (const { seg } of colliders) {
    if (!seg) continue;
    const [x, z, bx, bz] = seg;
    const dx = bx - x, dz = bz - z, length = Math.hypot(dx, dz);
    const steps = Math.ceil(length / 2);
    if (!steps) continue;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, px = x + dx * t, pz = z + dz * t, y = W.H(px, pz);
      const k = xyz.length / 3, u = t * length / 1.04;
      xyz.push(px, y, pz, px, y + 1.05, pz);
      uv.push(u, 0, u, 1);
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  if (!indices.length) return;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const c = tile.getContext('2d');
  c.scale(256 / 1.04, 256 / 1.05);
  c.fillRect(0, 0, 1.04, 1.05);
  c.fillStyle = 'white';
  for (let i = 0; i < 8; i++) c.fillRect(i * .13, 0, .018, 1.05);
  for (const y of [.12, .95]) c.fillRect(0, 1.05 - y - .02, 1.04, .04);
  const mask = new THREE.CanvasTexture(tile);
  mask.wrapS = THREE.RepeatWrapping;
  mask.anisotropy = 2;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({
    color: bars[0].material.color, alphaMap: mask, transparent: true,
    side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true,
  });
  const fence = new THREE.Mesh(geometry, material);
  fence.name = 'ironwork';
  group.add(fence);
  for (const old of bars) {
    group.remove(old);
    old.geometry.dispose();
  }
}

// The sash bars become subpixel well before the windows do. Blend toward
// the average colour of frame and glass, leaving close-up detail intact.
function windowDetail(W) {
  const processed = new Set();
  for (const building of [W.ogh, W.gate]) building.group.traverse(({ name, material }) => {
    if (!material || processed.has(material) || !['frame', 'glass', 'shutter'].includes(name)) return;
    processed.add(material);
    const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
    const tint = name === 'frame' ? '.15,.17,.16' : name === 'glass' ? '.069,.095,.11' : '.04,.063,.056';
    material.onBeforeCompile = (shader, renderer) => {
      compile(shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${tint}),smoothstep(9.,46.,vViewPosition.z));`);
    };
    material.customProgramCacheKey = () => key + '-' + name;
  });
}

// Extend the park's existing shaders in this scene only. No extra render passes.
export function canopy(W) {
  ironwork(W);
  windowDetail(W);
  W.camera.near = 0.045;
  W.camera.updateProjectionMatrix();
  W.water.material.envMapIntensity = 0.72;
  W.water.material.roughness = 0.21;
  W.water.material.color.set(0x36423b);
  // Reflect the horizon on the rippling surface even at low sun angles.
  // Reuse the water normal rather than rendering another scene from below.
  const water = W.water.material,
    compileWater = water.onBeforeCompile;
  water.onBeforeCompile = (shader) => {
    compileWater(shader);
    shader.uniforms.skyTint = { value: W.scene.fog.color };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 skyTint;')
      .replace(
        '#include <opaque_fragment>',
        `
      float sheen = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
      outgoingLight += (skyTint+vec3(.015,.038,.05)) * (.09+.55*sheen);
      #include <opaque_fragment>`,
      );
  };
  water.customProgramCacheKey = () => 'river-light';
  for (const levels of W.trees.meshes) {
    const mat = levels[0].leaves.material,
      compile = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader) => {
      compile(shader);
      shader.vertexShader = shader.vertexShader.replace(
        'float hgt =',
        'vCrown *= 0.97 + 0.15 * sin(dot(ip.xz,vec2(0.29,0.43))); float hgt =',
      );
      // Reveal the nearest leaves according to their own texture and
      // proximity. Screen-space dithering here sparkles as the player turns.
      shader.fragmentShader = shader.fragmentShader
        .replace(/#include <clipping_planes_fragment>\s*if \(wFade\.w [^\n]*/, `#include <clipping_planes_fragment>
          float leafFade=1.;
          if (wFade.w>0.) {
            leafFade=smoothstep(.68*wFade.w, wFade.w, distance(vFadeW,wFade.xyz));
            if (leafFade<=0.) discard;
          }`)
        .replace('#include <alphatest_fragment>', `
          diffuseColor.a*=smoothstep(0.,min(1.,.55+.7*diffuseColor.g),leafFade);
          #include <alphatest_fragment>`);
      // Keep derivatives (including the material's normal roughness)
      // outside divergent control flow. Only surviving cutout pixels need
      // direct lighting, PCF and environment lookups. Leave the bundled
      // test in place if the shader layout changes.
      const alpha = '#include <alphatest_fragment>';
      const light = '#include <lights_fragment_begin>';
      const end = '#include <dithering_fragment>';
      const source = shader.fragmentShader;
      if (W.presetName === 'high' && mat.alphaTest > 0 && !mat.alphaToCoverage &&
          source.includes(alpha) && source.includes(light) && source.includes(end)) {
        shader.fragmentShader = source.replace(alpha, '')
          .replace(light, 'if (diffuseColor.a >= alphaTest) {\n' + light)
          .replace(end, end + '\n} else { discard; }');
      }
    };
    mat.customProgramCacheKey = () => 'river-canopy';
  }
}
