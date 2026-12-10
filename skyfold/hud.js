// Skyfold HUD: the stamina wheel beside the player, context prompts (keyboard or gamepad glyphs), summit pops and the respawn fade.
window.HUD = (() => {
  const $ = s => document.querySelector(s);
  const wheel = $('#wheel'), fill = $('#w-fill'), ghost = $('#w-ghost'), prompts = $('#prompts'), pop = $('#pop'), fade = $('#fade');
  const CIRC = 2 * Math.PI * 18;
  fill.style.strokeDasharray = ghost.style.strokeDasharray = CIRC;
  const H = { shown: 0, disp: 100, ghost: 100, ghostHold: 0, fullT: 9, flashT: 0, scale: 0.6, promptKey: '', x: 0, y: 0, cls: '' };
  const v = new THREE.Vector3(), r = new THREE.Vector3();
  const KB = { jump: 'Space', drop: 'C', sprint: 'Shift' }, PAD = { jump: 'A', drop: 'B', sprint: 'L3' };

  function update(dt, P, F, camera, renderPos, device) {
    // value rolls toward the real stamina; a white ghost shows what was just spent
    H.disp += (P.stam - H.disp) * (1 - Math.exp(-dt * 14));
    if (P.stam < H.ghost - 0.5) { H.ghostHold += dt; if (H.ghostHold > 0.35) H.ghost += (P.stam - H.ghost) * (1 - Math.exp(-dt * 6)); }
    else { H.ghost = P.stam; H.ghostHold = 0; }
    const full = P.stam >= F.stam - 0.01 && !P.exhausted;
    H.fullT = full ? H.fullT + dt : 0;
    const want = H.fullT < 0.5 ? 1 : 0;
    H.shown += (want - H.shown) * (1 - Math.exp(-dt * (want ? 16 : 6)));
    H.scale += ((want ? 1 : 0.7) - H.scale) * (1 - Math.exp(-dt * 12));
    const frac = Math.max(0, H.disp / F.stam), low = P.stam <= F.stLow;
    fill.style.strokeDashoffset = CIRC * (1 - frac);
    ghost.style.strokeDashoffset = CIRC * (1 - Math.max(frac, H.ghost / F.stam));
    H.flashT += dt;
    const cls = (P.exhausted ? 'tired ' : '') + (low ? 'low ' : '') + (low && !P.exhausted && (H.flashT * 6 | 0) % 2 ? 'flash' : '');
    if (cls !== H.cls) { wheel.setAttribute('class', cls); H.cls = cls; }
    // beside the player, on the camera's right, at chest height
    r.set(camera.matrixWorld.elements[0], 0, camera.matrixWorld.elements[2]).normalize();
    v.copy(renderPos).addScaledVector(r, 0.75).add({ x: 0, y: 1.15, z: 0 }).project(camera);
    const w = innerWidth, h = innerHeight, tired = P.exhausted ? 1 + Math.sin(H.flashT * 8) * 0.06 : 1;
    H.x = (v.x * 0.5 + 0.5) * w; H.y = (-v.y * 0.5 + 0.5) * h;
    wheel.style.opacity = H.shown.toFixed(3);
    wheel.style.transform = `translate(${(H.x - 27).toFixed(1)}px, ${(H.y - 27).toFixed(1)}px) scale(${(H.scale * tired).toFixed(3)})`;
    fade.style.opacity = P.fade.toFixed(3);
    // prompts for what the player can do right now
    const G = device === 'pad' ? PAD : KB, list = [];
    if (P.state === 'climb') list.push(['jump', 'Climb-jump'], ['drop', 'Let go']);
    else if (P.state === 'glide') list.push(['jump', 'Close glider']);
    else if (P.state === 'air' && P.hag >= F.glideMinH && !P.exhausted) list.push(['jump', 'Glide']);
    else if (P.state === 'ground' && P.exhausted) list.push(['', 'Out of breath...']);
    else if (P.dead) list.push(['', 'Fainted...']);
    const key = device + list.map(l => l.join(':')).join('|');
    if (key !== H.promptKey) {
      H.promptKey = key;
      prompts.innerHTML = list.map(([k, t]) => `<div>${k && device !== 'touch' ? `<kbd class="${device === 'pad' ? 'pad' : ''}">${G[k]}</kbd>` : ''}${t}</div>`).join('');
    }
  }
  function popup(title, sub) {
    pop.innerHTML = `${title}<small>${sub || ''}</small>`;
    pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on');
  }
  // ---------- combat HUD ----------
  const st = $('#stat'), hpI = $('#s-hp'), hpL = $('#s-hpl'), hpT = $('#s-hpt'), spI = $('#s-sp'), spT = $('#s-spt'), lvE = $('#s-lv'), jlE = $('#s-jl');
  const expI = $('#s-exp'), jexpI = $('#s-jexp'), bar = $('#skillbar'), ret = $('#reticle'), mobbars = $('#mobbars'), numsEl = $('#nums'), toast = $('#toast'), hurtv = $('#hurtv');
  const K = { lag: 1, txt: '', slots: [], tslots: [], mb: [], nums: [], toastT: 0, hv: 0, lockOn: false };
  const SKEY = ['1', '2', '3'], SPAD = ['Y', 'RB', 'LB'];
  function initCombat(C) {
    bar.innerHTML = C.BAR.map((k, i) => `<div class="sk"><kbd>${SKEY[i]}</kbd><b>${C.SKILLS[k].name}</b><small>${C.SKILLS[k].sp} SP</small><i class="cd"></i></div>`).join('');
    K.slots = [...bar.children]; K.tslots = [1, 2, 3].map(i => $('#ts' + i));
    K.tslots.forEach((b, i) => { b.innerHTML = `${C.SKILLS[C.BAR[i]].name.replace(' ', '<br>')}<i class="cd"></i>`; b.classList.add('sk'); });
    for (let i = 0; i < 24; i++) { const b = document.createElement('b'); b.style.opacity = 0; numsEl.appendChild(b); K.nums.push({ el: b, life: 0 }); }
  }
  const proj = (x, y, z, camera) => { v.set(x, y, z).project(camera); return v.z < 1 ? [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight] : null; };
  // a floating number or word at a world point: rises, pops, fades
  function num(x, y, z, text, cls = '') {
    const n = K.nums.find(q => q.life <= 0) || K.nums.reduce((a, b) => a.life < b.life ? a : b);
    Object.assign(n, { x: x + (Math.random() - 0.5) * 0.5, y, z: z + (Math.random() - 0.5) * 0.5, life: 0.9, max: 0.9, vy: 2.2 });
    n.el.textContent = text; n.el.className = cls;
  }
  function say(text) { toast.textContent = text; toast.classList.add('on'); K.toastT = 1.6; }
  const pct = (a, b) => Math.max(0, Math.min(1, b > 0 ? a / b : 0));
  function combat(dt, C, camera, device) {
    const S = C.S, f = pct(S.hp, S.maxHp);
    K.lag = f > K.lag ? f : K.lag + (f - K.lag) * (1 - Math.exp(-dt * 3));
    hpI.style.transform = `scaleX(${f.toFixed(4)})`; hpL.style.transform = `scaleX(${K.lag.toFixed(4)})`; spI.style.transform = `scaleX(${pct(S.sp, S.maxSp).toFixed(4)})`;
    const txt = `${Math.ceil(S.hp)}|${S.maxHp}|${Math.floor(S.sp)}|${S.maxSp}|${S.lv}|${S.jlv}`;
    if (txt !== K.txt) { K.txt = txt; hpT.textContent = `${Math.ceil(S.hp)} / ${S.maxHp}`; spT.textContent = `${Math.floor(S.sp)} / ${S.maxSp}`; lvE.textContent = `Lv ${S.lv}`; jlE.textContent = `Job ${S.jlv}`; st.querySelector('.hp').classList.toggle('low', f < 0.3); }
    expI.style.width = (pct(S.exp, C.needB(S.lv)) * 100).toFixed(2) + '%'; jexpI.style.width = (S.jlv >= 10 ? 100 : pct(S.jexp, C.needJ(S.jlv)) * 100).toFixed(2) + '%';
    // skill slots (desktop bar and touch buttons share the state)
    C.BAR.forEach((k, i) => {
      const sk = C.SKILLS[k], locked = S.jlv < sk.unlock, cd = (S.cd[k] || 0) / sk.cd, nosp = S.sp < sk.sp;
      for (const el of [K.slots[i], K.tslots[i]]) {
        if (!el) continue;
        const was = el._cd || 0; el._cd = cd; if (was > 0 && cd === 0) { el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); }
        el.classList.toggle('lock', locked); el.classList.toggle('nosp', nosp && !locked); el.dataset.need = `Job ${sk.unlock}`;
        el.style.setProperty('--cd', cd.toFixed(3));
      }
      const kb = K.slots[i].querySelector('kbd'), want = device === 'pad' ? SPAD[i] : SKEY[i]; if (kb.textContent !== want) kb.textContent = want;
    });
    // lock-on reticle and monster health bars
    const L = S.lock;
    const lp = L && proj(L.x, L.y + 0.6, L.z, camera); ret.classList.toggle('on', !!lp);
    if (lp) ret.style.transform = `translate(${lp[0].toFixed(1)}px, ${lp[1].toFixed(1)}px)`;
    const tl = $('#tlock'); if (tl) tl.classList.toggle('on', !!L);
    const ta = $('#tauto'); if (ta) ta.classList.toggle('on', S.auto); ret.classList.toggle('auto', S.auto && !!L);
    C.mobs.forEach((m, i) => {
      let e = K.mb[i]; if (!e) { e = K.mb[i] = document.createElement('div'); e.innerHTML = `${C.MOB.name} <span>Lv ${C.MOB.lv}</span><u><i></i></u>`; mobbars.appendChild(e); e._i = e.querySelector('i'); }
      const show = m.alive && (m.dmgT > 0 || m === L || m.aggro) && Math.hypot(m.x - camera.position.x, m.z - camera.position.z) < 30;
      const p = show && proj(m.x, m.y + 1.45, m.z, camera);
      e.style.display = p ? '' : 'none';
      if (p) { e.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`; e._i.style.width = (pct(m.hp, m.maxHp) * 100).toFixed(1) + '%'; }
    });
    for (const n of K.nums) {
      if (n.life <= 0) continue; n.life -= dt; n.vy -= dt * 4; n.y += n.vy * dt;
      const p = n.life > 0 && proj(n.x, n.y, n.z, camera), t = 1 - n.life / n.max;
      if (!p) { n.el.style.opacity = 0; continue; }
      const sc = t < 0.12 ? 0.6 + t / 0.12 * 0.7 : 1.3 - Math.min(0.3, (t - 0.12) * 1.5);
      n.el.style.opacity = Math.min(1, (1 - t) * 3).toFixed(3); n.el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
    }
    if (K.toastT > 0 && (K.toastT -= dt) <= 0) toast.classList.remove('on');
    K.hv *= Math.exp(-dt * 3); hurtv.style.opacity = Math.max(K.hv, f < 0.3 ? 0.25 + 0.15 * Math.sin(H.flashT * 5) : 0).toFixed(3);
  }
  function hurt(k = 1) { K.hv = Math.min(1, K.hv + 0.6 * k); st.classList.remove('hit'); void st.offsetWidth; st.classList.add('hit'); }
  return { H, K, update, popup, CIRC, initCombat, combat, num, say, hurt };
})();
