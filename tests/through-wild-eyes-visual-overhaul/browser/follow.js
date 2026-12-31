// Sampling only. The pilot operates the stick, Flap and ordinary landing actions.
// Never move the companion, grant a memory or write a completion flag.
() => {
  const g = window.__twe;
  const dist = (a, b) => Math.hypot(a.x-b.x, a.z-b.z);
  const metre = n => Math.round(n*100)/100;
  const marker = () => {
    const el = document.getElementById('routeGuide');
    if (!el || el.hidden || !el.getClientRects().length) return null;
    const box = el.getBoundingClientRect(), style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.opacity === '0' || !box.width || !box.height) return null;
    return {name:el.textContent.trim(), box:[box.left,box.top,box.right,box.bottom].map(Math.round)};
  };
  const status = () => {
    const a = g.animal, f = g.rec().wild.family, trip = g.pair.company?.trip;
    return {
      step:trip?.state.step, lead:trip?.state.lead, patch:trip?.state.patch, shared:trip?.state.shared,
      player:a.state, friend:g.pair.members?.[1].a.state, onTrip:!!f.trip,
      learned:f.learned?.friend, taught:f.bonds.friend.includes('taught'),
      guided:f.journal.filter(e=>e.event==='guided' && e.role==='friend' && e.gen===f.gen).length,
      objective:document.getElementById('objText').textContent,
      portions:trip?.meal?.uses, marker:marker(), paused:g.paused,
      autopilot:!!g.autopilot?.on, fixes:g.nanFixes || 0
    };
  };
  const settle = goal => {
    for (let i=0; i<180; i++) {
      const trip = g.pair.company?.trip;
      if (!trip) break;
      const friend = g.pair.members[1].a;
      if (goal==='meal' && trip.canOffer() && friend.state===g.animal.state &&
          friend.pos.distanceTo(g.animal.pos)<14 &&
          (friend.state==='ground' || friend.site?.tree===g.animal.site?.tree)) break;
      tick(10);
    }
    return status();
  };
  // A 200 ms interval is six ordinary physics steps. Pause for an image only
  // when the named guide is in view. Keep measuring until the landing starts.
  let started, samples;
  const follow = (first=false) => {
    if (first) {
      started = g.t;
      samples = [];
    }
    const a = g.animal, buddy = g.pair.members[1].a;
    const trip = g.pair.company.trip;
    while (g.t-started < 55 && (samples.length===0 || a.state==='fly')) {
      pilot('meal', .2);
      // Match frame() after manually advancing the flight camera.
      g.camera.updateMatrixWorld();g.hud.update(.25);
      if (!trip?.meal || trip !== g.pair.company?.trip) throw Error('Lost route in flight');
      const stop = trip.meal;
      const remaining = dist(a.pos,stop), guideRemaining = dist(buddy.pos,stop);
      const visible = marker();
      const proj=buddy.pos.clone().project(g.camera);
      const screen=[(proj.x+1)*innerWidth/2,(1-proj.y)*innerHeight/2].map(Math.round);
      const row = {
        t:metre(g.t-started), player:a.state, friend:buddy.state,
        remaining:metre(remaining), guideRemaining:metre(guideRemaining),
        ahead:metre(remaining-guideRemaining), separation:metre(dist(a.pos,buddy.pos)),
        lead:trip.state.lead, screen, marker:visible
      };
      samples.push(row);
      if (first && row.t>=4 && row.ahead>=2 && a.state==='fly' && buddy.state==='fly' && visible) {
        redraw();
        g.hud.update(.25);
        if (marker()) return {capture:true, pose:status(), sample:row};
      }
    }
    return {capture:false, pose:status(), samples};
  };
  window.routeTest = {status, settle, follow};
}
