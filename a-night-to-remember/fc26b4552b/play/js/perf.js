// Runtime optimisations of the shared park scene (Phase 9). The shared v3 files are not changed: this only rebuilds
// what they put in the scene, inside this game.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
const { BufferGeometryUtils } = THREE;

// The High compositor samples a single colour per pixel, even on an
// antialiased canvas. Resolve rooflines and leaf edges during output, before
// tone mapping. No extra frame buffer, draw or resolution change on Low.
export function softenFlightEdges(world) {
  const pass = world.composer?.passes.find(p => p.isOutputPass);
  if (!pass) return;
  // OutputPass is a raw GLSL 1.0 shader. Use the compositor's real pixel
  // dimensions, including after device rotation or a pixel ratio change.
  const output = pass.material;
  const texel = new THREE.Vector2();
  pass.setSize = (width, height) => texel.set(1 / width, 1 / height);
  pass.setSize(world.composer.readBuffer.width, world.composer.readBuffer.height);
  output.uniforms.flightPixel = { value: texel };
  output.fragmentShader = output.fragmentShader.replace('varying vec2 vUv;', 'varying vec2 vUv; uniform vec2 flightPixel;').replace(
    'gl_FragColor = texture2D( tDiffuse, vUv );',
    `
      vec4 source = texture2D(tDiffuse, vUv);
      gl_FragColor = source;
      vec2 px = flightPixel;
      vec3 luma = vec3(.25, .62, .13);
      float light = dot(source.rgb, luma);
      // Leave texture and low-contrast gradients sharp. In a high-contrast
      // neighbourhood prefer the axis along the edge to avoid spilling sky
      // across the interior of a dark branch.
      vec3 x = .5 * (texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb
                    +texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb);
      vec3 y = .5 * (texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb
                    +texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb);
      float dx = abs(dot(x,luma) - light);
      float dy = abs(dot(y,luma) - light);
      float edge = smoothstep(.14, .68, (dx+dy) / (.09+light));
      vec3 along = mix(x,y,(.02+dx)/(.04+dx+dy));
      gl_FragColor.rgb = mix(source.rgb,along,.39*edge);`);
}

// Merge the direct mesh children of a static group into one mesh per material (the bridges: about 600 small boxes,
// up to 96 draw calls for about 1,150 triangles). Walking and collision use the bridge deck data, not these meshes.
export function mergeStatic(group) {
  if (!group) return 0;
  const by = new Map(), keep = [];
  for (const c of group.children) {
    if (!c.isMesh || c.isInstancedMesh || c.children.length || Array.isArray(c.material)) { keep.push(c); continue; }
    c.updateMatrix(); const geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); geo.applyMatrix4(c.matrix);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    const e = by.get(c.material) || { geos: [], cast: false, recv: false }; e.geos.push(geo); e.cast ||= c.castShadow; e.recv ||= c.receiveShadow; by.set(c.material, e);
  }
  let n = 0;
  for (const [mat, e] of by) {
    if (e.geos.length < 2) continue;
    const merged = BufferGeometryUtils.mergeGeometries(e.geos, false); if (!merged) continue;
    const m = new THREE.Mesh(merged, mat); m.castShadow = e.cast; m.receiveShadow = e.recv; m.name = (group.name || 'merged') + '-merged'; n++;
    for (const c of [...group.children]) if (c.isMesh && c.material === mat && !keep.includes(c)) { group.remove(c); c.geometry.dispose(); }
    group.add(m);
  }
  for (const g of by.values()) for (const geo of g.geos) if (!geo.attributes.position) geo.dispose();
  return n;
}

// AI animals cast shadows only near the camera: beyond 35 m a bird's shadow is a few pixels, but every shadow-casting
// mesh is drawn a second time into the shadow map (an AI animal is 11–16 meshes).
export function shadowNear(a, dist, r = 35) {
  const on = dist < r; if (a._shadowOn === on) return; a._shadowOn = on;
  a.model.root.traverse(o => { if (o.isMesh) o.castShadow = on; });
}

// Flock simulation has a staggered clock. Culling and the camera do not.
// On a skipped tick update a returning bird's pose without advancing its AI.
export function flockTick(animal, distance, limit, cadence, phase, dt) {
  const root = animal.model.root;
  const wasHidden = !root.visible;
  root.visible = distance < limit;
  shadowNear(animal, distance);
  if (phase % cadence === 0) return true;
  if (root.visible && (wasHidden || !root.position.equals(animal.pos))) animal.animate(dt, false);
  return false;
}


// Wall-clock intervals belong to rendering. Physics has its own bounded
// step, so one long stall cannot turn into a large collision step.
export class FrameMeter {
  frames=0;
  seconds=0;
  peak=0;
  sample(seconds) {
    if (!(seconds>0 && Number.isFinite(seconds))) return;
    this.frames++;
    this.seconds+=seconds;
    this.peak=Math.max(this.peak,seconds);
    if(this.seconds<1.5)return;
    const report={fps:this.frames/this.seconds, peakMs:Math.round(this.peak*1000)};
    this.frames=this.seconds=this.peak=0;
    return report;
  }
}

export function frameSummary(times) {
  const frames=times.filter(t=>Number.isFinite(t) && t>0).sort((a,b)=>b-a);
  const total=frames.reduce((a,b)=>a+b,0);
  const q=k=>frames.length ? +(1/frames[Math.floor(k*(frames.length-1))]).toFixed(2) : 0;
  return {frames:frames.length,averageFps:total ? +(frames.length/total).toFixed(2) : 0,
    medianFps:q(.5),fps1Low:q(.01),fps5Low:q(.05),worstFrameMs:Math.round((frames[0]||0)*1000)};
}

// Batch the distant town in neighbourhoods. Keep roof caps, shadow
// casters and solid raycast walls distinct, including their collision tag.
// The park's footprint, flight and height queries use independent data.
export function batchDistrict(group) {
  const blocks=new Map();
  for(const mesh of group.children){
    if(!mesh.isMesh || mesh.isInstancedMesh || mesh.children.length)continue;
    const geo=mesh.geometry;
    if(!geo.boundingSphere)geo.computeBoundingSphere();
    const {x,z}=geo.boundingSphere.center;
    const key=[Math.floor(x/270),Math.floor(z/270),mesh.material.id,mesh.castShadow,
      mesh.receiveShadow,mesh.userData.collide].join('/');
    if(!blocks.has(key))blocks.set(key,[]);
    blocks.get(key).push(mesh);
  }
  for(const parts of blocks.values()){
    if(parts.length<2)continue;
    const section=new THREE.Group();
    section.add(...parts);
    mergeStatic(section);
    for(const mesh of [...section.children]){
      mesh.userData.collide=parts[0].userData.collide;
      group.add(mesh);
    }
  }
}
