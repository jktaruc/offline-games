import * as T from '../parramatta-park-v3/js/vendor/three-bundle.min.js';

const $ = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas'),
  out = document.querySelector('output');
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
});
const camera = new T.PerspectiveCamera(32, 1, 0.001, 40);
const surfaces = [
  null,
  new T.MeshNormalMaterial({ side: T.DoubleSide }),
  new T.MeshBasicMaterial({ wireframe: true, color: 0x223c42 }),
];
const menu = {flyingfox:'fig', cockatoo:'gumnut', duck:'weed', possum:'leaves', ibis:'grubs', waterdragon:'insects', kookaburra:'grubs'};
const clips = {
  flyingfox: 'Hang Catch Fan Balance Feed Groom Scratch Lick Yawn Stretch Rest Fly Ascent Glide Bank Dive Brake Crawl Climb',
  cockatoo: 'Perch Landing Clamber Climb Shake Sidle Hop Call Walk Feed Forage Groom Stretch Rest Fly Ascent Glide Bank Dive Brake',
  duck: 'Swim Dabble Drink Groom Stretch Rest Walk Fly Glide Bank Brake',
  ibis: 'Ground Feed Groom Stretch Rest Walk Perch Fly Glide Bank Brake',
  possum: 'Ground Groom Stretch Rest Walk Run Climb Descend Branch Leap Feed Den',
  waterdragon: 'Ground Walk Run Swim Climb Descend Bask Stretch Rest Call Feed',
  kookaburra: 'Perch Watch Groom Stretch Rest Call Feed Bash Walk Fly Glide Dive Bank Brake',
  duckling: 'Swim Walk',
  chicks: 'Idle Beg',
  nest: 'Idle Beg',
  dog: 'Idle Walk Run',
  colony: 'Hang',
  flyout: 'Fly',
};
const builds = await Promise.all(
  ['baseline', 'wildlife'].map(async (label) => {
    const dir = '../through-wild-eyes-' + label + '/';
    const { build } = await (await fetch(dir + 'manifest.json')).json();
    const load = (file) => import(dir + 'js/' + file + '.js?v=' + build);
    const [
      { SPECIES },
      { portrait, companionFox, prepareSkins },
      { preyMesh, PREY, makeChicks },
      { makeDuckling },
      { chickHeads },
      { dog, animateDog },
      { Camp },
    ] = await Promise.all(
      ['species', 'portrait', 'lab-kookaburras', 'models/duck', 'companions', 'lab-humans', 'ambient'].map(
        load,
      ),
    );
    return {
      label,
      skins: await prepareSkins?.('../through-wild-eyes-' + label + '/', window.studioSkins?.[label]),
      SPECIES,
      companionFox,
      portrait,
      preyMesh,
      PREY,
      makeDuckling,
      chickHeads,
      makeChicks,
      dog,
      animateDog,
      Camp,
    };
  }),
);
const { SPECIES, PREY } = builds[1];
for (const id of [...Object.keys(clips), ...Object.keys(PREY)]) {
  $('species').add(
    new Option(
      SPECIES[id]?.name ||
        PREY[id]?.label ||
        {
          chicks: 'Cockatoo chicks',
          nest: 'Kookaburra chicks',
          duckling: 'Duckling',
          dog: 'Dog',
          colony: 'Colony roost instance',
          flyout: 'Fly-out silhouette',
        }[id],
      id,
    ),
  );
}

