// Detective Pip 3D — Mysteries: the same cases, clues and rules as the 2D game (from data2d.js), in 3D dollhouse rooms.
window.MYST3 = (() => {
'use strict';
const { $, rnd, pick, TAU, mat, G, mesh, canvasTex, sprite, buildPerson, ownMaterials, setOpacity, animalByKind, save, persist } = P3;
const D = D2;
const W = 20, DEP = 14, WALLH = 8;

// ---------------- the room ----------------
const scene = new THREE.Scene();
P3.addLights(scene, { sunPos: [-14, 26, 18], box: 20, intensity: 2.0 });
let room = null;     // group with walls/floor (rebuilt per case)
const spotObjs = []; // 3D object per spot

const colors = str => str.split(',').map(c => new THREE.Color(c.trim()));
function wallTex(sc) {
  const [c1] = colors(sc.top);
  const t = canvasTex((g, w, h) => {
    g.fillStyle = '#' + c1.getHexString(); g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff50';
    if (sc.paper === 'stripes') for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, h);
    if (sc.paper === 'dots') for (let y = 8; y < h; y += 24) for (let x = (y / 24 % 2) * 12 + 8; x < w; x += 24) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
    if (sc.paper === 'tiles') { g.fillStyle = '#ffffff70'; for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) g.fillRect(x + 1, y + 1, 14, 14); }
  }, 128, 128);
  t.repeat.set(5, 2);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
}
function floorTex(color, boards) {
  const t = canvasTex((g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    if (boards) { g.fillStyle = '#00000022'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h); for (let y = 0; y < h; y += 64) g.fillRect(((y / 64) % 2) * 16, y, 16, 2); }
    else { for (let i = 0; i < 260; i++) { g.fillStyle = Math.random() < 0.5 ? '#0000000d' : '#ffffff14'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); } }
  }, 128, 128);
  t.repeat.set(boards ? 4 : 6, boards ? 3 : 5);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
}
const shelfH = y => (1 - y / 100) * WALLH * 1.05;   // a shelf's height from its 2D y
function buildRoom(sc) {
  if (room) scene.remove(room);
  room = new THREE.Group(); scene.add(room);
  const [b1] = colors(sc.bot);
  const fl = '#' + b1.getHexString();
  if (sc.out) {
    scene.background = colors(sc.top)[0];
    const top = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 1.2, DEP + 2), [mat(0x8a5a33), mat(0x8a5a33), floorTex(fl, false), mat(0x6b4426), mat(0x8a5a33), mat(0x8a5a33)]);
    top.position.y = -0.6; top.receiveShadow = true; room.add(top);
    if (sc.sea) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), mat(0x48b8ec, { roughness: 0.25 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.35, -100 - DEP / 2); room.add(sea); }
    else { const far = new THREE.Mesh(new THREE.CircleGeometry(200, 48), mat(0x9fd27a)); far.rotation.x = -Math.PI / 2; far.position.y = -1.3; room.add(far); }
    for (let i = 0; i < 5; i++) { const c = new THREE.Group(); c.position.set(-40 + i * 20 + rnd(8), 16 + rnd(6), -40 - rnd(20)); for (let j = 0; j < 3; j++) { const m = mesh(G.ico, mat(0xffffff, { flatShading: true }), [2.4, 1.6, 2], [j * 2.2 - 2, Math.random(), 0], [0, 0, 0], c); m.castShadow = false; } room.add(c); }
  } else {
    scene.background = new THREE.Color(0xf3e6d3);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, DEP), [mat(0x7a5232), mat(0x7a5232), floorTex(fl, true), mat(0x7a5232), mat(0x7a5232), mat(0x7a5232)]);
    floor.position.y = -0.2; floor.receiveShadow = true; room.add(floor);
    const wm = wallTex(sc);
    const back = mesh(G.box, wm, [W, WALLH, 0.3], [0, WALLH / 2, -DEP / 2 - 0.15], [0, 0, 0], room); back.castShadow = false;
    const side = mesh(G.box, wm, [0.3, WALLH, DEP], [-W / 2 - 0.15, WALLH / 2, 0], [0, 0, 0], room); side.castShadow = false;
    mesh(G.box, mat(0xffffff), [W, 0.35, 0.12], [0, 0.17, -DEP / 2 + 0.05], [0, 0, 0], room);   // skirting
    mesh(G.box, mat(0xffffff), [0.12, 0.35, DEP], [-W / 2 + 0.05, 0.17, 0], [0, 0, 0], room);
  }
  for (const [x0, x1, y] of sc.shelves || []) {
    const h = shelfH(y), xa = (x0 / 100 - 0.5) * W, xb = (x1 / 100 - 0.5) * W;
    mesh(G.box, mat(0x9a6a3f), [xb - xa, 0.18, 1.1], [(xa + xb) / 2, h - 0.09, -DEP / 2 + 0.55], [0, 0, 0], room);
    for (const x of [xa + 0.5, xb - 0.5]) mesh(G.box, mat(0x6e4527), [0.12, 0.5, 0.8], [x, h - 0.4, -DEP / 2 + 0.4], [0, 0, 0], room);
  }
}
// where a 2D spot goes in the 3D room
function place3(sp, sc) {
  const x = (sp.x / 100 - 0.5) * W * 0.9;
  const floorZ = y => -DEP / 2 + 1.6 + (y - sc.fl) / (100 - sc.fl) * (DEP - 3.2);
  if (sp.place === 'f') return { x, y: 0, z: floorZ(sp.y) };
  if (sp.place === 's') return { x, y: shelfH(sp.y), z: -DEP / 2 + 0.6 };
  if (sp.place === 'w') { const yc = sp.y - sp.s * 0.9; return { x, y: Math.max(1.6, (1 - yc / sc.fl) * WALLH * 0.9), z: -DEP / 2 + 0.12, wall: true }; }
  if (sp.place === 'sea') return { x, y: -0.4, z: -DEP / 2 - 4 };
  /* 'a' flying witness */ return { x, y: 2.5 + (1 - sp.y / sc.fl) * 3.5, z: -DEP / 2 + 3.5, fly: true };
}

