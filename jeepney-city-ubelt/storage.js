// Living City preview. A complete snapshot is published by one atomic setItem.
// Legacy keys are read only inside this preview's namespace. Never clear the origin.
((root, factory) => {
  if (typeof module !== 'undefined') { module.exports = factory; return; }
  const path = new URL('.', location.href).pathname;
  const prefix = 'jc-preview/university-belt/' + encodeURIComponent(path) + '/' + (root.FULL ? 'full' : 'free') + '/v2/';
  const panel = document.querySelector('#storage-alert');
  function warn(reason) {
    panel.hidden = false;
    const fil = root.LANG === 'fil';
    panel.querySelector('span').textContent = ({
      invalid: fil ? 'Hindi mabasa ang save. Ligtas ang orihinal. Walang mase-save.' : 'This save needs recovery. The original is untouched. Progress is temporary.',
      stale: fil ? 'Nagbago ang save sa ibang tab. I-reload bago maglaro.' : 'Another tab changed this save. Reload before continuing.',
      blocked: fil ? 'Puno o naka-block ang storage. Hindi na-save ang progreso.' : 'Storage is full or blocked. Progress could not be saved.',
      import: fil ? 'Hindi wasto ang backup. Walang nabago.' : 'Invalid or newer backup. Your current save is unchanged.'
    })[reason];
    panel.querySelector('#recover-save').hidden = reason !== 'invalid';
    panel.querySelector('#rescue-save').hidden = reason === 'import' || (!root.FULL && reason !== 'invalid');
  }
  const store = root.CityStore = factory(() => root.localStorage, prefix, warn);
  const status=document.querySelector('#ub-save-status');
  function transfer(text){if(store.importFile(text)){status.textContent='Save copied. Reloading…';location.reload();}else status.textContent='That save could not be copied. Neither original nor current save was replaced.';}
  document.querySelector('#ub-copy').onclick=()=>{
    try {
      if(root.localStorage.getItem(prefix+'active')!==null&&!confirm('Replace your University Belt preview save with a copy? The Living City save will stay unchanged.'))return;
      const old='jc-preview/living-city/'+encodeURIComponent('/offline-games/jeepney-city-living-city/')+'/free/v2/';
      const item=root.localStorage.getItem(old+'active');
      if(!item){status.textContent='No Living City preview save found in this browser. You can import a backup file instead.';return;}
      const snap=JSON.parse(item);
      transfer(JSON.stringify({...snap,game:'jeepney-city',play:JSON.stringify(snap.play)}));
    }catch{status.textContent='Save storage is unavailable. The original has not changed.';}
  };
  document.querySelector('#ub-backup').onclick=()=>store.download(store.backup(),'jeepney-city-university-belt-save.json');
  document.querySelector('#ub-import').onchange=e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    if(f.size>262144){status.textContent='That file is too large to be a supported game backup.';return;}
    if(!confirm('Load a copy into this preview? This replaces this preview’s save only.'))return;
    f.text().then(transfer).catch(()=>status.textContent='Could not read the backup.');
  };
  panel.querySelector('#dismiss-save').onclick = () => { panel.hidden = true; };
  panel.querySelector('#recover-save').onclick = () => { if (store.restore()) location.reload(); };
  panel.querySelector('#rescue-save').onclick = () => store.download(store.rescue(), 'jeepney-city-recovery.json');
})(globalThis, (storage, prefix, warn) => {
  'use strict';
  const routes = ['bayan', 'plaza', 'terminal', 'probinsya'];
  const designs = ['plain', 'chrome', 'rainbow', 'flames', 'pasko', 'ave', 'beach'];
  const legacy = ['jeepcity-career-v1', 'jeepcity-v1', 'jeepcity-slots-v1', 'jeepcity-lang', 'jeepcity-muted'];
  function check(valid) { if (!valid) throw new Error('Invalid save'); }
  function record(x, keys) {
    check(x && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === Object.prototype);
    check(Object.keys(x).every(k => keys.includes(k)));
    return x;
  }
  function number(x, min = 0, max = Number.MAX_SAFE_INTEGER, integer = true) {
    check(Number.isFinite(x) && (!integer || Number.isSafeInteger(x)) && x >= min && x <= max);
    return x;
  }
  function bool(x = false) { check(typeof x === 'boolean'); return x; }
  function choice(x, options) { check(options.includes(x)); return x; }
  function flags(value = {}, names) {
    const result = {};
    for (const [k,v] of Object.entries(record(value, names))) result[k] = bool(v);
    return result;
  }
  function string(value = '', max) {
    check(typeof value === 'string' && value.length <= max && !/[\x00-\x1f]/.test(value));
    return value;
  }
  function parse(text) { return JSON.parse(stringJSON(text)); }
  function stringJSON(text) { check(typeof text === 'string' && text.length <= 262144); return text; }
  const amount = x => number(x, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, false);
  const field = (v, fallback) => v === undefined ? fallback : v;
  function wallet(p = {}) {
    record(p, ['money', 'konduktor']);
    return { money: amount(field(p.money, 0)), konduktor: bool(p.konduktor) };
  }
  function career(raw = {}) {
    record(raw, ['day','fuel','owned','paint','routes','route','mode','design','fleet','signs','tut','served','ach',
      'dayStart','routeId','designId','unlocks','freeRoute','service']);
    const owned = flags(raw.owned, ['long','tank','horn','leds','paint','second','own']);
    const fuel = x => number(x, 0, owned.tank ? 16 : 10, false);
    const fleet = number(field(raw.fleet, 0), 0, 5) || (owned.second ? 1 : 0);
    if (fleet) owned.second = true;
    const values = field(raw.routes, []);
    check(Array.isArray(values) && values.length <= routes.length);
    const unlocked = flags(raw.unlocks, routes);
    const open = routes.map((id,i) => bool(field(unlocked[id], bool(values[i]))));
    open[0] = true;
    const route = raw.routeId === undefined ? number(field(raw.route, 0), 0, 3) : routes.indexOf(choice(raw.routeId, routes));
    const design = raw.designId === undefined ? number(field(raw.design, 0), 0, 6) : designs.indexOf(choice(raw.designId, designs));
    check(open[route]);
    if (raw.route !== undefined) check(route === raw.route);
    if (raw.design !== undefined) check(design === raw.design);
    if (raw.unlocks !== undefined) check(values.every((v,i) => open[i] === v));
    const signs = record(field(raw.signs, {}), ['side','back']);
    const c = {
      day: number(field(raw.day, 1), 1), fuel: fuel(field(raw.fuel, 6)), owned, paint: number(field(raw.paint, 0)),
      routes: open, route, mode: choice(field(raw.mode, 'day'), ['day','night','sandbox']), design, fleet,
      signs: {side: string(signs.side, 28), back: string(signs.back, 28)}, tut: bool(raw.tut),
      served: number(field(raw.served, 0)), ach: flags(raw.ach, ['first','pax100','combo10','stars3','week','routes','rich','fleet','owner']),
      routeId: routes[route], designId: designs[design], unlocks: Object.fromEntries(routes.map((id,i) => [id,open[i]]))
    };
    // Optional since Phase 4. Older careers keep their original representation.
    if (raw.service !== undefined) {
      const { score, regulars } = record(raw.service, ['score', 'regulars']);
      check(Array.isArray(regulars) && regulars.length <= 6 && new Set(regulars).size === regulars.length);
      c.service = { score: number(score, 0, 100), regulars: regulars.map(id => number(id, 0, 47)) };
    }
    if (raw.freeRoute !== undefined) {
      c.freeRoute = choice(raw.freeRoute, routes.slice(0, 2));
      check(open[routes.indexOf(c.freeRoute)]);
    }
    if (raw.dayStart !== undefined) {
      const d = record(raw.dayStart, ['money','fuel','hired']);
      c.dayStart = { money: amount(d.money), fuel: fuel(d.fuel), hired: bool(d.hired) };
    }
    return c;
  }
  function slotMap(slots = {}) {
    const result = {};
    for (const [key,s] of Object.entries(record(slots, ['1','2','3']))) {
      record(s,['career','play','at']);
      result[key] = { career: JSON.stringify(career(parse(s.career))),
        play: JSON.stringify(wallet(s.play == null ? {} : parse(s.play))), at: number(field(s.at,0), 0, 8640000000000000) };
    }
    return result;
  }
  function validate(s) {
    record(s, ['schema','career','play','slots','lang','muted']);
    check(s.schema === 2 && s.career && s.play);
    return {schema: 2, career: career(s.career), play: wallet(s.play), slots: slotMap(s.slots),
      lang: choice(field(s.lang, 'en'), ['en','fil']), muted: bool(s.muted)};
  }
  function migrate([c,p,s,l,m]) {
    return validate({schema: 2, career: c === null ? {} : parse(c), play: p === null ? {} : parse(p),
      slots: s === null ? {} : parse(s), lang: l === null ? 'en' : l, muted: choice(m,[null,'0','1']) === '1'});
  }
  const fresh = () => migrate(legacy.map(() => null));
  const read = k => storage().getItem(prefix + k);
  const write = (k, text) => storage().setItem(prefix + k, text);
  let state = fresh(), active = null, locked = false, pending = null;
  function commit(candidate) {
    if (locked) { warn('invalid'); return false; }
    let next;
    try { next = validate(candidate); }
    catch { warn('invalid'); return false; }
    const text = JSON.stringify(next);
    try {
      if (read('active') !== active) { warn('stale'); return false; }
      if (active !== text) {
        pending = next;
        const old = active === null ? JSON.stringify(state) : active;
        write('staged', text);
        const staged = read('staged');
        check(staged === text && JSON.stringify(validate(parse(staged))) === text);
        write('previous', old);
        check(read('previous') === old && read('active') === active);
        write('active', text);
        active = text;
      }
      state = next;
      pending = null;
      return true;
    } catch { warn('blocked'); return false; }
  }
  // Quarantine corrupt data. Even a valid previous generation requires explicit recovery.
  try {
    active = read('active');
    const input = active === null ? legacy.map(read) : null;
    try {
      state = input ? migrate(input) : validate(parse(active));
      if (input && input.some(v => v !== null)) commit(state);
    } catch {
      locked = true;
      try { state = validate(parse(read('previous'))); } catch { /* Keep temporary defaults. */ }
      warn('invalid');
    }
  } catch { warn('blocked'); }
  function restore() {
    if (!locked) return false;
    try {
      const previous = validate(parse(read('previous')));
      check(read('active') === active && active !== null);
      write('rejected', active);
      check(read('rejected') === active);
      const recovered = JSON.stringify(previous);
      write('active', recovered);
      active = recovered; state = previous; locked = false;
      return true;
    } catch { warn('invalid'); return false; }
  }
  // Live numeric indexes remain compatible with the original simulation. Durable IDs are
  // rebuilt from them at save time. A free session may select its own day route separately.
  function open(full) {
    const c = JSON.parse(JSON.stringify(state.career));
    delete c.unlocks; delete c.routeId; delete c.designId;
    if (!full) {
      if (c.route > 1) c.route = routes.indexOf(c.freeRoute || 'bayan');
      c.mode = 'day'; c.design = 0; c.fleet = Math.min(1, c.fleet);
    }
    if (!c.tut) c.mode = 'day';
    return c;
  }
  function snapshot(c, play, full) {
    const copy = {...c};
    if (!full) {
      const old = state.career;
      if (old.route > 1) { copy.freeRoute = routes[c.route]; copy.route = old.route; }
      copy.mode = old.mode; copy.design = old.design; copy.fleet = Math.max(old.fleet, c.fleet);
    }
    return { ...state, career: copy, play };
  }
  function importFile(text) {
    try {
      const file = record(parse(text), ['game','schema','career','play','slots','lang','muted']);
      check(file.game === 'jeepney-city' && file.career && Object.keys(file.career).length);
      check(file.schema === undefined || [1,2].includes(file.schema));
      const play = file.play == null ? {} : parse(file.play);
      return commit(validate({...state, career: file.career, play,
        slots: field(file.slots,state.slots), lang: field(file.lang,state.lang), muted: field(file.muted,state.muted)}));
    } catch { warn('import'); return false; }
  }
  function backup(s = state) { return {...s, game: 'jeepney-city', play: JSON.stringify(s.play)}; }
  function rescue() {
    if (!locked) return backup(pending || state);
    try { return {active, original: Object.fromEntries(legacy.map(key => [key,read(key)])), previous: read('previous')}; }
    catch { return {active}; }
  }
  function download(data, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], {type:'application/json'}));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return {open, snapshot, commit, restore, rescue, download, backup, importFile, warn,
    get data() { return state; },
    preference: change => commit({...state, ...change}),
    reset: () => commit({...state, career: {}, play: {}})};
});
