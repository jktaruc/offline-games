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
  // reef map stages: each round with ≥ 50% first try adds the next step of letters
  const STAGES = [null,
    { name: 'Home row', steps: [['f', 'j'], ['d', 'k'], ['s', 'l'], ['a'], ['g', 'h']] },
    { name: 'Top row', steps: [['e', 'i'], ['r', 'u'], ['t', 'o'], ['w', 'y'], ['q', 'p']] },
    { name: 'Bottom row', steps: [['c', 'n'], ['m', 'v'], ['b', 'x'], ['z']] },
    // word reefs (slice 5): no letter steps; lesson n uses word groups 1..n (words.js)
    { name: 'Picture words', steps: [], words: WORDS.cvc }, { name: 'Sight words', steps: [], words: WORDS.sight },
    { name: 'Sentences', steps: [], words: WORDS.sent, sent: true },
    // chapter 2 (reefs 7-9): longer words, more sight words, story sentences (sentLen/cap: sentences here are longer)
    { name: 'Long words', steps: [], words: WORDS.long }, { name: 'More sight words', steps: [], words: WORDS.sight2 },
    { name: 'Story sentences', steps: [], words: WORDS.story, sent: true, cap: 40 }];   // slice 6: one sentence a bubble, space between words
  const WORDY = st => !!STAGES[st]?.words;
  const WORD_LEN = 8, SENT_LEN = 3, WORD_CAP = 30;   // 8 words a lesson, at most 30 letters (150 s at 12 LPM)
  const LAST = STAGES.length - 1, STEPS = STAGES[1].steps;
  const ROUND_LEN = 20, FRIEND_EVERY = 4, GOLD_AT = 13, NEW_SHARE = .6;   // GOLD_AT: bubble 14 is golden, the mid-round surprise
  const LESSONS = 5, GAP_CAP = 10000;   // 5 lessons a reef; a look away counts as 10 s at most in the speed score
  const gnum = (st, n) => (st - 1) * LESSONS + n;   // lessons are numbered across the game: Home row 1-5, Top row 6-10, Bottom row 11-15
  // the lesson path of every reef: 3 lessons, the mid monster, 2 lessons, the boss
  const PATH = [['l', 1], ['l', 2], ['l', 3], ['f', 'mid'], ['l', 4], ['l', 5], ['f', 'boss']];
  const fcol = f => f === 8 ? '#b9a7d6' : FINGERS[f].c;   // 8 = the thumbs (space)
  const mix = (hex, w) => { const n = parseInt(hex.slice(1), 16); return `rgb(${[16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - w) + 255 * w)).join(',')})`; };

  // ---- save ----
  const blank = () => ({ stage: 1, stats: {}, rounds: [], stars: {}, stickers: [], unlocked: 1, muted: false, voice: true, vname: '', vrate: 1, hands: true, lessons: {}, best: {}, pals: [], words: [], all: false, speed: { best: 0, last: [] } });
  // slice 1-2 saves have no lessons: the i-th round with ≥ 50% on a stage becomes lesson i (up to 5) with that round's stars
  const migrate = rounds => Object.fromEntries([1, 2, 3].map(st => [st, rounds.filter(r => r && r.stage === st && r.acc >= .5).slice(0, LESSONS).map(r => r.stars || 1)]).filter(([, l]) => l.length));
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === 'object' && !Array.isArray(s) && Array.isArray(s.rounds) && Array.isArray(s.stickers) && s.stats && typeof s.stats === 'object') {
        if (!s.lessons || typeof s.lessons !== 'object' || Array.isArray(s.lessons)) s.lessons = migrate(s.rounds);
        if (!s.best || typeof s.best !== 'object' || Array.isArray(s.best)) delete s.best;
        if (!Array.isArray(s.pals)) delete s.pals;
        if (!Array.isArray(s.words)) delete s.words;
        const o = { ...blank(), ...s };
        // a save that befriended a reef's boss before that reef led anywhere (Rumbly Sea Dragon before slice 5) opens the next reef now
        for (let st = o.unlocked; st < STAGES.length - 1; st++) {
          const boss = Object.keys(FOES).find(id => FOES[id].stage === st && FOES[id].at === 'boss');
          if (!boss || !o.pals.includes(boss)) break;
          o.unlocked = st + 1;
        }
        if (o.all) o.unlocked = STAGES.length - 1;   // Open every reef was on: the new reefs open too
        return o;
      }
    } catch {}
    return blank();
  }
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

  // ---- voice ----
  const said = [];
  let synth = QA || SHOT ? null : window.speechSynthesis, prioUntil = 0;   // QA swaps in a fake synth
  function hush() { prioUntil = 0; if (synth) try { synth.cancel(); } catch {} }
  function say(text, prio = false) {
    if (!S.voice || S.muted) return;
    said.push(text);   // what was asked for, so QA can check it while real speech stays off
    if (!synth || !window.SpeechSynthesisUtterance) return;
    try {
      // iOS Safari can drop an utterance spoken right after cancel(): only cancel when something is still talking, and never cut off praise
      if ((synth.speaking || synth.pending) && performance.now() > prioUntil) synth.cancel();
      if (prio) prioUntil = performance.now() + 2500;
      const u = new SpeechSynthesisUtterance(text); u.rate = .85 * ({ .7: .8, 1: 1, 1.3: 1.25 }[S.vrate] || 1); u.pitch = 1.25;
      const vs = synth.getVoices(), v = (S.vname && vs.find(v => v.name === S.vname)) || vs.find(v => /en[-_](US|GB|AU)/.test(v.lang) && /Samantha|Karen|Google|Female/i.test(v.name));
      if (v) u.voice = v;
      u.onstart = () => SFX.duck(true); u.onend = u.onerror = () => SFX.duck(false);
      synth.speak(u);
    } catch {}
  }
  const showI = it => it.replace(/(^| )i(?= |$)/g, '$1I');   // a lone i reads as "I" wherever a sentence is shown
  const sayText = it => it.length > 1 ? it + '.' : it.toUpperCase() + '.';   // a word is said as a word, a letter by its name
  const sayLetter = ch => say(sayText(ch));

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
    puffer: { name: 'Puffer fish', svg: `<g ${O}><path d="${[...Array(12)].map((_, i) => { const a = Math.PI / 6 * i + .26, c = Math.cos(a), s = Math.sin(a); return `M${(48 + 27 * c).toFixed(1)} ${(54 + 27 * s).toFixed(1)} L${(48 + 37 * c).toFixed(1)} ${(54 + 37 * s).toFixed(1)}`; }).join(' ')}" fill="none" stroke-width="5"/>
      <path d="M74 54 L92 42 Q88 56 92 68 Z" fill="#ffc94d"/><circle cx="48" cy="54" r="29" fill="#ffe08a"/><path d="M26 66 Q48 84 70 66 Q66 80 48 82 Q30 80 26 66 Z" fill="#fff6d1" stroke-width="3"/>
      <path d="M60 58 Q70 54 68 64 Z" fill="#ffc94d" stroke-width="3"/></g>${face(38, 54, 48, 58)}` },
    whale: { name: 'Whale', svg: `<g ${O}><path d="M76 50 Q80 36 94 28 Q92 42 84 50 Q94 52 96 62 Q84 60 76 56 Z" fill="#6aa8ff"/>
      <path d="M8 60 C8 36 40 28 60 36 C74 42 82 52 78 64 C74 78 52 82 34 80 C18 78 8 72 8 60 Z" fill="#6aa8ff"/>
      <path d="M12 66 C24 76 52 78 74 68 C68 77 50 80 34 80 C22 79 14 74 12 66 Z" fill="#d6ecff" stroke-width="3"/>
      <path d="M34 30 Q30 18 22 15 M34 30 Q38 18 46 15 M34 30 L34 13" fill="none" stroke="#7fd3ff" stroke-width="4"/></g>${face(24, 42, 52, 61)}` },
  };
  // 36 stickers: every plain friend first, then the dressed-up looks (a hat sits on each friend's head point)
  const CREATURES = ['crab', 'seahorse', 'clownfish', 'jelly', 'turtle', 'star', 'puffer', 'whale', 'inko'];
  const LOOKS = { '': '', party: 'Party ', rainbow: 'Rainbow ', royal: 'Royal ' };
  const STICKERS = Object.keys(LOOKS).flatMap(l => CREATURES.map(c => l ? c + '-' + l : c));
  const HEAD = { crab: [50, 25], seahorse: [57, 12], clownfish: [28, 33], jelly: [50, 27], turtle: [84, 40], star: [50, 11], puffer: [48, 16], whale: [52, 36], inko: [46, 10] };
  const HATS = { party: '<path d="M-11 0 L0 -26 L11 0 Z" fill="#ff7aa8"/><path d="M-6 -12 L6 -12 M-8.5 -5 L8.5 -5" stroke="#fff"/><circle cy="-27" r="4.5" fill="#ffe066"/>',
    royal: '<path d="M-13 0 L-14 -17 L-6 -8 L0 -20 L6 -8 L14 -17 L13 0 Z" fill="#ffd43b"/><circle cy="-5" r="2.6" fill="#ff6b8b" stroke-width="1.5"/>' };
  const art = id => id === 'inko' ? inkoSVG() : `<svg viewBox="0 0 100 100">${FRIENDS[id].svg}</svg>`;
  const lookOf = id => id.split('-')[1] || '';
  function stickerArt(id) {
    const [c, l = ''] = id.split('-'), hat = HATS[l];
    return `<div class="st-in ${l} c-${c}">${art(c)}${hat ? `<svg class="acc" viewBox="0 0 100 100"><g ${O} stroke-width="3" transform="translate(${HEAD[c]}) rotate(-10)">${hat}</g></svg>` : ''}</div>`;
  }
  const stickerName = id => { const [c, l = ''] = id.split('-'); return LOOKS[l] + (c === 'inko' ? 'Inko' : FRIENDS[c].name); };
  const stickerEl = (id, cls = '') => `<div class="sticker ${lookOf(id)} ${cls}" data-id="${id}">${stickerArt(id)}</div>`;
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
    // the pointer arrow is big (48 x 60, was 28 x 20) so a 7-year-old sees it from across the screen
    const fingers = X.map((x, i) => `<g class="finger" data-f="${i}" style="--fc:${FINGERS[i].c}"><rect x="${x - 11}" y="${64 - H[i]}" width="22" height="${H[i] + 24}" rx="11" class="fs"/>
      <circle cx="${x}" cy="${76 - H[i]}" r="7" fill="${FINGERS[i].c}"/><path class="arrow" d="M${x - 12} ${-8 - H[i]} H${x + 12} V${20 - H[i]} H${x + 24} L${x} ${52 - H[i]} L${x - 24} ${20 - H[i]} H${x - 12} Z" fill="${FINGERS[i].c}"/></g>`).join('');
    const thumbs = [[164, -38], [256, 38]].map(([x, r]) => `<g class="finger" data-f="8" style="--fc:#b9a7d6"><rect x="${x - 10}" y="58" width="20" height="40" rx="10" class="fs" transform="rotate(${r} ${x} 88)"/></g>`).join('');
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
  function float(text, x, y, color, cls = '') {
    const d = document.createElement('div'); d.className = 'float ' + cls; d.textContent = text;
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.color = color; $('#floats').appendChild(d);
    setTimeout(() => d.remove(), 1100);
  }
  const center = el => { const r = el.getBoundingClientRect(), s = $('#scene').getBoundingClientRect(); return [r.left + r.width / 2 - s.left, r.top + r.height / 2 - s.top]; };
  function kick(cls = 'kick') { const st = $('#stage'); st.classList.remove('kick', 'shake', 'big', 'rumble'); st.offsetWidth; st.classList.add(cls); }
  function inkoMood(m, ms = 700) { const i = $('#inko svg'); i.classList.remove('happy', 'hmm'); i.offsetWidth; i.classList.add(m); clearTimeout(i._t); i._t = setTimeout(() => i.classList.remove(m), ms); }
  function arm(f, cls) { const a = $(`#inko .arm[data-f="${f}"]`); if (!a) return; a.classList.remove('swing', 'wiggle'); void a.getBoundingClientRect(); a.classList.add(cls); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove(cls), 700); }

  // ---- rounds ----
  let R = null, homeDone = false, lastStage = 0, visit = { rounds: 0, t0: 0, nudged: 0 }, reveal = 0, bookFrom = 'title', pathSt = 1, endNext = null;
  const starsFor = acc => acc >= .9 ? 3 : acc >= .75 ? 2 : 1;
  // lesson n of a reef uses its first n + 1 steps of letters (the at-most-2-new rule in makeLetters still applies)
  function poolSteps(st, n) { const steps = STAGES[st].steps; return steps.slice(0, Math.min(n + 1, steps.length)); }
  const met = c => S.stats[c]?.hit > 0;   // she has typed it at least once
  const unmet = st => STAGES[st].steps.flat().filter(c => !met(c));
  const lessonsOf = st => S.lessons[st] || [];
  const done = (st, n) => lessonsOf(st)[n - 1] > 0;   // passed at ≥ 50% first try (below 50% never counts)
  const doneCount = st => lessonsOf(st).filter(x => x > 0).length;
  const past = st => st < S.unlocked || !!S.all;   // S.all: the parent view's unlock-all (opens everything, befriends no one)   // a reef already passed (old saves too): every lesson and lair stays open, battles are optional
  const lessonOpen = (st, n) => st <= S.unlocked && n >= 1 && n <= LESSONS && (n === 1 || past(st) || done(st, n - 1));
  const foeOf = (st, at) => Object.keys(FOES).find(id => FOES[id].stage === st && FOES[id].at === at);
  // the mid lair opens after lesson 3; the boss after lesson 5 with every letter of the reef met (no star rule: the lessons pace her)
  const lairOpen = (st, at) => st <= S.unlocked && (past(st) || (at === 'mid' ? done(st, 3) : done(st, LESSONS) && !unmet(st).length));
  const frontier = st => { for (let n = 1; n <= LESSONS; n++) if (!done(st, n) && lessonOpen(st, n)) return n; return LESSONS; };
  // the next thing to do on a reef's path (Inko stands there): an open lesson not passed or an awake monster not befriended
  const nextNode = st => PATH.findIndex(([k, v]) => k === 'l' ? lessonOpen(st, v) && !done(st, v) : lairOpen(st, v) && !S.pals.includes(foeOf(st, v)));
  const meetMsg = st => { const n = unmet(st).length; return `Meet ${n} more letter${n > 1 ? 's' : ''} on ${STAGES[st].name}!`; };
  const weight1 = c => { const s = S.stats[c]; return 1 + (s ? 4 * s.miss / (s.hit + s.miss + 2) : 0); };   // often-missed letters come back up to 5x as often
  const weight = c => c.length > 1 ? Math.max(...[...c].map(weight1)) : weight1(c);   // a word counts as its most-missed letter
  function pick(set, avoid) {
    const xs = avoid ? set.filter(c => c !== avoid) : set, ws = xs.map(weight);
    let r = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < xs.length; i++) if ((r -= ws[i]) < 0) return xs[i];
    return xs.at(-1);
  }
  const NEW_MAX = 2;
  // 60% letters of this stage, 40% review of letters she has met in earlier stages (stage 1 has nothing to review).
  // At most NEW_MAX never-met letters a round, spread out: the first at bubble 3 (bubble 1 on a brand-new save), the next 6 bubbles later.
  function makeLetters(st, lesson = frontier(st)) {
    const mine = poolSteps(st, lesson).flat(), earlier = STAGES.slice(1, st).flatMap(s => s.steps.flat());
    const fresh = [...earlier, ...mine].filter(c => !met(c)).slice(0, NEW_MAX);   // earlier-stage gaps (old saves) first, then step order
    const before = earlier.filter(met), mineMet = mine.filter(met);
    const at = (before.length || mineMet.length ? [2, 8] : [0, 2]).slice(0, fresh.length);
    const sets = [[...mineMet, ...fresh.filter(c => mine.includes(c))], [...before, ...fresh.filter(c => !mine.includes(c))]];
    const n = sets[1].length ? [Math.round(ROUND_LEN * NEW_SHARE), ROUND_LEN - Math.round(ROUND_LEN * NEW_SHARE)] : [ROUND_LEN, 0];
    fresh.forEach(c => n[mine.includes(c) ? 0 : 1]--);
    const bag = [0, 1].flatMap(gi => Array(Math.max(0, n[gi])).fill(gi)).sort(() => Math.random() - .5);
    const out = [];
    for (let i = 0; i < ROUND_LEN; i++) {
      const k = at.indexOf(i);
      if (k >= 0) { out.push(fresh[k]); continue; }
      const avoid = out.at(-1) === out.at(-2) ? out.at(-1) : null;   // never three in a row
      const ok = (gi, strict) => sets[gi].filter(c => !fresh.slice(at.filter(p => p <= i).length).includes(c) && (!strict || c !== avoid));   // a new letter never shows before its slot
      let j = bag.findIndex(gi => ok(gi, true).length);   // take the next group that has a letter allowed here, keeping the 12 / 8 split
      if (j < 0) j = bag.findIndex(gi => ok(gi, false).length);
      if (j < 0) { out.push(out.at(-1) || fresh[0]); continue; }
      const [gi] = bag.splice(j, 1), xs = ok(gi, true);
      out.push(pick(xs.length ? xs : ok(gi, false)));
    }
    return { letters: out, pool: [...sets[1], ...sets[0]], fresh, review: before };
  }
  // weighted draw of k items without repeats (refills when the set runs out)
  function draw(set, k) {
    const out = []; let left = [...set];
    while (out.length < k && set.length) { if (!left.length) left = [...set]; const w = pick(left); out.push(w); left = left.filter(x => x !== w); }
    return out;
  }
  const lettersOf = words => [...new Set(words.join(''))];
  // word lesson n: the newest word group plus review from the groups before (half and half; lesson 1 is all new), ≤ WORD_CAP letters
  function makeWords(st, lesson = frontier(st)) {
    const groups = STAGES[st].words, k = Math.min(lesson, groups.length), cur = groups[k - 1].map(w => w[0]), older = groups.slice(0, k - 1).flat().map(w => w[0]);
    const n = STAGES[st].sent ? SENT_LEN : WORD_LEN, capN = STAGES[st].cap || WORD_CAP, nNew = older.length ? Math.ceil(n / 2) : n;   // sentences: 3 a lesson, 2 new and 1 review
    let best = null;
    for (let t = 0; t < 60; t++) {
      const fresh = draw(cur, nNew), out = [fresh[0], ...[...fresh.slice(1), ...draw(older, n - nNew)].sort(() => Math.random() - .5)];   // a new word opens the lesson
      const len = out.join('').length;
      if (!best || len < best.len) best = { out, len };
      if (len <= capN) break;
    }
    const words = best.out;
    return { letters: words, pool: lettersOf(words), fresh: [], review: [], pics: Object.fromEntries(groups.flat()) };
  }
  function screen(id) {
    for (const s of ['title', 'play', 'map', 'path', 'book']) $('#' + s).hidden = s !== id;
    $('#end').hidden = true; $('#leave').hidden = true; $('#join').hidden = true; $('#parent').hidden = true;
    if (id !== 'play') { R = null; hush(); }
  }
  // one activity (lesson or battle) finished this visit. After 3, or after 5 min, Inko suggests a break once a visit (never a lock).
  // Only a plain lesson end panel shows it: never on a join card or next to "Monster! ➜".
  function activity(canShow) {
    visit.rounds++;
    const nudge = canShow && !visit.nudged && (visit.rounds >= 3 || now() - visit.t0 > 5 * 60000);
    if (nudge) visit.nudged = visit.rounds;
    return nudge;
  }
  // the play screen is shared: a battle swaps the progress bar for the grumpy meter and adds the monster
  function setBattle(on) {
    $('#play').classList.toggle('battle', on); $('#prog').hidden = on; $('#meter').hidden = !on;
    $$('#foe, #foe-card, .wave, .blast, .bit').forEach(e => e.remove()); $('#dim').classList.remove('on'); $('#play').classList.remove('splashy');
  }
  // speed test: 10 short easy words from every word reef, scored in words a minute (5 letters = 1 word). No lesson, stars or unlocks change.
  function makeTest() {
    const all = [...WORDS.cvc.flat(), ...WORDS.sight.flat()].map(w => w[0]).filter(w => w.length >= 2 && w.length <= 4), out = draw(all, 10);
    return { letters: out, pool: lettersOf(out), fresh: [], review: [], pics: Object.fromEntries(WORDS.cvc.flat()) };
  }
  const startTest = () => start(5, 1, true);
  function start(stage, n, test) {
    if (test) stage = 5; else { stage = Math.min(+stage || S.stage || 1, S.unlocked); n = lessonOpen(stage, +n) ? +n : frontier(stage); }
    SFX.tap();
    if (lastStage && stage !== lastStage) homeDone = false;   // every stage starts with the home-row moment
    lastStage = stage; if (!test) { S.stage = stage; save(); }
    if (!visit.t0) visit.t0 = now();
    const m = test ? makeTest() : WORDY(stage) ? makeWords(stage, n) : makeLetters(stage, n);
    R = { ...m, ...shape(m.letters), stage, lesson: n, test: !!test, active: 0, lastT: 0, i: 0, misses: 0, first: 0, wrong: 0, streak: 0, startT: 0, endT: 0, friendT: [], friendsShown: [], els: [], ready: false, done: false, hf: false, hj: false,
      friendOrder: Object.keys(FRIENDS).sort(() => Math.random() - .5) };
    screen('play'); setBattle(false);
    $('#friends').innerHTML = ''; $$('#stage .bub, .school').forEach(b => b.remove());
    $$('.key').forEach(b => { b.classList.toggle('off', !m.pool.includes(b.dataset.k)); b.classList.remove('hint', 'home'); });
    $('#prog-fill').style.width = '0%';
    $$('#prog .mk').forEach(e => e.classList.remove('got'));
    unforceHands();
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
    R.ready = true; R.startT = R.lastT = now(); syncBubbles(); showCurrent();   // bubbles rise only now, so the home-row card never hides one
  }
  // a round is a list of items (letters, or words typed a letter at a time): j is the letter inside the current item
  function shape(items) {
    const len = items.length;
    return { j: 0, clean: true, perfect: 0, total: items.join('').length, gold: Math.round(len * GOLD_AT / ROUND_LEN), cameoAt: Math.round(len * CAMEO_AT / ROUND_LEN) };
  }
  const friendDue = (i, len) => Math.floor(i * 5 / len) > Math.floor((i - 1) * 5 / len);   // 5 friends a round, one per progress shell (every 4th letter, every 1-2 words)
  const wantKey = () => R.letters[R.i][R.j];
  function showCurrent() {
    const it = R.letters[R.i]; paintWord(); lightFinger(FINGER_OF[it[0]]);
    sayLetter(it);
  }
  // the current word bubble: typed letters are coloured in, the next letter bounces with a line under it
  function paintWord() {
    const b = R && R.els[R.i]; if (!b || !b.classList.contains('word')) return;
    b.querySelectorAll('.w b').forEach((e, k) => { e.classList.toggle('done', k < R.j); e.classList.toggle('cur', k === R.j); });
    b.style.setProperty('--c', fcol(FINGER_OF[R.letters[R.i][R.j]]));
  }
  function mkBubble(i) {
    const ch = R.letters[i], b = document.createElement('div'), f = { c: fcol(FINGER_OF[ch[0]]) }, word = ch.length > 1, pic = word && R.pics?.[ch];
    const isNew = R.letters.indexOf(ch) === i && (word ? !S.words.includes(ch) : !met(ch));   // first time she ever meets this letter or word
    b.className = 'bub s3' + (word ? ' word' : '') + (ch.includes(' ') ? ' sent' : '') + (pic ? ' pic' : '') + (i === R.gold && !R.foe ? ' gold' : ''); b.dataset.i = i; b.style.setProperty('--c', f.c); b.style.setProperty('--n', ch.length);
    b.innerHTML = (word ? `${pic ? `<em>${pic}</em>` : ''}<span class="w">${[...ch].map((c, k) => `<b${c === ' ' ? ' class="sp"' : ''} style="--c:${fcol(FINGER_OF[c])}">${c === ' ' ? '' : c === 'i' && (ch[k - 1] || ' ') === ' ' && (ch[k + 1] || ' ') === ' ' ? 'I' : c}</b>`).join('')}</span>` : `<span>${ch}</span>`) + (isNew ? '<i>new!</i>' : '');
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
    if (!R || R.done || $('#play').hidden || !$('#leave').hidden) { SFX.key(f, null); return; }
    if (R.entering) { SFX.key(f, null); return endEntrance(); }   // any key skips the monster's entrance
    if (!R.ready) {   // home-row moment: F and J (any order, or both at once) start the round
      const hit = k === 'f' || k === 'j';
      SFX.key(f, hit ? true : null);
      if (hit) { R['h' + k] = true; $('#hr-' + k).classList.add('lit'); keyEl[k].classList.remove('hint'); arm(f, 'swing'); }
      if (R.hf && R.hj) { homeDone = true; SFX.chime(); inkoMood('happy'); begin(); }
      return;
    }
    const want = wantKey();
    if (k === want) correct(k); else wrong(k, want);
  }
  function stat(ch, field) { (S.stats[ch] = S.stats[ch] || { hit: 0, miss: 0 })[field]++; }
  function correct(k) {
    const f = FINGER_OF[k], b = R.els[R.i], item = R.letters[R.i], [x, y] = center(b), col = fcol(f), fight = !!R.foe, gold = !fight && R.i === R.gold, t = now(), len = R.letters.length;
    stat(k, 'hit');
    if (R.misses === 0) R.first++; else R.clean = false;   // first try counts per letter
    R.active += Math.min(t - R.lastT, GAP_CAP); R.lastT = t;   // speed score: the gaps between letters, each capped at 10 s
    if (R.j < item.length - 1) {   // a letter inside a word: it colours in with a small sparkle, and the word keeps every letter typed
      const lt = b.querySelectorAll('.w b')[R.j], [lx, ly] = center(lt);
      R.j++; R.misses = 0;
      SFX.key(f, true); SFX.letter(R.j); burst(lx, ly, col, fight ? 6 : 9); arm(f, 'swing');
      if (k === ' ') { SFX.word(); burst(lx, ly, '#fff6a8', 12); arm(3, 'swing'); arm(4, 'swing'); }   // a space ends a word of the sentence: a little chime
      lt.classList.remove('tick'); void lt.offsetWidth; lt.classList.add('tick');
      $$('.key.hint').forEach(e => e.classList.remove('hint')); unforceHands();
      paintWord(); lightFinger(FINGER_OF[wantKey()]);
      return;
    }
    if (R.clean) { R.streak++; R.perfect++; } else R.streak = 0;
    R.clean = true; R.j = 0;
    if (item.length > 1 && !S.words.includes(item)) S.words.push(item);   // battles use only words she has typed
    SFX.key(f, true); SFX.pop(); if (item.length > 1) SFX.word();
    burst(x, y, col, fight ? 14 : 26); arm(f, 'swing'); inkoMood('happy'); if (!fight) kick();
    b.classList.add('pop'); setTimeout(() => b.remove(), 450);
    if (!fight) float(item.length > 1 ? showI(item) + '!' : ['Pop!', 'Yay!', 'Pop!', 'Wow!'][R.i % 4], x, y - 30, col, item.length > 1 ? 'wd' : '');
    if (gold) goldPop(x, y);
    R.misses = 0; R.i++;
    $$('.key.hint').forEach(e => e.classList.remove('hint')); unforceHands();
    if (fight) { if (R.i >= len) { R.done = true; R.endT = now(); lightFinger(-1); if (item.length > 1) say(item + '!', true); } shoot(f); if (R.done) return; }   // the blast lands 250 ms later (impact)
    else $('#prog-fill').style.width = (R.i / len * 100) + '%';
    let praise = gold ? 'Golden bubble! ' : '';
    if (R.streak > 0 && R.streak % 3 === 0) { SFX.chime(); const p = ['Super!', 'Great!', 'Amazing!'][(R.streak / 3 - 1) % 3]; if (!gold) praise = p + ' '; float('★ ' + p, x, y - 70, '#fff'); }
    if (!fight) $$('#prog .mk').forEach((m, j) => j < Math.floor(R.i * 5 / len) && m.classList.add('got'));   // short rounds: a shell for every fifth of the round
    if (!fight && friendDue(R.i, len)) { const name = friendArrives(); if (R.i < len) praise += `A ${name.toLowerCase()} came to play! `; }
    if (!fight && R.i === R.cameoAt && S.pals.length) cameo();
    if (R.i >= len) { if (item.length > 1) say(item + '!', true); return finish(); }
    syncBubbles(); paintWord();
    const next = R.letters[R.i]; lightFinger(FINGER_OF[next[0]]);
    say((item.length > 1 ? item + '! ' : '') + praise + sayText(next), !!praise || item.length > 1);   // a finished word is said again   // praise gets priority, so a fast next tap does not cut off "Super!"
  }
  const CAMEO_AT = 10;
  function cameo() {
    const id = S.pals[Math.random() * S.pals.length | 0], d = document.createElement('div'), w = $('#scene').clientWidth;
    d.className = 'cameo'; d.dataset.id = id; d.innerHTML = foeArt(id, 'happy');
    $('#friends').appendChild(d); SFX.pal();
    if (SHOT) d.style.transform = `translateX(${w * .55}px)`;   // screenshots freeze it mid-swim
    else d.animate?.([{ transform: `translateX(${w}px)` }, { transform: 'translateX(-110%)' }], { duration: 9000, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'both' });
    setTimeout(() => d.remove(), 9100);
  }
  // bubble 14 is golden: a shimmer, a big burst and a school of fish swims across the reef
  function goldPop(x, y) {
    SFX.gold(); burst(x, y, '#ffd43b', 46); kick('big');
    float('Golden!', x, y - 100, '#ffe066');
    const sc = document.createElement('div'); sc.className = 'school';
    const fish = '<svg viewBox="0 0 60 36"><path d="M44 18 L58 6 Q54 18 58 30 Z" fill="#ffd43b" stroke="#3b2a4a" stroke-width="3" stroke-linejoin="round"/><ellipse cx="26" cy="18" rx="22" ry="13" fill="#ffd43b" stroke="#3b2a4a" stroke-width="3"/><path d="M30 6 Q34 18 30 30" fill="none" stroke="#fff" stroke-width="4"/><circle cx="13" cy="15" r="3.2" fill="#2a1840"/></svg>';
    sc.innerHTML = [...Array(LOW ? 3 : 7)].map((_, i) => `<i style="--y:${(i * 37) % 100}%;--d:${(i * .13).toFixed(2)}s">${fish}</i>`).join('');
    $('#scene').appendChild(sc); setTimeout(() => sc.remove(), 4200);
  }
  function wrong(k, want) {
    R.misses++; R.wrong++; R.streak = 0; stat(want, 'miss');
    SFX.key(FINGER_OF[k], false); SFX.bloop();
    const kb = keyEl[k]; if (kb) { kb.classList.remove('nope'); kb.offsetWidth; kb.classList.add('nope'); setTimeout(() => kb.classList.remove('nope'), 400); }
    keyEl[want].classList.add('hint');
    arm(FINGER_OF[want], 'wiggle'); inkoMood('hmm', 900); kick('shake');
    if (R.foe) { const fi = $('#foe .foe-in'); fi.classList.remove('wiggle'); void fi.getBoundingClientRect(); fi.classList.add('wiggle'); clearTimeout(fi._t); fi._t = setTimeout(() => fi.classList.remove('wiggle'), 600); SFX.giggle(); const [gx, gy] = center(fi); float('hee hee!', gx, gy - 40, '#fff'); }   // a miss only makes the monster giggle: nothing drains back
    const b = R.els[R.i]; b.classList.remove('wob'); b.offsetWidth; b.classList.add('wob');
    if (R.misses >= 2) {   // second miss: say the letter again and point at the finger
      sayLetter(want);
      $('#hands').classList.add('force'); handsShown();
      $$('#hands .finger').forEach(g => g.classList.toggle('point', +g.dataset.f === FINGER_OF[want]));
      $$('#inko .arm').forEach(a => a.classList.toggle('pulse', +a.dataset.f === FINGER_OF[want]));
    }
  }
  function unforceHands() { $('#hands').classList.remove('force'); $$('#hands .finger, #inko .arm').forEach(g => g.classList.remove('point', 'pulse')); handsShown(); }

  // friends fly in from their progress shell every 4 correct bubbles and stay for the round
  const SPOTS_WIDE = [[4, 58], [86, 52], [14, 14], [78, 12], [4, 12]], SPOTS_TALL = [[2, 11], [20, 11], [38, 11], [86, 58], [58, 9]];   // tall: a row above Inko, then right of the bubble (the 5th comes as the round ends)
  const SPOTS_PHONE = [[2, 11], [26, 11], [50, 11], [86, 58], [84, 11]];   // spot 3 at 58% sat under the current bubble at 500 px; 46% made its name tag touch spot 2's, so the row is spaced evenly   // phones: the bubble sits low, so the top row spreads wide and name tags never touch
  function friendArrives() {
    const n = R.friendT.length, id = R.friendOrder[n % R.friendOrder.length];
    R.friendT.push(now()); R.friendsShown.push(id);
    const sc = $('#scene'), wide = sc.clientWidth / sc.clientHeight > 1.25;
    const [l, t] = (wide ? SPOTS_WIDE : sc.clientWidth < 600 ? SPOTS_PHONE : SPOTS_TALL)[n % 5], d = document.createElement('div');
    d.className = 'friend' + (wide ? '' : ' tall'); d.dataset.id = id; d.style.left = l + '%'; d.style.top = t + '%';
    d.innerHTML = `<div class="fr-in">${art(id)}</div><b>${FRIENDS[id].name}!</b>`;
    $('#friends').appendChild(d);
    const mk = $$('#prog .mk')[n] || $('#prog'), [mx, my] = center(mk), [fx, fy] = center(d);
    d.style.setProperty('--fx', (mx - fx) + 'px'); d.style.setProperty('--fy', (my - fy) + 'px');
    d.offsetWidth; d.classList.add('here');
    mk.classList.add('got');
    burst(mx, my, '#ffe066', 12); setTimeout(() => R && !SHOT && burst(fx, fy, '#fff6a8', 14), 900);   // screenshots would freeze it mid-air
    SFX.swish(); SFX.sparkle();
    return FRIENDS[id].name;
  }

  function finishTest() {
    const acc = R.first / R.total, stars = starsFor(acc), lpm = Math.round(R.total * 60 / Math.max(1, R.active / 1000)), wpm = +(lpm / 5).toFixed(1);
    const sp = S.speed = { best: 0, last: [], ...S.speed }, prev = sp.best, newBest = wpm > prev;
    const last = sp.last.slice(-1)[0];
    sp.best = Math.max(prev, wpm); sp.last = [...sp.last, { wpm, acc: +acc.toFixed(3), t: Date.now() }].slice(-10);
    const owned = new Set(S.stickers), next = STICKERS.find(s => !owned.has(s)) || STICKERS[Math.random() * STICKERS.length | 0], isNew = !owned.has(next);
    S.stickers.push(next); save();
    activity(false);
    endNext = startTest;
    R.result = { lpm, wpm, newBest, prevWpm: last ? last.wpm : 0, msg: '', label: 'Try again!', g: 0 };
    lightFinger(-1);
    say(`${wpm} words a minute!` + (newBest && prev ? ' New best!' : ''), true);
    soon(() => { SFX.sting(); showEnd(acc, stars, next, isNew, false); }, 750);
  }
  function finish() {
    if (R.test) return finishTest();
    R.done = true; R.endT = now();
    const st = R.stage, n = R.lesson, g = gnum(st, n), acc = R.first / R.total, stars = starsFor(acc), secs = Math.max(1, (R.endT - R.startT) / 1000), passed = acc >= .5;
    const lpm = Math.round(R.total * 60 / Math.max(1, R.active / 1000)), was = done(st, n);   // speed never changes stars or unlocks
    const owned = new Set(S.stickers), next = STICKERS.find(s => !owned.has(s)) || STICKERS[Math.random() * STICKERS.length | 0];
    const isNew = !owned.has(next);
    S.stickers.push(next);
    S.rounds.push({ stage: st, lesson: g, acc: +acc.toFixed(3), stars, lpm, secs: Math.round(secs), t: Date.now() });
    S.rounds = S.rounds.slice(-200); S.stars[st] = Math.max(S.stars[st] || 0, stars);
    const L = S.lessons[st] = lessonsOf(st).slice(), B = S.best[st] = (S.best[st] || []).slice(), prev = B[n - 1] || 0;
    for (let i = 0; i < n - 1; i++) { L[i] = L[i] || 0; B[i] = B[i] || 0; }   // no holes (a passed reef can be replayed in any order)
    if (passed) { L[n - 1] = Math.max(L[n - 1] || 0, stars); B[n - 1] = Math.max(prev, lpm); }
    else { L[n - 1] = L[n - 1] || 0; B[n - 1] = prev; }
    const newBest = passed && prev > 0 && lpm > prev;
    save();
    // what comes next: the big button leads on along the path, or replays this lesson
    const mid = foeOf(st, 'mid'), boss = foeOf(st, 'boss'), awake = id => lairOpen(st, FOES[id].at) && !S.pals.includes(id);
    let msg = '', label = 'Again!'; endNext = () => start(st, n);
    if (!passed) msg = `Let's try lesson ${g} again!`;
    else if (n === 3 && awake(mid)) { msg = `Lesson ${g + 1} is open! A grumpy monster is waiting!`; label = 'Monster! ➜'; endNext = () => battle(mid); }
    else if (n === LESSONS && awake(boss)) { msg = 'The big monster is awake!'; label = 'Monster! ➜'; endNext = () => battle(boss); }
    else if (n === LESSONS && unmet(st).length) msg = meetMsg(st);
    else if (n < LESSONS && lessonOpen(st, n + 1)) { if (!was) msg = `Lesson ${g + 1} is open!`; label = `Lesson ${g + 1} ➜`; endNext = () => start(st, n + 1); }
    const nudge = activity(!label.startsWith('Monster'));
    R.result = { lpm, newBest, msg, label, g };
    lightFinger(-1);
    say((stars === 3 ? 'Amazing! Three stars!' : stars === 2 ? 'Great job! Two stars!' : 'You did it! Well done!') + (newBest ? ' New best speed!' : '') + (msg ? ' ' + msg : '') + (nudge ? ' Time for a wiggle break?' : ''), true);
    soon(() => { SFX.sting(); showEnd(acc, stars, next, isNew, nudge); }, 750);
  }
  function showEnd(acc, stars, sticker, isNew, nudge) {
    const res = R.result;
    $('#end').hidden = false;
    $('#end-title').textContent = R.test ? 'Speed test!' : ['', 'You did it!', 'Great job!', 'Amazing!'][stars];
    $('#score').hidden = !!R.test; $('#wpm').hidden = !R.test;
    if (R.test) { roll($('#wpm-n'), res.wpm); $('#wpm-best').hidden = !(res.newBest && res.prevWpm); $('#wpm-prev').textContent = res.prevWpm ? `Last time: ${res.prevWpm}  ·  Best: ${S.speed.best}` : 'Your first test! Try again to beat it.'; }
    $('#stars').innerHTML = [0, 1, 2].map(i => `<div class="star${i < stars ? ' lit' : ''}" style="animation-delay:${.25 + i * .3}s">${STAR}</div>`).join('');
    const wordy = R.letters[0].length > 1;   // word lessons count whole words typed with no miss
    roll($('#acc-n'), wordy ? R.perfect : R.first); $('#acc-of').textContent = wordy ? `${R.letters.length} ${STAGES[R.stage].sent ? 'sentences' : 'words'} right` : `${R.total} popped`;
    roll($('#lpm-n'), res.lpm); roll($('#aim-n'), Math.round(acc * 100));
    $('#newbest').hidden = !res.newBest;
    $('#sticker').outerHTML = stickerEl(sticker).replace('class="sticker', 'id="sticker" class="sticker');
    $('#sticker-name').textContent = `${isNew ? 'New sticker' : 'Sticker'}: ${stickerName(sticker)}!`;
    const have = new Set(S.stickers).size; roll($('#book-n2'), have, have - (isNew ? 1 : 0));
    $('#again').textContent = res.label;
    $('#goal').hidden = !res.msg; $('#goal').textContent = res.msg;
    $('#break').hidden = !nudge;
    if (!QA) { $$('#stars .star.lit').forEach((s, i) => setTimeout(() => SFX.key(4 + i, true), 250 + i * 300)); burst(innerWidth / 2, innerHeight * .3, '#ffd43b', 40); setTimeout(() => !$('#end').hidden && SFX.flip(), 1900); }
  }
  const shells = (n, of = 3) => [...Array(of)].map((_, i) => `<i class="shell${i < n ? ' on' : ''}"></i>`).join('');
  function roll(el, to, from = 0) {   // counter rolls up with an ease-out
    if (QA) { el.textContent = to; return; }
    const t0 = performance.now(), step = () => { const u = Math.min(1, (performance.now() - t0) / 900); el.textContent = Math.round(from + (to - from) * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(step); };
    step();
  }

  function title() {
    screen('title');
    const mine = [...new Set(S.stickers)];
    $('#shelf').innerHTML = mine.length ? mine.slice(-6).map(id => stickerEl(id, 'mini')).join('') : '<p>Pop bubbles to win stickers!</p>';
    $('#t-book').hidden = !mine.length;
    $('#t-pals').innerHTML = S.pals.slice(-3).map((id, i) => `<button class="tpal p${i}" data-foe="${id}" aria-label="${FOES[id].name}">${foeArt(id, 'happy')}</button>`).join('');
  }
  function playBtn() { if (S.rounds.length) map(); else start(1); }   // the very first visit goes straight into the reef

  // ---- reef map ----
  function map() {
    screen('map'); SFX.tap();
    $('#nodes').innerHTML = STAGES.slice(1).map((g, i) => {
      const st = i + 1, open = st <= S.unlocked, all = g.steps.flat(), sample = g.words?.slice(0, g.sent ? 1 : 3).map(gr => gr[0][0]);
      const letters = sample ? sample.map(w => S.words.includes(w) ? showI(w) : `<i>${showI(w)}</i>`).join(' · ') : all.map(c => met(c) ? c : `<i>${c}</i>`).join(' ');   // word reefs show a word from each of their first groups
      const best = sample ? S.stars[st] || 0 : Math.floor((S.stars[st] || 0) * all.filter(met).length / all.length);   // letter stars only count letters she has typed
      const prog = open ? `<span class="nprog">${shells(doneCount(st), LESSONS)}</span>` : '';   // one shell per lesson passed
      return `<button class="node${open ? '' : ' locked'}${st === S.stage && open ? ' cur' : ''}${st === reveal ? ' new' : ''}" data-stage="${st}" aria-label="${g.name}${open ? '' : ' (locked)'}">
        <span class="nnum">${open ? st : '🔒'}</span><b>${g.name}</b><span class="nlet">${letters}</span>
        <span class="nstars">${[0, 1, 2].map(k => `<i class="${k < best ? 'on' : ''}">★</i>`).join('')}</span>${prog}
        ${st === S.stage && open ? `<span class="ninko">${inkoSVG()}</span>` : ''}</button>`;
    }).join('');
    $$('#nodes .node').forEach(b => b.addEventListener('click', () => tapNode(+b.dataset.stage, b)));
    if (reveal) { const b = $(`#nodes .node[data-stage="${reveal}"]`); reveal = 0; soon(() => { SFX.fanfare(); const r = b.getBoundingClientRect(); burstAt(r.left + r.width / 2, r.top + r.height / 2); }, 400); }
  }
  function nope(b, text) { SFX.bloop(); b.classList.remove('nope'); b.offsetWidth; b.classList.add('nope'); say(text); }
  // a locked reef says what is left on the reef before it: the next lesson, the letters still to meet, or the boss to cheer up
  function lockMsg(st) {
    const p = st - 1, boss = FOES[foeOf(p, 'boss')];
    return !done(p, LESSONS) ? `Finish lesson ${gnum(p, frontier(p))} first!` : unmet(p).length ? meetMsg(p) : `Cheer up ${boss.name} to open this reef!`;
  }
  function tapNode(st, b) {
    if (st > S.unlocked) return nope(b, lockMsg(st));
    path(st);
  }

  // ---- lesson path: L L L (mid monster) L L (boss), numbered across the game ----
  const foeArt = (id, mood) => `<svg class="foe-svg foe-${id} ${mood}" viewBox="0 0 200 200" aria-label="${FOES[id].name}">${FOES[id].svg}</svg>`;
  const SHELL = '<svg class="lshell" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 70 C14 34 86 34 86 70 Z" fill="#c9b6e8" stroke="#3b2a4a" stroke-width="5" stroke-linejoin="round"/><path d="M50 38 V70 M32 44 L38 70 M68 44 L62 70" stroke="#3b2a4a" stroke-width="3.5" opacity=".5"/><path d="M10 72 H90" stroke="#3b2a4a" stroke-width="5" stroke-linecap="round"/><text x="70" y="30" font-size="20" font-weight="700" fill="#fff" stroke="#3b2a4a" stroke-width="1.5">z</text><text x="82" y="16" font-size="14" font-weight="700" fill="#fff" stroke="#3b2a4a" stroke-width="1.2">z</text></svg>';
  function path(st) {
    st = Math.min(+st || S.stage || 1, S.unlocked);
    screen('path'); SFX.tap(); pathSt = st;
    $('#path-title').textContent = STAGES[st].name;
    const cur = nextNode(st), here = `<span class="ninko">${inkoSVG()}</span>`;
    $('#pnodes').innerHTML = PATH.map(([k, v], i) => {
      if (k === 'l') {
        const open = lessonOpen(st, v), got = lessonsOf(st)[v - 1] || 0, g = gnum(st, v);
        return `<button class="pn lesson${open ? '' : ' locked'}${got ? ' done' : ''}${i === cur ? ' cur' : ''}" data-i="${i}" aria-label="Lesson ${g}${open ? '' : ' (locked)'}">
          <span class="pb">${open ? g : '🔒'}</span><span class="ps">${[0, 1, 2].map(j => `<i class="${j < got ? 'on' : ''}">★</i>`).join('')}</span>${i === cur ? here : ''}</button>`;
      }
      const id = foeOf(st, v), foe = FOES[id], pal = S.pals.includes(id), open = lairOpen(st, v);
      return `<button class="pn lair ${v}${open ? '' : ' locked'}${pal ? ' done' : ''}${i === cur ? ' cur' : ''}" data-i="${i}" data-foe="${id}" aria-label="${foe.name}${open ? '' : ' (locked)'}">
        <span class="pb">${open ? foeArt(id, pal ? 'happy' : 'grumpy') : SHELL}</span>${pal ? '<span class="ps pal">friend!</span>' : ''}${i === cur ? here : ''}</button>`;
    }).join('');
    $$('#pnodes .pn').forEach(b => b.addEventListener('click', () => tapPath(+b.dataset.i, b)));
  }
  function tapPath(i, b) {
    const [k, v] = PATH[i], st = pathSt;
    if (k === 'l') return lessonOpen(st, v) ? start(st, v) : nope(b, `Finish lesson ${gnum(st, v - 1)} first!`);
    const id = foeOf(st, v);
    if (lairOpen(st, v)) return battle(id);
    nope(b, v === 'mid' || !done(st, LESSONS) ? `Finish lesson ${gnum(st, v === 'mid' ? 3 : LESSONS)} first!` : meetMsg(st));
  }
  function pathEnter() {   // Enter on the path plays the next thing to do (or lesson 1)
    const i = nextNode(pathSt), [k, v] = PATH[Math.max(0, i)];
    if (k === 'l') start(pathSt, v); else battle(foeOf(pathSt, v));
  }

  // ---- monster battles: type to send bubble blasts until the monster cheers up and joins the reef ----
  const moodOf = r => { const m = 1 - r.i / r.letters.length; return m > .6 ? 'grumpy' : m >= .3 ? 'wobbly' : m > 0 ? 'smiley' : 'happy'; };
  function battle(id) {
    const foe = FOES[id];
    if (!foe || !lairOpen(foe.stage, foe.at)) return;
    SFX.tap(); if (!visit.t0) visit.t0 = now();
    // only letters she has met, from this reef and the ones before, with the usual miss weighting
    let pool = STAGES.slice(1, foe.stage + 1).flatMap(g => g.steps.flat()).filter(met), letters = [], pics = {};
    if (WORDY(foe.stage)) letters = battleWords(foe), pics = Object.fromEntries(STAGES.slice(1, foe.stage + 1).flatMap(g => g.words ? g.words.flat() : []).filter(([, e]) => e)), pool = lettersOf(letters);
    else {
      if (!pool.length) pool.push(...STEPS[0]);
      for (let i = 0; i < foe.need; i++) { const avoid = pool.length > 1 && letters.at(-1) === letters.at(-2) ? letters.at(-1) : null; letters.push(pick(pool, avoid)); }
    }
    R = { letters, pool, pics, ...shape(letters), fresh: [], review: [], stage: foe.stage, foe: id, i: 0, misses: 0, first: 0, wrong: 0, streak: 0, startT: 0, endT: 0, active: 0, lastT: 0,
      friendT: [], friendsShown: [], els: [], ready: false, done: false, entering: true, splashed: false, won: false, shots: 0, landed: 0, mood: 'grumpy' };
    screen('play'); setBattle(true);
    $('#friends').innerHTML = ''; $$('#stage .bub, .school').forEach(b => b.remove());
    $$('.key').forEach(b => { b.classList.toggle('off', !pool.includes(b.dataset.k)); b.classList.remove('hint', 'home'); });
    $('#homerow').hidden = true; unforceHands(); lightFinger(-1);
    $('#stage').insertAdjacentHTML('beforeend', `<div id="foe" class="enter"><div class="foe-in">${foeArt(id, 'grumpy')}</div></div>`);
    $('#m-pips').innerHTML = '<i></i>'.repeat(foe.need); $('#m-fill').style.width = '100%';
    // entrance: the reef dims, the sand rumbles, the monster bursts up with a splash ring and its name card pops in
    $('#dim').classList.add('on'); SFX.rumble(); kick('rumble');
    $('#scene').insertAdjacentHTML('beforeend', `<div id="foe-card"><b>${foe.name}</b><span>is grumpy!</span></div>`);
    const r = R;
    setTimeout(() => { if (R === r && r.entering) { const [x, y] = center($('#foe')); burst(x, y + 30, '#bff3ff', 30); } }, 650);
    setTimeout(() => R === r && r.entering && endEntrance(), 2300);
    say(foe.hi, true);
  }
  // word battles: only words she has typed in a lesson on this word reef or the one before, 12-24 letters (60-120 s at 12 LPM)
  function battleWords(foe) {
    const all = STAGES.slice(1, foe.stage + 1).flatMap(g => g.words ? g.words.flat().map(w => w[0]) : []);
    let pool = all.filter(w => S.words.includes(w));
    if (pool.length < 2) pool = STAGES[foe.stage].words[0].map(w => w[0]);   // unlock-all with nothing typed yet: the reef's first group
    const own = pool.filter(w => STAGES[foe.stage].words.flat().some(x => x[0] === w)), other = pool.filter(w => !own.includes(w));
    if (STAGES[foe.stage].sent) other.length = 0;   // sentence monsters: only sentences (one sentence = one blast)
    if (!own.length && STAGES[foe.stage].sent) own.push(...STAGES[foe.stage].words[0].map(w => w[0]));
    const nOwn = !own.length ? 0 : other.length ? Math.ceil(foe.need * .6) : foe.need;   // most words come from this monster's own reef
    let best = null;
    for (let t = 0; t < 80; t++) {
      const hi = foe.cap || 24, out = [...draw(own, nOwn), ...draw(other.length ? other : own, foe.need - nOwn)].sort(() => Math.random() - .5), len = out.join('').length, off = len < 12 ? 12 - len : len > hi ? len - hi : 0;
      if (!best || off < best.off) best = { out, off };
      if (!off) break;
    }
    return best.out;
  }
  function endEntrance() {
    R.entering = false; $('#foe-card')?.remove(); $('#dim').classList.remove('on'); $('#foe').classList.remove('enter');
    R.ready = true; R.startT = R.lastT = now(); syncBubbles(); showCurrent();
  }
  // a glossy bubble in the finger colour arcs from the arm tip to the monster in about 250 ms
  function shoot(f) {
    const r = R, tip = $(`#inko .arm[data-f="${f}"] .tip`), [x0, y0] = center(tip), [x1, y1] = center($('#foe .foe-svg')), c = fcol(f);
    const dx = x1 - x0, dy = y1 - y0, arc = [...Array(7)].map((_, j) => { const u = j / 6; return { transform: `translate(${dx * u}px, ${dy * u - 70 * 4 * u * (1 - u)}px) scale(${.5 + .6 * Math.sin(u * 3.14)})` }; });
    const mk = (cls, delay) => {
      const d = document.createElement('div'); d.className = cls; d.style.left = x0 + 'px'; d.style.top = y0 + 'px'; d.style.setProperty('--c', c);
      $('#scene').appendChild(d); d.animate?.(arc, { duration: 260, delay, easing: 'cubic-bezier(.45, 0, .7, 1)', fill: 'both' }); return d;
    };
    const d = mk('blast', 0); r.shots++;
    if (!QA && !LOW) [45, 90].forEach(ms => { const g = mk('blast ghost', ms); setTimeout(() => g.remove(), 260 + ms); });   // a short trail
    burst(x0, y0, c, 6); SFX.blast();
    soon(() => { d.remove(); r.landed++; if (R === r) impact(r, c); }, 250);
  }
  // the blast lands: squash and flash, sparkles, a kick, a pip turns into a heart and the meter eases down
  function impact(r, c) {
    const el = $('#foe .foe-svg'), [x, y] = center(el), need = r.letters.length;
    el.classList.remove('hit'); void el.getBoundingClientRect(); el.classList.add('hit'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('hit'), 340);
    burst(x, y, c, 18); burst(x, y, '#fff6a8', 10); kick(); SFX.hit();
    $('#m-fill').style.width = ((1 - r.i / need) * 100) + '%';
    $$('#m-pips i').forEach((p, j) => p.classList.toggle('heart', j < r.i));
    const mood = moodOf(r);
    if (mood !== r.mood) {
      r.mood = mood; el.classList.remove('grumpy', 'wobbly', 'smiley', 'happy'); el.classList.add(mood);
      if (mood === 'wobbly' || mood === 'smiley') { clearMood(); float(mood === 'wobbly' ? 'Wobbly!' : 'Almost smiling!', x, y - 70, '#ffe066', 'mood'); SFX.chime(); }
    }
    if (r.i >= need) return victory(r);
    if (!r.splashed && r.i >= need / 2) { r.splashed = true; soon(() => R === r && !r.won && silly(r), 450); }
  }
  const clearMood = () => $$('#floats .mood').forEach(e => e.remove());   // a mood label never sits under the next one
  // the silly attack, once at half: a harmless splash. Input keeps working, the meter never refills, the bubble stays on top
  // each monster gives it its own flavour: the wave colour and word, a sound layer and a few bits (rain, pearls, bubbles) under the bubble
  function silly(r) {
    const { word, c, kind } = FOES[r.foe].silly, w = document.createElement('div'); w.className = 'wave ' + kind;
    w.innerHTML = `<svg viewBox="0 0 400 100" preserveAspectRatio="none"><path d="M0 40 Q25 10 50 40 T100 40 T150 40 T200 40 T250 40 T300 40 T350 40 T400 40 V100 H0 Z" fill="${c}" opacity=".75" stroke="#fff" stroke-width="5"/></svg>`;
    $('#stage').appendChild(w); setTimeout(() => w.remove(), 1300);
    $('#play').classList.remove('splashy'); void $('#play').offsetWidth; $('#play').classList.add('splashy'); setTimeout(() => $('#play').classList.remove('splashy'), 600);
    SFX.splash(kind); setTimeout(() => SFX.giggle(1.5), 350); inkoMood('happy', 900);
    const [x, y] = center($('#foe')); float(word, x - 60, y - 40, c); burst(x - 40, y, c, 20);
    if (kind === 'wave') return;
    for (let i = 0, n = LOW ? 4 : 12; i < n; i++) {
      const b = document.createElement('i'); b.className = 'bit ' + kind;
      b.style.cssText = `left:${kind === 'rain' ? 4 + i * 92 / n : 62 + (i * 13) % 30}%;--d:${(i * .09).toFixed(2)}s;--dx:${((i * 41) % 60) - 30}px`;
      $('#stage').appendChild(b); setTimeout(() => b.remove(), 1500);
    }
  }
  function victory(r) {
    r.won = r.done = true;
    const id = r.foe, foe = FOES[id], el = $('#foe .foe-svg'), [x, y] = center(el);
    el.classList.remove('grumpy', 'wobbly', 'smiley'); el.classList.add('happy', 'spin');
    ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#f783ac'].forEach((c, i) => burst(x + (i - 2) * 30, y - 10, c, 16));
    clearMood(); SFX.victory(); kick('big'); float('Friends!', x, y - 90, '#ffe066');
    if (!S.pals.includes(id)) S.pals.push(id);
    let opened = 0;
    if (foe.at === 'boss' && foe.stage === S.unlocked && foe.stage < LAST) { opened = S.unlocked = foe.stage + 1; reveal = opened; }   // the boss opens the next reef
    save();
    activity(false);
    say(`${foe.name} is happy! ${foe.name} joins your reef!` + (opened ? ` A new reef is open: ${STAGES[opened].name}!` : ''), true);
    soon(() => { if (opened) SFX.fanfare(); showJoin(id, opened); }, 1600);
  }
  function showJoin(id, opened) {
    $('#join').hidden = false;
    $('#j-art').innerHTML = foeArt(id, 'happy'); $('#j-title').textContent = `${FOES[id].name} joins your reef!`;
    $('#j-unlock').hidden = !opened; if (opened) $('#j-unlock b').textContent = STAGES[opened].name;
    $('#j-next').hidden = !opened; $('#j-path').classList.toggle('main', !opened);
    SFX.sparkle(); confetti();   // the card opens with a second shower of confetti
    if (!QA) { const r = $('#j-art').getBoundingClientRect(); burstAt(r.left + r.width / 2, r.top + r.height / 2); }
  }
  // page-level confetti that falls over the card (fewer pieces in low-power mode)
  function confetti() {
    const n = LOW ? 8 : 28;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i'); d.className = 'conf';
      d.style.cssText = `left:${(i * 37 + 7) % 100}%;--dx:${((i * 53) % 120) - 60}px;--r:${360 + (i * 97) % 540}deg;background:${['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#f783ac', '#b197fc'][i % 6]};animation-delay:${(i % 7) * .12}s;animation-duration:${2.2 + (i % 5) * .25}s`;
      document.body.appendChild(d); setTimeout(() => d.remove(), 4000);
    }
  }
  // a page-level sparkle (map and book have no particle canvas of their own)
  function burstAt(x, y) {
    if (LOW || QA) return;
    for (let i = 0; i < 10; i++) {
      const d = document.createElement('div'), a = i / 10 * 6.283; d.className = 'spark'; d.textContent = '✦';
      d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.setProperty('--dx', Math.cos(a) * 90 + 'px'); d.style.setProperty('--dy', Math.sin(a) * 90 + 'px');
      document.body.appendChild(d); setTimeout(() => d.remove(), 900);
    }
  }

  // ---- sticker book: 36 slots, earned stickers in colour, the rest as shadows to find ----
  function book(from) {
    bookFrom = from || bookFrom; screen('book'); SFX.flip();
    const have = new Set(S.stickers);
    $('#book-n').textContent = `${[...have].filter(id => STICKERS.includes(id)).length} / ${STICKERS.length}`;
    $('#book-grid').innerHTML = STICKERS.map(id => have.has(id) ? stickerEl(id, 'slot') : `<div class="sticker slot empty ${lookOf(id)}" aria-label="not found yet">${stickerArt(id)}</div>`).join('');
    $$('#book-grid .slot:not(.empty)').forEach(el => el.addEventListener('click', () => {
      SFX.pop(); el.classList.remove('wig'); el.offsetWidth; el.classList.add('wig'); say(stickerName(el.dataset.id));
    }));
    $$('#book-grid .empty').forEach(el => el.addEventListener('click', () => {
      SFX.bloop(); el.classList.remove('nope'); el.offsetWidth; el.classList.add('nope'); say('Keep popping to find me!');
    }));
  }

  // ---- parent view (slice 6): behind a 2-second hold on 👪, so a child does not open it by accident ----
  const HOLD = 2000; let holdT = null, holdTimer = 0, resetArm = 0;
  const pct = x => Math.round(x * 100);
  function parentView() {
    SFX.tap(); hush(); $('#parent').hidden = false; resetArm = 0;
    const last = S.rounds.filter(r => r && typeof r.acc === 'number').slice(-10), avg = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
    const sp = last.filter(r => r.lpm > 0), lpm = Math.round(avg(sp.map(r => r.lpm))), words = S.rounds.some(r => r && r.stage >= 4);
    const sv = S.speed || { best: 0, last: [] };
    $('#p-speed').innerHTML = sv.last.length ? `<span>Best <b id="p-sbest">${sv.best}</b> words a minute</span><span>Last <b>${sv.last.at(-1).wpm}</b></span><span>${sv.last.length} test${sv.last.length > 1 ? 's' : ''}</span>` : '<span>No speed test yet: tap ⏱ Speed test on the title screen.</span>';
    $('#p-sum').innerHTML = last.length ? `<span>Accuracy <b id="p-acc">${pct(avg(last.map(r => r.acc)))}%</b></span><span>Speed <b id="p-lpm">${lpm}</b> letters a minute</span>${words ? `<span><b id="p-wpm">${(lpm / 5).toFixed(1)}</b> words a minute</span>` : ''}<small>last ${last.length} lesson${last.length > 1 ? 's' : ''}</small>`
      : '<span>No lessons played yet.</span>';
    // keyboard heatmap: each key tinted by how often it was missed; the most-missed letter gets a ring
    const rate = c => { const s = S.stats[c]; return s && s.hit + s.miss ? s.miss / (s.hit + s.miss) : 0; };
    const worst = Object.keys(S.stats).filter(c => /^[a-z]$/.test(c) && S.stats[c].miss > 0).sort((a, b) => S.stats[b].miss - S.stats[a].miss || rate(b) - rate(a))[0];
    $('#p-heat').innerHTML = ROWS.map((row, ri) => `<div class="hr r${ri}">${[...row].filter(c => c !== ';').map(c => `<i class="${c === worst ? 'worst' : ''}" data-k="${c}" style="--h:${Math.min(1, rate(c) * 2.5).toFixed(2)}">${c}</i>`).join('')}</div>`).join('')
      + (S.stats[' '] ? `<div class="hr r3"><i class="sp" data-k=" " style="--h:${Math.min(1, rate(' ') * 2.5).toFixed(2)}">space</i></div>` : '')
      + `<p>${worst ? `Missed most: <b id="p-worst">${worst.toUpperCase()}</b> (${S.stats[worst].miss} times)` : 'No misses yet.'}</p>`;
    $('#p-scores').innerHTML = last.length ? last.slice().reverse().map(r => `<tr><td>${r.lesson ? 'Lesson ' + r.lesson : STAGES[r.stage]?.name || ''}</td><td>${'★'.repeat(r.stars || 1)}</td><td>${pct(r.acc)}%</td><td>${r.lpm ? `${r.lpm} LPM` + (r.stage >= 4 ? ` · ${(r.lpm / 5).toFixed(1)} WPM` : '') : ''}</td></tr>`).join('') : '';
    $('#p-pals').innerHTML = S.pals.length ? S.pals.map(id => `<span class="ppal" title="${FOES[id].name}">${foeArt(id, 'happy')}<b>${FOES[id].name}</b></span>`).join('') : '<span>No monster friends yet.</span>';
    parentButtons(); voiceList();
  }
  const RATES = [[.7, 'slow'], [1, 'normal'], [1.3, 'fast']];
  function voiceList() {
    const sel = $('#p-vsel'), vs = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : [];
    sel.innerHTML = '<option value="">Automatic</option>' + vs.map(v => `<option value="${v.name.replace(/"/g, '&quot;')}">${v.name} (${v.lang})</option>`).join('');
    sel.value = vs.some(v => v.name === S.vname) ? S.vname : '';
    $('#p-vrate b').textContent = (RATES.find(r => r[0] === S.vrate) || RATES[1])[1];
  }
  $('#p-vsel').onchange = e => { S.vname = e.target.value; save(); say('Hello! I am your reef voice.', true); };
  $('#p-vrate').onclick = () => { const i = RATES.findIndex(r => r[0] === S.vrate); S.vrate = RATES[(i + 1) % 3][0]; save(); voiceList(); say('Pop the bubbles!', true); };
  $('#p-vtest').onclick = () => say('Pop the bubbles with Inko!', true);
  if (!QA && !SHOT && window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { if (!$('#parent').hidden) voiceList(); };
  function parentButtons() {
    $('#p-all b').textContent = S.all ? 'on' : 'off'; $('#p-all').classList.toggle('on', !!S.all);
    $('#p-reset').textContent = resetArm ? 'Tap again to erase everything' : 'Erase all progress'; $('#p-reset').classList.toggle('armed', !!resetArm);
  }
  const holdStart = e => { e.preventDefault(); SFX.init(); holdT = now(); $('#parent-btn').classList.add('holding'); clearTimeout(holdTimer); holdTimer = setTimeout(holdEnd, HOLD); };
  function holdEnd() {
    clearTimeout(holdTimer); if (holdT === null) return;
    const held = now() - holdT; holdT = null; $('#parent-btn').classList.remove('holding');
    if (held >= HOLD - 50) parentView();
    else { $('#parent-tip').hidden = false; clearTimeout($('#parent-tip')._t); $('#parent-tip')._t = setTimeout(() => $('#parent-tip').hidden = true, 1800); }   // a short tap only shows the hint
  }
  $('#parent-btn').addEventListener('pointerdown', holdStart);
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('#parent-btn').addEventListener(ev, holdEnd);
  $('#p-all').onclick = () => { S.all = !S.all; if (S.all) { S.before = S.unlocked; S.unlocked = LAST; } else { S.unlocked = S.before || S.unlocked; delete S.before; } save(); SFX.tap(); parentButtons(); };   // off again puts back the reefs she had really opened
  $('#p-reset').onclick = () => {
    if (!resetArm) { resetArm = 1; SFX.bloop(); return parentButtons(); }
    const keep = { muted: S.muted, voice: S.voice, hands: S.hands };
    try { localStorage.removeItem(KEY); } catch {}
    S = { ...blank(), ...keep }; save(); homeDone = false; lastStage = 0; SFX.tap(); title();
  };
  $('#p-close').onclick = () => { SFX.tap(); $('#parent').hidden = true; };

  // ---- buttons and input ----
  const icons = () => { $('#mute').textContent = S.muted ? '🔇' : '🔊'; $('#voice').classList.toggle('off', !S.voice); SFX.setMuted(S.muted); handsShown(); };
  $('#mute').onclick = () => { S.muted = !S.muted; save(); icons(); SFX.tap(); if (S.muted) hush(); };
  $('#voice').onclick = () => { S.voice = !S.voice; save(); icons(); SFX.tap(); if (S.voice) say('Hello!'); else hush(); };
  $('#hands-btn').onclick = () => { S.hands = !S.hands; save(); icons(); SFX.tap(); };
  // 🏠 mid-round asks first, with a big "Keep playing"; with nothing to lose it leaves at once
  $('#home-btn').onclick = () => { SFX.tap(); if (R && !R.done && R.i > 0) { $('#leave').hidden = false; say('Leave the reef?'); } else map(); };
  $('#keep').onclick = () => { SFX.tap(); $('#leave').hidden = true; if (R) sayLetter(R.letters[R.i]); };
  $('#leave-go').onclick = () => map();   // a battle left mid-way starts fresh next time (the meter is not saved)
  $('#end-home').onclick = () => R && R.test ? title() : path(R ? R.stage : S.stage);
  $('#play-btn').onclick = playBtn; $('#speed-btn').onclick = startTest;
  $('#again').onclick = () => endNext ? endNext() : start(R ? R.stage : S.stage);
  $('#t-pals').addEventListener('click', e => {
    const b = e.target.closest('.tpal'); if (!b) return;
    SFX.init(); SFX.giggle(1.2); b.classList.remove('wig'); void b.offsetWidth; b.classList.add('wig'); say(FOES[b.dataset.foe].name + '!');
  });
  $('#j-again').onclick = () => battle(R && R.foe);
  $('#j-path').onclick = () => path(R ? R.stage : S.stage);
  $('#j-next').onclick = () => { reveal = 0; start(S.unlocked); };
  $('#path-back').onclick = () => map();
  $('#path-book').onclick = () => book('path');
  $('#map-back').onclick = () => { SFX.tap(); title(); };
  $('#book-btn').onclick = () => book('map'); $('#t-book').onclick = $('#shelf').onclick = () => book('title');
  $('#book-back').onclick = () => { SFX.tap(); bookFrom === 'map' ? map() : bookFrom === 'path' ? path(pathSt) : title(); };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$('#parent').hidden) return;   // the parent view takes no game keys
    if (e.key === 'Enter') {
      if (!$('#title').hidden) { e.preventDefault(); return playBtn(); }
      if (!$('#end').hidden) { e.preventDefault(); return $('#again').onclick(); }
      if (!$('#join').hidden) { e.preventDefault(); return (!$('#j-next').hidden ? $('#j-next') : $('#j-path')).onclick(); }
      if (!$('#map').hidden) { e.preventDefault(); return path(S.stage); }
      if (!$('#path').hidden) { e.preventDefault(); return pathEnter(); }
      if (!$('#leave').hidden) { e.preventDefault(); return $('#keep').onclick(); }
    }
    if (e.key === 'Escape' && !$('#leave').hidden) return $('#keep').onclick();
    const k = e.key.length === 1 ? e.key.toLowerCase() : '';
    if (!(k in keyEl)) return;
    e.preventDefault(); if (e.repeat) return;
    $('#kb').classList.add('mini');   // real keyboard in use: the on-screen board shrinks to a finger map
    press(k);
  });
  // iOS only unlocks WebAudio inside some gestures, so try on every kind
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(ev, () => SFX.init(), true);
  // the first tap after real typing grows the board back; a tap that misses the small keys counts as the key under it on the full board
  document.addEventListener('pointerdown', e => {
    const kb = $('#kb'); if (!kb.classList.contains('mini')) return;
    kb.classList.add('snap'); kb.classList.remove('mini');   // measure the full layout with no transition...
    const key = !e.target.closest?.('.key') && document.elementFromPoint(e.clientX, e.clientY)?.closest('.key');
    kb.classList.add('mini'); kb.offsetWidth; kb.classList.remove('snap', 'mini');   // ...then grow back with the eased transition
    if (key) { e.stopPropagation(); e.preventDefault(); press(key.dataset.k); }
  }, true);
  for (const ev of ['contextmenu', 'dblclick', 'gesturestart', 'selectstart']) document.addEventListener(ev, e => e.preventDefault());

  // ---- boot ----
  for (const id of ['#title', '#map', '#path', '#book']) $(id).prepend(Object.assign($('#sea').cloneNode(true), { id: '' }));
  $('#scene').prepend($('#sea'));
  $('#t-inko').innerHTML = inkoSVG(); $('#inko').innerHTML = inkoSVG();
  $('#prog').insertAdjacentHTML('beforeend', [1, 2, 3, 4, 5].map(i => `<span class="mk" style="left:${i * 20}%"></span>`).join(''));
  if (QA || SHOT) SFX.setSilent(true);   // tests and screenshots never make noise, even with mute off
  buildKeyboard(); buildHands(); icons(); title();
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
  if (LOW) document.body.classList.add('low');

  // ---- press screenshots (tools/qa.py --shots) ----
  if (SHOT) {
    document.body.classList.add('shot');   // headless screenshots do not advance compositor transitions
    localStorage.removeItem(KEY); S = load(); S.muted = true; icons();
    const play = (n, miss) => { homeDone = true; start(); R.letters.slice(0, n).forEach(c => press(c)); if (miss) { press('q'); press('q'); } };
    if (SHOT === 'title' || SHOT === 'title-phone') { S.stickers = ['crab', 'star', 'seahorse']; S.pals = ['crab', 'moray', 'dragon']; title(); }
    if (SHOT === 'play' || SHOT === 'play-phone' || SHOT === 'play-ipad') play(9);
    if (SHOT === 'home') { homeDone = false; start(); press('f'); }
    if (SHOT === 'miss') play(5, true);
    if (SHOT === 'mini') { play(6); $('#kb').classList.add('mini'); }
    if (SHOT === 'end' || SHOT === 'end-phone') { homeDone = true; start(); R.letters.forEach((c, i) => { if (i === 3) press('q'); press(c); }); }
    if (SHOT === 'gold') { play(13); }
    if (SHOT === 'friends-phone') { play(19); }
    if (SHOT === 'leave') { play(4); $('#home-btn').click(); }
    const progress = () => { S.stickers = STICKERS.slice(0, 13); S.unlocked = 2; S.stage = 2; S.stars = { 1: 3, 2: 2 }; S.rounds = [1, 2, 3, 2].map((st, i) => ({ stage: st === 3 ? 1 : st, acc: .8, stars: 2, t: i })); [...'fjdkslaghei'].forEach(c => S.stats[c] = { hit: 3, miss: 0 }); };
    if (SHOT === 'map' || SHOT === 'map-phone') { progress(); reveal = 0; map(); }
    if (SHOT === 'book' || SHOT === 'book-phone') { progress(); book('title'); }
    if (SHOT === 'book-full') { progress(); S.stickers = [...STICKERS]; book('title'); }
    const home = () => { S.lessons = { 1: [3, 2, 3, 2] }; S.pals = ['urchin']; [...'fjdkslag'].forEach(c => S.stats[c] = { hit: 3, miss: 0 }); };
    if (SHOT === 'path' || SHOT === 'path-phone') { home(); path(1); }
    const all = () => { S.unlocked = 3; S.lessons = { 1: [3, 3, 3, 3, 3], 2: [3, 3, 3, 3, 3], 3: [3, 3, 3, 3, 3] }; STAGES.slice(1).forEach(g => g.steps.flat().forEach(c => S.stats[c] = { hit: 3, miss: 0 })); };
    const fightShot = (id, n) => { all(); battle(id); press('f'); for (let k = 0; k < n; k++) press(R.letters[R.i]); };
    if (SHOT === 'battle-ipad') fightShot('crab', 3);
    if (SHOT === 'battle-moray') fightShot('moray', 2);
    if (SHOT === 'battle-squid' || SHOT === 'battle-squid-phone') fightShot('squid', 4);
    if (SHOT === 'battle-clam') fightShot('clam', 2);
    if (SHOT === 'battle-dragon' || SHOT === 'battle-dragon-ipad') fightShot('dragon', 4);
    if (SHOT === 'join-squid') { fightShot('squid', 0); while (!R.done) press(R.letters[R.i]); }
    if (SHOT === 'path-top' || SHOT === 'path-bottom') { all(); S.pals = ['moray']; path(SHOT === 'path-top' ? 2 : 3); }
    if (SHOT === 'cameo' || SHOT === 'cameo-phone') { S.pals = ['clam']; play(10); }
    if (SHOT === 'battle' || SHOT === 'battle-phone') { home(); S.stats.h = { hit: 3, miss: 0 }; S.lessons[1].push(3); battle('crab'); press('f'); for (let k = 0; k < 7; k++) press(R.letters[R.i]); press(R.letters[R.i] === 'q' ? 'p' : 'q'); }
    if (SHOT === 'join') { home(); S.pals = []; battle('urchin'); press('f'); while (!R.done) press(R.letters[R.i]); }
    // slice 5: word lessons, word battles, the five-reef map
    const wordsAll = () => { all(); S.unlocked = 5; S.pals = ['dragon']; S.lessons[4] = [3, 3, 3, 2, 2]; S.lessons[5] = [3, 2]; S.words = STAGES.slice(4).flatMap(g => g.words.flat().map(w => w[0])); };
    if (/^(cvc|sight)(-phone|-ipad)?$/.test(SHOT)) { wordsAll(); homeDone = true; start(SHOT.startsWith('cvc') ? 4 : 5, 3); press(R.letters[0][0]); [...R.letters[0].slice(1)].forEach(c => press(c)); press(R.letters[1][0]); }
    if (/^map5(-phone|-ipad)?$/.test(SHOT)) { wordsAll(); S.stage = 4; S.stars[4] = 2; reveal = 0; map(); }
    if (/^path-(cvc|sight)(-phone)?$/.test(SHOT)) { wordsAll(); S.pals.push('lobster'); path(SHOT.includes('cvc') ? 4 : 5); }
    const wfight = (id, n) => { wordsAll(); S.lessons[4] = S.lessons[5] = [3, 3, 3, 3, 3]; battle(id); press('f'); for (let k = 0; k < n; k++) for (const c of R.letters[R.i]) press(c); press(R.letters[R.i][0]); };
    for (const id of ['lobster', 'angler', 'lion', 'manta']) if (SHOT === 'battle-' + id || SHOT === 'battle-' + id + '-phone') wfight(id, id === 'lobster' ? 1 : 3);
    if (/^join-(angler|manta)$/.test(SHOT)) { wfight(SHOT.slice(5), 0); while (!R.done) press(wantKey()); }
    // slice 6: sentences, sentence battles, the parent view
    const sentAll = () => { wordsAll(); S.unlocked = 6; S.lessons[4] = S.lessons[5] = [3, 3, 3, 3, 3]; S.lessons[6] = [3, 2, 2, 2, 2]; S.words.push(...STAGES[6].words.flat().map(w => w[0])); S.pals.push('manta'); };
    if (/^sent(-phone|-ipad)?$/.test(SHOT)) { sentAll(); homeDone = true; start(6, 2); for (const c of R.letters[0]) press(c); for (const c of R.letters[1].slice(0, 5)) press(c); }
    if (/^battle-(hermit|kraken)(-phone)?$/.test(SHOT)) { sentAll(); battle(SHOT.split('-')[1]); press('f'); for (const c of R.letters[0]) press(c); for (const c of R.letters[1].slice(0, 3)) press(c); }
    if (/^join-kraken$/.test(SHOT)) { sentAll(); battle('kraken'); press('f'); while (!R.done) press(wantKey()); }
    if (/^home-wide$/.test(SHOT)) { homeDone = false; start(); }
    if (/^parent(-phone)?$/.test(SHOT)) { sentAll(); S.rounds = [16, 17, 18, 21, 26, 27].map((l, i) => ({ stage: l > 25 ? 6 : l > 20 ? 5 : 4, lesson: l, acc: .8 + i * .02, stars: 2, lpm: 12 + i, t: i })); S.stats.q = { hit: 2, miss: 5 }; S.stats.p = { hit: 5, miss: 2 }; S.stats.z = { hit: 3, miss: 1 }; title(); parentView(); }
    if (SHOT === 'icon') document.body.innerHTML = `<div class="icon-shot">${$('#sea').outerHTML}<div>${inkoSVG()}</div></div>`;
    parts = []; cx.clearRect(0, 0, cv.width, cv.height); localStorage.removeItem(KEY);
    setTimeout(() => { parts = []; cx.clearRect(0, 0, cv.width, cv.height); }, 900);   // blasts land 250 ms later and would freeze as a blob   // a burst of instant presses would freeze as one blob
  }

  // test hooks for qa.js
  window.G = { FINGERS, FINGER_OF, STEPS, STAGES, STICKERS, ROUND_LEN, FRIEND_EVERY, GOLD_AT, keyEl, load, save, start, title, map, book, press, starsFor, said, say, makeLetters, stickerName,
    S: () => S, setS: s => { S = s; icons(); }, round: () => R, setTime: t => clock = t, parts: () => parts.length, LOW,
    FOES, PATH, LESSONS, WORDS, WORD_LEN, makeWords, battleWords, path, lesson: (st, n) => start(st, n), battle, lessonOpen, lairOpen, poolSteps, migrate,
    fight: () => R && R.foe ? { id: R.foe, hits: R.i, need: R.letters.length, meter: 1 - R.i / R.letters.length, mood: $('#foe .foe-svg').classList.contains('happy') ? 'happy' : R.mood, splashed: R.splashed, shots: R.shots, landed: R.landed, entering: R.entering, won: R.won } : null,
    parentView, HOLD, LAST, resetHome: () => { homeDone = false; lastStage = 0; visit = { rounds: 0, t0: 0, nudged: 0 }; reveal = 0; }, setSynth: x => synth = x };
  if (QA) { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();
