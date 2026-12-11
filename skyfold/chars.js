// Skyfold characters: 4 save slots (each its own progress), the title list, the creation screen with a live preview, and test mode.
// Saved in localStorage 'skyfold-chars'. The old single save (skyfold-v1 prog) moves into slot 1 once.
window.CHARS = (() => {
  const KEY = 'skyfold-chars', N = 4, $ = s => document.querySelector(s);
  // two body types (John: pick gender), each with its own hair styles and default outfit
  const BODIES = [['f', 'Female'], ['m', 'Male']];
  const STYLES = { f: [['long', 'Long'], ['bun', 'Bun'], ['bob', 'Bob'], ['tufted', 'Tufted']], m: [['tufted', 'Tufted'], ['short', 'Short'], ['spiky', 'Spiky'], ['swept', 'Swept']] };
  const ALLSTYLES = [...STYLES.f, ...STYLES.m].map(x => x[0]);
  const HAIR = [0x6b4a3a, 0x2b2230, 0xe8c26a, 0xb5482e, 0xe88fb0, 0x4a6fb5, 0xeae6f0];
  const SKIN = [0xffd9b8, 0xf1c08f, 0xd49a6a, 0xa8714a, 0x7a4e32];
  const OUTFIT = [0x4aa3c9, 0xd0544a, 0x5aa64a, 0x8a5ac9, 0xe0a83a, 0xe07aa8, 0x5a6478];
  const TESTJOBS = ['bladeguard', 'sparkweaver', 'windrunner'];
  const DEV = /[?&]dev\b/.test(location.search);   // Test mode only shows with ?dev in the link (John: no test options in the normal game)
  const DEFOUT = { f: OUTFIT[5], m: OUTFIT[0] }, DEFSTYLE = { f: 'long', m: 'tufted' };
  const DEFLOOK = { body: 'm', style: 'tufted', hair: HAIR[0], skin: SKIN[0], outfit: OUTFIT[0] };
  const deflook = b => ({ ...DEFLOOK, body: b, style: DEFSTYLE[b], outfit: DEFOUT[b] });
  const hex = c => '#' + c.toString(16).padStart(6, '0');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- storage ----------
  let D = { v: 1, active: -1, slots: Array(N).fill(null) };
  function read() {
    let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    if (raw && Array.isArray(raw.slots)) { D = { v: 1, active: Number.isInteger(raw.active) ? raw.active : -1, slots: Array.from({ length: N }, (_, i) => clean(raw.slots[i])) }; return true; }
    return false;
  }
  function clean(s) {
    if (!s || typeof s !== 'object') return null;
    const lk = s.look || {}, pick = (v, arr) => arr.includes(v) ? v : arr[0];
    return { name: String(s.name || 'Novice').slice(0, 14), look: { body: lk.body === 'f' ? 'f' : 'm', style: ALLSTYLES.includes(lk.style) ? lk.style : 'tufted', hair: pick(lk.hair, HAIR), skin: pick(lk.skin, SKIN), outfit: pick(lk.outfit, OUTFIT) },
      prog: s.prog && typeof s.prog === 'object' ? s.prog : null, test: !!s.test, t: +s.t || 0 };
  }
  function write(data = D) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (e) { return false; }
  }
  // first run with characters: the old save becomes slot 1 so nothing is lost
  function init(oldProg) {
    if (read()) return;
    if (oldProg && typeof oldProg === 'object' && (oldProg.lv > 1 || oldProg.jlv > 1 || oldProg.job || oldProg.loot)) D.slots[0] = { name: 'Novice', look: { ...DEFLOOK }, prog: oldProg, test: false, t: Date.now() };
    write();
  }
  // Publish the entire import only after the single storage write succeeds.
  function importSlots(entries) {
    const slots = D.slots.slice();
    for (const [i, s] of entries) {
      if (!Number.isInteger(i) || i < 0 || i >= N || !s) return false;
      slots[i] = clean({ ...s, t: Date.now() });
    }
    if (!write({ ...D, slots })) return false;
    D.slots = slots;
    return true;
  }
  const importSlot = (i, s) => importSlots([[i, s]]);
  const active = () => D.active >= 0 ? D.slots[D.active] : null;
  function saveProg(p) { const s = active(); if (!s) return; s.prog = p; s.t = Date.now(); write(); }

  // ---------- look on the rig ----------
  let H = null;
  function hairRig() {
    if (H) return H; const r = PLAYER.rig; if (!r) return null;
    const parts = r.head.children.filter(m => m.isMesh && m.material === r.mats.hair && m !== r.fringe && m !== r.hairBack);
    const add = (geo, mat, par, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.visible = false; par.add(m); return m; };
    const bun = add(new THREE.SphereGeometry(0.12, 12, 10), r.mats.hair, r.head, 0, 0.2, -0.2);
    const tail = add(new THREE.SphereGeometry(0.13, 12, 10), r.mats.hair, r.head, 0, -0.3, -0.2); tail.scale.set(1, 1.9, 0.7);
    const spikes = [[-0.15, 0.25, 0.08, 0.7, 0.3], [-0.03, 0.31, 0.06, 0.1, 0.35], [0.11, 0.28, 0.06, -0.55, 0.3], [-0.2, 0.17, -0.06, 1.1, -0.3], [0.2, 0.17, -0.06, -1.1, -0.3], [-0.08, 0.27, -0.12, 0.4, -0.6], [0.08, 0.27, -0.12, -0.4, -0.6], [0, 0.17, -0.24, 0, -1.2]].map(([x, y, z, rz, rx]) => { const m = add(new THREE.ConeGeometry(0.08, 0.26, 8), r.mats.hair, r.head, x, y, z); m.rotation.set(rx, 0, rz); return m; });   // spikes all round the head
    // face: brows on the male face
    const brows = [-1, 1].map(sd => { const m = add(new THREE.BoxGeometry(0.07, 0.018, 0.02), r.mats.hair, r.head, 0.1 * sd, 0.085, 0.24); m.rotation.z = 0.12 * sd; return m; });
    H = { locks: parts.filter(m => Math.abs(m.position.x) > 0.2), back: r.hairBack, fringe: r.fringe, bun, tail, spikes, brows, bs: r.hairBack.scale.clone(), bp: r.hairBack.position.clone(),
      fs: r.fringe.scale.clone(), fp: r.fringe.position.clone(), ts: r.torso.scale.clone(), ks: r.skirt.scale.clone() };
    H.lockS = H.locks.map(m => m.scale.clone()); H.lockP = H.locks.map(m => m.position.clone());
    return H;
  }
  function applyLook(lk) {
    lk = lk || DEFLOOK; if (window.JOBS && JOBS.setOutfit) JOBS.setOutfit({ hair: lk.hair, skin: lk.skin, tunic: lk.outfit });
    const h = hairRig(); if (!h) return; const r = PLAYER.rig, f = lk.body === 'f';
    h.back.scale.copy(h.bs); h.back.position.copy(h.bp); h.back.visible = true; h.fringe.scale.copy(h.fs); h.fringe.position.copy(h.fp);
    for (const m of [h.bun, h.tail, ...h.spikes]) m.visible = false; h.bun.scale.setScalar(1);
    h.locks.forEach((m, i) => { m.visible = true; m.scale.copy(h.lockS[i]); m.position.copy(h.lockP[i]); });
    const st = lk.style;
    // every style is built only from its own pieces on a smooth scalp (John: no shared base hair, so each style reads apart)
    h.back.visible = st === 'long' || st === 'bob'; r.shag.visible = st === 'tufted'; r.ahogeOn = st === 'tufted';
    if (st === 'short') { h.fringe.scale.set(h.fs.x, h.fs.y * 0.6, h.fs.z); h.fringe.position.y += 0.03; h.locks.forEach(m => { m.visible = false; }); }   // a neat crop
    else if (st === 'long') { h.back.scale.set(h.bs.x * 1.05, h.bs.y * 1.25, h.bs.z); h.back.position.y -= 0.05; h.locks.forEach(m => { m.scale.y *= 2.1; m.position.y -= 0.08; }); }   // long straight hair down the back
    else if (st === 'bun') { h.bun.visible = true; h.bun.scale.setScalar(1.3); h.fringe.scale.set(h.fs.x, h.fs.y * 0.7, h.fs.z); h.locks.forEach(m => { m.scale.multiplyScalar(0.4); m.position.y += 0.1; }); }   // pulled up into a big top bun
    else if (st === 'bob') { h.back.scale.set(h.bs.x * 1.15, h.bs.y * 0.8, h.bs.z * 1.05); h.back.position.y += 0.03; h.locks.forEach(m => { m.scale.set(1.7 * m.scale.x, 0.6 * m.scale.y, 1.5 * m.scale.z); m.position.y += 0.05; }); }   // chin-length and full
    else if (st === 'tufted') { h.locks.forEach(m => { m.scale.x *= 0.75; m.scale.y *= 0.55; m.position.y += 0.06; }); }   // tousled locks all round plus the ahoge
    else if (st === 'spiky') { h.spikes.forEach(m => { m.visible = true; }); h.fringe.scale.set(h.fs.x, h.fs.y * 0.75, h.fs.z); h.locks.forEach(m => { m.scale.multiplyScalar(0.6); m.position.y += 0.05; }); }
    else if (st === 'swept') { h.fringe.scale.set(h.fs.x * 1.2, h.fs.y * 1.35, h.fs.z * 1.15); h.fringe.position.x = 0.04; h.fringe.position.y += 0.02; h.locks[0] && (h.locks[0].visible = false); h.locks[1] && h.locks[1].scale.multiplyScalar(0.7); }   // a side-swept fringe
    // body: female narrower shoulders and a flared longer tunic; male broader, a shorter hem, brows
    r.torso.scale.x = h.ts.x * (f ? 0.92 : 1.08); r.torso.scale.z = h.ts.z * (f ? 0.95 : 1.02);
    r.skirt.scale.set(h.ks.x * (f ? 1.1 : 0.98), h.ks.y * (f ? 1.2 : 0.8), h.ks.z * (f ? 1.04 : 0.98));
    r.armL.position.x = f ? 0.235 : 0.262; r.armR.position.x = -r.armL.position.x;
    h.brows.forEach(m => { m.visible = false; }); r.faceRow = f ? 0 : 1;   // brows and lashes are drawn in the face atlas (player.js): row 1 is the male face
  }

  // ---------- title list and creation screen ----------
  let api = null, C = null;   // C: the creation state while the screen is open
  const jobName = p => { const j = p && window.JOBS && JOBS.JOBS[p.job]; return j ? j.name : 'Novice'; };
  function list() {
    const el = $('#slots'); if (!el) return;
    el.innerHTML = D.slots.map((s, i) => s
      ? `<div class="slot"><button class="sl-play" data-play="${i}"><b>${esc(s.name)}</b><small>${s.look.body === 'f' ? 'Female' : 'Male'} &middot; Lv ${esc((s.prog && s.prog.lv) || 1)} ${jobName(s.prog)}${s.test ? ' &middot; test' : ''}</small></button><button class="sl-del" data-del="${i}" aria-label="Delete">&#128465;</button></div>`
      : `<div class="slot"><button class="sl-new" data-new="${i}">+ New character</button></div>`).join('');
  }
  let delArm = -1, delT = 0;
  function onList(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.play !== undefined) { load(+d.play); return; }
    if (d.new !== undefined) { openCreate(+d.new); return; }
    if (d.del !== undefined) {
      const i = +d.del;
      if (delArm === i && performance.now() - delT < 4000) { D.slots[i] = null; if (D.active === i) D.active = -1; write(); delArm = -1; list(); AUDIO.play('click'); return; }
      delArm = i; delT = performance.now(); b.textContent = 'Delete?'; b.classList.add('arm'); AUDIO.play('click');
    }
  }
  function toTown() { const w = WORLD.WAKE; if (!w) return; PLAYER.place(w.x, w.z, w.yaw); CAMERA.set(w.yaw, 14 * Math.PI / 180); }
  function load(i) {
    const s = D.slots[i]; if (!s) return;
    D.active = i; write(); applyLook(s.look); COMBAT.restore(s.prog || {}); applyLook(s.look);
    if (!s.test) toTown();   // positions aren't saved: every character comes back by the Waystone (test mode keeps the old start)
    api.play();
  }
  function openCreate(i) {
    const used = new Set(D.slots.filter(Boolean).map(s => s.name));
    let n = 1; while (used.has(`Hero ${n}`)) n++;
    C = { i, name: `Hero ${n}`, look: deflook('f'), test: false, job: 'bladeguard', t: 0 };
    $('#title').hidden = true; $('#create').hidden = false; document.body.classList.add('creating');
    api.preview(true); draw(); applyLook(C.look);
  }
  function closeCreate() {
    C = null; $('#create').hidden = true; document.body.classList.remove('creating'); api.preview(false);
    JOBS.previewJob(null); $('#title').hidden = false; list();
  }
  const sw = (k, arr) => `<div class="sw">${arr.map(c => `<button data-k="${k}" data-v="${c}" class="${C.look[k] === c ? 'on' : ''}" style="background:${hex(c)}" aria-label="${k}"></button>`).join('')}</div>`;
  function draw() {
    const el = $('#create .panel');
    el.innerHTML = `<h2>New character</h2>
      <label class="cname">Name <input id="c-name" maxlength="14" value="${esc(C.name)}" autocomplete="off"></label>
      <div class="crow"><span>Body</span><div class="seg">${BODIES.map(([k, n]) => `<button data-body="${k}" class="${C.look.body === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="crow"><span>Hair</span><div class="seg">${STYLES[C.look.body].map(([k, n]) => `<button data-style="${k}" class="${C.look.style === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="crow"><span>Hair colour</span>${sw('hair', HAIR)}</div>
      <div class="crow"><span>Skin</span>${sw('skin', SKIN)}</div>
      <div class="crow"><span>Outfit</span>${sw('outfit', OUTFIT)}</div>
      ${DEV ? `<label class="chk ctest"><input id="c-test" type="checkbox" ${C.test ? 'checked' : ''}> Test mode <small>Lv 10, Job Lv 10, trial done, potions and gear</small></label>` : ''}
      ${C.test ? `<div class="seg cjobs">${TESTJOBS.map(k => `<button data-job="${k}" class="${C.job === k ? 'on' : ''}">${JOBS.JOBS[k].name}</button>`).join('')}</div>` : ''}
      <div class="cbtns"><button id="c-back" class="ghostbtn">Back</button><button id="c-go" class="primary">Start</button></div>`;
    $('#c-name').oninput = e => { C.name = e.target.value; };
    $('#c-name').onkeydown = e => e.stopPropagation();
  }
  function onCreate(e) {
    if (!C) return; const b = e.target.closest('button, input'); if (!b) return; const d = b.dataset;
    if (b.id === 'c-test') { C.test = b.checked; draw(); preview(); AUDIO.play('click'); return; }
    if (b.tagName !== 'BUTTON') return;
    if (d.body) { const o = C.look.body; C.look.body = d.body; if (!STYLES[d.body].some(x => x[0] === C.look.style)) C.look.style = DEFSTYLE[d.body]; if (C.look.outfit === DEFOUT[o]) C.look.outfit = DEFOUT[d.body]; }
    else if (d.style) C.look.style = d.style; else if (d.k) C.look[d.k] = +d.v; else if (d.job) C.job = d.job;
    else if (b.id === 'c-back') { AUDIO.play('click'); closeCreate(); return; }
    else if (b.id === 'c-go') { create(); return; }
    else return;
    AUDIO.play('click'); draw(); preview();
  }
  function preview() { applyLook(C.look); JOBS.previewJob(C.test ? C.job : null); }
  function create() {
    const i = C.i, name = (C.name || '').trim().slice(0, 14) || 'Hero', look = { ...C.look }, test = DEV && C.test, job = C.job;
    C = null; $('#create').hidden = true; document.body.classList.remove('creating'); api.preview(false); JOBS.previewJob(null);
    D.slots[i] = { name, look, prog: null, test, t: Date.now() }; D.active = i;
    COMBAT.restore({}); applyLook(look);
    if (test) {
      const S = COMBAT.S, LT = LOOT;
      S.lv = 10; JOBS.setJob(job); S.jlv = 10; S.trialWon = true;
      LT.add('red', 15); LT.add('blue', 15); LT.L.glints += 2000;
      // a Fine piece for each armor slot, worn
      for (const sl of ['head', 'armor', 'cape', 'boots', 'acc1']) {
        const id = Object.keys(GEAR.DEF).find(k => { const f = GEAR.info(k); return f.tier === 1 && (f.slot === sl || (sl === 'acc1' && f.slot === 'acc')); });
        if (id) { LT.add(id, 1); LT.equip(LT.L.gear.length - 1); }
      }
      COMBAT.derive(true);
    }
    D.slots[i].prog = COMBAT.progress(); write(); applyLook(look);
    if (!test) toTown();   // new characters start in Hearthrock by the Waystone
    api.play();
  }
  function bind(a) {
    api = a;
    $('#slots').addEventListener('click', onList);
    $('#create').addEventListener('click', onCreate);
    $('#create').addEventListener('pointerdown', e => e.stopPropagation());
    list();
  }
  return { init, bind, list, importSlots, importSlot, load, openCreate, closeCreate, saveProg, applyLook, active, creating: () => !!C, data: () => D, STYLES, BODIES, HAIR, SKIN, OUTFIT };
})();
