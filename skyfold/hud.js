// Skyfold HUD: the stamina wheel beside the player, context prompts (keyboard or gamepad glyphs), summit pops and the respawn fade.
window.HUD = (() => {
  const $ = s => document.querySelector(s);
  const wheel = $('#wheel'), fill = $('#w-fill'), ghost = $('#w-ghost'), prompts = $('#prompts'), pop = $('#pop'), fade = $('#fade');
  const CIRC = 2 * Math.PI * 18;
  fill.style.strokeDasharray = ghost.style.strokeDasharray = CIRC;
  const H = { shown: 0, disp: 100, ghost: 100, ghostHold: 0, fullT: 9, flashT: 0, scale: 0.6, promptKey: '', x: 0, y: 0, cls: '' };
  const v = new THREE.Vector3(), r = new THREE.Vector3();
  const KB = { jump: 'Space', drop: 'C', sprint: 'Shift' }, PAD = { jump: 'A', drop: 'B', sprint: 'L3' };

  function update(dt, P, F, camera, renderPos, device) {
    // value rolls toward the real stamina; a white ghost shows what was just spent
    H.disp += (P.stam - H.disp) * (1 - Math.exp(-dt * 14));
    if (P.stam < H.ghost - 0.5) { H.ghostHold += dt; if (H.ghostHold > 0.35) H.ghost += (P.stam - H.ghost) * (1 - Math.exp(-dt * 6)); }
    else { H.ghost = P.stam; H.ghostHold = 0; }
    const full = P.stam >= F.stam - 0.01 && !P.exhausted;
    H.fullT = full ? H.fullT + dt : 0;
    const want = H.fullT < 0.5 ? 1 : 0;
    H.shown += (want - H.shown) * (1 - Math.exp(-dt * (want ? 16 : 6)));
    H.scale += ((want ? 1 : 0.7) - H.scale) * (1 - Math.exp(-dt * 12));
    const frac = Math.max(0, H.disp / F.stam), low = P.stam <= F.stLow;
    fill.style.strokeDashoffset = CIRC * (1 - frac);
    ghost.style.strokeDashoffset = CIRC * (1 - Math.max(frac, H.ghost / F.stam));
    H.flashT += dt;
    const cls = (P.exhausted ? 'tired ' : '') + (low ? 'low ' : '') + (low && !P.exhausted && (H.flashT * 6 | 0) % 2 ? 'flash' : '');
    if (cls !== H.cls) { wheel.setAttribute('class', cls); H.cls = cls; }
    // beside the player, on the camera's right, at chest height
    r.set(camera.matrixWorld.elements[0], 0, camera.matrixWorld.elements[2]).normalize();
    v.copy(renderPos).addScaledVector(r, 0.75).add({ x: 0, y: 1.15, z: 0 }).project(camera);
    const w = innerWidth, h = innerHeight, tired = P.exhausted ? 1 + Math.sin(H.flashT * 8) * 0.06 : 1;
    H.x = (v.x * 0.5 + 0.5) * w; H.y = (-v.y * 0.5 + 0.5) * h;
    wheel.style.opacity = H.shown.toFixed(3);
    wheel.style.transform = `translate(${(H.x - 27).toFixed(1)}px, ${(H.y - 27).toFixed(1)}px) scale(${(H.scale * tired).toFixed(3)})`;
    fade.style.opacity = P.fade.toFixed(3);
    // prompts for what the player can do right now
    const G = device === 'pad' ? PAD : KB, list = [];
    if (P.state === 'climb') list.push(['jump', 'Climb-jump'], ['drop', 'Let go']);
    else if (P.state === 'glide') list.push(['jump', 'Close glider']);
    else if (P.state === 'air' && P.hag >= F.glideMinH && !P.exhausted) list.push(['jump', 'Glide']);
    else if (P.state === 'ground' && P.exhausted) list.push(['', 'Out of breath...']);
    const key = device + list.map(l => l.join(':')).join('|');
    if (key !== H.promptKey) {
      H.promptKey = key;
      prompts.innerHTML = list.map(([k, t]) => `<div>${k && device !== 'touch' ? `<kbd class="${device === 'pad' ? 'pad' : ''}">${G[k]}</kbd>` : ''}${t}</div>`).join('');
    }
  }
  function popup(title, sub) {
    pop.innerHTML = `${title}<small>${sub || ''}</small>`;
    pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on');
  }
  return { H, update, popup, CIRC };
})();