function make(build, id) {
  const scene = new T.Scene(),
    sp = build.SPECIES[id];
  const key = new T.DirectionalLight(0xfff1dc, 2);
  key.position.set(6, 8, -4);
  const fill = new T.HemisphereLight(0xe5f3ff, 0xb4a99c, 1.55);
  scene.add(key, fill);
  let model;
  if (sp)
    model = $('lod').selectedIndex
      ? id === 'flyingfox' && build.companionFox
        ? build.companionFox(scene)
        : sp.make(['duck', 'ibis', 'kookaburra', 'possum'].includes(id) ? 0.45 : 0.5)
      : build.portrait(scene, sp, build.skins);
  else if (id === 'duckling') model = build.makeDuckling();
  else if (id === 'colony' || id === 'flyout') {
    // Keep the same site and instance identifiers as BranchIndex.
    // This isolated fixture has no bark mesh and uses the simple grip.
    const trees = [{ t: 0, s: 1 }];
    const camp = new build.Camp(
      {
        branches: {
          treesNear: () => [0],
          trees,
          local: [[{}]],
          site: () => ({
            type: 0, tree: 0, id: 0,
            bottom: new T.Vector3(),
            dir: new T.Vector3(1, 0, 0),
            height: 5,
          }),
        },
        trees,
      },
      scene,
      1,
    );
    const root = id === 'colony' ? camp.detail?.near || camp.roost : camp.flyM;
    if (camp.detail) scene.remove(camp.detail.near);
    scene.remove(camp.roost, camp.flyM);
    root.count = 1;
    root.setMatrixAt(0, new T.Matrix4());
    root.instanceMatrix.needsUpdate = true;
    model = {
      root,
      pose: (s) => {
        camp.uT.value = s.time;
        if (camp.detail) scene.userData.coat.uniforms.colonyTime.value = s.time;
      },
    };
  } else if (id === 'dog') {
    const root = build.dog(0x8b5a2b);
    model = { root, pose: (s) => build.animateDog(root, s.time * 6 * s.walk, s.walk) };
  } else if (id === 'nest') {
    const c = build.makeChicks(scene, { entrance: new T.Vector3(), yaw: Math.PI });
    model = { root: c.group, pose: (s) => c.update(s.dt, s.time, s.call) };
  } else if (id === 'chicks') {
    const c = build.chickHeads(scene, { entrance: new T.Vector3(), yaw: 0 });
    model = { root: c.group, pose: (s) => c.update(s.dt, s.call) };
  } else {
    const root = build.preyMesh(id);
    model = { root, pose: (s) => root.userData.move?.(s.time) };
  }
  scene.add(model.root);
  const gauge = new T.Mesh(
    new T.CylinderGeometry(1, 1, 0.28, 24),
    new T.MeshStandardMaterial({ color: 0x6e5940, roughness: 0.85 }),
  );
  const rung=gauge.clone();
  scene.add(gauge,rung);
  const links = [];
  let bytes = 0;
  model.root.traverse((o) => {
    if (o !== model.root && (o.isGroup || o.isBone || o.children.length)) links.push([o.parent, o]);
    if (o.isMesh) {
      for (const a of Object.values(o.geometry.attributes)) bytes += a.array.byteLength;
      for (const a of o.geometry.morphAttributes.position||[]) bytes += a.array.byteLength;
      if(o.skeleton) bytes+=o.skeleton.bones.length*64;
      bytes += o.geometry.index?.array.byteLength || 0;
    }
  });
  const lines = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xffad19, depthTest: false }),
  );
  lines.renderOrder = 10;
  scene.add(lines);
  function render() {
    gauge.visible =
      $('branch').checked &&
      (id === 'flyingfox'
        ? ['Hang', 'Feed', 'Groom', 'Rest', 'Fan', 'Balance','Lick','Yawn','Scratch','Stretch'].includes($('action').value)
          || ($('action').value==='Catch' && onBranch(time))
        : id === 'cockatoo' ? ['Perch','Climb','Feed','Groom','Rest','Sidle','Shake','Call','Stretch'].includes($('action').value)
          || ($('action').value==='Landing' && onBranch(time))
        : ['ibis', 'kookaburra'].includes(id) && $('action').value === 'Perch');
    const along = id === 'possum' && $('action').value === 'Branch';
    const trunk = ['possum','waterdragon'].includes(id) && ['Climb','Descend'].includes($('action').value);
    if ((trunk || along) && $('branch').checked) gauge.visible = true;
    const radius = trunk ? .22 : +$('radius').value / 1000;
    gauge.scale.set(radius, along || trunk ? 2.7 : 1, radius);
    const slope = (+$('slope').value * Math.PI) / 180;
    gauge.rotation.set(along ? slope - Math.PI/2 : 0, 0, trunk || along ? 0 : slope - Math.PI/2);
    // The vertical intercept of an inclined cylinder is r/cos(slope).
    // The possum already rotates with its branch and the fox grips below.
    const intercept=along ? radius : radius/Math.cos(slope);
    gauge.position.set(0, trunk ? 0 : id === 'flyingfox' ? radius : -intercept, trunk ? -.05-radius : 0);
    rung.visible=gauge.visible && id==='cockatoo' && $('action').value==='Climb';
    if(rung.visible) {
      rung.rotation.copy(gauge.rotation);
      rung.scale.copy(gauge.scale);
      rung.position.set(0,.232-intercept,-.157);
    }
    model.exposure?.apply(+$('wet').value);
    const dusk = $('light').selectedIndex;
    key.color.set([0xfff1dc, 0xff9955, 0x92b2eb][dusk]);
    fill.intensity = [1.55, 1.15, 0.62][dusk];
    if (scene.userData.coat) scene.userData.coat.uniforms.skyPhase.value = dusk;
    lines.visible = $('bones').checked;
    if (lines.visible) {
      scene.updateMatrixWorld();
      const pts = links.flat().map((o) => o.getWorldPosition(new T.Vector3()));
      model.jointLines?.(pts);
      if (pts.length) lines.geometry.setFromPoints(pts);
      else lines.visible = false;
      lines.frustumCulled = false;
    }
    scene.overrideMaterial = surfaces[$('surface').selectedIndex];
    renderer.render(scene, camera);
    const { triangles, calls, lines: segments } = renderer.info.render;
    return { label: build.label, triangles, calls, bytes, segments };
  }
  function release() {
    const resources = new Set();
    const coat = scene.userData.coat;
    if (coat) {
      resources.add(coat);
      resources.add(coat.uniforms.atlas.value);
    }
    scene.traverse((o) => {
      if (o.skeleton) resources.add(o.skeleton);
      if (o.isInstancedMesh) resources.add(o);
      if (o.geometry) resources.add(o.geometry);
      for (const m of [o.material].flat())
        if (m) {
          resources.add(m);
          if (m.map) resources.add(m.map);
          if (m.uniforms?.atlas) resources.add(m.uniforms.atlas.value);
        }
    });
    resources.forEach((r) => r.dispose());
  }
  return { scene, model, render, release };
}

