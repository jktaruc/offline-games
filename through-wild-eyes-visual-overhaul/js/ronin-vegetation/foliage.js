import { random, SPECIES } from './field.js?v=776d81f730';
import { gust } from './grass.js?v=776d81f730';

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
export function leaflet(ctx, x, y, dx, dy, w, bend, col, folded = false) {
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
  if (folded) {
    // A curved central fold catches skylight on one side. Bake it into
    // the card so even the simplest trees need no normal-map sample.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(l * .28, bend - w, l * .52, bend - w * .68, l, 0);
    ctx.quadraticCurveTo(l * .44, bend * 1.4, 0, 0);
    ctx.fillStyle = 'rgba(235,238,174,.16)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(l * .44, bend * 1.4, l, 0);
    ctx.bezierCurveTo(l * .61, bend + w * .55, l * .29, bend + w, 0, 0);
    ctx.fillStyle = 'rgba(25,47,35,.24)';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(233,222,142,.28)';
  ctx.lineWidth = Math.max(1, w * 0.075);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(l * 0.42, bend * 1.45, l * 0.87, bend * 0.24);
  ctx.stroke();
  ctx.restore();
}
// Paint drooping sprays on the existing gum cards. Each fork is attached to
// the one above it. Vary the curvature, the visible width of turned leaves
// and the flush of fresh tips independently of the lighting on each bough.
function gumSpray(ctx, r) {
  const shoot = (x, y, toX, toY, age) => {
    const dx = toX - x, dy = toY - y;
    const bend = (r() - .5) * 42;
    const n = Math.round(7 + Math.hypot(dx, dy) * .067);
    const warmth = r(), openness = .48 + r() * .38;
    let px = x, py = y;
    for (let i = 0; i < n; i++) {
      const t = (i + .25 + .75 * r()) / n;
      const u = x + dx * t + bend * t * (1 - t) * 4, v = y + dy * t;
      stem(ctx, px, py, u, v, 2.7 - 1.5 * t, age > .65 ? '#978151' : '#79754c');
      px = u; py = v;
      const side = i % 2 === 0 ? 1 : -1;
      const angle = (dx + 4 * bend * (1 - 2 * t)) * .003 +
        side * (.14 + r() * openness) * (1.2 - .45 * t);
      const sx = Math.sin(angle), sy = Math.cos(angle);
      const len = Math.min(39 + 47 * r() - 9 * t,
        (sx > 0 ? 498 - u : u - 14) / Math.max(.01, Math.abs(sx)),
        (501 - v) / Math.max(.01, sy));
      if (len < 18) continue;
      const width = .068 + .088 * r();
      const curl = .035 + .19 * r();
      const flush = t > .73 && age > .58;
      const hue = (flush ? 70 : 83) + warmth * 39 + r() * 15;
      const light = 31 + age * 12 + r() * 10 + 5 * t + (flush ? 7 : 0);
      const col = 'hsl(' + hue + ',' + (12 + r() * 16) + '%,' + light + '%)';
      leaflet(ctx, u, v, sx * len, sy * len, width * len,
        len * curl * (r() < .17 ? -side : side), col, true);
    }
  };
  // Offset the fans to leave openings between the boughs. Draw the
  // farther leaves first so the shaded and sunlit sprays interleave.
  for (const [endX, endY, count] of [[133,203,6],[387,207,7],[224,287,8],[302,233,5]]) {
    const sweep = endX < 256 ? -1 : 1;
    const arc = sweep * (26 + r() * 53);
    let x = 256, y = 4;
    for (let i = 0; i < count; i++) {
      const t = (i + .6 + .4 * r()) / count;
      const u = 256 + (endX - 256) * t + arc * t * (1 - t) * 4, v = 4 + endY * t;
      stem(ctx, x, y, u, v, 4.7 - 2.9 * t, '#726044');
      x = u; y = v;
      const flank = i % 2 ? -1 : 1;
      const toX = Math.min(467, Math.max(45, x + flank * (42 + 91 * r()) + sweep * 28));
      const toY = Math.min(418 + r() * 36, y + 99 + r() * 140);
      shoot(x, y, toX, toY, r());
    }
  }
}

export function spray(ctx, shape, r) {
  if (shape === 'sickle') return gumSpray(ctx, r);
  const fig = shape === 'oval',
    count = fig ? 8 : 15;
  // Twigs radiate from a common attachment, with pendulous terminal leaves.
  for (let k = 0; k < count; k++) {
    const u = (k * 0.618034 + 0.17) % 1,
      ex = 54 + u * 404,
      ey = 130 + 225 * r() + 50 * (1 - Math.abs(2 * u - 1));
    const bx = 256 + (ex - 256) * 0.42,
      by = ey * 0.25;
    stem(ctx, 256, 10, bx, by, 5, '#66543d');
    stem(ctx, bx, by, ex, ey, 3, '#817452');
    const n = fig ? 9 : 24;
    for (let j = 0; j < n; j++) {
      const t = (j + r()) / n,
        x = bx + (ex - bx) * t,
        y = by + (ey - by) * t;
      const side = j % 2 ? 1 : -1,
        angle = side * (0.22 + r() * 0.99) + (ex - 256) * 0.002;
      // Keep tips inside the card, avoiding straight cropped leaf edges.
      const sx = Math.sin(angle), sy = Math.cos(angle);
      const len = Math.min((fig ? 95 : 61) * (0.56 + 0.73 * r()),
        (sx > 0 ? 503 - x : x - 9) / Math.max(.01, Math.abs(sx)),
        (503 - y) / Math.max(.01, sy));
      const dx = sx * len, dy = sy * len;
      const l = (fig ? 23 : 31) + r() * 16 + 6 * t;
      const h = (fig ? 101 : 83) + r() * 29;
      const col = 'hsl(' + h + ',' + (fig ? 34 : 31) + '%,' + l + '%)';
      leaflet(
        ctx,
        x,
        y,
        dx,
        dy,
        len * (fig ? 0.33 : 0.092),
        side * len * (fig ? 0.04 : 0.17),
        col,
        true,
      );
    }
  }
}
// Mottled bark grain with vertical scars. The same detail map is sampled
// in local cylindrical coordinates on the existing bark and new buttresses.
function grain(ctx) {
  const r = random(894);
  ctx.fillStyle = '#a4937d';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3300; i++) {
    const x = r() * 512,
      y = r() * 512,
      len = 8 + 180 * r(),
      w = 0.6 + r() ** 5 * 24;
    const colour = r() < 0.46 ? 'rgba(249,232,201,.26)' : 'rgba(55,38,28,.26)';
    for (const dy of [-512, 0]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(x, y + dy);
      ctx.bezierCurveTo(x + 4, y + dy + len * 0.24, x + w + 6, y + dy + len * 0.75, x + 5, y + dy + len);
      ctx.bezierCurveTo(x + 4 - w, y + dy + len * 0.64, x - 4, y + dy + len * 0.18, x, y + dy);
      ctx.fill();
    }
  }
  for (let i = 0; i < 13500; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(250,235,180,.22)' : 'rgba(35,26,17,.28)';
    ctx.fillRect(r() * 512, r() * 512, r() * 2, 1 + r() * 5);
  }
}

