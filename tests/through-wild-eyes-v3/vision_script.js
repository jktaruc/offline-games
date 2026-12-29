// Phase 10 checks: flying-fox vision (a filter over the finished frame), its button and key, the first-use note, the
// scent glow drawn in colour on top, and no change for animals without a vision view.
(() => {
  const g = window.__twe, E = g.env, I = g.input, out = {}, $ = id => document.getElementById(id), S = g.save.settings, was = !!S.vision;
  const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
  const stats = () => { const c = g.renderer.domElement, k = document.createElement('canvas'); k.width = 200; k.height = 125; const x = k.getContext('2d'); x.drawImage(c, 0, 0, 200, 125);
    const d = x.getImageData(0, 0, 200, 125).data; let s = 0, l = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const r = d[i], G = d[i + 1], b = d[i + 2], mx = Math.max(r, G, b), mn = Math.min(r, G, b); s += mx ? (mx - mn) / mx : 0; l += (r + G + b) / 3; n++; }
    return { sat: +(s / n).toFixed(3), lum: +(l / n).toFixed(1) }; };
  const ui = on => { document.body.classList.toggle('noui', on); for (const id of ['toast', 'prompt', 'tip']) $(id).style.visibility = on ? 'hidden' : ''; };
  try {
    $('summary').classList.remove('on'); S.vision = false; g.setSpecies('flyingfox', { quiet: true }); S.time = 'night'; g.setMode('free'); g.applyModeRules(); g.step(2);
    // fly up over the trees, towards trees in flower
    const a = g.animal, tg = g.res.scented.filter(n => n.uses > 0).sort((p, q) => Math.hypot(p.x - a.pos.x, p.z - a.pos.z) - Math.hypot(q.x - a.pos.x, q.z - a.pos.z))[3] || { x: a.pos.x + 150, z: a.pos.z, y: 30 };
    g.onAction('primary-down');
    for (let i = 0; i < 360; i++) { const dy = wrap(Math.atan2(-(tg.x - a.pos.x), -(tg.z - a.pos.z)) - a.yaw); I.keys.KeyA = dy > 0.08; I.keys.KeyD = dy < -0.08;
      const y = Math.max(E.floor(a.pos.x, a.pos.z) + 22, (tg.y || 20) + 10); I.keys.Space = a.pos.y < y + 1 || a.speed < 9; I.keys.KeyW = a.pos.y < y - 0.5; I.keys.KeyS = a.pos.y > y + 1;
      g.step(1); if (Math.hypot(tg.x - a.pos.x, tg.z - a.pos.z) < 70) break; }
    for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space']) I.keys[k] = false; g.step(2);
    g.hud.acc = 1; g.hud.update(0.2); const b = $('bVision');
    out.button = { shown: !b.hidden, pressedOff: b.getAttribute('aria-pressed'), state: a.state };
    ui(true); g.W.render(0); const n0 = stats(); ui(false);
    delete g.save.tutorials['flyingfox:vision']; b.click(); g.hud.acc = 1; g.hud.update(0.2);
    out.button.pressedOn = b.getAttribute('aria-pressed'); out.note = $('toast').textContent.includes('game visualisation');
    // the scent glow is drawn once, on top of the filter
    let oc = 0; const ov = g.vision.overlay; g.vision.overlay = gl => { oc++; ov.call(g.vision, gl); };
    const f0 = g.vision.frames; ui(true); g.W.render(0); const n1 = stats(); ui(false); g.vision.overlay = ov;
    out.night = { off: n0, on: n1, filtered: g.vision.frames > f0, overlay: oc, nightLevel: +g.W.atmo.night.toFixed(2) };
    // by day: two cone types, so colour is muted but not gone
    S.time = 'midday'; g.applyModeRules(); g.step(2); ui(true); S.vision = false; g.W.render(0); const d0 = stats(); S.vision = true; g.W.render(0); const d1 = stats(); ui(false);
    out.day = { off: d0, on: d1, nightLevel: +g.W.atmo.night.toFixed(2) };
    // the G key switches it off again
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyG' })); out.keyOff = S.vision === false;
    // another animal: no button, no filter (even with the setting on)
    S.vision = true; g.setSpecies('cockatoo', { quiet: true }); g.step(2); g.hud.acc = 1; g.hud.update(0.2); const f1 = g.vision.frames; g.W.render(0);
    out.other = { hidden: $('bVision').hidden, filtered: g.vision.frames > f1 };
  } catch (e) { out.err = String(e.stack || e).slice(0, 700); }
  S.vision = was; S.time = null; ui(false); try { g.setMode('free'); $('summary').classList.remove('on'); } catch (e) { /* restored as far as possible */ }
  return out;
})()
