import { skylight, canopyLight, stableShadows } from './skylight.js';
import { random, moisture, moistureGrid } from './field.js';
import { leaflet } from './foliage.js';
import { lattice, surfaceMap } from './surface.js';

// Two metres of dry eucalypt leaves, shed bark and twigs. Paint across tile
// boundaries so a curved tip continues on the opposite edge.
function litter(c, scan) {
  const r = random(3707);
  c.fillStyle = '#594536';
  c.fillRect(0, 0, 512, 512);
  // A pressed leaf bed beneath a thinner scattering of fresh gum leaves.
  // Keep the scan periodic and allow the original canvas-only fallback.
  if (scan) c.drawImage(scan, 0, 0, 512, 512);
  for (let i = scan ? 1360 : 0; i < (scan ? 1890 : 2780); i++) {
    const x = r() * 512,
      y = r() * 512,
      angle = r() * 6.283;
    const leaf = i >= 1560,
      l = leaf ? 13 + 39 * r() : 2 + 26 * r();
    const hue = leaf ? 12 + 33 * r() : 27 + r() * 15;
    const color = 'hsl(' + hue + ',' + (17 + 23 * r()) + '%,' + (25 + r() * 42) + '%)';
    const width = leaf ? l * (0.054 + 0.085 * r()) : 0.5 + r() * 2,
      bend = l * (r() - 0.5) * 0.46;
    const dx = l * Math.cos(angle),
      dy = l * Math.sin(angle);
    for (const u of x < 58 ? [x, x + 512] : x > 454 ? [x, x - 512] : [x])
      for (const v of y < 58 ? [y, y + 512] : y > 454 ? [y, y - 512] : [y]) {
        if (leaf) {
          leaflet(c, u + 1.2, v + 2.5, dx, dy, width * 1.34, bend, '#221813');
          leaflet(c, u, v, dx, dy, width, bend, color);
          // Fold a darker half along the rib. Keep both sides of the seam identical.
          c.save();
          c.translate(u, v);
          c.rotate(angle);
          c.beginPath();
          c.moveTo(0, 0);
          c.bezierCurveTo(l * 0.28, bend, l * 0.52, bend, l, 0);
          c.bezierCurveTo(l * 0.61, bend + width * 0.55, l * 0.29, bend + width, 0, 0);
          c.fillStyle = 'rgba(39,20,9,.39)';
          c.fill();
          c.restore();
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

function forestFloor(T, profile, scan) {
  const n = lattice(823),
    r = random(3310);
  const map = surfaceMap(
    T,
    profile.card,
    (ctx) => litter(ctx, scan),
    (u, v, data, k) => {
      // Cool compacted hollows and dry ridges. Same bytes and mip chain.
      const pocket = n(u, v, 6, 4) * 0.62 + n(u, v, 23) * 0.38;
      const grit = 0.74 + 0.39 * r() + 0.38 * n(u, v, 91);
      const stain = Math.max(0, (0.62 - pocket) * 1.8);
      data[k] = (data[k] * 1.2 - 13) * (1 - 0.26 * stain) * grit;
      data[k + 1] = (data[k + 1] * 1.32 - 9) * (1 - 0.19 * stain) * grit;
      data[k + 2] = (data[k + 2] * 1.27 - 4) * (1 - 0.26 * stain) * grit;
      // An independent pattern spanning several metres for filtered skylight.
      data[k + 3] =
        255 *
        (0.42 * n(u, v, 4, 6) + 0.26 * n(u, v, 11, 19) + 0.19 * n(u, v, 39, 67) + 0.13 * n(u, v, 102, 139));
    },
  );
  map.anisotropy = profile.mobile ? 1 : 2;
  return map;
}

// Flat blades and short straw beneath the upright clumps. Fine markings
// resolve into the same colours in the mip chain beyond the instance radius.
function turf(T, profile, scan) {
  const r = random(7953),
    n = lattice(921);
  const map = surfaceMap(
    T,
    profile.card,
    (c) => {
      c.fillStyle = '#61613b';
      c.fillRect(0, 0, 512, 512);
      if (scan) c.drawImage(scan, 0, 0, 512, 512);
      for (let i = 0; i < (scan ? 1320 : 4900); i++) {
        const x = r() * 512,
          y = r() * 512,
          angle = r() * 6.28;
        for (let j = 0; j < 5; j++) {
          const a = angle + 2.55 * (r() - 0.5),
            l = 3 + r() * 19;
          const u = Math.cos(a) * l,
            v = Math.sin(a) * l;
          const w = 0.48 + r() * 1.49;
          c.fillStyle = 'hsl(' + (48 + 42 * r()) + ',32%,' + (16 + 42 * r()) + '%)';
          for (const tx of x < 24 ? [x, x + 512] : x > 488 ? [x, x - 512] : [x])
            for (const ty of y < 24 ? [y, y + 512] : y > 488 ? [y, y - 512] : [y]) {
              c.beginPath();
              c.moveTo(tx, ty);
              c.quadraticCurveTo(tx + u * 0.6 + w, ty + v * 0.3 - w, tx + u, ty + v);
              c.quadraticCurveTo(tx + u * 0.45 - w, ty + v * 0.4 + w, tx, ty);
              c.fill();
            }
        }
      }
    },
    (u, v, p, k) => {
      const value = 0.46 + 0.35 * n(u, v, 8) + 0.59 * n(u, v, 28) + 0.24 * r();
      p[k] *= value * (scan ? 0.62 : 1);
      p[k + 1] *= value * (scan ? 0.837 : 1);
      p[k + 2] *= value * (scan ? 0.83 : 1);
    },
  );
  map.anisotropy = profile.mobile ? 1 : 4;
  return map;
}

// All derivatives are evaluated before any divergent terrain branch.
// Path and riverbank materials are sampled only where the mask needs them.
function meadowBlend() {
  return `
  vec2 dryUV=vWP.xz*${moisture.frequency}+vec2(${moisture.offset.toFixed(1)},0.);
  vec2 f=fract(dryUV);
  dryUV=floor(dryUV)+f*f*(3.-2.*f);
  float moisture=texture2D(noiseT,(dryUV+${(moisture.margin + 0.5).toFixed(1)})/${moisture.size.toFixed(1)}).r;
  float lightPatch=texture2D(noiseT,(vWP.xz*.071+vec2(11.,86.))/256.).r;
  MAC=mix(lightPatch,moisture,.55);
  vec3 col=texture2D(map,mat2(.29,.14,-.14,.29)*vWP.xz).rgb;
  col*=mix(vec3(1.09,.84,.74),vec3(.72,.86,.83),smoothstep(.16,.62,moisture));
  col*=mix(.57,1.05,lightPatch);
  vec2 dx=dFdx(vWP.xz),dy=dFdy(vWP.xz);
  if(SPL.b>0.)col=mix(col,textureGrad(tMud,vWP.xz*.3,dx*.3,dy*.3).rgb,SPL.b);
  if(SPL.r>0.)col=mix(col,textureGrad(tGravel,vWP.xz*.42,dx*.42,dy*.42).rgb*vec3(1.04,1.,.94),SPL.r);
  if(SPL.g>0.)col=mix(col,textureGrad(tAsphalt,vWP.xz*.22,dx*.22,dy*.22).rgb*.92,SPL.g);
  `;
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
  function rebuild(pos, batches, limbs) {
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
        const range = mesh.geometry.attributes.rvRange;
        const end = range?.getX(i);
        const fade = end
          ? T.MathUtils.smoothstep(
              end - Math.hypot(data[k + 12] - pos.x, data[k + 14] - pos.z),
              0.62,
              0.62 + Math.min(4.8, end * 0.37),
            )
          : 1;
        const radius = (fade * Math.hypot(data[k], data[k + 2]) * (herb ? 1.03 : 0.76)) / step;
        if (radius < 0.7) continue;
        const power = herb ? 196 : key === 'stone' ? 224 : 108;
        stamp(x, y, radius, power);
      }
    }
    for (const path of limbs || [])
      for (const [x, , z, r] of path)
        stamp((x - box.x) / step - 0.5, (z - box.y) / step - 0.5, (0.13 + 2.3 * r) / step, 202);
    map.needsUpdate = true;
  }
  function stamp(x, y, radius, power) {
    // Leave a black border so clamp-to-edge is neutral off the patch.
    for (let j = Math.max(1, Math.ceil(y - radius)); j <= y + radius && j < size - 1; j++) {
      for (let q = Math.max(1, Math.ceil(x - radius)); q <= x + radius && q < size - 1; q++) {
        const w = 1 - ((x - q) ** 2 + (y - j) ** 2) / (radius * radius);
        if (w > 0) bytes[j * size + q] = Math.max(bytes[j * size + q], power * w * w);
      }
    }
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

export function groundLight(T, map, materials, profile, scans = {}) {
  // Red channel only. Use the CPU shade buffer directly, no extra RGBA atlas.
  const shade = new T.DataTexture(map.shade, map.width, map.height, T.RedFormat);
  shade.magFilter = shade.minFilter = T.LinearFilter;
  shade.needsUpdate = true;
  const det = forestFloor(T, profile, scans.leaves),
    meadow = turf(T, profile, scans.grass);
  const wetness = new T.DataTexture(moistureGrid(), moisture.size, moisture.size, T.RedFormat);
  wetness.magFilter = wetness.minFilter = T.LinearFilter;
  wetness.needsUpdate = true;
  const contact = contactShade(T, profile),
    light = canopyLight(T, det);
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
    if (fine) {
      // At grazing angles a full 8x filter on the meadow normal costs
      // several reads even under a path. Keep its mip chain and the
      // sharper path colour, without mutating the shared asset.
      if (profile.mobile && material.normalMap?.anisotropy > 1) {
        const normal = material.normalMap.clone();
        normal.anisotropy = 1;
        material.normalMap = normal;
        restore.push(() => normal.dispose());
      }
      const old = material.map;
      material.map = meadow;
      restore.push(() => {
        material.map = old;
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
      stableShadows(T, shader, profile);
      // On Medium retain the meadow normal but skip four extra layers of
      // normal samples. The colour edge for paths and water remains exact.
      if (fine && profile.mobile && material.normalMap) {
        shader.fragmentShader = shader.fragmentShader.replace(
          /mapN = mix\(mapN, texture2D\(n(?:Litter|Mud|Gravel|Asphalt),[^;]+;/g,
          '',
        );
      }
      // On the PBR presets avoid sampling every road and mud normal across
      // the woodland. Match the litter normals to the rotated colour tile.
      if (fine && !profile.mobile && material.normalMap) {
        shader.fragmentShader = shader.fragmentShader
          .replace('vec3 mapN =', 'vec2 ndx=dFdx(vWP.xz), ndy=dFdy(vWP.xz); vec3 mapN =')
          .replace(
            /mapN = mix\(mapN, texture2D\((n\w+), vWP.xz \* ([.0-9]+)\).xyz \* 2.0 - 1.0, SPL\.(\w)([^;]*);/g,
            (_, name, scale, channel, tail) => {
              if (name === 'nLitter')
                return `
                if(duff>0.){
                  mat2 tile=mat2(.55,.21,-.21,.55);
                  vec3 n=textureGrad(nLitter,uvGround,tile*ndx,tile*ndy).xyz*2.-1.;
                  n.xy=mat2(.934,-.357,.357,.934)*n.xy;
                  mapN=mix(mapN,n,duff*.77);
                }`;
              return `if(SPL.${channel}>0.) mapN=mix(mapN,textureGrad(${name},vWP.xz*${scale},ndx*${scale},ndy*${scale}).xyz*2.-1.,SPL.${channel}${tail};`;
            },
          );
      }
      shader.uniforms.rvShade = { value: shade };
      shader.uniforms.rvArea = { value: new T.Vector4(map.x0, map.z0, 1 / map.width, 1 / map.height) };
      shader.uniforms.rvSky = light.sky;
      shader.uniforms.rvWarmth = light.warmth;
      shader.uniforms.rvContact = { value: contact.map };
      shader.uniforms.rvPatch = { value: contact.box };
      // Preserve the sampler budget of the full PBR terrain. Its second
      // albedo slot can carry near-field detail as well as meadow colour.
      if (fine) {
        shader.uniforms.tGrass2 = { value: det };
        shader.uniforms.noiseT = { value: wetness };
        shader.fragmentShader = shader.fragmentShader.replace(
          /MAC = texture2D\(noiseT,[\s\S]*?(?=diffuseColor.rgb \*= col;)/,
          meadowBlend(),
        );
      } else shader.uniforms.det = { value: det };
      const coord = fine ? 'vWP.xz' : 'vW',
        tex = fine ? 'tGrass2' : 'det';
      // The projection is affine, so interpolate it exactly. Both terrain
      // meshes use world-space positions, including the coarse overlap.
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\n' + skylight + '\nvarying vec2 rvPoint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n rvPoint=rvGlade(position);');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
        varying vec2 rvPoint;
        uniform sampler2D rvShade; uniform vec4 rvArea; ${skylight} uniform sampler2D rvContact; uniform vec3 rvPatch;`,
        )
        .replace('diffuseColor.rgb *= mix(vec3(1.0), texture2D(det, vW*0.25).rgb*2.1, 0.55);', '')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec2 localGround=${coord};
          float cover=texture2D(rvShade,(localGround-rvArea.xy)*rvArea.zw).r;
          float meadow=${fine ? '1.-max(SPL.r,max(SPL.g,SPL.b))' : '0.46'};
          vec2 uvGround=mat2(.55,.21,-.21,.55)*localGround;
          vec4 floorTile=texture2D(${tex},uvGround,-.51);
          float sun=texture2D(${tex},rvPoint,-.7).a;
          float gaps=rvOpening(sun);
          float humus=smoothstep(.36,.67,sun+.33*(floorTile.a-.5));
          float mottling=mix(smoothstep(.27,.7,floorTile.a),humus,smoothstep(3.,11.,distance(cameraPosition.xz,localGround)));
          float duff=max(${fine ? 'SPL.a' : '0.'},smoothstep(.11,.61,cover+.66*(floorTile.a-.5)))*.96*meadow;
          vec3 turf=diffuseColor.rgb*mix(vec3(.36,.53,.61),vec3(1.07,1.14,1.08),mottling);
          diffuseColor.rgb=mix(diffuseColor.rgb,turf,meadow);
          diffuseColor.rgb=mix(diffuseColor.rgb,floorTile.rgb*vec3(1.16,1.08,1.02),duff);
          vec3 shade=mix(vec3(.84,.88,.96),vec3(.27,.46,.75),rvSky.w);
          vec3 sky=mix(shade,vec3(5.38,4.99,3.54)*rvWarmth,gaps);
          diffuseColor.rgb*=mix(vec3(1.),sky,smoothstep(.0,.59,cover));
          // Scattered daylight reaches the soil through shaded gaps too.
          diffuseColor.rgb+=floorTile.rgb*vec3(.11,.19,.31)*(duff*rvSky.w);
          diffuseColor.rgb*=1.-texture2D(rvContact,(localGround-rvPatch.xy)*rvPatch.z).r;
          diffuseColor.rgb*=1.-.18*smoothstep(.77,1.,cover);
        `,
        );
    };
    material.customProgramCacheKey = () => 'ronin-ground-' + fine + '-' + profile.mobile;
    material.needsUpdate = true;
  }
  return {
    light,
    rebuild: contact.rebuild,
    setVisible: contact.setVisible,
    dispose() {
      for (const fn of restore) fn();
      contact.map.dispose();
      shade.dispose();
      det.dispose();
      wetness.dispose();
      meadow.dispose();
    },
  };
}
