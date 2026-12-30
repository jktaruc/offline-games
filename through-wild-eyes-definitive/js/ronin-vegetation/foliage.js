import { random, SPECIES } from './field.js';
import { lattice, surfaceMap } from './surface.js';
import { gust } from './grass.js';

// Authored botanical silhouettes. Canvas art and mip levels are created once.
export function texture(T, size, paint) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.scale(size / 512, size / 512);
  paint(ctx);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 2;
  return map;
}
function stem(ctx, x, y, u, v, w, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  ctx.stroke();
}
export function leaflet(ctx, x, y, dx, dy, w, bend, col) {
  const l = Math.hypot(dx, dy);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(l * 0.28, bend - w, l * 0.52, bend - w * 0.68, l, 0);
  ctx.bezierCurveTo(l * 0.61, bend + w * 0.55, l * 0.29, bend + w, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,222,142,.35)';
  ctx.lineWidth = Math.max(1, w * 0.075);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(l * 0.42, bend * 1.45, l * 0.87, bend * 0.24);
  ctx.stroke();
  ctx.restore();
}
export function spray(ctx, shape, r) {
  const fig = shape === 'oval',
    fine = shape === 'narrow',
    count = fig ? 8 : fine ? 15 : 11;
  // Twigs radiate from a common attachment, with pendulous terminal leaves.
  for (let k = 0; k < count; k++) {
    const u = (k * 0.618034 + 0.17) % 1,
      ex = 54 + u * 404,
      ey = 130 + 225 * r() + 50 * (1 - Math.abs(2 * u - 1));
    const bx = 256 + (ex - 256) * 0.42,
      by = ey * 0.25;
    stem(ctx, 256, 10, bx, by, 5, '#66543d');
    stem(ctx, bx, by, ex, ey, 3, '#817452');
    const n = fig ? 9 : fine ? 24 : 14;
    for (let j = 0; j < n; j++) {
      const t = (j + r()) / n,
        x = bx + (ex - bx) * t,
        y = by + (ey - by) * t;
      const side = j % 2 ? 1 : -1,
        angle = side * (0.22 + r() * 0.99) + (ex - 256) * 0.002;
      const len = (fig ? 95 : fine ? 61 : 113) * (0.56 + 0.73 * r());
      const dx = Math.sin(angle) * len,
        dy = Math.cos(angle) * len;
      const l = (fig ? 23 : 31) + r() * 16 + 6 * t;
      const h = (fig ? 101 : fine ? 83 : 78) + r() * 29;
      const col = 'hsl(' + h + ',' + (fig ? 34 : fine ? 31 : 16 + r() * 14) + '%,' + l + '%)';
      leaflet(
        ctx,
        x,
        y,
        dx,
        dy,
        len * (fig ? 0.33 : fine ? 0.092 : 0.122),
        side * len * (fig ? 0.04 : 0.17),
        col,
      );
    }
  }
}
// Mottled bark grain with vertical scars. The same detail map is sampled
// in local cylindrical coordinates on the existing bark and new buttresses.
function grain(T, profile) {
  const n = lattice(981),
    r = random(6852);
  return surfaceMap(T, profile.card, null, (u, v, data, k) => {
    // Displace narrow fibres around broader plates of shedding bark.
    const warp = u + 0.068 * n(u, v, 6, 4) + 0.014 * n(u, v, 19, 12) + 0.005 * n(u, v, 89, 58);
    const plate = n(warp, v, 15, 5);
    const fibre = n(warp, v, 96, 22);
    const vein = n(warp, v, 230, 63);
    const crack = Math.max(0, 1 - Math.abs(plate - 0.48) * 16);
    const value = 63 + 87 * plate + 81 * fibre + 69 * (vein - 0.5) - crack * 71 + 53 * (r() - 0.5);
    data[k] = value;
    data[k + 1] = value * 0.915;
    data[k + 2] = value * (0.68 + 0.2 * plate);
    data[k + 3] = 255 * (0.55 * n(u, v, 6, 7) + 0.24 * n(u, v, 23) + 0.13 * n(u, v, 79) + 0.08 * r());
  });
}