// One local load contributes to its own tree. Use the same distance
// falloff as Load.at so neighbours' weight and rebound carry through
// the occupied twig. Leaf tips lag behind the wood as it springs back.
function bough(suffix, foliage) {
  const stem='rvStem'+suffix, limb='rvLimb'+suffix;
  return `
    if ((${stem}.z!=0. || ${stem}.w!=0.) && all(equal(ip.xz,${stem}.xy))) {
      vec3 localOffset=position-${limb}.xyz;
      float dist2=dot(localOffset,localOffset);
      float lever=dot(position.xz,${limb}.xz)*${limb}.w;
      float amount=max(1.-smoothstep(.16,.85,dist2),smoothstep(.06,.74,lever))*
        (1.-smoothstep(.24,5.76,dist2));
      transformed.y+=${stem}.z*amount;
      swayWeight=min(swayWeight,smoothstep(.35,2.25,dist2));
      ${foliage ? `
      transformed.y-=amount*${stem}.w*(.012+.057*uv.y);
      transformed.xz+=normal.xz*(amount*${stem}.w*.045*uv.y);` : ''}
    }`;
}

export function prepareCanopy(T, trees, profile, wind, branchMotion) {
  // Height from the contact point to the body, and radius of the
  // unobstructed view. CameraRig enables this only for the two flyers.
  wind.barkView = { value: new T.Vector2() };
  const bark = texture(T, profile.card, grain);
  bark.wrapS = bark.wrapT = T.RepeatWrapping;
  const owned = [bark],
    restore = [];
  // Recover some edge colour lost to transparent texels in the mip chain.
  const imp = trees.imp.material,
    previous = imp.onBeforeCompile,
    impKey = imp.customProgramCacheKey,
    previousTest = imp.alphaTest;
  imp.alphaTest = .32;
  imp.onBeforeCompile = (shader) => {
    previous(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      diffuseColor.rgb*=vec3(.77,1.,.73)/max(.53,diffuseColor.a);`,
    );
  };
  imp.customProgramCacheKey = () => 'ronin-distant';
  imp.needsUpdate = true;
  restore.push(() => {
    imp.onBeforeCompile = previous;
    imp.customProgramCacheKey = impKey;
    imp.alphaTest = previousTest;
    imp.needsUpdate = true;
  });

  // Each mesh pair shares one material across near and middle distance.
  const cards = new Map();
  trees.meshes.forEach(([hi], type) => {
    const leaf = hi.leaves.material,
      trunk = hi.bark.material;
    if (!hi.cap) return;
    // Gums share a card. Instance rotation and crown variation stay independent.
    const shape = SPECIES[type].leaf;
    if (!cards.has(shape)) {
      const card = texture(T, profile.card, (c) => spray(c, shape, random(940 + type)));
      cards.set(shape, card);
      owned.push(card);
    }
    const map = cards.get(shape);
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
        mat.roughness = 0.91;
      }
      mat.onBeforeCompile = (shader) => {
        compile(shader);
        shader.uniforms.rvTime = wind.time;
        shader.uniforms.rvStrength = wind.strength;
        shader.uniforms.rvDirection = wind.direction;
        shader.uniforms.rvContact = wind.contact;
        shader.uniforms.rvLimb = branchMotion.slots[type].grip;
        shader.uniforms.rvStem = branchMotion.slots[type].stem;
        let loads=bough('',foliage), uniforms='uniform vec4 rvLimb, rvStem;';
        branchMotion.residents?.forEach((load,i)=>{
          shader.uniforms['rvLimb'+i]=load.slots[type].grip;
          shader.uniforms['rvStem'+i]=load.slots[type].stem;
          uniforms+=`uniform vec4 rvLimb${i}, rvStem${i};`;
          loads+=bough(i,foliage);
        });
        // Replace the park's local-axis trunk sway, keeping its leaf flutter,
        // crown lighting and camera fade. Transform one wind field into each
        // tree's local axes. The nearest wood stays on the indexed grip sites.
        const travel = profile.simple
          ? 'rvStrength*.64*sin(rvTime*.9-dot(ip.xz,rvDirection)*.13)'
          : 'rvWind(ip.xz+position.xz*.27)';
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\n' + uniforms + '\n' + gust)
          .replace(
            'float hgt =',
            `float heightRatio=clamp((position.y-1.6)*.061,0.,1.);
            vec3 delta=(instanceMatrix*vec4(position,1.)).xyz-rvContact.xyz;
            float d2=dot(delta,delta);
            float swayWeight=smoothstep(.49,6.25,d2);
            ${loads}
            vec2 drift=rvDirection*(${travel})*heightRatio*heightRatio*swayWeight*${foliage ? '.47' : '.24'};
            ${foliage ? `
            float variation=sin(ip.x*.74+ip.z*.5);
            // Every corner of a spray has the same original normal. Use
            // it to vary the silhouette without extra vertex buffers.
            float spraySeed=fract(dot(normal,vec3(8.23,19.61,7.47))+.41*variation);
            if(spraySeed>.5)vMapUv.x=1.-vMapUv.x;
            float tipWeight=1.-uv.y;
            float tips=sin(rvTime*(2.2+spraySeed*1.3)+spraySeed*27.+variation);
            float glint=tips*tipWeight*rvStrength;
            vCrown *= .87+.19*tipWeight+.42*(spraySeed-.5)+.1*variation+.075*glint;
            float patchPhase=dot(position,vec3(2.41,2.85,-1.69));
            float pocket=smoothstep(-.4,.95,sin(patchPhase+variation+.42*glint));
            vCrown*=.8+.48*pocket;
            transformed+=normal*(glint*.057+tipWeight*(spraySeed-.5)*.22);
            transformed.xz*=1.+.052*variation*heightRatio;
            transformed.y+=.105*heightRatio*sin(dot(position.xz,vec2(.9,.77))+variation);
            float brush=1.-smoothstep(0.,1.4+rvContact.w,d2);
            drift+=delta.xz*brush*.34;` : ''}
            transformed.xz+=vec2(dot(instanceMatrix[0].xz,drift),
                                 dot(instanceMatrix[2].xz,drift))/dot(instanceMatrix[0].xz,instanceMatrix[0].xz);
            float hgt = 0. *`,
          );
        if (foliage) {
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <map_fragment>', `
              // A small positive mip bias softens subpixel stems and makes
              // the nearest foliage a little less busy behind the subject.
              diffuseColor*=texture2D(map,vMapUv,.59);
              diffuseColor.rgb*=1./max(.64,diffuseColor.a);
              // Cool the shaded sprays and warm the leaves facing the light.
              diffuseColor.rgb*=mix(vec3(.86,1.,1.32),vec3(1.23,1.,.83),clamp(vCrown-.22,0.,1.));
              if (!gl_FrontFacing) diffuseColor.rgb*=vec3(.94,1.03,.97);`)
            .replace(
              '#include <opaque_fragment>',
              `
              #if NUM_DIR_LIGHTS > 0
                float back=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),2.);
                outgoingLight+=diffuseColor.rgb*vec3(.92,1.,.73)*directionalLights[0].color*(.046+.139*back)*vCrown;
              #endif
              #include <opaque_fragment>`,
            );
        } else {
          // Existing contact position, metres from the focal animal. A
          // short occlusion falloff on bark alone seats the grip on Low
          // as well as on presets with a directional shadow map.
          shader.uniforms.rvBark = { value: bark };
          shader.uniforms.rvBarkView = wind.barkView;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vWood, vGrip;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n vWood=position; vGrip=(instanceMatrix*vec4(position,1.)).xyz-rvContact.xyz;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform sampler2D rvBark; uniform vec2 rvBarkView; uniform vec4 rvContact; varying vec3 vWood, vGrip;')
            .replace(
              '#include <map_fragment>',
              `#include <map_fragment>
            // Only wood in the foreground, between this animal and the
            // lens. Protect the grip and dither the rim in screen space
            // so that a paused view is stable, including in tour replays.
            float woodDist2=dot(vGrip,vGrip);
            if(rvBarkView.y>0. && woodDist2>.0169){
              vec3 body=vec3(0.,rvBarkView.x,0.);
              vec3 axis=cameraPosition-rvContact.xyz-body;
              vec3 offset=vGrip-body;
              float d2=max(.0001,dot(axis,axis));
              float t=dot(offset,axis)/d2;
              if(t>0. && t<1.){
                // Taper to the lens. A cylinder would cut the whole
                // screen out of a branch close to the camera.
                float radius=rvBarkView.y*(1.-t);
                vec3 delta=mat3(viewMatrix)*(offset-axis*t);
                if(rvBarkView.x<-.1) delta.x*=1.65;
                float edge=1.-smoothstep(radius*.7,radius*1.25,length(delta));
                // Keep the perch below the toes (or above the claws)
                // intact even if the camera looks down the bough.
                if(abs(rvBarkView.x)>.14 && rvBarkView.y<.3){
                  float above=rvBarkView.x+delta.y/(1.-t);
                  edge*=smoothstep(-.01,.06,sign(rvBarkView.x)*above);
                }
                float fade=edge*smoothstep(.0169,.0529,woodDist2)*smoothstep(.065,.21,t*sqrt(d2));
                float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
                if(noise<fade) discard;
              }
            }
            float grip=max(0.,1.-woodDist2*62.);
            diffuseColor.rgb*=1.-.41*grip*grip;
            vec2 bUV=vec2(atan(vWood.x,vWood.z)*.63662,vWood.y*.48);
            vec3 grain=texture2D(rvBark,bUV).rgb;
            vec3 scars=${profile.simple ? 'grain' : 'texture2D(rvBark,bUV*vec2(1.8,3.)+vec2(.27,.11)).rgb'};
            float base=1.-smoothstep(.05,2.4,vWood.y);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.46,.39)+grain*vec3(1.84,1.95,2.12),.64+.36*base);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.395,.31),base);
            float moss=base*smoothstep(.32,.58,grain.g+scars.r*.52);
            diffuseColor.rgb=mix(diffuseColor.rgb*(.72+scars.r*.84),vec3(.086,.11,.038),moss*.72);
            `,
            )
            .replace(
              '#include <roughnessmap_fragment>',
              '#include <roughnessmap_fragment>\n roughnessFactor=clamp(.97-.25*grain.r,.73,1.);',
            );
        }
      };
      mat.customProgramCacheKey = () => 'ronin-tree-flex-' + foliage + '-' + profile.wind;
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
