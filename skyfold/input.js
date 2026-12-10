// Skyfold input: keyboard, pointer-locked mouse, wheel and standard-mapping gamepads.
// read() gives one snapshot per physics step; edges (jump, drop) are kept until a step consumes them.
window.INPUT = (() => {
  const keys = {}, edge = {};
  let mdx = 0, mdy = 0, wheel = 0, last = 'kb', padPrev = [];
  const I = { keys, fakePad: null, locked: false, onPause: null, onAny: null, last: () => last };
  const KEYMAP = { Space: 'jump', KeyC: 'drop', ControlLeft: 'drop', ControlRight: 'drop', Escape: 'pause' };

  addEventListener('keydown', e => {
    if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    if (!e.repeat) { keys[e.code] = true; const k = KEYMAP[e.code]; if (k) edge[k] = true; }
    last = 'kb'; I.onAny && I.onAny(e.code);
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  addEventListener('mousemove', e => { if (I.locked) { mdx += e.movementX; mdy += e.movementY; last = 'kb'; } });
  addEventListener('wheel', e => { wheel += Math.sign(e.deltaY); }, { passive: true });
  document.addEventListener('pointerlockchange', () => {
    I.locked = !!document.pointerLockElement;
    if (!I.locked && I.onPause) I.onPause();
  });
  I.lock = el => { try { const p = el.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no pointer lock (headless) */ } };
  I.unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };

  const dz = (x, y, d = 0.18) => { const m = Math.hypot(x, y); if (m < d) return [0, 0]; const s = Math.min(1, (m - d) / (1 - d)) / m; return [x * s, y * s]; };
  function pad() {
    if (I.fakePad) return I.fakePad;
    const ps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of ps) if (p && p.connected && p.mapping === 'standard') return p;
    for (const p of ps) if (p && p.connected) return p;
    return null;
  }
  const btn = (p, i) => { const b = p.buttons[i]; return !!b && (typeof b === 'object' ? b.pressed || b.value > 0.5 : b > 0.5); };

  // one snapshot for a physics step (dt in s for stick look)
  I.read = () => {
    let ax = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    let ay = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const m = Math.hypot(ax, ay); if (m > 1) { ax /= m; ay /= m; }
    let sprint = !!(keys.ShiftLeft || keys.ShiftRight), jumpHeld = !!keys.Space, lookX = 0, lookY = 0;
    const p = pad();
    if (p) {
      const a = p.axes || [], [lx, ly] = dz(a[0] || 0, a[1] || 0), [rx, ry] = dz(a[2] || 0, a[3] || 0);
      const b = i => btn(p, i), now = [b(0), b(1), b(9), b(10) || b(7)];
      if (lx || ly || rx || ry || now.some(Boolean)) last = 'pad';
      if (lx || ly) { ax = lx; ay = -ly; }
      lookX = rx; lookY = ry;
      if (now[0] && !padPrev[0]) edge.jump = true;
      if (now[1] && !padPrev[1]) edge.drop = true;
      if (now[2] && !padPrev[2]) edge.pause = true;
      jumpHeld = jumpHeld || now[0]; sprint = sprint || now[3];
      padPrev = now;
    }
    return { ax, ay, sprint, jumpHeld, jump: !!edge.jump, drop: !!edge.drop, lookX, lookY };
  };
  I.consume = () => { edge.jump = edge.drop = false; };
  I.takePause = () => { const p = !!edge.pause; edge.pause = false; return p; };
  I.mouse = () => { const r = [mdx, mdy, wheel]; mdx = mdy = wheel = 0; return r; };
  I.press = k => { edge[k] = true; };   // test hook
  I.clear = () => { for (const k in keys) keys[k] = false; for (const k in edge) edge[k] = false; I.fakePad = null; };
  return I;
})();
