// Input: keyboard + mouse, gamepad, and touch (floating left stick, drag-to-look on the other side, context buttons).
// Produces a per-frame state { x, y, flap, ascend, descend, sprint, lookX, lookY, zoom, looking } and discrete actions.
const $ = id => document.getElementById(id);

export class Input {
  constructor(canvas, onAction) {
    this.I = { x: 0, y: 0, flap: false, ascend: false, descend: false, sprint: false, lookX: 0, lookY: 0, zoom: 1, looking: false };
    this.keys = {}; this.on = onAction; this.sens = 1; this.invertY = false; this.stick = { id: null, x: 0, y: 0 }; this.look = { id: null }; this.held = { primary: false, up: false, down: false };
    this.pads = false; this.padPrev = [];
    addEventListener('keydown', e => {
      if (e.target.closest?.('input,select,textarea') || e.ctrlKey || e.metaKey) return;
      const k = e.code; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
      if (e.repeat) return; this.keys[k] = true;
      const map = { Space: 'primary-down', KeyE: 'land', KeyQ: 'alt', KeyR: 'call', KeyF: 'sense', KeyG: 'vision', KeyO: 'autopilot', KeyC: 'camera', KeyV: 'first', KeyP: 'photo', KeyM: 'menu', Escape: 'escape', KeyT: 'time', KeyH: 'hideui', KeyL: 'ground' };
      if (map[k]) this.on(map[k]);
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; if (e.code === 'Space') this.on('primary-up'); });
    addEventListener('blur', () => { this.keys = {}; this.held.primary = false; this.on('primary-up'); });
    // pointer: left half (or right half for left-handed) = stick, other side = look
    canvas.addEventListener('pointerdown', e => {
      const lefty = document.body.classList.contains('lefty'), stickSide = e.pointerType === 'touch' && (lefty ? e.clientX > innerWidth * 0.55 : e.clientX < innerWidth * 0.45);
      if (stickSide && this.stick.id === null) { this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }; this.showStick(e.clientX, e.clientY, 0, 0); }
      else if (this.look.id === null) { this.look = { id: e.pointerId, px: e.clientX, py: e.clientY, t: performance.now(), moved: 0 }; this.I.looking = true; }
      try { canvas.setPointerCapture(e.pointerId); } catch { }
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerId === this.stick.id) { const R = 52, dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy, d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
        this.stick.x = dx * k / R; this.stick.y = -dy * k / R; this.showStick(this.stick.ox, this.stick.oy, dx * k, dy * k); }
      else if (e.pointerId === this.look.id) { const dx = e.clientX - this.look.px, dy = e.clientY - this.look.py; this.look.px = e.clientX; this.look.py = e.clientY; this.look.moved += Math.abs(dx) + Math.abs(dy);
        this.I.lookX += dx * this.sens; this.I.lookY += dy * this.sens * (this.invertY ? -1 : 1); }
    });
    const end = e => {
      if (e.pointerId === this.stick.id) { this.stick = { id: null, x: 0, y: 0 }; $('stickBase').classList.remove('on'); }
      if (e.pointerId === this.look.id) { if (this.look.moved < 8 && performance.now() - this.look.t < 300) this.on('tap', { x: e.clientX, y: e.clientY }); this.look = { id: null }; this.I.looking = false; }
    };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', e => { this.I.zoom *= Math.exp(e.deltaY * 0.001); e.preventDefault(); }, { passive: false });
    // two-finger pinch zoom
    const touches = new Map(); let pinch = 0;
    canvas.addEventListener('touchmove', e => { if (e.touches.length === 2) { const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) this.I.zoom *= pinch / d; pinch = d; } else pinch = 0; }, { passive: true });
    canvas.addEventListener('touchend', () => { pinch = 0; }, { passive: true });
    // hold buttons (FLAP, up, down)
    const hold = (id, key, down, up) => { const el = $(id); if (!el) return;
      el.addEventListener('pointerdown', e => { e.preventDefault(); this.held[key] = true; down?.(); try { el.setPointerCapture(e.pointerId); } catch { } el.classList.add('held'); });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { if (!this.held[key]) return; this.held[key] = false; up?.(); el.classList.remove('held'); }); };
    hold('bPrimary', 'primary', () => this.on('primary-down'), () => this.on('primary-up'));
    hold('bUp', 'up'); hold('bDown', 'down');
    for (const [id, a] of [['bLand', 'land'], ['bAlt', 'alt'], ['bCall', 'call'], ['bSense', 'sense'], ['bCam', 'camera'], ['bVision', 'vision'], ['bAuto', 'autopilot'], ['bMenu', 'menu'], ['bPhoto', 'photo']]) { const el = $(id); if (el) el.addEventListener('click', e => { e.preventDefault(); this.on(a); }); }
    addEventListener('gamepadconnected', () => { this.pads = true; });
  }
  showStick(x, y, dx, dy) { const b = $('stickBase'); b.classList.add('on'); b.style.left = x + 'px'; b.style.top = y + 'px'; $('stickNub').style.transform = `translate(${dx}px,${dy}px)`; }
  read() {
    const k = this.keys, I = this.I;
    let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    I.analog = false;
    if (this.stick.id !== null) { x += this.stick.x; y += this.stick.y; I.analog = true; }
    I.flap = !!k.Space || this.held.primary; I.ascend = this.held.up || !!k.PageUp; I.descend = this.held.down || !!k.PageDown; I.sprint = !!(k.ShiftLeft || k.ShiftRight);
    if (this.pads && navigator.getGamepads) for (const p of navigator.getGamepads()) { if (!p) continue;
      const dz = v => Math.abs(v) < 0.15 ? 0 : v; x += dz(p.axes[0]); y -= dz(p.axes[1]); if (dz(p.axes[0]) || dz(p.axes[1])) I.analog = true; I.lookX += dz(p.axes[2] || 0) * 14 * this.sens; I.lookY += dz(p.axes[3] || 0) * 10 * this.sens; I.looking = I.looking || Math.abs(dz(p.axes[2] || 0)) > 0;
      const b = p.buttons.map(b => b.pressed), was = this.padPrev; I.flap = I.flap || b[0]; I.ascend = I.ascend || b[5]; I.descend = I.descend || b[4];
      const edge = (i, a) => { if (b[i] && !was[i]) this.on(a); }; edge(0, 'primary-down'); if (!b[0] && was[0]) this.on('primary-up'); edge(1, 'land'); edge(2, 'alt'); edge(3, 'camera'); edge(9, 'menu'); edge(8, 'photo');
      this.padPrev = b; }
    I.x = Math.max(-1, Math.min(1, x)); I.y = Math.max(-1, Math.min(1, y));
    return I;
  }
  consume() { this.I.lookX = this.I.lookY = 0; this.I.zoom = 1; }
}
