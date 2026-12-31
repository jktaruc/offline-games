import { lowStand, casterPrefix } from './visibility.js?v=9bcd90c681';
import { gumLaterals } from './laterals.js?v=9bcd90c681';
import { atlasBounds, thinSprays, sprayUV } from './crowns.js?v=9bcd90c681';
import { frames } from './ridge.js?v=9bcd90c681';
import { woodlandAir, lightPatch, skipSolidCards, stableShadows } from './skylight.js?v=9bcd90c681';
import { random, SPECIES } from './field.js?v=9bcd90c681';
import { lattice, surfaceMap, linearTile, tintGutters } from './surface.js?v=9bcd90c681';
import { gust } from './grass.js?v=9bcd90c681';

// Authored botanical silhouettes. Canvas art and mip levels are created once.
export function texture(T, size, paint, grain, columns = 1, linear = false) {
  const c = document.createElement('canvas');
  c.width = size * columns;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.scale(size / 512, size / 512);
  paint(ctx);
  // Print the scan only inside the cutout. Source-atop keeps coverage,
  // including antialiased edges, identical through the mip chain.
  if (grain) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = 0.21;
    ctx.drawImage(grain, 0, 0, 512 * columns, 512);
  }
  let map;
  if (linear) {
    // Reuse the canvas readback's RGBA storage. A canvas round trip via
    // putImageData would premultiply small alpha values a second time.
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
    map = new T.DataTexture(new Uint8Array(pixels.buffer), c.width, c.height);
    linearTile(T, map);
    tintGutters(map.image);
    map.flipY = true;
    map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
  } else {
    map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
  }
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
// Leaf colour and the fold along the midrib are baked into the artwork.
// No per-leaf geometry or extra normal sampler is needed.
function blade(ctx, x, y, dx, dy, width, curve, hue, light, broad) {
  const l = Math.hypot(dx, dy);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(dy, dx));
  const fold = curve * 0.62;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
      l * 0.2,
      curve + side * width,
      l * (broad ? 0.78 : 0.52),
      curve + side * width * (broad ? 0.99 : 0.75),
      l,
      0,
    );
    ctx.quadraticCurveTo(l * 0.48, fold * 2, 0, 0);
    ctx.fillStyle =
      'hsl(' + (hue - side * 4) + ',' + (side === 1 ? 31 : 24) + '%,' + (light + side * 5) + '%)';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(222,215,150,.42)';
  ctx.lineWidth = broad ? 1.65 : 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(l * 0.48, fold * 2, l, 0);
  ctx.stroke();
  ctx.restore();
}

// Branch twice before the leaves start. Each spray has a heavy side, a
// shorter leader and open windows between its drooping terminal shoots.
function canopySpray(ctx, shape, seed, variant) {
  const r = random(seed),
    fig = shape === 'oval',
    gum = shape === 'sickle';
  const leaders = variant ? [-0.9, -0.26, 0.16, 0.73] : [-0.83, -0.39, 0.05, 0.54, 0.94];
  const jointX = variant ? 232 : 279,
    jointY = variant ? 67 : 51;
  stem(ctx, 256, 9, jointX, jointY, 7, '#645343');
  for (const u of leaders) {
    const x = 247 + u * 141 + 26 * (r() - 0.5);
    const y = 93 + 56 * r() + 34 * (1 - Math.abs(u));
    const weight = variant ? -u : u;
    const height = (variant ? 314 : 271) + 77 * r() - 68 * u * u + 34 * weight;
    const hue = (gum ? 102 : fig ? 92 : 94) + r() * 25;
    const exposure = r() * 11 + 6 * weight;
    const elbow = jointX + (x - jointX) * 0.54;
    stem(ctx, jointX, jointY, elbow, y * 0.56, 4.6, '#6d5c48');
    stem(ctx, elbow, y * 0.56, x, y, 3.4, '#776446');
    for (let shoot = -1; shoot <= 1; shoot++) {
      const tipX = Math.max(58, Math.min(454, x + u * 28 + shoot * (37 + 23 * r())));
      const tipY = Math.min(398, height + shoot * 42 + (r() - 0.5) * 76);
      const offset = shoot * 11;
      const ex = x + (tipX - x) * 0.74 + offset,
        ey = y + (tipY - y) * 0.43;
      stem(ctx, x, y, ex, ey, 2.6, '#7b6947');
      stem(ctx, ex, ey, tipX, tipY, 1.8, '#8a7749');
      // Alternate sparse, long shoots with denser short ones. Each
      // tip in a spray gets its own light exposure and leaf direction.
      const n = (fig ? 10 : gum ? 16 : 20) + (variant ? 2 : 0) + shoot;
      const twist = (r() - 0.5) * 0.72;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.82 * r()) / n;
        const s = t < 0.43 ? t / 0.43 : (t - 0.43) / 0.57;
        const px = t < 0.43 ? x + (ex - x) * s : ex + (tipX - ex) * s;
        const py = t < 0.43 ? y + (ey - y) * s : ey + (tipY - ey) * s;
        const sign = k % 2 ? 1 : -1;
        const len = (fig ? 72 : gum ? 77 : 55) * (0.56 + 0.78 * r());
        const angle = (0.15 + r() * 1.06) * sign + u * 0.27 + shoot * 0.15 + twist * t;
        const dx = Math.max(12 - px, Math.min(500 - px, Math.sin(angle) * len));
        const dy = Math.min(495 - py, Math.cos(angle) * len);
        const width = (fig ? 0.34 : gum ? 0.117 : 0.098) * len * (0.76 + 0.49 * r());
        const warm = r() < 0.037;
        const light = 17 + exposure + 15 * t + 19 * r() + 9 * twist;
        blade(
          ctx,
          px,
          py,
          dx,
          dy,
          width,
          sign * len * (fig ? 0.04 : gum ? 0.055 + 0.18 * r() : 0.13),
          warm ? 44 : hue - 15 * t,
          light,
          fig,
        );
      }
    }
  }
}

