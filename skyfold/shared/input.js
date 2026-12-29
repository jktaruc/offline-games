// Shared (from Skyfold): input: keyboard, pointer-locked mouse, wheel and standard-mapping gamepads.
// read() gives one snapshot per physics step; edges (jump, drop) are kept until a step consumes them.
window.INPUT = (() => {
  const keys = {}, edge = {};
  const mobile=window.RoninMobileInput, mobilePrefs=mobile?.preferences('skyfold');
  const tapBuffer=mobile?.buffer({ttl:145,limit:3});
  let mobileSettings=mobilePrefs?.get(), clearTouch=()=>{};
  let mdx = 0, mdy = 0, wheel = 0, last = 'kb', padPrev = [], mHeld = false;
  const held = {};   // test hook: I.hold('attack', true)
  const I = { keys, fakePad: null, locked: false, onPause: null, onAny: null, last: () => last, onDevice: null };
  const setLast = d => { if (last !== d) { last = d; I.onDevice && I.onDevice(d); } };
  // touch layer (on-screen stick, look drag and buttons) feeds the same snapshot as keys and pad
  const T = I.touch = { stick: null, ax: 0, ay: 0, sprintOn: false, jumpHeld: false, atkHeld: false, lookPtr: null, lx: 0, ly: 0 };
  I.isTouch = (() => { try { return /[?&]touch\b/.test(location.search) || (matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches) || (navigator.maxTouchPoints > 0 && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)); } catch (e) { return false; } })();
  if (I.isTouch) last = 'touch';
  const KEYMAP = { Space: 'jump', KeyC: 'drop', ControlLeft: 'drop', ControlRight: 'drop', Escape: 'pause', KeyJ: 'attack', KeyF: 'talk', KeyK: 'drop', Tab: 'lock', KeyQ: 'lock', Digit1: 's1', Digit2: 's2', Digit3: 's3', Digit4: 's4', KeyE: 'swap', KeyR: 'auto', Digit5: 'pot1', Digit6: 'pot2', KeyX: 'sit', KeyI: 'bag', KeyB: 'bag' };

  addEventListener('keydown', e => {
    if(e.target.closest?.('input,select,textarea,[contenteditable],button,summary,[data-ronin-native]'))return;
    if(e.code==='Tab'||e.code==='Space'){
      const menu=[...document.querySelectorAll('#title,#pause,#bag,#shop,#saves')].some(el=>!el.hidden&&el.getClientRects().length>0);
      if(menu)return;
      e.preventDefault();
    }
    if (!e.repeat) { keys[e.code] = true; const k = KEYMAP[e.code]; if (k) edge[k] = true; }
    setLast('kb'); I.onAny && I.onAny(e.code);
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; mHeld = false; T.atkHeld = false; });
  addEventListener('mousemove', e => { if (I.locked) { mdx += e.movementX; mdy += e.movementY; setLast('kb'); } });
  // with the pointer locked: left button attacks, right button dodges, middle button locks on
  addEventListener('mousedown', e => { if (!I.locked) return; const k = ['attack', 'lock', 'drop'][e.button]; if (k) { edge[k] = true; setLast('kb'); } if (e.button === 0) mHeld = true; });
  addEventListener('mouseup', e => { if (e.button === 0) mHeld = false; });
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
    let sprint = !!(keys.ShiftLeft || keys.ShiftRight), jumpHeld = !!keys.Space, lookX = 0, lookY = 0, atkHeld = !!keys.KeyJ || (mHeld && I.locked) || T.atkHeld || !!held.attack;
    if (T.stick) { ax = T.ax; ay = T.ay; }
    sprint = sprint || T.sprintOn; jumpHeld = jumpHeld || T.jumpHeld;
    const p = pad();
    if (p) {
      const a = p.axes || [], [lx, ly] = dz(a[0] || 0, a[1] || 0), [rx, ry] = dz(a[2] || 0, a[3] || 0);
      const b = i => btn(p, i), now = [b(0), b(1), b(9), b(7), b(2), b(3), b(5), b(4), b(11), b(8), b(12), b(13), b(14), b(15), b(6), b(10)];
      if (lx || ly || rx || ry || now.some(Boolean)) setLast('pad');
      if (lx || ly) { ax = lx; ay = -ly; }
      lookX = rx; lookY = ry;
      if (now[0] && !padPrev[0]) edge.jump = true;
      if (now[1] && !padPrev[1]) edge.drop = true;
      if (now[2] && !padPrev[2]) edge.pause = true;
      if (now[4] && !padPrev[4]) edge.attack = true;   // X / Square attacks; Y, RB, LB are the three skills; R3 locks on
      if (now[5] && !padPrev[5]) edge.s1 = true;
      if (now[6] && !padPrev[6]) edge.s2 = true;
      if (now[7] && !padPrev[7]) edge.s3 = true;
      if (now[8] && !padPrev[8]) edge.lock = true;
      if (now[9] && !padPrev[9]) edge.auto = true;   // Back / View toggles auto attack
      if (now[14] && !padPrev[14]) edge.s4 = true;   // LT: the fourth skill; L3 swaps the skill bar page (RT sprints)
      if (now[15] && !padPrev[15]) edge.swap = true;
      ['bag', 'sit', 'pot1', 'pot2'].forEach((k, i) => { if (now[10 + i] && !padPrev[10 + i]) edge[k] = true; });   // D-pad: up bag, down sit, left / right potions
      jumpHeld = jumpHeld || now[0]; sprint = sprint || now[3]; atkHeld = atkHeld || now[4];
      padPrev = now;
    }
    return { ax, ay, sprint, jumpHeld, atkHeld, jump: !!edge.jump||!!tapBuffer?.peek('jump'), drop: !!edge.drop, lookX, lookY, attack: !!edge.attack||!!tapBuffer?.peek('attack'), talk: !!edge.talk, lock: !!edge.lock, auto: !!edge.auto, pot: edge.pot1 ? 1 : edge.pot2 ? 2 : 0, sit: !!edge.sit, swap: !!edge.swap, skill: edge.s1 ? 1 : edge.s2 ? 2 : edge.s3 ? 3 : edge.s4 ? 4 : 0 };
  };
  I.consume = () => { tapBuffer?.take('jump');tapBuffer?.take('attack');edge.jump = edge.drop = edge.attack = edge.talk = edge.lock = edge.auto = edge.pot1 = edge.pot2 = edge.sit = edge.s1 = edge.s2 = edge.s3 = edge.s4 = edge.swap = false; };
  I.takeBag = () => { const p = !!edge.bag; edge.bag = false; return p; };
  I.takePause = () => { const p = !!edge.pause; edge.pause = false; return p; };
  I.mouse = () => { const r = [mdx, mdy, wheel]; mdx = mdy = wheel = 0; return r; };
  I.press = k => { edge[k] = true; };   // test hook
  I.hold = (k, v) => { held[k] = v; };   // test hook: held buttons
  I.clear = () => { clearTouch();tapBuffer?.clear();mdx=mdy=wheel=0;T.stick = T.lookPtr = null; T.ax = T.ay = 0; T.jumpHeld = false; for (const k in keys) keys[k] = false; for (const k in edge) edge[k] = false; for (const k in held) held[k] = false; mHeld = T.atkHeld = false; I.fakePad = null; };

  mobile?.engineAdapter('three',{release:()=>I.clear()});
  // ---- touch: pointer events on the #touch layer (multi-touch: each finger has its own role) ----
  I.bindTouch = (layer, btns) => {
    const R = 56;   // stick radius in px
    if(I.isTouch&&mobile){
      const apply=next=>{mobileSettings=next;document.body.dataset.roninSkySize=next.size;I.clear();};
      apply(mobileSettings);
      mobile.settingsPanel(document.querySelector('#pause .opts'),mobilePrefs,[
        ['stick','Movement stick',[['dynamic','Dynamic'],['fixed','Fixed']]],
        ['sensitivity','Movement sensitivity','range'],
        ['camera','Touch look sensitivity','range'],
        ['size','Touch button size',[['small','Small'],['normal','Default'],['large','Large']]],
        ['haptics','Attack and jump vibration','bool']
      ],apply);
    }
    const pts = new Map();   // pointerId -> role
    const upd = (t, e) => {
      let dx = e.clientX - t.ox, dy = e.clientY - t.oy; const m = Math.hypot(dx, dy);
      if (m > R) { if(mobileSettings?.stick!=='fixed'){t.ox += dx / m * (m - R); t.oy += dy / m * (m - R);} dx = dx / m * R; dy = dy / m * R; }   // base follows the thumb
      const q=mobile?.joystick(dx,dy,R,mobileSettings?.sensitivity);
      const [x,y]=q?[q.x,q.y]:dz(dx/R,dy/R,.12);T.ax=x;T.ay=-y; I.onStick && I.onStick(t.ox, t.oy, dx, dy, true);
    };
    layer.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault(); setLast('touch');
      const left = e.clientX < innerWidth * 0.45;
      if (left && !T.stick) { const fixed=mobileSettings?.stick==='fixed';
        const base=document.querySelector('#tstick')?.getBoundingClientRect();
        const t={id:e.pointerId,ox:fixed?(base?.width?base.x+base.width/2:85):e.clientX,oy:fixed?(base?.height?base.y+base.height/2:innerHeight-85):e.clientY}; T.stick = t; pts.set(e.pointerId, 'stick'); upd(t, e); }
      else if (!left && T.lookPtr === null) { T.lookPtr = e.pointerId; T.lx = e.clientX; T.ly = e.clientY; pts.set(e.pointerId, 'look'); }
      try { layer.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ }
    });
    layer.addEventListener('pointermove', e => {
      const r = pts.get(e.pointerId); if (!r) return; e.preventDefault();
      if (r === 'stick') {if(T.stick)upd(T.stick,e);}
      else { mdx += (e.clientX - T.lx) * 1.5 * (mobileSettings?.camera||1); mdy += (e.clientY - T.ly) * 1.5 * (mobileSettings?.camera||1); T.lx = e.clientX; T.ly = e.clientY; }
    });
    const end = e => {
      const r = pts.get(e.pointerId); if (!r) return; pts.delete(e.pointerId);
      if (r === 'stick') { T.stick = null; T.ax = T.ay = 0; I.onStick && I.onStick(0, 0, 0, 0, false); } else T.lookPtr = null;
    };
    layer.addEventListener('pointerup', end); layer.addEventListener('pointercancel', end);layer.addEventListener('lostpointercapture',end);
    const pressedSets=[];
    clearTouch=()=>{
      pts.clear();
      for(const [button,ids] of pressedSets){ids.clear();button.classList.remove('down');}
      I.onStick?.(0,0,0,0,false);
    };
    // buttons: data-act = jump | grab (dodge, or let go on a wall) | sprint | pause | attack | lock | s1-s3
    for (const b of btns) {
      const act = b.dataset.act,ids=new Set();pressedSets.push([b,ids]);
      b.addEventListener('pointerdown', e => {
        if(e.pointerType==='mouse'&&e.button!==0)return;
        e.preventDefault(); e.stopPropagation(); setLast('touch');
        if(ids.has(e.pointerId))return;ids.add(e.pointerId);
        const first=ids.size===1;b.classList.add('down');
        try { b.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ }
        if(!first)return;
        if (act === 'jump' || act === 'glide') { if(tapBuffer)tapBuffer.offer('jump');else edge.jump=true; T.jumpHeld=true;mobile?.haptic(mobileSettings,12); }
        else if (act === 'grab') edge.drop = true;
        else if (act === 'sprint') { T.sprintOn = !T.sprintOn; b.classList.toggle('on', T.sprintOn); }
        else if (act === 'pause') edge.pause = true;
        else if (act === 'attack') { if(tapBuffer)tapBuffer.offer('attack');else edge.attack=true; T.atkHeld=true;mobile?.haptic(mobileSettings,12); }
        else edge[act] = true;
      });
      const up = e => { if(!ids.delete(e.pointerId)||ids.size)return; b.classList.remove('down'); if (act === 'jump' || act === 'glide') T.jumpHeld = false; if (act === 'attack') T.atkHeld = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);b.addEventListener('lostpointercapture',up);
    }
    // The shared guardian handles browser gestures only on the live surface.
  };
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setLast('touch'); }, true);
  I.resetSprint = () => { T.sprintOn = false; };
  return I;
})();
