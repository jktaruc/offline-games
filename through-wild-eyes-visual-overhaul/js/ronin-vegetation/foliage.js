import { random, SPECIES } from './field.js?v=2c8fe7f5c1';
import { gust } from './grass.js?v=2c8fe7f5c1';
import { cockatooUV } from '../cockatoo-uv.js?v=2c8fe7f5c1';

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
    const n = Math.round(5 + Math.hypot(dx, dy) * .052);
    const warmth = r(), openness = .39 + r() * .55;
    let px = x, py = y;
    for (let i = 0; i < n; i++) {
      const t = (i + .25 + .75 * r()) / n;
      const u = x + dx * t + bend * t * (1 - t) * 4, v = y + dy * t;
      stem(ctx, px, py, u, v, 2.7 - 1.5 * t, age > .65 ? '#978151' : '#79754c');
      px = u; py = v;
      const side = i % 2 === 0 ? 1 : -1;
      const angle = (dx + 4 * bend * (1 - 2 * t)) * .0026 +
        side * (.14 + r() * openness) * (1.2 - .45 * t);
      const sx = Math.sin(angle), sy = Math.cos(angle);
      const len = Math.min(43 + 51 * r() - 9 * t,
        (sx > 0 ? 498 - u : u - 14) / Math.max(.01, Math.abs(sx)),
        (501 - v) / Math.max(.01, sy));
      if (len < 18) continue;
      const width = .056 + .104 * r();
      const curl = .043 + .17 * r();
      const flush = t > .73 && age > .58;
      // A few bronze tips among silvery new growth and blue-green older leaves.
      const hue = (flush ? (warmth < .28 ? 26 : 66) : 88) + warmth * 40 + r() * 18;
      const light = 23 + age * 13 + r() * 14 + 7 * t + (flush ? 9 : 0);
      const col = 'hsl(' + hue + ',' + (12 + r() * 14) + '%,' + light + '%)';
      leaflet(ctx, u, v, sx * len, sy * len, width * len,
        len * curl * (r() < .17 ? -side : side), col, true);
    }
  };
  // Offset the fans to leave openings between the boughs. Draw the
  // farther leaves first so the shaded and sunlit sprays interleave.
  for (const [endX, endY, count] of [[123,221,6],[380,167,6],[240,311,8],[316,260,5]]) {
    const sweep = endX < 256 ? -1 : 1;
    const arc = sweep * (12 + r() * 60);
    let x = 256, y = 4;
    for (let i = 0; i < count; i++) {
      const t = (i + .6 + .4 * r()) / count;
      const u = 256 + (endX - 256) * t + arc * t * (1 - t) * 4, v = 4 + endY * t;
      stem(ctx, x, y, u, v, 4.7 - 2.9 * t, '#726044');
      x = u; y = v;
      const flank = i % 2 ? -1 : 1;
      const toX = Math.min(467, Math.max(45, x + flank * (29 + 78 * r()) + sweep * 37));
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
  // Peeling ribbons expose a paler, smooth layer with a shadow on the
  // lifted side. Carry the outline through the wrap seam at the base.
  for (let i = 0; i < 43; i++) {
    const x = 26 + r()*460, y = r()*512, w = 3 + 10*r(), h = 48 + r()*196;
    const curl = 26*r()-13;
    for (const v of [y-512,y]) {
      ctx.beginPath();
      ctx.moveTo(x,v);
      ctx.bezierCurveTo(x+w,v+.15*h,x+curl-w*.23,v+.5*h,x+curl,v+h);
      ctx.bezierCurveTo(x+curl-w*1.25,v+.6*h,x-w*.84,v+.2*h,x,v);
      ctx.fillStyle = i%3 ? 'rgba(255,234,192,.39)' : 'rgba(97,52,32,.46)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(69,46,32,.43)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  for (let i = 0; i < 13500; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(250,235,180,.22)' : 'rgba(35,26,17,.28)';
    ctx.fillRect(r() * 512, r() * 512, r() * 2, 1 + r() * 5);
  }
}

// Refit each of the original four-corner gum sprays to the nearest twig.
// The attachment is the top centre of the painted fork. Keep the free ends
// spread through the crown and twist them to catch light from either side.
// Work once per template, without changing the shared GLB or the number of
// vertices, triangles, materials or draws per tree.
export function fitGumSprays(T, leaves, bark) {
  const wood=bark?.attributes.position, uv=leaves?.attributes.uv, indices=leaves?.index;
  if (!wood || !uv || !indices || !leaves.attributes.normal || indices.count%6) return;
  const tree=new Map(), size=1.8;
  const cell=x=>Math.floor(x/size);
  const key=(x,y,z)=>x+128*(y+128*z);
  for (let i=0;i<wood.count;i++) {
    const p=new T.Vector3().fromBufferAttribute(wood,i);
    const k=key(cell(p.x),cell(p.y),cell(p.z));
    if (!tree.has(k)) tree.set(k,[]);
    tree.get(k).push(p);
  }
  const out=leaves.clone(), {position,normal}=out.attributes;
  const corners=new Int32Array(4), a=new T.Vector3(), b=new T.Vector3(), top=new T.Vector3();
  const shift=new T.Vector3(), face=new T.Vector3(), across=new T.Vector3();
  const origin=new T.Vector3(), axis=new T.Vector3(), target=new T.Vector3();
  const bend=new T.Quaternion();
  const r=random(8291);
  for (let i=0;i<indices.count;i+=6) {
    // The packed GLBs do not guarantee contiguous or ordered vertices.
    corners.fill(-1);
    for (let j=i;j<i+6;j++) {
      const k=indices.getX(j);
      corners[(uv.getY(k)>.5?2:0)+(uv.getX(k)>.5?1:0)]=k;
    }
    if (corners.includes(-1)) return;
    a.fromBufferAttribute(position,corners[2]);
    b.fromBufferAttribute(position,corners[3]);
    top.lerpVectors(a,b,.5);
    across.subVectors(b,a);
    face.fromBufferAttribute(normal,corners[2]);
    const x=cell(top.x),y=cell(top.y),z=cell(top.z);
    let best=size*size;
    shift.set(0,0,0);
    for (let u=x-1;u<=x+1;u++) for (let v=y-1;v<=y+1;v++) for (let w=z-1;w<=z+1;w++) {
      const bin=tree.get(key(u,v,w));
      if (!bin) continue;
      for (const p of bin) {
        const d2=top.distanceToSquared(p);
        if (d2<best) {best=d2;shift.subVectors(p,top);}
      }
    }
    // One twig can carry several almost vertical planes, all the same
    // length. Fan some out into the sun and let the others hang below.
    // Keep their original bearing and give nearby twigs a common lean.
    a.fromBufferAttribute(position,corners[0]);
    b.fromBufferAttribute(position,corners[1]);
    axis.lerpVectors(a,b,.5).sub(top).normalize();
    const span=across.length();
    const lean=Math.sin(top.x*1.7+top.z*.8+top.y)*.16;
    const pitch=T.MathUtils.clamp(.54+.44*axis.y+lean-1.35*r(),-.986,.55);
    const heading=axis.y<-.999 ? face : axis;
    const bearing=Math.atan2(heading.z,heading.x)+.83*(r()-.5);
    const reach=Math.sqrt(1-pitch*pitch);
    target.set(reach*Math.cos(bearing),pitch,reach*Math.sin(bearing));
    bend.setFromUnitVectors(axis,target);
    across.applyQuaternion(bend);
    face.applyQuaternion(bend).normalize();
    top.add(shift);
    origin.copy(top).addScaledVector(target,span*(.61+.48*r()));
    const twist=(r()<.5?-1:1)*(.14+.15*r())*span;
    const shoulder=.31+.16*r(), tips=.36+.19*r();
    for (let j=0;j<4;j++) {
      const k=corners[j], side=j%2?1:-1;
      if (j>=2) a.copy(top).addScaledVector(across,side*shoulder);
      else a.copy(origin).addScaledVector(across,side*tips).addScaledVector(face,side*twist);
      position.setXYZ(k,a.x,a.y,a.z);
      normal.setXYZ(k,face.x,face.y,face.z);
    }
  }
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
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
      transformed.y-=amount*${stem}.w*(.069-.057*uv.y);
      transformed.xz+=normal.xz*(amount*${stem}.w*.045*(1.-uv.y));` : ''}
    }`;
}

export function prepareCanopy(T, trees, profile, wind, branchMotion) {
  // Height from the contact point to the body, and radius of the
  // unobstructed view. CameraRig enables this only for the two flyers.
  wind.barkView = { value: new T.Vector2() };
  wind.pairView = { value: new T.Vector4(0,0,0,0) };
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
    // Distant trees share one view per species. Mirror the profile around
    // the trunk, but light the sunward edge in world space as the lens turns.
    shader.uniforms.rvSun = wind.sun;
    shader.uniforms.rvUV = cockatooUV;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rvSun; uniform float rvUV; varying vec3 vGrove;')
      .replace('vec3 wp = ctr + rt * position.x * scl.x', `
        float flush=fract(dot(ctr.xz,vec2(.1743,.3817)));
        float side=flush<.5?-1.:1.;
        float warmth=fract(7.59*flush);
        float edge=dot(rt,rvSun)*side*position.x*smoothstep(-.06,.14,rvSun.y);
        vGrove=mix(vec3(.55,.77,.76),vec3(.88,1.08,.62),warmth)
                *(.48+.77*uv.y+.54*edge);
        // Keep the distant crowns cool as the individual sprays drop out.
        vGrove*=mix(vec3(1.),vec3(.72,.97,1.45),rvUV*uv.y);
        vec3 wp = ctr + rt * position.x * scl.x * side * (.91+.18*flush)`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGrove;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor.rgb*=vGrove/max(.53,diffuseColor.a);`,
      );
  };
  imp.customProgramCacheKey = () => 'ronin-distant-uv';
  imp.needsUpdate = true;
  restore.push(() => {
    imp.onBeforeCompile = previous;
    imp.customProgramCacheKey = impKey;
    imp.alphaTest = previousTest;
    imp.needsUpdate = true;
  });

  // Each mesh pair shares one material across near and middle distance.
  const cards = new Map();
  trees.meshes.forEach((levels, type) => {
    const [hi]=levels;
    const leaf = hi.leaves.material,
      trunk = hi.bark.material;
    if (!hi.cap) return;
    // Gums share a card. Instance rotation and crown variation stay independent.
    const shape = SPECIES[type].leaf;
    if (shape==='sickle') for (const {leaves,bark} of levels) {
      // Low starts directly on the reduced template.
      if (profile.simple && levels.length>1 && leaves===hi.leaves) continue;
      const original=leaves.geometry;
      const fitted=fitGumSprays(T,original,bark.geometry);
      if (fitted) {
        leaves.geometry=fitted;
        restore.push(()=>{leaves.geometry=original;fitted.dispose();});
      }
    }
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
        // From 24 to 42 metres blend from local gusts and leaf flutter
        // to a whole crown swaying together. The distance is per tree,
        // so adjacent vertices take the same branch on the GPU.
        const travel = profile.simple
          ? 'rvStrength*.64*sin(rvTime*.9-dot(ip.xz,rvDirection)*.13)'
          : 'rvWind(ip.xz+position.xz*.27)';
        shader.vertexShader = shader.vertexShader
          .replace(/transformed \+= normal \* sin\(wTime[^;]+;/, '')
          .replace('#include <common>', '#include <common>\n' + uniforms + '\n' + gust)
          .replace(
            'float hgt =',
            `float heightRatio=clamp((position.y-1.6)*.061,0.,1.);
            vec2 range=ip.xz-cameraPosition.xz;
            float detail=1.-smoothstep(576.,1764.,dot(range,range));
            float breeze=rvStrength*.34*sin(dot(ip.xz,rvDirection)*.34-1.43*rvTime);
            vec2 brush=vec2(0.);
            float glint=0.;
            ${foliage ? `
            float variation=sin(ip.x*.74+ip.z*.5);
            // Every corner of a spray has the same original normal. Use
            // it to vary the silhouette without extra vertex buffers.
            float spraySeed=fract(dot(normal,vec3(8.23,19.61,7.47))+.41*variation);
            vFlush=detail*smoothstep(.35,.89,spraySeed);
            if(spraySeed>.5)vMapUv.x=1.-vMapUv.x;
            float tipWeight=1.-uv.y;` : ''}
            if(detail>0.){
              vec3 delta=(instanceMatrix*vec4(position,1.)).xyz-rvContact.xyz;
              float d2=dot(delta,delta);
              float swayWeight=smoothstep(.49,6.25,d2);
              ${loads}
              breeze=mix(breeze,(${travel})*swayWeight,detail);
              ${foliage ? `
              float tips=sin(rvTime*(2.2+spraySeed*1.3)+spraySeed*27.+variation);
              glint=tips*tipWeight*rvStrength*detail;
              brush=delta.xz*(1.-smoothstep(0.,1.4+rvContact.w,d2))*.34;
              transformed.y+=.109*tipWeight*heightRatio*detail*sin(dot(position.xz,vec2(.9,.77))+variation);` : ''}
            }
            vec2 drift=brush+rvDirection*breeze*heightRatio*heightRatio*${foliage ? '(.24+.23*(1.-uv.y))' : '.24'};
            ${foliage ? `
            vCrown *= .87+.19*tipWeight+.42*(spraySeed-.5)+.1*variation+.075*glint;
            float patchPhase=dot(position,vec3(2.41,2.85,-1.69));
            float pocket=smoothstep(-.4,.95,sin(patchPhase+variation+.42*glint));
            vCrown*=.8+.48*pocket;
            transformed+=normal*(glint*.086+tipWeight*(spraySeed-.5)*.22);
            transformed.xz*=1.+.034*variation*heightRatio*tipWeight;` : ''}
            transformed.xz+=vec2(dot(instanceMatrix[0].xz,drift),
                                 dot(instanceMatrix[2].xz,drift))/dot(instanceMatrix[0].xz,instanceMatrix[0].xz);
            float hgt = 0. *`,
          );
        if (foliage) {
          shader.uniforms.rvUV = cockatooUV;
          // Keep the original normal for a single stable per-spray wind
          // seed, but light the two sides around the bend independently.
          shader.vertexShader=shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vFlush;')
            .replace('#include <beginnormal_vertex>',
              `#include <beginnormal_vertex>
              objectNormal=normalize(objectNormal+vec3((uv.x-.5)*.56,uv.y*.57-.18,(uv.y-.5)*.31));`);
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float rvUV; varying float vFlush;')
            .replace('#include <map_fragment>', `
              // A small positive mip bias softens subpixel stems and makes
              // the nearest foliage a little less busy behind the subject.
              vec4 spray=texture2D(map,vMapUv,mix(.08,.56,smoothstep(2.,11.,vViewPosition.z)));
              diffuseColor*=spray;
              diffuseColor.rgb*=1./max(.64,diffuseColor.a);
              // Cool the shaded sprays and warm the leaves facing the light.
              diffuseColor.rgb*=mix(vec3(.86,1.,1.32),vec3(1.23,1.,.83),clamp(vCrown-.22,0.,1.));
              if (!gl_FrontFacing) diffuseColor.rgb*=vec3(.94,1.03,.97);`)
            // The camera's foliage cutout uses the original green channel.
            // Apply colour only after that test to preserve the silhouette.
            .replace('#include <lights_physical_fragment>', `
              if (rvUV>0.) {
                // False colour follows each painted leaf, even as it turns in
                // the wind. The pale fold and midrib distinguish a few violet
                // sprays from the cooler green faces. Keep woody stems brown.
                float leafMask=smoothstep(-.05,.05,spray.g-spray.r);
                float ridge=smoothstep(.13,.42,spray.g)*(.35+.65*smoothstep(-.165,.025,spray.r-.78*spray.g));
                vec3 cool=vec3(.46,1.02,.88)*diffuseColor.rgb;
                cool.b+=.62*diffuseColor.g;
                vec3 violet=vec3(.95,.57,1.85)*diffuseColor.g;
                diffuseColor.rgb=mix(diffuseColor.rgb,mix(cool,violet,vFlush*ridge),rvUV*leafMask);
              }
              #include <lights_physical_fragment>`)
            .replace(
              '#include <opaque_fragment>',
              `
              #if NUM_DIR_LIGHTS > 0
                float back=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),2.);
                outgoingLight+=diffuseColor.rgb*vec3(.95,1.,.82)*directionalLights[0].color*(.04+.119*back)*vCrown;
              #endif
              #include <opaque_fragment>`,
            );
        } else {
          // Existing contact position, metres from the focal animal. A
          // short occlusion falloff on bark alone seats the grip on Low
          // as well as on presets with a directional shadow map.
          shader.uniforms.rvBark = { value: bark };
          shader.uniforms.rvBarkView = wind.barkView;
          shader.uniforms.rvPair = wind.pairView;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vWood, vGrip;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n vWood=position; vGrip=(instanceMatrix*vec4(position,1.)).xyz-rvContact.xyz;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform sampler2D rvBark; uniform vec2 rvBarkView; uniform vec4 rvContact, rvPair; varying vec3 vWood, vGrip;')
            .replace(
              '#include <map_fragment>',
              `#include <map_fragment>
            // Only wood in the foreground, between this animal and the
            // lens. Protect the grip and dither the rim in screen space
            // so that a paused view is stable, including in tour replays.
            float woodDist2=dot(vGrip,vGrip);
            bool paired=rvPair.w>0.;
            if(rvBarkView.y>0. && (paired || woodDist2>.0169)){
              vec3 body=vec3(0.,rvBarkView.x,0.);
              if(paired) body+=rvPair.xyz;
              vec3 axis=cameraPosition-rvContact.xyz-body;
              vec3 offset=vGrip-body;
              float d2=max(.0001,dot(axis,axis));
              float t=dot(offset,axis)/d2;
              if(t>0. && t<1.){
                // Taper to the lens. A cylinder would cut the whole
                // screen out of a branch close to the camera.
                float radius=rvBarkView.y*(1.-t);
                vec3 delta=mat3(viewMatrix)*(offset-axis*t);
                if(paired) delta.x*=.31/(.31+rvPair.w);
                else if(rvBarkView.x<-.1) delta.x*=1.65;
                float edge=1.-smoothstep(radius*.7,radius*1.25,length(delta));
                // Keep the perch below the toes (or above the claws)
                // intact even if the camera looks down the bough.
                if(abs(rvBarkView.x)>.14 && rvBarkView.y<.3){
                  float above=rvBarkView.x+delta.y/(1.-t);
                  edge*=smoothstep(-.01,.06,sign(rvBarkView.x)*above);
                }
                float fade=edge*smoothstep(.0169,.0529,woodDist2)*smoothstep(.065,.21,t*sqrt(d2));
                if(paired) {
                  // A twig can run just in front of the offered nut, well
                  // inside the ordinary 23 cm grip protection. Retain the
                  // actual wood immediately around each foot instead.
                  vec3 other=vGrip-2.*rvPair.xyz;
                  float foot=min(woodDist2,dot(other,other));
                  fade=edge*smoothstep(.0025,.01,foot)*smoothstep(.024,.085,t*sqrt(d2));
                }
                float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
                if(noise<fade) discard;
              }
            }
            float grip=max(0.,1.-woodDist2*62.);
            diffuseColor.rgb*=1.-.41*grip*grip;
            vec2 bUV=vec2(atan(vWood.x,vWood.z)*.63662,vWood.y*.48);
            vec3 grain=texture2D(rvBark,bUV).rgb;
            // The thin, nearly horizontal perches have little height
            // variation. Follow the authored limb UVs around each twig.
            vec2 strip=bUV*vec2(1.8,3.);
            #ifdef USE_MAP
              strip=vMapUv*vec2(1.,2.23);
            #endif
            vec3 scars=${profile.simple ? 'grain' : 'texture2D(rvBark,strip+vec2(.27,.11)).rgb'};
            float base=1.-smoothstep(.05,2.4,vWood.y);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.48,.46,.39)+grain*vec3(1.84,1.95,2.12),.64+.36*base);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.395,.31),base);
            float moss=base*smoothstep(.32,.58,grain.g+scars.r*.52);
            diffuseColor.rgb=mix(diffuseColor.rgb*(.72+scars.r*.84),vec3(.086,.11,.038),moss*.72);
            diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,.94,.8),smoothstep(.12,.53,grain.r)*(.93-.64*base));
            `,
            )
            .replace(
              '#include <roughnessmap_fragment>',
              '#include <roughnessmap_fragment>\n roughnessFactor=clamp(.97-.25*grain.r,.73,1.);',
            );
        }
      };
      mat.customProgramCacheKey = () => 'ronin-tree-flex-' + (foliage ? 'leaves-uv' : 'bark') + '-' + profile.wind;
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