let rigs = [],
  time = 0,
  yaw = 0.68,
  tilt = 0.09,
  distance = 1,
  stats = [];
const focus = new T.Vector3();
// Hold the camera still during arrival and departure, with a common
// contact clock for both versions. The first second is the lab pre-roll.
const onBranch = t => t%4>=1.7 && t%4<3.36;
function advance(dt) {
  const id = $('species').value,
    action = $('action').value;
  time += dt;
  const cycle=time%4, transition=action==='Catch'||action==='Landing';
  const flying = ['Fly', 'Ascent', 'Glide', 'Bank', 'Brake', 'Dive'].includes(action) ||
    (transition && !onBranch(time));
  const moving = ['Walk', 'Run', 'Crawl'].includes(action);
  const mode = action === 'Descend' ? 'climb' : action === 'Forage' ? 'ground' : flying
    ? action === 'Dive' && id === 'kookaburra'
      ? 'dive'
      : 'fly'
    : moving
      ? 'ground'
      : action === 'Dabble'
        ? 'swim'
        : action === 'Bask'
          ? 'ground'
          : ['Feed', 'Groom', 'Stretch', 'Rest', 'Drink', 'Call', 'Watch', 'Bash', 'Sidle', 'Hop', 'Catch', 'Landing', 'Balance', 'Lick', 'Yawn', 'Scratch', 'Fan', 'Clamber', 'Shake'].includes(action)
            ? clips[id].split(' ')[0].toLowerCase()
            : action.toLowerCase();
  const speed =
    id === 'dog'
      ? action === 'Run'
        ? 3
        : 1
      : action === 'Run'
        ? SPECIES[id]?.ground.run
        : SPECIES[id]?.ground?.walk;
  // Compare both rigs at the same representative airspeed. Keep the
  // rendered pose independent of any park physics or moving camera.
  const flight = flying && (id === 'cockatoo' || id === 'flyingfox') ? SPECIES[id].flight : null;
  const s = {
    speed: !flight ? undefined : action === 'Dive' ? .8*flight.max
      : action === 'Glide' ? flight.glide : action === 'Brake' ? flight.min : flight.cruise,
    dt,
    time,
    mode,
    wind: 1.3,
    contact: $('branch').checked
      ? { radius: +$('radius').value / 1000, slope: (+$('slope').value * Math.PI) / 180, heading: 0 }
      : null,
    first: false,
    rest: !flying,
    flapping: action === 'Fly' || action === 'Ascent' || action === 'Bank',
    flare: action === 'Brake' ? 1 : 0,
    roll: action === 'Bank' ? 0.59 : 0,
    pitch: action === 'Dive' ? -0.53 : action === 'Ascent' ? .32 : 0,
    spread: +flying,
    flip: 0,
    walk: moving ? speed || 0.3 : 0,
    crawl: moving ? speed : 0,
    climb: mode === 'climb' ? 0.32 : 0,
    climbV: action === 'Descend' ? -0.32 : mode === 'climb' ? 0.32 : 0,
    call: +['Beg', 'Call'].includes(action),
    foodKind: action === 'Forage' ? 'lawn' : menu[id],
    chew: +(action === 'Feed'),
    groom: +(action === 'Groom'),
    resting: +(action === 'Rest'),
    stretch: +(action === 'Stretch'),
    drink: +(action === 'Drink'),
    feed: +['Feed', 'Forage', 'Dabble'].includes(action),
    look: 0,
    paddle: action === 'Swim' ? 0.45 : 0,
    phase: time * 6,
    hop: action === 'Hop' ? Math.max(0, Math.sin(time * 5)) : 0,
    hopPhase: action === 'Hop' ? (time*5/Math.PI)%2 : 0,
    wet: action==='Shake' ? +(time%3>1.25) : +$('wet').value,
    oneFoot: action==='Balance',
    scratch: action==='Scratch',
    yawn: action==='Yawn',
    lick: action==='Lick',
    dayRoost: action==='Fan' || action==='Balance',
    heat: +(action==='Fan'),
    sidle: action === 'Sidle' ? 0.22 : 0,
    watch: +(action === 'Watch'),
    bash: action === 'Bash',
    bask: +(action === 'Bask'),
  };
  if(transition && flight) {
    const arrival=cycle<1.7;
    s.eta=arrival ? 1.7-cycle : undefined;
    s.flip=arrival ? T.MathUtils.smoothstep(cycle,1.26,1.7) : 0;
    s.contact=null;
    s.flare=arrival ? T.MathUtils.smoothstep(cycle,1.12,1.66) : 0;
    s.flapping=!arrival || cycle<1.32;
    s.speed=flight.cruise*(1-.68*s.flare);
  }
  const climbing=id==='cockatoo' && action==='Climb';
  let rise=0, forward=0;
  if (climbing) {
    const cycle=time%4.25;
    const t=T.MathUtils.clamp((cycle-1.03)/.55,0,1);
    s.mode='perch';
    s.hopPhase=T.MathUtils.clamp((t-.24)/.76,0,1);
    const k=T.MathUtils.smoothstep(t,.24,1);
    rise=k*(.232+.032*Math.sin(Math.PI*t));
    forward=-.157*k;
    s.hop=.54*Math.sin(Math.PI*s.hopPhase);
    if (t<.43) s.brace={weight:T.MathUtils.smoothstep(t,0,.16)*(1-T.MathUtils.smoothstep(t,.28,.43)),
      target:new T.Vector3(0,.232-rise,-.157-forward)};
    // Return by hopping down after the upper hold. Keep both supports
    // stationary and the camera continuous across the loop boundary.
    if(cycle>3.18){
      s.hopPhase=T.MathUtils.clamp((cycle-3.18)/.55,0,1);
      s.hop=Math.sin(Math.PI*s.hopPhase);
      const remaining=1-T.MathUtils.smoothstep(s.hopPhase,0,1);
      rise=.232*remaining+.052*s.hop;
      forward=-.157*remaining;
    }
  }
  if(action==='Clamber') {
    s.hopPhase=T.MathUtils.clamp((time%2.1-1.18)/.55,0,1);
    s.hop=Math.sin(s.hopPhase*Math.PI);
  }
  for (const { model } of rigs) {
    model.root.position.set(0, action==='Clamber' ? s.hop*.08 : rise, forward);
    if (id === 'possum') model.root.rotation.x = mode === 'branch' ? s.contact?.slope || 0 : 0;
    if (mode === 'climb' && !climbing && s.contact) s.contact.trunk = .22;
    model.pose(s);
  }
}
function fit(face = false) {
  const bounds = new T.Box3();
  for (const { model } of rigs) {
    model.root.updateMatrixWorld(true);
    const subject = face && model.head ? model.head : model.root;
    subject.traverseVisible((o) => {
      if (!o.isMesh) return;
      if (o.isSkinnedMesh) {
        o.computeBoundingBox();
        bounds.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld));
        return;
      }
      o.geometry.computeBoundingBox();
      bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
  }
  bounds.getCenter(focus);
  const size = bounds.getSize(new T.Vector3());
  distance = 2.16 * Math.max(size.x, size.y, size.z);
  if (!face && ['Fly', 'Ascent', 'Bank', 'Glide', 'Dive', 'Brake', 'Catch', 'Landing', 'Clamber'].includes($('action').value)) {
    distance = Math.max(distance, (SPECIES[$('species').value]?.size.span || 1) * 2.2);
    focus.y = 0;
  }
  $('zoom').value = 1;
}
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
  camera.aspect = w / h / rigs.length;
  camera.updateProjectionMatrix();
  camera.position
    .set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), -Math.cos(yaw) * Math.cos(tilt))
    .multiplyScalar(distance / Math.min(camera.aspect, 1) / +$('zoom').value)
    .add(focus);
  camera.lookAt(focus);
  renderer.setScissorTest(true);
  stats = rigs.map((rig, i) => {
    const width = w / rigs.length;
    renderer.setViewport(i * width, 0, width, h);
    renderer.setScissor(i * width, 0, width, h);
    return rig.render();
  });
  out.textContent = stats
    .map(
      (s) =>
        s.label +
        ' · ' +
        (s.triangles ? s.triangles.toLocaleString() + ' tris' : s.segments.toLocaleString() + ' lines') +
        ' · ' +
        s.calls +
        ' draws · ' +
        Math.round(s.bytes / 1024) +
        ' KiB mesh',
    )
    .join('\n');
  return stats;
}
function reset() {
  rigs.forEach((r) => r.release());
  const id = $('species').value;
  $('lod').disabled = !SPECIES[id];
  for (const label of ['gauge', 'radiusLabel', 'slopeLabel'])
    $(label).hidden = !['flyingfox','cockatoo','ibis','kookaburra','possum'].includes(id)
      && !(id === 'waterdragon' && label === 'gauge');
  rigs = ($('version').selectedIndex === 2 ? builds : [builds[1 - $('version').selectedIndex]]).map((b) =>
    make(b, id),
  );
  $('feet').disabled = $('gauge').hidden;
  $('face').disabled = !rigs.every((r) => r.model.head);
  time = 0;
  for (let i = 0; i < 30; i++) advance(1 / 30);
  fit();
  draw();
}
function select(id, action) {
  $('species').value = id;
  const ref = SPECIES[id]?.sci;
  $('source').hidden = !ref;
  if (ref)
    $('source').href =
      'https://commons.wikimedia.org/wiki/Category:' + encodeURIComponent(ref.replace(/ /g, '_'));
  $('action').replaceChildren(...(clips[id] || 'Idle').split(' ').map((a) => new Option(a, a)));
  if (action) $('action').value = action;
  reset();
}
$('species').onchange = () => select($('species').value);
$('wet').onchange = draw;
$('version').onchange = $('lod').onchange = reset;
$('action').onchange = () => {
  if ($('blend').checked && +$('speed').value) {
    // Leave the clock running and frame the widest pose until the user refits.
    distance = Math.max(distance, 2.2 * (SPECIES[$('species').value]?.size.span || 0.7));
    focus.y = 0;
    $('zoom').value = 1;
  } else {
    for (let i = 0; i < 18; i++) advance(1 / 30);
    fit();
  }
};
function view(a, b, z = 1) {
  yaw = a;
  tilt = b;
  $('zoom').value = z;
  return draw();
}
document.querySelectorAll('div button').forEach((button, i) => {
  button.onclick = () =>
    i === 4
      ? fit()
      : view(
          ...[
            [0, 0],
            [Math.PI / 2, 0],
            [Math.PI, 0],
            [0, Math.PI / 2 - 0.0001],
          ][i],
        );
});
$('face').onclick = () => fit(true);
function gripView() {
  const id=$('species').value;
  if ($('feet').disabled) return;
  const action={possum:'Branch',waterdragon:'Climb',flyingfox:'Hang'}[id]||'Perch';
  $('branch').checked=true;
  $('action').value=action;
  for(let i=0;i<30;i++)advance(1/30);
  focus.set(0,id==='flyingfox'?-.015:id==='waterdragon'?.05:.015,0);
  distance={cockatoo:.33,ibis:.36,kookaburra:.23,flyingfox:.24,possum:.56,waterdragon:.52}[id];
  return view(id==='waterdragon'?1.5:.63,.27,1);
}
$('feet').onclick=gripView;
let drag;
canvas.onpointerdown = (e) => {
  if (drag) return;
  canvas.setPointerCapture(e.pointerId);
  drag = e;
};
canvas.onpointermove = (e) => {
  if (e.pointerId !== drag?.pointerId) return;
  yaw -= (e.clientX - drag.clientX) * 0.009;
  tilt = Math.max(-1.57, Math.min(1.57, tilt + (e.clientY - drag.clientY) * 0.009));
  drag = e;
};
canvas.onlostpointercapture =
  canvas.onpointercancel =
  canvas.onpointerup =
    (e) => {
      if (e.pointerId === drag?.pointerId) drag = null;
    };