export function prepareCanopy(T, trees, profile, wind) {
  const bark = grain(T, profile);
  bark.wrapS = bark.wrapT = T.RepeatWrapping;
  const owned = [bark],
    restore = [];
  // The far atlas was baked by the base loader. Keep it and tint it toward
  // the new palette, avoiding a second render target or extra draw.
  const imp = trees.imp.material,
    previous = imp.onBeforeCompile,
    impKey = imp.customProgramCacheKey;
  imp.onBeforeCompile = (shader) => {
    previous(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      diffuseColor.rgb*=vec3(.77,1.,.73);`,
    );
  };
  imp.customProgramCacheKey = () => 'ronin-distant';
  imp.needsUpdate = true;
  restore.push(() => {
    imp.onBeforeCompile = previous;
    imp.customProgramCacheKey = impKey;
    imp.needsUpdate = true;
  });

  // Each mesh pair shares one material across near and middle distance.
  trees.meshes.forEach(([hi], type) => {
    if (!hi.cap) return;
    const trunk = hi.bark.material,
      original = hi.leaves.material;
    const leaf = new T.MeshLambertMaterial({
      map: original.map,
      color: original.color,
      alphaTest: original.alphaTest,
      side: original.side,
      alphaToCoverage: original.alphaToCoverage,
    });
    leaf.onBeforeCompile = original.onBeforeCompile;
    for (const level of trees.meshes[type]) level.leaves.material = leaf;
    restore.push(() => {
      for (const level of trees.meshes[type]) level.leaves.material = original;
      leaf.dispose();
    });
    const map = texture(T, profile.card, (c) => spray(c, SPECIES[type].leaf, random(940 + type)));
    if (profile.mobile) map.anisotropy = 1;
    owned.push(map);
    for (const mat of [leaf, trunk]) {
      const foliage = mat === leaf,
        compile = mat.onBeforeCompile,
        oldKey = mat.customProgramCacheKey;
      const oldMap = mat.map,
        oldTest = mat.alphaTest,
        oldRoughness = mat.roughness;
      restore.push(() => {
        mat.map = oldMap;
        mat.alphaTest = oldTest;
        mat.roughness = oldRoughness;
        mat.onBeforeCompile = compile;
        mat.customProgramCacheKey = oldKey;
        mat.needsUpdate = true;
      });
      if (foliage) {
        mat.map = map;
        mat.alphaTest = 0.285;
      }
      mat.onBeforeCompile = (shader) => {
        compile(shader);
        shader.uniforms.rvTime = wind.time;
        shader.uniforms.rvStrength = wind.strength;
        // Low already has the loader's anchored wind.
        const travel = profile.simple
          ? '0.'
          : `rvWind(ip.xz+position.xz*.27)*heightRatio*heightRatio*${(0.16 * profile.wind).toFixed(3)}`;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\n' + gust)
          .replace(
            'float hgt =',
            `float heightRatio=clamp((position.y-1.6)*.061,0.,1.);
          float extra=${travel};
          transformed.xz+=vec2(extra,.43*extra);
          float hgt =`,
          );
        if (foliage) {
          shader.vertexShader = shader.vertexShader.replace(
            'float hgt =',
            `
            float variation=sin(ip.x*.74+ip.z*.5);
            vCrown *= .97+.16*variation;
            transformed.xz*=1.+.052*variation*heightRatio;
            transformed.y+=.105*heightRatio*sin(dot(position.xz,vec2(.9,.77))+variation);
            float hgt =`,
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            #if NUM_DIR_LIGHTS > 0
              float back=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),2.);
              outgoingLight+=diffuseColor.rgb*vec3(.96,1.,.60)*directionalLights[0].color*(.028+.102*back)*vCrown;
            #endif
            #include <opaque_fragment>`,
          );
        } else {
          shader.uniforms.rvBark = { value: bark };
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vWood;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n vWood=position;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform sampler2D rvBark; varying vec3 vWood;')
            .replace(
              '#include <map_fragment>',
              `#include <map_fragment>
            vec2 bUV=vec2(atan(vWood.x,vWood.z)*.63662,vWood.y*.57);
            vec4 detail=texture2D(rvBark,bUV);
            vec3 grain=detail.rgb;
            float base=1.-smoothstep(.1,2.5,vWood.y);
            float fade=1.-smoothstep(1.5,6.,vWood.y);
            vec3 wood=grain*(.59+.55*diffuseColor.rgb);
            diffuseColor.rgb=mix(diffuseColor.rgb,wood,fade);
            float moss=smoothstep(.52,.67,detail.a+base*.22-.18*vWood.y)*base;
            vec3 velvet=vec3(.14,.179,.059)*(.42+grain.g*2.35);
            diffuseColor.rgb=mix(diffuseColor.rgb,velvet,moss);
            diffuseColor.rgb*=.48+.52*smoothstep(.12,.53,vWood.y);
            `,
            )
            .replace(
              '#include <roughnessmap_fragment>',
              '#include <roughnessmap_fragment>\n roughnessFactor=clamp(.97-.25*grain.r,.73,1.);',
            );
        }
      };
      mat.customProgramCacheKey = () => 'ronin-tree-' + foliage + '-' + profile.wind;
      mat.needsUpdate = true;
    }
  });
  return {
    bark,
    dispose() {
      for (const fn of restore) fn();
      for (const tex of owned) tex.dispose();
    },
  };
}
