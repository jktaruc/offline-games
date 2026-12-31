// One fixed-step controller for both animals. Only the stick and held primary
// control are set here. The test runner taps every action button in Playwright.
() => {
  const g = window.__twe;
  const $ = id => document.getElementById(id);
  const clamp = x => Math.min(1, Math.max(-1, x));
  const round = x => Math.round(x * 100) / 100;
  const rescue = () => g.pair.company?.rescue;
  const horizontal = (a, b) => Math.hypot(a.x-b.x, a.z-b.z);
  const last = () => g.pair.company?.members?.[1]?.a;
  const status = () => {
    const a = g.animal, c = g.pair.company, r = rescue(), other = last();
    const destination = r?.target();
    return {
      time: round(g.t), species: a.species.id, mode: g.mode, step: r?.state.step ?? null,
      position: a.pos.toArray().map(round), state: a.state, tree: a.site?.tree ?? null,
      companion: other?.state, gap: other ? round(a.pos.distanceTo(other.pos)) : null,
      friendTree: other?.site?.tree ?? null, name: c?.profiles?.[1].name,
      targetTree: r?.site()?.tree ?? null, selected: g.target?.tree ?? null,
      targetMetres: destination ? round(horizontal(a.pos,destination)) : null,
      social: c?.social?.style, weather: g.eco.weather.phase,
      shelter: [g.eco.sheltered(a), other ? g.eco.sheltered(other) : false],
      intensity: round(g.eco.weather.storm), goal: $('objText').textContent,
      message: $('toast').classList.contains('on') ? $('toast').textContent : '',
      call: $('bCall').getAttribute('aria-label'), land: $('bLand').textContent,
      rescued: g.rec().wild?.family?.journal?.filter(e => e.event === 'rescued').length || 0,
      assist: g.save.settings.assist, paused: g.paused, auto: !!g.autopilot?.on, fixes: g.nanFixes || 0
    };
  };
  function validate() {
    if (!g.started || g.lost || g.paused || g.nanFixes || g.autopilot?.on ||
        !g.save.settings.assist || g.mode !== 'free' || !Number.isFinite(g.animal.pos.lengthSq())) {
      throw Error('Unexpected storm pilot state '+JSON.stringify(status()));
    }
  }
  function refresh() {
    g.camera.updateMatrixWorld();
    g.hud.update(.25);
    return status();
  }
  function advance(n) {
    for (let i=0; i<n; i++) {
      validate();
      g.advance(1/30);
    }
    validate();
    return refresh();
  }
  // Stop at the first valid opportunity for a real button tap. Use a
  // generous test timeout without changing the mission clock.
  function fly(step) {
    const a = g.animal, stick = g.input.stick;
    const trail = [];
    let result = 'timeout';
    const report = () => ({result, trail, ...refresh()});
    try {
      for (let i=0; i<60*30; i++) {
        validate();
        const r = rescue(), n = r?.target(), other = last();
        if (r?.state.step !== step || !n || !other || a.state !== 'fly') {
          result = 'unexpected transition';
          break;
        }
        const d = horizontal(a.pos,n);
        if (i%30 === 0) trail.push([round(g.t), round(d), round(a.pos.distanceTo(other.pos)), a.state, other.state]);
        if (step === 'search' && d <= 16 && a.pos.distanceTo(other.pos) < 21) {
          result = 'reassure';
          break;
        }
        if (step === 'escort' && g.target && g.target.tree === r.site()?.tree) {
          // The right tree can include unsheltered twigs. Wait until the
          // landing control itself identifies the intended protected grip.
          g.hud.update(.25);
          if ($('bLand').textContent.includes('Shelter')) {
            result = 'land';
            break;
          }
        }
        const heading = Math.atan2(a.pos.x-n.x,a.pos.z-n.z)-a.yaw;
        const turn = Math.atan2(Math.sin(heading), Math.cos(heading));
        const floor = g.env.floor(n.x,n.z);
        const height = Math.max(floor+9, Math.min(floor+15, n.y+2));
        stick.id = 991;
        stick.x = clamp(-turn*1.5 + a.roll*.60);
        stick.y = clamp((height-a.pos.y)*.13 - a.vy*.12);
        g.input.held.primary = a.pos.y < height+2 || a.speed < 4;
        g.advance(1/30);
      }
      return report();
    } finally {
      stick.id = null;
      stick.x = stick.y = 0;
      g.input.held.primary = false;
    }
  }
  function settle() {
    // Stop on the exact simulation step which awards the memory.
    let i = 0;
    while (rescue() && i++ < 50*30) {
      validate();
      g.advance(1/30);
    }
    validate();
    return refresh();
  }
  function reunion() {
    // Let the pair finish a call or a weather transition before they greet.
    for (let i=0; i<8*30 && g.pair.company?.social?.style !== 'reunion'; i++) {
      validate();
      g.advance(1/30);
    }
    return advance(30);
  }
  function draw() {
    validate();
    g.frame();
    return refresh();
  }
  window.stormPilot = {status,advance,fly,settle,reunion,draw};
}
