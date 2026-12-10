// Menu navigation: arrows / D-pad / left stick move focus between buttons on any open screen, Enter or A presses,
// B closes. A short tick sounds on focus change. Re-focuses after a screen redraws (the panels are rebuilt with innerHTML).
(() => {
  const SEL = 'button:not(:disabled):not([hidden]), input:not([type=hidden]):not(:disabled), select:not(:disabled), textarea:not(:disabled), label.svfile input';
  const $ = s => document.querySelector(s);
  let last = null;
  function top() { const all = [...document.querySelectorAll('.screen:not([hidden])')]; if (!all.length) return null; return all.sort((a, b) => (+getComputedStyle(b).zIndex || 0) - (+getComputedStyle(a).zIndex || 0))[0]; }
  function items(root) { return [...root.querySelectorAll(SEL)].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden]'); }); }
  function tick() { try { if (window.AUDIO && AUDIO.add && !tick.added) { tick.added = 1; AUDIO.add('mtick', () => { const t = AUDIO.fx && AUDIO.fx.tone; if (t) t({ type: 'triangle', f: 820, f2: 980, dur: 0.035, gain: 0.03, bus: 'ui' }); }); } AUDIO.play('mtick'); } catch (e) {} }
  function focusEl(e, snd) { if (!e) return; e.focus({ preventScroll: false }); e.scrollIntoView && e.scrollIntoView({ block: 'nearest' }); last = e; if (snd) tick(); }
  function move(dx, dy) {
    const root = top(); if (!root) return false; const list = items(root); if (!list.length) return false;
    const cur = list.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) { const pref = list.filter(b => !b.classList.contains('bx')); focusEl(pref.find(b => b.classList.contains('primary')) || pref[0] || list[0], true); return true; }
    const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2; let best = null, bs = 1e9;
    for (const e of list) { if (e === cur) continue; const r = e.getBoundingClientRect(), x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy;
      const along = dx ? x * dx : y * dy, across = dx ? Math.abs(y) : Math.abs(x); if (along <= 2) continue; const s = along + across * 2.2; if (s < bs) { bs = s; best = e; } }
    if (!best) { // wrap vertically: down from the last goes to the first
      if (dy) best = dy > 0 ? list[0] : list[list.length - 1]; else return true; }
    focusEl(best, true); return true;
  }
  function back() { const root = top(); if (!root) return; const b = root.querySelector('[data-do=close], .bx') || (root.id === 'pause' ? $('#resume') : null); if (b) b.click(); }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.body.classList.contains('jobsopen')) return;
    const root = top(); if (!root) return; const a = document.activeElement, tag = a && a.tagName;
    if (tag === 'TEXTAREA' || (tag === 'INPUT' && /text|search/.test(a.type || 'text'))) return;
    const range = tag === 'INPUT' && a.type === 'range' || tag === 'SELECT';
    const m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if (m && !(range && m[0])) { if (move(m[0], m[1])) { e.preventDefault(); e.stopPropagation(); } }
    else if (e.code === 'Tab') { setTimeout(() => { if (document.activeElement !== last) { last = document.activeElement; tick(); } }, 0); }
  }, true);
  // hover tick
  document.addEventListener('mouseover', e => { const t = e.target.closest && e.target.closest('.screen button:not(:disabled), .screen .bit'); if (t && t !== mouseover.last) { mouseover.last = t; tick(); } });
  function mouseover() {}
  // keep focus inside the open screen: after a redraw, put it back on the same index
  const seen = new WeakMap();
  new MutationObserver(() => {
    const root = top(); if (!root) { last = null; return; }
    const a = document.activeElement; if (a && root.contains(a) && a.isConnected) return;
    const list = items(root); if (!list.length) return;
    const idx = Math.min(seen.get(root) || 0, list.length - 1);
    if (document.body.classList.contains('touch') && !last) return;   // do not pop a focus ring on touch screens
    const pref = list.filter(b => !b.classList.contains('bx')); focusEl(!last && pref.find(b => b.classList.contains('primary')) || (seen.get(root) === undefined ? pref[0] : list[idx]) || list[0], false);
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('focusin', e => { const root = top(); if (root && root.contains(e.target)) seen.set(root, Math.max(0, items(root).indexOf(e.target))); });
  // gamepad: D-pad / left stick, A press, B back
  let prev = [], hold = 0, cool = 0;
  function poll(t) {
    requestAnimationFrame(poll);
    const root = top(); if (!root || document.body.classList.contains('jobsopen') || !navigator.getGamepads) { prev = []; return; }
    const p = [...navigator.getGamepads()].find(x => x && x.connected); if (!p) return;
    const b = i => !!(p.buttons[i] && p.buttons[i].pressed), ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const dir = b(12) ? [0, -1] : b(13) ? [0, 1] : b(14) ? [-1, 0] : b(15) ? [1, 0] : Math.abs(ax) > .6 || Math.abs(ay) > .6 ? (Math.abs(ax) > Math.abs(ay) ? [Math.sign(ax), 0] : [0, Math.sign(ay)]) : null;
    if (dir) { if (t > cool) { const a = document.activeElement; if (a && a.type === 'range' && dir[0]) { a.value = +a.value + dir[0] * (+a.step || 1); a.dispatchEvent(new Event('input', { bubbles: true })); a.dispatchEvent(new Event('change', { bubbles: true })); tick(); } else move(dir[0], dir[1]); cool = t + (hold ? 140 : 320); hold = 1; } } else { hold = 0; cool = 0; }
    if (b(0) && !prev[0]) { const a = document.activeElement; if (a && root.contains(a) && a.click) a.click(); else move(0, 1); }
    if (b(1) && !prev[1]) back();
    prev = p.buttons.map(x => x.pressed);
    document.body.classList.remove('nopadhint');
  }
  requestAnimationFrame(poll);
  // input hint bar on pad/keyboard (hidden on touch): added to the panels that have a close or resume button
  window.MENU = { move, back, top };
})();
