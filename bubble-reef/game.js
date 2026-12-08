// Inko's Bubble Reef: pop letter bubbles by pressing keys. No timers, no lives: bubbles wait.
// Progress saves in localStorage 'typing-v1'.
(() => {
  const QA = location.hash === '#qa', SHOT = (location.hash.match(/^#shot=([\w-]+)/) || [])[1], KEY = 'typing-v1';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const soon = (fn, ms) => QA ? fn() : setTimeout(fn, ms);   // game-visible delays run at once under QA
  let clock = null; const now = () => clock ?? performance.now();   // QA sets game time for the pace bot
  const LOW = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.hardwareConcurrency || 4) <= 2;
  const TOUCH = matchMedia('(pointer: coarse)').matches;

  // ---- fingers: Inko's eight arms use the same colours as the keys ----
  const FINGERS = [
    { name: 'left pinky', c: '#ff6b6b', keys: 'qaz' }, { name: 'left ring', c: '#ffa94d', keys: 'wsx' },
    { name: 'left middle', c: '#ffd43b', keys: 'edc' }, { name: 'left pointer', c: '#69db7c', keys: 'rfvtgb' },
    { name: 'right pointer', c: '#4dabf7', keys: 'yhnujm' }, { name: 'right middle', c: '#7c8cff', keys: 'ik' },
    { name: 'right ring', c: '#f783ac', keys: 'ol' }, { name: 'right pinky', c: '#38d9a9', keys: 'p;' },
  ];
  const FINGER_OF = { ' ': 8 }; FINGERS.forEach((f, i) => [...f.keys].forEach(k => FINGER_OF[k] = i));
  const ROWS = ['qwertyuiop', 'asdfghjkl;', 'zxcvbnm'];
  const HOME = 'asdfjkl;';
  const STEPS = [['f', 'j'], ['d', 'k'], ['s', 'l'], ['a'], ['g', 'h']];   // stage 1, introduced a step per round
  const ROUND_LEN = 20, FRIEND_EVERY = 4;
  const mix = (hex, w) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - w) + 255 * w)).join(',')})`; };

  // ---- save ----
  const blank = () => ({ stage: 1, stats: {}, rounds: [], stars: {}, stickers: [], unlocked: 1, muted: false, voice: true, hands: true });
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === 'object' && !Array.isArray(s) && Array.isArray(s.rounds) && Array.isArray(s.stickers) && s.stats && typeof s.stats === 'object') return { ...blank(), ...s };
    } catch {}
    return blank();
  }
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

  // ---- voice ----
  const said = [];
  function say(text) {
    if (!S.voice) return;
    said.push(text);   // what was asked for, so QA can check it while real speech stays off
    if (QA || SHOT || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.rate = .85; u.pitch = 1.25;
      const v = speechSynthesis.getVoices().find(v => /en[-_](US|GB|AU)/.test(v.lang) && /Samantha|Karen|Google|Female/i.test(v.name));
      if (v) u.voice = v;
      u.onstart = () => SFX.duck(true); u.onend = u.onerror = () => SFX.duck(false);
      speechSynthesis.speak(u);
    } catch {}
  }
  const sayLetter = ch => say(ch.toUpperCase() + '.');

  // ---- drawings ----
  const qpt = (a, c, b, u) => [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]];
  function inkoSVG() {
    const arms = FINGERS.map((f, i) => {
      const t = (i - 3.5) / 3.5, s = Math.sign(t), a = [100 + t * 34, 116], b = [100 + t * 86, 178 - Math.abs(t) * 36];
      const c = [a[0] + t * 16, 198 - Math.abs(t) * 12], tip = [b[0] + s * 13, b[1] - 13];
      const d = `M${a} Q${c} ${b} Q${b[0] + s * 11},${b[1] + 1} ${tip}`;
      const dots = [.45, .7].map(u => { const p = qpt(a, c, b, u); return `<circle cx="${p[0].toFixed(1)}" cy="${(p[1] + 3).toFixed(1)}" r="2.6" class="sk"/>`; }).join('');
      return `<g class="arm" data-f="${i}" style="transform-origin:${a[0]}px ${a[1]}px;--d:${(i * .37) % 1.5}s"><path class="ao" d="${d}"/><path class="ai" d="${d}"/>${dots}<circle class="tip" cx="${tip[0]}" cy="${tip[1]}" r="8.5" fill="${f.c}"/></g>`;
    });
    const armsSVG = [0, 7, 1, 6, 2, 5, 3, 4].map(i => arms[i]).join('');   // outer arms first, so no arm hides another's coloured tip
    return `<svg class="inko" viewBox="0 0 200 210" aria-label="Inko the octopus">
      <ellipse cx="100" cy="200" rx="78" ry="8" fill="#0003"/>
      <g class="bob">${armsSVG}
        <path class="body" d="M38 110 C32 50 68 20 100 20 C132 20 168 50 162 110 C162 128 140 136 100 136 C60 136 38 128 38 110 Z"/>
        <circle cx="70" cy="50" r="7" class="spot"/><circle cx="128" cy="44" r="5" class="spot"/><circle cx="114" cy="32" r="3.5" class="spot"/><circle cx="148" cy="76" r="4" class="spot"/>
        <ellipse cx="66" cy="44" rx="15" ry="8" fill="#fff" opacity=".45" transform="rotate(-32 66 44)"/>
        <g class="flower" transform="translate(132 30)">${[0, 72, 144, 216, 288].map(r => `<circle cx="0" cy="-7" r="6.5" transform="rotate(${r})"/>`).join('')}<circle r="4.5" fill="#ffe066"/></g>
        <g class="eyes"><ellipse cx="78" cy="86" rx="16" ry="19" class="ew"/><ellipse cx="122" cy="86" rx="16" ry="19" class="ew"/>
          <g class="pup"><circle cx="80" cy="90" r="10"/><circle cx="124" cy="90" r="10"/><circle cx="84" cy="85" r="4" fill="#fff"/><circle cx="128" cy="85" r="4" fill="#fff"/><circle cx="77" cy="95" r="1.8" fill="#fff"/><circle cx="121" cy="95" r="1.8" fill="#fff"/></g></g>
        <path class="heyes" d="M63 90 Q78 72 93 90 M107 90 Q122 72 137 90"/>
        <ellipse cx="58" cy="108" rx="10" ry="6" class="cheek"/><ellipse cx="142" cy="108" rx="10" ry="6" class="cheek"/>
        <path class="m1" d="M89 108 Q100 119 111 108"/>
        <path class="m2" d="M87 105 Q100 128 113 105 Z"/>
      </g></svg>`;
  }
  const O = 'stroke="#3b2a4a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  const face = (x1, x2, y, my = y + 10) => `<circle cx="${x1}" cy="${y}" r="4.5" fill="#2a1840"/><circle cx="${x2}" cy="${y}" r="4.5" fill="#2a1840"/><circle cx="${x1 + 1.5}" cy="${y - 1.5}" r="1.6" fill="#fff"/><circle cx="${x2 + 1.5}" cy="${y - 1.5}" r="1.6" fill="#fff"/>
    <ellipse cx="${x1 - 4}" cy="${y + 7}" rx="4" ry="2.5" fill="#ff8fb8" opacity=".8"/><ellipse cx="${x2 + 4}" cy="${y + 7}" rx="4" ry="2.5" fill="#ff8fb8" opacity=".8"/>
    <path d="M${(x1 + x2) / 2 - 5} ${my} Q${(x1 + x2) / 2} ${my + 5} ${(x1 + x2) / 2 + 5} ${my}" fill="none" stroke="#3b2a4a" stroke-width="3" stroke-linecap="round"/>`;
  const FRIENDS = {
    crab: { name: 'Crab', svg: `<g ${O}><path d="M30 62 L14 70 M30 70 L16 81 M70 62 L86 70 M70 70 L84 81 M34 54 Q22 46 22 34 M66 54 Q78 46 78 34 M43 48 L40 34 M57 48 L60 34" fill="none"/>
      <path d="M12 32 Q8 14 24 15 L20 25 L30 23 Q32 36 12 32 Z M88 32 Q92 14 76 15 L80 25 L70 23 Q68 36 88 32 Z" fill="#ff7a5c"/>
      <ellipse cx="50" cy="62" rx="27" ry="18" fill="#ff7a5c"/><circle cx="40" cy="32" r="6.5" fill="#fff"/><circle cx="60" cy="32" r="6.5" fill="#fff"/></g>
      <circle cx="41" cy="33" r="3" fill="#2a1840"/><circle cx="61" cy="33" r="3" fill="#2a1840"/><ellipse cx="38" cy="66" rx="4" ry="2.5" fill="#ff4f7b" opacity=".6"/><ellipse cx="62" cy="66" rx="4" ry="2.5" fill="#ff4f7b" opacity=".6"/>
      <path d="M44 66 Q50 72 56 66" fill="none" stroke="#3b2a4a" stroke-width="3" stroke-linecap="round"/>` },
    seahorse: { name: 'Seahorse', svg: `<g ${O}><path d="M50 78 C46 92 30 90 32 80 C34 72 44 74 41 81" fill="none" stroke-width="7"/><path d="M50 78 C46 92 30 90 32 80 C34 72 44 74 41 81" fill="none" stroke="#ffd166" stroke-width="3"/>
      <path d="M40 30 L30 34 L38 40 L28 46 L38 52" fill="#ffb347"/>
      <path d="M52 22 C36 30 34 50 42 62 C46 70 48 74 50 80 C60 72 66 60 60 46 C58 40 62 36 64 32 Z" fill="#ffd166"/>
      <path d="M50 14 C64 10 72 20 70 30 L88 30 L88 38 L68 38 C62 42 54 40 50 36 C44 30 44 18 50 14 Z" fill="#ffd166"/>
      <path d="M48 50 Q56 52 54 60 M46 58 Q54 61 51 68" fill="none" stroke-width="2.5"/></g>
      <circle cx="60" cy="24" r="4.5" fill="#2a1840"/><circle cx="61.5" cy="22.5" r="1.6" fill="#fff"/><ellipse cx="62" cy="33" rx="4" ry="2.5" fill="#ff8fb8" opacity=".8"/>` },
    clownfish: { name: 'Clownfish', svg: `<g ${O}><path d="M74 50 L94 34 Q88 50 94 66 Z" fill="#ff9f43"/><path d="M38 32 Q50 16 62 32 Z M42 68 Q50 80 58 68 Z" fill="#ff9f43"/>
      <ellipse cx="46" cy="50" rx="31" ry="21" fill="#ff9f43"/>
      <path d="M38 30 Q31 50 38 70 L47 71 Q40 50 47 29 Z M60 32 Q55 50 60 68 L67 64 Q62 50 67 36 Z" fill="#fff" stroke-width="3"/></g>
      ${face(24, 34, 46, 54)}` },
    jelly: { name: 'Jellyfish', svg: `<g ${O}><path d="M30 58 Q24 68 31 76 Q38 84 30 94 M43 60 Q38 72 45 80 Q50 88 44 96 M57 60 Q62 72 55 80 Q50 88 56 96 M70 58 Q76 68 69 76 Q62 84 70 94" fill="none" stroke="#c77dff" stroke-width="5"/>
      <path d="M16 56 C16 18 84 18 84 56 Q76 63 67 56 Q58 63 50 56 Q42 63 33 56 Q24 63 16 56 Z" fill="#ffa6d6"/></g>
      <ellipse cx="36" cy="30" rx="8" ry="4" fill="#fff" opacity=".6" transform="rotate(-25 36 30)"/>${face(40, 60, 42)}` },
    turtle: { name: 'Turtle', svg: `<g ${O}><ellipse cx="24" cy="70" rx="10" ry="6" fill="#b7e88a"/><ellipse cx="72" cy="72" rx="10" ry="6" fill="#b7e88a"/><circle cx="84" cy="52" r="13" fill="#b7e88a"/>
      <path d="M14 64 C14 26 78 26 78 64 Z" fill="#69c97a"/><path d="M38 46 L46 40 L54 46 L52 56 L40 56 Z M22 58 L28 48 M70 58 L64 48" fill="#9be3a4" stroke-width="3"/>
      <path d="M10 64 H82 Q82 72 74 72 H18 Q10 72 10 64 Z" fill="#ffe08a"/></g>
      <circle cx="86" cy="48" r="3.8" fill="#2a1840"/><circle cx="87" cy="47" r="1.3" fill="#fff"/><ellipse cx="89" cy="57" rx="3.5" ry="2" fill="#ff8fb8"/><path d="M80 57 Q84 61 88 58" fill="none" stroke="#3b2a4a" stroke-width="2.5" stroke-linecap="round"/>` },
    star: { name: 'Starfish', svg: `<path d="${[...Array(10)].map((_, i) => { const a = Math.PI / 5 * i - Math.PI / 2, d = i % 2 ? 19 : 44; return (i ? 'L' : 'M') + (50 + d * Math.cos(a)).toFixed(1) + ' ' + (54 + d * Math.sin(a)).toFixed(1); }).join(' ')} Z" fill="#ffb4a2" stroke="#3b2a4a" stroke-width="5" stroke-linejoin="round"/>
      <g fill="#ff8a70"><circle cx="50" cy="24" r="2.5"/><circle cx="24" cy="46" r="2.5"/><circle cx="76" cy="46" r="2.5"/><circle cx="34" cy="78" r="2.5"/><circle cx="66" cy="78" r="2.5"/></g>${face(43, 57, 50)}` },
  };
  const STICKERS = ['crab', 'seahorse', 'clownfish', 'jelly', 'turtle', 'star', 'inko'];   // shortcut: 7 for slice 1, slice 2 grows this to 36
  const art = id => id === 'inko' ? inkoSVG() : `<svg viewBox="0 0 100 100">${FRIENDS[id].svg}</svg>`;
  const STAR = `<svg viewBox="0 0 100 100"><path d="${[...Array(10)].map((_, i) => { const a = Math.PI / 5 * i - Math.PI / 2, d = i % 2 ? 22 : 46; return (i ? 'L' : 'M') + (50 + d * Math.cos(a)).toFixed(1) + ' ' + (54 + d * Math.sin(a)).toFixed(1); }).join(' ')} Z"/></svg>`;

  // ---- on-screen keyboard (page buttons only: no input element, so the iOS keyboard never opens) ----
  const keyEl = {};
  function buildKeyboard() {
    const kb = $('#kb');
    const mk = (k, label) => {
      const b = document.createElement('button'), f = FINGER_OF[k], c = f === 8 ? '#b9a7d6' : FINGERS[f].c;
      b.className = 'key' + (k === 'f' || k === 'j' ? ' bump' : '') + (k === ' ' ? ' space' : '');
      b.dataset.k = k; b.style.setProperty('--c', c); b.style.setProperty('--t', mix(c, .62)); b.style.setProperty('--s', mix(c, .1));
      b.innerHTML = `<span>${label}</span>`; b.setAttribute('aria-label', k === ' ' ? 'space' : k);
      b.addEventListener('pointerdown', e => { e.preventDefault(); press(k); });
      keyEl[k] = b; return b;
    };
    ROWS.forEach((row, ri) => { const r = document.createElement('div'); r.className = 'row r' + ri; [...row].forEach(k => r.appendChild(mk(k, k))); kb.appendChild(r); });
    const r = document.createElement('div'); r.className = 'row r3'; r.appendChild(mk(' ', 'space')); kb.appendChild(r);
  }
  function flashKey(k) { const b = keyEl[k]; if (!b) return; b.classList.remove('down'); b.offsetWidth; b.classList.add('down'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('down'), 140); }

  // ---- hand guide: two cartoon hands, the finger for the current key lights up ----
  function buildHands() {
    const X = [62, 88, 114, 140, 280, 306, 332, 358], H = [34, 46, 52, 46, 46, 52, 46, 34];
    const fingers = X.map((x, i) => `<g class="finger" data-f="${i}"><rect x="${x - 11}" y="${64 - H[i]}" width="22" height="${H[i] + 24}" rx="11" class="fs"/>
      <circle cx="${x}" cy="${76 - H[i]}" r="7" fill="${FINGERS[i].c}"/><path class="arrow" d="M${x - 14} ${32 - H[i]} L${x + 14} ${32 - H[i]} L${x} ${52 - H[i]} Z" fill="${FINGERS[i].c}"/></g>`).join('');
    const thumbs = [[164, -38], [256, 38]].map(([x, r]) => `<g class="finger" data-f="8"><rect x="${x - 10}" y="58" width="20" height="40" rx="10" class="fs" transform="rotate(${r} ${x} 88)"/></g>`).join('');
    $('#hands').innerHTML = `<svg viewBox="0 0 420 110" aria-label="Hand guide">${thumbs}<rect x="48" y="62" width="116" height="60" rx="26" class="palm"/><rect x="256" y="62" width="116" height="60" rx="26" class="palm"/>${fingers}</svg>`;
  }
  function lightFinger(f) { $$('#hands .finger').forEach(g => g.classList.toggle('on', Array.isArray(f) ? f.includes(+g.dataset.f) : +g.dataset.f === f)); }
  function handsShown() { $('#hands').hidden = !S.hands && !$('#hands').classList.contains('force'); $('#hands-btn').classList.toggle('off', !S.hands); }

  // ---- particles (one canvas over the scene) and floating words ----
  const cv = $('#fx'), cx = cv.getContext('2d'); let parts = [], raf = 0;
  function burst(x, y, color, n) {
    n = LOW ? Math.ceil(n / 4) : n;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 1.5 + Math.random() * 4.5; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, r: 2 + Math.random() * 5, life: 1, c: i % 3 ? color : '#ffffff' }); }
    parts.push({ ring: true, x, y, r: 10, life: 1, c: '#ffffff' });
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame() {
    const sc = $('#scene'), w = sc.clientWidth, h = sc.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== (w * dpr | 0) || cv.height !== (h * dpr | 0)) { cv.width = w * dpr; cv.height = h * dpr; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h);
    parts = parts.filter(p => (p.life -= p.ring ? .045 : .022) > 0);
    for (const p of parts) {
      cx.globalAlpha = Math.min(1, p.life * 1.5);
      if (p.ring) { p.r += 5; cx.strokeStyle = p.c; cx.lineWidth = 4 * p.life; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.stroke(); continue; }
      p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy = p.vy * .97 - .04;   // bubbles drift up in water
      cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r * (.5 + p.life / 2), 0, 6.283); cx.fill();
    }
    SFX.tick();
    raf = parts.length ? requestAnimationFrame(frame) : 0;
  }
  setInterval(() => SFX.tick(), 1000);
  function float(text, x, y, color) {
    const d = document.createElement('div'); d.className = 'float'; d.textContent = text;
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.color = color; $('#floats').appendChild(d);
    setTimeout(() => d.remove(), 1100);
  }
  const center = el => { const r = el.getBoundingClientRect(), s = $('#scene').getBoundingClientRect(); return [r.left + r.width / 2 - s.left, r.top + r.height / 2 - s.top]; };
  function kick(cls = 'kick') { const st = $('#stage'); st.classList.remove('kick', 'shake'); st.offsetWidth; st.classList.add(cls); }
  function inkoMood(m, ms = 700) { const i = $('#inko svg'); i.classList.remove('happy', 'hmm'); i.offsetWidth; i.classList.add(m); clearTimeout(i._t); i._t = setTimeout(() => i.classList.remove(m), ms); }
  function arm(f, cls) { const a = $(`#inko .arm[data-f="${f}"]`); if (!a) return; a.classList.remove('swing', 'wiggle'); void a.getBoundingClientRect(); a.classList.add(cls); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove(cls), 700); }

  // ---- rounds ----
  let R = null, homeDone = false;
  const starsFor = acc => acc >= .9 ? 3 : acc >= .75 ? 2 : 1;
  function poolSteps() { const done = S.rounds.filter(r => r.stage === 1 && r.acc >= .5).length; return STEPS.slice(0, Math.min(done + 2, STEPS.length)); }
  function makeLetters() {
    const steps = poolSteps(), pool = steps.flat(), fresh = steps.at(-1), unseen = pool.filter(c => !S.stats[c]);
    const out = unseen.length ? unseen : [...fresh];   // letters she has never met (or the newest step) come first so the voice introduces them
    while (out.length < ROUND_LEN) { const c = pool[Math.random() * pool.length | 0]; if (out.at(-1) === c && out.at(-2) === c) continue; out.push(c); }
    return { letters: out, pool, fresh };
  }
  function start() {
    SFX.tap();
    const m = makeLetters();
    R = { ...m, i: 0, misses: 0, first: 0, wrong: 0, streak: 0, startT: 0, endT: 0, friendT: [], friendsShown: [], els: [], ready: false, done: false, hf: false, hj: false,
      friendOrder: Object.keys(FRIENDS).sort(() => Math.random() - .5) };
    $('#title').hidden = true; $('#end').hidden = true; $('#play').hidden = false;
    $('#friends').innerHTML = ''; $$('#stage .bub').forEach(b => b.remove());
    $$('.key').forEach(b => { b.classList.toggle('off', !m.pool.includes(b.dataset.k)); b.classList.remove('hint', 'home'); });
    $('#prog-fill').style.width = '0%';
    $$('#prog .mk').forEach(e => e.classList.remove('got'));
    unforceHands();
    syncBubbles();
    if (homeDone) begin(); else homeRow();
  }
  function homeRow() {
    $('#homerow').hidden = false; $('#hr-f').classList.remove('lit'); $('#hr-j').classList.remove('lit');
    $('#hr-text').innerHTML = TOUCH ? 'These are the home keys.<br>Your fingers rest here!' : 'Put your fingers on the home row.<br>Feel the bumps on F and J!';
    [...HOME].forEach(k => keyEl[k].classList.add('home'));
    keyEl.f.classList.add('hint'); keyEl.j.classList.add('hint');
    $('#hands').classList.add('force'); handsShown(); lightFinger([0, 1, 2, 3, 4, 5, 6, 7]);
    say('Home row! Press F and J to start.');
  }
  function begin() {
    $('#homerow').hidden = true; $$('.key').forEach(b => b.classList.remove('hint', 'home'));
    $('#hands').classList.remove('force'); handsShown();
    R.ready = true; R.startT = now(); showCurrent();
  }
  function showCurrent() {
    const ch = R.letters[R.i]; lightFinger(FINGER_OF[ch]);
    sayLetter(ch);
  }
  function mkBubble(i) {
    const ch = R.letters[i], b = document.createElement('div'), f = FINGERS[FINGER_OF[ch]];
    const isNew = R.letters.indexOf(ch) === i && !S.stats[ch];   // first time she ever meets this letter
    b.className = 'bub s3'; b.dataset.i = i; b.style.setProperty('--c', f.c);
    b.innerHTML = `<span>${ch}</span>${isNew ? '<i>new!</i>' : ''}`;
    $('#stage').appendChild(b); b.offsetWidth; return b;
  }
  function syncBubbles() {
    for (let j = 0; j < 3; j++) {
      const i = R.i + j; if (i >= R.letters.length) break;
      const b = R.els[i] || (R.els[i] = mkBubble(i));
      b.classList.remove('s0', 's1', 's2', 's3'); b.classList.add('s' + j);
    }
  }

  function press(k) {
    SFX.init();
    flashKey(k);
    const f = FINGER_OF[k];
    if (!R || R.done || $('#play').hidden) { SFX.key(f, null); return; }
    if (!R.ready) {   // home-row moment: F and J (any order, or both at once) start the round
      const hit = k === 'f' || k === 'j';
      SFX.key(f, hit ? true : null);
      if (hit) { R['h' + k] = true; $('#hr-' + k).classList.add('lit'); keyEl[k].classList.remove('hint'); arm(f, 'swing'); }
      if (R.hf && R.hj) { homeDone = true; SFX.chime(); inkoMood('happy'); begin(); }
      return;
    }
    const want = R.letters[R.i];
    if (k === want) correct(k); else wrong(k, want);
  }
  function stat(ch, field) { (S.stats[ch] = S.stats[ch] || { hit: 0, miss: 0 })[field]++; }
  function correct(k) {
    const f = FINGER_OF[k], b = R.els[R.i], [x, y] = center(b), col = FINGERS[f].c;
    stat(k, 'hit');
    if (R.misses === 0) { R.first++; R.streak++; } else R.streak = 0;
    SFX.key(f, true); SFX.pop();
    burst(x, y, col, 26); arm(f, 'swing'); inkoMood('happy'); kick();
    b.classList.add('pop'); setTimeout(() => b.remove(), 450);
    float(['Pop!', 'Yay!', 'Pop!', 'Wow!'][R.i % 4], x, y - 30, col);
    R.misses = 0; R.i++;
    $$('.key.hint').forEach(e => e.classList.remove('hint')); unforceHands();
    $('#prog-fill').style.width = (R.i / ROUND_LEN * 100) + '%';
    let praise = '';
    if (R.streak > 0 && R.streak % 3 === 0) { SFX.chime(); praise = ['Super! ', 'Great! ', 'Amazing! '][(R.streak / 3 - 1) % 3]; float('★ ' + praise.trim(), x, y - 70, '#fff'); }
    if (R.i % FRIEND_EVERY === 0) friendArrives();
    if (R.i >= ROUND_LEN) return finish();
    syncBubbles();
    const next = R.letters[R.i]; lightFinger(FINGER_OF[next]);
    say(praise + next.toUpperCase() + '.');
  }
  function wrong(k, want) {
    R.misses++; R.wrong++; R.streak = 0; stat(want, 'miss');
    SFX.key(FINGER_OF[k], false); SFX.bloop();
    const kb = keyEl[k]; if (kb) { kb.classList.remove('nope'); kb.offsetWidth; kb.classList.add('nope'); setTimeout(() => kb.classList.remove('nope'), 400); }
    keyEl[want].classList.add('hint');
    arm(FINGER_OF[want], 'wiggle'); inkoMood('hmm', 900); kick('shake');
    const b = R.els[R.i]; b.classList.remove('wob'); b.offsetWidth; b.classList.add('wob');
    if (R.misses >= 2) {   // second miss: say the letter again and point at the finger
      sayLetter(want);
      $('#hands').classList.add('force'); handsShown();
      $$('#hands .finger').forEach(g => g.classList.toggle('point', +g.dataset.f === FINGER_OF[want]));
    }
  }
  function unforceHands() { $('#hands').classList.remove('force'); $$('#hands .finger').forEach(g => g.classList.remove('point')); handsShown(); }

  // friends swim in every 4 correct bubbles and stay for the round
  function friendArrives() {
    const n = R.friendT.length, id = R.friendOrder[n % R.friendOrder.length];
    R.friendT.push(now()); R.friendsShown.push(id);
    const sc = $('#scene'), wide = sc.clientWidth / sc.clientHeight > 1.25;
    const spots = wide ? [[4, 58], [86, 52], [14, 14], [78, 12], [4, 12]] : [[3, 12], [82, 12], [22, 22], [62, 22], [42, 11]];
    const [l, t] = spots[n % 5], d = document.createElement('div');
    d.className = 'friend ' + (l < 50 ? 'from-l' : 'from-r'); d.dataset.id = id; d.style.left = l + '%'; d.style.top = t + '%';
    d.innerHTML = `<div class="fr-in">${art(id)}</div><b>${FRIENDS[id].name}!</b>`;
    $('#friends').appendChild(d); d.offsetWidth; d.classList.add('here');
    $$('#prog .mk')[n]?.classList.add('got');
    SFX.swish();
  }

  function finish() {
    R.done = true; R.endT = now();
    const acc = R.first / ROUND_LEN, stars = starsFor(acc), secs = Math.max(1, (R.endT - R.startT) / 1000);
    const owned = new Set(S.stickers), next = STICKERS.find(s => !owned.has(s)) || STICKERS[Math.random() * STICKERS.length | 0];
    S.stickers.push(next);
    S.rounds.push({ stage: 1, acc: +acc.toFixed(3), stars, lpm: +(ROUND_LEN / secs * 60).toFixed(1), secs: Math.round(secs), t: Date.now() });
    S.rounds = S.rounds.slice(-50); S.stars[1] = Math.max(S.stars[1] || 0, stars); save();
    lightFinger(-1);
    say(stars === 3 ? 'Amazing! Three stars!' : stars === 2 ? 'Great job! Two stars!' : 'You did it! Well done!');
    soon(() => { SFX.sting(); showEnd(acc, stars, next); }, 750);
  }
  function showEnd(acc, stars, sticker) {
    $('#end').hidden = false;
    $('#end-title').textContent = ['', 'You did it!', 'Great job!', 'Amazing!'][stars];
    $('#stars').innerHTML = [0, 1, 2].map(i => `<div class="star${i < stars ? ' lit' : ''}" style="animation-delay:${.25 + i * .3}s">${STAR}</div>`).join('');
    roll($('#acc-n'), R.first);
    $('#sticker').innerHTML = art(sticker); $('#sticker').className = 'sticker';
    $('#sticker-name').textContent = `New sticker: ${sticker === 'inko' ? 'Inko' : FRIENDS[sticker].name}!`;
    if (!QA) { $$('#stars .star.lit').forEach((s, i) => setTimeout(() => SFX.key(4 + i, true), 250 + i * 300)); burst(innerWidth / 2, innerHeight * .3, '#ffd43b', 40); }
  }
  function roll(el, to) {   // counter rolls up with an ease-out
    if (QA) { el.textContent = to; return; }
    const t0 = performance.now(), step = () => { const u = Math.min(1, (performance.now() - t0) / 900); el.textContent = Math.round(to * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(step); };
    step();
  }

  function title() {
    $('#play').hidden = true; $('#end').hidden = true; $('#title').hidden = false; R = null;
    if (window.speechSynthesis && !QA) speechSynthesis.cancel();
    $('#shelf').innerHTML = S.stickers.length ? [...new Set(S.stickers)].map(id => `<div class="sticker mini">${art(id)}</div>`).join('') : '<p>Pop bubbles to win stickers!</p>';
  }

  // ---- buttons and input ----
  const icons = () => { $('#mute').textContent = S.muted ? '🔇' : '🔊'; $('#voice').classList.toggle('off', !S.voice); SFX.setMuted(S.muted); handsShown(); };
  $('#mute').onclick = () => { S.muted = !S.muted; save(); icons(); SFX.tap(); };
  $('#voice').onclick = () => { S.voice = !S.voice; save(); icons(); SFX.tap(); if (S.voice) say('Hello!'); else if (window.speechSynthesis) speechSynthesis.cancel(); };
  $('#hands-btn').onclick = () => { S.hands = !S.hands; save(); icons(); SFX.tap(); };
  $('#home-btn').onclick = $('#end-home').onclick = () => { SFX.tap(); title(); };
  $('#play-btn').onclick = $('#again').onclick = start;
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter' && (!$('#title').hidden || !$('#end').hidden)) { e.preventDefault(); return start(); }
    const k = e.key.length === 1 ? e.key.toLowerCase() : '';
    if (!(k in keyEl)) return;
    e.preventDefault(); if (e.repeat) return;
    $('#kb').classList.add('mini');   // real keyboard in use: the on-screen board shrinks to a finger map
    press(k);
  });
  document.addEventListener('pointerdown', () => { SFX.init(); $('#kb').classList.remove('mini'); }, true);
  for (const ev of ['contextmenu', 'dblclick', 'gesturestart', 'selectstart']) document.addEventListener(ev, e => e.preventDefault());

  // ---- boot ----
  $('#title').prepend(Object.assign($('#sea').cloneNode(true), { id: '' }));
  $('#scene').prepend($('#sea'));
  $('#t-inko').innerHTML = inkoSVG(); $('#inko').innerHTML = inkoSVG();
  $('#prog').insertAdjacentHTML('beforeend', [1, 2, 3, 4, 5].map(i => `<span class="mk" style="left:${i * 20}%"></span>`).join(''));
  buildKeyboard(); buildHands(); icons(); title();
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
  if (LOW) document.body.classList.add('low');

  // ---- press screenshots (tools/qa.py --shots) ----
  if (SHOT) {
    document.body.classList.add('shot');   // headless screenshots do not advance compositor transitions
    localStorage.removeItem(KEY); S = load(); S.muted = true; icons();
    const play = (n, miss) => { homeDone = true; start(); R.letters.slice(0, n).forEach(c => press(c)); if (miss) { press('q'); press('q'); } };
    if (SHOT === 'title') { S.stickers = ['crab', 'star', 'seahorse']; title(); }
    if (SHOT === 'play' || SHOT === 'play-phone' || SHOT === 'play-ipad') play(9);
    if (SHOT === 'home') { homeDone = false; start(); press('f'); }
    if (SHOT === 'miss') play(5, true);
    if (SHOT === 'mini') { play(6); $('#kb').classList.add('mini'); }
    if (SHOT === 'end' || SHOT === 'end-phone') { homeDone = true; start(); R.letters.forEach((c, i) => { if (i === 3) press('q'); press(c); }); }
    if (SHOT === 'icon') document.body.innerHTML = `<div class="icon-shot">${$('#sea').outerHTML}<div>${inkoSVG()}</div></div>`;
    parts = []; localStorage.removeItem(KEY);   // a burst of instant presses would freeze as one blob
  }

  // test hooks for qa.js
  window.G = { FINGERS, FINGER_OF, STEPS, ROUND_LEN, FRIEND_EVERY, keyEl, load, save, start, title, press, starsFor, said,
    S: () => S, setS: s => { S = s; icons(); }, round: () => R, setTime: t => clock = t, parts: () => parts.length, LOW,
    resetHome: () => homeDone = false };
  if (QA) { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();