// ---------------- suspects strip (its own little 3D view) ----------------
const sc2 = new THREE.Scene();
sc2.add(new THREE.HemisphereLight(0xffffff, 0x998877, 1.5));
const l2 = new THREE.DirectionalLight(0xffffff, 1.6); l2.position.set(-3, 6, 6); sc2.add(l2);
const stage = mesh(new THREE.CylinderGeometry(1, 1, 1, 48), mat(0xe9dcf3), [8, 0.3, 1.6], [0, -0.15, 0], [0, 0, 0], sc2);
const cam2 = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const r2 = new THREE.WebGLRenderer({ canvas: $('#sus-canvas'), antialias: true, alpha: true });
r2.setPixelRatio(Math.min(devicePixelRatio, 2)); r2.outputColorSpace = THREE.SRGBColorSpace;
let susObjs = [];
function buildSuspects() {
  for (const o of susObjs) sc2.remove(o);
  susObjs = C.suspects.map((s, i) => {
    const o = ownMaterials(buildPerson({ a: animalByKind(s.a.kind), hat: s.hat, glasses: s.glasses, scarf: s.scarf }));
    o.position.x = (i - (C.suspects.length - 1) / 2) * 2.2;
    o.traverse(m => { m.userData.si = i; });
    sc2.add(o); return o;
  });
  stage.scale.x = C.suspects.length * 1.15 + 0.6;
  $('#sus-names').innerHTML = C.suspects.map((s, i) => `<span data-i="${i}">${s.name}</span>`).join('');
  sizeStrip();
}
function sizeStrip() {
  const c = $('#sus-canvas'), wrap = $('#sus-wrap'), w = wrap.clientWidth, h = wrap.clientHeight - 26;
  if (!w || !h) return;
  r2.setSize(w, h, false); cam2.aspect = w / h;
  const n = C ? C.suspects.length : 4, span = n * 2.2 + 0.2, tan = Math.tan((cam2.fov / 2) * Math.PI / 180);
  // fit everyone across, and feet-to-hat top to bottom, whichever needs the camera further back
  const dist = Math.max((span / 2) / tan / cam2.aspect, 1.45 / tan) + 0.8;
  cam2.position.set(0, 1.35, dist); cam2.lookAt(0, 1.2, 0); cam2.updateProjectionMatrix(); cam2.updateMatrixWorld();
  // names under each animal
  const rect = c.getBoundingClientRect();
  document.querySelectorAll('#sus-names span').forEach((el, i) => {
    if (!susObjs[i]) return;
    const [x] = P3.screenOf(susObjs[i], 0, cam2, { left: 0, top: 0, width: rect.width, height: rect.height });
    el.style.left = x + 'px';
  });
}
$('#sus-canvas').addEventListener('click', e => {
  if (!C) return;
  const hits = P3.pick3(e.clientX, e.clientY, sc2, $('#sus-canvas').getBoundingClientRect(), cam2);
  const h = hits.find(h => h.object.userData.si != null);
  if (h) tapSuspect(h.object.userData.si);
});
$('#sus-canvas').addEventListener('pointermove', e => {
  if (!C) return;
  const h = P3.pick3(e.clientX, e.clientY, sc2, $('#sus-canvas').getBoundingClientRect(), cam2).find(h => h.object.userData.si != null);
  $('#sus-canvas').style.cursor = h ? 'pointer' : 'default';
});
$('#sus-names').addEventListener('click', e => { const i = e.target.dataset.i; if (i != null) tapSuspect(+i); });

