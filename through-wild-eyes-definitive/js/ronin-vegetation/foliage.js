import { atlasBounds, thinSprays } from './crowns.js';
import { lightPatch } from './skylight.js';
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
    count = fig ? 11 : fine ? 16 : 14;
  // Twigs radiate from a common attachment, with pendulous terminal leaves.
  for (let k = 0; k < count; k++) {
    const u = (k * 0.618034 + 0.17) % 1,
      ex = 54 + u * 404,
      ey = 122 + 258 * r() + 38 * (1 - Math.abs(2 * u - 1));
    const bx = 256 + (ex - 256) * 0.42,
      by = ey * 0.25;
    stem(ctx, 256, 10, bx, by, 3, '#534932');
    stem(ctx, bx, by, ex, ey, 2, '#776943');
    const n = fig ? 12 : fine ? 22 : 17;
    for (let j = 0; j < n; j++) {
      const t = (j + r()) / n,
        x = bx + (ex - bx) * t,
        y = by + (ey - by) * t;
      const side = j % 2 ? 1 : -1,
        angle = side * (0.22 + r() * 0.99) + (ex - 256) * 0.002;
      const len = (fig ? 73 : fine ? 57 : 85) * (0.56 + 0.73 * r());
      const dx = Math.sin(angle) * len,
        dy = Math.cos(angle) * len;
      const l = (fig ? 22 : 27) + r() * 18 + 9 * t;
      const h = (fig ? 94 : 83) + r() * 29;
      const col = 'hsl(' + h + ',' + (fig ? 26 : fine ? 29 : 18 + r() * 12) + '%,' + l + '%)';
      leaflet(
        ctx,
        x,
        y,
        dx,
        dy,
        len * (fig ? 0.3 : fine ? 0.105 : 0.128),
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
    const edge = plate - 0.48 + 0.11 * (fibre - 0.5);
    const crack = Math.max(0, 1 - Math.abs(edge) * 19);
    const lip = Math.max(0, 1 - Math.abs(edge - 0.073) * 17);
    const value = 63 + 87 * plate + 81 * fibre + 69 * (vein - 0.5) - crack * 83 + lip * 42 + 67 * (r() - 0.5);
    data[k] = value;
    data[k + 1] = value * 0.915;
    data[k + 2] = value * (0.68 + 0.2 * plate);
    data[k + 3] = 255 * (0.55 * n(u, v, 6, 7) + 0.24 * n(u, v, 23) + 0.13 * n(u, v, 79) + 0.08 * r());
  });
}

