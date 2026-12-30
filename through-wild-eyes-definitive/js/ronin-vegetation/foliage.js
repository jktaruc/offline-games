import { gumLaterals } from './laterals.js';
import { atlasBounds, thinSprays } from './crowns.js';
import { frames } from './ridge.js';
import { lightPatch, skipSolidCards, stableShadows } from './skylight.js';
import { random, SPECIES } from './field.js';
import { lattice, surfaceMap } from './surface.js';
import { gust } from './grass.js';

// Authored botanical silhouettes. Canvas art and mip levels are created once.
export function texture(T, size, paint, grain) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.scale(size / 512, size / 512);
  paint(ctx);
  // Print the scan only inside the cutout. Source-atop keeps coverage,
  // including antialiased edges, identical through the mip chain.
  if (grain) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = 0.21;
    ctx.drawImage(grain, 0, 0, 512, 512);
  }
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
  if (shape === 'sickle') {
    // Local eucalypts carry hanging fans of blades. Keep the end points
    // inside the card so that upper and side edges never form a cut line.
    for (let i = 0; i < 9; i++) {
      const side = (i - 4) / 4,
        x = 251 + side * 174 + 39 * (r() - 0.5);
      const y = 184 + r() * 182 - 52 * side * side;
      const joint = 256 + (x - 256) * 0.65;
      stem(ctx, 256, 12, joint, y * 0.32, 4.6, '#6a5335');
      for (let j = 0; j < 2; j++) {
        const tip = x + (j - 0.5) * 40;
        const bottom = y + (j - 0.5) * 64;
        stem(ctx, joint, y * 0.32, tip, bottom, 2.9, '#88744f');
        const hue = 81 + 53 * r();
        for (let k = 0; k < 16; k++) {
          const t = 0.12 + (0.88 * (k + r())) / 16;
          const a = joint + (tip - joint) * t,
            b = y * 0.32 + (bottom - y * 0.32) * t;
          const dx = (k % 2 ? 1 : -1) * (16 + r() * 56) + side * 18;
          const dy = 23 + 55 * r();
          const sun = r(),
            dry = r() < 0.044;
          const col =
            'hsl(' +
            (dry ? 38 : hue - sun * 13) +
            ',' +
            (20 + 18 * r()) +
            '%,' +
            (19 + 31 * sun + 9 * t) +
            '%)';
          const width = 5.7 + 7.1 * r();
          const end = Math.max(9 - a, Math.min(503 - a, dx));
          leaflet(ctx, a, b, end, dy, width, -dx * 0.32, col);
        }
      }
    }
    return;
  }
  const fig = shape === 'oval',
    count = fig ? 11 : 16;
  // Twigs radiate from a common attachment, with pendulous terminal leaves.
  for (let k = 0; k < count; k++) {
    const u = (k * 0.618034 + 0.17) % 1,
      ex = 54 + u * 404,
      ey = 122 + 258 * r() + 38 * (1 - Math.abs(2 * u - 1));
    const bx = 256 + (ex - 256) * 0.42,
      by = ey * 0.25;
    stem(ctx, 256, 10, bx, by, 3, '#534932');
    stem(ctx, bx, by, ex, ey, 2, '#776943');
    const n = fig ? 12 : 22;
    for (let j = 0; j < n; j++) {
      const t = (j + r()) / n,
        x = bx + (ex - bx) * t,
        y = by + (ey - by) * t;
      const side = j % 2 ? 1 : -1,
        angle = side * (0.22 + r() * 0.99) + (ex - 256) * 0.002;
      const len = (fig ? 73 : 57) * (0.56 + 0.73 * r());
      const dx = Math.sin(angle) * len,
        dy = Math.cos(angle) * len;
      const l = (fig ? 22 : 27) + r() * 18 + 9 * t;
      const h = (fig ? 94 : 83) + r() * 29;
      const col = 'hsl(' + h + ',' + (fig ? 26 : 29) + '%,' + l + '%)';
      leaflet(ctx, x, y, dx, dy, len * (fig ? 0.3 : 0.105), side * len * (fig ? 0.04 : 0.17), col);
    }
  }
}
// Mottled bark grain with vertical scars. The same detail map is sampled
// in local cylindrical coordinates on the existing bark and new buttresses.
function grain(T, profile, scan) {
  const n = lattice(981),
    r = random(6852);
  return surfaceMap(
    T,
    profile.card,
    scan && ((ctx) => ctx.drawImage(scan, 0, 0, 512, 512)),
    (u, v, data, k) => {
      // Displace narrow fibres around broader plates of shedding bark.
      const warp = u + 0.068 * n(u, v, 6, 4) + 0.014 * n(u, v, 19, 12) + 0.005 * n(u, v, 89, 58);
      const plate = n(warp, v, 15, 5);
      const fibre = n(warp, v, 96, 22);
      const vein = n(warp, v, 230, 63);
      const edge = plate - 0.48 + 0.11 * (fibre - 0.5);
      const crack = Math.max(0, 1 - Math.abs(edge) * 19);
      const lip = Math.max(0, 1 - Math.abs(edge - 0.073) * 17);
      const value =
        63 + 87 * plate + 81 * fibre + 69 * (vein - 0.5) - crack * 83 + lip * 42 + 67 * (r() - 0.5);
      // Preserve patches of smooth bark beside fibrous ridges.
      const ridges = scan ? (data[k] + data[k + 1]) * 0.5 - 80 : 0;
      const flecks = ridges * (0.53 + 0.39 * plate);
      data[k] = value + flecks;
      data[k + 1] = value * 0.915 + flecks;
      data[k + 2] = value * (0.68 + 0.2 * plate) + flecks;
      data[k + 3] = 255 * (0.55 * n(u, v, 6, 7) + 0.24 * n(u, v, 23) + 0.13 * n(u, v, 79) + 0.08 * r());
    },
  );
}