window.onblur = window.onorientationchange = () => {
  drag = null;
};
// A user-selected file remains local to this browser. Release the blob
// and decoder on replacement. The camera export contains only the render.
const video = document.querySelector('video');
const photo = document.querySelector('img');
function clearReference() {
  video.pause();
  for (const el of [video, photo]) {
    if (el.src) URL.revokeObjectURL(el.src);
    el.removeAttribute('src');
    el.hidden = true;
  }
  video.load();
  $('clearRef').hidden = true;
}
$('clearRef').onclick = () => {
  clearReference();
  $('photo').value = '';
};
$('photo').onchange = () => {
  clearReference();
  const file = $('photo').files[0];
  if (!file) return;
  const el = file.type.startsWith('video/') ? video : photo;
  el.src = URL.createObjectURL(file);
  el.hidden = false;
  $('clearRef').hidden = false;
};
$('fps').onchange=()=>{ $('frame').textContent='Step 1/'+$('fps').value+' s'; };
// Rebuild the pose rather than running springs backwards. Preserve the
// inspection camera, lighting, reference and selected frame rate.
$('rewindPose').onclick = () => {
  $('speed').value='0';
  const origin=focus.clone(), saved=[yaw,tilt,distance,$('zoom').value];
  if(!video.hidden && video.readyState>0) { video.pause(); video.currentTime=0; }
  reset();
  focus.copy(origin);
  [yaw,tilt,distance,$('zoom').value]=saved;
  draw();
};
$('frame').onclick = () => {
  $('speed').value = '0';
  if (!video.hidden && video.readyState > 0) {
    video.pause();
    video.currentTime += 1 / +$('fps').value;
  }
  advance(1 / +$('fps').value);
  draw();
};
$('saveView').onclick = () => {
  draw();
  const a = document.createElement('a');
  a.download = $('species').value + '-' + $('action').value + '.png';
  a.href = canvas.toDataURL();
  a.click();
};
select('flyingfox');
let last = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.08, (now - last) * 0.001));
  last = now;
  if (+$('speed').value) advance(dt * +$('speed').value);
  draw();
  requestAnimationFrame(tick);
}
for (const id of ['branch', 'slope', 'radius'])
  $(id).oninput = () => {
    if (!+$('speed').value) advance(0.12);
  };
window.lab = {
  select,
  draw,
  advance,
  fit,
  gripView,
  view,
  reset,
  renderer,
  get rigs() {
    return rigs;
  },
};
if (!location.search.includes('manual')) requestAnimationFrame(tick);
