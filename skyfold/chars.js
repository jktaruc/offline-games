// Skyfold characters: 4 save slots (each its own progress), the title list, the creation screen with a live preview, and test mode.
// Saved in localStorage 'skyfold-chars'. The old single save (skyfold-v1 prog) moves into slot 1 once.
window.CHARS = (() => {
  const KEY = 'skyfold-chars', N = 4, $ = s => document.querySelector(s);
  const STYLES = [['tufted', 'Tufted'], ['short', 'Short'], ['long', 'Long'], ['bun', 'Bun']];
  const HAIR = [0x6b4a3a, 0x2b2230, 0xe8c26a, 0xb5482e, 0xe88fb0, 0x4a6fb5, 0xeae6f0];
  const SKIN = [0xffd9b8, 0xf1c08f, 0xd49a6a, 0xa8714a, 0x7a4e32];
  const OUTFIT = [0x4aa3c9, 0xd0544a, 0x5aa64a, 0x8a5ac9, 0xe0a83a, 0xe07aa8, 0x5a6478];
  const TESTJOBS = ['bladeguard', 'sparkweaver', 'windrunner'];
  const DEFLOOK = { style: 'tufted', hair: HAIR[0], skin: SKIN[0], outfit: OUTFIT[0] };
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
    return { name: String(s.name || 'Novice').slice(0, 14), look: { style: STYLES.some(x => x[0] === lk.style) ? lk.style : 'tufted', hair: pick(lk.hair, HAIR), skin: pick(lk.skin, SKIN), outfit: pick(lk.outfit, OUTFIT) },
      prog: s.prog && typeof s.prog === 'object' ? s.prog : null, test: !!s.test, t: +s.t || 0 };
  }
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* private mode */ } };
  // first run with characters: the old save becomes slot 1 so nothing is lost
  function init(oldProg) {
    if (read()) return;
    if (oldProg && typeof oldProg === 'object' && (oldProg.lv > 1 || oldProg.jlv > 1 || oldProg.job || oldProg.loot)) D.slots[0] = { name: 'Novice', look: { ...DEFLOOK }, prog: oldProg, test: false, t: Date.now() };
    write();
  }
  const active = () => D.active >= 0 ? D.slots[D.active] : null;
  function saveProg(p) { const s = active(); if (!s) return; s.prog = p; s.t = Date.now(); write(); }

  // ---------- look on the rig ----------
  let H = null;
  function hairRig() {
    if (H) return H; const r = PLAYER.rig; if (!r) return null;
    const parts = r.head.children.filter(m => m.isMesh && m.material === r.mats.hair && m !== r.fringe && m !== r.hairBack);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), r.mats.hair); bun.position.set(0, 0.2, -0.2); bun.castShadow = true; bun.visible = false; r.head.add(bun);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), r.mats.hair); tail.scale.set(1, 1.9, 0.7); tail.position.set(0, -0.3, -0.2); tail.castShadow = true; tail.visible = false; r.head.add(tail);
    H = { locks: parts.filter(m => Math.abs(m.position.x) > 0.2), back: r.hairBack, bun, tail, bs: r.hairBack.scale.clone(), bp: r.hairBack.position.clone() };
    H.lockS = H.locks.map(m => m.scale.clone()); H.lockP = H.locks.map(m => m.position.clone());
    return H;
  }
  function applyLook(lk) {
    lk = lk || DEFLOOK; if (window.JOBS && JOBS.setOutfit) JOBS.setOutfit({ hair: lk.hair, skin: lk.skin, tunic: lk.outfit });
    const h = hairRig(); if (!h) return;
    h.back.scale.copy(h.bs); h.back.position.copy(h.bp); h.back.visible = true; h.bun.visible = h.tail.visible = false;
    h.locks.forEach((m, i) => { m.visible = true; m.scale.copy(h.lockS[i]); m.position.copy(h.lockP[i]); });
    if (lk.style === 'short') { h.back.scale.multiplyScalar(0.85); h.locks.forEach(m => { m.visible = false; }); }
    else if (lk.style === 'long') { h.tail.visible = true; h.locks.forEach((m, i) => { m.scale.y *= 2; m.position.y -= 0.07; }); }
    else if (lk.style === 'bun') { h.bun.visible = true; h.locks.forEach(m => { m.scale.multiplyScalar(0.8); }); }
  }

  // ---------- title list and creation screen ----------
  let api = null, C = null;   // C: the creation state while the screen is open
  const jobName = p => { const j = p && window.JOBS && JOBS.JOBS[p.job]; return j ? j.name : 'Novice'; };
  function list() {
    const el = $('#slots'); if (!el) return;
    el.innerHTML = D.slots.map((s, i) => s
      ? `<div class="slot"><button class="sl-play" data-play="${i}"><b>${esc(s.name)}</b><small>Lv ${(s.prog && s.prog.lv) || 1} ${jobName(s.prog)}${s.test ? ' &middot; test' : ''}</small></button><button class="sl-del" data-del="${i}" aria-label="Delete">&#128465;</button></div>`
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
  function load(i) {
    const s = D.slots[i]; if (!s) return;
    D.active = i; write(); applyLook(s.look); COMBAT.restore(s.prog || {}); applyLook(s.look);
    api.play();
  }
  function openCreate(i) {
    const used = new Set(D.slots.filter(Boolean).map(s => s.name));
    let n = 1; while (used.has(`Hero ${n}`)) n++;
    C = { i, name: `Hero ${n}`, look: { ...DEFLOOK }, test: false, job: 'bladeguard', t: 0 };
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
      <div class="crow"><span>Hair</span><div class="seg">${STYLES.map(([k, n]) => `<button data-style="${k}" class="${C.look.style === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="crow"><span>Hair colour</span>${sw('hair', HAIR)}</div>
      <div class="crow"><span>Skin</span>${sw('skin', SKIN)}</div>
      <div class="crow"><span>Outfit</span>${sw('outfit', OUTFIT)}</div>
      <label class="chk ctest"><input id="c-test" type="checkbox" ${C.test ? 'checked' : ''}> Test mode <small>Lv 10, Job Lv 10, trial done, potions and gear</small></label>
      ${C.test ? `<div class="seg cjobs">${TESTJOBS.map(k => `<button data-job="${k}" class="${C.job === k ? 'on' : ''}">${JOBS.JOBS[k].name}</button>`).join('')}</div>` : ''}
      <div class="cbtns"><button id="c-back" class="ghostbtn">Back</button><button id="c-go" class="primary">Start</button></div>`;
    $('#c-name').oninput = e => { C.name = e.target.value; };
    $('#c-name').onkeydown = e => e.stopPropagation();
  }
  function onCreate(e) {
    if (!C) return; const b = e.target.closest('button, input'); if (!b) return; const d = b.dataset;
    if (b.id === 'c-test') { C.test = b.checked; draw(); preview(); AUDIO.play('click'); return; }
    if (b.tagName !== 'BUTTON') return;
    if (d.style) C.look.style = d.style; else if (d.k) C.look[d.k] = +d.v; else if (d.job) C.job = d.job;
    else if (b.id === 'c-back') { AUDIO.play('click'); closeCreate(); return; }
    else if (b.id === 'c-go') { create(); return; }
    else return;
    AUDIO.play('click'); draw(); preview();
  }
  function preview() { applyLook(C.look); JOBS.previewJob(C.test ? C.job : null); }
  function create() {
    const i = C.i, name = (C.name || '').trim().slice(0, 14) || 'Hero', look = { ...C.look }, test = C.test, job = C.job;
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
    api.play();
  }
  function bind(a) {
    api = a;
    $('#slots').addEventListener('click', onList);
    $('#create').addEventListener('click', onCreate);
    $('#create').addEventListener('pointerdown', e => e.stopPropagation());
    list();
  }
  return { init, bind, list, load, openCreate, closeCreate, saveProg, applyLook, active, creating: () => !!C, data: () => D, STYLES, HAIR, SKIN, OUTFIT };
})();