export function prepareCanopy(T, trees, profile, wind, light, scans = {}, ridge) {
  const bark = grain(T, profile, trees.meshes[2]?.[0]?.bark.material.map?.image);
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
  drawOrder(trees.imp, 1);
  if (!profile.mobile) restore.push(skipSolidCards(trees.imp, profile));
  // Open the congested interiors of figs and paperbarks. The high detail
  // pass keeps smaller clusters. Leave bark, perch and collision meshes alone.
  for (const levels of trees.meshes)
    for (const [index, level] of levels.entries()) {
      if (!level.cap) continue;
      const mesh = level.leaves,
        original = mesh.geometry;
      const near = profile.mobile ? 0.4 : 0.35;
      const reduced = thinSprays(
        T,
        original,
        index === 0 ? near : profile.simple ? 0.86 : profile.mobile ? 0.75 : 0.65,
      );
      if (!reduced) continue;
      mesh.geometry = reduced;
      restore.push(() => {
        mesh.geometry = original;
        reduced.dispose();
      });
    }
  trees.meshes.forEach((levels, species) =>
    levels.forEach((level, lod) => {
      const undo = gumLaterals(T, level, species, lod);
      if (undo) restore.unshift(undo);
    }),
  );
  // One extra horizontal edge lets the crown flare above the stem without
  // changing its base. Keep the host atlas and its live species attribute.
  const plane = trees.imp.geometry,
    silhouette = new T.PlaneGeometry(1, 1, 1, 2);
  silhouette.translate(0, 0.5, 0);
  silhouette.setAttribute('aCell', trees.impCell);
  trees.imp.geometry = silhouette;
  restore.push(() => {
    trees.imp.geometry = plane;
    silhouette.deleteAttribute('aCell');
    silhouette.dispose();
  });
  const spans = atlasBounds(T, trees);
  const imp = trees.imp.material,
    previous = imp.onBeforeCompile,
    impKey = imp.customProgramCacheKey;
  const oldAtlas = imp.map,
    oldThreshold = imp.alphaTest;
  const multi = { value: 0 };
  const bounds = frames.map((frame) => new T.Vector4(...frame));
  function useRidge() {
    if (ridge.naturalWidth !== 960 || ridge.naturalHeight !== 576 || bounds.length !== spans.length * 3)
      return;
    const map = new T.Texture(ridge);
    // On Low, filter the packed colour as-is and decode only the pixels
    // that pass the cutout. Keep trilinear sampling through mip transitions.
    map.colorSpace = profile.simple ? T.NoColorSpace : T.SRGBColorSpace;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.needsUpdate = true;
    imp.map = map;
    imp.alphaTest = 0.411;
    multi.value = 1;
    owned.push(map);
  }
  if (ridge?.complete) useRidge();
  else ridge?.addEventListener('load', useRidge, { once: true });
  restore.push(() => {
    ridge?.removeEventListener('load', useRidge);
    imp.map = oldAtlas;
    imp.alphaTest = oldThreshold;
  });
  imp.onBeforeCompile = (shader) => {
    previous(shader);
    shader.uniforms.rvSpan = { value: spans };
    shader.uniforms.rvMulti = multi;
    shader.uniforms.rvFrame = { value: bounds };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 rvLight; uniform vec3 rvSpan[' +
          spans.length +
          ']; uniform float rvMulti; uniform vec4 rvFrame[' +
          bounds.length +
          '];',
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
      // Select by site, never by batch order or camera angle. Shift the
      // quad by the same offset as the asymmetric bake, even when mirrored.
      float across=position.x;
      if(rvMulti>0.) {
        float row=floor(3.*fract(seed.x*9.13+seed.y*2.17));
        vec4 frame=rvFrame[int(aCell*3.+row)];
        float u=mix(uv.x,1.-uv.x,flip);
        // Taper both ends to the measured outline. UV and position
        // share the same scale about the foot of the trunk.
        float keep=uv.y<.5 ? frame.z : (uv.y>.5 ? frame.w : 1.);
        across=mix(frame.x,frame.y,u)*(1.-2.*flip)*keep;
        float stem=-frame.x/(frame.y-frame.x);
        vMapUv=vec2((aCell+mix(stem,u,keep))*.2,(2.-row+uv.y)/3.);
      }
      // The foot stays at the surveyed position. Only the top corners lean.
      float ridge=fract(seed.y*17.+seed.x*11.);
      float top=uv.y*uv.y;
      float above=level-span.z;
      float width=.87+.35*seed.y+(ridge-.32)*.45*top;
      float crownX=across*width+(seed.x-.5)*.25*above;
      float crownY=level+above*((ridge-.43)*.29+position.x*(seed.y-.5)*.32*top);
      float lightSide=dot(rt,vec3(.81,0.,.59))*position.x;
      float light=.34+.84*uv.y+.19*seed.x+.69*lightSide;
      rvLight.rgb=mix(vec3(.54,.88,1.13),vec3(.96,.99,.72),seed.y)*light;
      rvLight.a=smoothstep(17.,276.,length(toCam));
      vec3 wp = ctr + rt * crownX * scl.x`,
      );
    shader.vertexShader = shader.vertexShader.replace('position.y * scl.y', 'crownY * scl.y');
    // The temporary render target is already linear. The cubic approximates
    // the sRGB transfer for the baked atlas only. Keep the renderer's output
    // transfer, fog and exposure so dusk and offscreen passes still match.
    const sample = profile.simple
      ? `vec4 sampleTree=texture2D(map,vMapUv);
        diffuseColor.a*=sampleTree.a;
        #include <alphatest_fragment>
        vec3 c=sampleTree.rgb;
        if(rvMulti>0.)c=c*(c*(c*.305306+.682171)+.012523);
        diffuseColor.rgb*=c;`
      : '#include <map_fragment>';
    if (profile.simple)
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', '');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 rvLight; uniform float rvMulti;')
      .replace(
        '#include <map_fragment>',
        `${sample}
        diffuseColor.rgb*=rvLight.rgb;
        // Air between crowns lifts the darkest values a little with distance.
        diffuseColor.rgb+=diffuse*vec3(.054,.083,.108)*rvLight.a;`,
      );
  };
  imp.customProgramCacheKey = () => (profile.simple ? 'ronin-distant-low' : 'ronin-distant-multi');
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
      drawOrder(bark, -0.5);
      if (!profile.mobile) restore.push(skipSolidCards(leaves, profile));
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
    const map = texture(
      T,
      Math.min(profile.card, 384),
      (c) => spray(c, SPECIES[type].leaf, random(940 + type)),
      scans.grass,
    );
    map.anisotropy = 1;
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
        mat.alphaTest = 0.385;
      }
      mat.onBeforeCompile = (shader) => {
        compile(shader);
        stableShadows(T, shader, profile);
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
          // Displace crown wood and its sprays together above the climbing
          // zone. Vary the lean per tree without moving the base.
          float fork=smoothstep(2.8,12.,position.y);
          vec2 tilt=fract(ip.xz*vec2(.273,.474)+ip.zx*.317)-.5;
          transformed.xz+=fork*(tilt*1.36+position.xz*tilt*.22);
          float extra=${travel};
          transformed.xz+=vec2(extra,.43*extra);
          float hgt =`,
          );
        if (foliage) {
          shader.vertexShader = shader.vertexShader.replace(
            'float hgt =',
            `
            float variation=sin(ip.x*.74+ip.z*.5);
            float edge=sin(dot(position,vec3(.86,.68,-.58)));
            // The underside of a spray sits in cool shade, while its exposed
            // tips and outer lobes catch the warm edge of the light.
            float lobe=dot(position,vec3(-.64,.54,.42));
            vCrown *= clamp(.76+.11*variation+.35*edge+.32*sin(lobe)+.28*uv.y,.42,1.55);
            transformed.xz*=1.+.052*variation*heightRatio;
            transformed.y+=heightRatio*(.23*edge-.18*variation*position.x*.28);
            float hgt =`,
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            // Cool deep foliage and let highlights warm the exposed tips.
            outgoingLight*=mix(vec3(.52,.79,.95),vec3(1.24,1.13,.83),smoothstep(.39,1.22,vCrown));
            #if NUM_DIR_LIGHTS > 0
              float back=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),2.);
              outgoingLight+=diffuseColor.rgb*vec3(1.,.98,.56)*directionalLights[0].color*(.027+.34*back)*vCrown;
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
            vec4 micro=texture2D(rvBark,bUV*vec2(7.,4.)+vec2(.17,.23));
            vec3 grain=detail.rgb*(.53+micro.r*1.68);
            float base=1.-smoothstep(.1,2.5,vWood.y);
            float fade=1.-smoothstep(1.5,6.,vWood.y);
            vec3 wood=grain*(.63+.47*diffuseColor.rgb);
            diffuseColor.rgb=mix(diffuseColor.rgb,wood,fade);
            float moss=smoothstep(.45,.59,detail.a+.69*(micro.a-.5)+base*.092-.113*vWood.y)*base;
            vec3 velvet=vec3(.084,.116,.046)*(.27+micro.g*4.68);
            diffuseColor.rgb=mix(diffuseColor.rgb,velvet,moss*(1.-.76*smoothstep(5.,17.,length(vViewPosition))));
            diffuseColor.rgb*=.38+.62*smoothstep(.12,.98,vWood.y);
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
