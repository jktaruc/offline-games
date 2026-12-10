// Skyfold look: graphics quality presets, monster rim light, hit stars, and soft mist skirts where the islands meet the sky.
// Visual-only code lives here so gameplay files stay small. Needs THREE (and WORLD for the skirts).
window.LOOK = (() => {
  // ---------- quality presets ----------
  // low = the old low-power mode; medium = no post pass, smaller shadow map, lower resolution and fewer grass tufts; high = everything.
  const PRESETS = {
    low: { lite: true, post: false, shadow: 0, ratio: 1, dens: 1 },
    med: { lite: false, post: false, shadow: 1024, ratio: 1.25, dens: 0.45 },
    high: { lite: false, post: true, shadow: 2048, ratio: 1.75, dens: 1 },
  };
  const NAMES = { auto: 'Auto', low: 'Low', med: 'Medium', high: 'High' };
  // q: the saved choice ('auto' or a preset); URL ?lite / ?full / ?q=low|med|high win (tools and tests)
  function quality(q, touch, softGL) {
    const s = location.search, qa = /^#(qa|perf)$/.test(location.hash), perf = location.hash === '#perf', m = s.match(/[?&]q=(low|med|high)\b/);
    let name = m ? m[1] : /[?&]lite\b/.test(s) ? 'low' : /[?&]full\b/.test(s) ? 'high' : q;
    if (!PRESETS[name]) name = (softGL && (!qa || perf)) ? 'low' : touch ? 'med' : 'high';
    const p = Object.assign({ name }, PRESETS[name]);
    if (touch && name === 'high') { p.ratio = 1.5; p.dens = 0.7; }   // a phone on High still keeps a little headroom
    if (qa && name !== 'low') { p.post = true; p.shadow = p.shadow || 1024; }   // #qa covers every effect
    return p;
  }

  // ---------- rim light: a warm, stepped edge light on the sun side (same as the Novice's) ----------
  function rim(mat, k = 0.3) {
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.onBeforeCompile = (sh, r) => {
      if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float rimD = 1.0 - saturate(dot(normalize(vViewPosition), normal));
        float rimM = smoothstep(0.6, 0.68, rimD) * (0.35 + 0.65 * saturate(normal.y * 0.6 + 0.5));
        gl_FragColor.rgb += vec3(1.0, 0.84, 0.62) * rimM * ${k.toFixed(2)};`);
    };
    mat.customProgramCacheKey = () => key + 'rim' + k; return mat;
  }

  // ---------- hit stars: a quick four-point flash that pops and spins at the point of impact ----------
  let scene = null, stars = [], skirts = [], si = 0;
  const starTex = () => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 30); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#fff'; x.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? 9 : (i % 4 ? 44 : 62); x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    x.closePath(); x.fill(); return new THREE.CanvasTexture(c);
  };
  function hit(x, y, z, col, big = false) {
    if (!stars.length) return;
    const s = stars[si++ % stars.length]; s.position.set(x, y, z); s.material.color.set(col);
    s.material.rotation = Math.random() * 0.6 - 0.3; s.userData = { t: 0, life: big ? 0.26 : 0.18, size: big ? 1.6 : 1.05 }; s.visible = true;
  }

  // ---------- mist skirts: soft drifting haze around each island's rim, so the grass edge melts into the sky ----------
  function skirtTex(seed) {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    let sd = seed; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let k = 0; k < 160; k++) {   // blobs along a band (radius 0.62-0.98 of the texture) so the haze is patchy, not a clean ring
      const a = r() * Math.PI * 2, rr = (0.74 + r() * 0.22) * S / 2, px = S / 2 + Math.cos(a) * rr, py = S / 2 + Math.sin(a) * rr, rad = 8 + r() * 18;
      const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(255,255,255,${0.22 + r() * 0.2})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    x.globalCompositeOperation = 'destination-in';   // fade the band in from the inside and out at the edge
    const m = x.createRadialGradient(S / 2, S / 2, S * 0.35, S / 2, S / 2, S / 2);   // starts just outside the island (r 0.7 of the plane), so the rock never cuts it
    m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.55, 'rgba(0,0,0,1)'); m.addColorStop(0.75, 'rgba(0,0,0,0.7)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = m; x.fillRect(0, 0, S, S);
    return new THREE.CanvasTexture(c);
  }
  function buildSkirts(lite) {
    const W = window.WORLD; if (!W) return;
    const tex = [skirtTex(7), skirtTex(31)];
    for (const I of W.ISLANDS) {
      let hs = 0, n = 0;
      for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, g = W.groundAt(I.cx + Math.cos(a) * I.r * 0.86, I.cz + Math.sin(a) * I.r * 0.86); if (g.y > W.NONE) { hs += g.y; n++; } }
      const y = (n ? hs / n : 0) - 2.2;
      for (let L = 0; L < (lite ? 1 : 2); L++) {
        const R = I.r * (L ? 1.5 : 1.42), m = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), new THREE.MeshBasicMaterial({
          map: tex[L], color: L ? 0xf3eeff : 0xfff6ee, transparent: true, opacity: L ? 0.45 : 0.6, depthWrite: false, fog: true, side: THREE.DoubleSide }));
        m.rotation.x = -Math.PI / 2; m.position.set(I.cx, y - L * 1.6, I.cz); m.renderOrder = -1; scene.add(m);
        skirts.push({ m, y: m.position.y, v: (L ? -1 : 1) * (0.012 + 0.006 * L), ph: I.cx * 0.1 + L });
      }
    }
  }

  function init(sc, lite) {
    scene = sc; const t = starTex();
    for (let i = 0; i < (lite ? 4 : 10); i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
      s.visible = false; s.renderOrder = 7; s.userData = { t: 1, life: 0 }; scene.add(s); stars.push(s);
    }
    buildSkirts(lite);
  }
  let clock = 0;
  // ?fps: a small frame-rate readout (average over half a second, worst frame, quality, render scale) for checking real devices
  const fpsEl = /[?&]fps\b/.test(location.search) ? Object.assign(document.createElement('div'), { id: 'fps' }) : null, fp = { n: 0, t: 0, worst: 0, last: 0 };
  if (fpsEl) { fpsEl.style.cssText = 'position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:50;padding:2px 8px;border-radius:8px;background:#2c2340cc;color:#fff;font:700 12px ui-monospace,monospace;pointer-events:none'; document.body.appendChild(fpsEl); }
  function fpsTick() {
    const now = performance.now(), ms = fp.last ? now - fp.last : 16; fp.last = now; fp.n++; fp.t += ms; fp.worst = Math.max(fp.worst, ms);
    if (fp.t >= 500) { const G = window.G, q = G && G.quality ? G.quality.name : '?'; fpsEl.textContent = `${Math.round(fp.n * 1000 / fp.t)} fps · worst ${fp.worst.toFixed(0)} ms · ${q} · scale ${G ? G.RES.scale.toFixed(2) : '?'}`; fpsEl.dataset.fps = (fp.n * 1000 / fp.t).toFixed(1); fp.n = fp.t = fp.worst = 0; }
  }
  function tick(dt) {
    clock += dt; if (fpsEl) fpsTick();
    for (const s of stars) {
      if (!s.visible) continue; const u = s.userData; u.t += dt; const k = u.t / u.life;
      if (k >= 1) { s.visible = false; continue; }
      const pop = k < 0.3 ? k / 0.3 : 1; s.scale.setScalar(u.size * (0.5 + 0.7 * pop)); s.material.opacity = 1 - k * k; s.material.rotation += dt * 3;
    }
    for (const sk of skirts) { sk.m.rotation.z += sk.v * dt; sk.m.position.y = sk.y + Math.sin(clock * 0.3 + sk.ph) * 0.4; }   // slow turn and breathing
  }

  return { PRESETS, NAMES, quality, rim, init, tick, hit, skirts: () => skirts, stars: () => stars };
})();
