import { random } from './field.js';
import { leaflet } from './foliage.js';
import { lattice, surfaceMap } from './surface.js';

// Two metres of dry eucalypt leaves, shed bark and twigs. Paint across tile
// boundaries so a curved tip continues on the opposite edge.
function litter(c) {
  const r = random(3707);
  c.fillStyle = '#594536';
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3300; i++) {
    const x = r() * 512,
      y = r() * 512,
      angle = r() * 6.283;
    const leaf = i >= 1800,
      l = leaf ? 9 + 32 * r() : 2 + 26 * r();
    const hue = leaf ? 14 + 31 * r() : 27 + r() * 15;
    const color = 'hsl(' + hue + ',' + (16 + 26 * r()) + '%,' + (23 + r() * 43) + '%)';
    const width = leaf ? l * (0.07 + 0.095 * r()) : 0.5 + r() * 2,
      bend = l * (r() - 0.5) * 0.46;
    const dx = l * Math.cos(angle),
      dy = l * Math.sin(angle);
    for (const u of x < 58 ? [x, x + 512] : x > 454 ? [x, x - 512] : [x])
      for (const v of y < 58 ? [y, y + 512] : y > 454 ? [y, y - 512] : [y]) {
        if (leaf) {
          leaflet(c, u + 1, v + 1.6, dx, dy, width * 1.22, bend, '#46372b');
          leaflet(c, u, v, dx, dy, width, bend, color);
        } else {
          c.strokeStyle = color;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(u, v);
          c.lineTo(u + dx, v + dy);
          c.stroke();
        }
      }
  }
}

function forestFloor(T, profile) {
  const n = lattice(823),
    r = random(3310);
  const map = surfaceMap(T, profile.card, litter, (u, v, data, k) => {
    const grit = 0.67 + 0.46 * r() + 0.23 * n(u, v, 66);
    for (let i = 0; i < 3; i++) data[k + i] *= grit;
    // An independent pattern spanning several metres for filtered skylight.
    data[k + 3] = 255 * (0.41 * n(u, v, 6) + 0.26 * n(u, v, 17) + 0.2 * n(u, v, 41) + 0.13 * n(u, v, 87));
  });
  map.anisotropy = profile.mobile ? 1 : 2;
  return map;
}

