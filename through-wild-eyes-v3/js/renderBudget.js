// Rendering only. The shared explorer presets, collision trees, sites and food simulation stay intact.
const BUDGET = {
  low:    { mobilePR: 0.8,  hi: 0,  lo: 46,  far: 760,  shadow: 0 },
  medium: { mobilePR: 1.05, hi: 22, lo: 76,  far: 1100, shadow: 768 },
  high:   { mobilePR: 1.35, hi: 44, lo: 124, far: 1600, shadow: 1536 }
};

export function configureWorld(W) {
  const b = BUDGET[W.presetName];
  if (!b) return;
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
  const { renderer, trees, atmo, water, aoPass } = W;
  // Use a private copy. LOD selection does not change the bark used for physical contact.
  trees.preset = { ...trees.preset, treeHi: b.hi, treeLo: b.lo, treeFar: b.far };
  if (touch) {
    W.pr = W.maxPR = Math.min(W.maxPR, b.mobilePR);
    renderer.setPixelRatio(W.pr);
    if (b.shadow) atmo.sun.shadow.mapSize.set(b.shadow, b.shadow);
    // Keep both animated water samples, skip the shadow lookup on the smaller presets.
    if (W.presetName !== 'high') water.receiveShadow = false;
  }
  if (aoPass) {
    // Keep colour, HUD and silhouettes at full working resolution. The broad occlusion
    // pass has its own depth/normal buffers, blur and upsampling.
    const resize = W.resize;
    W.resize = () => {
      resize();
      const scale = touch ? 0.5 : 0.7;
      aoPass.setSize(Math.max(1, Math.round(renderer.domElement.width * scale)),
                     Math.max(1, Math.round(renderer.domElement.height * scale)));
    };
  }
  if (b.shadow) {
    // No second shadow pass for the AO normal buffer. Refresh on the next frame when moving,
    // and every other frame while resting, including when the wind is moving the canopy.
    renderer.shadowMap.autoUpdate = false;
    const render = W.render, anchor = atmo.sun.target.position.clone();
    let reuse = false;
    W.render = dt => {
      const p = atmo.sun.target.position;
      const refresh = !reuse || !dt || anchor.distanceToSquared(p) > 0.01;
      renderer.shadowMap.needsUpdate = refresh;
      if (refresh) anchor.copy(p);
      reuse = refresh;
      render(dt);
    };
  }
}

// Decide before drawing. Resizing a WebGL drawing buffer after a render erases that frame.
// Use elapsed wall time for FPS, not the simulation delta capped at 50 ms.
export function beginFrame(g) {
  const elapsed = g.rawDt;
  if (!(elapsed > 0) || document.hidden) return;
  g.fpsAcc += elapsed;
  if (g.fpsAcc < 1.5 || g.frames < 6) return;
  g.fps = g.frames / g.fpsAcc;
  g.frames = g.fpsAcc = 0;
  document.getElementById('fps').textContent = Math.round(g.fps) + ' fps · ' + g.presetName;
  const W = g.W;
  if (!W.P.dyn && !(W.presetName === 'high' && navigator.maxTouchPoints > 0)) return;
  const change = g.fps < 27 ? 0.85 : g.fps > 50 ? 1.1 : 1;
  const floor = W.presetName === 'high' ? 0.9 : W.presetName === 'medium' ? 0.68 : 0.55;
  const pr = Math.min(W.maxPR, Math.max(floor, g.pr * change));
  if (Math.abs(pr - g.pr) > 0.04) {
    W.pr = g.pr = pr;
    g.renderer.setPixelRatio(pr);
    W.resize();
  }
}
