import { skylight, canopyLight, stableShadows } from './skylight.js';
import { random, moisture, moistureGrid, bladeFade } from './field.js';
import { leafBed } from './litter.js';
import { lattice, surfaceMap } from './surface.js';

function forestFloor(T, profile, scan) {
  const n = lattice(823),
    r = random(3310);
  const map = surfaceMap(
    T,
    profile.card,
    (ctx) => leafBed(ctx, scan),
    (u, v, data, k) => {
      // Cool compacted hollows and dry ridges. Same bytes and mip chain.
      const pocket = n(u, v, 6, 4) * 0.62 + n(u, v, 23) * 0.38;
      const grit = 0.69 + 0.42 * r() + 0.42 * n(u, v, 91);
      // A ragged tide line of moss breaks up the warm litter in hollows.
      // Derive it from the toroidal noise so opposite edges still join.
      const stain = Math.max(0, (0.64 - pocket) * 1.8);
      const moss = Math.min(1, Math.max(0, (0.414 - pocket + 0.35 * (grit - 1.1)) * 7));
      data[k] = (data[k] * 1.06 - 9) * (1 - 0.29 * stain - 0.18 * moss) * grit;
      data[k + 1] = (data[k + 1] * 1.16 - 8) * (1 - 0.22 * stain + 0.095 * moss) * grit;
      data[k + 2] = (data[k + 2] * 1.13 - 5) * (1 - 0.27 * stain - 0.24 * moss) * grit;
      // An independent pattern spanning several metres for filtered skylight.
      // Break the regular noise grid into broad windows with a frayed
      // penumbra. The deformation itself tiles across the map edges.
      const x = u + 0.073 * (n(u, v, 5, 7) - 0.5),
        y = v + 0.05 * (n(u, v, 9, 6) - 0.5);
      const window = 0.52 * n(x, y, 4, 6) + 0.24 * n(x, y, 13, 21);
      const edges = 0.17 * n(x, y, 45, 57) + 0.07 * n(u, v, 111, 133);
      data[k + 3] = 255 * (window + edges);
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
      // Short curved straw and blades pressed into the soil. Adjacent tufts
      // follow the same lay, with darker bases and broken sunlit ridges.
      // Paint the shadow and highlight together, including across the seam.
      for (let i = 0; i < (scan ? 540 : 1260); i++) {
        const x = r() * 512,
          y = r() * 512;
        const angle = 5 * n(x / 512, y / 512, 7) + 2.5 * r();
        const hue = 47 + r() * 34;
        const light = 19 + 18 * r();
        for (let j = 0; j < 7; j++) {
          const a = angle + (r() - 0.5) * 4,
            l = 9 + r() * 21;
          const u = Math.cos(a) * l,
            v = Math.sin(a) * l;
          const bend = r() * 0.56 - 0.28;
          const mx = u * 0.58 - v * bend,
            my = v * 0.58 + u * bend;
          const w = 0.052 + r() * 0.058;
          const col = 'hsl(' + hue + ',28%,' + (light + r() * 22) + '%)';
          for (const tx of x < 34 ? [x, x + 512] : x > 478 ? [x, x - 512] : [x])
            for (const ty of y < 34 ? [y, y + 512] : y > 478 ? [y, y - 512] : [y]) {
              c.beginPath();
              c.moveTo(tx, ty + 2);
              c.quadraticCurveTo(tx + mx, ty + my + 2, tx + u, ty + v + 2);
              c.lineWidth = w * l * 1.65;
              c.strokeStyle = 'rgba(21,19,10,0.58)';
              c.stroke();
              c.beginPath();
              c.moveTo(tx + v * w, ty - u * w);
              c.quadraticCurveTo(tx + mx + v * w, ty + my - u * w, tx + u, ty + v);
              c.quadraticCurveTo(tx + mx - v * w, ty + my + u * w, tx - v * w, ty + u * w);
              c.fillStyle = col;
              c.fill();
            }
        }
      }
    },
    (u, v, p, k) => {
      const value = 0.5 + 0.18 * n(u, v, 9) + 0.59 * n(u, v, 26) + 0.21 * r();
      p[k] *= value * (scan ? 0.84 : 1);
      p[k + 1] *= value * (scan ? 0.89 : 1);
      p[k + 2] *= value * (scan ? 0.84 : 1);
    },
  );
  map.anisotropy = profile.mobile ? 1 : 2;
  return map;
}

// Ground uses linear RGBA8 with hardware filtering. Decode once while the
// generated tiles are still on the CPU. Leave the skylight in alpha alone.
// Round to nearest, so the maximum linear error is half a byte.
export function linearTile(T, tile) {
  const bytes = tile.image.data,
    lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const s = i / 255;
    lut[i] = 255 * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }
  for (let i = 0; i < bytes.length; i += 4) {
    bytes[i] = lut[bytes[i]];
    bytes[i + 1] = lut[bytes[i + 1]];
    bytes[i + 2] = lut[bytes[i + 2]];
  }
  tile.colorSpace = T.NoColorSpace;
}

