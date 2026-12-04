// Crayon Corner: tap a shape to fill it with the chosen color. Progress saves in localStorage.
(() => {
  const QA = location.hash === '#qa', KEY = 'coloring-v1', $ = s => document.querySelector(s);
  const star = (x, y, r) => `<polygon points="${[...Array(10)].map((_, i) => { const a = Math.PI / 5 * i - Math.PI / 2, d = i % 2 ? r * .45 : r; return (x + d * Math.cos(a)).toFixed(1) + ',' + (y + d * Math.sin(a)).toFixed(1); }).join(' ')}"/>`;
  const BG = '<rect x="2" y="2" width="396" height="396" rx="18"/>';

  // Every shape is a colorable region except class="ln" (detail lines). Later shapes sit on top.
  const PICS = [
    { id: 'blank', name: 'Blank page', free: true, svg: BG },
    { id: 'cat', name: 'Kitty', svg: BG + `<rect x="2" y="320" width="396" height="78"/>
      <path d="M270 280 C340 270 350 200 320 170 C310 160 300 175 310 185 C330 210 320 255 265 262 Z"/>
      <ellipse cx="200" cy="265" rx="85" ry="65"/><ellipse cx="165" cy="325" rx="24" ry="13"/><ellipse cx="235" cy="325" rx="24" ry="13"/>
      <polygon points="135,125 150,60 188,105"/><polygon points="265,125 250,60 212,105"/>
      <circle cx="200" cy="150" r="65"/><circle cx="175" cy="140" r="11"/><circle cx="225" cy="140" r="11"/>
      <polygon points="191,163 209,163 200,174"/>
      <path class="ln" d="M200 174 Q192 190 180 183 M200 174 Q208 190 220 183 M150 160 L110 152 M150 168 L112 172 M250 160 L290 152 M250 168 L288 172"/>` },
    { id: 'fish', name: 'Fishy', svg: BG + `<path d="M2 340 Q100 318 200 338 T398 332 V398 H2 Z"/>
      <path d="M60 340 C40 300 80 270 60 230 C50 210 70 190 65 170 C85 200 70 220 82 250 C95 280 70 300 85 340 Z"/>
      <polygon points="290,200 362,148 348,200 362,252"/><path d="M165 140 Q205 85 255 145 Z"/>
      <ellipse cx="200" cy="200" rx="105" ry="70"/><path d="M200 132 Q185 200 200 268 L228 264 Q212 200 228 136 Z"/>
      <circle cx="140" cy="185" r="15"/><circle cx="137" cy="185" r="6"/>
      <circle cx="100" cy="110" r="12"/><circle cx="80" cy="72" r="8"/><circle cx="108" cy="42" r="6"/>
      <path class="ln" d="M100 215 Q112 223 123 214"/>` },
    { id: 'house', name: 'Home', svg: BG + `<circle cx="335" cy="68" r="34"/><rect x="2" y="300" width="396" height="98"/>
      <polygon points="175,320 225,320 248,398 152,398"/>
      <rect x="250" y="100" width="30" height="60"/><rect x="100" y="180" width="200" height="140"/>
      <polygon points="80,190 200,90 320,190"/><rect x="175" y="240" width="50" height="80"/>
      <rect x="120" y="210" width="40" height="40"/><rect x="240" y="210" width="40" height="40"/><circle cx="215" cy="282" r="5"/>
      <rect x="342" y="230" width="18" height="90"/><circle cx="351" cy="208" r="38"/>
      <path class="ln" d="M140 210 V250 M120 230 H160 M260 210 V250 M240 230 H280"/>` },
    { id: 'butterfly', name: 'Butterfly', svg: BG + `<path d="M2 360 Q200 330 398 360 V398 H2 Z"/>
      <path d="M195 190 C150 80 50 70 60 150 C65 200 140 210 195 200 Z"/><path d="M195 205 C130 210 80 260 110 300 C140 330 185 270 195 215 Z"/>
      <path d="M205 190 C250 80 350 70 340 150 C335 200 260 210 205 200 Z"/><path d="M205 205 C270 210 320 260 290 300 C260 330 215 270 205 215 Z"/>
      <circle cx="120" cy="145" r="20"/><circle cx="280" cy="145" r="20"/><circle cx="142" cy="265" r="14"/><circle cx="258" cy="265" r="14"/>
      <path class="ln" d="M195 138 Q175 100 165 85 M205 138 Q225 100 235 85"/><circle cx="165" cy="85" r="8"/><circle cx="235" cy="85" r="8"/>
      <ellipse cx="200" cy="222" rx="13" ry="60"/><circle cx="200" cy="152" r="17"/>` },
    { id: 'flower', name: 'Flower', svg: BG + `<rect x="2" y="340" width="396" height="58"/>
      <rect x="192" y="180" width="16" height="140"/>
      <path d="M200 300 C160 270 130 290 118 300 C150 322 180 316 200 306 Z"/><path d="M200 268 C240 238 270 258 282 268 C250 290 220 284 200 274 Z"/>
      ${[0, 1, 2, 3, 4, 5].map(k => `<ellipse cx="200" cy="95" rx="28" ry="45" transform="rotate(${k * 60} 200 150)"/>`).join('')}
      <circle cx="200" cy="150" r="34"/>
      <polygon points="150,336 250,336 235,394 165,394"/><rect x="140" y="314" width="120" height="24" rx="6"/>` },
    { id: 'rocket', name: 'Rocket', svg: BG + `<circle cx="72" cy="82" r="34"/>${star(330, 60, 18)}${star(60, 300, 14)}${star(340, 250, 16)}${star(110, 180, 11)}
      <path d="M172 300 Q200 392 228 300 Z"/><polygon points="160,235 112,312 160,296"/><polygon points="240,235 288,312 240,296"/>
      <path d="M200 50 C250 100 245 200 240 302 H160 C155 200 150 100 200 50 Z"/><path d="M200 50 C225 75 235 95 238 115 H162 C165 95 175 75 200 50 Z"/>
      <circle cx="200" cy="178" r="28"/><rect x="193" y="250" width="14" height="58" rx="5"/>` },
    { id: 'cupcake', name: 'Cupcake', svg: BG + `<rect x="2" y="340" width="396" height="58"/>
      <polygon points="120,230 280,230 256,340 144,340"/>
      <path class="ln" d="M160 232 L168 338 M200 232 V338 M240 232 L232 338"/>
      <path d="M110 238 C88 200 128 180 140 186 C140 140 190 130 200 150 C215 120 265 135 260 180 C292 180 306 216 288 238 Z"/>
      ${[[150, 200, 30], [180, 170, -20], [230, 165, 40], [255, 205, -35], [205, 210, 10], [130, 220, 60]].map(([x, y, a]) => `<rect x="${x}" y="${y}" width="20" height="9" rx="4" transform="rotate(${a} ${x + 10} ${y + 4})"/>`).join('')}
      <path class="ln" d="M205 110 Q210 86 226 80"/><circle cx="205" cy="126" r="18"/>` },
    { id: 'dino', name: 'Dino', svg: BG + `<circle cx="70" cy="72" r="34"/><path d="M230 70 C230 50 260 45 270 58 C280 40 315 45 312 68 C330 70 330 92 312 92 H238 C222 92 220 72 230 70 Z"/>
      <rect x="2" y="330" width="396" height="68"/>
      <rect x="158" y="295" width="32" height="52" rx="8"/><rect x="238" y="295" width="32" height="52" rx="8"/>
      <polygon points="138,252 155,212 172,242"/><polygon points="176,236 193,196 210,231"/><polygon points="216,231 233,193 250,236"/>
      <path d="M40 305 C100 292 140 240 200 230 C250 222 290 240 300 280 C305 310 280 322 250 322 L150 322 C110 322 70 316 40 305 Z"/>
      <path d="M262 248 C270 190 270 140 290 110 C300 90 345 90 355 110 C362 125 350 140 330 140 C315 142 305 160 302 200 C300 230 296 250 292 266 Z"/>
      <circle cx="328" cy="112" r="6"/><path class="ln" d="M340 130 Q347 128 352 122"/>` },
    { id: 'turtle', name: 'Turtle', svg: BG + `<rect x="2" y="320" width="396" height="78"/>
      <ellipse cx="120" cy="305" rx="22" ry="26"/><ellipse cx="270" cy="305" rx="22" ry="26"/><polygon points="78,272 48,288 80,292"/>
      <circle cx="330" cy="250" r="32"/><path d="M80 290 C80 170 310 170 310 290 Z"/>
      <polygon points="165,228 195,208 225,228 225,262 195,280 165,262"/><circle cx="118" cy="258" r="17"/><circle cx="272" cy="258" r="17"/>
      <path d="M70 285 H320 Q320 302 305 302 H85 Q70 302 70 285 Z"/>
      <circle cx="340" cy="242" r="5"/><path class="ln" d="M330 262 Q341 269 352 260"/>` },
    { id: 'owl', name: 'Owl', svg: BG + `<circle cx="340" cy="60" r="28"/><rect x="40" y="322" width="320" height="26" rx="13"/>
      <polygon points="118,140 122,68 168,118"/><polygon points="282,140 278,68 232,118"/>
      <ellipse cx="200" cy="215" rx="95" ry="115"/><ellipse cx="200" cy="258" rx="58" ry="66"/>
      <path d="M112 200 C80 240 90 300 132 322 C126 270 126 232 112 200 Z"/><path d="M288 200 C320 240 310 300 268 322 C274 270 274 232 288 200 Z"/>
      <circle cx="160" cy="168" r="34"/><circle cx="240" cy="168" r="34"/><circle cx="160" cy="170" r="14"/><circle cx="240" cy="170" r="14"/>
      <polygon points="188,195 212,195 200,220"/><ellipse cx="175" cy="334" rx="15" ry="9"/><ellipse cx="225" cy="334" rx="15" ry="9"/>` },
    { id: 'icecream', name: 'Ice Cream', svg: BG + `<polygon points="138,215 262,215 200,375"/>
      <path class="ln" d="M150 245 L232 300 M165 280 L215 312 M250 245 L168 300 M235 280 L185 312"/>
      <circle cx="200" cy="198" r="64"/><circle cx="200" cy="122" r="52"/>
      ${[[170, 100, 30], [215, 95, -30], [190, 135, 70], [225, 130, 15], [160, 190, -40], [235, 200, 50]].map(([x, y, a]) => `<rect x="${x}" y="${y}" width="18" height="8" rx="4" transform="rotate(${a} ${x + 9} ${y + 4})"/>`).join('')}
      <path class="ln" d="M200 52 Q204 34 218 28"/><circle cx="200" cy="64" r="15"/>` },
    { id: 'castle', name: 'Castle', svg: BG + `<rect x="2" y="330" width="396" height="68"/>
      <path class="ln" d="M105 72 V36 M295 72 V36"/><polygon points="105,36 132,45 105,54"/><polygon points="295,36 322,45 295,54"/>
      <rect x="70" y="140" width="70" height="190"/><rect x="260" y="140" width="70" height="190"/>
      <polygon points="58,145 105,70 152,145"/><polygon points="248,145 295,70 342,145"/>
      ${[130, 169, 207, 245].map(x => `<rect x="${x}" y="170" width="25" height="24"/>`).join('')}
      <rect x="130" y="190" width="140" height="140"/><path d="M174 330 V276 Q200 244 226 276 V330 Z"/>
      <rect x="92" y="180" width="26" height="38" rx="13"/><rect x="282" y="180" width="26" height="38" rx="13"/>
      <rect x="185" y="215" width="30" height="30" rx="15"/>` },
    { id: 'boat', name: 'Sailboat', svg: BG + `<circle cx="70" cy="70" r="30"/><path transform="translate(40 10)" d="M230 70 C230 50 260 45 270 58 C280 40 315 45 312 68 C330 70 330 92 312 92 H238 C222 92 220 72 230 70 Z"/>
      <rect x="196" y="88" width="8" height="196"/><polygon points="210,95 210,262 305,262"/><polygon points="190,118 190,262 108,262"/>
      <path d="M86 276 H314 L284 330 H116 Z"/><circle cx="160" cy="300" r="10"/><circle cx="200" cy="300" r="10"/><circle cx="240" cy="300" r="10"/>
      <path d="M2 318 Q50 302 100 318 T200 318 T300 318 T398 318 V398 H2 Z"/>
      <path class="ln" d="M40 355 Q60 345 80 355 M250 372 Q270 362 290 372 M150 385 Q170 375 190 385"/>` },
    { id: 'rainbow', name: 'Rainbow', svg: BG + `<circle cx="345" cy="62" r="30"/><path d="M2 330 Q200 290 398 330 V398 H2 Z"/>
      ${[180, 155, 130, 105].map(R => { const r = R - 25; return `<path d="M${200 - R} 320 A${R} ${R} 0 0 1 ${200 + R} 320 H${200 + r} A${r} ${r} 0 0 0 ${200 - r} 320 Z"/>`; }).join('')}
      <path transform="translate(-232 248)" d="M230 70 C230 50 260 45 270 58 C280 40 315 45 312 68 C330 70 330 92 312 92 H238 C222 92 220 72 230 70 Z"/><path transform="translate(80 248)" d="M230 70 C230 50 260 45 270 58 C280 40 315 45 312 68 C330 70 330 92 312 92 H238 C222 92 220 72 230 70 Z"/>` },
    { id: 'car', name: 'Car', svg: BG + `<circle cx="70" cy="70" r="30"/><rect x="2" y="310" width="396" height="88"/>
      <path class="ln" d="M20 362 H70 M120 362 H170 M220 362 H270 M320 362 H370"/>
      <path d="M50 290 V242 Q50 226 70 223 L120 218 L150 165 Q155 155 170 155 H262 Q276 155 286 168 L320 218 L345 222 Q360 226 360 245 V290 Z"/>
      <path d="M160 214 L178 172 H224 V214 Z"/><path d="M240 214 V172 H268 L298 214 Z"/>
      <circle cx="345" cy="244" r="9"/><rect x="60" y="240" width="22" height="14" rx="4"/>
      <circle cx="115" cy="292" r="34"/><circle cx="295" cy="292" r="34"/><circle cx="115" cy="292" r="12"/><circle cx="295" cy="292" r="12"/>
      <path class="ln" d="M232 222 V282"/>` },
    { id: 'snail', name: 'Snail', svg: BG + `<rect x="2" y="322" width="396" height="76"/>
      <rect x="54" y="250" width="12" height="72"/><path d="M30 255 C30 215 90 215 90 255 Z"/><circle cx="48" cy="238" r="6"/><circle cx="70" cy="232" r="5"/>
      <path class="ln" d="M345 222 L338 180 M357 222 L372 182"/><circle cx="338" cy="176" r="8"/><circle cx="372" cy="178" r="8"/>
      <path d="M100 322 C100 296 120 290 150 292 H300 C320 292 328 270 328 242 C328 214 362 210 366 240 C370 278 352 322 322 322 Z"/>
      <circle cx="210" cy="222" r="82"/><circle cx="215" cy="216" r="56"/><circle cx="220" cy="210" r="30"/>
      <circle cx="350" cy="236" r="5"/><path class="ln" d="M342 258 Q352 264 362 256"/>` },
  ];
  const COLORS = ['#ff4d4d', '#ff9a3c', '#ffd93b', '#a6e05a', '#3fb67a', '#2ec4b6', '#5abeeb', '#3a6fe0', '#8e5cd9', '#ff7eb6', '#ffd1e8', '#bfe6ff', '#d4f5c4', '#ffc8a2', '#a0673c', '#a8a8a8', '#333333'];
  const RAINBOW = 'rainbow', ERASER = '#ffffff';

  const load = () => { try { return Object.assign({ fills: {}, strokes: {}, done: {}, muted: false }, JSON.parse(localStorage.getItem(KEY))); } catch { return { fills: {}, strokes: {}, done: {}, muted: false }; } };
  let S = load(), pic = null, color = COLORS[0], undo = [], mode = 'fill';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

  const NS = 'http://www.w3.org/2000/svg';
  function strokeEl(st) { const el = document.createElementNS(NS, 'path'); el.setAttribute('d', st.d); el.style.stroke = st.c; return el; }

  // draws a picture into an <svg>, returns its regions in order
  function draw(svg, p) {
    svg.classList.add('art'); svg.setAttribute('viewBox', '0 0 400 400'); svg.innerHTML = p.svg;
    const regs = [...svg.children].filter(el => !el.classList.contains('ln'));
    const fills = S.fills[p.id] || [];
    regs.forEach((el, i) => { el.classList.add('r'); el.dataset.i = i; if (fills[i]) el.style.fill = fills[i]; });
    // crayon strokes sit on top of everything, roughened by the #crayon filter in index.html
    const ink = document.createElementNS(NS, 'g'); ink.setAttribute('class', 'ink'); ink.setAttribute('filter', 'url(#crayon)'); svg.appendChild(ink);
    (S.strokes[p.id] || []).forEach(st => ink.appendChild(strokeEl(st)));
    return regs;
  }

  // ---- sound: one soft blip per fill ----
  let ac;
  function blip() {
    if (S.muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.frequency.value = 500 + Math.random() * 400; o.type = 'sine';
      g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .18);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .2);
    } catch {}
  }

  // ---- gallery ----
  function gallery() {
    pic = null; $('#paint').hidden = true; $('#yay').hidden = true; $('#gallery').hidden = false;
    const box = $('#cards'); box.innerHTML = '';
    for (const p of PICS) {
      const b = document.createElement('button'); b.className = 'card'; b.dataset.id = p.id;
      b.innerHTML = `<svg></svg><b>${p.name}</b>${S.done[p.id] ? '<span class="star">⭐</span>' : ''}`;
      draw(b.querySelector('svg'), p); b.onclick = () => open(p.id); box.appendChild(b);
    }
  }

  // ---- painting ----
  let regs = [];
  function open(id) {
    pic = PICS.find(p => p.id === id); undo = [];
    $('#gallery').hidden = true; $('#paint').hidden = false; $('#pname').textContent = pic.name;
    regs = draw($('#pic'), pic); S.fills[pic.id] = S.fills[pic.id] || []; S.strokes[pic.id] = S.strokes[pic.id] || [];
    clearArm(false); if (pic.free) setMode('crayon');  // a blank page is for drawing
  }
  function fill(i, c) {
    const f = S.fills[pic.id], prev = f[i] || null, next = c === RAINBOW ? COLORS[Math.random() * 15 | 0] : c === ERASER ? null : c;
    if (prev === next) return;
    undo.push([i, prev]); setFill(i, next); blip(); clearArm(false);
    if (!pic.free && !S.done[pic.id] && regs.every((_, k) => f[k])) { S.done[pic.id] = true; save(); celebrate(); }
  }
  function setFill(i, c) { S.fills[pic.id][i] = c; regs[i].style.fill = c || ''; save(); }
  function doUndo() {
    const u = undo.pop(), st = S.strokes[pic.id], ink = $('#pic .ink');
    if (!u) return;
    if (u[0] === 'ink') { st.pop(); ink.lastChild.remove(); }
    else if (u[0] === 'unink') { st.splice(u[1], 0, u[2]); ink.insertBefore(strokeEl(u[2]), ink.children[u[1]] || null); }
    else setFill(...u);
    save();
  }
  function clearArm(on) { $('#clear').classList.toggle('sure', on); $('#clear').textContent = on ? '✓?' : '🗑'; }
  // first tap arms the button, second tap wipes: no browser confirm dialog
  function doClear() {
    if (!$('#clear').classList.contains('sure')) return clearArm(true);
    S.fills[pic.id] = []; S.strokes[pic.id] = []; $('#pic .ink').innerHTML = ''; delete S.done[pic.id]; undo = []; regs.forEach(r => r.style.fill = ''); save(); clearArm(false);
  }
  function celebrate() {
    $('#yay').hidden = false;
    if (QA) return;
    for (let i = 0; i < 60; i++) {
      const c = document.createElement('div'); c.className = 'confetti';
      c.style.cssText = `left:${Math.random() * 100}vw;background:${COLORS[i % 15]};animation-duration:${1.5 + Math.random() * 2}s;animation-delay:${Math.random() * .6}s`;
      document.body.appendChild(c); setTimeout(() => c.remove(), 4500);
    }
  }

  // ---- palette ----
  function palette() {
    const box = $('#palette');
    const add = (c, label, cls = '') => {
      const b = document.createElement('button'); b.className = 'sw ' + cls; b.dataset.c = c; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', label);
      if (!cls) b.style.background = c; if (cls === 'eraser') b.textContent = '🧽';
      b.onclick = () => pick(c); box.appendChild(b);
    };
    for (const [m, icon, label] of [['fill', '🪣', 'Fill tool'], ['crayon', '🖍️', 'Crayon tool']]) {
      const b = document.createElement('button'); b.className = 'sw tool'; b.dataset.m = m; b.textContent = icon; b.setAttribute('aria-label', label);
      b.onclick = () => setMode(m); box.appendChild(b);
    }
    COLORS.forEach((c, i) => add(c, 'Color ' + (i + 1)));
    add(RAINBOW, 'Surprise color', 'rainbow'); add(ERASER, 'Eraser', 'eraser');
    pick(color); setMode(mode);
  }
  function pick(c) { color = c; document.querySelectorAll('.sw[data-c]').forEach(b => { const on = b.dataset.c === c; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); }

  function setMode(m) {
    mode = m; document.querySelectorAll('.tool').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    $('#pic').classList.toggle('drawing', m === 'crayon');
  }

  // ---- crayon: drag to draw; with the eraser picked, drag over strokes to rub them out ----
  let cur = null;
  const svgPt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('#pic').getScreenCTM().inverse()); return [Math.round(p.x), Math.round(p.y)]; };
  function rub(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY), ink = $('#pic .ink');
    if (!el || el.parentNode !== ink) return;
    const i = [...ink.children].indexOf(el);
    undo.push(['unink', i, S.strokes[pic.id].splice(i, 1)[0]]); el.remove(); save(); blip();
  }
  $('#pic').addEventListener('pointerdown', e => {
    if (mode === 'fill') { const r = e.target.closest('.r'); if (r) fill(+r.dataset.i, color); return; }
    try { $('#pic').setPointerCapture(e.pointerId); } catch {}
    clearArm(false);
    if (color === ERASER) { cur = 'rub'; $('#pic').classList.add('erasing'); return rub(e); }
    const [x, y] = svgPt(e);
    cur = { c: color === RAINBOW ? COLORS[Math.random() * 15 | 0] : color, d: `M${x} ${y} L${x} ${y}`, last: [x, y] };
    cur.el = $('#pic .ink').appendChild(strokeEl(cur));
  });
  $('#pic').addEventListener('pointermove', e => {
    if (!cur) return;
    if (cur === 'rub') return rub(e);
    const [x, y] = svgPt(e);
    if (Math.hypot(x - cur.last[0], y - cur.last[1]) < 3) return;
    cur.d += ` L${x} ${y}`; cur.last = [x, y]; cur.el.setAttribute('d', cur.d);
  });
  function endStroke() {
    if (cur && cur !== 'rub') { S.strokes[pic.id].push({ c: cur.c, d: cur.d }); undo.push(['ink']); save(); blip(); }
    cur = null; $('#pic').classList.remove('erasing');
  }
  $('#pic').addEventListener('pointerup', endStroke);
  $('#pic').addEventListener('pointercancel', endStroke);
  $('#back').onclick = gallery;
  $('#undo').onclick = doUndo;
  $('#clear').onclick = doClear;
  const muteIcon = () => $('#mute').textContent = S.muted ? '🔇' : '🔊';
  $('#mute').onclick = () => { S.muted = !S.muted; save(); muteIcon(); };
  $('#yay-keep').onclick = () => $('#yay').hidden = true;
  $('#yay-more').onclick = gallery;

  palette(); muteIcon(); gallery();

  // ---- screenshots (tools/qa.py --shots) ----
  const shot = (location.hash.match(/^#shot=(\w+)/) || [])[1];
  if (shot) {
    localStorage.removeItem(KEY); S = load(); S.muted = true;
    const paintAll = id => { open(id); regs.forEach((_, i) => setFill(i, COLORS[(i * 5 + 2) % COLORS.length])); };
    if (shot === 'gallery') { ['cat', 'flower', 'rocket'].forEach(paintAll); S.done.cat = true; gallery(); }
    if (shot === 'all') { PICS.forEach(p => paintAll(p.id)); gallery(); }
    if (shot === 'paint' || shot === 'phone' || shot === 'tablet') { open('butterfly'); regs.forEach((_, i) => i % 3 && setFill(i, COLORS[(i * 3) % COLORS.length])); pick(COLORS[8]); }
    if (shot === 'yay') { open('dino'); regs.forEach((_, i) => i && setFill(i, COLORS[(i * 5 + 3) % COLORS.length])); fill(0, COLORS[11]); }
    if (shot === 'icon') { open('butterfly'); regs.forEach((_, i) => setFill(i, ['#bfe6ff', '#a6e05a', '#ff7eb6', '#8e5cd9', '#ff7eb6', '#8e5cd9', '#ffd93b', '#ffd93b', '#ffd93b', '#ffd93b', '#ff9a3c', '#ff9a3c', '#3a6fe0', '#3a6fe0'][i]));
      document.body.innerHTML = `<svg class="art" viewBox="2 2 396 396" style="position:fixed;inset:0;width:100vw;height:100vh">${$('#pic').innerHTML}</svg>`; }
    if (shot === 'draw') {
      open('blank'); setFill(0, '#bfe6ff'); setMode('crayon');
      const sts = [['#3fb67a', 'M10 330 Q100 300 200 330 T390 325'], ['#ffd93b', 'M300 80 L330 80 M315 60 L315 100 M300 65 L330 95 M330 65 L300 95'],
        ['#ff4d4d', 'M120 250 Q90 200 130 180 Q170 170 160 230 Q190 170 230 190 Q260 220 200 270 Q160 300 120 250'], ['#8e5cd9', 'M60 120 Q90 60 130 120 T200 120 T270 120'],
        ['#3a6fe0', 'M150 290 L150 330 M240 290 L240 330'], ['#ff7eb6', 'M40 380 L80 360 L120 385 L170 360 L220 385 L270 360 L320 385 L360 362']];
      sts.forEach(([c, d]) => { S.strokes.blank.push({ c, d }); $('#pic .ink').appendChild(strokeEl({ c, d })); }); pick('#ff9a3c');
    }
    localStorage.removeItem(KEY);
  }

  // test hooks for qa.js
  window.G = { PICS, COLORS, RAINBOW, ERASER, open, fill, pick, setMode, gallery, load, S: () => S, setS: s => S = s, regs: () => regs };
  if (QA) { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();
