// HUD and menus. Only the actions that the current animal can do right now are shown.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { SPECIES } from './species.js?v=91427e7741';
import { CAMP } from './ambient.js?v=91427e7741';
import { NEED_KEYS, NEED_LABEL } from './needs.js?v=91427e7741';
import { SENSE } from './senses.js?v=91427e7741';
import { FOOD, eats } from './resources.js?v=91427e7741';
import { LIFE } from './life.js?v=91427e7741';
import { SKILLS, skillLevel, NOTES, MASTERY, tierOf } from './progress.js?v=91427e7741';

const $ = id => document.getElementById(id);
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const STATE_LABEL = { fly: 'Flying', approach: 'Landing', perch: 'Perched', hang: 'Hanging', ground: 'On the ground', climb: 'Climbing', swim: 'Swimming', pounce: 'Pouncing' };
const WARN = { health: 'You’re worn out. Rest somewhere safe, and eat and drink.', water: 'Thirsty: find water', food: 'Hungry: find food', safety: 'You feel exposed. Get somewhere safer.', energy: 'Tired. Rest on a branch.', energyDuck: 'Tired. Rest quietly on the water.' };

export class HUD {
  constructor(g) {
    this.g = g; this.v = new THREE.Vector3(); this.acc = 0; this.mapAcc = 0; this.prompt = ''; this.marks = []; this.markUntil = 0;
    $('marker').addEventListener('click', e => { e.preventDefault(); const a = this.g.animal; if (a.pounceTarget && a.state === 'perch') this.g.pounceAt(); else if (this.g.target) a.act('perchAt', { site: this.g.target }); });
    $('needs').innerHTML = NEED_KEYS.map(k => `<div class="nd" id="nd_${k}">${NEED_LABEL[k]}<i><b></b></i></div>`).join('');
    for (let i = 0; i < 14; i++) { const d = document.createElement('div'); d.className = 'smark'; d.hidden = true; $('marks').appendChild(d); this.marks.push(d); }
    this.buildMenu();
  }
  toast(t, ms = 2600) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), ms); }
  say(t) { if (t === this.prompt) return; this.prompt = t; $('prompt').textContent = t; $('prompt').classList.toggle('on', !!t); }
  showMarks(pts, secs = 7) { this.markPts = pts; this.markUntil = this.g.t + secs; }
  update(dt) {
    const g = this.g, a = g.animal, sp = a.species;
    // sense markers follow the scene every frame while they last
    const on = this.markPts && g.t < this.markUntil;
    this.marks.forEach((m, i) => { const p = on && this.markPts[i]; if (!p) { m.hidden = true; return; }
      this.v.set(p.x, p.y, p.z).project(g.camera); const x = (this.v.x + 1) / 2 * innerWidth, y = (1 - this.v.y) / 2 * innerHeight;
      if (this.v.z > 1 || x < 0 || x > innerWidth || y < 0 || y > innerHeight) { m.hidden = true; return; }
      m.hidden = false; m.className = 'smark ' + p.kind; m.style.transform = `translate(${x - 11}px,${y - 11}px)`; m.textContent = `${p.label} ${Math.round(Math.hypot(p.x - a.pos.x, p.z - a.pos.z))} m`; });
    this.acc += dt; if (this.acc < 0.1) return; this.acc = 0;
    // context buttons
    const acts = a.actions(), prim = acts.find(x => x.primary), land = acts.find(x => x.id === 'land' || x.id === 'hangnear' || x.id === 'den'), alt = acts.find(x => ['ground', 'clamber', 'climb', 'ashore', 'trunk', 'jumpdown'].includes(x.id) && !x.primary);
    const bp = $('bPrimary'); bp.querySelector('span').textContent = prim ? (a.state === 'ground' && a.hold > 0 ? `Flapping… ${Math.round(100 * a.hold / sp.flight.groundTakeoff.hold)}%` : prim.label) : ''; bp.hidden = !prim; bp.classList.toggle('dim', !!prim?.disabled);
    const bl = $('bLand'), food = g.food, kl = sp.hunter ? g.kookaLand() : null;   // at rest, the landing button becomes feed / drink (kookaburra: bash, swallow, look inside)
    if (kl) { bl.hidden = false; bl.classList.toggle('dim', kl === 'Bashing…'); bl.querySelector('span').textContent = kl; }
    else if (land) { bl.hidden = false; bl.querySelector('span').textContent = land.label + (g.target && a.state === 'fly' ? ` · ${Math.round(g.target._d)} m` : ''); bl.classList.toggle('dim', a.state === 'fly' && !g.target); }
    else if (food && !a.feedT) { bl.hidden = false; bl.classList.remove('dim'); bl.querySelector('span').textContent = FOOD[food.kind].verb; }
    else if (a.feedT) { bl.hidden = false; bl.classList.add('dim'); bl.querySelector('span').textContent = food?.kind === 'water' ? 'Drinking…' : 'Feeding…'; }
    else bl.hidden = true;
    const ba = $('bAlt'); ba.hidden = !alt; if (alt) ba.querySelector('span').textContent = alt.label;
    $('bCall').querySelector('span').textContent = sp.calls === 'screech' ? 'Screech' : 'Call';
    $('bSense').querySelector('span').textContent = SENSE[sp.id].label; $('bSense').classList.toggle('dim', g.t < (g.senseReady || 0));
    // status
    $('spName').textContent = sp.name; $('spState').textContent = sp.hunter ? (a.state === 'pounce' ? 'Pouncing' : g.bashT > 0 ? 'Bashing its catch' : a.state === 'perch' && a.watch ? 'Watching' : a.site?.nest && a.state === 'perch' ? 'At a hollow' : STATE_LABEL[a.state] || a.state) + (g.catchText ? ' · ' + g.catchText : '') : a.species.lizard ? (a.state === 'swim' ? (a.submerged ? `Under water · breath ${Math.round(100 * (a.breath ?? 90) / a.species.swim.dive.breath)}%` : 'Swimming') : a.basking ? 'Basking' : (g.stillT > 2 ? 'Keeping still' : STATE_LABEL[a.state] || a.state)) + ' · ' + (g.warmth < 30 ? 'cold' : g.warmth > 88 ? 'too hot' : g.warmth < 55 ? 'cool' : 'warm') : a.denned ? 'In a hollow' : a.hop && a.species.canopy ? 'Leaping' : a.species.canopy && a.state === 'perch' ? (a.steady > 0 ? 'Steadying' : a.site?.hollow ? 'At a hollow' : 'On a branch') : a.wading && a.state === 'ground' ? 'Wading' : a.feedT > 0 && this.g.feeding?.kind === 'bin' ? 'Raiding a bin' : STATE_LABEL[a.state] || a.state;
    const h = Math.max(0, a.pos.y - Math.max(g.env.floor(a.pos.x, a.pos.z), g.env.overWater(a.pos.x, a.pos.z) ? g.env.waterLevel : -1e9));
    const heading = ((-a.yaw * 180 / Math.PI) % 360 + 360) % 360;
    $('spInfo').textContent = `${DIRS[Math.round(heading / 45) % 8]} · ${h.toFixed(h < 10 ? 1 : 0)} m up · ${Math.round((a.state === 'fly' || a.state === 'approach' ? a.speed : a.walk || 0) * 3.6)} km/h`;
    $('clock').textContent = (g.mode === 'survival' ? `Day ${g.clock.day} · ` : '') + g.clock.text + (g.weatherText ? ` · ${g.weatherText}` : '');
    $('place').textContent = g.placeText || '';
    const N = g.needs; $('needs').hidden = !N.on;
    const dr = !!a.species.lizard; $('needs').hidden = !N.on && !dr; let wb = $('nd_warmth');
    if (dr && !wb) { $('needs').insertAdjacentHTML('afterbegin', '<div class="nd" id="nd_warmth">Warmth<i><b></b></i></div>'); wb = $('nd_warmth'); }
    if (wb) { wb.hidden = !dr; if (dr) { wb.querySelector('b').style.width = g.warmth.toFixed(0) + '%'; wb.classList.toggle('low', g.warmth < 30 || g.warmth > 88); } }
    const kb = !!sp.hunter; if (kb) $('needs').hidden = false; let hb = $('nd_home');
    if (kb && !hb) { $('needs').insertAdjacentHTML('afterbegin', '<div class="nd" id="nd_home">Home ground<i><b></b></i></div>'); hb = $('nd_home'); }
    if (hb) { hb.hidden = !kb; if (kb) { hb.querySelector('b').style.width = g.homeGround.toFixed(0) + '%'; hb.classList.toggle('low', g.homeGround < 25); } }
    for (const k of NEED_KEYS) { const el = $('nd_' + k); if (el) el.hidden = !N.on; }
    if (N.on) for (const k of NEED_KEYS) { const el = $('nd_' + k), val = k === 'energy' ? a.energy : N.v[k]; el.querySelector('b').style.width = val.toFixed(0) + '%'; el.classList.toggle('low', val < 20); }
    document.documentElement.style.setProperty('--statusH', ($('status').offsetHeight + 8) + 'px');
    // objective card + guidance arrow
    const st = g.story, ob = $('obj');
    ob.classList.toggle('opt', !st && !!g.dyn?.cur);
    if (st && !st.done) { ob.hidden = false; $('objHead').textContent = g.mode === 'life' ? `${LIFE[sp.id].stages[st.def.stage]} · ${st.def.title} · ${st.i + 1}/${st.total}` : `${st.def.title} · ${st.i + 1}/${st.total}`; $('objText').textContent = st.step.text;
      const tg = g.objTarget; $('objNav').hidden = !tg;
      if (tg) { const dx = tg.x - a.pos.x, dz = tg.z - a.pos.z, brg = Math.atan2(-dx, -dz) - (g.rig.mode === 'third' ? g.rig.chase + g.rig.yawOff : a.yaw); $('objArrow').style.transform = `rotate(${-brg}rad)`; $('objDist').textContent = `${Math.round(Math.hypot(dx, dz))} m`; } }
    else if (g.dyn?.cur) { ob.hidden = false; $('objHead').textContent = (g.mode === 'survival' ? `Survival · ${g.survivedText()} · ` : '') + 'Optional (tap to skip)'; $('objText').textContent = g.dyn.cur.text;
      const tg = g.objTarget; $('objNav').hidden = !tg; if (tg) { const dx = tg.x - a.pos.x, dz = tg.z - a.pos.z, brg = Math.atan2(-dx, -dz) - (g.rig.mode === 'third' ? g.rig.chase + g.rig.yawOff : a.yaw); $('objArrow').style.transform = `rotate(${-brg}rad)`; $('objDist').textContent = `${Math.round(Math.hypot(dx, dz))} m`; } }
    else if (g.mode === 'survival') { ob.hidden = false; $('objHead').textContent = `Survival · ${g.save.settings.intensity}`; $('objText').textContent = `Survived ${g.survivedText()}`; $('objNav').hidden = true; }
    else ob.hidden = true;
    // landing marker over the highlighted branch
    const m = $('marker');
    if (g.target && a.state === 'fly') {
      const p = this.v.copy(g.target[a.contact === 'top' ? 'top' : 'bottom']).project(g.camera), x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
      const ok = p.z < 1 && x > 20 && x < innerWidth - 20 && y > 70 && y < innerHeight - 60;
      m.hidden = !ok; if (ok) { m.style.transform = `translate(${x - 24}px,${y - 24}px)`; m.querySelector('span').textContent = Math.round(g.target._d) + ' m'; }
    } else if (a.pounceTarget && a.state === 'perch') {                // kookaburra: the prey a pounce would go for
      const P = a.pounceTarget, p = this.v.set(P.x, P.y + 0.1, P.z).project(g.camera), x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
      const ok = p.z < 1 && x > 20 && x < innerWidth - 20 && y > 70 && y < innerHeight - 60;
      m.hidden = !ok; if (ok) { m.style.transform = `translate(${x - 24}px,${y - 24}px)`; m.querySelector('span').textContent = 'Pounce · ' + Math.round(Math.hypot(P.x - a.pos.x, P.z - a.pos.z)) + ' m'; }
    } else m.hidden = true;
    if (g.lab.active) { const r = g.lab.result; $('labBar').hidden = false;
      $('labTxt').textContent = r ? `Done: ${r.time}s (${r.hits}/${r.of} rings)${r.medal ? ' · ' + r.medal : ''}` : `Flight Lab · ${g.lab.t.toFixed(1)} s · rings ${g.lab.rings.filter(x => x.done).length}/${g.lab.rings.length} → then ${a.contact === 'top' ? 'perch on the beacon tree' : a.contact === 'water' ? 'land on the water at the beacon' : 'hang on the beacon tree'}`; }
    else $('labBar').hidden = true;
    this.say(g.promptText() || (N.on && N.warn ? WARN[N.warn === 'energy' && sp.id === 'duck' ? 'energyDuck' : N.warn] : ''));
    if ((this.mapAcc += 0.1) > 0.25) { this.mapAcc = 0; this.drawMap(); }
  }
  drawMap() {
    const g = this.g, c = $('mini'), dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth * dpr, H = c.clientHeight * dpr; if (!W) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.bg = null; }
    const view = { x0: -440, z0: -820, x1: 700, z1: 960 }, s = Math.min(W / (view.x1 - view.x0), H / (view.z1 - view.z0)), ox = (W - (view.x1 - view.x0) * s) / 2, oz = (H - (view.z1 - view.z0) * s) / 2;
    const P = (x, z) => [ox + (x - view.x0) * s, oz + (z - view.z0) * s]; const x = c.getContext('2d');
    if (!this.bg) { const b = document.createElement('canvas'); b.width = W; b.height = H; const q = b.getContext('2d'), D = g.W.data.V1;
      q.fillStyle = '#d8d3c4'; q.fillRect(0, 0, W, H); const poly = (pts, f) => { q.beginPath(); pts.forEach((p, i) => { const [u, v] = P(p[0], p[1]); i ? q.lineTo(u, v) : q.moveTo(u, v); }); q.fillStyle = f; q.fill(); };
      D.park.forEach(p => poly(p, '#a9c48a')); D.water.forEach(p => poly(p, '#6f9aa6'));
      q.strokeStyle = '#6f9aa6'; q.lineWidth = 4 * dpr; q.beginPath(); D.river.forEach((p, i) => { const [u, v] = P(p[0], p[1]); i ? q.lineTo(u, v) : q.moveTo(u, v); }); q.stroke();
      D.buildings.forEach(b => poly(b[0], '#8f8f97')); this.bg = b; }
    x.drawImage(this.bg, 0, 0);
    const [cx, cz] = P(CAMP.x, CAMP.z); x.beginPath(); x.arc(cx, cz, 5 * dpr, 0, 6.283); x.strokeStyle = '#2a1d18'; x.lineWidth = 2 * dpr; x.stroke();
    // food the animal has found
    const sp = g.animal.species.id;
    for (const n of g.res.nodes) { if (!n.found || !eats(n.kind, sp)) continue; const [u, v] = P(n.x, n.z); x.fillStyle = n.uses > 0 ? (n.kind === 'water' ? '#3b7fa0' : n.kind === 'weed' ? '#4f8a3a' : n.kind === 'fig' ? '#8a3a4a' : n.kind === 'grubs' ? '#a07a4a' : n.kind === 'shallows' ? '#5aa0a8' : n.kind === 'bin' ? '#5c7a5c' : n.kind === 'sticks' ? '#8a6a48' : '#e8c34a') : '#8f8a7a'; x.beginPath(); x.arc(u, v, 2.6 * dpr, 0, 6.283); x.fill(); }
    if (g.objTarget) { const [u, v] = P(g.objTarget.x, g.objTarget.z); x.strokeStyle = '#ffc928'; x.lineWidth = 2 * dpr; x.beginPath(); x.arc(u, v, 6 * dpr, 0, 6.283); x.stroke(); }
    if (g.lab.active) for (const r of g.lab.rings) { const [u, v] = P(r.c.x, r.c.z); x.fillStyle = r.done ? '#7ee08a' : '#ffc928'; x.fillRect(u - 2 * dpr, v - 2 * dpr, 4 * dpr, 4 * dpr); }
    if (sp === 'kookaburra') { const K = g.kookas, [hx, hz] = P(K.home.x, K.home.z); x.setLineDash([3 * dpr, 3 * dpr]); x.strokeStyle = '#7a4a2a'; x.lineWidth = 1.5 * dpr; x.beginPath(); x.arc(hx, hz, K.R * s, 0, 6.283); x.stroke(); x.setLineDash([]);
      if (K.intruding) { const [u, v] = P(K.rival.pos.x, K.rival.pos.z); x.fillStyle = '#c0392b'; x.beginPath(); x.arc(u, v, 3 * dpr, 0, 6.283); x.fill(); } }
    const a = g.animal, [px, pz] = P(a.pos.x, a.pos.z); x.save(); x.translate(px, pz); x.rotate(-a.yaw); x.fillStyle = '#d63b2a'; x.beginPath(); x.moveTo(0, -8 * dpr); x.lineTo(5 * dpr, 6 * dpr); x.lineTo(-5 * dpr, 6 * dpr); x.closePath(); x.fill(); x.restore();
  }
  buildMenu() {
    const g = this.g, S = g.save.settings;
    $('animals').innerHTML = Object.values(SPECIES).map(s => `<button class="animal${s.status === 'playable' ? '' : ' soon'}" data-id="${s.id}" ${s.status === 'playable' ? '' : 'disabled'}>
      <b>${s.name}</b><i>${s.sci}${s.darug ? ` · ${s.darug} (Darug)` : ''}</i><span>${s.status === 'playable' ? s.blurb : `Planned (phase ${s.phase}): ${s.blurb}`}</span></button>`).join('');
    $('animals').onclick = e => { const b = e.target.closest('.animal'); if (!b || b.disabled) return; g.setSpecies(b.dataset.id); this.closeMenu(); };
    const sel = (id, val, fn) => { const el = $(id); el.value = String(val); el.onchange = () => fn(el.value); };
    sel('qTime', S.time || 'auto', v => { S.time = v; if (g.mode === 'free') g.applyTime(); g.persist(); });
    sel('qWeather', S.weather, v => { S.weather = v; g.applyWeather(); g.persist(); });
    sel('qPreset', g.presetName, v => { S.preset = v; g.persist(true); location.reload(); });
    sel('qIntensity', S.intensity, v => { S.intensity = v; g.persist(); if (g.mode === 'survival') this.toast('Applies to your next Survival run'); });
    const chk = (id, key, fn) => { const el = $(id); el.checked = !!S[key]; el.onchange = () => { S[key] = el.checked; fn?.(el.checked); g.persist(); }; };
    chk('qAssist', 'assist'); chk('qMeters', 'freeNeeds', () => { if (g.mode === 'free') g.applyModeRules(); }); chk('qTimeFlow', 'timeFlow', () => { if (g.mode === 'free') g.applyModeRules(); });
    chk('qLefty', 'lefty', v => document.body.classList.toggle('lefty', v)); chk('qUpDown', 'updown', v => document.body.classList.toggle('updown', v));
    chk('qReduced', 'reduced', v => { g.rig.reduced = v; }); chk('qSubs', 'subtitles');
    const rng = (id, get, set) => { const el = $(id); el.value = get(); el.oninput = () => { set(+el.value); g.persist(); }; };
    rng('qSens', () => S.sens, v => { S.sens = v; g.input.sens = v; });
    for (const k of ['master', 'ambience', 'effects', 'calls']) rng('a_' + k, () => S.audio[k], v => { S.audio[k] = v; g.applyAudio(); });
    $('menuX').onclick = () => this.closeMenu();
    $('mFree').onclick = () => { g.setMode('free'); this.closeMenu(); };
    $('mStory').onclick = () => { g.setMode('story'); this.closeMenu(); };
    $('mLife').onclick = () => { g.setMode('life'); this.closeMenu(); };
    $('mSurv').onclick = () => { g.setMode('survival'); this.closeMenu(); };
    $('mLab').onclick = () => { g.setMode('lab'); this.closeMenu(); };
    $('sExport').onclick = () => g.exportSave(); $('sImport').onchange = e => g.importSave(e.target.files[0]); $('sReset').onclick = () => { if (confirm('Erase Through Wild Eyes progress on this device?')) g.resetSave(); };
  }
  openMenu() { $('menu').classList.add('on'); this.g.paused = true; this.renderStats(); const id = this.g.animal.species.id; $('mStory').textContent = id === 'flyingfox' ? 'Story: First Night' : id === 'duck' ? 'Story: River Morning' : id === 'ibis' ? 'Story: City Ibis' : id === 'possum' ? 'Story: Night Out' : id === 'waterdragon' ? 'Story: Sun on the River' : id === 'kookaburra' ? 'Story: Home Ground' : 'Story: First Day'; $('mLife').disabled = !LIFE[id]; }
  closeMenu() { $('menu').classList.remove('on'); this.g.paused = false; }
  renderProgress() {
    const g = this.g, sp = g.animal.species.id, r = g.rec(), L = LIFE[sp], life = r.life;
    if (!L) { $('lifeBox').innerHTML = `<div class="small">Life Story for the ${g.animal.species.name.toLowerCase()} (from ${SPECIES[sp].progression[0].toLowerCase()} to ${SPECIES[sp].progression[4].toLowerCase()}) comes in a later update.</div>`; }
    else $('lifeBox').innerHTML = `<div class="small">Generation ${life.gen} · now: <b>${L.stages[L.chapters[Math.min(life.chapter, 4)].stage]}</b></div><div class="lc">${L.chapters.map((c, i) => `<span class="${life.done.includes(c.id) ? 'done' : ''} ${i === life.chapter ? 'cur' : ''}">${i + 1}. ${c.title}${life.done.includes(c.id) ? ' ✓' : ''}</span>`).join('')}</div><button class="btn pri" id="lifeGo">${life.done.length ? 'Continue life' : 'Begin life'}: ${L.chapters[Math.min(life.chapter, 4)].title}</button>`;
    if ($('lifeGo')) $('lifeGo').onclick = () => { g.setMode('life'); this.closeMenu(); };
    $('skillsBox').innerHTML = Object.entries(SKILLS).filter(([, S]) => !S.only || S.only.includes(sp)).map(([k, S]) => { const xp = r.skills[k] || 0, l = skillLevel(k, xp), lo = S.steps[l], hi = S.steps[Math.min(5, l + 1)], p = l >= 5 ? 1 : (xp - lo) / (hi - lo);
      return `<div class="sk"><span>${S.label}</span><span>Level ${l}/5</span><i><b style="width:${Math.round(p * 100)}%"></b></i><small>${l ? S.effect(l) : 'practise to improve'} · ${Math.floor(xp)} ${S.unit}</small></div>`; }).join('');
    $('masteryBox').innerHTML = MASTERY[sp].map(m => { const v = m.value(r), t = tierOf(m, v); return `<div class="ms"><span>${m.label}: ${m.fmt ? m.fmt(v) : v}${t === 'Gold' ? '' : ` / ${m.fmt ? m.fmt(m.tiers[t === 'Silver' ? 2 : t === 'Bronze' ? 1 : 0]) : m.tiers[t === 'Silver' ? 2 : t === 'Bronze' ? 1 : 0]}`}</span><span class="tier ${t}">${t || '–'}</span></div>`; }).join('');
    const C = g.save.codex || [], mine = Object.entries(NOTES).filter(([id, n]) => !n.species || n.species === sp);
    $('notesBox').innerHTML = mine.filter(([id]) => C.includes(id)).map(([id, n]) => `<div class="note"><b>${n.title}</b> · <span class="small">${n.cat}</span><br>${n.text}<em>Source: ${n.src}</em></div>`).join('') + `<p class="small">${mine.filter(([id]) => C.includes(id)).length} of ${mine.length} notes found for this animal. Watch, explore and try things to find more.</p>`;
  }
  renderStats() {
    this.renderProgress();
    const g = this.g, rows = Object.entries(g.save.species).map(([id, r]) => { const st = r.stats || {}, sv = r.records?.survival || {}, story = Object.values(r.story || {})[0];
      return `<li><b>${SPECIES[id]?.name || id}</b>: ${r.flights || 0} flights, ${((r.distance || 0) / 1000).toFixed(2)} km, ${st.feeds || 0} feeds, ${(r.discoveries || []).length} places${st.pollinated ? `, ${st.pollinated} trees pollinated` : ''}${story?.done ? `, story done (best ${story.best} min)` : ''}${Object.keys(sv).length ? `, survival best ${Object.entries(sv).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}${r.records?.lab ? `, Flight Lab best ${r.records.lab.time}s ${r.records.lab.medal || ''}` : ''}</li>`; });
    $('stats').innerHTML = rows.length ? rows.join('') : '<li>No flights yet.</li>';
  }
}