export function prepareCanopy(T, trees, profile, wind, light) {
  const bark = grain(T, profile);
  bark.wrapS = bark.wrapT = T.RepeatWrapping;
  const owned = [bark],
    restore = [];
  // The host already bakes one atlas and draws every distant tree in one
  // batch. Seed variation from the base, never the changing instance ID.
  // On tile and software renderers, fill depth with near opaque wood
  // before the alpha-tested foliage. Let distant quads hit that depth last.
  const drawOrder = (mesh, order) => {
    const original = mesh.renderOrder;
    mesh.renderOrder = order;
    restore.push(() => {
      mesh.renderOrder = original;
    });
  };
  if (profile.mobile) drawOrder(trees.imp, 1);
  // Keep the full near model. The lower detail meshes reuse its material.
  for (const [, lo] of trees.meshes) {
    if (!lo?.cap) continue;
    const mesh = lo.leaves,
      original = mesh.geometry;
    const reduced = thinSprays(T, original, profile.simple ? 0.57 : profile.mobile ? 0.48 : 0.42);
    if (!reduced) continue;
    mesh.geometry = reduced;
    restore.push(() => {
      mesh.geometry = original;
      reduced.dispose();
    });
  }
  const spans = atlasBounds(T, trees);
  const imp = trees.imp.material,
    previous = imp.onBeforeCompile,
    impKey = imp.customProgramCacheKey;
  imp.onBeforeCompile = (shader) => {
    previous(shader);
    shader.uniforms.rvSpan = { value: spans };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 rvLight; uniform vec3 rvSpan[' + spans.length + '];',
      )
      .replace(
        'vec3 wp = ctr + rt * position.x * scl.x',
        `
      vec2 seed=fract(dot(ctr.xz,vec2(.754877,.56984))*vec2(1.,.41231));
      vec3 span=rvSpan[int(aCell)];
      float level=mix(span.x,span.y,uv.y);
      vMapUv.y=level;
      float flip=step(.5,seed.x);
      vMapUv.x+=(1.-2.*uv.x)*flip*${(1 / SPECIES.length).toFixed(6)};
      // The foot stays at the surveyed position. Only the top corners lean.
      float crownX=position.x*(.91+.23*seed.y)+(seed.x-.5)*.115*level;
      float lightSide=dot(rt,vec3(.81,0.,.59))*position.x;
      float light=.48+.37*level+.21*seed.x+.28*lightSide;
      rvLight.rgb=mix(vec3(.53,.82,.89),vec3(.83,1.02,.72),seed.y)*light;
      rvLight.a=smoothstep(85.,350.,length(toCam));
      vec3 wp = ctr + rt * crownX * scl.x`,
      );
    shader.vertexShader = shader.vertexShader.replace('position.y * scl.y', 'level * scl.y');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 rvLight;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor.rgb*=rvLight.rgb;
        // Air between crowns lifts the darkest values a little with distance.
        diffuseColor.rgb+=diffuse*vec3(.016,.030,.038)*rvLight.a;`,
      );
  };
  imp.customProgramCacheKey = () => 'ronin-distant-shaded';
  imp.needsUpdate = true;
  restore.push(() => {
    imp.onBeforeCompile = previous;
    imp.customProgramCacheKey = impKey;
    imp.needsUpdate = true;
  });

  // The host updates these buffers at the tree LOD cadence. Only upload
  // the populated prefix. Cull each batch separately in the shadow and
  // camera passes, retaining off-screen shadow casters.
  const batches = [];
  for (const levels of trees.meshes)
    for (const { bark, leaves, cap } of levels) {
      if (!cap) continue;
      if (profile.mobile) drawOrder(bark, -0.5);
      for (const mesh of [bark, leaves]) {
        const prior = mesh.frustumCulled,
          bounds = mesh.boundingSphere;
        batches.push(mesh);
        mesh.frustumCulled = true;
        mesh.boundingSphere = new T.Sphere();
        restore.push(() => {
          mesh.frustumCulled = prior;
          mesh.boundingSphere = bounds;
          mesh.instanceMatrix.clearUpdateRanges();
        });
      }
    }
  const updateRange = (attr, count) => {
    attr.clearUpdateRanges();
    if (count > 0) attr.addUpdateRange(0, count * attr.itemSize);
  };
  let last = -1;
  function update() {
    if (last === trees.impCell.version) return;
    last = trees.impCell.version;
    updateRange(trees.impCell, trees.imp.count);
    updateRange(trees.imp.instanceMatrix, trees.imp.count);
    for (const mesh of batches) {
      updateRange(mesh.instanceMatrix, mesh.count);
      mesh.computeBoundingSphere();
      // Account for gusts, branch flex and silhouette variation.
      if (mesh.count) mesh.boundingSphere.radius += 4;
    }
  }
  restore.push(() => {
    trees.impCell.clearUpdateRanges();
    trees.imp.instanceMatrix.clearUpdateRanges();
  });

  // Each mesh pair shares one material across near and middle distance.
  trees.meshes.forEach(([hi], type) => {
    if (!hi.cap) return;
    const sourceBark = hi.bark.material,
      original = hi.leaves.material;
    // Matte bark on mobile retains its geometric normals, relief texture
    // and host wind. High and Ultra still use the original PBR material.
    const trunk = profile.mobile
      ? new T.MeshLambertMaterial({
          map: sourceBark.map,
          color: sourceBark.color,
          normalMap: sourceBark.normalMap,
          normalScale: sourceBark.normalScale,
          side: sourceBark.side,
        })
      : sourceBark;
    if (trunk !== sourceBark) {
      trunk.onBeforeCompile = sourceBark.onBeforeCompile;
      for (const level of trees.meshes[type]) level.bark.material = trunk;
      restore.push(() => {
        for (const level of trees.meshes[type]) level.bark.material = sourceBark;
        trunk.dispose();
      });
    }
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
        mat.alphaTest = 0.32;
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
            vCrown *= .87+.12*variation+.18*sin(dot(position,vec3(1.1,.61,-.57)));
            transformed.xz*=1.+.052*variation*heightRatio;
            transformed.y+=.105*heightRatio*sin(dot(position.xz,vec2(.9,.77))+variation);
            float hgt =`,
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            #if NUM_DIR_LIGHTS > 0
              float back=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),2.);
              outgoingLight+=diffuseColor.rgb*vec3(1.,.98,.56)*directionalLights[0].color*(.024+.15*back)*vCrown;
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
            vec4 micro=texture2D(rvBark,bUV*vec2(4.,3.)+vec2(.17,.23));
            vec3 grain=detail.rgb*(.72+micro.r*.84);
            float base=1.-smoothstep(.1,2.5,vWood.y);
            float fade=1.-smoothstep(1.5,6.,vWood.y);
            vec3 wood=grain*(.63+.47*diffuseColor.rgb);
            diffuseColor.rgb=mix(diffuseColor.rgb,wood,fade);
            float moss=smoothstep(.485,.68,detail.a+.55*(micro.a-.5)+base*.096-.079*vWood.y)*base;
            vec3 velvet=vec3(.116,.138,.055)*(.36+micro.g*2.36);
            diffuseColor.rgb=mix(diffuseColor.rgb,velvet,moss);
            diffuseColor.rgb*=.48+.52*smoothstep(.12,.53,vWood.y);
            `,
            )
            .replace(
              '#include <roughnessmap_fragment>',
              '#include <roughnessmap_fragment>\n roughnessFactor=clamp(.97-.25*grain.r,.73,1.);',
            );
          lightPatch(shader, light, 'wood');
        }
      };
      mat.customProgramCacheKey = () => 'ronin-tree-' + foliage + '-' + profile.wind;
      mat.needsUpdate = true;
    }
  });
  return {
    bark,
    update,
    dispose() {
      for (const fn of restore) fn();
      for (const tex of owned) tex.dispose();
    },
  };
}
