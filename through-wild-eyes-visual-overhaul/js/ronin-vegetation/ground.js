import { random } from './field.js?v=457aea96a7';
import { texture, leaflet } from './foliage.js?v=457aea96a7';

// Seamless, fine-scale dry stems and leaf fragments. Modulate the existing
// soils with this detail instead of replacing the park's terrain blend.
function thatch(c) {
  const r = random(3707);
  c.fillStyle = '#888774';
  c.fillRect(0, 0, 512, 512);
  // Pool dry and fresh growth in soft, seamless patches. These survive
  // minification so scale and parallax remain readable above the grass.
  for (let i = 0; i < 110; i++) {
    const x = r() * 512, y = r() * 512, radius = 18 + 43 * r();
    const tint = r() < .47 ? '#b9aa75' : '#546e46';
    for (const u of [x - 512, x, x + 512]) for (const v of [y - 512, y, y + 512]) {
      if (u < -radius || u > 512 + radius || v < -radius || v > 512 + radius) continue;
      const spot = c.createRadialGradient(u, v, 0, u, v, radius);
      spot.addColorStop(0, tint + 'a8');
      spot.addColorStop(1, tint + '00');
      c.fillStyle = spot;
      c.fillRect(u - radius, v - radius, radius * 2, radius * 2);
    }
  }
  for (let i = 0; i < 11500; i++) {
    const x = r() * 512,
      y = r() * 512,
      a = 6.283 * r(),
      l = r() * 16 + 2,
      dx = l * Math.cos(a),
      dy = l * Math.sin(a);
    const colour = 'hsl(' + (39 + 43 * r()) + ',22%,' + (25 + 42 * r()) + '%)';
    for (const u of x < 20 ? [x, x + 512] : x > 492 ? [x, x - 512] : [x])
      for (const v of y < 20 ? [y, y + 512] : y > 492 ? [y, y - 512] : [y]) {
        if (i % 13 === 0) leaflet(c, u, v, dx, dy, 3, 3, colour);
        else {
          c.strokeStyle = colour;
          c.lineWidth = 0.5 + 1.6 * r();
          c.beginPath();
          c.moveTo(u, v);
          c.quadraticCurveTo(u + dx * 0.5 - 3, v + dy * 0.4, u + dx, v + dy);
          c.stroke();
        }
      }
  }
}

// The detailed park used 17 fragment samplers with lighting and shadows.
// WebGL 2 guarantees 16. These four linear normal maps have identical sizes
// and filters, so independent array layers can share a single sampler.
const soilNormals = ['nGravel', 'nAsphalt', 'nMud', 'nLitter'];

