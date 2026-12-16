// Skyfold HUD: the stamina wheel beside the player, context prompts (keyboard or gamepad glyphs), summit pops and the respawn fade.
window.HUD = (() => {
  const $ = s => document.querySelector(s);
  const wheel = $('#wheel'), fill = $('#w-fill'), ghost = $('#w-ghost'), prompts = $('#prompts'), pop = $('#pop'), fade = $('#fade');
  const CIRC = 2 * Math.PI * 18;
  fill.style.strokeDasharray = ghost.style.strokeDasharray = CIRC;
  const H = { shown: 0, disp: 100, ghost: 100, ghostHold: 0, fullT: 9, flashT: 0, scale: 0.6, promptKey: '', x: 0, y: 0, cls: '' };
  const v = new THREE.Vector3(), r = new THREE.Vector3();
  const KB = { jump: 'Space', drop: 'C', sprint: 'Shift', attack: 'J / Click', talk: 'F' }, PAD = { jump: 'A', drop: 'B', sprint: 'RT', attack: 'X', talk: 'X' };

  function update(dt, P, F, camera, renderPos, device) {
    fitTrack(dt);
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
    if (H.talk && !P.dead && P.state === 'ground') list.push(['talk', H.talk]);   // town.js: someone to talk to
    else if (window.TOWN && TOWN.safe() && !P.dead) list.push(['', 'Safe zone']);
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
  const glE = $('#s-gl'), expI = $('#s-exp'), jexpI = $('#s-jexp'), bar = $('#skillbar'), ret = $('#reticle'), mobbars = $('#mobbars'), numsEl = $('#nums'), toast = $('#toast'), hurtv = $('#hurtv');
  const K = { lag: 1, txt: '', slots: [], tslots: [], mb: [], nums: [], toastT: 0, hv: 0, lockOn: false };
  const SKEY = ['1', '2', '3', '4'], SPAD = ['Y', 'RB', 'LB', 'LT'];
  // the skill bar follows the job and the page (job skills or Novice skills); rebuilt when either changes
  function buildBar(C) {
    const ids = JOBS.bar(); K.barKey = JOBS.barKey(); K.ids = ids;
    bar.querySelectorAll('.sk:not(.pot), .swap').forEach(e => e.remove());
    bar.insertAdjacentHTML('afterbegin', ids.map((k, i) => `<div class="sk${C.SKILLS[k].job ? ' job' : ''}"><kbd>${SKEY[i]}</kbd><b>${C.SKILLS[k].name}</b><small>${C.SKILLS[k].sp} SP</small><i class="cd"></i></div>`).join('')
      + (JOBS.hasJob() ? `<div class="swap"><kbd>E</kbd><small>${S0().page ? 'Job' : 'Novice'}</small></div>` : ''));
    K.slots = [...bar.querySelectorAll('.sk:not(.pot)')];
    K.tslots = [1, 2, 3, 4].map(i => $('#ts' + i)).filter(Boolean);
    K.tslots.forEach((b, i) => { const k = ids[i]; b.hidden = !k; if (k) b.innerHTML = `<span class="nm">${C.SKILLS[k].short || C.SKILLS[k].name}</span><i class="cd"></i>`; b.classList.add('sk'); b.classList.toggle('job', !!(k && C.SKILLS[k].job)); });
    const sw = $('#tswap'); if (sw) sw.hidden = !JOBS.hasJob();
  }
  let S0 = () => ({});
  function initCombat(C) {
    S0 = () => C.S;
    bar.innerHTML = ['red', 'blue'].map((id, i) => `<div class="sk pot ${id}"><kbd>${i + 5}</kbd><img src="${icon(id)}" alt=""><small class="n">0</small><i class="cd"></i></div>`).join('');
    buildBar(C);
    K.pots = [...bar.querySelectorAll('.pot')]; K.tpots = [$('#tpot1'), $('#tpot2')];
    K.tpots.forEach((b, i) => { if (b) { b.innerHTML = `<img src="${icon(i ? 'blue' : 'red')}" alt=""><small class="n">0</small><i class="cd"></i>`; b.classList.add('sk', 'pot'); } });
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
  // The meter fills to a gold release and drains during a blue counter window.
  const timing = $('#timing');
  function timingCue({ S, CHG, PERFECT }) {
    const charging = S.chg > 0.12;
    const counter = S.counter > 0;
    if (!charging && !counter) {
      if (!timing.hidden) timing.hidden = true;
      return;
    }
    timing.hidden = false;
    const action = S.chgFull ? 'Release!' : S.chg >= CHG.min ? 'Charging' : 'Hold';
    const label = counter ? (charging ? 'Counter · ' + action : 'Counter ready') : action;
    if (timing.firstChild.textContent !== label) timing.firstChild.textContent = label;
    timing.classList.toggle('counter', counter);
    timing.classList.toggle('full', S.chgFull);
    timing.lastChild.style.transform = 'scaleX(' + (charging ? S.chg / CHG.full : S.counter / PERFECT.counterT) + ')';
  }

  function combat(dt, C, camera, device) {
    timingCue(C);
    const S = C.S, f = pct(S.hp, S.maxHp);
    K.lag = f > K.lag ? f : K.lag + (f - K.lag) * (1 - Math.exp(-dt * 3));
    hpI.style.transform = `scaleX(${f.toFixed(4)})`; hpL.style.transform = `scaleX(${K.lag.toFixed(4)})`; spI.style.transform = `scaleX(${pct(S.sp, S.maxSp).toFixed(4)})`;
    const txt = `${Math.ceil(S.hp)}|${S.maxHp}|${Math.floor(S.sp)}|${S.maxSp}|${S.lv}|${S.jlv}`;
    if (txt !== K.txt) { K.txt = txt; const jn = JOBS.job().name; if (st.dataset.job !== jn) { st.dataset.job = jn; st.querySelector('.who').childNodes[1].textContent = ` ${jn} `; } hpT.textContent = `${Math.ceil(S.hp)} / ${S.maxHp}`; spT.textContent = `${Math.floor(S.sp)} / ${S.maxSp}`; lvE.textContent = `Lv ${S.lv}`; jlE.textContent = `Job ${S.jlv}`; st.querySelector('.hp').classList.toggle('low', f < 0.3); }
    expI.style.width = (pct(S.exp, C.needB(S.lv)) * 100).toFixed(2) + '%'; jexpI.style.width = (S.jlv >= JOBS.maxJ() ? 100 : pct(S.jexp, C.needJ(S.jlv)) * 100).toFixed(2) + '%';
    // skill slots (desktop bar and touch buttons share the state)
    if (K.barKey !== JOBS.barKey()) buildBar(C);
    K.ids.forEach((k, i) => {
      const sk = C.SKILLS[k], locked = JOBS.locked(sk), cd = (S.cd[k] || 0) / sk.cd, nosp = S.sp < sk.sp;
      for (const el of [K.slots[i], K.tslots[i]]) {
        if (!el) continue;
        const was = el._cd || 0; el._cd = cd; if (was > 0 && cd === 0) { el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); }
        const wrong = !locked && JOBS.canUse(sk); el.classList.toggle('lock', locked || !!wrong); el.classList.toggle('nosp', nosp && !locked && !wrong); el.dataset.need = wrong ? 'Weapon' : `Job Lv ${sk.unlock}`;
        el.style.setProperty('--cd', cd.toFixed(3));
        const ce = el.querySelector('.cd'), left = S.cd[k] || 0, tx = left > 0 ? (left < 1 ? left.toFixed(1) : String(Math.ceil(left))) : '';   // the countdown in seconds
        if (ce && ce.textContent !== tx) ce.textContent = tx;
      }
      const kb = K.slots[i].querySelector('kbd'), want = device === 'pad' ? SPAD[i] : SKEY[i]; if (kb.textContent !== want) kb.textContent = want;
    });
    const swk = bar.querySelector('.swap kbd'); if (swk) { const want = device === 'pad' ? 'L3' : 'E'; if (swk.textContent !== want) swk.textContent = want; }
    // the basic attack's recharge on the touch Attack button
    if (K.tatk === undefined) { K.tatk = document.querySelector('#tatk'); if (K.tatk) K.tatk.insertAdjacentHTML('beforeend', '<i class="cd"></i>'); }
    if (K.tatk) K.tatk.style.setProperty('--cd', (S.atkInt ? S.atkCd / S.atkInt : 0).toFixed(3));
    // potions (count and shared cooldown), Glints, Weakened, sitting
    const pcd = (LOOT.L.potCd || 0).toFixed(3);
    ['red', 'blue'].forEach((id, i) => { const n = LOOT.count(id); for (const el of [K.pots[i], K.tpots[i]]) { if (!el) continue; const nn = el.querySelector('.n'); if (nn.textContent !== String(n)) nn.textContent = n; el.classList.toggle('empty', !n); el.style.setProperty('--cd', pcd); }
      const kb = K.pots[i].querySelector('kbd'), want = device === 'pad' ? (i ? 'D→' : 'D←') : String(i + 5); if (kb.textContent !== want) kb.textContent = want; });
    const bt = JOBS.buffText(), gl = `${LOOT.L.glints} Glints${S.weak > 0 ? ' · Weakened' : ''}${S.sit ? ' · Resting' : ''}${bt ? ' · ' + bt : ''}`; if (gl !== K.gl) { K.gl = gl; glE.textContent = gl; glE.classList.toggle('weak', S.weak > 0); }
    // lock-on reticle and monster health bars
    const L = S.lock;
    const lp = L && proj(L.x, L.y + 0.6, L.z, camera); ret.classList.toggle('on', !!lp);
    if (lp) ret.style.transform = `translate(${lp[0].toFixed(1)}px, ${lp[1].toFixed(1)}px)`;
    const tl = $('#tlock'); if (tl) tl.classList.toggle('on', !!L);
    const ta = $('#tauto'); if (ta) ta.classList.toggle('on', S.auto); ret.classList.toggle('auto', S.auto && !!L);
    C.mobs.forEach((m, i) => {
      let e = K.mb[i]; if (!e) { e = K.mb[i] = document.createElement('div'); mobbars.appendChild(e); }
      const g = C.gapRaw(m), gc = g >= 8 ? 'deadly' : g >= 4 ? 'tough' : g <= -6 ? 'easy' : '';   // level gap colour: grey easy, orange tough, red deadly (skull)
      const nk = `${m.elite ? 'Elite ' : ''}${m.T.name}|${m.T.lv}|${gc}`; if (e._k !== nk) { e._k = nk; e.innerHTML = `${m.elite ? '<em>Elite</em> ' : ''}${m.T.name} <span>${gc === 'deadly' ? '\u2620 ' : ''}Lv ${m.T.lv}</span><u><i></i></u>`; e._i = e.querySelector('i'); e.className = (m.elite ? 'elite ' : '') + gc; }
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
  // the quest tracker never sits under touch buttons (John's phone screenshot): if it overlaps the right-hand button column, it moves left of it
  let ftT = 0;
  function fitTrack(dt) {
    if ((ftT -= dt) > 0) return; ftT = 0.5;
    const q = document.getElementById('qtrack'); if (!q || q.hidden) return;
    if (!document.body.classList.contains('touch')) { if (q.style.right) q.style.right = q.style.maxWidth = ''; return; }
    q.style.right = q.style.maxWidth = ''; const r = q.getBoundingClientRect(); let left = 1e9;
    for (const b of document.querySelectorAll('#touch .tb')) { const c = b.getBoundingClientRect(); if (!c.width) continue; if (c.right > r.left && c.left < r.right && c.bottom > r.top && c.top < r.bottom) left = Math.min(left, c.left); }
    if (left < 1e9) { q.style.right = (innerWidth - left + 8) + 'px'; q.style.maxWidth = Math.max(140, Math.min(260, left - 16 - innerWidth * 0.45)) + 'px'; }
  }
  // where a hit came from: a red arc on the screen edge, turned toward the attacker (dx, dz: attacker minus player; yaw: camera)
  let hdN = 0;
  function hurtDir(dx, dz, yaw) {
    if (Math.hypot(dx, dz) < 0.3) return;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), fwd = dx * fx + dz * fz, right = -dx * fz + dz * fx, a = Math.atan2(right, fwd);
    let box = document.getElementById('hurtdir'); if (!box) { box = document.createElement('div'); box.id = 'hurtdir'; document.body.appendChild(box); }
    const el = document.createElement('i'); el.style.setProperty('--a', a.toFixed(3) + 'rad'); box.appendChild(el); hdN++;
    setTimeout(() => { el.remove(); hdN--; }, 900); while (box.children.length > 4) box.firstChild.remove();
  }
  function hurt(k = 1) { K.hv = Math.min(1, K.hv + 0.6 * k); st.classList.remove('hit'); void st.offsetWidth; st.classList.add('hit'); }
  // ---------- bag screen: items, gear (with card slots) and stat points. The game pauses while it is open. ----------
  const bagEl = $('#bag');
  const B = { tab: 'bag', sel: null, gi: 0, open: false };
  const icon = id => { const t = LOOT.iconTex(id); return t.image._url || (t.image._url = t.image.toDataURL()); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const gname = g => esc(LOOT.ITEMS[g.id].name) + (g.r ? ` +${g.r}` : '');
  const gic = g => `<span class="ic"><img src="${icon(g.id)}" alt="">${g.r ? `<u class="rf">+${g.r}</u>` : ''}</span>`;
  function bagDraw(C) {
    const LT = LOOT, L = LT.L, I = LT.ITEMS, S = C.S, b = S.b || LT.bonus();
    let h = `<div class="bhead"><b><i class="ic glint"></i> ${L.glints} Glints</b>${window.TOWN ? `<button class="bwarp" data-do="warp" title="Warp to Hearthrock"><i class="ic home"></i> Warp home · ${TOWN.WARP_COST} ✦</button>` : ''}<button class="bx" data-do="close" aria-label="Close">✕</button></div>
      <div class="btabs">${['bag', 'gear', 'stats', ...(window.QUESTS ? ['quests'] : [])].map(t => `<button data-tab="${t}" class="${B.tab === t ? 'on' : ''}">${{ bag: 'Bag', gear: 'Gear', stats: 'Stats', quests: 'Quests' }[t]}</button>`).join('')}</div><div class="bbody">`;
    if (B.tab === 'bag') {
      const ids = Object.keys(L.inv).sort((a, b) => 'use card mat'.indexOf(I[a].kind) - 'use card mat'.indexOf(I[b].kind));
      h += ids.length ? `<div class="bgrid">${ids.map(id => `<button class="bit ${B.sel === id ? 'on' : ''}" data-sel="${id}" title="${esc(I[id].name)}"><img src="${icon(id)}" alt=""><i>${L.inv[id]}</i></button>`).join('')}</div>` : '<p class="bnone">Your bag is empty. Monsters drop things!</p>';
      const it = I[B.sel];
      if (it && L.inv[B.sel]) {
        h += `<div class="bdet"><b>${esc(it.name)}</b><p>${esc(it.desc)}</p>`;
        if (it.kind === 'use') h += `<button class="bact" data-use="${it.id}">Use</button>`;
        if (it.kind === 'card') { const free = L.gear.map((g, i) => [g, i]).filter(([g, i]) => g.cards.length < (I[g.id].slots || 0) && GEAR.fits(it.id, GEAR.info(g.id).slot)); h += `<p class="bnote">Fits: ${GEAR.fitNames(it.id)}. Slot it into (this is for good):</p>` + (free.length ? free.map(([g, i]) => `<button class="bact" data-card="${it.id}" data-gi="${i}">${gname(g)}</button>`).join('') : '<p class="bnote">No piece with a free, matching card slot.</p>'); }
        if (it.kind === 'mat') h += `<p class="bnote">Worth ${it.value} Glints at a shop (shops come later).</p>`;
        h += '</div>';
      }
    } else if (B.tab === 'gear') {
      const sg = L.gear[B.gi]; if (!sg) B.gi = L.eq.weapon;
      h += `<div class="bslots">${LT.SLOTS.map(sl => { const gi = L.eq[sl], g = gi === null ? null : L.gear[gi]; return `<button class="bslot ${g && B.gi === gi ? 'on' : ''}" ${g ? `data-gsel="${gi}" title="${gname(g)}"` : 'disabled'}><small>${LT.SLOTNAME[sl]}</small>${g ? `${gic(g)}<b class="t${(I[g.id].tier || 0)}">${gname(g)}</b>${g.cards.length ? `<em>${g.cards.length} card${g.cards.length > 1 ? 's' : ''}</em>` : ''}` : '<b class="dim">empty</b>'}</button>`; }).join('')}</div>`;
      const g = L.gear[B.gi];
      if (g) {
        const it = I[g.id], on = LT.eqKey(B.gi), inf = GEAR.refineInfo(g.id, g.r || 0), ok = GEAR.canUse(it);
        h += `<div class="bdet"><b class="t${it.tier || 0}">${gname(g)}</b> <small>${GEAR.TIERS[it.tier || 0].name} ${GEAR.info(g.id).type || GEAR.KINDNAME[GEAR.info(g.id).slot].toLowerCase()}</small><p>${esc(GEAR.statText(g.id, g.r || 0))}</p><p class="bnote">${esc(it.desc)}</p>
          <p class="bcards">${Array.from({ length: it.slots || 0 }, (_, k) => g.cards[k] ? `<span class="cs on">${esc(I[g.cards[k]].name)}<small>${esc(I[g.cards[k]].desc)}</small></span>` : '<span class="cs">Empty card slot</span>').join('')}</p>
          ${ok ? `<button class="bact" data-eq="${B.gi}">${on ? (on === 'weapon' ? 'Worn' : 'Take off') : 'Put on'}</button>` : `<p class="bnote bjob">${GEAR.jobOnly(g.id)}</p>`}
          ${inf ? `<p class="bnote">Refine it at Bram’s smithy in Hearthrock (+${inf.to}: ${inf.cost} ✦ and a material).</p>` : '<p class="bnote">Fully refined (+' + GEAR.MAXR + ').</p>'}</div>`;
      }
      h += `<p class="bnote">All your gear (tap one to look at it):</p><div class="blist">${L.gear.map((g, i) => { const it = I[g.id], on = LT.eqKey(i);
        return `<button class="bgear ${B.gi === i ? 'sel' : ''} ${on ? 'on' : ''} ${GEAR.canUse(it) ? '' : 'no'}" data-gsel="${i}" title="${gname(g)}">${gic(g)}<span><b class="t${it.tier || 0}">${gname(g)}</b><small>${esc(GEAR.statText(g.id, g.r || 0))}${it.slots ? ` · cards ${g.cards.length}/${it.slots}` : ''}</small></span>${on ? '<i>On</i>' : ''}</button>`; }).join('')}</div>`;
    } else if (B.tab === 'quests') {
      h += QUESTS.logHTML();
    } else {
      const pts = LT.points(S.lv);
      h += `<p class="bpts">${pts > 0 ? `<b>${pts}</b> point${pts > 1 ? 's' : ''} to spend` : 'No points left. You get 3 per level.'}</p><div class="bstats">${LT.STATS.map(([k, n, d]) => `<div class="bst"><span><b>${n} ${L.st[k]}</b><small>${d}</small></span><button data-raise="${k}" ${pts > 0 ? '' : 'disabled'} aria-label="Raise ${n}">+</button></div>`).join('')}</div>
        <div class="bsum"><span>Attack <b>${S.atk}</b></span><span>Defense <b>${Math.round(S.def)}</b></span><span>Max HP <b>${S.maxHp}</b></span><span>Max SP <b>${S.maxSp}</b></span><span>Hit <b>${Math.round(COMBAT.hitChance(null, b) * 100)}%</b></span><span>Critical <b>${Math.round(b.crit * 100)}% (x${b.critDmg.toFixed(2).replace(/0$/, '')})</b></span><span>Dodge <b>${Math.round(b.dodge * 100)}%</b></span><span>Attacks every <b>${(S.atkInt || C.ATK_BASE).toFixed(2)} s</b></span></div>`;
    }
    bagEl.querySelector('.panel').innerHTML = h + '</div>';
  }
  const HUD_say = t => say(t);
  function bag(on, C, changed) {
    B.open = on; bagEl.hidden = !on; if (!on) return;
    B.C = C; B.changed = changed; bagDraw(C);
  }
  bagEl.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || !B.C) return; const C = B.C, d = t.dataset; let ch = false, snd = 'click';
    if (d.do === 'close') { B.changed('close'); return; }
    if (d.do === 'warp') { const err = TOWN.warpHome(); if (err) { HUD_say(err); B.changed('deny'); } else B.changed('close'); return; }
    if (d.tab) { B.tab = d.tab; B.sel = null; }
    if (d.sel) B.sel = d.sel;
    if (d.use) { ch = C.usePotion(d.use); if (!ch) snd = 'deny'; else snd = 'potion'; }
    if (d.card) { ch = LOOT.slotCard(d.card, +d.gi); if (ch) { snd = 'equip'; B.sel = null; BLOG.add('rare', `Slotted ${LOOT.ITEMS[d.card].name}`); } }
    if (d.gsel) B.gi = +d.gsel;
    if (d.eq) { ch = LOOT.equip(+d.eq); snd = ch ? 'equip' : 'deny'; const g = LOOT.L.gear[+d.eq]; if (ch && g) BLOG.add('item', `Equip toggled: ${LOOT.ITEMS[g.id].name}`); }
    if (d.refine) { const g = LOOT.L.gear[+d.refine], r = LOOT.refine(+d.refine), nm = g && LOOT.ITEMS[g.id].name;
      if (!r || r.err) { snd = 'deny'; if (r) HUD_say(r.err); } else { ch = true; snd = r.ok ? 'rare' : 'deny'; BLOG.add(r.ok ? 'rare' : 'hurt', r.ok ? `${nm} is now +${r.r}!` : `Refine failed: ${nm} dropped to +${r.r}`); HUD_say(r.ok ? `${nm} +${r.r}!` : `It slipped back to +${r.r}`); } }
    if (d.raise) { ch = LOOT.raise(d.raise, C.S.lv); snd = ch ? 'equip' : 'deny'; if (ch) BLOG.add('level', `Raised ${d.raise}`); }
    if (ch) C.derive(false);
    B.changed(snd, ch); bagDraw(C);
  });
  return { H, K, B, update, popup, CIRC, initCombat, combat, num, say, hurt, hurtDir, bag };
})();
