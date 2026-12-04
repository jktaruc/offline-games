// Sunny Isle slice 2: animal friends and their quests. game.js calls QUESTS.init(api) once, then update() every frame.
// Friends are the Blender models in friends.js (window.FRIENDS). Quest state is saved in S.q.
(() => {
  'use strict';
  const W = window.WORLD;
  const TALK_R = 3.6, PICK_R = 1.8, SCALE = 1.3;

  // ---------------- the friends and what they need ----------------
  const DEFS = [
    { id: 'Pingo', emoji: '🐧', name: 'Pingo the Penguin', type: 'collect', item: 'fish', n: 3, where: 'sea', what: 'toy fish',
      ask: 'Oh no! My 3 toy fish floated out to sea! Can you swim out and find them?',
      thanks: 'My fishies! Thank you! You\'re a super swimmer! 🐟' },
    { id: 'Ribbit', emoji: '🐸', name: 'Prince Ribbit', type: 'collect', item: 'ball', n: 1, where: 'forest', what: 'golden ball',
      ask: 'Ribbit! I lost my golden ball while playing in the forest. Can you find it for me?',
      thanks: 'My golden ball! You\'re the best. Ribbit ribbit! 👑' },
    { id: 'Hoot', emoji: '🦉', name: 'Professor Hoot', type: 'collect', item: 'mushroom', n: 5, where: 'forest', what: 'red mushrooms',
      ask: 'Hoo-hoo! I\'m making mushroom soup. Could you find 5 red mushrooms in the forest?',
      thanks: 'Splendid! Now I can make my famous soup. Hoo hoo! 🍄' },
    { id: 'Prickles', emoji: '🦔', name: 'Prickles the Hedgehog', type: 'collect', item: 'apple', n: 4, where: 'meadow', what: 'apples',
      ask: 'I want to share apples with everyone! Can you find 4 apples in the flower meadow?',
      thanks: 'Yummy! Now there\'s an apple for every friend! 🍎' },
    { id: 'Dot', emoji: '🐥', name: 'Dot the Duck', type: 'collect', item: 'duckling', n: 3, where: 'ducklings', what: 'ducklings', follow: true,
      ask: 'Quack! My 3 little ducklings wandered off! Can you find them and bring them back to me?',
      thanks: 'My babies! Thank you for bringing them home! Quack quack! 💕' },
    { id: 'Shelly', emoji: '🐢', name: 'Shelly the Turtle', type: 'deliver', to: 'Hoot', what: 'birthday card',
      ask: 'I made a birthday card for Professor Hoot, but I\'m sooo slow. Could you take it to him? He lives by the lighthouse.',
      thanks: 'You gave Hoot my card? Thank you, little helper! 🐢💚',
      deliver: 'A birthday card from Shelly? How lovely! Please tell her thank you! 💌' },
  ];
  const byId = Object.fromEntries(DEFS.map(d => [d.id, d]));

  let A = null;                 // the game's api
  const P0 = () => A.player();
  const F = {};                 // friend id -> { def, g, piv, x, z, y, ry, happy, items: [] }
  const items = [];             // quest items in the world: { q, i, kind, x, z, y, mesh, follow }
  let dlgOpen = false, near = null, arrow = null, followers = [];
  const trail = [];             // recent player positions, for the ducklings to follow

  // ---------------- geometry from friends.js ----------------
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const geoCache = {};
  function partGeo(key, part) {
    if (geoCache[key]) return geoCache[key];
    const pos = new Int16Array(b64(part.pos)), nrm = new Int8Array(b64(part.nrm)), idx = new Uint16Array(b64(part.idx));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos, v => v / 1000), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(nrm, v => v / 127), 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return (geoCache[key] = g);
  }
  const matCache = {};
  const fmat = c => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: c }));
  function buildFriend(id, scale = SCALE) {
    const T = window.FRIENDS.friends[id], g = new THREE.Group(), body = new THREE.Group(), piv = { root: body };
    g.add(body);
    for (const k of ['head', 'armL', 'armR', 'legL', 'legR']) {
      if (!T.pivots[k]) continue;
      const p = new THREE.Group(); p.position.set(...T.pivots[k]); body.add(p); piv[k] = p;
    }
    T.parts.forEach((part, i) => {
      const m = new THREE.Mesh(partGeo(id + i, part), fmat(part.color));
      m.castShadow = true; (piv[part.pivot] || body).add(m);
    });
    g.scale.setScalar(scale);
    return { g, piv };
  }

  // ---------------- quest items (built in code) ----------------
  const M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
  function itemMesh(kind) {
    const g = new THREE.Group();
    const add = (geo, m, x = 0, y = 0, z = 0, s = [1, 1, 1], r = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(...s); o.rotation.set(...r); o.castShadow = true; g.add(o); return o; };
    if (kind === 'fish') {
      const o = M(0xff8a3c, { emissive: 0x401800 });
      add(new THREE.SphereGeometry(0.45, 10, 8), o, 0, 0, 0, [1, 0.7, 0.45]);
      add(new THREE.ConeGeometry(0.3, 0.4, 6), o, -0.55, 0, 0, [1, 1, 0.4], [0, 0, Math.PI / 2]);
      add(new THREE.SphereGeometry(0.07, 6, 4), M(0x222222), 0.25, 0.1, 0.18);
      add(new THREE.SphereGeometry(0.07, 6, 4), M(0x222222), 0.25, 0.1, -0.18);
    } else if (kind === 'ball') {
      add(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x806000, emissiveIntensity: 0.5 }), 0, 0.45);
    } else if (kind === 'mushroom') {
      add(new THREE.CylinderGeometry(0.13, 0.17, 0.4, 8), M(0xfaf3e0), 0, 0.2);
      add(new THREE.SphereGeometry(0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe2403a), 0, 0.38);
      for (let i = 0; i < 5; i++) { const a = i * 1.26; add(new THREE.SphereGeometry(0.06, 6, 4), M(0xffffff), Math.cos(a) * 0.24, 0.6, Math.sin(a) * 0.24); }
    } else if (kind === 'apple') {
      add(new THREE.SphereGeometry(0.35, 12, 10), M(0xe2403a, { emissive: 0x300000 }), 0, 0.35);
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 5), M(0x6b4a32), 0, 0.75);
      add(new THREE.SphereGeometry(0.1, 6, 4), M(0x4caf50), 0.1, 0.78, 0, [1, 0.4, 0.6]);
    } else if (kind === 'duckling') {
      return buildFriend('Dot', 0.42).g;
    }
    return g;
  }

  // deterministic spots for each quest's items, away from trees, stars and each other
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function spotsFor(def, taken) {
    const R = rng(def.id.length * 977 + def.n * 31), out = [];
    const clear = (x, z) => W.colliders.every(c => Math.hypot(c.x - x, c.z - z) > c.r + 1.4) && taken.every(t => Math.hypot(t.x - x, t.z - z) > 5) && W.trackDist(x, z) > 2.5;
    if (def.where === 'ducklings') return [[W.POND.x + 11, W.POND.z - 9], [W.HILL.x - 18, W.HILL.z + 20], [62, 46]].map(([x, z]) => {
      for (let k = 0; k < 60; k++) { const px = x + (R() - 0.5) * k * 0.4, pz = z + (R() - 0.5) * k * 0.4; if (W.height(px, pz) > 0.6 && clear(px, pz)) { const s = { x: px, z: pz, y: W.height(px, pz) }; taken.push(s); return s; } }
      return { x, z, y: Math.max(0, W.height(x, z)) };
    });
    for (let tries = 0; tries < 4000 && out.length < def.n; tries++) {
      let x, z;
      if (def.where === 'sea') { const a = 0.75 + R() * 1.6, r = W.coastR(a) + 3 + R() * 12; x = Math.cos(a) * r; z = Math.sin(a) * r; }
      else if (def.where === 'forest') { x = -85 + R() * 62; z = -75 + R() * 70; }
      else { x = 34 + R() * 42; z = -12 + R() * 48; }   // meadow
      const h = W.height(x, z);
      if (def.where === 'sea' ? h > -0.9 : (h < 1.1 || !clear(x, z))) continue;
      if (def.where === 'sea' && !taken.every(t => Math.hypot(t.x - x, t.z - z) > 7)) continue;
      const s = { x, z, y: def.where === 'sea' ? 0.15 : h }; out.push(s); taken.push(s);
    }
    return out;
  }

  // where each friend lives, and where they go once you've helped them
  function homes() {
    const pr = W.spots.pier, lh = W.spots.lighthouse, P = W.PLAZA;
    const ground = (x, z) => ({ x, z });
    return {
      Pingo: { x: pr.x, z: pr.z0 + 3, ry: Math.PI },
      Ribbit: { ...ground(W.POND.x + 13, W.POND.z + 2), ry: -Math.PI / 2 },
      Hoot: { ...ground(lh.x - 6, lh.z + 5), ry: 0.6 },
      Prickles: { ...ground(56, 20), ry: -1.2 },
      Dot: { ...ground(P.x + 9, P.z - 2), ry: -1.6 },
      Shelly: { ...ground(-62, 36), ry: 0.9 },
    };
  }
  const plazaSlot = id => { const i = DEFS.findIndex(d => d.id === id), a = i / DEFS.length * Math.PI * 2 + 0.4, P = W.PLAZA; return { x: P.x + Math.cos(a) * 6.5, z: P.z + Math.sin(a) * 6.5, ry: -a - Math.PI / 2 }; };

  // ---------------- state ----------------
  const st = id => A.S().q[id] || 'new';           // new | active | ready | done
  function sanitize(q) {
    const out = {};
    if (q && typeof q === 'object') for (const d of DEFS) if (['active', 'ready', 'done'].includes(q[d.id])) out[d.id] = q[d.id];
    return out;
  }
  function sanitizeGot(g) {
    const out = {};
    if (g && typeof g === 'object') for (const k of Object.keys(g)) if (/^(Pingo|Ribbit|Hoot|Prickles|Dot)\d$/.test(k) && g[k] === true) out[k] = true;
    return out;
  }
  const gotN = id => byId[id].type === 'collect' ? items.filter(it => it.q === id && A.S().qgot[it.key]).length : 0;

  function placeFriend(f) {
    const done = st(f.def.id) === 'done', spot = done ? plazaSlot(f.def.id) : f.home;
    f.x = spot.x; f.z = spot.z; f.ry = spot.ry; f.y = A.floorAt(f.x, f.z);
    f.g.position.set(f.x, f.y, f.z); f.g.rotation.y = f.ry;
  }

  function init(api) {
    A = api;
    const S = A.S(); S.q = sanitize(S.q); S.qgot = sanitizeGot(S.qgot);
    if (S.carry !== 'card' || st('Shelly') !== 'active') S.carry = null;
    if (!byId[S.active]) S.active = null;
    const H = homes(), taken = [...W.spots.stars, ...W.spots.shells];
    for (const d of DEFS) {
      const { g, piv } = buildFriend(d.id);
      A.scene.add(g);
      const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex('!'), depthTest: false }));
      bubble.scale.set(1.1, 1.1, 1); bubble.renderOrder = 10; A.scene.add(bubble);
      F[d.id] = { def: d, g, piv, home: H[d.id], bubble, happy: -9, phase: Math.random() * 6 };
      placeFriend(F[d.id]);
      taken.push({ x: H[d.id].x, z: H[d.id].z });
      if (d.type === 'collect') spotsFor(d, taken).forEach((s, i) => {
        const mesh = itemMesh(d.item); mesh.position.set(s.x, s.y, s.z); A.scene.add(mesh);
        items.push({ q: d.id, key: d.id + i, kind: d.item, ...s, mesh });
      });
    }
    // restore found items: hidden, following you (ducklings), or back home with Dot
    for (const it of items) {
      if (!S.qgot[it.key]) continue;
      if (it.kind !== 'duckling') it.mesh.visible = false;
      else if (st('Dot') === 'done') placeDucklingHome(it);
      else { it.follow = true; followers.push(it); it.x = P0().x; it.z = P0().z; }
    }
    // the guide arrow that floats over the player's head
    arrow = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 4), new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x806000 }));
    arrow.geometry.rotateX(Math.PI / 2); arrow.visible = false; A.scene.add(arrow);
    $('#talk').addEventListener('click', () => { A.audio(); talk(); });
    $('#dlg-ok').addEventListener('click', closeDialog);
    addEventListener('keydown', e => {
      if (!A.started()) return;
      if (dlgOpen && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE' || e.code === 'Escape')) { e.preventDefault(); e.stopImmediatePropagation(); closeDialog(); return; }
      if (!dlgOpen && (e.code === 'KeyE' || e.code === 'Enter') && near) { e.preventDefault(); talk(); }
    }, true);
    refresh();
  }

  // a round badge texture ("!", "★") drawn once on a canvas
  const texCache = {};
  function badgeTex(ch) {
    if (texCache[ch]) return texCache[ch];
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = ch === '★' ? '#4caf50' : '#ffc93c'; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
    x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke();
    x.fillStyle = '#fff'; x.font = 'bold 80px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 70);
    return (texCache[ch] = new THREE.CanvasTexture(c));
  }

  // ---------------- talking ----------------
  const $ = s => document.querySelector(s);
  let afterClose = null;
  function say(d, text, btn = 'OK!') {
    dlgOpen = true; A.setPaused(true);
    if (near) { const p = A.player(); p.ry = Math.atan2(near.x - p.x, near.z - p.z); }
    $('#dlg-face').textContent = d.emoji; $('#dlg-name').textContent = d.name; $('#dlg-text').textContent = text;
    $('#dlg-ok').textContent = btn; $('#dlg').hidden = false; $('#talk').hidden = true;
  }
  function closeDialog() {
    if (!dlgOpen) return;
    dlgOpen = false; $('#dlg').hidden = true; A.setPaused(false);
    const f = afterClose; afterClose = null; if (f) f();
    refresh();
  }
  function talk() {
    if (!near || dlgOpen) return;
    const d = near.def, S = A.S(), s = st(d.id);
    // delivering Shelly's card to Hoot comes first
    if (d.id === 'Shelly' ? false : S.carry === 'card' && d.id === byId.Shelly.to) {
      S.carry = null; S.q.Shelly = 'ready'; A.save(); A.sfx.star();
      say(d, byId.Shelly.deliver, 'You\'re welcome!'); near.happy = A.time();
      afterClose = () => A.toast('💌 Card delivered! Go back and tell Shelly.');
      return;
    }
    if (s === 'new') {
      S.q[d.id] = 'active'; S.active = d.id;
      if (d.type === 'deliver') S.carry = 'card';
      A.save(); A.sfx.shell();
      say(d, d.ask, d.type === 'deliver' ? 'I\'ll take it! 💌' : 'I\'ll help!');
      afterClose = () => A.toast(d.type === 'deliver' ? `💌 Take the card to ${byId[d.to].name}!` : `Find ${d.n} ${d.what}! Follow the yellow arrow ➜`);
    } else if (s === 'active') {
      S.active = d.id; A.save();
      say(d, d.type === 'deliver' ? `Please take my card to ${byId[d.to].name}. He lives by the lighthouse!` : `Did you find my ${d.what}? You have ${gotN(d.id)} of ${d.n}. Keep looking!`, 'OK!');
    } else if (s === 'ready') {
      S.q[d.id] = 'done'; if (S.active === d.id) S.active = null; A.save(); A.sfx.star();
      near.happy = A.time();
      if (d.follow) { for (const it of followers) it.home = true; followers = []; }
      say(d, d.thanks, 'Yay! 🎉');
      afterClose = () => {
        const n = DEFS.filter(x => st(x.id) === 'done').length;
        A.toast(n === DEFS.length ? '🎉 You helped ALL your friends! Everyone is at the village party!' : `🌟 New sticker: ${d.name}! (${n} of ${DEFS.length} friends helped)`);
        const f = F[d.id]; A.burst(f.x, f.y + 1.5, f.z, 0xffd23f); placeFriend(f); A.burst(f.x, f.y + 1.5, f.z, 0xffd23f);
        for (const it of items) if (it.q === d.id && it.kind === 'duckling') placeDucklingHome(it);
        A.hud();
      };
    } else {
      say(d, d.id === 'Hoot' ? 'Hoo! Thank you again, my friend. The soup was delicious!' : `Thank you for helping me! You're a great friend. ${d.emoji}`, 'OK!');
    }
  }

  function placeDucklingHome(it) {
    const f = F.Dot, i = Number(it.key.slice(-1)), a = f.ry + Math.PI + (i - 1) * 0.7;
    it.follow = false; it.mesh.visible = true;
    it.x = f.x + Math.sin(a) * 1.6; it.z = f.z + Math.cos(a) * 1.6; it.y = A.floorAt(it.x, it.z);
    it.mesh.position.set(it.x, it.y, it.z);
  }

  // ---------------- every frame ----------------
  function update(t, dt, P) {
    const S = A.S();
    // pick up quest items (only for quests you've accepted)
    for (const it of items) {
      if (S.qgot[it.key] || st(it.q) !== 'active') continue;
      if (Math.hypot(it.x - P.x, it.z - P.z) < PICK_R && Math.abs(it.y - P.y) < 3) {
        S.qgot[it.key] = true; A.sfx.shell();
        const d = byId[it.q], n = gotN(d.id);
        if (d.follow) { it.follow = true; followers.push(it); } else { A.burst(it.x, it.y + 0.6, it.z, 0xffd23f); it.mesh.visible = false; }
        if (n >= d.n) { S.q[d.id] = 'ready'; A.toast(`${d.follow ? '🐥' : '✨'} You found all ${d.n}! Go back to ${d.name}.`); }
        else A.toast(`${d.follow ? '🐥 A duckling is following you!' : '✨ Found one!'} ${n} of ${d.n}`);
        A.save(); refresh();
      }
    }
    // ducklings waddle along behind you
    trail.unshift({ x: P.x, z: P.z }); if (trail.length > 120) trail.pop();
    followers.forEach((it, i) => {
      const p = trail[Math.min(trail.length - 1, 14 + i * 12)];
      it.x += (p.x - it.x) * Math.min(1, dt * 6); it.z += (p.z - it.z) * Math.min(1, dt * 6);
      it.y = Math.max(A.floorAt(it.x, it.z), -0.3);
      it.mesh.position.set(it.x, it.y + Math.abs(Math.sin(t * 9 + i)) * 0.12, it.z);
      it.mesh.rotation.y = Math.atan2(P.x - it.x, P.z - it.z);
    });
    for (const it of items) if (!it.follow && it.mesh.visible) {
      if (it.kind === 'fish') { it.mesh.position.y = 0.15 + Math.sin(t * 2 + it.x) * 0.12; it.mesh.rotation.y = t * 0.8 + it.z; }
      else if (it.kind !== 'duckling') it.mesh.rotation.y = t * 1.5 + it.x;
    }
    // friends: breathe, look at you, wave when they need help, hop when happy
    near = null; let best = TALK_R;
    for (const id in F) {
      const f = F[id], d = Math.hypot(f.x - P.x, f.z - P.z), s = st(id), u = f.piv;
      if (d < best) { best = d; near = f; }
      const look = d < 10 ? Math.atan2(P.x - f.x, P.z - f.z) : f.ry;
      let dr = look - f.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); f.g.rotation.y += dr * Math.min(1, dt * 3);
      const hp = A.time() - f.happy, happy = hp < 2.5, wave = !happy && (s === 'new' || s === 'ready') && d < 12;
      u.root.scale.y = 1 + Math.sin(t * 2.2 + f.phase) * 0.025;
      u.root.position.y = happy ? Math.abs(Math.sin(hp * 9)) * 0.45 : 0;
      if (u.head) u.head.rotation.z = Math.sin(t * 1.4 + f.phase) * 0.08;
      if (u.armL) u.armL.rotation.z = happy ? 2.4 + Math.sin(hp * 12) * 0.3 : wave ? 2.3 + Math.sin(t * 9) * 0.45 : 0.1 + Math.sin(t * 2 + f.phase) * 0.05;
      if (u.armR) u.armR.rotation.z = happy ? -2.4 - Math.sin(hp * 12) * 0.3 : -0.1 - Math.sin(t * 2 + f.phase) * 0.05;
      const badge = s === 'new' || s === 'ready' || (id === 'Hoot' && S.carry === 'card');
      f.bubble.visible = badge;
      if (badge) { f.bubble.material.map = badgeTex(s === 'ready' || (id === 'Hoot' && S.carry === 'card') ? '★' : '!'); f.bubble.position.set(f.x, f.y + 3.2 + Math.sin(t * 3) * 0.12, f.z); }
    }
    $('#talk').hidden = !near || dlgOpen;
    if (near) $('#talk').innerHTML = `💬 Talk to ${near.def.emoji}<kbd>E</kbd>`;
    // the guide arrow points at the next thing to do
    const tg = target(P);
    arrow.visible = !!tg && Math.hypot(tg.x - P.x, tg.z - P.z) > 4 && !dlgOpen;
    if (arrow.visible) {
      arrow.position.set(P.x, P.y + 3.3 + Math.sin(t * 4) * 0.12, P.z);
      arrow.rotation.y = Math.atan2(tg.x - P.x, tg.z - P.z);
    }
  }

  // the active quest's next goal: the nearest item still to find, else the friend to go back to
  function target(P) {
    const S = A.S(), id = S.carry === 'card' ? 'Shelly' : S.active;
    if (!id) return null;
    const d = byId[id], s = st(id);
    if (S.carry === 'card') return F[d.to];
    if (s === 'ready' || s === 'active' && d.type === 'deliver') return F[id];
    if (s !== 'active') return null;
    let best = null, bd = Infinity;
    for (const it of items) if (it.q === id && !S.qgot[it.key]) { const dd = Math.hypot(it.x - P.x, it.z - P.z); if (dd < bd) { bd = dd; best = it; } }
    return best;
  }

  // HUD line for the active quest
  function refresh() {
    const S = A.S(), el = $('#quest');
    const id = S.carry === 'card' ? 'Shelly' : S.active, d = id && byId[id], s = id && st(id);
    if (!d || s === 'done') { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = S.carry === 'card' ? `💌 Take the card to ${byId[d.to].emoji}`
      : s === 'ready' ? `${d.emoji} Go back to ${d.name.split(' ')[0] === 'Prince' ? 'Ribbit' : d.name.split(' ')[0]}!`
      : `${d.emoji} ${gotN(id)}/${d.n} ${d.what}`;
  }

  // mini-map markers: friends, and the active quest's items
  function drawMap(ctx, toMap) {
    const S = A.S(); ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const id in F) { const f = F[id], [mx, mz] = toMap(f.x, f.z); ctx.fillText(f.def.emoji, mx, mz); const s = st(id); if (s === 'new' || s === 'ready') { ctx.fillStyle = s === 'new' ? '#ffc93c' : '#4caf50'; ctx.beginPath(); ctx.arc(mx + 6, mz - 6, 3, 0, 7); ctx.fill(); } }
    if (S.active && st(S.active) === 'active') for (const it of items) if (it.q === S.active && !S.qgot[it.key]) {
      const [mx, mz] = toMap(it.x, it.z); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a06c00'; ctx.beginPath(); ctx.arc(mx, mz, 2.6, 0, 7); ctx.fill(); ctx.stroke();
    }
  }

  // book section: one sticker per friend
  function bookHTML() {
    return DEFS.map(d => { const done = st(d.id) === 'done'; return `<div class="slot ${done ? 'got' : ''}">${done ? d.emoji : '?'}<small>${done ? d.name : 'Help a friend'}</small></div>`; }).join('');
  }
  const doneCount = () => DEFS.filter(d => st(d.id) === 'done').length;
  const colliders = () => Object.values(F).map(f => ({ x: f.x, z: f.z, r: 0.8 }));

  init.replace = () => { for (const id in F) placeFriend(F[id]); for (const it of items) if (it.kind === 'duckling') placeDucklingHome(it); };   // screenshots
  const focus = () => (dlgOpen && near ? near : null);
  window.QUESTS = { init, focus, update, drawMap, bookHTML, colliders, doneCount, DEFS, F, items, talk, closeDialog, target, sanitize,
    get near() { return near; }, get dlgOpen() { return dlgOpen; }, get followers() { return followers; } };
})();