// ---------------- game flow (same rules as 2D) ----------------
let C = null;
const R = { found: new Set(), out: new Set(), wrong: 0 };
const foundClues = () => C.clues.map((_, i) => i).filter(i => R.found.has(C.spots.findIndex(s => s.clue === i)));
const allFound = () => foundClues().length === C.clues.length;
function pipSay(html) { $('#pip-say').innerHTML = html; P3.say(html); }

function startCase() {
  Music.play('myst');
  D.save.crimeShift = save.crimeShift;
  C = D.genCase(save.level);
  R.found = new Set(); R.out = new Set(); R.wrong = 0;
  buildRoom(C.scene);
  for (const o of spotObjs) scene.remove(o);
  spotObjs.length = 0;
  C.spots.forEach((sp, i) => {
    const o = sp.kind === 'wit' ? PROPS.witness(sp.e) : PROPS.prop(sp.n);
    // an invisible, generous tap bubble so thin things (wings, kite) are easy to tap
    const bb = new THREE.Box3().setFromObject(o), size = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
    const hitR = Math.max(size.x, size.y, size.z) * 0.55 + 0.15;
    const hitM = new THREE.Mesh(new THREE.SphereGeometry(hitR, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hitM.position.copy(mid); hitM.userData.hit = true; o.add(hitM); o.userData.hitM = hitM;
    const p = place3(sp, C.scene);
    o.position.set(p.x, p.y, p.z);
    if (!p.wall && sp.kind !== 'wit') o.rotation.y = (Math.random() - 0.5) * 0.6;
    o.scale.setScalar(sp.kind === 'wit' ? 2.1 : p.wall ? 1.5 : 1.7);
    if (sp.kind === 'wit') { const b = sprite('💬', 0.45); b.position.set(0.4, 1.2, 0); o.add(b); o.userData.bubble = b; }
    o.userData.fly = p.fly; o.userData.baseY = p.y; o.userData.phase = Math.random() * TAU;
    o.traverse(m => { m.userData.spot = i; });
    scene.add(o); spotObjs.push(o);
  });
  P3.setRig({ az: 0.3, pol: 1.08, r: innerWidth < innerHeight ? 34 : 28, focus: new THREE.Vector3(0, 2.3, 0) });
  $('#m-title').textContent = (C.shadow ? '🦹 ' : '') + C.crime.title;
  $('#m-case').textContent = `Case #${save.level}`;
  renderClues(); buildSuspects();
  $('#s-myst').classList.remove('ready');
  $('#pop').classList.toggle('shadow', !!C.shadow);
  P3.popup(`<span class="crime-icon">${C.shadow ? '🦹' : ''}${C.crime.e}<span class="q">❓</span></span>`, C.shadow ? `<b>🦹 ${C.crime.title}</b><br>${C.crime.text} It is a tricky Shadow case — 5 suspects! Who is behind the mask?` : `${C.crime.text} Can you find out who did it?`, "🔍 Let's investigate!", () => {
    $('#pop').classList.remove('shadow');
    pipSay(`Tap things ${C.scene.where || 'in the ' + C.scene.name.toLowerCase()} to find ${C.clues.length} clues! 🔍 <small>Drag to look around.</small>`);
  });
}
function renderClues() {
  $('#clues').innerHTML = C.clues.map((c, i) => {
    const si = C.spots.findIndex(s => s.clue === i);
    return R.found.has(si) ? `<div class="clue">${D.clueIcon(c)}${D.clueShort(c)}</div>` : '<div class="clue empty">?</div>';
  }).join('');
}
function markFound(i) {
  const o = spotObjs[i];
  if (o.userData.check) return;
  if (o.userData.bubble) o.remove(o.userData.bubble);
  const box = new THREE.Box3().setFromObject(o), h = (box.max.y - o.position.y) / o.scale.y;
  const c = sprite('✅', 0.8 / o.scale.y); c.position.set(0, h + 0.5 / o.scale.y, 0); c.userData.spot = i; o.add(c); o.userData.check = c;
}
function tapSpot(i) {
  const sp = C.spots[i], first = !R.found.has(i);
  R.found.add(i); markFound(i);
  spotObjs[i].userData.hop = 0;
  if (sp.clue != null) {
    const c = C.clues[sp.clue];
    first ? P3.chime() : P3.sfx(520, 0.08);
    P3.popup(`${sp.kind === 'wit' ? sp.e : ''}${D.clueIcon(c, true)}`, (first ? '🔍 A clue! ' : '') + D.clueText(c, sp), 'OK!', () => { renderClues(); afterClue(); });
  } else {
    P3.sfx(330, 0.12);
    P3.popup(sp.kind === 'wit' ? sp.e : sp.decoy[0], sp.kind === 'wit' ? `${sp.name}: "${sp.decoy[1]}"` : sp.decoy[1], 'OK!', () => afterClue(true));
  }
}
function afterClue(decoy) {
  const n = foundClues().length, k = C.clues.length;
  $('#s-myst').classList.toggle('ready', allFound());
  if (allFound()) pipSay('You found ALL the clues! 🎉 Look at your clues 📒. Who matches them all? Tap who did it! 👇');
  else if (n === 0) pipSay(decoy ? 'Keep looking! Tap other things. 🔍' : '');
  else pipSay(`${n} of ${k} clues found! Keep looking! 🔍`);
}
function tapSuspect(i) {
  if (!allFound()) { P3.sfx(330, 0.12); return pipSay(`Find all the clues first! ${C.clues.length - foundClues().length} more to go. 🔍`); }
  if (R.out.has(i)) { P3.sfx(330, 0.12); return pipSay(`${C.suspects[i].name.split(' ')[0]} already said "Not me!" Try someone else. 🤔`); }
  const s = C.suspects[i];
  if (i === C.culprit) return win();
  R.wrong++; P3.buzz();
  const ci = C.clues.findIndex(c => !D.matches(s, c));
  fadeOut(i);
  P3.popup(s.a.e, `"Not me!" says <b>${s.name}</b>. ${D.why(s, C.clues[ci])}`, 'OK!', () => pipSay('Look at your clues 📒 again. Who matches them all? 👇'));
}
function fadeOut(i) { R.out.add(i); setOpacity(susObjs[i], 0.22); document.querySelector(`#sus-names span[data-i="${i}"]`).classList.add('out'); }
function hint() {
  P3.sfx(520, 0.08);
  if (!allFound()) {
    const un = C.spots.map((_, i) => i).filter(i => C.spots[i].clue != null && !R.found.has(i)), i = pick(un), sp = C.spots[i];
    spotObjs[i].userData.nudge = 0;
    const p = spotObjs[i].position; P3.cam.goal.set(p.x * 0.6, 2.2, p.z * 0.5 - 0.5);
    return pipSay(`Try tapping the ${sp.kind === 'wit' ? sp.name.split(' ').pop().toLowerCase() : sp.n}! 👀`);
  }
  const s = C.suspects.find((s, i) => i !== C.culprit && !R.out.has(i));
  if (s) { const i = C.suspects.indexOf(s), ci = C.clues.findIndex(c => !D.matches(s, c)); fadeOut(i); return pipSay(`Look! ${D.why(s, C.clues[ci])} So it was not ${s.name.split(' ')[0]}.`); }
  pipSay(`Only ${C.suspects[C.culprit].name} matches all the clues! Tap them! 👇`);
}
function win() {
  const s = C.suspects[C.culprit], stars = Math.max(1, 3 - R.wrong);
  const before = D.rankFor(save.solved);
  save.solved++; save.stars += stars; save.level++; persist();
  const now = D.rankFor(save.solved);
  if (save.sound) Music.jingle(); P3.confetti(C.crime.e);
  susObjs[C.culprit].userData.happy = 0;
  const st = STICKERS.add(s, C.crime, stars, save.level - 1, !!C.shadow);
  const stickerLine = st.isNew ? `<br>📖 <b>New sticker!</b> ${s.name.split(' ')[0]} is in your sticker book (${st.caught} of 10).`
    : `<br>📖 Sticker added! You've caught ${s.a.kind === 'Mouse' ? 'mice' : s.a.kind.toLowerCase() + 's'} ${st.count} times.`;
  P3.popup(`<div class="win-pic">${STICKERS.stickerImg(s)}<span class="win-crime">${C.crime.e}</span>${st.isNew ? '<span class="new-badge">NEW!</span>' : ''}</div>`,
    (C.shadow ? `🦹 The Sneaky Shadow was <b>${s.name}</b> all along!` : `It was <b>${s.name}</b>!`) + ` "${C.crime.sorry}"<br><span style="font-size:34px">${'⭐'.repeat(stars)}${'<span style="opacity:.25">⭐</span>'.repeat(3 - stars)}</span>` + stickerLine + (now !== before ? `<br>🎖️ New rank: <b>${now[2]} ${now[1]}</b>!` : ''),
    'Next case ➡', startCase);
}

// ---------------- tapping + animation ----------------
function tap(x, y) {
  if (!$('#pop').hidden) return;
  // 1) any clue object along the ray counts, even if a wall or the floor is in front of it
  const hit = P3.pick3(x, y, scene).find(h => h.object.userData.spot != null);
  let i = hit ? hit.object.userData.spot : null;
  // 2) a near miss counts too: the object whose centre is closest on screen, within ~70px
  if (i == null) {
    let best = 70;
    spotObjs.forEach((o, k) => {
      const [sx, sy] = P3.screenOf(o.userData.hitM || o, 0), d = Math.hypot(sx - x, sy - y);
      if (d < best) { best = d; i = k; }
    });
  }
  P3.tapLog(`tap ${Math.round(x)},${Math.round(y)} -> ${i == null ? 'nothing' : (C.spots[i].n || C.spots[i].name)}`);
  if (i == null) return P3.puff(x, y);
  tapSpot(i);
}
function hover(x, y) {
  const hit = P3.pick3(x, y, scene)[0];
  const i = hit && hit.object.userData.spot;
  return i != null && !(P3.$('#pop').hidden === false) ? spotObjs[i] : null;
}
function update(dt, t) {
  spotObjs.forEach(o => {
    const u = o.userData;
    if (u.fly) o.position.y = u.baseY + Math.sin(t * 2 + u.phase) * 0.25;
    else if (C && C.spots[spotObjs.indexOf(o)].kind === 'wit') o.rotation.z = Math.sin(t * 3 + u.phase) * 0.08;
    if (u.hop != null) { u.hop += dt; o.position.y = (u.fly ? o.position.y : u.baseY) + Math.max(0, Math.sin(u.hop * 10)) * 0.4 * Math.max(0, 1 - u.hop * 2); if (u.hop > 0.6) u.hop = null; }
    if (u.nudge != null) { u.nudge += dt; o.rotation.z = Math.sin(u.nudge * 18) * 0.25 * Math.max(0, 1 - u.nudge / 1.6); if (u.nudge > 1.6) { u.nudge = null; o.rotation.z = 0; } }
  });
}
function extraRender(dt, t) {
  susObjs.forEach((o, i) => {
    const u = o.userData;
    const out = R.out.has(i), lift = $('#s-myst').classList.contains('ready') && !out ? Math.max(0, Math.sin(t * 5 + i * 1.3)) * 0.12 : 0;
    P3.animate(o, { happy: u.happy, sad: out, phase: i * 1.7, lift }, t, dt);
    if (u.happy != null) { u.happy += dt; o.rotation.y += dt * 4; }
  });
  r2.render(sc2, cam2);
}
const mode = { scene, update, extraRender, resize: () => sizeStrip() };
function enter() {
  P3.cam.lim = { az: [-0.8, 0.8], pol: [0.55, 1.35], r: [12, 36] };
  P3.cam.onZoom = null;
  P3.onTap(tap); P3.onHover(hover); P3.setMode(mode);
  $('#m-hint').onclick = hint;
  startCase();
  requestAnimationFrame(sizeStrip);
}
return { enter, get C() { return C; }, R, tapSpot, tapSuspect, hint, spotObjs, susObjs: () => susObjs, scene, sizeStrip, place3 };
})();
