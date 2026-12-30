import { random } from './field.js';
import { texture, leaflet } from './foliage.js';

// Seamless, fine-scale dry stems and leaf fragments. Modulate the existing
// soils with this detail instead of replacing the park's terrain blend.
function thatch(c) {
  const r = random(3707);
  c.fillStyle = '#888774';
  c.fillRect(0, 0, 512, 512);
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

export function groundLight(T, map, materials, profile, wind) {
  // Red channel only. Use the CPU shade buffer directly, no extra RGBA atlas.
  const shade = new T.DataTexture(map.shade, map.width, map.height, T.RedFormat);
  shade.magFilter = shade.minFilter = T.LinearFilter;
  shade.needsUpdate = true;
  const det = texture(T, profile.card, thatch);
  det.wrapS = det.wrapT = T.RepeatWrapping;
  const restore = [];
  for (const [surface, fine] of materials) {
    // Matte ground on mobile still receives directional shadows and normal
    // detail, but doesn't sample a glossy environment map at every pixel.
    const original = surface.material;
    const material =
      profile.wind < 1
        ? new T.MeshLambertMaterial({
            map: original.map,
            normalMap: original.normalMap,
            normalScale: original.normalScale,
            polygonOffset: original.polygonOffset,
            polygonOffsetFactor: original.polygonOffsetFactor,
            polygonOffsetUnits: original.polygonOffsetUnits,
          })
        : original;
    if (material !== original) {
      surface.material = material;
      material.onBeforeCompile = original.onBeforeCompile;
      restore.push(() => {
        surface.material = original;
        material.dispose();
      });
    }
    const compile = material.onBeforeCompile,
      previousKey = material.customProgramCacheKey;
    restore.push(() => {
      material.onBeforeCompile = compile;
      material.customProgramCacheKey = previousKey;
      material.needsUpdate = true;
    });
    material.onBeforeCompile = (shader) => {
      compile(shader);
      shader.uniforms.rvShade = { value: shade };
      shader.uniforms.rvArea = { value: new T.Vector4(map.x0, map.z0, 1 / map.width, 1 / map.height) };
      shader.uniforms.rvTime = wind.time;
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
          float cover=texture2D(rvShade,(localGround-rvArea.xy)*rvArea.zw).r;
          float meadow=${fine ? '1.-max(SPL.r,max(SPL.g,SPL.b))' : '0.46'};
          vec3 stems=texture2D(${tex},localGround*.32).rgb;
          float pool=${profile.simple ? 'stems.g' : 'texture2D(' + tex + ',localGround.yx*.019+vec2(.00023*rvTime,0.)).g'};
          float sunGap=smoothstep(.18,.31,pool);
          float wear=${profile.simple ? '.62' : 'smoothstep(.1,.32,texture2D(' + tex + ',localGround*.005).r)'};
          diffuseColor.rgb*=mix(vec3(1.),vec3(.48)+stems*2.34,meadow);
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.,.91,.8),vec3(.79,1.22,.81),wear),meadow*(1.-.55*cover));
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
    det.dispose();
  };
}
