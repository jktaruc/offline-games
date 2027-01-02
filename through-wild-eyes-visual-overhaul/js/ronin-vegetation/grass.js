import { SIZE, tile, random, clamp, sampleSite } from './field.js?v=2c8fe7f5c1';
import { cockatooUV } from '../cockatoo-uv.js?v=2c8fe7f5c1';

// Shared travelling gust. World position gives coherent gusts, local offsets
// keep adjacent blade tips and branchlets from moving in lockstep.
export const gust = `
uniform float rvTime, rvStrength;
uniform vec2 rvDirection;
uniform vec4 rvContact;
float rvWind(vec2 p){
  float phase=dot(p,rvDirection)*.34;
  float front=sin(phase*.33-rvTime*.74)+.26*sin(dot(p,vec2(.51,-.24))-.42*rvTime);
  return rvStrength*(.28*sin(phase-1.43*rvTime)+.13*sin(phase*1.63-2.1*rvTime)+.72*smoothstep(.86,1.24,front));
}`;

export function addMotion(mat, wind, profile, scale, turf=false) {
  const presses=turf && wind.presses;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.rvUV = cockatooUV;
    shader.uniforms.rvTime = wind.time;
    shader.uniforms.rvDirection = wind.direction;
    shader.uniforms.rvContact = presses ? wind.turfContact : wind.contact;
    if(presses)shader.uniforms.rvPresses=presses;
    shader.uniforms.rvStrength = wind.strength;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float rvUV;\n' + gust + (presses ? 'uniform vec4 rvPresses[3];\n' : ''))
      .replace('#include <color_vertex>', `#include <color_vertex>
        // Cool the blades and fern tips before lighting. Retain each tuft's
        // shade and dry edges so the edible gold seeds stand out against it.
        #ifdef USE_INSTANCING_COLOR
          vec3 turf=vColor.rgb*vec3(.48,.90,.95);
          turf.b+=.49*vColor.g;
          vColor.rgb=mix(vColor.rgb,turf,rvUV*(.54+.46*uv.y));
        #endif`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 base=instanceMatrix[3].xyz;
        // Thin the nearest foliage at low eye heights.
        transformed*=smoothstep(.19,.87,distance(cameraPosition,base));
        float t=uv.y;
        float wave=rvWind(base.xz);
        float leaf=sin(rvTime*3.7+dot(base.xz,vec2(2.3,1.4))+position.x*3.8+position.z*4.);
        vec2 displacement=wave*rvDirection+.105*rvStrength*leaf*vec2(.38,.92);
        vec3 away=base-rvContact.xyz;
        float r2=rvContact.w*rvContact.w;
        float touch=rvContact.w>0. ? 1.-smoothstep(.015,r2+.016,dot(away,away)) : 0.;
        // Push the tips aside, leaving the roots and collision surface fixed.
        vec2 bend=away.xz*inversesqrt(.0025+dot(away.xz,away.xz))*touch;
        transformed.y*=1.-.36*t*t*touch;
        displacement=displacement*${(scale * profile.wind).toFixed(3)}+.86*bend;
        ${presses ? `
        // Compare actual blade positions, not the centre of a wide tuft.
        // Only the strongest footprint bends each shoot, even in a pair.
        if(rvPresses[0].w+rvPresses[1].w+rvPresses[2].w>0.){
          vec3 blade=(instanceMatrix*vec4(position,1.)).xyz;
          float pressure=0.;
          vec2 push=vec2(0.);
          for(int i=0;i<3;i++){
            vec4 mark=rvPresses[i];
            if(mark.w<=0.)continue;
            vec3 diff=vec3(blade.x,base.y,blade.z)-mark.xyz;
            float depth=mark.w*(1.-smoothstep(.003,.069,dot(diff,diff)));
            if(depth>pressure){pressure=depth;push=diff.xz;}
          }
          if(pressure>0.){
            transformed.y*=1.-.84*pressure*t;
            displacement=mix(displacement,push*inversesqrt(.001+dot(push,push))*.79,pressure);
          }
        }` : ''}
        // Rotate the wind into local coordinates without affecting the base.
        transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),displacement),
                             dot(normalize(instanceMatrix[2].xz),displacement))*t*t;
      `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `#include <aomap_fragment>
      #if NUM_DIR_LIGHTS > 0
        float wrap=pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.),3.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*(.018+.078*wrap);
      #endif
    `,
    );
  };
  mat.customProgramCacheKey = () => 'ronin-blades-uv-' + profile.wind + '-' + scale + (presses ? '-turf' : '');
}

function blades(T, kind, n, segments, low = false) {
  const geo = new T.BufferGeometry(),
    pts = [],
    colors = [],
    uv = [],
    idx = [];
  // Alternate tall, twisting shoots with shorter pairs rooted at the
  // edges of a clump. Short blades need only two spans, so even with more
  // shoots the near mesh stays inside the previous vertex budget.
  const r = random(29391 + n);
  const meadow = kind === 'tussock' && segments === 3;
  for (let b = 0; b < n; b++) {
    const a = 2.39996 * b + r() * 0.8,
      s = Math.sin(a),
      c = Math.cos(a);
    const short = meadow && b % 4 !== 0;
    const steps = short ? 2 : segments;
    // Keep one of the existing long grass blades as a fine silver seed
    // stalk. The heavier copper heads of the rushes grow in groups.
    const plume = meadow && b===0;
    const head = plume || (kind==='sedge' && b%4===0);
    const len = head ? 1.19+.43*r() : short ? .32+.54*r() : .75+.52*r();
    const arc = head ? .04+.075*r() : kind === 'sedge' ? .16 + .47*r() : (short ? .39 : .21) + .56*r();
    const width = (kind === 'sedge' || low ? .037 : .03) * (.74 + .65*r()) *
      (segments === 2 ? 1.58 : 1);
    const spread = r() * (short ? .65 : kind === 'blade' ? .35 : .21);
    const hue = .64 + .48*r();
    const lean = (r()-.5)*.44;
    for (let i = 0; i <= steps; i++) {
      const t = head ? [0,.71,.86,1][i] : i / steps;
      const w = head ? width * [.32,.27,1.1,.01][i] * (plume ? .68 : 1) : width * (1-t*t*t);
      const x = spread + arc*t*t;
      const y = len*t*(1 - (.18 + .28*arc)*t*t);
      const twist = lean*t;
      const tone = .21 + 1.26*t;
      const j = pts.length / 3;
      for (const side of [-1, 1]) {
        const z = twist + side*w;
        pts.push(x*c - s*z, y + side*w*twist*2, x*s + c*z);
        const f = tone*hue*(1 + side*.23);
        if (plume && i>=2) colors.push(1.48*f,1.04*f,1.85*f);
        else if (head && i>=2) colors.push(1.83*f,.64*f,.65*f);
        else colors.push(f*(.72+t*.38), f, f*(.61+.23*t));
        uv.push((side + 1)/2, t);
      }
      if (i) {
        idx.push(j - 2, j - 1, j);
        if (i !== steps) idx.push(j, j - 1, j + 1);
      }
    }
  }
  for (const [name, data, k] of [
    ['position', pts, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, k));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function grassLayers(T, profile, wind) {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 1 });
  addMotion(m, wind, profile, 0.27, true);
  const count = Math.ceil(profile.radius ** 2 * profile.density * 2.6);
  const low = profile.simple;
  return {
    blade: [blades(T, 'blade', 1, 3), m, count],
    tussock: [blades(T, 'tussock', low ? 6 : 12, 3, low), m, Math.ceil(profile.near ** 2 * profile.density * 3)],
    sedge: [blades(T, 'sedge', low ? 4 : 9, 3), m, Math.ceil(count * 0.27)],
    distant: [blades(T, 'tussock', 3, 2), m, count],
  };
}
const colours = {
  tussock: 0x8fa550,
  sedge: 0x809853,
  blade: 0x9b9c59,
  dry: 0xc2aa6d,
  fern: 0xffffff,
  shrub: 0xe8efcf,
  stick: 0x64442f,
  stone: 0x948877,
  litter: 0xf4dabb,
};
// Short shoots in the foraging patch use the existing tuft batch. Generate
// them when a feeding destination is chosen, before the birds touch down,
// and keep the same roots through lift-off and recovery.
function feedingPatch(field, targets, low) {
  const shoots=[];
  for(const target of targets || []) {
    if(target.state!=='ground')continue;
    const p=target.pos;
    const r=random(Math.floor(p.x*2039+p.z*1009));
    const n=low?16:26;
    for(let i=0;i<n;i++) {
      const angle=i*2.39996+r()*.44;
      const radius=.057+.35*Math.sqrt(i/n);
      const site=sampleSite(field,p.x+radius*Math.sin(angle),p.z+radius*Math.cos(angle));
      if(!site || site.bank || Math.abs(site.y-p.y)>.15)continue;
      const h=.072+.052*r(), w=.062+.055*r();
      shoots.push({...site,layer:'tussock',h,w,rot:angle,lod:.47+.5*r()});
    }
  }
  return shoots;
}

export function scatter(T, { scene, field, profile, layers, detail, wind }) {
  const group = new T.Group(),
    batches = {},
    tiles = new Map(),
    stats = {};
  group.name = 'Ronin vegetation';
  scene.add(group);
  if (detail) group.add(detail.mesh);
  const frustum = new T.Frustum(),
    projection = new T.Matrix4(),
    bounds = new T.Sphere();
  const matrix = new T.Matrix4(),
    up = new T.Vector3(0, 1, 0),
    q = new T.Quaternion(),
    p = new T.Vector3(),
    s = new T.Vector3(),
    colour = new T.Color();
  const normal = new T.Vector3(),
    tilt = new T.Quaternion();
  for (const [key, [geo, mat, n]] of Object.entries(layers)) {
    const m = new T.InstancedMesh(geo, mat, n);
    m.name = 'ground-' + key;
    m.count = 0;
    m.receiveShadow = profile.wind >= 0.6;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0, colour);
    group.add(m);
    batches[key] = m;
  }
  function put(a, d, weight) {
    const tuft = a.layer === 'tussock' || a.layer === 'sedge';
    const layer = tuft && d > profile.near * (0.8 + 0.4 * a.lod) ? 'distant' : a.layer;
    const m = batches[layer];
    if (!m || m.count >= m.instanceMatrix.count) return;
    const debris = layer === 'litter' || layer === 'stick' || layer === 'stone';
    const i = m.count++;
    q.setFromAxisAngle(up, a.rot);
    if (debris) {
      const e = 0.09;
      normal
        .set(
          field.height(a.x - e, a.z) - field.height(a.x + e, a.z),
          2 * e,
          field.height(a.x, a.z - e) - field.height(a.x, a.z + e),
        )
        .normalize();
      q.premultiply(tilt.setFromUnitVectors(up, normal));
    }
    const foot = debris ? (layer === 'litter' ? 0.009 : 0.004) : -0.014;
    const w = a.w * weight;
    p.set(a.x, a.y + foot, a.z);
    // Low-growing turf opens a view of the foraging birds. Keep the
    // tall river rushes at full height. LOD changes retain the same scale.
    const turf = a.layer === 'tussock';
    const height = a.h * weight * (turf ? .48 + .41*a.lod : 1);
    matrix.compose(p, q, s.set(w, height, turf ? w*(.64+.51*a.lod) : w));
    m.setMatrixAt(i, matrix);
    colour
      .setHex(colours[a.dry && !debris ? 'dry' : a.layer])
      .multiplyScalar((0.81 + 0.34 * a.lod) * (1 - 0.28 * a.shade));
    if (turf || a.layer==='blade') {
      // Drier, open patches change tone across neighbouring plants, not
      // only with distance. Preserve the same colour through LOD changes.
      const growth=a.cover ?? .5;
      colour.r *= 1.05+.22*a.lod-.36*growth;
      colour.g *= .86+.13*growth;
      colour.b *= 1+.37*a.shade+.17*growth;
    } else if (a.layer==='sedge') {
      colour.r *= 1.12-.54*a.cover;
      colour.b *= 1.07+.61*a.cover;
    } else if (a.layer==='litter') {
      // Coppiced leaves bleach on dry edges and darken under the canopy.
      colour.r *= a.dry ? 1.13 : .83;
      colour.g *= .65+.41*a.cover;
      colour.b *= .8+.58*a.shade;
    }
    m.setColorAt(i, colour);
  }
  const last = new T.Vector3(1e6, 0, 0),
    dir = new T.Quaternion();
  let previous = -1, lastFov, lastAspect, lawn, shoots=[];
  function update(camera, visible = true, scale = 1, force = false) {
    const pos = camera.position;
    group.visible = visible;
    if (!group.visible) {
      stats.visible = false;
      return;
    }
    stats.visible = true;
    scale = Math.max(0.6, Math.min(1, scale));
    if(lawn!==wind?.lawn) {
      lawn=wind?.lawn;
      shoots=feedingPatch(field,lawn,profile.simple);
      force=true;
    }
    if (
      !force &&
      lastAspect === camera.aspect && Math.abs(lastFov - camera.fov) < 2 &&
      Math.abs(previous - scale) < 0.04 &&
      last.distanceToSquared(pos) < 0.36 &&
      Math.abs(dir.dot(camera.quaternion)) > 0.996
    )
      return;
    const start = performance.now();
    last.copy(pos);
    dir.copy(camera.quaternion);
    previous = scale;
    lastFov = camera.fov;
    lastAspect = camera.aspect;
    const radius = profile.radius * scale,
      ri = Math.ceil(radius / SIZE),
      cx = Math.floor(pos.x / SIZE),
      cz = Math.floor(pos.z / SIZE);
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    for (const [key, chunk] of tiles)
      if (Math.abs(chunk.i - cx) > ri || Math.abs(chunk.j - cz) > ri) tiles.delete(key);
    for (const m of Object.values(batches)) m.count = 0;
    // Reserve a few nearby instances inside the existing grass budget.
    for(const shoot of shoots) {
      const d=Math.hypot(shoot.x-pos.x,shoot.z-pos.z);
      if(d<6)put(shoot,d,clamp((6-d)*.5));
    }
    const chunks = [];
    for (let i = cx - ri; i <= cx + ri; i++)
      for (let j = cz - ri; j <= cz + ri; j++) {
        const x = (i + 0.5) * SIZE,
          z = (j + 0.5) * SIZE,
          key = i + ',' + j;
        const d = Math.hypot(x - pos.x, z - pos.z);
        if (d > radius + SIZE * 0.72) continue;
        const y = field.height(x, z);
        if (!Number.isFinite(y)) continue;
        bounds.center.set(x, y + 0.45, z);
        bounds.radius = SIZE * 1.12;
        if (!frustum.intersectsSphere(bounds)) continue;
        let c = tiles.get(key);
        if (!c) {
          c = { i, j, items: tile(field, profile, i, j) };
          tiles.set(key, c);
        }
        c.d = d;
        chunks.push(c);
      }
    // Prioritise close patches on dense banks if a batch reaches its cap.
    chunks.sort((a, b) => a.d - b.d);
    for (const chunk of chunks)
      for (const item of chunk.items) {
        const d = Math.hypot(item.x - pos.x, item.z - pos.z);
        const end = radius * (0.61 + 0.39 * item.lod);
        if (d >= end) continue;
        // A five-metre tile can straddle the viewer. Reject its off-screen
        // instances before touching the GPU buffers. Include the movement
        // and turn thresholds above, plus a swept bound for the plant.
        // Keep whole visible tiles on Low. The sparse batches cost little
        // and retaining the fringe avoids thinning during fast touch turns.
        if (!profile.simple) {
          bounds.center.set(item.x, item.y + item.h * .5, item.z);
          bounds.radius = .62 + .18 * d + 2 * item.h;
          if (!frustum.intersectsSphere(bounds)) continue;
        }
        put(item, d, clamp((end - d) / Math.min(3, end * 0.27)));
      }
    for (const [key, m] of Object.entries(batches)) {
      m.visible = m.count > 0;
      stats[key] = m.count;
      if (!m.count) continue;
      for (const attr of [m.instanceMatrix, m.instanceColor]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, m.count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
    stats.tiles = tiles.size;
    detail?.update(camera);
    stats.rebuildMs = +(performance.now() - start).toFixed(2);
  }
  return {
    update,
    stats,
    group,
    batches,
    dispose() {
      group.removeFromParent();
      tiles.clear();
      const materials = new Set();
      for (const m of Object.values(batches)) {
        m.dispose();
        m.geometry.dispose();
        materials.add(m.material);
      }
      for (const mat of materials) {
        mat.map?.dispose();
        mat.dispose();
      }
      detail?.dispose();
    },
  };
}
