// Skyfold save export and import (John, 2026-12-10: itch web games can lose browser storage).
// A save code is text: SKYFOLD<fmt>[z]:<base64url>.<checksum>. 'z' means deflate-compressed (CompressionStream);
// the downloaded file holds the same text, so a file and a pasted code import the same way.
// The payload is { game: 'skyfold', fmt, at, slots: [{ slot, name, look, prog, test, t }] }; MIGRATE upgrades older formats.
window.SAVES = (() => {
  const FMT = 1, GAME = 'skyfold', $ = s => document.querySelector(s);
  const MIGRATE = {   // MIGRATE[n] turns a format-n payload into format n+1 (none yet)
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- encoding ----------
  const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
  const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const pipe = async (bytes, Stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer());
  const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

  function payload(slots) {
    return { game: GAME, fmt: FMT, at: new Date().toISOString(), slots: slots.map(([i, s]) => ({ slot: i, name: s.name, look: s.look, prog: s.prog, test: !!s.test, t: s.t || 0 })) };
  }
  function encodeSync(obj) { const json = JSON.stringify(obj); return `SKYFOLD${FMT}:${b64(new TextEncoder().encode(json))}.${hash(json)}`; }
  async function encode(obj) {
    if (!canZip()) return encodeSync(obj);
    const json = JSON.stringify(obj);
    try { return `SKYFOLD${FMT}z:${b64(await pipe(new TextEncoder().encode(json), CompressionStream))}.${hash(json)}`; } catch (e) { return encodeSync(obj); }
  }
  // returns { ok, data } or { ok: false, err } in plain words; never throws
  function check(json, sum) {
    if (sum && hash(json) !== sum) return { ok: false, err: 'This save is damaged (the check doesn’t match). Copy the whole code again, or use the file.' };
    let d; try { d = JSON.parse(json); } catch (e) { return { ok: false, err: 'This doesn’t look like a Skyfold save.' }; }
    if (!d || d.game !== GAME || !Array.isArray(d.slots)) return { ok: false, err: 'This doesn’t look like a Skyfold save.' };
    let f = +d.fmt || 1;
    if (f > FMT) return { ok: false, err: 'This save comes from a newer version of Skyfold. Update the game first.' };
    while (f < FMT) { if (!MIGRATE[f]) return { ok: false, err: 'This save is too old to read.' }; d = MIGRATE[f](d); f++; }
    const slots = d.slots.filter(s => s && typeof s === 'object' && typeof s.name === 'string').slice(0, 4);
    if (!slots.length) return { ok: false, err: 'There are no characters in this save.' };
    return { ok: true, data: { ...d, fmt: FMT, slots } };
  }
  const parse = text => {
    const t = String(text || '').replace(/\s+/g, '');
    if (!t) return { err: 'Paste a save code or pick a save file first.' };
    if (t[0] === '{') return { json: String(text) };   // a plain JSON file also works
    const m = /^SKYFOLD(\d+)(z?):([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(t);
    if (!m) return { err: 'This doesn’t look like a Skyfold save code. It starts with SKYFOLD.' };
    return { z: m[2] === 'z', body: m[3], sum: m[4] };
  };
  function decodeSync(text) {
    const p = parse(text); if (p.err) return { ok: false, err: p.err }; if (p.json) return check(p.json);
    if (p.z) return { ok: false, err: 'Compressed code: use decode() (async).' };
    try { return check(new TextDecoder().decode(unb64(p.body)), p.sum); } catch (e) { return { ok: false, err: 'This save is damaged. Copy the whole code again, or use the file.' }; }
  }
  async function decode(text) {
    const p = parse(text); if (p.err) return { ok: false, err: p.err }; if (p.json) return check(p.json);
    if (p.z && !canZip()) return { ok: false, err: 'This browser can’t open compressed codes. Try the save file, or a newer browser.' };
    try { const raw = unb64(p.body); return check(new TextDecoder().decode(p.z ? await pipe(raw, DecompressionStream) : raw), p.sum); }
    catch (e) { return { ok: false, err: 'This save is damaged. Copy the whole code again, or use the file.' }; }
  }

  // ---------- the screen (title and pause menu) ----------
  let hooks = { before: () => {}, after: () => {}, playing: () => false }, U = null;
  const el = () => $('#saves'), D = () => CHARS.data();
  const who = s => `${esc(s.name)} <small>Lv ${esc(String((s.prog && s.prog.lv) || 1))}${s.test ? ' · test' : ''}</small>`;
  function open() {
    hooks.before();   // the game saves first, so an export carries the latest progress
    U = { tab: 'export', code: '', file: '', msg: '', err: '', got: null, arm: -1 }; el().hidden = false; draw();
  }
  function close() { if (!U) return; U = null; el().hidden = true; hooks.after(); }
  const isOpen = () => !!U;
  function draw() {
    if (!U) return; const d = D(), have = d.slots.map((s, i) => [i, s]).filter(x => x[1]);
    let h = `<h2>Save backup</h2><p class="bnote">Browser saves can be lost (cleared data, private tabs, some web game hosts). Keep a backup file or code.</p>
      <div class="seg"><button data-tab="export" class="${U.tab === 'export' ? 'on' : ''}">Export</button><button data-tab="import" class="${U.tab === 'import' ? 'on' : ''}">Import</button></div>`;
    if (U.tab === 'export') {
      h += have.length ? `<div class="svlist">${have.map(([i, s]) => `<button class="svrow" data-exp="${i}">${who(s)}<span>Export</span></button>`).join('')}
        <button class="svrow all" data-exp="all"><b>All characters (${have.length})</b><span>Export</span></button></div>` : '<p class="bnote">No characters yet.</p>';
      if (U.code) h += `<p class="bnote">${esc(U.msg)}</p><textarea id="sv-code" readonly rows="4">${esc(U.code)}</textarea>
        <div class="svbtns"><button class="primary" data-do="copy">Copy code</button><button class="ghostbtn" data-do="dl">Download file</button>${navigator.canShare ? '<button class="ghostbtn" data-do="share">Share</button>' : ''}</div>`;
    } else if (!U.got) {
      h += `<p class="bnote">Paste a save code, or pick a save file.</p><textarea id="sv-in" rows="4" placeholder="SKYFOLD1…">${esc(U.code)}</textarea>
        <div class="svbtns"><button class="primary" data-do="read">Check code</button><label class="ghostbtn svfile">Pick file<input id="sv-file" type="file" accept=".txt,.json,.skyfold,text/plain,application/json"></label></div>`;
    } else {
      const g = U.got.slots;
      h += `<p class="bnote">Found ${g.length} character${g.length > 1 ? 's' : ''}: ${g.map(s => esc(s.name)).join(', ')}. ${g.length > 1 ? 'Pick where each goes, or put them back in their own slots.' : 'Pick a slot for it.'}</p>`;
      h += g.map((s, k) => `<div class="svpick"><b>${who(s)}</b><div class="svslots">${d.slots.map((o, i) => { const key = k * 10 + i, armed = U.arm === key;
        return `<button data-to="${k}:${i}" class="${o ? 'used' : ''} ${armed ? 'arm' : ''}">${armed ? `Replace ${esc(o.name)}?` : `Slot ${i + 1}${o ? ': ' + esc(o.name) : ': empty'}`}</button>`; }).join('')}</div></div>`).join('');
      if (g.length > 1) h += `<button class="ghostbtn ${U.arm === 99 ? 'arm' : ''}" data-do="all">${U.arm === 99 ? 'Replace those slots? Press again' : 'Put all back in their own slots'}</button>`;
      h += '<button class="ghostbtn" data-do="again">Use a different save</button>';
    }
    if (U.err) h += `<p class="sverr">${esc(U.err)}</p>`; else if (U.tab === 'import' && U.msg) h += `<p class="svok">${esc(U.msg)}</p>`;
    h += '<button class="ghostbtn" data-do="close">Close</button>';
    el().querySelector('.panel').innerHTML = h;
  }
  const fname = got => `skyfold-${got.slots.length > 1 ? 'all' : got.slots[0].name.replace(/[^\w-]+/g, '_')}-${new Date().toISOString().slice(0, 10)}.txt`;
  // A newer action or a closed dialog invalidates pending browser callbacks.
  function beginAction() {
    const action = U.action = {};
    return () => U && U.action === action;
  }
  async function onClick(e) {
    const b = e.target.closest('button'); if (!b || !U) return; const d = b.dataset, current = beginAction(); AUDIO.play('click');
    if (d.tab) { U.tab = d.tab; U.code = ''; U.err = ''; U.msg = ''; U.got = null; U.arm = -1; draw(); return; }
    if (d.exp !== undefined) {
      const all = D().slots.map((s, i) => [i, s]).filter(x => x[1]), pick = d.exp === 'all' ? all : all.filter(x => x[0] === +d.exp);
      const obj = payload(pick), code = await encode(obj);
      if (!current()) return;
      U.obj = obj; U.code = code; U.err = '';
      U.msg = `${pick.length > 1 ? 'All characters' : pick[0][1].name}: copy the code somewhere safe, or download the file.`; draw(); return;
    }
    if (d.do === 'close') { close(); return; }
    if (d.do === 'copy') { const ta = $('#sv-code'); let ok = false; try { await navigator.clipboard.writeText(U.code); ok = true; } catch (er) { if (!current()) return; ta.select(); try { ok = document.execCommand('copy'); } catch (er2) { ok = false; } }
      if (!current()) return;
      U.msg = ok ? 'Copied. Paste it into a note or a message to yourself.' : 'Select the code and copy it by hand.'; draw(); return; }
    if (d.do === 'dl' || d.do === 'share') {
      const blob = new Blob([U.code], { type: 'text/plain' }), name = fname(U.obj);
      if (d.do === 'share') { try { const f = new File([blob], name, { type: 'text/plain' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Skyfold save' }); return; } } catch (er) { return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      U.msg = `Saved ${name}. On a phone it is in Downloads or Files.`; draw(); return;
    }
    if (d.do === 'read') { U.code = $('#sv-in').value; await read(U.code, current); return; }
    if (d.do === 'again') { U.got = null; U.code = ''; U.err = ''; U.msg = ''; U.arm = -1; draw(); return; }
    if (d.do === 'all') {
      if (U.arm !== 99) { U.arm = 99; draw(); return; }
      const entries = U.got.slots.map((s, k) => [Number.isInteger(s.slot) && s.slot >= 0 && s.slot < 4 ? s.slot : k, s]);
      if (put(entries)) done();
      return;
    }
    if (d.to) {
      const [k, i] = d.to.split(':').map(Number), key = k * 10 + i;
      if (D().slots[i] && U.arm !== key) { U.arm = key; draw(); return; }   // ask before overwriting
      if (!put([[i, U.got.slots[k]]])) return;
      U.got.slots.splice(k, 1); U.arm = -1;
      if (!U.got.slots.length) done(); else { U.msg = 'Imported. Pick a slot for the next one.'; draw(); }
    }
  }
  function put(entries) {
    U.arm = -1;
    U.err = '';
    if (!CHARS.importSlots(entries)) {
      U.err = 'Import failed. Check browser storage and try again. Your characters are unchanged.';
      draw();
      return false;
    }
    if (hooks.playing() && entries.some(([i]) => i === D().active)) {
      location.reload();
      return false;
    }
    CHARS.list();
    return true;
  }
  function done() { U.got = null; U.code = ''; U.err = ''; U.arm = -1; U.msg = 'Imported. Pick the character on the title screen.'; draw(); }
  async function read(text, current) { const r = await decode(text); if (!current()) return; if (r.ok) { U.got = r.data; U.err = ''; U.msg = ''; } else { U.got = null; U.err = r.err; } U.arm = -1; draw(); }
  function onChange(e) {
    if (e.target.id !== 'sv-file' || !U) return; const f = e.target.files && e.target.files[0]; if (!f) return;
    const current = beginAction();
    if (f.size > 2e6) { U.err = 'That file is too big to be a Skyfold save.'; draw(); return; }
    const fr = new FileReader(); fr.onload = () => { if (!current()) return; U.code = String(fr.result || ''); read(U.code, current); }; fr.onerror = () => { if (!current()) return; U.err = 'That file could not be read.'; draw(); }; fr.readAsText(f);
  }
  function bind(h) {
    hooks = { ...hooks, ...h };
    const s = el(); s.addEventListener('click', onClick); s.addEventListener('change', onChange);
    for (const ev of ['pointerdown', 'keydown', 'keyup']) s.addEventListener(ev, e => e.stopPropagation());   // typing a code never moves the Novice
  }
  return { FMT, MIGRATE, payload, encode, encodeSync, decode, decodeSync, hash, open, close, isOpen, bind, draw };
})();
