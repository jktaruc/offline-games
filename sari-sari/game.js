'use strict';
// Safari before iPadOS 16 has no canvas roundRect: without this, drawing stopped partway through every frame (no jeep on older iPads).
if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  r = Math.max(0, Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, Math.abs(w) / 2, Math.abs(h) / 2));
  this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
  this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};
(() => {
  // ================= constants & content =================
  const SAVE_KEY = 'sarisari-empire-save';
  const VERSION = 2;   // v2: every amount ×10, so the smallest sale is ₱1 (old saves are scaled up in sanitize)
  const COST_GROWTH = 1.15;
  const SUKI_BONUS = 0.05;    // +5% income per suki
  // Suki come from LIFETIME earnings: total suki = floor((lifetime ÷ SUKI_SCALE) ^ SUKI_POW).
  // Moving gives you the difference, so moving often doesn't snowball.
  const SUKI_SCALE = 5e8;   // tuned with tools/sim.js
  const SUKI_POW = 0.5;
  const ACH_BONUS = 0.01;     // +1% income per achievement
  const OFFLINE_CAP = 8 * 3600;
  const TAU = Math.PI * 2;
  // Pasko: the Christmas season turns itself on from 1 December to 6 January (Three Kings).
  // #pasko / #nopasko in the URL force it on/off for testing.
  const PASKO_BONUS = 0.25;      // +25% income during the season
  const SIMBANG_NIGHTS = 9;      // Simbang Gabi: 9 nights, +1% income forever each
  const SIMBANG_BONUS = 0.01;
  function paskoNow() {
    if (/nopasko/.test(location.hash)) return false;
    if (/pasko/.test(location.hash)) return true;
    const d = new Date(Date.now()), m = d.getMonth();
    return m === 11 || (m === 0 && d.getDate() <= 6);
  }
  let PASKO = paskoNow();

  const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '-' + fmt(-n);
    if (n < 1000) return (n < 100 && n % 1 !== 0) ? n.toFixed(1) : String(Math.floor(n));
    const e = Math.floor(Math.log10(n) / 3);
    if (e < SUF.length) return (n / Math.pow(10, e * 3)).toFixed(2) + ' ' + SUF[e];
    return n.toExponential(2).replace('+', '');
  }
  const P = n => '₱' + fmt(n < 1000 ? Math.floor(n) : n);   // whole pesos: no ₱0.5 coins in a sari-sari store
  function fmtTime(s) {
    s = Math.floor(s);
    const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, sec = s % 60;
    if (d) return `${d}d ${h}h ${m}m`;
    if (h) return `${h}h ${m}m`;
    if (m) return `${m}m ${sec}s`;
    return `${sec}s`;
  }

  const GENS = [
    { id: 'candy',      name: 'Candy Jar',         desc: 'Tig-piso. Every kid on the street knows.',        base: 150,   rate: 1,    icon: '🍬', bg: '#ffe0e6' },
    { id: 'load',       name: 'E-Load Station',    desc: '“Pa-load po!” The busiest words in the barangay.', base: 1000,  rate: 10,      icon: '📱', bg: '#dbe8ff' },
    { id: 'ice',        name: 'Ice Candy Freezer', desc: 'Melon, buko, ube. Gone by noon.',                 base: 11000, rate: 80,      icon: '🧊', bg: '#dff6f7' },
    { id: 'bakery',     name: 'Panaderya',         desc: 'Hot pandesal at 5 AM, sold out by 6.',            base: 1.2e5, rate: 470,     icon: '🥖', bg: '#fbe8c8' },
    { id: 'carinderia', name: 'Carinderia',        desc: 'Turo-turo: point, pay, kain na.',                 base: 1.3e6, rate: 2600,    icon: '🍲', bg: '#e2f1d3' },
    { id: 'jeep',       name: 'Jeepney Fleet',     desc: '“Bayad po!” Your routes cross the city.',         base: 1.4e7, rate: 14000,   icon: '🚌', bg: '#ffe9b8' },
    { id: 'palengke',   name: 'Palengke Stalls',   desc: 'Fish, gulay, and tawad all day long.',            base: 2e8,   rate: 78000,   icon: '🐟', bg: '#d8eef5' },
    { id: 'mall',       name: 'Mall',              desc: 'Air-conditioned tambayan for the whole city.',    base: 3.3e9, rate: 4.4e5,  icon: '🏬', bg: '#e6e0f5' },
    { id: 'cargo',      name: 'Balikbayan Cargo',  desc: 'Shipping boxes to every Pinoy abroad.',           base: 5.1e10, rate: 2.6e6, icon: '📦', bg: '#f1dfc8' },
  ];

  // ---- upgrades ----
  const UPGRADES = [];
  const TIERS = [[10, 'Diskarte'], [25, 'Sipag at Tiyaga'], [50, 'Bultuhan sa Divisoria'], [100, 'Suki Discount'], [150, 'Bayanihan'], [200, 'Pang-Malakasan']];
  GENS.forEach(g => TIERS.forEach(([n, label], i) => UPGRADES.push({
    id: `${g.id}_${i}`, name: label, desc: `${g.name} income ×2`, kind: 'gen', gen: g.id, mult: 2,
    cost: Math.ceil(g.base * Math.pow(COST_GROWTH, n) * 4), req: s => s.gens[g.id] >= n,
  })));
  [[25, 1000, 'Ngiti sa Suki'], [250, 6e4, 'Mabilis Magsukli'], [1000, 4e6, 'Tingi Master'], [5000, 4e8, 'Boses ng Tindera']]
    .forEach(([clicks, cost, name], i) => UPGRADES.push({
      id: `click_${i}`, name, desc: 'Selling by hand ×2', kind: 'click', mult: 2, cost, req: s => s.clicks >= clicks,
    }));
  [[1e5, 5e5, 'Tsismis Network', 0.01], [1e8, 5e8, 'Barangay Group Chat', 0.02], [1e11, 5e11, 'Viral Online', 0.03]]
    .forEach(([at, cost, name, pct], i) => UPGRADES.push({
      id: `sym_${i}`, name, desc: `Clicks also earn ${pct * 100}% of your /sec`, kind: 'sym', pct, cost, req: s => s.runTotal >= at,
    }));
  [[1e6, 2.5e6, 'Kinsenas at Katapusan', 1.25, 'Payday twice a month.'], [1e9, 2.5e9, 'Ber Months', 1.25, 'Christmas starts in September.'],
   [1e12, 2.5e12, 'Fiesta Season', 1.5, 'The whole town is celebrating.'], [1e15, 2.5e15, 'Padala from Abroad', 2, 'Remittances pour in.']]
    .forEach(([at, cost, name, mult, flavor], i) => UPGRADES.push({
      id: `glob_${i}`, name, desc: `${flavor} All income ×${mult}`, kind: 'global', mult, cost, req: s => s.runTotal >= at,
    }));
  UPGRADES.push(
    { id: 'utang_0', name: 'Notebook ng Utang', desc: 'Debtors pay you back +15% more often', kind: 'repay', add: 0.15, cost: 15000, req: s => s.utangGiven >= 1 },
    { id: 'utang_1', name: 'May Tubo', desc: 'Utang pays back ×2 instead of ×1.5', kind: 'interest', val: 1.0, cost: 4e5, req: s => s.utangRepaid >= 3 },
    { id: 'utang_2', name: 'Kilala ang Suki', desc: 'Debtors pay you back +10% more often', kind: 'repay', add: 0.10, cost: 4e7, req: s => s.utangRepaid >= 10 },
    { id: 'world_0', name: 'Generator Set', desc: 'Brownouts no longer cut your income, and your lights stay on', kind: 'genset', cost: 2.5e5, req: s => s.brownouts >= 1 },
    { id: 'world_1', name: 'Sandbags at Trapal', desc: 'Typhoons only cut income to ×0.75 instead of ×0.25', kind: 'trapal', cost: 6e5, req: s => s.typhoons >= 1 },
    { id: 'tawad_0', name: 'Matamis na Dila', desc: '+15% chance customers accept your price when haggling', kind: 'haggle', add: 0.15, cost: 30000, req: s => s.tawadCount >= 2 },
  );
  const UPG_BY_ID = Object.fromEntries(UPGRADES.map(u => [u.id, u]));

  // ---- achievements ----
  const ACH = [];
  [[1000, 'Barya'], [1e5, 'Pang-Merienda'], [1e7, 'Milyonaryo'], [1e10, 'Bilyonaryo'], [1e13, 'Tycoon ng Bayan'], [1e16, 'Kayamanan ng Bayan']]
    .forEach(([n, name]) => ACH.push({ id: 'tot' + n, name, desc: `Earn ${P(n)} in total`, req: s => s.lifetimeTotal >= n }));
  [[1, 'Pabili Po!'], [100, 'Suki Na'], [1000, 'Tindera ng Taon'], [10000, 'Hindi Napapagod']]
    .forEach(([n, name]) => ACH.push({ id: 'clk' + n, name, desc: n === 1 ? 'Sell by hand for the first time' : `Sell by hand ${fmt(n)} times`, req: s => s.clicks >= n }));
  [[100, 'May Kita Na'], [1e4, 'Steady Income'], [1e7, 'Big Time'], [1e10, 'Pang-Magazine Cover']]
    .forEach(([n, name]) => ACH.push({ id: 'nps' + n, name, desc: `Reach ${P(n)}/sec`, req: () => C.nps >= n }));
  GENS.forEach(g => {
    ACH.push({ id: 'own1_' + g.id, name: g.name, desc: `Open your first ${g.name}`, req: s => s.gens[g.id] >= 1 });
    ACH.push({ id: 'own100_' + g.id, name: `100 ${g.name}`, desc: `Own 100 ${g.name}`, req: s => s.gens[g.id] >= 100 });
  });
  ACH.push({ id: 'move1', name: 'Bagong Simula', desc: 'Move to a new town', req: s => s.moves >= 1 });
  ACH.push({ id: 'suki100', name: 'Suki Army', desc: 'Have 100 suki', req: s => s.suki >= 100 });
  ACH.push({ id: 'box1', name: 'Balikbayan!', desc: 'Open a balikbayan box', req: s => s.boxes >= 1 });
  ACH.push({ id: 'utang1', name: 'Ilista Mo Na Lang', desc: 'Give your first utang', req: s => s.utangGiven >= 1 });
  ACH.push({ id: 'utang10', name: 'Tapat na Suki', desc: 'Get 10 utang paid back', req: s => s.utangRepaid >= 10 });
  ACH.push({ id: 'ran1', name: 'Nagtago!', desc: 'A debtor hid from you', req: s => s.utangRan >= 1 });
  ACH.push({ id: 'tawad10', name: 'Walang Tawad', desc: 'Handle 10 haggling customers', req: s => s.tawadCount >= 10 });
  ACH.push({ id: 'pax100', name: 'Para Po!', desc: '100 passengers stopped to buy', req: s => s.passengers >= 100 });
  ACH.push({ id: 'brown1', name: 'Nawalan ng Kuryente', desc: 'Get through a brownout', req: s => s.brownouts >= 1 });
  ACH.push({ id: 'bagyo1', name: 'Matibay', desc: 'Weather a typhoon', req: s => s.typhoons >= 1 });
  ACH.push({ id: 'bagyo5', name: 'Sanay na sa Bagyo', desc: 'Weather 5 typhoons', req: s => s.typhoons >= 5 });
  ACH.push({ id: 'kilala6', name: 'Kilala ng Buong Barangay', desc: 'Make all 6 regulars your suki', req: s => REGULARS.every(r => (s.regs[r.id] || 0) >= REG_HEARTS) });
  ACH.push({ id: 'ending', name: 'Pambansang Tindahan', desc: 'Finish the game: earn ₱3.00 Qa in Metro', req: s => s.ended });
  ACH.push({ id: 'box25', name: 'Paborito ni Tita', desc: 'Open 25 balikbayan boxes', req: s => s.boxes >= 25 });
  ACH.push({ id: 'pamasko1', name: 'Namamasko Po!', desc: 'Give pamasko to carolers (Pasko season)', req: s => s.pamasko >= 1 });
  ACH.push({ id: 'pamasko10', name: 'Ninong ng Bayan', desc: 'Give pamasko to carolers 10 times (Pasko season)', req: s => s.pamasko >= 10 });
  ACH.push({ id: 'simbang9', name: 'Kumpleto ang Simbang Gabi', desc: `Attend all ${SIMBANG_NIGHTS} Simbang Gabi nights (Pasko season)`, req: s => s.simbang >= SIMBANG_NIGHTS });

  // ================= state =================
  function freshState() {
    return {
      v: VERSION, money: 0, runTotal: 0, lifetimeTotal: 0, clicks: 0, clickTotal: 0,
      gens: Object.fromEntries(GENS.map(g => [g.id, 0])),
      upgrades: [], achievements: [], suki: 0, moves: 0, boxes: 0,
      debts: [], utangGiven: 0, utangRepaid: 0, utangRan: 0, tawadCount: 0, passengers: 0,
      playTime: 0, runTime: 0, buyAmount: 1, lastSave: Date.now(),
      brownouts: 0, typhoons: 0, ended: false, weather: null, adBoostUntil: 0, pamasko: 0, simbang: 0, regs: {}, words: [],
      settings: { pops: true, viz: true, volume: 0.6, muted: false, ambient: true },
    };
  }
  function sanitize(raw) {
    const s = freshState();
    if (!raw || typeof raw !== 'object') return s;
    for (const k of ['money', 'runTotal', 'lifetimeTotal', 'clicks', 'clickTotal', 'suki', 'moves', 'boxes', 'utangGiven', 'utangRepaid', 'utangRan', 'tawadCount', 'passengers', 'brownouts', 'typhoons', 'playTime', 'runTime', 'lastSave', 'pamasko', 'simbang']) {
      const v = Number(raw[k]); if (isFinite(v) && v >= 0) s[k] = v;
    }
    if (!(raw.v >= 2)) {   // v1 saves were in tenths of today's pesos
      for (const k of ['money', 'runTotal', 'lifetimeTotal', 'clickTotal']) s[k] *= 10;
      if (Array.isArray(raw.debts)) raw.debts = raw.debts.map(d => d && { ...d, amount: d.amount * 10, back: d.back * 10 });
    }
    if (raw.gens) for (const g of GENS) { const v = Math.floor(Number(raw.gens[g.id])); if (isFinite(v) && v >= 0) s.gens[g.id] = v; }
    if (Array.isArray(raw.upgrades)) s.upgrades = raw.upgrades.filter(id => UPG_BY_ID[id]);
    if (Array.isArray(raw.achievements)) s.achievements = raw.achievements.filter(id => ACH.some(a => a.id === id));
    if (Array.isArray(raw.debts)) s.debts = raw.debts.filter(d => d && typeof d.name === 'string' && isFinite(d.amount) && isFinite(d.back) && isFinite(d.due))
      .slice(0, 5).map(d => ({ name: d.name.slice(0, 30), amount: +d.amount, back: +d.back, due: +d.due,
        when: typeof d.when === 'string' ? d.when.slice(0, 40) : '', stalls: Math.min(2, Math.max(0, Math.floor(+d.stalls) || 0)) }));
    s.ended = raw.ended === true;
    if (raw.regs && typeof raw.regs === 'object') for (const r of REGULARS) { const h = Math.floor(Number(raw.regs[r.id])); if (h > 0) s.regs[r.id] = Math.min(REG_HEARTS, h); }
    if (Array.isArray(raw.words)) s.words = raw.words.filter(w => WORD_BY_KEY[w]);
    s.simbang = Math.min(SIMBANG_NIGHTS, Math.floor(s.simbang));
    const ab = Number(raw.adBoostUntil); if (isFinite(ab) && ab > 0) s.adBoostUntil = Math.min(ab, Date.now() + AD_BOOST_MS);
    const wr = raw.weather;
    if (wr && ['brownout', 'typhoon'].includes(wr.kind) && ['out', 'signal', 'storm', 'after'].includes(wr.phase) && isFinite(wr.until))
      s.weather = { kind: wr.kind, phase: wr.phase, until: +wr.until, phaseStart: +wr.phaseStart || 0, flood: Math.min(1, Math.max(0, +wr.flood || 0)) };
    if ([1, 10, 100, 'max'].includes(raw.buyAmount)) s.buyAmount = raw.buyAmount;
    if (raw.settings) {
      s.settings.pops = raw.settings.pops !== false; s.settings.viz = raw.settings.viz !== false;
      s.settings.muted = raw.settings.muted === true; s.settings.ambient = raw.settings.ambient !== false;
      const vol = Number(raw.settings.volume); if (isFinite(vol)) s.settings.volume = Math.min(1, Math.max(0, vol));
    }
    return s;
  }

  let S = freshState();
  const C = { genMult: {}, global: 1, clickMult: 10, clickPct: 0, nps: 0, repay: 0.7, interest: 0.5, haggle: 0 };
  const buffs = { prod: null, click: null };

  // ================= platform: CrazyGames SDK (only in the CrazyGames build) =================
  // The itch build has no SDK script, so PF.cg stays null and everything below is a no-op.
  const AD_BOOST_MULT = 2, AD_BOOST_MS = 5 * 60000;
  const PF = { cg: null, gd: false, ads: false, adActive: false, sdkMute: false };
  async function platformInit() {
    const CG = window.CrazyGames && window.CrazyGames.SDK;
    if (!CG) return;
    try {
      await Promise.race([CG.init(), new Promise((_, no) => setTimeout(() => no(new Error('SDK init timeout')), 6000))]);
      if (CG.environment === 'disabled') return;
      PF.cg = CG;
      // Basic launch on CrazyGames allows no ads: the basic build marks <html data-no-ads>
      PF.ads = !document.documentElement.hasAttribute('data-no-ads');
      CG.game.loadingStart();
      const s = CG.game.settings; PF.sdkMute = !!(s && s.muteAudio);
      CG.game.addSettingsChangeListener(ns => { PF.sdkMute = !!ns.muteAudio; applyVolume(); });
    } catch (e) { PF.cg = null; PF.ads = false; }
  }
  // GameDistribution build: build.sh puts GD_OPTIONS (onEvent -> window.gdEvent) and the GD SDK script in <head>
  let gdAd = null;  // the GD ad now showing: { started, reward, finish }
  if (window.GD_OPTIONS) {
    PF.gd = true; PF.ads = true;
    window.gdEvent = e => {
      if (!gdAd) return;
      if (e.name === 'SDK_GAME_PAUSE') { gdAd.started = true; PF.adActive = true; $('#ad-block').hidden = false; applyVolume(); }
      if (e.name === 'SDK_REWARDED_WATCH_COMPLETE') gdAd.reward = true;
    };
    // GD wants an ad before play starts; an idle game has no Play button, so use the first tap (once per visit)
    document.addEventListener('pointerup', () => showAd('midgame'), { once: true, capture: true });
  }
  const cgCall = (fn, ...a) => { try { if (PF.cg) PF.cg.game[fn](...a); } catch (e) { /* ignore */ } };
  // Shows an ad. Rewarded: onReward only runs if the ad finished. done() always runs once afterwards.
  function showAd(kind, onReward, done) {
    let ended = false, started = false;
    const finish = ok => {
      if (ended) return; ended = true;
      PF.adActive = false; $('#ad-block').hidden = true; applyVolume(); lastTick = Date.now();
      if (ok && onReward) onReward();
      if (done) done(ok);
    };
    if (PF.gd) {
      if (!window.gdsdk) { if (kind === 'rewarded') toast('<b>No ad available right now.</b> Try again later.'); finish(false); return; }
      if (gdAd) return;  // one ad at a time
      const ad = gdAd = { started: false, reward: false };
      const end = ok => { if (gdAd === ad) gdAd = null; finish(ok); };
      setTimeout(() => { if (!ad.started) end(false); }, 10000);
      Promise.resolve(kind === 'rewarded' ? gdsdk.showAd('rewarded') : gdsdk.showAd())
        .then(() => end(kind !== 'rewarded' || ad.reward))
        .catch(() => { if (kind === 'rewarded') toast('<b>No ad available right now.</b> Try again later.'); end(false); });
      return;
    }
    if (!PF.cg || !PF.ads) { finish(false); return; }
    $('#ad-block').hidden = false;
    // if the ad never starts (SDK hiccup), don't leave the player stuck behind the blocker
    setTimeout(() => { if (!started) finish(false); }, 10000);
    try {
      PF.cg.ad.requestAd(kind, {
        adStarted: () => { started = true; PF.adActive = true; applyVolume(); },
        adFinished: () => finish(true),
        adError: err => {
          const code = err && err.code;
          if (code === 'adsDisabled') { PF.ads = false; updateUI(true); }
          if (kind === 'rewarded') toast(code === 'adblock' ? '<b>Ad blocked.</b> No worries, play on!' : '<b>No ad available right now.</b> Try again later.');
          finish(false);
        },
      });
    } catch (e) { finish(false); }
  }
  const adBoostOn = () => S.adBoostUntil > Date.now();
  function watchBoostAd() {
    if (adBoostOn()) return;
    showAd('rewarded', () => {
      S.adBoostUntil = Date.now() + AD_BOOST_MS; save();
      sfx.fanfare(); toast(`<b>Salamat sa panonood!</b> Income ×${AD_BOOST_MULT} for 5 minutes`);
      updateUI(true);
    });
  }

  function recalc() {
    const owned = new Set(S.upgrades);
    GENS.forEach(g => (C.genMult[g.id] = 1));
    let global = 1, clickMult = 10, clickPct = 0;   // a tap sells ₱10
    C.repay = 0.7; C.interest = 0.5; C.haggle = 0; C.genset = false; C.trapal = false;
    for (const u of UPGRADES) {
      if (!owned.has(u.id)) continue;
      if (u.kind === 'gen') C.genMult[u.gen] *= u.mult;
      else if (u.kind === 'click') clickMult *= u.mult;
      else if (u.kind === 'sym') clickPct += u.pct;
      else if (u.kind === 'global') global *= u.mult;
      else if (u.kind === 'repay') C.repay += u.add;
      else if (u.kind === 'interest') C.interest = u.val;
      else if (u.kind === 'haggle') C.haggle += u.add;
      else if (u.kind === 'genset') C.genset = true;
      else if (u.kind === 'trapal') C.trapal = true;
    }
    global *= (1 + S.suki * SUKI_BONUS) * (1 + S.achievements.length * ACH_BONUS);
    global *= (PASKO ? 1 + PASKO_BONUS : 1) * (1 + Math.min(S.simbang, SIMBANG_NIGHTS) * SIMBANG_BONUS);
    C.global = global; C.clickMult = clickMult; C.clickPct = clickPct;
    C.nps = GENS.reduce((a, g) => a + genEach(g) * S.gens[g.id], 0);
  }
  const genEach = g => g.rate * C.genMult[g.id] * C.global;
  const buffOn = b => b && b.until > Date.now();
  const npsNow = () => C.nps * (buffOn(buffs.prod) ? buffs.prod.mult : 1) * (adBoostOn() ? AD_BOOST_MULT : 1) * worldMult();
  const clickValue = () => (C.clickMult * C.global + C.clickPct * npsNow()) * (buffOn(buffs.click) ? buffs.click.mult : 1) * worldClick();
  const totalGens = () => GENS.reduce((a, g) => a + S.gens[g.id], 0);

  function earn(x) { S.money += x; S.runTotal += x; S.lifetimeTotal += x; }

  // ---- buying ----
  function costOf(g, n) {
    const c0 = g.base * Math.pow(COST_GROWTH, S.gens[g.id]);
    return Math.ceil(c0 * (Math.pow(COST_GROWTH, n) - 1) / (COST_GROWTH - 1));
  }
  function maxAffordable(g) {
    const c0 = g.base * Math.pow(COST_GROWTH, S.gens[g.id]);
    let n = Math.max(0, Math.floor(Math.log(S.money * (COST_GROWTH - 1) / c0 + 1) / Math.log(COST_GROWTH)));
    while (n > 0 && costOf(g, n) > S.money) n--;
    return n;
  }
  function buyPlan(g) {
    let n = S.buyAmount === 'max' ? maxAffordable(g) : S.buyAmount;
    if (n < 1) n = 1;
    return { n, cost: costOf(g, n) };
  }
  function buyGen(g) {
    const { n, cost } = buyPlan(g);
    if (S.money < cost) return;
    S.money -= cost;
    const before = C.nps;
    S.gens[g.id] += n;
    recalc();
    spawnCustomer();
    sfx.kaching();
    // show the purchase at the store too: income pop + coin shower, and a flash on the card
    const x = field.clientWidth / 2, y = field.clientHeight * 0.55;
    if (S.settings.pops) popText(x, y, `${g.icon} +${P(C.nps - before)}/s`);
    for (let i = 0; i < 10; i++) coinBurst(x, y);
    const card = genRows[g.id].b; card.classList.remove('bought'); void card.offsetWidth; card.classList.add('bought');
    updateUI(true);
  }
  function buyAllUpgrades() {
    let n = 0;
    for (const u of availableUpgrades()) {   // cheapest first
      if (S.money < u.cost) break;
      S.money -= u.cost; S.upgrades.push(u.id); n++;
    }
    if (!n) return;
    recalc(); sfx.kaching();
    toast(`<b>Bought ${n} upgrade${n > 1 ? 's' : ''}.</b>`);
    updateUI(true);
  }
  function buyUpgrade(u) {
    if (S.upgrades.includes(u.id) || S.money < u.cost) return;
    S.money -= u.cost;
    S.upgrades.push(u.id);
    recalc();
    sfx.kaching();
    updateUI(true);
  }

  // ---- prestige: move to a new town ----
  const sukiFor = lifetime => Math.floor(Math.pow(lifetime / SUKI_SCALE, SUKI_POW));
  const lifetimeFor = suki => SUKI_SCALE * Math.pow(suki, 1 / SUKI_POW);
  const potentialSuki = () => Math.max(0, sukiFor(S.lifetimeTotal) - S.suki);
  function moveTown() {
    const gain = potentialSuki();
    if (gain < 1) return;
    S.suki += gain;
    S.moves++;
    S.money = 0; S.runTotal = 0; S.runTime = 0;
    GENS.forEach(g => (S.gens[g.id] = 0));
    S.upgrades = []; S.debts = [];
    endEvent(); recalc(); sceneReset(); buildUpgrades(); save();
    sfx.fanfare();
    toast(`<b>Bagong bayan!</b> ${fmt(gain)} suki followed you to ${town().name}.`);
    showLipat();
    cgCall('happytime');
    switchTab('biz');
    updateUI(true);
  }

  // ================= DOM =================
  const $ = sel => document.querySelector(sel);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const field = $('#field');
  const genRows = {};
  function buildGens() {
    const wrap = $('#gens'); wrap.innerHTML = '';
    GENS.forEach(g => {
      const b = el('button', 'gen');
      b.innerHTML = `<span class="sw" style="background:${g.bg}">${g.icon}</span>
        <span class="name"></span><span class="owned">0</span>
        <span class="desc"></span>
        <span class="out"></span><span class="cost"></span>`;
      b.addEventListener('click', () => buyGen(g));
      wrap.appendChild(b);
      genRows[g.id] = { b, sw: b.querySelector('.sw'), name: b.querySelector('.name'), owned: b.querySelector('.owned'),
        desc: b.querySelector('.desc'), out: b.querySelector('.out'), cost: b.querySelector('.cost') };
    });
  }
  const revealed = g => g === GENS[0] || S.gens[g.id] > 0 || S.runTotal >= g.base * 0.3;

  let upgKey = '';
  const upgButtons = [];
  function availableUpgrades() {
    const owned = new Set(S.upgrades);
    return UPGRADES.filter(u => !owned.has(u.id) && u.req(S)).sort((a, b) => a.cost - b.cost);
  }
  const UPG_ICONS = { click: '👆', sym: '💬', global: '🌏', repay: '📒', interest: '📒', haggle: '🗣️', genset: '⚡', trapal: '☂️' };
  const upgIcon = u => (u.kind === 'gen' ? GENS.find(g => g.id === u.gen).icon : UPG_ICONS[u.kind] || '⭐');
  function buildUpgrades() {
    const list = availableUpgrades();
    const key = list.map(u => u.id).join(',');
    if (key === upgKey) return;
    upgKey = key;
    const wrap = $('#upgrades'); wrap.innerHTML = ''; upgButtons.length = 0;
    for (const u of list) {
      const b = el('button', 'upg', `<span class="n"><i class="ico">${upgIcon(u)}</i>${u.name}</span><span class="s">${u.desc}</span><span class="c">${P(u.cost)}</span>`);
      b.addEventListener('click', () => buyUpgrade(u));
      wrap.appendChild(b);
      upgButtons.push([u, b]);
    }
    $('#no-upgrades').hidden = list.length > 0;
  }

  function buildAchievements() {
    const wrap = $('#achievements'); wrap.innerHTML = '';
    const got = new Set(S.achievements);
    for (const a of ACH) wrap.appendChild(el('div', 'ach' + (got.has(a.id) ? ' got' : ''), `<b>${a.name}</b><span>${a.desc}</span>`));
    $('#ach-count').textContent = `${S.achievements.length} / ${ACH.length}`;
  }

  function updateUI(force) {
    updateCounter();
    let teaserShown = false;
    GENS.forEach((g, i) => {
      const r = genRows[g.id];
      if (revealed(g)) {
        const { n, cost } = buyPlan(g);
        r.b.hidden = false; r.b.classList.remove('locked');
        r.b.disabled = S.money < cost;
        r.b.classList.toggle('ready', !r.b.disabled && S.gens[g.id] === 0);  // first one affordable: pulse to draw the eye
        r.sw.textContent = g.icon;
        r.name.textContent = g.name;
        r.desc.textContent = g.desc;
        r.owned.textContent = S.gens[g.id];
        const each = genEach(g), tot = each * S.gens[g.id];
        r.out.textContent = `+${P(each)}/s each` + (S.gens[g.id] ? ` · ${P(tot)}/s (${C.nps ? Math.round(tot / C.nps * 100) : 0}%)` : '');
        r.cost.textContent = (n > 1 ? `×${n}  ` : '') + P(cost);
      } else if (!teaserShown && S.gens[GENS[i - 1].id] > 0) {
        teaserShown = true;
        r.b.hidden = false; r.b.disabled = true; r.b.classList.add('locked');
        r.sw.textContent = '?'; r.name.textContent = '???'; r.desc.textContent = 'Something new is opening nearby…';
        r.owned.textContent = ''; r.out.textContent = ''; r.cost.textContent = P(g.base);
      } else r.b.hidden = true;
    });

    buildUpgrades();
    let affordable = 0;
    for (const [u, b] of upgButtons) { b.disabled = S.money < u.cost; if (!b.disabled) affordable++; }
    const badge = $('#upg-badge'); badge.hidden = affordable === 0; badge.textContent = affordable;
    let total = 0, cnt = 0;
    for (const u of availableUpgrades()) { if (total + u.cost > S.money) break; total += u.cost; cnt++; }
    const ba = $('#buy-all'); ba.hidden = upgButtons.length === 0; ba.disabled = cnt === 0;
    const label = cnt ? `Buy all affordable (${cnt}) · ${P(total)}` : 'Buy all affordable';
    if (ba.textContent !== label) ba.textContent = label;

    const gain = potentialSuki();
    $('#ev-spores').textContent = fmt(S.suki);
    $('#ev-bonus').textContent = `+${fmt(S.suki * SUKI_BONUS * 100)}%`;
    $('#ev-gain').textContent = fmt(gain);
    $('#ev-next').textContent = `Suki come from everything you've ever earned. Next suki at ${P(lifetimeFor(S.suki + gain + 1))} total (now ${P(S.lifetimeTotal)}).`;
    $('#sporulate').disabled = gain < 1;
    renderMoveHint(gain);
    const chip = $('#suki-chip'); chip.hidden = S.suki === 0; chip.textContent = `${fmt(S.suki)} suki`;
    $('#town-chip').textContent = `${S.ended ? '👑' : '📍'} ${town().name}`;
    renderGoal();
    const nextT = townAt(S.moves + 1);
    const townHtml = `<div><span class="muted">📍 Now</span> <b>${town().name}</b> · Brgy. ${brgy()}<br><small>${town().desc}</small></div>` +
      `<div><span class="muted">➜ Next</span> <b>${nextT.name}</b> · Brgy. ${brgy(S.moves + 1)}<br><small>${nextT.desc}</small></div>`;
    if ($('#ev-town').innerHTML !== townHtml) $('#ev-town').innerHTML = townHtml;

    const abtn = $('#ad-boost'); abtn.hidden = !PF.ads || adBoostOn() || C.nps <= 0;
    const bw = $('#buffs'); let bh = '';
    if (PASKO) bh += `<span class="buff pasko" title="Pasko season, 1 Dec – 6 Jan">🎄 Pasko +${PASKO_BONUS * 100}%</span>`;
    if (W.kind) bh += `<span class="buff weather">${worldLabel()} · ${Math.ceil((W.until - Date.now()) / 1000)}s</span>`;
    if (adBoostOn()) bh += `<span class="buff ad">📺 Ad boost ×${AD_BOOST_MULT} · ${fmtTime((S.adBoostUntil - Date.now()) / 1000)}</span>`;
    for (const b of [buffs.prod, buffs.click]) if (buffOn(b)) bh += `<span class="buff">${b.name} · ${Math.ceil((b.until - Date.now()) / 1000)}s</span>`;
    if (bw.innerHTML !== bh) bw.innerHTML = bh;

    if (force || $('#tab-listahan').classList.contains('active')) { renderListahan(); renderRegulars(); }
    const lb = $('#utang-badge'); lb.hidden = S.debts.length === 0; lb.textContent = S.debts.length;

    if (force || $('#tab-stats').classList.contains('active')) {
      const rows = [
        ['Earned in this town', P(S.runTotal)], ['Earned all time', P(S.lifetimeTotal)],
        ['Per second', P(npsNow())], ['Per click', P(clickValue())],
        ['Sales by hand', fmt(S.clicks)], ['Earned by hand', P(S.clickTotal)],
        ['Businesses owned', fmt(totalGens())], ['Upgrades bought', S.upgrades.length],
        ['Suki', fmt(S.suki)], ['Towns moved', S.moves], ['Balikbayan boxes opened', S.boxes],
        ['Utang given / paid / ran away', `${S.utangGiven} / ${S.utangRepaid} / ${S.utangRan}`], ['Haggles handled', S.tawadCount],
        ['Passengers who stopped to buy', fmt(S.passengers)],
        ...(PASKO || S.pamasko || S.simbang ? [['Pamasko given', S.pamasko], ['Simbang Gabi nights', `${S.simbang} / ${SIMBANG_NIGHTS}`]] : []),
        ['Income multiplier', '×' + fmt(C.global)], ['Time in this town', fmtTime(S.runTime)], ['Total play time', fmtTime(S.playTime)],
      ];
      $('#stats').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    }
  }

  function updateCounter() {
    $('#amount').textContent = P(Math.floor(S.money));
    $('#rate').textContent = `${P(npsNow())} / sec`;
  }

  // ---- tabs, buy amount, prestige button ----
  function switchTab(name) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
    if (name === 'stats') buildAchievements();
    updateUI(true);
  }
  document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  function syncBuyButtons() {
    document.querySelectorAll('#buy-amount button').forEach(b => b.classList.toggle('on', String(S.buyAmount) === b.dataset.n));
  }
  document.querySelectorAll('#buy-amount button').forEach(b => b.addEventListener('click', () => {
    S.buyAmount = b.dataset.n === 'max' ? 'max' : Number(b.dataset.n);
    syncBuyButtons(); updateUI(true);
  }));

  $('#buy-all').addEventListener('click', buyAllUpgrades);
  $('#sporulate').addEventListener('click', () => {
    const gain = potentialSuki();
    modal('Move to a new town?', `<p><b class="accent">${fmt(gain)} suki</b> will follow you (+${fmt(gain * SUKI_BONUS * 100)}% income). Your money, businesses and upgrades stay behind.</p>`,
      [{ label: 'Hindi pa' }, { label: 'Tara, lipat!', cls: 'go', fn: () => showAd('midgame', null, moveTown) }]);
  });

  // ---- modal & toast ----
  function modal(title, body, buttons) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = body;
    const acts = $('#modal-actions'); acts.innerHTML = '';
    for (const btn of buttons) {
      const b = el('button', btn.cls || '', btn.label);
      b.addEventListener('click', () => { if (btn.fn && btn.fn() === false) return; closeModal(); });
      acts.appendChild(b);
    }
    $('#modal-wrap').hidden = false;
  }
  function closeModal() { $('#modal-wrap').hidden = true; }
  $('#modal-wrap').addEventListener('click', e => { if (e.target.id === 'modal-wrap') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  function toast(html) {
    const t = el('div', 'toast', html);
    const wrap = $('#toasts');
    while (wrap.childElementCount >= 4) wrap.firstChild.remove();
    wrap.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 450); }, 4000);
  }

  // ---- save / load ----
  const encode = str => btoa(String.fromCharCode(...new TextEncoder().encode(str)));
  const decode = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.trim()), c => c.charCodeAt(0)));

  function save() {
    S.weather = W.kind ? { kind: W.kind, phase: W.phase, until: W.until, phaseStart: W.phaseStart || 0, flood: W.floodVis || 0 } : null;
    S.lastSave = Date.now();
    try {
      if (PF.cg) PF.cg.data.setItem(SAVE_KEY, JSON.stringify(S));  // CrazyGames: cloud save for logged-in players
      else localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    } catch (e) { /* storage blocked */ }
    $('#last-saved').textContent = 'Saved at ' + new Date(S.lastSave).toLocaleTimeString();
  }
  function load() {
    try {
      let raw = null;
      if (PF.cg) { try { raw = PF.cg.data.getItem(SAVE_KEY); } catch (e) { raw = null; } }
      if (raw == null) raw = localStorage.getItem(SAVE_KEY);  // older local save carries over
      if (raw) S = sanitize(JSON.parse(raw));
    } catch (e) { S = freshState(); }
  }
  function applySettingsUI() {
    $('#opt-pops').checked = S.settings.pops;
    $('#opt-viz').checked = S.settings.viz;
    $('#opt-ambient').checked = S.settings.ambient;
    $('#opt-volume').value = Math.round(S.settings.volume * 100);
    $('#mute').textContent = S.settings.muted ? '🔇' : '🔊';
    $('#mute').setAttribute('aria-label', S.settings.muted ? 'Unmute' : 'Mute');
    syncBuyButtons();
  }

  $('#opt-save').addEventListener('click', () => { save(); toast('<b>Saved.</b>'); });
  $('#opt-export').addEventListener('click', () => {
    save();
    const code = encode(JSON.stringify(S));
    modal('Export save', `<p class="muted">Copy this code somewhere safe.</p><textarea id="exp" readonly>${code}</textarea>`,
      [{ label: 'Copy', cls: 'go', fn: () => {
        $('#exp').select();
        (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).catch(() => document.execCommand('copy'));
        toast('<b>Copied.</b>');
      } }, { label: 'Close' }]);
  });
  $('#opt-import').addEventListener('click', () => {
    modal('Import save', `<p class="muted">Paste a save code. This replaces your current game.</p><textarea id="imp"></textarea>`,
      [{ label: 'Cancel' }, { label: 'Import', cls: 'go', fn: () => {
        try {
          S = sanitize(JSON.parse(decode($('#imp').value)));
          S.lastSave = Date.now();
          afterStateReplaced(); toast('<b>Save imported.</b>');
        } catch (e) { toast('<b>That code didn’t work.</b>'); return false; }
      } }]);
  });
  $('#opt-reset').addEventListener('click', () => {
    modal('Hard reset?', '<p>This deletes <b>everything</b>, including suki and achievements. It cannot be undone.</p>',
      [{ label: 'Cancel' }, { label: 'Delete everything', cls: 'danger', fn: () => {
        S = freshState(); afterStateReplaced(); toast('<b>A brand new tindahan.</b>');
      } }]);
  });
  $('#opt-pops').addEventListener('change', e => { S.settings.pops = e.target.checked; });
  $('#opt-viz').addEventListener('change', e => { S.settings.viz = e.target.checked; });
  $('#opt-ambient').addEventListener('change', e => { S.settings.ambient = e.target.checked; });
  $('#opt-volume').addEventListener('input', e => { S.settings.volume = Number(e.target.value) / 100; S.settings.muted = false; applyVolume(); applySettingsUI(); });
  $('#mute').addEventListener('click', () => { audioInit(); S.settings.muted = !S.settings.muted; applyVolume(); applySettingsUI(); });

  function afterStateReplaced() {
    buffs.prod = buffs.click = null;
    endEvent(); recalc(); upgKey = ''; sceneReset(); applySettingsUI(); buildAchievements(); save(); updateUI(true);
  }

  function checkAchievements() {
    const got = new Set(S.achievements);
    let changed = false;
    for (const a of ACH) if (!got.has(a.id) && a.req(S)) {
      S.achievements.push(a.id); changed = true;
      toast(`Achievement: <b>${a.name}</b><br><span class="muted small">${a.desc} · +1% income</span>`);
    }
    if (changed) { sfx.chime(); recalc(); if ($('#tab-stats').classList.contains('active')) buildAchievements(); }
  }

  // ================= clicking =================
  let hintGone = false;
  field.addEventListener('pointerdown', e => {
    if (e.target.closest('.golden, .event, #mute')) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const v = clickValue();
    earn(v); S.clicks++; S.clickTotal += v;
    const r = field.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (S.settings.pops) popText(x, y, '+' + P(v));
    for (let i = 0; i < 4; i++) coinBurst(x, y);
    sfx.coin(x / Math.max(1, SC.w) * 2 - 1);
    const a = $('#amount'); a.classList.add('bump'); setTimeout(() => a.classList.remove('bump'), 80);
    if (!hintGone && S.clicks >= 5) { hintGone = true; $('#hint').remove(); }
    updateCounter();
  });
  function popText(x, y, text) {
    const wrap = $('#pops');
    if (wrap.childElementCount > 30) wrap.firstChild.remove();
    const p = el('span', 'pop'); p.textContent = text;
    p.style.left = (x + (Math.random() - 0.5) * 20) + 'px'; p.style.top = y + 'px';
    p.addEventListener('animationend', () => p.remove());
    wrap.appendChild(p);
  }

  // ---- balikbayan box (random bonus) ----
  let nextBox = Date.now() + (40 + Math.random() * 60) * 1000;
  let boxEl = null;
  function spawnBox() {
    const r = field.getBoundingClientRect();
    const b = el('button', 'golden' + (PASKO ? ' pasko' : '')); b.setAttribute('aria-label', PASKO ? 'Pamasko box' : 'Balikbayan box');
    const blockers = ['#event', '#hud'].map(s => $(s)).filter(x => x && !x.hidden).map(x => x.getBoundingClientRect());
    let x = 0, y = 0;
    for (let tries = 0; tries < 30; tries++) {
      x = r.width * (0.12 + Math.random() * 0.76); y = r.height * (0.28 + Math.random() * 0.4);
      const px = r.left + x, py = r.top + y;
      if (!blockers.some(o => px > o.left - 40 && px < o.right + 40 && py > o.top - 35 && py < o.bottom + 35)) break;
    }
    b.style.left = x + 'px'; b.style.top = y + 'px';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); openBox(b, e); });
    b.addEventListener('animationend', e => { if (e.animationName === 'life') { b.remove(); boxEl = null; } });
    field.appendChild(b); boxEl = b;
  }
  function openBox(b, e) {
    b.remove(); boxEl = null; S.boxes++;
    sfx.fanfare();
    const r = field.getBoundingClientRect();
    for (let i = 0; i < 16; i++) coinBurst(e.clientX - r.left, e.clientY - r.top);
    const roll = Math.random();
    if (PASKO && roll >= 0.5 && roll < 0.7) {
      buffs.prod = { mult: 7, until: Date.now() + 30000, name: 'Noche Buena! ×7 income' };
      toast('<b>Noche Buena!</b> Everyone is shopping for the feast: income ×7 for 30 seconds');
    } else if (roll < 0.5) {
      const g = Math.max(npsNow() * 90, clickValue() * 40, 250);
      earn(g); toast(`<b>Pasalubong!</b> Tita sent ${P(g)}`);
    } else if (roll < 0.85) {
      buffs.prod = { mult: 5, until: Date.now() + 30000, name: 'Sweldo! ×5 income' };
      toast('<b>Sweldo!</b> Payday crowd: income ×5 for 30 seconds');
    } else {
      buffs.click = { mult: 15, until: Date.now() + 15000, name: 'Fiesta Rush ×15 clicks' };
      toast('<b>Fiesta Rush!</b> Selling by hand ×15 for 15 seconds');
    }
    updateUI(true);
  }

  // ================= utang & tawad events =================
  const NAMES = ['Mang Tonyo', 'Aling Bebang', 'Kuya Jun', 'Ate Weng', 'Mang Kanor', 'Aling Pacing', 'Kuya Boy', 'Ate Joy',
    'Mang Ramon', 'Tita Baby', 'Lola Cora', 'Junjun', 'Ate Lorna', 'Kuya Dodong', 'Aling Nena', 'Mang Berto'];
  // the promise decides when they (say they'll) pay: [text, min minutes, max minutes]
  const WHEN = [['bukas na bukas', 2, 4], ['sa Biyernes', 4, 8], ['pag sweldo', 6, 12], ['sa katapusan', 10, 15], ['pagdating ng padala', 3, 20]];
  const STALLS = ['Sa susunod na lang po!', 'Wala pa pong sweldo…', 'Bukas na lang daw.', 'Next week na lang po, promise!', 'Hindi pa dumarating ang padala…'];
  const minutes = (a, b) => (a + Math.random() * (b - a)) * 60000;
  const pick = a => a[(Math.random() * a.length) | 0];
  const pct = x => Math.round(Math.min(0.98, x) * 100) + '%';
  let ev = null;
  let nextEvent = Date.now() + 25000;
  let tawadStreak = 0;
  const CARD_SECONDS = 22;   // time to answer a customer card

  function maybeEvent(now) {
    if (ev || now < nextEvent || document.hidden || !$('#modal-wrap').hidden || W.kind) return;
    if (S.runTotal < 500 || totalGens() < 1) return;
    // A loan request is about 45s of income, but never more than 60% of the cash you have on hand,
    // so it still comes up for players who spend everything as soon as they can.
    const amt = Math.min(Math.max(200, C.nps * 45), S.money * 0.6);
    const canUtang = S.debts.length < 5 && amt >= 200;
    // roughly one request in three is utang (never two in a row); the rest are tawad
    if (PASKO && Math.random() < 0.3) { startCarolers(); return; }
    if (Math.random() < 0.25) { startRegular(); return; }
    if (canUtang && (tawadStreak >= 2 || (tawadStreak >= 1 && Math.random() < 0.25))) { tawadStreak = 0; startUtang(amt); }
    else { tawadStreak++; startTawad(); }
  }

  function showEvent(who, msg, sub, buttons) {
    const box = $('#event');
    $('#ev-who').textContent = who;
    $('#ev-msg').textContent = msg;
    $('#ev-sub').textContent = sub;
    const wrap = $('#ev-btns'); wrap.innerHTML = '';
    for (const b of buttons) {
      const btn = el('button', b.cls || '', b.label + (b.note ? `<small>${b.note}</small>` : ''));
      btn.addEventListener('click', () => { const reply = b.fn(); endEvent(reply); });
      wrap.appendChild(btn);
    }
    box.hidden = false;
    sfx.dingdong();
    const bar = $('#ev-timer i'); bar.style.transition = 'none'; bar.style.width = '100%';
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `width ${CARD_SECONDS}s linear`; bar.style.width = '0%'; }));
  }

  function endEvent(reply) {
    if (!ev) return;
    clearTimeout(ev.timer);
    if (ev.cust) { ev.cust.hold = false; ev.cust.t = 0; if (reply) ev.cust.said = reply; }
    ev = null;
    $('#event').hidden = true;
    nextEvent = Date.now() + (40 + Math.random() * 40) * 1000;
    updateUI(true);
  }

  function startUtang(amount) {
    const name = pick(NAMES), back = amount * (1 + C.interest);
    ev = { cust: spawnCustomer({ said: 'Pautang po?', hold: true, force: true }) };
    newWord('utang');
    const [when, wMin, wMax] = pick(WHEN);
    showEvent(name, `“Pautang muna po ng ${P(amount)}. Babayaran ko ${when}!”`,
      `Pays back ${P(back)} · ${pct(C.repay)} chance they pay on time`, [
        { label: 'Sige, ilista mo', cls: 'go', fn: () => {
          if (S.money < amount) { toast('<b>Kulang ang pera.</b> Not enough money for that utang.'); return 'Ay, sige po…'; }
          S.money -= amount; S.utangGiven++;
          S.debts.push({ name, amount, back, when, stalls: 0, due: Date.now() + minutes(wMin, wMax) });
          return 'Salamat po! 🙏';
        } },
        { label: 'Pasensya na', fn: () => 'Sige po…' },
      ]);
    ev.timer = setTimeout(() => endEvent('Sige po…'), CARD_SECONDS * 1000);
  }

  // Pasko: kids go caroling with tansan (bottle-cap) tambourines. Pamasko costs ~15s of income; the blessing is worth ~90s.
  function startCarolers() {
    const gift = Math.max(100, C.nps * 15);
    ev = { cust: spawnCustomer({ said: '🎶 Namamasko po!', hold: true, force: true, kid: true }) };
    spawnCustomer({ said: '🎵', force: true, kid: true }); spawnCustomer({ said: 'Pamasko po!', force: true, kid: true });
    sfx.carol(); newWord('pamasko');
    showEvent('Mga Namamasko', '“🎶 Namamasko po! Maligayang Pasko sa inyong tindahan!”',
      'Kids are caroling with tansan tambourines. Give them pamasko for a blessing.', [
        { label: 'Bigyan ng pamasko', note: `${P(gift)} · blessing: income ×3 for 45s`, cls: 'go', fn: () => {
          if (S.money < gift) { toast('<b>Kulang ang pera.</b> Not enough money for pamasko.'); return 'Sa susunod na lang po!'; }
          S.money -= gift; S.pamasko++;
          if (!buffOn(buffs.prod) || buffs.prod.mult <= 3) buffs.prod = { mult: 3, until: Date.now() + 45000, name: 'Pagpapala ×3 income' };
          sfx.fanfare(); toast('<b>Salamat po! Maligayang Pasko!</b> Blessing: income ×3 for 45 seconds');
          return 'Salamat po! 🎄';
        } },
        { label: 'Patawad po', fn: () => 'Thank you, thank you, ang babarat n\'yo!' },
      ]);
    ev.timer = setTimeout(() => endEvent('Sa susunod na lang po!'), CARD_SECONDS * 1000);
  }

  function startTawad() {
    const name = pick(NAMES), X = Math.max(250, C.nps * 30, clickValue() * 15);
    const pMid = 0.8 + C.haggle, pHard = 0.6 + C.haggle;
    ev = { cust: spawnCustomer({ said: 'Tawad naman po!', hold: true, force: true }) };
    newWord('tawad');
    const outcome = (chance, frac) => {
      S.tawadCount++;
      if (Math.random() < chance) { const g = X * frac; earn(g); toast(`<b>Benta!</b> ${name} paid ${P(g)}`); return 'Sige na nga!'; }
      toast(`<b>${name}</b> walked away. Sa iba na lang daw.`); return 'Ay, mahal! Sa iba na lang.';
    };
    showEvent(name, `“Pakyaw na po lahat ng ito, ${P(X)}… tawad naman po!”`, 'A bulk order. How much of a discount will you give?', [
      { label: 'Sige na nga', note: `−25% · sure sale · ${P(X * 0.75)}`, cls: 'go', fn: () => outcome(1, 0.75) },
      { label: 'Konting bawas lang', note: `−10% · ${pct(pMid)} chance · ${P(X * 0.9)}`, fn: () => outcome(pMid, 0.9) },
      { label: 'Wala nang tawad', note: `full price · ${pct(pHard)} chance · ${P(X)}`, fn: () => outcome(pHard, 1) },
    ]);
    ev.timer = setTimeout(() => endEvent('Ang tagal naman…'), CARD_SECONDS * 1000);
  }

  // ================= regulars: named customers you get to know =================
  // Serve a regular REG_HEARTS times and they become your suki: +1 suki (+5% income, forever).
  const REG_HEARTS = 5;
  const REGULARS = [
    { id: 'nena', name: 'Aling Nena', emoji: '👵🏽', order: 'Isang pandesal at kape po, iha!', bio: 'Buys breakfast every morning before going to the palengke.' },
    { id: 'tonyo', name: 'Mang Tonyo', emoji: '👨🏽‍🔧', order: 'Pabili ng tatlong itlog at isang sardinas.', bio: 'Tricycle driver. Eats lunch on his trike between trips.' },
    { id: 'cora', name: 'Lola Cora', emoji: '👵🏻', order: 'Apo, pabili ng Vicks at isang kendi.', bio: 'Always buys an extra candy for whichever kid is nearby.' },
    { id: 'jun', name: 'Kuya Jun', emoji: '🏀', order: 'Pa-load po, tsaka isang malamig na softdrinks!', bio: 'Plays basketball at the corner court every afternoon.' },
    { id: 'joy', name: 'Ate Joy', emoji: '🎧', order: 'Isang shampoo sachet at sabon po, Ate!', bio: 'Call-center agent. Comes home at sunrise.' },
    { id: 'junjun', name: 'Junjun', emoji: '👦🏽', order: 'Pabili po ng tsitsirya! Tig-piso po?', bio: 'Grade 2. Counts his coins very, very carefully.' },
  ];
  const hearts = h => '♥'.repeat(h) + '♡'.repeat(REG_HEARTS - h);
  function startRegular() {
    const r = pick(REGULARS), h = S.regs[r.id] || 0, pay = Math.max(150, C.nps * 20);
    ev = { cust: spawnCustomer({ said: r.order.split('!')[0].slice(0, 24) + '…', hold: true, force: true, kid: r.id === 'junjun' }) };
    newWord('suki');
    showEvent(`${r.emoji} ${r.name} · ${h >= REG_HEARTS ? 'Suki mo na ✓' : hearts(h)}`, `“${r.order}”`,
      h >= REG_HEARTS ? 'Your suki is back! Serve them for a bigger tip.' : `One of your regulars. Serve them ${REG_HEARTS - h} more time${REG_HEARTS - h > 1 ? 's' : ''} to make them your suki.`, [
        { label: 'Heto po!', note: `serve · +${P(h >= REG_HEARTS ? pay * 2 : pay)}`, cls: 'go', fn: () => {
          earn(h >= REG_HEARTS ? pay * 2 : pay); sfx.coins();
          if (h < REG_HEARTS) {
            S.regs[r.id] = h + 1;
            if (h + 1 === REG_HEARTS) { S.suki++; recalc(); sfx.fanfare(); toast(`<b>${r.name} is now your suki!</b> +1 suki: +${SUKI_BONUS * 100}% income, forever.`); }
          }
          return h + 1 >= REG_HEARTS ? 'Salamat, suki! 💛' : 'Salamat po!';
        } },
        { label: 'Ubos na po', note: 'sold out', fn: () => 'Ay, sige, bukas na lang.' },
      ]);
    ev.timer = setTimeout(() => endEvent('Babalik na lang ako.'), CARD_SECONDS * 1000);
    return true;
  }
  function renderRegulars() {
    $('#regulars').innerHTML = REGULARS.map(r => {
      const h = S.regs[r.id] || 0;
      return h ? `<div class="reg${h >= REG_HEARTS ? ' suki' : ''}"><span class="re">${r.emoji}</span><div><b>${r.name}</b> <span class="hearts">${h >= REG_HEARTS ? 'Suki ✓' : hearts(h)}</span><em>${r.bio}</em></div></div>`
        : `<div class="reg unknown"><span class="re">❔</span><div><b>Not met yet</b><em>Keep your store open: they'll drop by.</em></div></div>`;
    }).join('');
  }

  // ================= Tagalog glossary =================
  const WORDS = [
    ['sari-sari', 'all sorts; a sari-sari store is a small neighbourhood shop that sells a bit of everything'],
    ['tindahan', 'store, shop'], ['tindera', 'the woman who runs a store'], ['pabili po', '"May I buy, please?" What customers call out at a sari-sari store'],
    ['po', 'a word added to be polite, especially to older people'], ['salamat', 'thank you'], ['sige', 'okay, go ahead'],
    ['suki', 'a loyal, regular customer'], ['tingi', 'buying in small amounts, like one sachet or one cigarette-sized pack'], ['tig-piso', 'one peso each'],
    ['sukli', 'change (money you give back)'], ['utang', 'a debt; buying now and paying later'], ['listahan', 'the list where the store writes down who owes what'],
    ['tawad', 'haggling; asking for a discount'], ['pakyaw', 'buying everything in one go, in bulk'], ['ubos', 'sold out, all gone'],
    ['pautang', '"Can I borrow / buy on credit?"'], ['sweldo', 'salary, payday'], ['padala', 'money sent home by family working abroad'],
    ['balikbayan box', 'a big box of gifts sent home by Filipinos abroad'], ['barrio', 'a small village'], ['barangay', 'the smallest neighbourhood district'],
    ['bayan', 'town'], ['bagong bayan', 'new town'], ['lungsod', 'city'], ['bagyo', 'typhoon'], ['baha', 'flood'],
    ['brownout', 'a power cut (Filipino English)'], ['pandesal', 'small, soft bread rolls eaten for breakfast'], ['carinderia', 'a small eatery with cooked food on display'],
    ['palengke', 'the wet market'], ['jeepney', 'a colourful shared minibus, the classic Filipino ride'], ['tricycle', 'a motorbike with a sidecar, used as a taxi'],
    ['tsitsirya', 'snacks like chips'], ['diskarte', 'street smarts, resourcefulness'], ['sipag at tiyaga', 'hard work and patience'],
    ['bayanihan', 'the community helping each other'], ['pasko', 'Christmas'], ['pamasko', 'a small Christmas gift, often money for carolers'],
    ['namamasko po', 'what carolers say: "We\'re asking for a Christmas gift, please"'], ['simbang gabi', 'the nine dawn Masses before Christmas'],
    ['aling / mang', 'polite titles for an older woman / man'], ['ate / kuya', 'big sister / big brother, also used for any older young person'], ['lola', 'grandmother'],
    ['iha / apo', 'what older people call a young girl / a grandchild'],
  ];
  const WORD_BY_KEY = Object.fromEntries(WORDS.map(([w]) => [w, true]));
  // the first time a word comes up in an event, explain it once
  function newWord(w) {
    if (S.words.includes(w)) return;
    S.words.push(w);
    const m = WORDS.find(x => x[0] === w);
    if (m) setTimeout(() => toast(`📖 <b>${m[0]}</b>: ${m[1]}`), 900);
  }
  function showWords() {
    const list = WORDS.slice().sort((a, b) => a[0].localeCompare(b[0])).map(([w, m]) => `<dt>${w}</dt><dd>${m}</dd>`).join('');
    modal('📖 Tagalog words in the game', `<dl class="glossary">${list}</dl>`, [{ label: 'Salamat!', cls: 'go' }]);
  }
  $('#words-btn').addEventListener('click', showWords);

  function checkDebts(now) {
    for (let i = S.debts.length - 1; i >= 0; i--) {
      const d = S.debts[i];
      if (d.due > now) continue;
      S.debts.splice(i, 1);
      if (Math.random() < C.repay) {
        S.money += d.amount; earn(d.back - d.amount);   // your own money comes back; only the interest counts as earnings
        S.utangRepaid++; sfx.coins();
        toast(`<b>${d.name}</b> paid their utang: +${P(d.back)}`);
        spawnCustomer({ said: 'Bayad utang po!' });
      } else if (d.stalls < 2 && Math.random() < 0.6) {
        const line = pick(STALLS);
        S.debts.push({ ...d, stalls: d.stalls + 1, due: now + minutes(3, 8) });
        toast(`<b>${d.name}:</b> “${line}”`);
        spawnCustomer({ said: line });
      } else {
        S.utangRan++; sfx.sad();
        toast(`<b>${d.name}</b> nagtago! Never paid back ${P(d.amount)}.`);
      }
    }
  }

  function renderListahan() {
    const now = Date.now();
    $('#utang-list').innerHTML = S.debts.length
      ? S.debts.slice().sort((a, b) => a.due - b.due).map(d =>
          `<div class="debt"><b>${d.name}</b><span>owes ${P(d.back)}</span><em>${d.when ? `promised “${d.when}” · ` : ''}` +
          `${d.stalls ? `stalled ${d.stalls}× · ` : ''}due in ${fmtTime(Math.max(0, (d.due - now) / 1000))}</em></div>`).join('')
      : '<p class="muted">Walang utang. No one owes you anything right now.</p>';
    $('#utang-stats').textContent = `On-time chance ${pct(C.repay)} · pays back ×${1 + C.interest} · ` +
      `${S.utangRepaid} paid, ${S.utangRan} ran away`;
  }

  // ================= sound (all synthesized with Web Audio, no files) =================
  const AU = { ctx: null, master: null, noise: null, last: {}, crickets: null, rain: null };
  function audioInit() {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const a = AU.ctx = new AC();
    AU.master = a.createGain(); AU.master.connect(a.destination);
    applyVolume();
    const len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf;
    // crickets: a high tone chopped by two square LFOs (fast trill, slow chirp rhythm)
    const osc = a.createOscillator(); osc.frequency.value = 4400;
    const trill = a.createGain(), chirp = a.createGain(), out = a.createGain();
    trill.gain.value = 0.5; chirp.gain.value = 0.5; out.gain.value = 0;
    const lfo = (f, target) => { const l = a.createOscillator(); l.type = 'square'; l.frequency.value = f; const g = a.createGain(); g.gain.value = 0.5; l.connect(g); g.connect(target.gain); l.start(); };
    lfo(32, trill); lfo(2.2, chirp);
    osc.connect(trill); trill.connect(chirp); chirp.connect(out); out.connect(AU.master); osc.start();
    AU.crickets = out;
    // rain: looping filtered noise
    const rs = a.createBufferSource(); rs.buffer = buf; rs.loop = true;
    const rf = a.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 900;
    const rg = a.createGain(); rg.gain.value = 0;
    rs.connect(rf); rf.connect(rg); rg.connect(AU.master); rs.start();
    AU.rain = rg;
  }
  function applyVolume() { if (AU.master) AU.master.gain.value = (S.settings.muted || PF.sdkMute || PF.adActive) ? 0 : S.settings.volume; }
  function updateAmbient() {
    if (!AU.ctx) return;
    const t = AU.ctx.currentTime, amb = S.settings.ambient && !S.settings.muted;
    const night = nightAt((SC.t % 300) / 300);
    AU.crickets.gain.setTargetAtTime(amb ? night * 0.018 * (1 - W.rainVis) : 0, t, 0.5);
    AU.rain.gain.setTargetAtTime(amb ? W.rainVis * 0.22 : 0, t, 0.4);
  }
  const ok = (key, gap) => {
    if (!AU.ctx || S.settings.muted) return false;
    const n = performance.now();
    if (AU.last[key] && n - AU.last[key] < gap) return false;
    AU.last[key] = n; return true;
  };
  function out(node, pan) {
    if (pan && AU.ctx.createStereoPanner) { const p = AU.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(p); p.connect(AU.master); return p; }
    node.connect(AU.master); return null;
  }
  function tone(freq, dur, o = {}) {
    const a = AU.ctx, t = a.currentTime + (o.delay || 0);
    const osc = a.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    const g = a.createGain(); const vol = o.vol || 0.15;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let src = osc;
    if (o.lp) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); src = f; }
    src.connect(g); out(g, o.pan);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(dur, o = {}) {
    const a = AU.ctx, t = a.currentTime + (o.delay || 0);
    const src = a.createBufferSource(); src.buffer = AU.noise;
    const f = a.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.frequency.value = o.freq || 1000; f.Q.value = o.q || 1;
    const g = a.createGain(); const vol = o.vol || 0.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); out(g, o.pan);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  const sfx = {
    coin(pan = 0) { if (!ok('coin', 45)) return; const b = 1 + Math.random() * 0.08;
      tone(1568 * b, 0.08, { type: 'triangle', vol: 0.09, pan }); tone(2093 * b, 0.14, { type: 'triangle', vol: 0.07, delay: 0.05, pan }); },
    coins() { if (!ok('coins', 200)) return; for (let i = 0; i < 5; i++) tone(1800 + Math.random() * 900, 0.12, { type: 'triangle', vol: 0.06, delay: i * 0.07 }); },
    kaching() { if (!ok('kaching', 80)) return;
      noise(0.06, { freq: 2500, vol: 0.12 }); tone(2637, 0.4, { vol: 0.07, delay: 0.04 }); tone(3520, 0.5, { vol: 0.05, delay: 0.09 }); },
    horn(pan = 0) { if (!ok('horn', 1500)) return;
      for (const d of [0, 0.3]) { tone(392, 0.22, { type: 'sawtooth', vol: 0.05, lp: 1400, delay: d, pan, attack: 0.02 }); tone(494, 0.22, { type: 'sawtooth', vol: 0.04, lp: 1400, delay: d, pan, attack: 0.02 }); } },
    engine(fromPan, dir, dur) { if (!ok('engine' + dir + fromPan, 500)) return;
      const a = AU.ctx, t = a.currentTime;
      const osc = a.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 52 + Math.random() * 10;
      const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
      const putt = a.createGain(); putt.gain.value = 0.5;
      const l = a.createOscillator(); l.type = 'square'; l.frequency.value = 13; const lg = a.createGain(); lg.gain.value = 0.5; l.connect(lg); lg.connect(putt.gain);
      const env = a.createGain(); env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(0.07, t + 0.4); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(f); f.connect(putt); putt.connect(env);
      const p = out(env, fromPan || 0.001);
      if (p) p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, dir === 0 ? 0 : dir)), t + dur);
      osc.start(t); l.start(t); osc.stop(t + dur + 0.1); l.stop(t + dur + 0.1); },
    babble(pan = 0) { if (!ok('babble', 350)) return;
      const n = 2 + ((Math.random() * 2) | 0), base = 420 + Math.random() * 300;
      for (let i = 0; i < n; i++) tone(base * (0.85 + Math.random() * 0.4), 0.07, { type: 'triangle', vol: 0.035, delay: i * 0.08, pan }); },
    dingdong() { if (!ok('ding', 500)) return; tone(988, 0.6, { vol: 0.09 }); tone(784, 0.8, { vol: 0.09, delay: 0.35 }); },
    fanfare() { if (!ok('fan', 300)) return; [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.09, delay: i * 0.1 })); },
    chime() { if (!ok('chime', 400)) return; tone(1175, 0.25, { type: 'triangle', vol: 0.07 }); tone(1568, 0.4, { type: 'triangle', vol: 0.07, delay: 0.1 }); },
    sad() { if (!ok('sad', 500)) return; [392, 370, 330].forEach((f, i) => tone(f, i === 2 ? 0.6 : 0.25, { type: 'triangle', vol: 0.08, delay: i * 0.25 })); },
    powerDown() { if (!ok('pwr', 500)) return; tone(320, 0.9, { type: 'sawtooth', slide: 35, lp: 900, vol: 0.07 }); noise(0.15, { freq: 3000, vol: 0.1 }); },
    powerUp() { if (!ok('pwr', 500)) return; tone(40, 0.7, { type: 'sawtooth', slide: 300, lp: 900, vol: 0.06 }); tone(1200, 0.2, { vol: 0.05, delay: 0.6 }); },
    thunder(delay = 0) { if (!AU.ctx || S.settings.muted || !S.settings.ambient) return;
      noise(2.8, { filter: 'lowpass', freq: 160, vol: 0.6, delay, attack: 0.06 }); noise(0.5, { filter: 'lowpass', freq: 700, vol: 0.25, delay }); },
    train() { if (!ok('train', 5000) || !S.settings.ambient) return;
      noise(4, { filter: 'lowpass', freq: 260, vol: 0.1, attack: 1.2 });
      for (let i = 0; i < 10; i++) noise(0.05, { freq: 1800, vol: 0.03, delay: 0.6 + i * 0.32 }); },
    boom() { if (!ok('boom', 150)) return; noise(0.9, { filter: 'lowpass', freq: 500, vol: 0.25, attack: 0.01 });
      for (let i = 0; i < 6; i++) noise(0.04, { freq: 4000, vol: 0.05, delay: 0.25 + Math.random() * 0.5 }); },
    melody() { if (!ok('melody', 3000)) return;
      const notes = [[523, 0], [587, 0.22], [659, 0.44], [784, 0.66], [659, 0.88], [784, 1.1], [880, 1.32], [1047, 1.7]];
      for (const [f, d] of notes) { tone(f, d === 1.7 ? 0.9 : 0.28, { type: 'triangle', vol: 0.1, delay: d }); tone(f / 2, 0.28, { type: 'sine', vol: 0.05, delay: d }); } },
    // an original little Christmas tune: sleigh-bell sparkle over a bouncy melody, with tansan tambourine shakes
    carol() { if (!ok('carol', 4000)) return;
      const notes = [[659, 0], [784, 0.2], [880, 0.4], [784, 0.6], [659, 0.8], [587, 1.0], [659, 1.2], [523, 1.5]];
      for (const [f, d] of notes) { tone(f, d === 1.5 ? 0.7 : 0.22, { type: 'triangle', vol: 0.08, delay: d }); tone(f * 2, 0.5, { type: 'sine', vol: 0.025, delay: d }); }
      for (let i = 0; i < 8; i++) noise(0.07, { freq: 6500, vol: 0.05, delay: i * 0.2 + 0.1 }); },
    bell() { if (!ok('bell', 800)) return; for (const [f, d] of [[1319, 0], [1760, 0.18], [2637, 0.36]]) tone(f, 1.2, { type: 'sine', vol: 0.06, delay: d }); },
    birds() { if (!ok('birds', 4000) || !S.settings.ambient) return;
      const pan = Math.random() * 1.6 - 0.8, n = 2 + ((Math.random() * 3) | 0), f = 2800 + Math.random() * 1200;
      for (let i = 0; i < n; i++) tone(f, 0.07, { slide: f * 1.4, vol: 0.025, delay: i * 0.12, pan }); },
  };
  document.addEventListener('pointerdown', audioInit, { capture: true });
  document.addEventListener('keydown', audioInit, { capture: true });
  document.addEventListener('touchend', audioInit, { capture: true });   // iOS only unlocks audio on some gestures
  document.addEventListener('click', audioInit, { capture: true });

  // ================= towns =================
  const TOWNS = [
    { id: 'barrio', name: 'Barrio', desc: 'Quiet and friendly. Lots of tricycles, few jeepneys.', walkIn: 1, vehicle: 1.3, pax: 1, typhoon: 0.5, rush: 3, flood: 1 },
    { id: 'dagat', name: 'Bayang Dagat', desc: 'Seaside town: more typhoons and deeper floods, but post-storm rushes are ×4.', walkIn: 1, vehicle: 1, pax: 1, typhoon: 0.75, rush: 4, flood: 1.35 },
    { id: 'bundok', name: 'Bayan sa Bundok', desc: 'Mountain town: fewer walk-ins, but jeepneys come often and passengers spend ×1.5. Floods stay shallow.', walkIn: 1.5, vehicle: 0.6, pax: 1.5, typhoon: 0.5, rush: 3, flood: 0.35 },
    { id: 'lungsod', name: 'Lungsod', desc: 'City: more brownouts, but passengers spend ×2.', walkIn: 0.8, vehicle: 0.8, pax: 2, typhoon: 0.25, rush: 3, flood: 1.15 },
    { id: 'metro', name: 'Metro', desc: 'Non-stop crowds. Everything is busier.', walkIn: 0.6, vehicle: 0.6, pax: 2, typhoon: 0.5, rush: 3, flood: 1.2 },
  ];
  const BRGYS = ['San Roque', 'Maligaya', 'Sto. Niño', 'Bagong Silang', 'San Isidro', 'Masagana', 'Poblacion', 'San Jose', 'Malinis', 'Bagumbayan'];
  const townAt = m => TOWNS[Math.min(m, TOWNS.length - 1)];
  const town = () => townAt(S.moves);
  const brgy = (m = S.moves) => BRGYS[m % BRGYS.length];

  function showLipat() {
    const o = $('#lipat');
    o.hidden = false; o.classList.remove('run'); void o.offsetWidth; o.classList.add('run');
    $('#lipat .l1').textContent = 'Lipat-bahay…';
    $('#lipat .l2').textContent = 'Packing up the tindahan';
    setTimeout(() => {
      $('#lipat .l1').textContent = `Welcome to ${town().name}!`;
      $('#lipat .l2').textContent = `Brgy. ${brgy()} · ${town().desc}`;
    }, 1300);
    setTimeout(() => { o.hidden = true; }, 4200);
  }

  // ================= "good time to move?" hint =================
  // Rule (tested in tools/sim.js): move once the new suki would at least double what you have (and at least 3).
  const FIRST_MOVE_SUKI = 3;
  function renderMoveHint(gain) {
    const rec = Math.max(FIRST_MOVE_SUKI, S.suki);
    const good = gain >= rec;
    const pctNow = fmt(S.suki * SUKI_BONUS * 100), pctAfter = fmt((S.suki + gain) * SUKI_BONUS * 100);
    let html, cls;
    if (gain < 1) {
      cls = 'wait';
      html = `<b>Not yet.</b> Your first suki come at ${P(lifetimeFor(S.suki + 1))} earned in total.`;
    } else if (!good) {
      cls = 'wait';
      html = `<b>Not worth it yet.</b> +${fmt(gain)} suki would take your bonus from +${pctNow}% to +${pctAfter}%. ` +
        `Best to wait for <b>${fmt(rec)} suki</b>${S.suki ? ' (doubling your bonus)' : ''}, at about ${P(lifetimeFor(S.suki + rec))} total.`;
    } else {
      cls = 'go';
      html = `<b>✅ Good time to move!</b> +${fmt(gain)} suki takes your bonus from +${pctNow}% to +${pctAfter}%. Your next town will grow much faster.`;
    }
    if (S.moves >= TOWNS.length - 1 && !S.ended)
      html += `<br><small>Moving resets your progress toward the ending, but the extra suki get you there faster.</small>`;
    const box = $('#move-hint');
    if (box.dataset.html !== html) { box.dataset.html = html; box.innerHTML = html; box.className = 'move-hint ' + cls; }
    $('#move-badge').hidden = !good;
  }

  // ================= the ending: Pambansang Tindahan =================
  const ENDING_GOAL = 3e15;   // ₱3 Qa in Metro; tuned with tools/sim.js
  const FINAL_TOWN = TOWNS.length - 1;
  const TOWN_ICON = { barrio: '🌾', dagat: '🌊', bundok: '⛰️', lungsod: '🏙️', metro: '🌃' };

  function renderGoal() {
    const box = $('#goal');
    let html;
    if (S.ended) {
      html = `<b>👑 Pambansang Tindahan!</b><p class="muted small">You finished the journey. Keep growing as long as you like.</p>
        <button id="replay-ending" class="ghost">Watch the ending again</button>`;
    } else if (S.moves < FINAL_TOWN) {
      const dots = TOWNS.map((t, i) => `<span class="${i < S.moves ? 'done' : i === S.moves ? 'here' : ''}" title="${t.name}">${TOWN_ICON[t.id]}</span>`).join('<i></i>');
      html = `<b>Your journey</b><div class="journey">${dots}</div>
        <p class="muted small">Reach <b>Metro</b> (town ${S.moves + 1} of ${TOWNS.length} now), then earn ${P(ENDING_GOAL)} there to become the <b>Pambansang Tindahan</b>.</p>`;
    } else {
      const pctDone = Math.min(100, S.runTotal / ENDING_GOAL * 100);
      html = `<b>Final goal: Pambansang Tindahan</b><div class="goalbar"><i style="width:${pctDone.toFixed(2)}%"></i></div>
        <p class="muted small">${P(S.runTotal)} of ${P(ENDING_GOAL)} earned in Metro (${pctDone < 10 ? pctDone.toFixed(1) : Math.floor(pctDone)}%).</p>`;
    }
    if (box.dataset.html !== html) {
      box.dataset.html = html; box.innerHTML = html;
      const rb = $('#replay-ending'); if (rb) rb.addEventListener('click', showEnding);
    }
    const hb = $('#hud-goal');
    const showBar = !S.ended && S.moves >= FINAL_TOWN;
    hb.hidden = !showBar;
    if (showBar) hb.firstElementChild.style.width = Math.min(100, S.runTotal / ENDING_GOAL * 100) + '%';
  }

  function checkEnding() {
    if (S.ended || S.moves < FINAL_TOWN || S.runTotal < ENDING_GOAL) return;
    S.ended = true; save();
    SC.fireworksUntil = performance.now() + 12000;
    sfx.melody();
    toast('<b>Pambansang Tindahan!</b> 🎉');
    cgCall('happytime');
    setTimeout(showEnding, 3500);
    updateUI(true);
  }

  function showEnding() {
    const t = TOWNS.map(x => `<div class="town-step"><span>${TOWN_ICON[x.id]}</span>${x.name}</div>`).join('<div class="arrow">→</div>');
    const stats = [
      ['Earned in total', P(S.lifetimeTotal)], ['Suki who followed you', fmt(S.suki)],
      ['Towns', `${S.moves + 1}`], ['Utang paid back', `${S.utangRepaid} (${S.utangRan} nagtago)`],
      ['Typhoons weathered', S.typhoons], ['Brownouts survived', S.brownouts],
      ['Passengers who stopped by', fmt(S.passengers)], ['Balikbayan boxes', S.boxes],
      ['Sales by hand', fmt(S.clicks)], ['Time played', fmtTime(S.playTime)],
    ].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    const slides = [
      `<div class="big-emoji">🍬</div><h2>Mula sa isang garapon ng kendi…</h2><p>It started with one candy jar on a wooden counter.</p>`,
      `<h2>Isang mahabang paglalakbay</h2><div class="town-steps">${t}</div><p>From the barrio to the big city, your suki followed you every step.</p>`,
      `<h2>Ang iyong kwento</h2><dl class="end-stats">${stats}</dl>`,
      `<div class="flags">${'<i></i>'.repeat(14)}</div><p class="small-cap">…hanggang sa</p><h1>PAMBANSANG TINDAHAN</h1>
       <p>The nation's favorite sari-sari store.</p><p class="thanks">Salamat sa pagtangkilik! · Thank you for playing.</p>`,
    ];
    const o = $('#ending'); let i = 0;
    const show = () => {
      $('#end-slide').innerHTML = slides[i];
      $('#end-slide').classList.remove('in'); void $('#end-slide').offsetWidth; $('#end-slide').classList.add('in');
      $('#end-next').textContent = i === slides.length - 1 ? 'Keep playing' : 'Next ›';
      $('#end-dots').innerHTML = slides.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
    };
    const next = () => { if (i < slides.length - 1) { i++; show(); } else close(); };
    const close = () => { o.hidden = true; o.onclick = null; cgCall('gameplayStart'); };
    cgCall('gameplayStop');
    o.hidden = false; show();
    o.onclick = e => { if (e.target.id === 'end-skip') close(); else next(); };
  }

  // fireworks over the street when the game is won
  function stepFireworks(dt) {
    SC.fw = SC.fw || [];
    if ((SC.fireworksUntil || 0) > performance.now() && Math.random() < dt * 2.6) {
      const x = SC.w * (0.1 + Math.random() * 0.8), y = SC.h * (0.12 + Math.random() * 0.3);
      const col = pick(['#ff5a4a', '#ffd34a', '#4ab0ff', '#7dff8a', '#ff8ad8', '#ffffff']);
      for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU, v = 70 + Math.random() * 90; SC.fw.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, col }); }
      sfx.boom();
    }
    for (let i = SC.fw.length - 1; i >= 0; i--) {
      const p = SC.fw[i]; p.t += dt; p.vy += 60 * dt; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t > 1.6) SC.fw.splice(i, 1);
    }
  }
  function renderFireworks() {
    if (!SC.fw || !SC.fw.length) return;
    for (const p of SC.fw) { ctx.globalAlpha = Math.max(0, 1 - p.t / 1.6); ctx.fillStyle = p.col; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
    ctx.globalAlpha = 1;
  }

  // ================= weather & brownouts =================
  const W = { kind: null, phase: '', until: 0, flash: 0, boVis: 0, stormVis: 0, rainVis: 0, drops: [] };
  let nextWorld = Date.now() + (150 + Math.random() * 90) * 1000;
  const STORM_PHRASES = ['Sardinas po, sampu!', 'Noodles, isang kahon!', 'Kandila po!', 'Tubig po, lahat!', 'Bigas po, isang sako', 'Baterya po!'];
  const BROWNOUT_PHRASES = ['Kandila po!', 'Posporo po', 'May yelo pa?', 'Pa-charge po?', 'Ang dilim!'];
  const AFTER_PHRASES = ['Buti bukas kayo!', 'Pandesal po, sampu', 'Ang lakas ng bagyo…', 'Load po, pang-text kay Nanay'];
  const PASKO_PHRASES = ['Keso de bola po!', 'Hamon po, isa!', 'Pang-Noche Buena po', 'Puto bumbong po?', 'Bibingka po!',
    'Fruit cocktail po, dalawa', 'Pambalot ng regalo po', 'Maligayang Pasko po!', 'Pamasko po, Ate!', 'Pang-Exchange gift po'];
  function phrasePool() {
    if (W.kind === 'brownout') return BROWNOUT_PHRASES;
    if (W.kind === 'typhoon') return W.phase === 'after' ? AFTER_PHRASES : STORM_PHRASES;
    return PASKO && Math.random() < 0.45 ? PASKO_PHRASES : PHRASES;
  }
  function worldMult() {
    if (W.kind === 'brownout') return C.genset ? 1 : 0.5;
    if (W.kind === 'typhoon') return W.phase === 'signal' ? 2 : W.phase === 'storm' ? (C.trapal ? 0.75 : 0.25) : town().rush;
    return 1;
  }
  const worldClick = () => (W.kind === 'brownout' ? 3 : 1);
  function worldLabel() {
    if (W.kind === 'brownout') return C.genset ? 'Brownout · generator on' : 'Brownout · income ×0.5 · clicks ×3';
    if (W.phase === 'signal') return 'Storm signal · panic buying ×2';
    if (W.phase === 'storm') return `Bagyo! · income ×${C.trapal ? 0.75 : 0.25}`;
    return `After the storm · rush ×${town().rush}`;
  }
  // pick up a brownout or typhoon that was in progress when the page was closed or reloaded
  function restoreWeather() {
    const wr = S.weather;
    if (!wr || wr.until <= Date.now()) return;
    Object.assign(W, { kind: wr.kind, phase: wr.phase, until: wr.until, phaseStart: wr.phaseStart, floodToast: true });
    W.stormVis = wr.phase === 'storm' ? 1 : wr.phase === 'signal' ? 0.35 : 0;
    W.rainVis = wr.phase === 'storm' ? 1 : wr.phase === 'signal' ? 0.3 : 0;
    W.floodVis = wr.flood;
    W.boVis = wr.kind === 'brownout' ? 1 : 0;
  }
  function worldTick(now) {
    if (W.kind) { if (now >= W.until) advanceWorld(now); return; }
    if (now < nextWorld || document.hidden || S.runTotal < 1e4 || ev) return;
    if (Math.random() < town().typhoon) startTyphoon(now); else startBrownout(now);
  }
  function startBrownout(now) {
    W.kind = 'brownout'; W.phase = 'out'; W.until = now + 45000; newWord('brownout');
    sfx.powerDown();
    toast(C.genset ? '<b>Brownout!</b> Buti na lang may generator ka.' : '<b>Brownout!</b> Nawalan ng kuryente. Income ×0.5, but candles sell by hand ×3.');
    updateUI(true);
  }
  function startTyphoon(now) {
    W.kind = 'typhoon'; W.phase = 'signal'; W.until = now + 20000; W.phaseStart = now; W.floodToast = false; newWord('bagyo');
    toast('<b>Storm Signal No. 2!</b> Everyone is stocking up. Income ×2.');
    updateUI(true);
  }
  function advanceWorld(now) {
    if (W.kind === 'typhoon' && W.phase === 'signal') {
      W.phase = 'storm'; W.until = now + 40000; W.phaseStart = now;
      for (const c of SC.cust) if (!c.hold) { c.state = 'leave'; c.v = 90; }
      toast(`<b>Bagyo!</b> The streets are empty. Income ×${C.trapal ? 0.75 : 0.25}.`);
      sfx.thunder();
    } else if (W.kind === 'typhoon' && W.phase === 'storm') {
      W.phase = 'after'; W.until = now + 30000; W.phaseStart = now;
      toast(`<b>The storm has passed.</b> Everyone needs supplies. Income ×${town().rush}!`);
    } else {
      if (W.kind === 'brownout') { sfx.powerUp(); toast('<b>Nagkakuryente na!</b> The power is back.'); S.brownouts++; }
      if (W.kind === 'typhoon') S.typhoons++;   // counted once it's over: "weathered"
      W.kind = null; W.phase = '';
      nextWorld = now + (240 + Math.random() * 240) * 1000;
    }
    updateUI(true);
  }
  function stepWeather(dt) {
    const ease = (v, target, rate) => v + (target - v) * Math.min(1, dt * rate);
    const storm = W.kind === 'typhoon' ? (W.phase === 'storm' ? 1 : W.phase === 'signal' ? 0.35 : 0) : 0;
    // rise quickly, then clear slowly and linearly so the storm visibly winds down
    const toward = (v, target, up, down) => (target > v ? v + (target - v) * Math.min(1, dt * up) : Math.max(target, v - dt * down));
    W.stormVis = toward(W.stormVis, storm, 0.8, 1 / 14);
    W.rainVis = toward(W.rainVis, W.kind === 'typhoon' ? (W.phase === 'storm' ? 1 : W.phase === 'signal' ? 0.3 : 0) : 0, 0.7, 1 / 10);
    const floodOn = W.kind === 'typhoon' && W.phase === 'storm';
    W.floodVis = toward(W.floodVis || 0, floodOn ? 1 : 0, 0.12, 1 / 35);
    if (floodOn && W.floodVis > 0.5 && !W.floodToast && town().flood > 0.5) { W.floodToast = true; toast('<b>Baha!</b> The street is flooded.'); }
    W.boVis = ease(W.boVis, W.kind === 'brownout' ? 1 : 0, 3);
    W.flash = Math.max(0, W.flash - dt * 2.5);
    if (W.phase === 'storm' && Math.random() < dt * 0.18) { W.flash = 1; sfx.thunder(0.3 + Math.random() * 0.8); }
    if (W.rainVis > 0.02) {
      while (W.drops.length < 220) W.drops.push({ x: Math.random() * (SC.w + 200), y: Math.random() * SC.h, v: 650 + Math.random() * 350 });
      for (const d of W.drops) { d.y += d.v * dt; d.x -= d.v * 0.35 * dt; if (d.y > SC.h) { d.y = -20; d.x = Math.random() * (SC.w + 200); } }
    }
    if (nightAt((SC.t % 300) / 300) < 0.2 && !W.kind && Math.random() < dt * 0.06) sfx.birds();
  }
  function renderWeather() {
    const { w, h, k, gy } = SC;
    if (W.boVis > 0.01) {
      ctx.fillStyle = `rgba(8,10,30,${0.6 * W.boVis})`; ctx.fillRect(0, 0, w, h);
      const sx = w / 2, sy = gy - 125 * k;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const r = (C.genset ? 170 : 90 + Math.sin(SC.t * 9) * 6 + Math.sin(SC.t * 23) * 3) * k;
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, r);
      const col = C.genset ? '255,235,170' : '255,170,80';
      g.addColorStop(0, `rgba(${col},${0.55 * W.boVis})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
      ctx.restore();
      if (!C.genset) { // the candle on the counter
        ctx.fillStyle = '#f4efe0'; ctx.fillRect(sx - 3 * k, gy - 92 * k, 6 * k, 18 * k);
        ctx.fillStyle = `rgba(255,${190 + Math.sin(SC.t * 15) * 30},90,${W.boVis})`;
        ctx.beginPath(); ctx.ellipse(sx, gy - 97 * k, 3 * k, 6 * k, 0, 0, TAU); ctx.fill();
      } else { // the generator, rumbling beside the store
        const jx = Math.sin(SC.t * 60) * 0.8 * k;
        ctx.fillStyle = '#c23b22'; ctx.fillRect(w / 2 + 160 * k + jx, gy - 30 * k, 40 * k, 30 * k);
        ctx.fillStyle = '#333'; ctx.fillRect(w / 2 + 166 * k + jx, gy - 24 * k, 28 * k, 12 * k);
      }
    }
    if (W.stormVis > 0.01) { ctx.fillStyle = `rgba(30,40,55,${W.stormVis * 0.35})`; ctx.fillRect(0, 0, w, h); }
    if (W.rainVis > 0.02) {
      ctx.strokeStyle = `rgba(200,220,240,${0.55 * W.rainVis})`; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < W.drops.length * Math.min(1, W.rainVis * 1.5); i++) { const d = W.drops[i]; ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 6, d.y - 17); }
      ctx.stroke();
    }
    if (W.flash > 0.01) { ctx.fillStyle = `rgba(255,255,255,${W.flash * 0.55})`; ctx.fillRect(0, 0, w, h); }
  }

  // ================= the street scene =================
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const SC = { w: 0, h: 0, k: 1, gy: 0, t: 0, cust: [], cars: [], coins: [], nextCust: 0, nextJeep: 4, nextTrike: 6 };
  const STARS = Array.from({ length: 50 }, () => ({ x: Math.random(), y: Math.random() * 0.55, r: Math.random() * 1.2 + 0.4 }));
  const CLOUDS = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: 0.12 + Math.random() * 0.25, s: 0.6 + Math.random() * 0.7, v: 0.004 + Math.random() * 0.006 }));
  const SHIRTS = ['#d23f2a', '#1f5fa8', '#f2b632', '#3f8f4f', '#e07aa0', '#7a5cc7', '#ffffff', '#f08a3c'];
  const SKIN = ['#8d5a3b', '#a8704a', '#c08a5e', '#7a4a2e', '#b57c52'];
  const PHRASES = ['Pabili po!', 'Pa-load po!', 'Isang yelo po', 'Ice candy po!', 'Pandesal po', 'Tig-piso po?', 'Sukli po',
    'Pautang muna…', 'Softdrinks po', 'Kape po, isa', 'Shampoo sachet', 'Itlog, dalawa', 'Suka at toyo', 'Mais po'];
  const SACHET = ['#d23f2a', '#f2b632', '#1f5fa8', '#3f8f4f', '#f08a3c', '#e07aa0', '#ffffff'];
  const SHELF = Array.from({ length: 22 }, () => SACHET[(Math.random() * SACHET.length) | 0]);

  function resize() {
    const r = field.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    SC.w = Math.max(1, Math.floor(r.width)); SC.h = Math.max(1, Math.floor(r.height));
    cv.width = SC.w * dpr; cv.height = SC.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    SC.k = Math.min(1.3, SC.w / 820, SC.h / 600);
    SC.gy = SC.h * 0.8;
  }
  function sceneReset() { SC.cust = []; SC.cars = []; SC.coins = []; }
  const laneY = dir => { const top = 22, hgt = (SC.h - SC.gy) / SC.k - top; return top + hgt * (dir > 0 ? 0.9 : 0.5); };

  // colours
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
  const SKY = [ // phase, top, bottom
    [0.00, '#5bb8e8', '#bfe8f5'], [0.50, '#5bb8e8', '#bfe8f5'], [0.60, '#e9795a', '#f9d48b'],
    [0.68, '#1a2246', '#4a3a6a'], [0.90, '#1a2246', '#4a3a6a'], [0.96, '#f2a37a', '#fbe0a8'], [1.00, '#5bb8e8', '#bfe8f5'],
  ];
  function skyAt(p) {
    for (let i = 0; i < SKY.length - 1; i++) {
      const [p0, t0, b0] = SKY[i], [p1, t1, b1] = SKY[i + 1];
      if (p >= p0 && p <= p1) { const t = (p - p0) / (p1 - p0 || 1); return [mix(t0, t1, t), mix(b0, b1, t)]; }
    }
    return [SKY[0][1], SKY[0][2]];
  }
  function nightAt(p) {
    if (p < 0.55 || p > 0.97) return 0;
    if (p < 0.66) return (p - 0.55) / 0.11;
    if (p < 0.9) return 1;
    return 1 - (p - 0.9) / 0.07;
  }

  function spawnCustomer(o = {}) {
    if (SC.cust.length >= (o.force ? 20 : 10)) return null;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const edge = SC.w / 2 / SC.k + 40;
    const c = { x: -dir * edge, y: 12, dir, stop: -60 + Math.random() * 120, state: 'walk', t: 0, step: Math.random() * TAU,
      shirt: pick(SHIRTS), skin: pick(SKIN), kid: o.kid != null ? o.kid : !o.hold && Math.random() < 0.3,
      umb: pick(UMBRELLAS), said: o.said || pick(phrasePool()), hold: !!o.hold, v: o.hold ? 70 : 38 + Math.random() * 20 };
    SC.cust.push(c);
    return c;
  }
  // a passenger steps off a vehicle, crosses to the sidewalk and buys
  function unloadPassenger(car) {
    let off = car.type === 'jeep' ? 82 : 0;
    if (car.backride) { car.backride = false; off = 28; }
    const x = car.x - car.dir * off;
    const stop = -70 + Math.random() * 140;
    SC.cust.push({ x, y: laneY(car.dir) - 4, dir: stop >= x ? 1 : -1, stop, state: 'cross', t: 0, step: 0,
      shirt: pick(SHIRTS), skin: pick(SKIN), kid: Math.random() < 0.2, pax: true,
      umb: pick(UMBRELLAS), said: pick(phrasePool()), hold: false, v: 46 + Math.random() * 16 });
  }
  function spawnCar(type) {
    if (W.kind === 'typhoon' && W.phase === 'storm') return false;
    const busy = d => SC.cars.some(c => c.dir === d);
    const dirs = [1, -1].filter(d => !busy(d));
    if (!dirs.length) return false;
    const dir = pick(dirs), jeep = type === 'jeep';
    const stops = Math.random() < (jeep ? 0.65 : 0.55);
    SC.cars.push({ type, dir, x: -dir * (SC.w / 2 / SC.k + 120), max: jeep ? 150 : 115, spd: jeep ? 150 : 115,
      state: 'drive', stopX: stops ? -50 + Math.random() * 100 : null, wait: 0,
      toUnload: stops ? (jeep ? 2 + ((Math.random() * 4) | 0) : 1 + ((Math.random() * 3) | 0)) : 0, unloaded: 0,
      color: pick(SHIRTS.slice(0, 6)) });
    if (jeep) sfx.horn(-dir * 0.8); else sfx.engine(-dir, 0, 2.6);
    if (!jeep) Object.assign(SC.cars[SC.cars.length - 1], {
      shape: pick(['round', 'box', 'long']), label: pick(TRIKE_NAMES), num: 1 + ((Math.random() * 98) | 0),
      deco: pick(['fringe', 'flap', 'none']), backride: Math.random() < 0.4,
      color: pick(['#1f5fa8', '#d23f2a', '#f2b632', '#3f8f4f', '#7a5cc7', '#e07aa0', '#f4f1ea']),
      riderShirt: pick(SHIRTS), riderSkin: pick(SKIN),
    });
    return true;
  }
  const TRIKE_NAMES = ['SAN ROQUE TODA', 'MALIGAYA TODA', 'STO. NIÑO TODA', 'RIZAL ST. TODA', 'BAGONG SILANG TODA',
    'GOD BLESS OUR TRIP', 'JUNJUN & BEBANG', 'MABUHAY', 'LOLA CORA', 'PAPA JOE', 'IN GOD WE TRUST', 'BRGY. MALIGAYA'];
  function coinBurst(x, y) {
    if (SC.coins.length > 120) SC.coins.shift();
    SC.coins.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -120 - Math.random() * 160, t: 0, r: 4 + Math.random() * 2 });
  }

  function stepScene(dt) {
    SC.t += dt;
    const nps = npsNow();
    SC.nextCust -= dt;
    if (SC.nextCust <= 0) {
      const storm = W.kind === 'typhoon' && W.phase === 'storm';
      if (!storm || Math.random() < 0.35) spawnCustomer();
      const rush = W.kind === 'typhoon' ? (W.phase === 'after' ? 0.35 : W.phase === 'signal' ? 0.5 : 1) : 1;
      SC.nextCust = Math.max(0.5, Math.min(5, 5 / (1 + Math.log10(1 + nps)))) * rush * town().walkIn;
    }
    stepWeather(dt);
    for (let i = SC.cust.length - 1; i >= 0; i--) {
      const c = SC.cust[i];
      c.t += dt;
      if (c.state === 'cross') {
        c.y -= c.v * dt; c.step += dt * 9;
        if (c.y <= 12) { c.y = 12; c.state = 'walk'; c.dir = c.stop >= c.x ? 1 : -1; }
      } else if (c.state === 'walk') {
        c.x += c.dir * c.v * dt; c.step += dt * 9;
        if ((c.dir > 0 && c.x >= c.stop) || (c.dir < 0 && c.x <= c.stop)) {
          c.state = 'buy'; c.t = 0;
          sfx.babble(c.x / (SC.w / 2 / SC.k));
          if (c.pax) {
            sfx.coin(c.x / (SC.w / 2 / SC.k));
            const g = Math.max(npsNow() * 2, clickValue()) * town().pax;
            earn(g); S.passengers++;
            if (S.settings.pops) popText(SC.w / 2 + c.x * SC.k, SC.gy - 60 * SC.k, '+' + P(g));
          }
        }
      } else if (c.state === 'buy') {
        if (!c.hold && c.t > 1.8) { c.state = 'leave'; c.t = 0; }
      } else {
        c.x += c.dir * c.v * dt; c.step += dt * 9;
        if (Math.abs(c.x) > SC.w / 2 / SC.k + 60) SC.cust.splice(i, 1);
      }
    }
    if (S.gens.jeep > 0) {
      SC.nextJeep -= dt;
      if (SC.nextJeep <= 0) SC.nextJeep = spawnCar('jeep') ? Math.max(4, 16 / (1 + Math.log2(1 + S.gens.jeep))) * (0.6 + Math.random() * 0.8) * town().vehicle : 1;
    }
    SC.nextTrike -= dt;
    if (SC.nextTrike <= 0) SC.nextTrike = spawnCar('trike') ? (10 + Math.random() * 15) * town().vehicle : 1;
    stepTownLife(dt);
    for (let i = SC.cars.length - 1; i >= 0; i--) {
      const v = SC.cars[i];
      if (v.state === 'drive' && v.stopX != null) {
        const dist = (v.stopX - v.x) * v.dir;
        if (dist <= 0) { v.state = 'stop'; v.spd = 0; v.wait = 0; }
        else v.spd = Math.min(v.max, 20 + dist * 1.5);
      } else if (v.state === 'stop') {
        v.wait += dt;
        if (v.toUnload > 0 && v.wait > 0.6 + v.unloaded * 0.45) { unloadPassenger(v); v.toUnload--; v.unloaded++; }
        if (v.toUnload === 0 && v.wait > 1.4 + v.unloaded * 0.45) {
          v.state = 'go';
          const pan = Math.max(-1, Math.min(1, v.x / (SC.w / 2 / SC.k)));
          if (v.type === 'jeep') sfx.horn(pan); else sfx.engine(pan, v.dir, 2.4);
        }
      } else v.spd = Math.min(v.max, v.spd + 90 * dt);
      v.x += v.dir * v.spd * dt;
      if (Math.abs(v.x) > SC.w / 2 / SC.k + 140) SC.cars.splice(i, 1);
    }
    for (let i = SC.coins.length - 1; i >= 0; i--) {
      const c = SC.coins[i]; c.t += dt; c.vy += 600 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.t > 1.2) SC.coins.splice(i, 1);
    }
    for (const cl of CLOUDS) { cl.x += cl.v * dt; if (cl.x > 1.2) cl.x = -0.2; }
  }

  // --- drawing helpers (local coords: origin at street level, centre; y up is negative) ---
  function rect(x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
  function text(str, x, y, size, color, weight = 800) {
    ctx.fillStyle = color; ctx.font = `${weight} ${size}px "Avenir Next", "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
  }
  function windows(x, y, w, h, cols, rows, night, lit) {
    const gw = w / cols, gh = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const on = night > 0.3 && ((i * 7 + j * 3) % 5 !== 0);
      rect(x + i * gw + gw * 0.2, y + j * gh + gh * 0.2, gw * 0.6, gh * 0.6, on ? lit : mix('#cfe8f3', '#2e3550', night));
    }
  }
  function awning(x, y, w, a, b) {
    const n = Math.max(4, Math.round(w / 16)), sw = w / n;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? b : a;
      ctx.beginPath(); ctx.moveTo(x + i * sw, y); ctx.lineTo(x + (i + 1) * sw, y);
      ctx.lineTo(x + (i + 1) * sw, y + 16); ctx.arc(x + (i + 0.5) * sw, y + 16, sw / 2, 0, Math.PI); ctx.closePath(); ctx.fill();
    }
  }
  function building(x, w, h, wall, label, night, extra) {
    const dark = mix(wall, '#2a2440', night * 0.55);
    rect(x, -h, w, h, dark);
    rect(x - 4, -h - 6, w + 8, 8, mix('#7a5a40', '#2a2030', night * 0.5));
    rect(x + w * 0.1, -h + 10, w * 0.8, 22, '#fff');
    text(label, x + w / 2, -h + 21, Math.min(15, w / label.length * 1.4), '#d23f2a');
    if (extra) extra(night);
  }

  function drawBuildings(night) {
    const lit = '#ffd77a';
    if (S.gens.cargo > 0) building(-420, 160, 190, '#c9a27a', 'CARGO', night, () => {
      rect(-390, -95, 100, 95, mix('#8a6a4a', '#2a2030', night * 0.5));
      for (let i = 0; i < 6; i++) rect(-390, -95 + i * 16, 100, 2, '#0002');
      windows(-415, -160, 150, 40, 5, 1, night, lit);
    });
    if (S.gens.palengke > 0) building(-275, 175, 255, '#e3b48e', 'PALENGKE', night, () => {
      windows(-270, -220, 165, 130, 4, 3, night, lit);
      awning(-275, -80, 175, '#3f8f4f', '#fff');
    });
    if (S.gens.mall > 0) building(70, 260, 330, '#b9cde0', 'MALL', night, () => {
      windows(75, -295, 250, 230, 6, 6, night, '#bfe6ff');
      rect(160, -60, 80, 60, mix('#9fd3ef', '#3a4a70', night));
    });
    if (S.gens.bakery > 0) building(-350, 140, 150, '#f0c987', 'PANADERYA', night, () => {
      awning(-350, -112, 140, '#d23f2a', '#fff');
      rect(-330, -70, 100, 50, night > 0.3 ? lit : '#fff4dc');
      for (let i = 0; i < 6; i++) { ctx.fillStyle = '#c98b3c'; ctx.beginPath(); ctx.ellipse(-318 + i * 16, -40, 7, 5, 0, 0, TAU); ctx.fill(); }
    });
    if (S.gens.carinderia > 0) building(195, 150, 135, '#cfe5b8', 'CARINDERIA', night, () => {
      awning(195, -100, 150, '#3f8f4f', '#fff');
      rect(210, -55, 120, 10, '#a8743f');
      for (let i = 0; i < 4; i++) { rect(218 + i * 28, -66, 22, 11, '#e9e2d4'); rect(220 + i * 28, -64, 18, 5, ['#8a4a2a', '#e8c040', '#5a8a3a', '#c04a2a'][i]); }
    });
  }

  function drawBanderitas() {
    if (totalGens() < 25) return;
    const cols = ['#d23f2a', '#f2b632', '#1f5fa8', '#3f8f4f', '#ffffff', '#e07aa0'];
    const half = SC.w / 2 / SC.k + 10;
    [[-372, 22], [-404, 18]].forEach(([y, sag], row) => {
      ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-half, y); ctx.quadraticCurveTo(0, y + sag * 2, half, y); ctx.stroke();
      const n = Math.floor(half * 2 / 22);
      for (let i = 0; i <= n; i++) {
        const t = i / n, px = -half + t * half * 2;
        const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
        const sway = Math.sin(SC.t * (2 + W.stormVis * 6) + i + row) * (1.5 + W.stormVis * 6);
        if (PASKO && (i + row * 2) % 5 === 0) { drawParol(px + sway * 0.4, py + 10, 7, cols[(i + row) % 4], nightAt((SC.t % 300) / 300)); continue; }
        ctx.fillStyle = cols[(i + row * 2) % cols.length];
        ctx.beginPath(); ctx.moveTo(px - 7, py); ctx.lineTo(px + 7, py); ctx.lineTo(px + sway, py + 15); ctx.closePath(); ctx.fill();
      }
    });
  }

  // a parol: five-pointed star lantern with a glowing centre and paper tails
  function drawParol(x, y, s, col, night) {
    if (night > 0.2) {
      const g = ctx.createRadialGradient(x, y, 1, x, y, s * 2.6);
      g.addColorStop(0, `rgba(255,220,120,${0.5 * night})`); g.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = g; ctx.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
    }
    ctx.strokeStyle = '#f2b632'; ctx.lineWidth = Math.max(1, s * 0.12); ctx.lineCap = 'round';
    ctx.beginPath();
    for (const dx of [-0.35, 0, 0.35]) { ctx.moveTo(x + dx * s, y + s * 0.6); ctx.lineTo(x + dx * s * 1.4, y + s * 1.7); }
    ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.42 : s;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = night > 0.2 ? '#fff4c0' : '#ffe9a0'; ctx.beginPath(); ctx.arc(x, y, s * 0.28, 0, TAU); ctx.fill();
  }
  // Christmas lights along the roof edge and two parols hanging from its corners
  function drawPaskoStore(night) {
    const cols = ['#ff4a4a', '#ffd34a', '#4ad16a', '#4ab0ff', '#ff8ad8'];
    ctx.strokeStyle = '#2f3a2f'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-168, -197); ctx.quadraticCurveTo(0, -186, 168, -197); ctx.stroke();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, x = -168 + t * 336, y = -197 + 22 * t * (1 - t) + 3;
      const on = night < 0.2 || (Math.floor(SC.t * 2) + i) % 3 !== 0;
      if (on && night > 0.2) { ctx.fillStyle = `${cols[i % 5]}55`; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill(); }
      ctx.fillStyle = on ? cols[i % 5] : '#555'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
    }
    for (const sx of [-1, 1]) {
      const x = sx * 166, sway = Math.sin(SC.t * 1.6 + sx) * 1.5;
      ctx.strokeStyle = '#555'; ctx.beginPath(); ctx.moveTo(x, -197); ctx.lineTo(x + sway, -182); ctx.stroke();
      drawParol(x + sway, -168, 14, sx < 0 ? '#d23f2a' : '#1f5fa8', night);
    }
  }

  function drawStore(night) {
    // wall
    rect(-150, -200, 300, 200, mix('#e9cf9c', '#5a4a48', night * 0.5));
    ctx.fillStyle = '#00000014';
    for (let y = -190; y < 0; y += 14) ctx.fillRect(-150, y, 300, 2);
    // roof (corrugated tin)
    ctx.fillStyle = mix('#a3b0b5', '#4a5060', night * 0.5);
    ctx.beginPath(); ctx.moveTo(-172, -198); ctx.lineTo(172, -198); ctx.lineTo(156, -232); ctx.lineTo(-156, -232); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0000001f'; ctx.lineWidth = 2;
    for (let x = -165; x < 170; x += 9) { ctx.beginPath(); ctx.moveTo(x, -199); ctx.lineTo(x * 0.92, -231); ctx.stroke(); }
    ctx.fillStyle = '#a0522d55'; ctx.fillRect(60, -225, 18, 10); ctx.fillRect(-120, -215, 12, 8);
    // sign
    rect(-132, -266, 264, 38, '#fffaf0');
    ctx.strokeStyle = '#d23f2a'; ctx.lineWidth = 3; ctx.strokeRect(-132, -266, 264, 38);
    text('SARI-SARI STORE', 0, -252, 21, '#1f5fa8');
    text(PASKO && Math.floor(SC.t / 4) % 2 ? 'Maligayang Pasko!' : 'Brgy. ' + brgy(), 0, -235, 10, '#d23f2a');
    // window interior with shelves
    rect(-112, -172, 224, 100, night > 0.3 ? mix('#5b3b22', '#a8783a', night * 0.6) : '#5b3b22');
    for (let s = 0; s < 2; s++) {
      rect(-108, -128 + s * 34, 216, 4, '#3a2412');
      for (let i = 0; i < 11; i++) rect(-104 + i * 19.5, -150 + s * 34, 13, 22, SHELF[i + s * 11]);
    }
    // hanging sachet strips
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) rect(-100 + i * 25, -170 + j * 9, 10, 7, SACHET[(i + j) % SACHET.length]);
    // grille
    ctx.fillStyle = '#3f6e44';
    for (let x = -112; x <= 112; x += 14) {
      const gap = x > -36 && x < 36;
      ctx.fillRect(x - 1.5, -172, 3, gap ? 70 : 100);
    }
    rect(-112, -174, 224, 4, '#3f6e44'); rect(-112, -104, 224, 3, '#3f6e44');
    // counter ledge
    rect(-122, -74, 244, 10, '#a8743f'); rect(-122, -66, 244, 3, '#7a5228');
    // candy jars
    const jars = Math.min(6, S.gens.candy);
    for (let i = 0; i < jars; i++) {
      const jx = -105 + i * 20 + (i >= 3 ? 130 : 0);
      rect(jx, -94, 14, 20, '#ffffff99'); rect(jx - 1, -97, 16, 4, '#d23f2a');
      for (let d = 0; d < 4; d++) rect(jx + 2 + (d % 2) * 6, -90 + Math.floor(d / 2) * 7, 4, 4, SACHET[(i + d) % 6]);
    }
    // bulb
    if (night > 0.2) {
      const g = ctx.createRadialGradient(0, -160, 2, 0, -160, 120);
      g.addColorStop(0, `rgba(255,230,150,${0.55 * night})`); g.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = g; ctx.fillRect(-150, -280, 300, 280);
    }
    rect(-1, -172, 2, 8, '#333');
    ctx.fillStyle = night > 0.2 ? '#fff4c0' : '#f0f0e0'; ctx.beginPath(); ctx.arc(0, -160, 5, 0, TAU); ctx.fill();
    if (PASKO) drawPaskoStore(night);
    // e-load sign
    if (S.gens.load > 0) {
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(158, -198); ctx.lineTo(160, -180); ctx.moveTo(214, -198); ctx.lineTo(212, -180); ctx.stroke();
      rect(150, -180, 72, 40, '#f2b632');
      text('LOAD', 186, -167, 13, '#d23f2a'); text('NA DITO', 186, -151, 10, '#1f5fa8');
    }
    // ice candy freezer
    if (S.gens.ice > 0) {
      rect(-222, -56, 66, 56, '#f4f7f8'); rect(-222, -56, 66, 8, '#1f5fa8');
      rect(-222, -30, 66, 3, '#d0dde2');
      text('ICE CANDY', -189, -38, 9, '#1f5fa8');
    }
  }

  const UMBRELLAS = ['#d23f2a', '#1f5fa8', '#f2b632', '#3f8f4f', '#7a5cc7', '#e07aa0', '#222222', '#f08a3c'];
  function drawUmbrella(c) {
    ctx.save(); ctx.translate(9, -60); ctx.rotate(Math.sin(SC.t * (3 + W.stormVis * 4) + c.x) * (0.06 + W.stormVis * 0.1) - 0.1);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -46); ctx.stroke();
    ctx.fillStyle = c.umb || '#1f5fa8';
    ctx.beginPath(); ctx.moveTo(-27, -44); ctx.quadraticCurveTo(0, -80, 27, -44);
    for (let i = 0; i < 4; i++) { const x0 = 27 - i * 13.5; ctx.quadraticCurveTo(x0 - 6.75, -50, x0 - 13.5, -44); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0003'; ctx.lineWidth = 1;
    for (const x of [-13.5, 0, 13.5]) { ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(x, -45); ctx.stroke(); }
    ctx.restore();
  }
  function drawPerson(c) {
    const s = c.kid ? 0.75 : 1;
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(s, s);
    const swing = c.state === 'buy' ? 0 : Math.sin(c.step) * 6;
    ctx.strokeStyle = '#3a3040'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -32); ctx.lineTo(-4 + swing, -2); ctx.moveTo(4, -32); ctx.lineTo(4 - swing, -2); ctx.stroke();
    ctx.fillStyle = c.shirt; ctx.beginPath(); ctx.roundRect(-11, -66, 22, 38, 7); ctx.fill();
    ctx.fillStyle = c.skin; ctx.beginPath(); ctx.arc(0, -77, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1e1612'; ctx.beginPath(); ctx.arc(0, -80, 10, Math.PI, 0); ctx.fill();
    const umbrella = W.rainVis > 0.15;
    if (umbrella) drawUmbrella(c);
    ctx.restore();
    if (c.state === 'buy' && (c.hold || c.t < 1.6)) {
      const y = c.y - (umbrella ? 145 : 100) * s;
      ctx.font = '700 13px "Avenir Next", "Trebuchet MS", sans-serif';
      const w = ctx.measureText(c.said).width + 16;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(c.x - w / 2, y - 26, w, 22, 8); ctx.fill();
      ctx.beginPath(); ctx.moveTo(c.x - 4, y - 5); ctx.lineTo(c.x + 4, y - 5); ctx.lineTo(c.x, y + 2); ctx.fill();
      text(c.said, c.x, y - 15, 13, '#3a2817', 700);
    }
  }

  function drawJeep(j, y) {
    ctx.save(); ctx.translate(j.x, y); ctx.scale(j.dir, 1);
    rect(-88, -66, 154, 8, j.color);                     // roof
    rect(-85, -58, 150, 44, '#d9dde0');                  // body
    rect(65, -40, 26, 26, '#c9ced2'); rect(88, -36, 4, 18, '#a0a6aa'); // hood + grille
    for (let i = 0; i < 6; i++) rect(-78 + i * 23, -53, 18, 14, '#33363a');
    rect(-85, -32, 150, 4, '#d23f2a'); rect(-85, -27, 150, 3, '#f2b632'); rect(-85, -23, 150, 2, '#1f5fa8');
    rect(-30, -78, 60, 12, '#fff');
    ctx.save(); ctx.translate(0, -72); ctx.scale(j.dir, 1); text('BAYAN', 0, 0, 9, '#d23f2a'); ctx.restore();
    rect(89, -26, 4, 5, '#ffe9a0');
    for (const wx of [-55, 52]) {
      ctx.fillStyle = '#1e1e1e'; ctx.beginPath(); ctx.arc(wx, -12, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = '#9aa'; ctx.beginPath(); ctx.arc(wx, -12, 4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // sidecar body shapes: outline, side window, windshield
  const SIDECARS = {
    round: {
      body: () => { ctx.moveTo(-46, -14); ctx.lineTo(-46, -62); ctx.quadraticCurveTo(-46, -68, -40, -68);
        ctx.lineTo(8, -68); ctx.quadraticCurveTo(30, -66, 36, -42); ctx.lineTo(38, -14); },
      win: [-38, -60, 30, 18],
      shield: () => { ctx.moveTo(2, -60); ctx.lineTo(14, -60); ctx.quadraticCurveTo(26, -56, 29, -42); ctx.lineTo(2, -42); },
      numAt: [20, -37],
    },
    box: {
      body: () => { ctx.moveTo(-46, -14); ctx.lineTo(-46, -72); ctx.lineTo(28, -72); ctx.lineTo(36, -52); ctx.lineTo(36, -14); },
      win: [-38, -64, 30, 20],
      shield: () => { ctx.moveTo(2, -64); ctx.lineTo(25, -64); ctx.lineTo(31, -48); ctx.lineTo(2, -48); },
      numAt: [19, -41],
    },
    long: {
      body: () => { ctx.moveTo(-52, -14); ctx.lineTo(-52, -52); ctx.quadraticCurveTo(-52, -64, -38, -64);
        ctx.lineTo(4, -64); ctx.bezierCurveTo(30, -64, 40, -42, 40, -14); },
      win: [-42, -56, 34, 14],
      shield: () => { ctx.moveTo(2, -58); ctx.lineTo(16, -58); ctx.quadraticCurveTo(30, -52, 33, -40); ctx.lineTo(2, -40); },
      numAt: [22, -35],
    },
  };

  function drawTrike(v, y) {
    const wheel = (x, wy, r) => {
      ctx.fillStyle = '#1e1e1e'; ctx.beginPath(); ctx.arc(x, wy, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#b8c0c4'; ctx.beginPath(); ctx.arc(x, wy, r * 0.38, 0, TAU); ctx.fill();
    };
    const line = (pts, w, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.stroke();
    };
    const flipText = (str, x, ty, size, col) => { ctx.save(); ctx.translate(x, ty); ctx.scale(v.dir, 1); text(str, 0, 0, size, col); ctx.restore(); };
    const sc = SIDECARS[v.shape] || SIDECARS.round;
    const light = v.color === '#f4f1ea' || v.color === '#f2b632';
    ctx.save(); ctx.translate(v.x, y); ctx.scale(v.dir * 0.95, 0.95);

    // ---- sidecar cab on the far side of the motorcycle ----
    ctx.save(); ctx.translate(-6, -8);
    wheel(-6, -8, 8);
    ctx.fillStyle = v.color; ctx.beginPath(); sc.body(); ctx.closePath(); ctx.fill();
    rect(...sc.win, '#33363a');
    ctx.fillStyle = '#bfe3f2'; ctx.beginPath(); sc.shield(); ctx.closePath(); ctx.fill();
    rect(-52, -34, 92, 3, light ? '#d23f2a' : '#ffffff'); rect(-52, -30, 92, 2, light ? '#1f5fa8' : '#f2b632');
    ctx.restore();
    flipText(String(v.num || 7), sc.numAt[0] - 6, sc.numAt[1] - 8, 8, light ? '#1f5fa8' : '#ffffff');

    // ---- roof canopy with painted name ----
    rect(-56, -90, 100, 10, '#2a2a2a');
    flipText(v.label || 'TODA', -6, -85, (v.label || 'TODA').length > 14 ? 6.5 : 7.5, '#f2b632');
    rect(-54, -80, 3, 6, '#555'); rect(30, -80, 3, 6, '#555');
    line([-14, -80, -16, -58], 2, '#555');
    if (v.deco === 'fringe') {
      const cols = ['#d23f2a', '#f2b632', '#1f5fa8', '#ffffff'];
      for (let i = 0; i < 20; i++) {
        const fx = -55 + i * 5, sway = Math.sin(SC.t * 6 + i) * (v.spd > 5 ? 2 : 0.6);
        ctx.strokeStyle = cols[i % 4]; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(fx, -80); ctx.lineTo(fx - sway - (v.spd > 5 ? 1.5 : 0), -74); ctx.stroke();
      }
    } else if (v.deco === 'flap') {
      ctx.fillStyle = '#d7e3e8cc'; ctx.beginPath(); ctx.roundRect(-56, -81, 100, 6, 3); ctx.fill();
      ctx.fillStyle = '#9fb3bb'; for (let i = 0; i < 9; i++) ctx.fillRect(-52 + i * 11, -80, 1.5, 4);
    }

    // ---- motorcycle (near side) ----
    line([-26, -12, -44, -16], 3, '#9aa3a8');
    wheel(-26, -10, 10); wheel(38, -10, 10);
    line([-26, -10, -4, -22, 22, -24], 4, '#3a3a3a');
    rect(-8, -24, 18, 12, '#555');
    ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.roundRect(-38, -32, 36, 7, 3); ctx.fill();
    ctx.fillStyle = v.color === '#d23f2a' ? '#1f5fa8' : '#d23f2a';
    ctx.beginPath(); ctx.ellipse(10, -30, 11, 6, -0.1, 0, TAU); ctx.fill();
    line([26, -46, 38, -10], 3, '#9aa3a8');
    line([20, -48, 30, -46], 3, '#2a2a2a');
    ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(33, -38, 3.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(-26, -10, 12, Math.PI * 1.05, Math.PI * 1.75); ctx.lineTo(-26, -10); ctx.fill();

    // ---- backride passenger (behind the driver) ----
    if (v.backride) {
      line([-32, -34, -20, -28, -20, -14], 5, '#3a3040');
      ctx.fillStyle = v.riderShirt || '#3f8f4f'; ctx.beginPath(); ctx.roundRect(-38, -58, 14, 26, 6); ctx.fill();
      ctx.fillStyle = v.riderSkin || '#a8704a'; ctx.beginPath(); ctx.arc(-31, -65, 6.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1e1612'; ctx.beginPath(); ctx.arc(-31, -67, 6.5, Math.PI, 0); ctx.fill();
    }

    // ---- driver ----
    line([-14, -34, 4, -28, 6, -14], 5, '#3a3040');
    ctx.fillStyle = '#2f6fb0'; ctx.beginPath(); ctx.roundRect(-22, -60, 15, 28, 6); ctx.fill();
    line([-12, -54, 4, -46, 21, -47], 4, '#2f6fb0');
    ctx.fillStyle = '#9a6a45'; ctx.beginPath(); ctx.arc(-14, -67, 6.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d23f2a'; ctx.beginPath(); ctx.arc(-14, -69, 7, Math.PI, 0); ctx.fill();
    rect(-8, -70, 6, 2.5, '#d23f2a');
    ctx.restore();
  }

  // ================= town backdrops =================
  function rng(seed) {
    return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const SKYLINES = {};
  function skylineFor(tall) {
    const key = tall ? 'metro' : 'city';
    if (SKYLINES[key]) return SKYLINES[key];
    const r = rng(tall ? 77 : 33), list = [];
    let x = -0.02;
    while (x < 1.02) { const bw = 0.04 + r() * 0.07; list.push({ x, w: bw, h: (tall ? 0.24 : 0.12) + r() * (tall ? 0.34 : 0.16), tone: r(), seed: (r() * 100) | 0 }); x += bw + r() * 0.012; }
    return (SKYLINES[key] = list);
  }
  const GULLS = [0, 1, 2, 3].map(i => ({ x: Math.random(), y: 0.12 + Math.random() * 0.18, v: 0.01 + Math.random() * 0.012, p: i * 1.7 }));
  const FOGS = [0, 1, 2, 3, 4].map(() => ({ x: Math.random(), y: 0.1 + Math.random() * 0.14, s: 0.7 + Math.random() * 0.8, v: 0.004 + Math.random() * 0.005 }));

  function stepTownLife(dt) {
    for (const g of GULLS) { g.x += g.v * dt; if (g.x > 1.1) g.x = -0.1; }
    for (const f of FOGS) { f.x += f.v * dt; if (f.x > 1.3) f.x = -0.3; }
    const city = town().id === 'lungsod' || town().id === 'metro';
    if (!city) { SC.train = null; return; }
    if (SC.train) {
      SC.train.x += SC.train.dir * 240 * SC.k * dt;
      if (SC.train.x < -500 * SC.k || SC.train.x > SC.w + 500 * SC.k) { SC.train = null; SC.nextTrain = 12 + Math.random() * 18; }
    } else if ((SC.nextTrain = (SC.nextTrain ?? 5) - dt) <= 0) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      SC.train = { dir, x: dir > 0 ? -420 * SC.k : SC.w + 420 * SC.k };
      sfx.train();
    }
  }

  function hills(layers, night) {
    const { w, h, k, gy } = SC;
    for (const [col, ncol, amp, off, base] of layers) {
      ctx.fillStyle = mix(col, ncol, night);
      ctx.beginPath(); ctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 20) ctx.lineTo(x, gy - h * base - Math.sin(x / 140 + off) * amp * k - Math.sin(x / 57 + off) * amp * 0.4 * k);
      ctx.lineTo(w, gy); ctx.fill();
    }
  }
  function coconut(x, y, s, night) {
    const tx = x + 14 * s, ty = y - 90 * s;
    ctx.lineCap = 'round';
    ctx.strokeStyle = mix('#8a6a45', '#2a2420', night); ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 2 * s, y - 50 * s, tx, ty); ctx.stroke();
    ctx.strokeStyle = mix('#3f8f4f', '#1c2c22', night); ctx.lineWidth = 3.5 * s;
    const sway = Math.sin(SC.t * 1.5 + x) * 2 * s * (1 + W.stormVis * 5);
    for (const a of [-2.8, -2.2, -1.6, -1.0, -0.4, 0.2]) {
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + Math.cos(a) * 20 * s + sway * 0.5, ty - 10 * s, tx + Math.cos(a) * 34 * s + sway, ty + 16 * s + Math.sin(a) * 6 * s);
      ctx.stroke();
    }
    ctx.fillStyle = mix('#6a4a2a', '#201810', night);
    for (const d of [-3, 3]) { ctx.beginPath(); ctx.arc(tx + d * s, ty + 4 * s, 3 * s, 0, TAU); ctx.fill(); }
  }
  function nipaHut(x, y, s, night) {
    const wood = mix('#8a6440', '#2a2220', night);
    for (const sx of [-18, 0, 18]) rect(x + sx * s - 1.5 * s, y - 18 * s, 3 * s, 18 * s, wood);
    rect(x - 24 * s, y - 20 * s, 48 * s, 4 * s, wood);
    rect(x - 20 * s, y - 42 * s, 40 * s, 22 * s, mix('#d8b878', '#3a3428', night));
    rect(x - 6 * s, y - 36 * s, 12 * s, 10 * s, night > 0.3 ? '#ffd77a' : '#4a3a28');
    ctx.fillStyle = mix('#b08d4f', '#353020', night);
    ctx.beginPath(); ctx.moveTo(x - 30 * s, y - 40 * s); ctx.lineTo(x + 30 * s, y - 40 * s); ctx.lineTo(x, y - 68 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = mix('#8d6f38', '#252015', night); ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 8 * s, y - 40 * s); ctx.lineTo(x + i * 2 * s, y - 62 * s); ctx.stroke(); }
  }
  function carabao(x, y, s, night) {
    ctx.fillStyle = mix('#5d5762', '#22202a', night);
    ctx.beginPath(); ctx.ellipse(x, y - 14 * s, 20 * s, 10 * s, 0, 0, TAU); ctx.fill();
    for (const lx of [-14, -7, 8, 14]) ctx.fillRect(x + lx * s, y - 8 * s, 3.5 * s, 10 * s);
    const bob = Math.sin(SC.t * 1.2) * 1.5 * s;
    ctx.beginPath(); ctx.ellipse(x + 22 * s, y - 7 * s + bob, 7 * s, 5 * s, 0.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = mix('#d8d0c0', '#555555', night); ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.arc(x + 19 * s, y - 13 * s + bob, 7 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  }
  function pine(x, y, s, night) {
    rect(x - 2 * s, y - 10 * s, 4 * s, 10 * s, mix('#6a4a30', '#201810', night));
    ctx.fillStyle = mix('#2f6b45', '#14241a', night);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x - (16 - i * 4) * s, y - (8 + i * 13) * s); ctx.lineTo(x + (16 - i * 4) * s, y - (8 + i * 13) * s);
      ctx.lineTo(x, y - (32 + i * 13) * s); ctx.closePath(); ctx.fill();
    }
  }
  function bangka(x, y, s, night) {
    ctx.strokeStyle = mix('#8a6a45', '#333333', night); ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(x - 36 * s, y + 2 * s); ctx.lineTo(x + 36 * s, y + 2 * s); ctx.stroke();
    for (const ax of [-14, 14]) { ctx.beginPath(); ctx.moveTo(x + ax * s, y - 6 * s); ctx.lineTo(x + ax * 1.3 * s, y + 2 * s); ctx.stroke(); }
    ctx.fillStyle = mix('#ffffff', '#556070', night);
    ctx.beginPath(); ctx.moveTo(x - 26 * s, y - 8 * s); ctx.lineTo(x + 26 * s, y - 8 * s); ctx.quadraticCurveTo(x + 20 * s, y, x + 12 * s, y);
    ctx.lineTo(x - 12 * s, y); ctx.quadraticCurveTo(x - 20 * s, y, x - 26 * s, y - 8 * s); ctx.fill();
    rect(x - 24 * s, y - 9 * s, 48 * s, 2.5 * s, mix('#1f5fa8', '#223044', night));
    ctx.fillStyle = mix('#d23f2a', '#402020', night);
    ctx.beginPath(); ctx.moveTo(x, y - 8 * s); ctx.lineTo(x, y - 34 * s); ctx.lineTo(x + 16 * s, y - 10 * s); ctx.closePath(); ctx.fill();
  }
  function gulls(night) {
    const { w, h, k } = SC;
    ctx.strokeStyle = night > 0.5 ? 'rgba(220,220,230,0.5)' : '#ffffff'; ctx.lineWidth = 1.8 * Math.max(0.7, k);
    for (const g of GULLS) {
      const x = g.x * w, y = g.y * h + Math.sin(SC.t + g.p) * 6, f = Math.sin(SC.t * 6 + g.p) * 4 * k, q = Math.max(0.7, k);
      ctx.beginPath(); ctx.moveTo(x - 9 * q, y - f); ctx.quadraticCurveTo(x - 4 * q, y - 6 * q, x, y);
      ctx.quadraticCurveTo(x + 4 * q, y - 6 * q, x + 9 * q, y - f); ctx.stroke();
    }
  }

  function backBarrio(night) {
    const { w, h, k, gy } = SC, top = gy - h * 0.05;
    hills([['#a6d48f', '#33405a', 30, 0, 0.16], ['#7cbf6b', '#2a3a3a', 20, 2, 0.07]], night);
    ctx.fillStyle = mix('#a9d86e', '#2c3b2c', night); ctx.fillRect(0, top, w, gy - top);
    ctx.strokeStyle = mix('#86b852', '#223022', night); ctx.lineWidth = 1.5;
    for (let x = -20; x < w + 20; x += 14 * k) { ctx.beginPath(); ctx.moveTo(x, top + 2); ctx.lineTo(x - 6 * k, gy); ctx.stroke(); }
    nipaHut(w * 0.1, top + 4, k, night); nipaHut(w * 0.87, top + 3, k * 0.85, night);
    coconut(w * 0.22, top + 2, k * 0.8, night); coconut(w * 0.76, top + 1, k * 0.75, night);
    carabao(w * 0.31, top + 12 * k, k * 0.8, night);
    coconut(w * 0.03, gy, k * 1.1, night); coconut(w * 0.95, gy, k * 1.2, night);
  }
  function backDagat(night) {
    const { w, h, k, gy } = SC, H = gy - h * 0.2, sand = gy - h * 0.04;
    ctx.fillStyle = mix('#7fae8a', '#2a3848', night);
    ctx.beginPath(); ctx.ellipse(w * 0.72, H, w * 0.12, h * 0.03, 0, Math.PI, 0); ctx.fill();
    const sg = ctx.createLinearGradient(0, H, 0, sand);
    sg.addColorStop(0, mix('#3c95c9', '#14234a', night)); sg.addColorStop(1, mix('#8fd3e6', '#26406a', night));
    ctx.fillStyle = sg; ctx.fillRect(0, H, w, sand - H);
    ctx.strokeStyle = `rgba(255,255,255,${0.55 - night * 0.3})`; ctx.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      const yy = H + 4 + ((i * 37) % 100) / 100 * (sand - H - 8);
      const xx = (((i * 7919) % 1000) / 1000 * w + SC.t * (8 + (i % 3) * 4) * k) % (w + 40) - 20;
      ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + 6 * k, yy - 3 * k, xx + 12 * k, yy); ctx.stroke();
    }
    bangka(((SC.t * 10 * k) % (w + 200 * k)) - 100 * k, H + (sand - H) * 0.45 + Math.sin(SC.t * 1.5) * 2 * k, k * 0.9, night);
    ctx.fillStyle = mix('#ecd9a8', '#4a4438', night); ctx.fillRect(0, sand, w, gy - sand);
    coconut(w * 0.16, sand + 3, k * 0.9, night); coconut(w * 0.8, sand + 2, k * 0.85, night);
    coconut(w * 0.04, gy, k * 1.25, night); coconut(w * 0.93, gy, k * 1.3, night);
    gulls(night);
  }
  function backBundok(night) {
    const { w, h, k, gy } = SC;
    for (const [col, ncol, base, off, amp] of [['#a8c2d6', '#2c3550', 0.3, 0, 0.16], ['#7ea898', '#26363a', 0.18, 1.7, 0.13], ['#5c8c64', '#1f2e26', 0.06, 3.1, 0.1]]) {
      ctx.fillStyle = mix(col, ncol, night);
      ctx.beginPath(); ctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 12) ctx.lineTo(x, gy - h * base - h * amp * Math.pow(Math.abs(Math.sin(x / (210 * k) + off)), 0.65));
      ctx.lineTo(w, gy); ctx.fill();
    }
    for (let i = 0; i < 7; i++) {   // rice terraces on the near slope
      ctx.fillStyle = i % 2 ? mix('#9cc95e', '#2a3a24', night) : mix('#b7d977', '#33442a', night);
      ctx.beginPath(); ctx.ellipse(w * 0.17, gy - h * 0.02 - i * h * 0.034, w * 0.2 - i * w * 0.024, h * 0.03, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = mix('#6f8f3e', '#1c2616', night); ctx.lineWidth = 1; ctx.stroke();
    }
    for (const [fx, sc] of [[0.42, 0.6], [0.47, 0.5], [0.58, 0.55], [0.64, 0.65], [0.7, 0.5]]) pine(w * fx, gy - h * 0.1, k * sc, night);
    for (const [fx, sc] of [[0.03, 1.3], [0.08, 1], [0.9, 1.2], [0.96, 1.4], [0.84, 0.9]]) pine(w * fx, gy, k * sc, night);
    for (const f of FOGS) {
      ctx.fillStyle = `rgba(255,255,255,${0.22 - night * 0.12})`;
      ctx.beginPath(); ctx.ellipse(f.x * w, gy - h * f.y, 140 * k * f.s, 16 * k * f.s, 0, 0, TAU); ctx.fill();
    }
  }
  function backCity(night, tall) {
    const { w, h, k, gy } = SC;
    for (const b of skylineFor(tall)) {
      const bx = b.x * w, bw = b.w * w, bh = b.h * h;
      ctx.fillStyle = mix(b.tone > 0.5 ? '#a9bccd' : '#93a7bb', '#1c2340', night * 0.9);
      ctx.fillRect(bx, gy - bh, bw, bh);
      const cols = Math.max(2, Math.floor(bw / (9 * k))), rows = Math.floor(bh / (12 * k));
      for (let i = 0; i < cols; i++) for (let j = 1; j < rows; j++) {
        const on = night > 0.3 && ((i * 31 + j * 17 + b.seed) % 4 !== 0);
        ctx.fillStyle = on ? 'rgba(255,215,120,0.85)' : `rgba(255,255,255,${0.22 * (1 - night)})`;
        ctx.fillRect(bx + 3 * k + i * (bw - 6 * k) / cols, gy - bh + j * 12 * k, 3 * k, 5 * k);
      }
      if (tall && b.h > 0.45) {
        rect(bx + bw / 2 - 1, gy - bh - 18 * k, 2, 18 * k, mix('#667788', '#222233', night));
        if (Math.sin(SC.t * 3 + b.x * 10) > 0) { ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.arc(bx + bw / 2, gy - bh - 18 * k, 2.5 * k, 0, TAU); ctx.fill(); }
      }
    }
    const T = gy - h * 0.3;   // elevated train line
    rect(0, T, w, 7 * k, mix('#8a9099', '#2a2c36', night));
    for (let x = 40 * k; x < w; x += 170 * k) rect(x, T + 7 * k, 9 * k, gy - T - 7 * k, mix('#9aa0a8', '#2a2c36', night));
    if (SC.train) for (let c = 0; c < 3; c++) {
      const x = SC.train.x - SC.train.dir * c * 124 * k;
      rect(x - 60 * k, T - 24 * k, 120 * k, 24 * k, mix('#f0f0f0', '#6a6e7a', night * 0.6));
      rect(x - 60 * k, T - 11 * k, 120 * k, 4 * k, '#1f5fa8');
      for (let i = 0; i < 6; i++) rect(x - 54 * k + i * 19 * k, T - 20 * k, 12 * k, 7 * k, night > 0.3 ? '#ffe9a0' : '#3a4048');
    }
    const bbx = w * 0.87;   // billboard
    rect(bbx - 3 * k, gy - 150 * k, 6 * k, 150 * k, mix('#777777', '#222222', night));
    rect(bbx - 62 * k, gy - 204 * k, 124 * k, 54 * k, mix('#f2b632', '#6a5420', night * 0.6));
    text(tall ? 'MURA DITO!' : 'BILI NA!', bbx, gy - 177 * k, 18 * k, '#d23f2a');
    const py = gy - h * 0.42;   // power lines
    rect(w * 0.025, py, 4 * k, gy - py, mix('#6a5a4a', '#222222', night)); rect(w * 0.97, py, 4 * k, gy - py, mix('#6a5a4a', '#222222', night));
    ctx.strokeStyle = mix('#333333', '#111111', night); ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(w * 0.027, py + i * 6 * k); ctx.quadraticCurveTo(w / 2, py + i * 6 * k + 40 * k, w * 0.972, py + i * 6 * k); ctx.stroke(); }
  }
  function drawRainbow(night) {
    if (W.kind !== 'typhoon' || W.phase !== 'after') return;
    const now = Date.now();
    const a = Math.min(1, (now - (W.phaseStart || now)) / 7000) * Math.min(1, (W.until - now) / 8000) * (1 - W.rainVis) * (1 - night * 0.8);
    if (a < 0.01) return;
    const { w, h, k, gy } = SC, cx = w * 0.68, r = h * 0.55;
    ctx.lineWidth = 7 * Math.max(0.7, k);
    ['#ff5a4a', '#ff9f40', '#ffd34a', '#7dd87a', '#4ab0ff', '#6a6ad8', '#b07ad8'].forEach((col, i) => {
      ctx.strokeStyle = col; ctx.globalAlpha = 0.33 * a;
      ctx.beginPath(); ctx.arc(cx, gy, r - i * ctx.lineWidth, Math.PI, 0); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  function drawBackdrop(night) {
    const id = town().id;
    if (id === 'barrio') backBarrio(night);
    else if (id === 'dagat') backDagat(night);
    else if (id === 'bundok') backBundok(night);
    else backCity(night, id === 'metro');
  }

  // ================= flood (baha) =================
  // Water has the same depth everywhere: every person and vehicle gets its own waterline, in depth order.
  const WATER = '#7d6a4a';
  const floodDepth = () => (W.floodVis || 0) * town().flood * 18;
  function waterline(x0, x1, y, fd) {
    ctx.fillStyle = WATER; ctx.fillRect(x0, y - fd, x1 - x0, fd + 1.5);
    ctx.strokeStyle = 'rgba(230,220,190,0.6)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x0, y - fd + Math.sin(SC.t * 3 + x0) * 0.6); ctx.lineTo(x1, y - fd + Math.sin(SC.t * 3 + x1) * 0.6); ctx.stroke();
  }
  function floodGround(half, bottom, fd) {
    ctx.fillStyle = WATER; ctx.fillRect(-half, -fd, half * 2, bottom + fd + 4);
    ctx.strokeStyle = 'rgba(230,220,190,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = -half; x <= half; x += 12) { const y = -fd + Math.sin(x / 30 + SC.t * 2) * 1.2; if (x === -half) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    for (let i = 0; i < 16; i++) {   // rain ripples
      const ph = (SC.t * 0.8 + i * 0.37) % 1;
      const rx = -half + ((i * 7919) % 1000) / 1000 * half * 2, ry = -fd + 4 + ((i * 53) % 100) / 100 * (bottom + fd - 6);
      ctx.strokeStyle = `rgba(230,220,190,${0.5 * (1 - ph) * Math.min(1, W.rainVis + 0.3)})`;
      ctx.beginPath(); ctx.ellipse(rx, ry, 3 + ph * 14, 1 + ph * 4, 0, 0, TAU); ctx.stroke();
    }
  }
  function splashes(v, y, fd) {
    if (v.spd < 20) return;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    for (const wx of v.type === 'jeep' ? [-55, 52] : [-26, 38]) {
      const sx = v.x + wx * v.dir;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.arc(sx + side * 5, y - fd, 5 + Math.random() * 4, side < 0 ? Math.PI : Math.PI * 1.5, side < 0 ? Math.PI * 1.5 : 0); ctx.stroke();
      }
    }
  }

  function render() {
    const { w, h, k, gy } = SC;
    const phase = (SC.t % 300) / 300;
    const night = nightAt(phase);
    const [top, bot] = skyAt(phase);
    // sky
    const g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if (W.stormVis > 0.01) { ctx.fillStyle = `rgba(70,80,90,${W.stormVis * 0.7})`; ctx.fillRect(0, 0, w, h); }
    if (night > 0) { ctx.fillStyle = `rgba(255,255,255,${night * 0.9})`; for (const s of STARS) ctx.fillRect(s.x * w, s.y * h, s.r, s.r); }
    // sun / moon
    ctx.fillStyle = `rgba(255,236,150,${(1 - night) * (1 - W.stormVis)})`; ctx.beginPath(); ctx.arc(w * 0.84, h * 0.2, 28 * Math.max(0.6, k), 0, TAU); ctx.fill();
    if (night > 0) { ctx.fillStyle = `rgba(245,240,220,${night})`; ctx.beginPath(); ctx.arc(w * 0.16, h * 0.18, 20 * Math.max(0.6, k), 0, TAU); ctx.fill(); }
    // clouds
    ctx.fillStyle = W.stormVis > 0.01 ? `rgba(${Math.round(255 - 150 * W.stormVis)},${Math.round(255 - 140 * W.stormVis)},${Math.round(255 - 130 * W.stormVis)},${0.85 - night * 0.5})`
      : `rgba(255,255,255,${0.85 - night * 0.6})`;
    for (const c of CLOUDS) {
      const cx = c.x * w, cy = c.y * h, s = c.s * 40 * Math.max(0.6, k);
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.6, 0, TAU); ctx.arc(cx + s * 0.6, cy - s * 0.2, s * 0.7, 0, TAU); ctx.arc(cx + s * 1.3, cy, s * 0.55, 0, TAU); ctx.fill();
    }
    drawRainbow(night);
    drawBackdrop(night);
    // buildings + store
    ctx.save(); ctx.translate(w / 2, gy); ctx.scale(k, k);
    drawBuildings(night);
    drawBanderitas();
    drawStore(night);
    ctx.restore();
    // sidewalk + road
    const sw = 22 * k;
    rect(0, gy, w, sw, mix('#cbbda4', '#4a4550', night * 0.6));
    rect(0, gy + sw, w, h - gy - sw, mix('#5c5853', '#25232a', night * 0.6));
    ctx.fillStyle = mix('#f2d36b', '#8a7a40', night * 0.6);
    const ry = gy + sw + (h - gy - sw) / 2;
    for (let x = -((SC.t * 0) % 60); x < w; x += 60) ctx.fillRect(x, ry - 1.5, 30, 3);
    // people + jeeps
    ctx.save(); ctx.translate(w / 2, gy); ctx.scale(k, k);
    const items = SC.cust.map(c => { const r = c.kid ? 12 : 16; return { y: c.y + (c.state === 'buy' ? 0.5 : 0), x0: c.x - r, x1: c.x + r, f: () => drawPerson(c) }; });
    for (const v of SC.cars) {
      const y = laneY(v.dir), half = v.type === 'jeep' ? 96 : 60;
      items.push({ y, x0: v.x - half, x1: v.x + half, v, f: () => (v.type === 'jeep' ? drawJeep(v, y) : drawTrike(v, y)) });
    }
    const fd = floodDepth();
    if (fd > 0.3) floodGround(w / 2 / k + 10, (h - gy) / k, fd);
    items.sort((a, b) => a.y - b.y).forEach(it => {
      it.f();
      if (fd > 0.3) { waterline(it.x0, it.x1, it.y, fd); if (it.v) splashes(it.v, it.y, fd); }
    });
    ctx.restore();
    renderWeather();
    renderFireworks();
    // coins
    for (const c of SC.coins) {
      ctx.globalAlpha = Math.max(0, 1 - c.t / 1.2);
      ctx.fillStyle = '#f2c53d'; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * Math.abs(Math.cos(c.t * 10)) + 1, c.r, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // ================= Pasko: Simbang Gabi =================
  // Each in-game night a parol glows in the sky. Tap it to attend that night's Simbang Gabi (+1% income forever, up to 9).
  let parolEl = null, simbangCycle = -1;
  function stepSimbang() {
    const cycle = Math.floor(SC.t / 300), night = nightAt((SC.t % 300) / 300);
    if (parolEl && night < 0.5) { parolEl.remove(); parolEl = null; }
    if (parolEl || !PASKO || S.simbang >= SIMBANG_NIGHTS || cycle === simbangCycle || night < 0.95 || document.hidden) return;
    const b = el('button', 'parol', `<svg viewBox="-50 -50 100 130" aria-hidden="true">
      <path d="M-14 30 L-20 75 M0 34 L0 80 M14 30 L20 75" stroke="#ffd34a" stroke-width="4" stroke-linecap="round"/>
      <polygon points="0,-46 12,-15 45,-14 19,7 28,40 0,21 -28,40 -19,7 -45,-14 -12,-15" fill="#d23f2a" stroke="#ffd34a" stroke-width="5" stroke-linejoin="round"/>
      <circle r="12" fill="#ffe9a0"/></svg>`);
    b.setAttribute('aria-label', 'Parol: attend Simbang Gabi');
    // beside the money counter (measured), or below the HUD if the screen is too narrow
    const fr = field.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents($('#amount'));
    const tr = rg.getBoundingClientRect(), hud = $('#hud').getBoundingClientRect();
    const zones = [[40, tr.left - fr.left - 45], [tr.right - fr.left + 45, fr.width - 40]].filter(([a, z]) => z - a > 10);
    const card = $('#event').hidden ? null : $('#event').getBoundingClientRect();
    let x = 0, y = 0;
    for (let tries = 0; tries < 30; tries++) {
      if (zones.length) { const [a, z] = pick(zones); x = a + Math.random() * (z - a); y = tr.top - fr.top + 20 + Math.random() * 40; }
      else { x = fr.width * (0.3 + Math.random() * 0.4); y = hud.bottom - fr.top + 45; }
      const px = fr.left + x, py = fr.top + y;   // keep clear of an open customer card
      if (!card || px < card.left - 35 || px > card.right + 35 || py < card.top - 45 || py > card.bottom + 45) break;
    }
    b.style.left = x + 'px'; b.style.top = y + 'px';
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      simbangCycle = cycle; S.simbang = Math.min(SIMBANG_NIGHTS, S.simbang + 1); recalc();
      b.remove(); parolEl = null; sfx.bell();
      toast(S.simbang >= SIMBANG_NIGHTS
        ? `<b>Kumpleto ang Simbang Gabi!</b> All ${SIMBANG_NIGHTS} nights: +${SIMBANG_NIGHTS}% income forever. Matutupad ang hiling mo! ✨`
        : `<b>Simbang Gabi ${S.simbang}/${SIMBANG_NIGHTS}</b> · +1% income forever`);
      updateUI(true);
    });
    field.appendChild(b); parolEl = b;
  }

  // ================= loops =================
  let lastTick = Date.now();
  function tick() {
    const now = Date.now();
    let dt = (now - lastTick) / 1000; lastTick = now;
    if (PF.adActive) return;
    dt = Math.max(0, Math.min(dt, OFFLINE_CAP));
    earn(npsNow() * dt);
    S.playTime += dt; S.runTime += dt;
    checkDebts(now);
    maybeEvent(now);
    worldTick(now);
    if (!boxEl && now >= nextBox && !document.hidden) {
      spawnBox();
      nextBox = now + (60 + Math.random() * 120) * 1000 * (PASKO ? 0.67 : 1);
    }
  }

  let lastFrame = performance.now();
  function frame(t) {
    const dt = Math.min(0.1, (t - lastFrame) / 1000); lastFrame = t;
    if (S.settings.viz) stepScene(dt); else { SC.t += dt; stepWeather(dt); }
    stepSimbang();
    stepFireworks(dt);
    render();
    updateAmbient();
    updateCounter();
    requestAnimationFrame(frame);
  }

  function offlineProgress() {
    const away = Math.min(OFFLINE_CAP, (Date.now() - S.lastSave) / 1000);
    if (away < 30 || C.nps <= 0) return;
    const gain = C.nps * away;
    earn(gain); S.playTime += away; S.runTime += away;
    modal('Habang wala ka…', `<p>While you were away for <b>${fmtTime(away)}</b>, your tindahan earned <b class="accent">${P(gain)}</b>.</p>` +
      (away >= OFFLINE_CAP ? '<p class="muted small">Offline earnings are capped at 8 hours.</p>' : ''),
      PF.ads ? [{ label: 'Salamat!' }, { label: '📺 Watch an ad: double it', cls: 'go', fn: () => {
        showAd('rewarded', () => { earn(gain); sfx.kaching(); toast(`<b>Doble!</b> +${P(gain)}`); updateUI(true); });
      } }] : [{ label: 'Salamat!', cls: 'go' }]);
  }

  // ================= boot =================
  $('#ad-boost').addEventListener('click', watchBoostAd);
  function boot() {
  load();
  restoreWeather();
  recalc();
  buildGens();
  applySettingsUI();
  if (S.clicks >= 5) { hintGone = true; $('#hint').remove(); }
  resize();
  new ResizeObserver(resize).observe(field);
  for (let i = 0; i < 3; i++) { spawnCustomer(); SC.cust[i].x = (Math.random() - 0.5) * SC.w / SC.k; }
  SC.t = 20; // start in the morning
  const dbgT = location.hash.match(/t=(\d+)/); if (dbgT) SC.t = Number(dbgT[1]);
  if (location.hash.includes('cover')) { document.body.classList.add('cover-mode'); resize(); }  // for rendering store-page art
  offlineProgress();
  if (PASKO) toast(`<b>Maligayang Pasko! 🎄</b> Christmas rush: +${PASKO_BONUS * 100}% income until 6 January.`);
  updateUI(true);

  setInterval(tick, 100);
  setInterval(() => updateUI(false), 200);
  setInterval(checkAchievements, 1000);
  setInterval(checkEnding, 1000);
  setInterval(() => { const p = paskoNow(); if (p !== PASKO) { PASKO = p; recalc(); updateUI(true); } }, 60000);
  setInterval(save, 15000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);
  requestAnimationFrame(frame);
  cgCall('loadingStop');
  cgCall('gameplayStart');
  }
  // the itch build boots right away; the CrazyGames build waits for the SDK first
  if (window.CrazyGames && window.CrazyGames.SDK) platformInit().then(boot); else boot();
})();