// A ground-aligned patch follows the active plant batches. Snap the origin
// to texels so a slow camera move doesn't make the contact shade swim.
function contactShade(T, profile) {
  const size = profile.simple ? 96 : 256;
  const step = ((profile.radius + 2) * 2) / size,
    bytes = new Uint8Array(size * size);
  const map = new T.DataTexture(bytes, size, size, T.RedFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const box = new T.Vector3(0, 0, 1 / (size * step));
  function rebuild(pos, batches) {
    box.x = (Math.round(pos.x / step) - size / 2) * step;
    box.y = (Math.round(pos.z / step) - size / 2) * step;
    bytes.fill(0);
    for (const key of ['tussock', 'sedge', 'shrub', 'fern', 'stone']) {
      const mesh = batches[key];
      if (!mesh?.count) continue;
      const data = mesh.instanceMatrix.array;
      const herb = key === 'fern' || key === 'shrub';
      for (let i = 0; i < mesh.count; i++) {
        const k = i * 16,
          x = (data[k + 12] - box.x) / step - 0.5,
          y = (data[k + 14] - box.y) / step - 0.5;
        const radius = (Math.hypot(data[k], data[k + 2]) * (herb ? 1.03 : 0.76)) / step;
        if (radius < 0.7) continue;
        const power = herb ? 196 : key === 'stone' ? 224 : 108;
        // Leave a black border so clamp-to-edge is neutral off the patch.
        for (let j = Math.max(1, Math.ceil(y - radius)); j <= y + radius && j < size - 1; j++) {
          for (let q = Math.max(1, Math.ceil(x - radius)); q <= x + radius && q < size - 1; q++) {
            const w = 1 - ((x - q) ** 2 + (y - j) ** 2) / (radius * radius);
            if (w > 0) bytes[j * size + q] = Math.max(bytes[j * size + q], power * w * w);
          }
        }
      }
    }
    map.needsUpdate = true;
  }
  return {
    map,
    box,
    rebuild,
    setVisible(visible) {
      box.z = visible ? 1 / (size * step) : 0;
    },
  };
}

export function groundLight(T, map, materials, profile, wind) {
  // Red channel only. Use the CPU shade buffer directly, no extra RGBA atlas.
  const shade = new T.DataTexture(map.shade, map.width, map.height, T.RedFormat);
  shade.magFilter = shade.minFilter = T.LinearFilter;
  shade.needsUpdate = true;
  const det = forestFloor(T, profile);
  const contact = contactShade(T, profile);
  const restore = [];
  for (const [surface, fine] of materials) {
    // Matte ground on mobile still receives directional shadows and normal
    // detail, but doesn't sample a glossy environment map at every pixel.
    const original = surface.material;
    const material = profile.mobile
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
      // On Medium retain the meadow normal but skip four extra layers of
      // normal samples. The colour edge for paths and water remains exact.
      if (fine && profile.mobile && material.normalMap) {
        shader.fragmentShader = shader.fragmentShader.replace(
          /mapN = mix\(mapN, texture2D\(n(?:Litter|Mud|Gravel|Asphalt),[^;]+;/g,
          '',
        );
      }
      shader.uniforms.rvShade = { value: shade };
      shader.uniforms.rvArea = { value: new T.Vector4(map.x0, map.z0, 1 / map.width, 1 / map.height) };
      shader.uniforms.rvTime = wind.time;
      shader.uniforms.rvContact = { value: contact.map };
      shader.uniforms.rvPatch = { value: contact.box };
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
        uniform sampler2D rvShade; uniform vec4 rvArea; uniform float rvTime; uniform sampler2D rvContact; uniform vec3 rvPatch;`,
        )
        .replace('col = mix(col, texture2D(tLitter, vWP.xz * 0.35).rgb, SPL.a * 0.85);', '')
        .replace('texture2D(tGrass2, vWP.xz * 0.19 + 0.31).rgb', 'g1*vec3(.69,1.2,1.09)')
        .replace('diffuseColor.rgb *= mix(vec3(1.0), texture2D(det, vW*0.25).rgb*2.1, 0.55);', '')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 localGround=${coord};
          float cover=texture2D(rvShade,(localGround-rvArea.xy)*rvArea.zw).r;
          float meadow=${fine ? '1.-max(SPL.r,max(SPL.g,SPL.b))' : '0.46'};
          vec2 uvGround=mat2(.45,.18,-.18,.45)*localGround;
          vec4 floorTile=texture2D(${tex},uvGround);
          float sun=texture2D(${tex},localGround*.116+vec2(.0008*sin(rvTime*.71),0.)).a;
          float gaps=smoothstep(.52,.64,sun);
          float mottling=mix(smoothstep(.31,.67,floorTile.a),.5,smoothstep(6.,18.,distance(cameraPosition.xz,localGround)));
          float duff=max(${fine ? 'SPL.a' : '0.'},smoothstep(.22,.82,cover+.32*(sun-.5)))*.85*meadow;
          vec3 turf=diffuseColor.rgb*mix(vec3(.55,.75,.89),vec3(.91,1.1,1.05),mottling);
          diffuseColor.rgb=mix(diffuseColor.rgb,turf,meadow);
          diffuseColor.rgb=mix(diffuseColor.rgb,floorTile.rgb*vec3(1.14,1.10,1.03),duff);
          vec3 sky=mix(vec3(.36,.46,.56),vec3(2.4,2.26,1.52),gaps);
          diffuseColor.rgb*=mix(vec3(1.),sky,smoothstep(.0,.59,cover));
          diffuseColor.rgb*=1.-texture2D(rvContact,(localGround-rvPatch.xy)*rvPatch.z).r;
          diffuseColor.rgb*=1.-.39*smoothstep(.77,1.,cover);
        `,
        );
    };
    material.customProgramCacheKey = () => 'ronin-ground-' + fine + '-' + profile.mobile;
    material.needsUpdate = true;
  }
  return {
    rebuild: contact.rebuild,
    setVisible: contact.setVisible,
    dispose() {
      for (const fn of restore) fn();
      contact.map.dispose();
      shade.dispose();
      det.dispose();
    },
  };
}
