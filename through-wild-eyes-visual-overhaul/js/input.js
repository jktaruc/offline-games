// Input: keyboard + mouse, gamepad, and touch (floating left stick, drag-to-look on the other side, context buttons).
// Produces a per-frame state { x, y, flap, ascend, descend, sprint, lookX, lookY, zoom, looking } and discrete actions.
const $ = (id) => document.getElementById(id);

export class Input {
  constructor(canvas, onAction) {
    this.I = {
      x: 0,
      y: 0,
      flap: false,
      ascend: false,
      descend: false,
      sprint: false,
      lookX: 0,
      lookY: 0,
      zoom: 1,
      looking: false,
    };
    this.keys = {};
    this.on = onAction;
    this.sens = 1;
    this.invertY = false;
    this.stick = { id: null, x: 0, y: 0 };
    this.look = { id: null };
    this.held = { primary: false, up: false, down: false };
    let sensitivity = 1;
    this.prefs = globalThis.TWE?.exhibit ? {
      get: () => ({ sensitivity }),
      set(change) {
        if (Number.isFinite(change.sensitivity)) sensitivity = Math.max(.65, Math.min(1.45, change.sensitivity));
        return { sensitivity };
      },
    } : RoninMobileInput.preferences('through-wild-eyes-visual-overhaul');
    this.steering = this.prefs.get().sensitivity;
    this.pads = false;
    this.padPrev = [];
    addEventListener('keydown', (e) => {
      if (globalThis.TWE?.exhibit && (!TWE.started || e.target.closest?.('#stationPanel,#stationCover'))) return;
      if (
        e.target.closest?.('input,select,textarea,[contenteditable]') ||
        (e.code !== 'Escape' &&
          (document.querySelector('.sheet.on') ||
            (e.code === 'Space' && e.target.closest?.('button:focus-visible')))) ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      const k = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
      if (e.repeat) return;
      this.keys[k] = true;
      const map = {
        Space: 'primary-down',
        KeyE: 'land',
        KeyQ: 'alt',
        KeyR: 'call',
        KeyF: 'sense',
        KeyG: 'vision',
        KeyO: 'autopilot',
        KeyC: 'camera',
        KeyV: 'first',
        KeyP: 'photo',
        KeyM: 'menu',
        Escape: 'escape',
        KeyT: 'time',
        KeyH: 'hideui',
        KeyL: 'ground',
      };
      if (map[k]) this.on(map[k]);
    });
    addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'Space') this.on('primary-up');
    });
    // Keep stick ownership separate from the contacts used to orbit and zoom.
    const orbit = new Map(),
      base = $('stickBase');
    let span = 0;
    const release = (e, cancelled) => {
      if (e.pointerId === this.stick.id) {
        this.stick = { id: null, x: 0, y: 0 };
        base.classList.remove('on');
        base.style.left = base.style.top = $('stickNub').style.transform = '';
      }
      const p = orbit.get(e.pointerId);
      if (!p) return;
      orbit.delete(e.pointerId);
      span = 0;
      this.I.looking = !!orbit.size;
      if (!cancelled && p.moved < 8 && performance.now() - p.t < 300)
        this.on('tap', { x: e.clientX, y: e.clientY });
    };
    const drag = (e) => {
      if (e.pointerId === this.stick.id) {
        const s = this.stick,
          d = RoninMobileInput.joystick(e.clientX - s.ox, e.clientY - s.oy, 50, this.steering, 0.06);
        s.x = d.x;
        s.y = -d.y;
        this.showStick(s.ox, s.oy, d.x * 44, d.y * 44);
        return;
      }
      const p = orbit.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      p.moved += Math.abs(dx) + Math.abs(dy);
      if (orbit.size === 2) {
        const [a, b] = orbit.values(),
          d = Math.max(4, Math.hypot(a.x - b.x, a.y - b.y));
        if (span) this.I.zoom *= span / d;
        span = d;
      } else {
        this.I.lookX += dx * this.sens;
        this.I.lookY += dy * this.sens * (this.invertY ? -1 : 1);
      }
    };
    RoninMobileInput.bindPointers(canvas, {
      down: (e) => {
        const r = base.getBoundingClientRect(),
          cx = r.left + r.width / 2,
          cy = r.top + r.height / 2;
        const near = r.width && Math.hypot(e.clientX - cx, e.clientY - cy) < r.width * 0.62;
        const lefty = document.body.classList.contains('lefty');
        const side = lefty ? e.clientX > innerWidth * 0.55 : e.clientX < innerWidth * 0.45;
        if (
          !document.body.classList.contains('photo') &&
          !document.body.classList.contains('watching') &&
          this.stick.id === null &&
          (near || (!orbit.size && side && e.pointerType === 'touch' && e.clientY > innerHeight * 0.45))
        ) {
          this.stick = { id: e.pointerId, ox: near ? cx : e.clientX, oy: near ? cy : e.clientY, x: 0, y: 0 };
          drag(e);
        } else {
          if (orbit.size >= 2) return false;
          orbit.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 });
          this.I.looking = true;
          if (orbit.size === 2) {
            const [a, b] = orbit.values();
            a.moved = b.moved = Infinity;
            span = Math.hypot(a.x - b.x, a.y - b.y);
          }
        }
      },
      move: drag,
      up: (e) => release(e, false),
      cancel: (e) => release(e, true),
    });
    canvas.addEventListener(
      'wheel',
      (e) => {
        this.I.zoom *= Math.exp(e.deltaY * 0.001);
        e.preventDefault();
      },
      { passive: false },
    );
    const hold = (id, key, down, up) => {
      const el = $(id),
        ids = new Set();
      const end = (e, reason) => {
        ids.delete(e.pointerId);
        if (ids.size) return;
        this.held[key] = false;
        el.classList.remove('held');
        if (!reason) up?.();
      };
      RoninMobileInput.bindPointers(el, {
        down: (e) => {
          e.preventDefault();
          if (el.disabled) return;
          ids.add(e.pointerId);
          this.held[key] = true;
          el.classList.add('held');
          if (ids.size === 1) down?.();
        },
        up: end,
        cancel: end,
      });
    };
    // A resized WebView can swap portrait and landscape without firing
    // orientationchange. Release contacts tied to the previous layout.
    let landscape = innerWidth > innerHeight;
    addEventListener('resize', () => {
      if (landscape === (innerWidth > innerHeight)) return;
      landscape = innerWidth > innerHeight;
      RoninMobileInput.active.release('orientation');
    });
    RoninMobileInput.onReset(() => {
      this.keys = {};
      this.consume();
      this.I.looking = false;
    });
    hold(
      'bPrimary',
      'primary',
      () => this.on('primary-down'),
      () => this.on('primary-up'),
    );
    hold('bUp', 'up');
    hold('bDown', 'down');
    for (const [id, a] of [
      ['bLand', 'land'],
      ['bAlt', 'alt'],
      ['bCall', 'call'],
      ['bSense', 'sense'],
      ['bCam', 'camera'],
      ['bVision', 'vision'],
      ['bAuto', 'autopilot'],
      ['bMenu', 'menu'],
      ['bPhoto', 'photo'],
    ]) {
      const el = $(id);
      // WebKit may leave the tapped verb focused. The next Space would
      // click Call again instead of taking off. Keep Tab / Space activation
      // on deliberately keyboard-focused controls and leave menus alone.
      if (el && id !== 'bMenu')
        el.addEventListener('mousedown', e => { if (e.button === 0) e.preventDefault(); });
      if (el)
        el.addEventListener('click', (e) => {
          e.preventDefault();
          if (e.detail > 0 && id !== 'bMenu' && document.activeElement === el) el.blur();
          this.on(a);
        });
    }
    addEventListener('gamepadconnected', () => {
      this.pads = true;
    });
  }
  showStick(x, y, dx, dy) {
    const b = $('stickBase');
    b.classList.add('on');
    b.style.left = x + 'px';
    b.style.top = y + 'px';
    $('stickNub').style.transform = `translate(${dx}px,${dy}px)`;
  }
  read() {
    const k = this.keys,
      I = this.I;
    let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0),
      y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    I.analog = false;
    if (this.stick.id !== null) {
      x += this.stick.x;
      y += this.stick.y;
      I.analog = true;
    }
    I.flap = !!k.Space || this.held.primary;
    I.ascend = this.held.up || !!k.PageUp;
    I.descend = this.held.down || !!k.PageDown;
    I.sprint = !!(k.ShiftLeft || k.ShiftRight);
    if (this.pads && navigator.getGamepads)
      for (const p of navigator.getGamepads()) {
        if (!p) continue;
        const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v);
        x += dz(p.axes[0]);
        y -= dz(p.axes[1]);
        if (dz(p.axes[0]) || dz(p.axes[1])) I.analog = true;
        I.lookX += dz(p.axes[2] || 0) * 14 * this.sens;
        I.lookY += dz(p.axes[3] || 0) * 10 * this.sens;
        I.looking = I.looking || Math.abs(dz(p.axes[2] || 0)) > 0;
        const b = p.buttons.map((b) => b.pressed),
          was = this.padPrev;
        I.flap = I.flap || b[0];
        I.ascend = I.ascend || b[5];
        I.descend = I.descend || b[4];
        const edge = (i, a) => {
          if (b[i] && !was[i]) this.on(a);
        };
        edge(0, 'primary-down');
        if (!b[0] && was[0]) this.on('primary-up');
        edge(1, 'land');
        edge(2, 'alt');
        edge(3, 'camera');
        edge(9, 'menu');
        edge(8, 'photo');
        this.padPrev = b;
      }
    I.x = Math.max(-1, Math.min(1, x));
    I.y = Math.max(-1, Math.min(1, y));
    return I;
  }
  consume() {
    this.I.lookX = this.I.lookY = 0;
    this.I.zoom = 1;
  }
}
