// HUD: compass, minimap (tap to travel), passport, information cards, settings, photo mode.
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export class HUD {
  constructor(app) {
    this.app = app; this.mini = $('mini'); this.mctx = this.mini.getContext('2d');
    this.mapView = { x0: 20, z0: -80, x1: 700, z1: 480 };   // slice-focused minimap extent (metres)
    this.bg = null; this.toastT = 0;
    this.bind();
  }
  drawMapBase() {                                            // static base map from the same OSM / NSW data as the 3D world
    const { V1, F, trees } = this.app.data, dpr = Math.min(2, devicePixelRatio || 1);
    const W = this.mini.clientWidth || 132, Hh = this.mini.clientHeight || 132;
    this.mini.width = W * dpr; this.mini.height = Hh * dpr;
    const c = document.createElement('canvas'); c.width = this.mini.width; c.height = this.mini.height; const g = c.getContext('2d');
    const v = this.mapView, sx = c.width / (v.x1 - v.x0), sz = c.height / (v.z1 - v.z0), s = Math.min(sx, sz);
    this.mapScale = s; this.mapOff = [(c.width - (v.x1 - v.x0) * s) / 2, (c.height - (v.z1 - v.z0) * s) / 2];
    const P = (x, z) => [this.mapOff[0] + (x - v.x0) * s, this.mapOff[1] + (z - v.z0) * s];
    const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](...P(x, z))); g.closePath(); g.fillStyle = fill; g.fill(); };
    const line = (pts, w, col) => { g.beginPath(); pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](...P(x, z))); g.lineWidth = w; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
    g.fillStyle = '#d9d6c6'; g.fillRect(0, 0, c.width, c.height);
    V1.park.forEach(a => poly(a, '#b9cf98'));
    for (const t of trees.trees) { const [x, z] = P(t[0], t[1]); g.beginPath(); g.arc(x, z, Math.max(1, [5, 4, 7, 3.5, 7][t[2]] * s), 0, 6.283); g.fillStyle = 'rgba(70,110,60,.45)'; g.fill(); }
    F.river.forEach(r => poly(r, '#5f8e9a'));
    for (const p of F.paths) line(p.pts, Math.max(1, p.w * s * 0.9), /primary|tertiary|secondary/.test(p.h) ? '#9a9a96' : '#f2e8cc');
    for (const b of F.buildings) poly(b.pts, b.hist ? '#b0463a' : '#8f8f97');
    const [x0, z0] = P(F.slice[0], F.slice[1]), [x1, z1] = P(F.slice[2], F.slice[3]);
    g.setLineDash([4 * dpr, 3 * dpr]); g.strokeStyle = 'rgba(30,50,40,.6)'; g.lineWidth = dpr; g.strokeRect(x0, z0, x1 - x0, z1 - z0); g.setLineDash([]);
    this.bg = c; this.P = P;
  }
  drawMini(player, camYaw) {
    if (!this.bg) this.drawMapBase();
    const g = this.mctx, dpr = this.mini.width / (this.mini.clientWidth || 132);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.bg, 0, 0);
    for (const l of this.app.data.landmarks) {
      if (!this.app.inSlice(l.x, l.z)) continue; const [x, z] = this.P(l.x, l.z);
      g.beginPath(); g.arc(x, z, 4.5 * dpr, 0, 6.283); g.fillStyle = this.app.visited.has(l.id) ? '#ffc928' : '#fff'; g.fill(); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#1f3d2a'; g.stroke();
    }
    if (this.app.wild?.active) this.app.wild.drawMap(g, this.P, dpr);
    if (this.app.tour?.active) { const w = this.app.tour.current(); if (w) { const [x, z] = this.P(w.x, w.z); g.beginPath(); g.arc(x, z, 7 * dpr, 0, 6.283); g.strokeStyle = '#ffc928'; g.lineWidth = 2.5 * dpr; g.stroke(); } }
    const [px, pz] = this.P(player.pos.x, player.pos.z);
    g.save(); g.translate(px, pz); g.rotate(-player.heading);
    g.beginPath(); g.moveTo(0, -8 * dpr); g.lineTo(5 * dpr, 6 * dpr); g.lineTo(-5 * dpr, 6 * dpr); g.closePath(); g.fillStyle = '#d23b2a'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5 * dpr; g.stroke(); g.restore();
    // compass: camera heading (0 = north)
    const deg = ((-camYaw * 180 / Math.PI) % 360 + 360) % 360;
    $('compassStrip').style.transform = `translateX(${-deg * 1.5}px)`;
    $('heading').textContent = Math.round(deg) + '°';
  }
  mapToWorld(cx, cy) {
    const r = this.mini.getBoundingClientRect(), dpr = this.mini.width / r.width;
    const x = (cx - r.left) * dpr, y = (cy - r.top) * dpr;
    return [this.mapView.x0 + (x - this.mapOff[0]) / this.mapScale, this.mapView.z0 + (y - this.mapOff[1]) / this.mapScale];
  }
  card(l, stamped, travel) {
    $('cardBody').innerHTML = `${stamped ? `<span class="tag">Stamp collected · ${this.app.visited.size}/12</span>` : ''}<h3>${esc(l.name)}</h3><p>${esc(l.fact)}</p>` +
      (l.source ? `<p class="src">${esc(l.source)}</p>` : '') + (travel ? `<button class="go" id="cardGo">Travel here</button>` : '');
    $('card').classList.add('on'); this.cardFor = l.id;
    const b = $('cardGo'); if (b) b.onclick = () => { this.app.travelTo(l); this.hideCard(); };
  }
  hideCard() { $('card').classList.remove('on'); this.cardFor = null; }
  toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.toastT); this.toastT = setTimeout(() => e.classList.remove('on'), 2600); }
  passport() {
    const A = this.app; $('plist').innerHTML = A.data.landmarks.map(l => {
      const got = A.visited.has(l.id), here = A.inSlice(l.x, l.z);
      return `<button class="st${got ? ' got' : ''}" data-id="${l.id}">${got ? '✓ ' : ''}${esc(l.name)}<i>${got ? 'Collected' : here ? 'In this preview' : 'Outside the preview area'}</i></button>`;
    }).join('');
    $('pass').classList.add('on');
  }
  setStatus(dist, place) {
    $('dist').textContent = dist < 1000 ? `${Math.round(dist)} m` : `${(dist / 1000).toFixed(2)} km`;
    if (place !== this.lastPlace) { $('place').textContent = place; this.lastPlace = place; }
    $('sc').textContent = `${this.app.visited.size}/12`;
  }
  bind() {
    const A = this.app;
    $('stampBtn').onclick = () => this.passport();
    $('passX').onclick = () => $('pass').classList.remove('on');
    $('plist').onclick = e => { const b = e.target.closest('.st'); if (!b) return; const l = A.data.landmarks.find(o => o.id === b.dataset.id); $('pass').classList.remove('on');
      this.card({ ...l, source: A.inSlice(l.x, l.z) ? '' : 'This landmark is outside the vertical-slice preview. Visit it in the original park explorer.' }, false, A.inSlice(l.x, l.z)); };
    $('cardX').onclick = () => this.hideCard();
    $('mini').addEventListener('click', e => { if (A.wild?.active) return; const [x, z] = this.mapToWorld(e.clientX, e.clientY); A.tapTravel(x, z); });
    $('bMenu').onclick = () => $('menu').classList.toggle('on');
    $('menuX').onclick = () => $('menu').classList.remove('on');
    $('bView').onclick = () => A.cycleView();
    $('bBike').onclick = () => A.toggleBike();
    $('bAerial').onclick = () => A.toggleAerial();
    $('bTime').onclick = () => A.cycleTime();
    $('bTour').onclick = () => A.toggleTour();
    $('bPhoto').onclick = () => A.setPhoto(true);
    $('photoX').onclick = () => A.setPhoto(false);
    $('photoShot').onclick = () => A.screenshot();
    $('photoTime').oninput = e => A.setHours(+e.target.value);
    $('showUI').onclick = () => A.setHideUI(false);
    $('bHide').onclick = () => A.setHideUI(true);
    $('qPreset').value = A.presetName; $('qPreset').onchange = e => A.changePreset(e.target.value);
    $('qTime').value = A.timeName; $('qTime').onchange = e => A.setTime(e.target.value);
    for (const k of ['master', 'wind', 'birds', 'river', 'city', 'steps']) {
      const el = $('a_' + k); el.value = A.audio.levels[k]; el.oninput = () => { A.audio.set(k, +el.value); A.saveSettings(); };
    }
    $('b2d').onclick = () => window.PPV2?.showFallback?.('user');
  }
}