function normalLayers(T, uniforms) {
  const maps = soilNormals.map(name => uniforms[name]?.value);
  const first = maps[0], { width, height } = first?.image ?? {};
  if (!width || !height || !maps.every(m => m?.image?.width === width && m.image.height === height)) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const stride = width * height * 4;
    const pixels = new Uint8Array(stride * maps.length);
    // WebGL cannot flip rows during a 3D upload. Match the original 2D maps.
    maps.forEach(({ image, flipY }, layer) => {
      ctx.setTransform(1, 0, 0, flipY ? -1 : 1, 0, flipY ? height : 0);
      ctx.drawImage(image, 0, 0);
      pixels.set(ctx.getImageData(0, 0, width, height).data, layer * stride);
    });
    const layers = new T.DataArrayTexture(pixels, width, height, maps.length);
    for (const key of ['wrapS', 'wrapT', 'minFilter', 'magFilter', 'anisotropy', 'generateMipmaps'])
      layers[key] = first[key];
    layers.needsUpdate = true;
    return layers;
  } catch {
    // Canvas readback can be unavailable in a restricted browser.
    return null;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export function groundLight(T, map, materials, profile, wind) {
  // Reuse the habitat buffer and one sampler for both shade and paths.
  const shade = new T.DataTexture(map.ground, map.width, map.height, T.RGFormat);
  shade.magFilter = T.LinearFilter;
  shade.minFilter = T.LinearMipmapLinearFilter;
  shade.generateMipmaps = true;
  shade.needsUpdate = true;
  const det = texture(T, profile.card, thatch);
  det.wrapS = det.wrapT = T.RepeatWrapping;
  let normals;
  const restore = [];
  for (const [material, fine] of materials) {
    const compile = material.onBeforeCompile,
      previousKey = material.customProgramCacheKey;
    restore.push(() => {
      material.onBeforeCompile = compile;
      material.customProgramCacheKey = previousKey;
      material.needsUpdate = true;
    });
    material.onBeforeCompile = (shader) => {
      compile(shader);
      if (fine && material.normalMap) {
        if (normals === undefined) normals = normalLayers(T, shader.uniforms);
        if (normals) shader.uniforms.rvNormals = { value: normals };
        // If the browser blocks packing, reuse the grass normal at the
        // original soil scales. Keep all colour, path and shadow layers.
        shader.fragmentShader = shader.fragmentShader.replace(
          'uniform sampler2D ' + soilNormals.join(', ') + ';',
          normals ? 'uniform highp sampler2DArray rvNormals;' : '',
        );
        soilNormals.forEach((name, layer) => {
          delete shader.uniforms[name];
          shader.fragmentShader = shader.fragmentShader.replace(
            new RegExp('texture2D[(]' + name + ', *([^)]+)[)]', 'g'),
            normals ? `texture(rvNormals, vec3($1, ${layer}.0))` : 'texture2D(normalMap, $1)',
          );
        });
      }
      shader.uniforms.rvShade = { value: shade };
      shader.uniforms.rvArea = { value: new T.Vector4(map.x0, map.z0, 1 / map.width, 1 / map.height) };
      shader.uniforms.rvTime = wind.time;
      shader.uniforms.rvShadow = wind.shadow;
      shader.uniforms.rvAxis = wind.axis;
      // Preserve the sampler budget of the full PBR terrain. Its second
      // albedo slot can carry near-field detail as well as meadow colour.
      if (fine) shader.uniforms.tGrass2 = { value: det };
      else shader.uniforms.det = { value: det };
      const coord = fine ? 'vWP.xz' : 'vW',
        tex = fine ? 'tGrass2' : 'det';
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
        uniform vec4 rvShadow; uniform vec2 rvAxis;
        uniform sampler2D rvShade; uniform vec4 rvArea; uniform float rvTime;`,
        )
        .replace(
          'col = mix(col, texture2D(tLitter',
          `
          col *= vec3(.96,1.08,.88);
          col = mix(col, texture2D(tLitter`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 localGround=${coord};
          // Soft contact on both terrain grids, including Low without PCF.
          vec2 dAnimal=(localGround-rvShadow.xy)*rvShadow.z;
          float across=dot(dAnimal,vec2(rvAxis.y,-rvAxis.x));
          float falloff=clamp(1.-dot(dAnimal,dAnimal)-1.6*across*across,0.,1.);
          diffuseColor.rgb*=1.-rvShadow.w*falloff*falloff;
          vec2 habitat=texture2D(rvShade,(localGround-rvArea.xy)*rvArea.zw).rg;
          float cover=habitat.r;
          float path=habitat.g*${fine ? '(1.-max(SPL.g,SPL.b))' : '1.'};
          float meadow=${fine ? '1.-max(SPL.r,max(SPL.g,SPL.b))' : '.65'}*(1.-path);
          vec3 stems=texture2D(${tex},localGround*.32).rgb;
          float patchTone=${fine ? 'MAC' : 'texture2D(det,localGround.yx*.024).r*2.'};
          float pool=${profile.simple ? 'stems.g+.24*(patchTone-.46)' : 'texture2D(' + tex + ',localGround.yx*.019+vec2(.00023*rvTime,0.)).g'};
          float sunGap=smoothstep(.15,.33,pool);
          float wear=smoothstep(.29,.64,patchTone);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.48)+stems*2.34,meadow);
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.08,.93,.8),vec3(.78,1.14,.91),wear),meadow*(1.-.55*cover));
          // Muted sandstone and warm scuffed verges on both terrain grids.
          float centre=smoothstep(.17,.83,path);
          vec3 gravel=vec3(.44,.346,.225)*(.73+.77*stems.g+.18*patchTone);
          diffuseColor.rgb=mix(diffuseColor.rgb,gravel,path*(.29+.26*centre));
          diffuseColor.rgb*=1.-.24*path*(1.-centre);
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,.78,.67),cover*meadow);
          diffuseColor.rgb*=1.-cover*(.63-.43*sunGap);
          diffuseColor.rgb*=1.-.33*smoothstep(.78,1.,cover);
        `,
        );
    };
    material.customProgramCacheKey = () => 'ronin-ground-' + fine;
    material.needsUpdate = true;
  }
  return () => {
    for (const fn of restore) fn();
    shade.dispose();
    normals?.dispose();
    det.dispose();
  };
}
