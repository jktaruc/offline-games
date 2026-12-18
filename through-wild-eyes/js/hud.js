// HUD and menus. Only the actions that the current animal can do right now are shown.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { SPECIES } from './species.js';
import { CAMP } from './ambient.js';

const $ = id => document.getElementById(id);
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const STATE_LABEL = { fly: 'Flying', approach: 'Landing', perch: 'Perched', hang: 'Hanging', ground: 'On the ground', climb: 'Climbing' };

export class HUD {
  constructor(g) {
    this.g = g; this.v = new THREE.Vector3(); this.acc = 0; this.mapAcc = 0; this.prompt = '';
    $('marker').addEventListener('click', e => { e.preventDefault(); if (this.g.target) this.g.animal.act('perchAt', { site: this.g.target }); });
    this.buildMenu();
  }
  toast(t, ms = 2600) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), ms); }
  say(t) { if (t === this.prompt) return; this.prompt = t; $('prompt').textContent = t; $('prompt').classList.toggle('on', !!t); }
  update(dt) {
    const g = this.g, a = g.animal, sp = a.species;
    this.acc += dt; if (this.acc < 0.1) return; this.acc = 0;
    // context buttons
    const acts = a.actions(), prim = acts.find(x => x.primary), land = acts.find(x => x.id === 'land' || x.id === 'hangnear'), alt = acts.find(x => ['ground', 'clamber', 'climb'].includes(x.id));
    const bp = $('bPrimary'); bp.querySelector('span').textContent = prim ? (a.state === 'ground' && a.hold > 0 ? `Flapping… ${Math.round(100 * a.hold / sp.flight.groundTakeoff.hold)}%` : prim.label) : ''; bp.hidden = !prim; bp.classList.toggle('dim', !!prim?.disabled);
    const bl = $('bLand'); bl.hidden = !land; if (land) { bl.querySelector('span').textContent = land.label + (g.target && a.state === 'fly' ? ` · ${Math.round(g.target._d)} m` : ''); bl.classList.toggle('dim', a.state === 'fly' && !g.target); }
    const ba = $('bAlt'); ba.hidden = !alt; if (alt) ba.querySelector('span').textContent = alt.label;
    $('bCall').querySelector('span').textContent = sp.calls === 'screech' ? 'Screech' : 'Call';
    // status
    $('spName').textContent = sp.name; $('spState').textContent = STATE_LABEL[a.state] || a.state;
    const h = Math.max(0, a.pos.y - Math.max(g.env.floor(a.pos.x, a.pos.z), g.env.overWater(a.pos.x, a.pos.z) ? g.env.waterLevel : -1e9));
    const heading = ((-a.yaw * 180 / Math.PI) % 360 + 360) % 360;
    $('spInfo').textContent = `${DIRS[Math.round(heading / 45) % 8]} · ${h.toFixed(h < 10 ? 1 : 0)} m up · ${Math.round((a.state === 'fly' || a.state === 'approach' ? a.speed : a.walk || 0) * 3.6)} km/h`;
    $('energy').hidden = !g.save.settings.meters; $('energyBar').style.width = a.energy.toFixed(0) + '%'; $('energyBar').classList.toggle('low', a.energy < 20);
    $('clock').textContent = g.clockText;
    // landing marker over the highlighted branch
    const m = $('marker');
    if (g.target && a.state === 'fly') {
      const p = this.v.copy(g.target[a.contact === 'top' ? 'top' : 'bottom']).project(g.camera), x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
      const ok = p.z < 1 && x > 20 && x < innerWidth - 20 && y > 70 && y < innerHeight - 60;
      m.hidden = !ok; if (ok) { m.style.transform = `translate(${x - 24}px,${y - 24}px)`; m.querySelector('span').textContent = Math.round(g.target._d) + ' m'; }
    } else m.hidden = true;
    // lab
    if (g.lab.active) { const r = g.lab.result; $('labBar').hidden = false;
      $('labTxt').textContent = r ? `Done: ${r.time}s (${r.hits}/${r.of} rings)${r.medal ? ' · ' + r.medal : ''}` : `Flight Lab · ${g.lab.t.toFixed(1)} s · rings ${g.lab.rings.filter(x => x.done).length}/${g.lab.rings.length} → then ${a.contact === 'top' ? 'perch' : 'hang'} on the beacon tree`; }
    else $('labBar').hidden = true;
    // tutorial / contextual prompts
    this.say(g.promptText());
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
    if (g.lab.active) for (const r of g.lab.rings) { const [u, v] = P(r.c.x, r.c.z); x.fillStyle = r.done ? '#7ee08a' : '#ffc928'; x.fillRect(u - 2 * dpr, v - 2 * dpr, 4 * dpr, 4 * dpr); }
    const a = g.animal, [px, pz] = P(a.pos.x, a.pos.z); x.save(); x.translate(px, pz); x.rotate(-a.yaw); x.fillStyle = '#d63b2a'; x.beginPath(); x.moveTo(0, -8 * dpr); x.lineTo(5 * dpr, 6 * dpr); x.lineTo(-5 * dpr, 6 * dpr); x.closePath(); x.fill(); x.restore();
  }
  buildMenu() {
    const g = this.g, S = g.save.settings;
    $('animals').innerHTML = Object.values(SPECIES).map(s => `<button class="animal${s.status === 'playable' ? '' : ' soon'}" data-id="${s.id}" ${s.status === 'playable' ? '' : 'disabled'}>
      <b>${s.name}</b><i>${s.sci}${s.darug ? ` · ${s.darug} (Darug)` : ''}</i><span>${s.status === 'playable' ? s.blurb : `Planned (phase ${s.phase}): ${s.blurb}`}</span></button>`).join('');
    $('animals').onclick = e => { const b = e.target.closest('.animal'); if (!b || b.disabled) return; g.setSpecies(b.dataset.id); this.closeMenu(); };
    const sel = (id, val, fn) => { const el = $(id); el.value = String(val); el.onchange = () => fn(el.value); };
    sel('qTime', S.time || 'auto', v => { S.time = v; g.applyTime(); g.persist(); });
    sel('qWeather', S.weather, v => { S.weather = v; g.applyWeather(); g.persist(); });
    sel('qPreset', g.presetName, v => { S.preset = v; g.persist(true); location.reload(); });
    const chk = (id, key, fn) => { const el = $(id); el.checked = !!S[key]; el.onchange = () => { S[key] = el.checked; fn?.(el.checked); g.persist(); }; };
    chk('qAssist', 'assist'); chk('qMeters', 'meters'); chk('qLefty', 'lefty', v => document.body.classList.toggle('lefty', v)); chk('qUpDown', 'updown', v => document.body.classList.toggle('updown', v));
    chk('qReduced', 'reduced', v => { g.rig.reduced = v; }); chk('qSubs', 'subtitles');
    const rng = (id, get, set) => { const el = $(id); el.value = get(); el.oninput = () => { set(+el.value); g.persist(); }; };
    rng('qSens', () => S.sens, v => { S.sens = v; g.input.sens = v; });
    for (const k of ['master', 'ambience', 'effects', 'calls']) rng('a_' + k, () => S.audio[k], v => { S.audio[k] = v; g.applyAudio(); });
    $('menuX').onclick = () => this.closeMenu();
    $('mFree').onclick = () => { g.setMode('free'); this.closeMenu(); };
    $('mLab').onclick = () => { g.setMode('lab'); this.closeMenu(); };
    $('sExport').onclick = () => g.exportSave(); $('sImport').onchange = e => g.importSave(e.target.files[0]); $('sReset').onclick = () => { if (confirm('Erase Through Wild Eyes progress on this device? (Parramatta Park explorer saves are not affected.)')) g.resetSave(); };
  }
  openMenu() { $('menu').classList.add('on'); this.g.paused = true; this.renderStats(); }
  closeMenu() { $('menu').classList.remove('on'); this.g.paused = false; }
  renderStats() {
    const g = this.g, rows = Object.entries(g.save.species).map(([id, r]) => `<li><b>${SPECIES[id]?.name || id}</b>: ${r.flights || 0} flights, ${((r.distance || 0) / 1000).toFixed(2)} km flown, ${(r.discoveries || []).length} places${r.records?.lab ? `, Flight Lab best ${r.records.lab.time}s ${r.records.lab.medal || ''}` : ''}</li>`);
    $('stats').innerHTML = rows.length ? rows.join('') : '<li>No flights yet.</li>';
  }
}