function canopyTexture(T, profile, shape, seed, grain, paired) {
  const size = paired ? (profile.simple ? 176 : 256) : Math.min(profile.card, 384);
  return texture(
    T,
    size,
    (ctx) => {
      for (let i = 0; i < (paired ? 2 : 1); i++) {
        ctx.save();
        ctx.translate(i * 512, 0);
        canopySpray(ctx, shape, seed + i * 213, i);
        ctx.restore();
      }
    },
    grain,
    paired ? 2 : 1,
    !profile.mobile,
  );
}

export function spray(ctx, shape, r) {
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
        58 + 91 * plate + 91 * fibre + 82 * (vein - 0.5) - crack * 89 + lip * 49 + 77 * (r() - 0.5);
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
  if (!profile.mobile) linearTile(T, bark);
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
  const sourceLeaves = trees.meshes.map((levels) => levels.map((m) => m.leaves.geometry));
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
  const bounds = frames.map(([l, r, foot, tip]) => new T.Vector4(l, r, foot, tip));
  const trim = frames.map(
    ([, , foot, tip, rightFoot = foot, rightTip = tip, shoulder = 0.5]) =>
      new T.Vector3(rightFoot, rightTip, shoulder),
  );
  function useRidge() {
    if (ridge.naturalWidth !== 960 || ridge.naturalHeight !== 576 || bounds.length !== spans.length * 3)
      return;
    const map = new T.Texture(ridge);
    // On mobile, filter the packed colour as-is and decode only the pixels
    // that pass the cutout. Keep trilinear sampling through mip transitions.
    map.colorSpace = profile.mobile ? T.NoColorSpace : T.SRGBColorSpace;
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
    shader.uniforms.rvAir = light.air;
    shader.uniforms.rvSun = light.sun;
    shader.uniforms.rvTreeLo = { value: trees.preset.treeLo };
    shader.uniforms.rvSpan = { value: spans };
    shader.uniforms.rvMulti = multi;
    shader.uniforms.rvFrame = { value: bounds };
    shader.uniforms.rvTrim = { value: trim };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 rvLight; uniform vec3 rvSpan[' +
          spans.length +
          ']; uniform float rvMulti; uniform vec4 rvFrame[' +
          bounds.length +
          ']; uniform vec3 rvTrim[' +
          trim.length +
          ']; uniform float rvTreeLo;' +
          woodlandAir,
      )
      .replace(
        'vec3 wp = ctr + rt * position.x * scl.x',
        `
      vec2 seed=fract(dot(ctr.xz,vec2(.754877,.56984))*vec2(1.,.41231));
      vec3 span=rvSpan[int(aCell)];
      float height=uv.y;
      float level=mix(span.x,span.y,height);
      vMapUv.y=level;
      float flip=step(.5,seed.x);
      vMapUv.x+=(1.-2.*uv.x)*flip*${(1 / SPECIES.length).toFixed(6)};
      // Select by site, never by batch order or camera angle. Shift the
      // quad by the same offset as the asymmetric bake, even when mirrored.
      float across=position.x;
      if(rvMulti>0.) {
        float row=floor(3.*fract(seed.x*9.13+seed.y*2.17));
        vec4 frame=rvFrame[int(aCell*3.+row)];
        vec3 trim=rvTrim[int(aCell*3.+row)];
        if(uv.y==.5)height=trim.z;
        level=mix(span.x,span.y,height);
        float u=mix(uv.x,1.-uv.x,flip);
        // Taper both ends to the measured outline. UV and position
        // share the same scale about the foot of the trunk.
        vec2 ends=u<.5 ? frame.zw : trim.xy;
        float keep=uv.y<.5 ? ends.x : (uv.y>.5 ? ends.y : 1.);
        across=mix(frame.x,frame.y,u)*(1.-2.*flip)*keep;
        float stem=-frame.x/(frame.y-frame.x);
        vMapUv=vec2((aCell+mix(stem,u,keep))*.2,(2.-row+height)/3.);
      }
      // At the switch keep the height and span of the actual model.
      // Gradually introduce the more varied skyline beyond the transition.
      float range=length(toCam.xz);
      float spread=smoothstep(0.,82.,range-rvTreeLo);
      float ridge=fract(seed.y*17.+seed.x*11.);
      float top=height*height;
      float above=level-span.z;
      float width=1.+spread*((seed.y-.5)*.35+(ridge-.5)*.47*top);
      float crownX=across*width+(seed.x-.5)*.29*above*spread;
      float crownY=level+above*spread*((ridge-.5)*.28+position.x*(seed.y-.5)*.49*top);
      float lightSide=dot(rt,rvSun)*position.x;
      // Give clustered crowns a cool lower skirt and a warm shoulder.
      float light=.34+.81*height+.25*seed.x+.94*lightSide;
      rvLight.a=rvDepth(range);
      rvLight.rgb=mix(vec3(.51,.76,1.04),vec3(1.02,1.06,.74),seed.y)*(light*(1.-rvLight.a));
      vec3 wp = ctr + rt * crownX * scl.x`,
      );
    shader.vertexShader = shader.vertexShader.replace('position.y * scl.y', 'crownY * scl.y');
    // The temporary render target is already linear. The cubic approximates
    // the sRGB transfer for the baked atlas only. Keep the renderer's output
    // transfer, fog and exposure so dusk and offscreen passes still match.
    const sample = profile.mobile
      ? `vec4 sampleTree=texture2D(map,vMapUv);
        diffuseColor.a*=sampleTree.a;
        #include <alphatest_fragment>
        vec3 c=sampleTree.rgb;
        if(rvMulti>0.)c=c*(c*(c*.305306+.682171)+.012523);
        diffuseColor.rgb*=c;`
      : '#include <map_fragment>';
    if (profile.mobile)
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', '');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec4 rvLight; uniform float rvMulti; uniform vec4 rvAir;',
      )
      .replace(
        '#include <map_fragment>',
        `${sample}
        // Let the baked light and shade survive beyond the LOD switch.
        diffuseColor.rgb*=rvLight.rgb*(.86+.86*min(.43,diffuseColor.g));
        // Air between crowns lifts the darkest values a little with distance.
        diffuseColor.rgb+=diffuse*rvAir.rgb*rvLight.a;`,
      );
  };
  imp.customProgramCacheKey = () => (profile.mobile ? 'ronin-distant-low' : 'ronin-distant-multi');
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
  const narrow = profile.simple && !trees.preset.shadows;
  const lens = new T.Matrix4(),
    frustum = new T.Frustum();
  function submit(camera, refresh) {
    if (!narrow) return;
    const filter = camera && Math.abs(wind.strength.value) <= 3;
    if (filter)
      frustum.setFromProjectionMatrix(
        lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
    for (const { mesh, enabled, stand } of batches) {
      stand?.update(filter ? frustum : null, refresh);
      mesh.visible = enabled && mesh.count > 0;
    }
  }
  for (const levels of trees.meshes)
    for (const { bark, leaves, cap } of levels) {
      if (!cap) continue;
      drawOrder(bark, -0.5);
      if (!profile.mobile) restore.push(skipSolidCards(leaves, profile));
      for (const mesh of [bark, leaves]) {
        const enabled = mesh.visible,
          prior = mesh.frustumCulled,
          bounds = mesh.boundingSphere;
        const stand = narrow && lowStand(T, mesh, mesh === leaves);
        const casters = !profile.mobile && casterPrefix(T, mesh);
        batches.push({ mesh, enabled, stand, casters });
        mesh.frustumCulled = true;
        mesh.boundingSphere = new T.Sphere();
        restore.push(() => {
          if (stand && last === trees.impCell.version) stand.restore();
          if (casters) casters.dispose(last === trees.impCell.version);
          if (profile.simple) mesh.visible = enabled;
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
  // Usually the park refreshes tree instances every 300 ms. A cut within
  // the same view mode can cross the whole park between two such updates.
  // Snapshot the last *submitted* view, not the previous animation frame.
  const eye = new T.Vector3();
  const facing = new T.Quaternion();
  const turn = Math.cos((24 * Math.PI) / 360); // half-angle for quaternion dot
  let last = -1;
  let aspect;
  function update(camera, sun) {
    if (last === trees.impCell.version) {
      if (
        !camera ||
        (aspect === camera.aspect &&
          eye.distanceToSquared(camera.position) < 144 &&
          Math.abs(facing.dot(camera.quaternion)) > turn)
      )
        return submit(camera, false);
      trees.update(camera, 0, true);
    }
    if (camera) {
      eye.copy(camera.position);
      facing.copy(camera.quaternion);
      aspect = camera.aspect;
    }
    last = trees.impCell.version;
    updateRange(trees.impCell, trees.imp.count);
    updateRange(trees.imp.instanceMatrix, trees.imp.count);
    // Predict the new footprint before uploading the stand, even on
    // the first frame after a camera cut. No host matrix is changed.
    const shadow = sun?.shadow?.camera;
    const predict = !profile.mobile && sun?.castShadow && shadow?.isOrthographicCamera;
    if (predict) {
      lens.lookAt(sun.position, sun.target.position, shadow.up).setPosition(sun.position).invert();
      frustum.setFromProjectionMatrix(lens.premultiply(shadow.projectionMatrix));
    }
    for (const { mesh, enabled, casters } of batches) {
      if (casters) casters.refresh(predict ? frustum : null);
      // An empty InstancedMesh can still enter Three's render list, bind
      // its program and upload unused geometry. Recheck at every LOD
      // refresh, including forced camera cuts, and restore on teardown.
      if (profile.simple) mesh.visible = enabled && mesh.count > 0;
      updateRange(mesh.instanceMatrix, mesh.count);
      mesh.computeBoundingSphere();
      // Account for gusts, branch flex and silhouette variation.
      if (mesh.count) mesh.boundingSphere.radius += 4;
    }
    submit(camera, true);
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
    // Only write to geometry owned by thinning or gumLaterals. Never
    // change the shared park asset, even if only one LOD is recognised.
    const levels = trees.meshes[type];
    const coords = levels.map(
      ({ leaves }, i) => leaves.geometry !== sourceLeaves[type][i] && sprayUV(T, leaves.geometry, type + 7),
    );
    const paired = coords.every(Boolean);
    if (paired) levels.forEach(({ leaves }, i) => leaves.geometry.setAttribute('uv', coords[i]));
    const map = canopyTexture(T, profile, SPECIES[type].leaf, 940 + type, scans.grass, paired);
    map.anisotropy = 1;
    if (profile.mobile) map.colorSpace = T.NoColorSpace;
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
        mat.alphaTest = 0.344;
      }
      mat.onBeforeCompile = (shader) => {
        compile(shader);
        stableShadows(T, shader, profile);
        shader.uniforms.rvAir = light.air;
        shader.uniforms.rvSun = light.sun;
        shader.uniforms.rvTime = wind.time;
        shader.uniforms.rvStrength = wind.strength;
        // Low already has the loader's anchored wind.
        const travel = profile.simple
          ? '0.'
          : `rvWind(ip.xz+position.xz*.27)*heightRatio*heightRatio*${(0.16 * profile.wind).toFixed(3)}`;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\n' + gust + woodlandAir + '\nvarying float rvVeil;',
          )
          .replace(
            'float hgt =',
            `rvVeil=rvDepth(length(cameraPosition.xz-ip.xz));
          float heightRatio=clamp((position.y-1.6)*.061,0.,1.);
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
          // As on the ridge, do not decode the transparent spaces between
          // leaves on mobile. Preserve the alpha test and the camera fade.
          if (profile.mobile) {
            shader.fragmentShader = shader.fragmentShader
              .replace(
                '#include <map_fragment>',
                `vec4 spray=texture2D(map,vMapUv);
                diffuseColor.a*=spray.a;`,
              )
              .replace(
                '#include <alphatest_fragment>',
                `#include <alphatest_fragment>
                vec3 ink=spray.rgb;
                diffuseColor.rgb*=ink*(ink*(ink*.305306+.682171)+.012523);`,
              );
          }
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float rvRim;')
            .replace(
              '#include <project_vertex>',
              `#include <project_vertex>
            // Resolve the backlit edge per spray vertex, before interpolation.
            float forward=max(0.,dot(normalize(mvPosition.xyz),mat3(viewMatrix)*rvSun));
            rvRim=forward*forward;`,
            )
            .replace(
              'float hgt =',
              `
            float variation=sin(ip.x*.74+ip.z*.5);
            float edge=sin(dot(position,vec3(.86,.68,-.58)));
            // The underside of a spray sits in cool shade, while its exposed
            // tips and outer lobes catch the warm edge of the light.
            float lobe=dot(position,vec3(-.64,.54,.42));
            vCrown *= clamp(.68+.14*variation+.39*edge+.37*sin(lobe)+.34*uv.y,.37,1.61);
            transformed.xz*=1.+.052*variation*heightRatio;
            // Fold the outer corner down. Both halves keep their shared
            // positions and the twig base stays fixed at the top of the UV.
            float tip=1.-uv.y;
            transformed.y+=heightRatio*(.23*edge-.18*variation*position.x*.28-tip*(.24+.18*edge));
            float hgt =`,
            );
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float rvRim;')
            .replace(
              '#include <opaque_fragment>',
              `
            // Cool deep foliage and let highlights warm the exposed tips.
            outgoingLight*=mix(vec3(.43,.68,.98),vec3(1.24,1.19,.89),smoothstep(.48,1.25,vCrown));
            #if NUM_DIR_LIGHTS > 0
              outgoingLight+=diffuseColor.rgb*vec3(1.,1.,.67)*directionalLights[0].color*(.022+.58*rvRim)*vCrown;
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
            // Gradients must be available to the entire quad. The upper
            // branches on mobile have no relief or roughness contribution.
            vec2 bx=dFdx(bUV),by=dFdy(bUV),scale=vec2(7.,4.);
            vec3 grain;
            ${profile.mobile ? 'if(vWood.y<6.) {' : ''}
            vec4 detail=textureGrad(rvBark,bUV,bx,by);
            vec4 micro=textureGrad(rvBark,bUV*scale+vec2(.17,.23),bx*scale,by*scale);
            grain=detail.rgb*(.53+micro.r*1.68);
            float base=1.-smoothstep(.1,2.5,vWood.y);
            float fade=1.-smoothstep(1.5,6.,vWood.y);
            vec3 wood=grain*(.63+.47*diffuseColor.rgb);
            diffuseColor.rgb=mix(diffuseColor.rgb,wood,fade);
            float moss=smoothstep(.407,.648,detail.a+.84*(micro.a-.5)+base*.092-.113*vWood.y)*base;
            vec3 velvet=vec3(.084,.116,.046)*(.27+micro.g*4.68);
            diffuseColor.rgb=mix(diffuseColor.rgb,velvet,moss*(1.-.76*smoothstep(5.,17.,length(vViewPosition))));
            diffuseColor.rgb*=.38+.62*smoothstep(.12,.98,vWood.y);
            ${profile.mobile ? '}' : ''}
            `,
            )
            .replace(
              '#include <roughnessmap_fragment>',
              '#include <roughnessmap_fragment>\n roughnessFactor=clamp(.97-.25*grain.r,.73,1.);',
            );
          lightPatch(shader, light, 'wood');
        }
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float rvVeil; uniform vec4 rvAir;')
          .replace(
            '#include <opaque_fragment>',
            'outgoingLight=mix(outgoingLight,rvAir.rgb,rvVeil);\n#include <opaque_fragment>',
          );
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