// Only the broad patches of open ground are interpolated. Keep
// individual clump moisture, path edges and contact shadows at pixel scale.
function meadowBlend(simple) {
  return `
  vec2 dryUV=vWP.xz*${moisture.frequency}+vec2(${moisture.offset.toFixed(1)},0.);
  vec2 f=fract(dryUV);
  dryUV=floor(dryUV)+f*f*(3.-2.*f);
  float moisture=texture2D(noiseT,(dryUV+${(moisture.margin + 0.5).toFixed(1)})/${moisture.size.toFixed(1)}).r;
  float lightPatch=rvSunPatch;
  MAC=mix(lightPatch,moisture,.55);
  vec3 col=texture2D(map,mat2(.29,.14,-.14,.29)*vWP.xz,${simple ? '0.' : '-.49'}).rgb;
  col*=mix(vec3(1.31,1.01,.83),vec3(.68,.95,.86),smoothstep(.21,.54,moisture));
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
        let fade = 1;
        if (end) {
          // Distant cards have no contact stamp. Ease it out with the blades,
          // before the same clump switches to the cheaper batch.
          const d = Math.hypot(data[k + 12] - pos.x, data[k + 14] - pos.z);
          fade =
            T.MathUtils.smoothstep(end - d, 0.62, 0.62 + Math.min(4.8, end * 0.37)) *
            (1 - T.MathUtils.smoothstep(d / profile.near, bladeFade.start, bladeFade.end));
        }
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
  linearTile(T, det);
  linearTile(T, meadow);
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
      const limit = profile.mobile ? 1 : 2;
      if (material.normalMap?.anisotropy > limit) {
        const source = material.normalMap,
          normal = source.clone();
        normal.anisotropy = limit;
        material.normalMap = normal;
        restore.push(() => {
          material.normalMap = source;
          normal.dispose();
        });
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
                  mat2 tile=mat2(.692,.264,-.264,.692);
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
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform sampler2D noiseT; varying float rvSunPatch;',
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n rvSunPatch=textureLod(noiseT,(position.xz*.071+vec2(11.,86.))/256.,0.).r;',
          );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <common>',
          '#include <common>\nvarying float rvSunPatch;',
        );
        shader.uniforms.tGrass2 = { value: det };
        shader.uniforms.noiseT = { value: wetness };
        shader.fragmentShader = shader.fragmentShader.replace(
          /MAC = texture2D\(noiseT,[\s\S]*?(?=diffuseColor.rgb \*= col;)/,
          meadowBlend(profile.simple),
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
          vec2 uvGround=mat2(.692,.264,-.264,.692)*localGround;
          vec4 floorTile=texture2D(${tex},uvGround,${profile.simple ? '0.' : '-.33'});
          float sun=texture2D(${tex},rvPoint,${profile.simple ? '.05' : '-.35'}).a;
          float gaps=rvOpening(sun);
          float humus=smoothstep(.36,.67,sun+.33*(floorTile.a-.5));
          float mottling=mix(smoothstep(.27,.7,floorTile.a),humus,smoothstep(3.,11.,distance(cameraPosition.xz,localGround)));
          float duff=max(${fine ? 'SPL.a' : '0.'},smoothstep(.11,.61,cover+.66*(floorTile.a-.5)))*.96*meadow;
          vec3 turf=diffuseColor.rgb*mix(vec3(.58,.62,.73),vec3(1.04,1.08,.94),mottling);
          diffuseColor.rgb=mix(diffuseColor.rgb,turf,meadow);
          diffuseColor.rgb=mix(diffuseColor.rgb,floorTile.rgb*vec3(1.11,1.045,1.06),duff);
          vec3 shade=mix(vec3(.84,.88,.96),vec3(.251,.358,.485),rvSky.w);
          vec3 sky=mix(shade,vec3(5.93,5.55,4.05)*rvWarmth,gaps);
          diffuseColor.rgb*=mix(vec3(1.),sky,smoothstep(.0,.59,cover));
          // Scattered daylight reaches the soil through shaded gaps too.
          diffuseColor.rgb+=floorTile.rgb*vec3(.143,.164,.18)*(duff*rvSky.w);
          diffuseColor.rgb*=1.-texture2D(rvContact,(localGround-rvPatch.xy)*rvPatch.z).r;
          diffuseColor.rgb*=1.-.18*smoothstep(.77,1.,cover);
        `,
        );
    };
    material.customProgramCacheKey = () =>
      'ronin-ground-' + fine + '-' + profile.mobile + '-' + !!profile.simple;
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
