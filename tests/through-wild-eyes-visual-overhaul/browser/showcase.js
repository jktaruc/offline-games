// Continuous simulation in a disposable Chromium profile. Use the same clock,
// wind, input polling, collisions, triggers and camera as a normal frame.
// Rendering is paused. This checks playability, not rendering speed or pixels.
scenario => {
  const g = window.__twe, $ = id => document.getElementById(id);
  const require = (ok, message) => {
    if (!ok) throw Error(scenario + ' at ' + g.t.toFixed(2) + 's · ' + message);
  };
  const click = id => {
    const button = $(id);
    require(button && !button.disabled && !button.hidden, 'unavailable ' + id);
    button.click();
  };
  const hz = 30;
  const advance = () => {
    g.advance(1 / hz);
    const p = g.animal.pos, eye = g.camera.position;
    require(!g.nanFixes && Number.isFinite(p.x+p.y+p.z+eye.x+eye.y+eye.z), 'invalid position');
  };

  const press = (code, frames = 1) => {
    window.dispatchEvent(new KeyboardEvent('keydown', {code}));
    try {
      for (let i = 0; i < frames; i++) advance();
    } finally {
      window.dispatchEvent(new KeyboardEvent('keyup', {code}));
    }
  };

  // With an explicit launch query, verify the complete film already started
  // by the page. No synthetic selection, seek, pause or manual takeoff.
  const autoplay = scenario.startsWith('autoplay-');
  if (autoplay) scenario = scenario.slice('autoplay-'.length);
  else g.setMode('free');
  if (scenario === 'flight') {
    const results = {};
    for (const sp of ['cockatoo', 'flyingfox']) {
      g.setSpecies(sp);
      advance();
      g.hud.update(.2);
      const a = g.animal, rest = sp === 'cockatoo' ? 'perch' : 'hang', distance = a.dist;
      require(a.state === rest && !g.autopilot.on && !g.dusk, sp + ' start');
      press('KeyV');
      if (!g.vision.active()) click('bVision');
      press('Space', hz);
      require(a.state === 'fly' && g.rig.mode === 'first' && g.vision.active() &&
        g.camera.position.distanceTo(a.pos) < .6, sp + ' eye camera in flight');
      const vision = g.vision.active().name;
      click('bVision');
      press('KeyV');
      require(g.rig.mode === 'third' && !g.vision.active(), sp + ' chase view');
      for (let i = 0; i < hz * 10 && !g.target; i++) advance();
      const site = g.target;
      require(site && a.state === 'fly', sp + ' ordinary branch target');
      g.hud.update(.2);
      click('bLand');
      require(a.state === 'approach', sp + ' ordinary approach');
      for (let i = 0; i < hz * 12 && a.state === 'approach'; i++) advance();
      require(a.state === rest && a.site.id === site.id && a.dist > distance + 1, sp + ' landing');
      results[sp] = {vision, landing: a.state, tree: site.tree, metres: Math.round(a.dist-distance)};
    }
    require(g.persist(), 'save after flight');
    return results;
  }
  if (!autoplay) {
    g.setSpecies(scenario === 'river' ? 'flyingfox' : scenario);
    g.hud.openMenu();
    click(scenario === 'river' ? 'mRiver' : 'mTour');
  }
  const a = g.animal, start = g.t;
  const elapsed = () => +(g.t - start).toFixed(2);

  if (scenario === 'river') {
    const river = g.dusk, story = g.story, f = story.flags;
    const stages = [], landings = [], distance = a.dist;
    const wins = g.rec().story.dusk?.wins || 0;
    const mark = name => {
      require(river.step === name, 'expected ' + name + ', got ' + river.step);
      stages.push([name, elapsed()]);
    };
    // Always bound the loop independently of the game clock. A pause,
    // accidental landing or stuck guide should fail with an actionable step.
    const waitFor = (reason, seconds, done) => {
      for (let i = 0; i < hz * seconds && !done(); i++) {
        advance();
        if (i % 6 === 0) g.hud.update(.2);
      }
      g.hud.update(.2);
      require(done(), reason + ' stalled at ' + river.step + ' (' + a.state + ')');
    };
    const launch = () => {
      require(a.state === 'hang', 'let go requires a hanging grip');
      press('Space', 12);
      require(a.state === 'fly', 'failed to launch');
    };
    const hang = site => {
      waitFor('approach', 90, () => a.state === 'fly' && g.target === site);
      click('bLand');
      require(a.state === 'approach', 'Hang did not trigger a landing');
      waitFor('grip', 12, () => a.state === 'hang');
      require(a.site.id === site.id && a.pos.distanceTo(site.bottom) < .1, 'wrong grip');
      landings.push(site.tree);
    };

    advance();
    g.hud.update(.2);
    mark('leave');
    const family = g.night.family, mother = family.mother;
    require(family.paired && !g.growth.control && !river.assist, 'missing opening pair or assisted start');
    click('bCall');
    require(g.night.kin.answered, 'missed opening answer');
    click('bAuto');
    require(river.assist && !g.autopilot.on, 'Guide unavailable');
    launch();
    mark('scent');
    click('bSense');
    waitFor('sniff', 2, () => f.sensed && river.step === 'nectar');
    for (const stage of ['nectar', 'carry']) {
      mark(stage);
      hang(river.site);
      require(g.food?.kind === 'blossom', 'blossom unreachable after landing');
      const food = g.food, portions = food.uses;
      click('bLand');
      waitFor('feed', 6, () => river.step !== stage);
      require(food.uses === portions - 1, 'meal did not consume one portion');
      launch();
    }
    require(f.fedBlossom === 2 && f.blossomTrees.size === 2 && f.pollinated === 1,
      'pollen was not carried between two distinct gums');
    mark('bend');
    const outbound = river.outbound.length;
    waitFor('bend', 180, () => river.step === 'city');
    require(outbound > 0 && !river.outbound.length, 'incomplete outbound leg');
    mark('city');
    require(family.split && !family.mother.root.visible, 'no separation');
    waitFor('Powerhouse', 60, () => river.step === 'home');
    const height = a.pos.y - g.env.waterLevel;
    require(a.state === 'fly' && height >= 14, 'missed the city flyover');
    mark('home');
    click('bCall');
    require(g.night.kin.returned && !g.night.kin.reply, 'answer should be delayed');
    waitFor('mother reply', 2, () => g.night.kin.reply > 0);
    const inbound = river.back.length;
    waitFor('home', 180, () => !river.back.length);
    hang(river.home);
    require(story.done && !g.story && !g.dusk && $('summary').classList.contains('on'), 'no ending');
    const saved = JSON.parse(localStorage.getItem('twe-visual-overhaul-save')).species.flyingfox.story.dusk;
    require(saved.done && saved.wins === wins + 1, 'missing saved win');
    for (let i=0;i<45;i++) advance();
    require(g.night.family.mother===mother && family.paired && g.night.kin.reply>0, 'missing reunion');
    click('nightSkip');
    require($('sumBody').innerText.includes('A Night to Remember') && !$('summary').classList.contains('reunion'), 'skip lost the result');
    g.storyEnd(true);
    require(g.rec().story.dusk.wins===wins+1, 'duplicate win');
    const result = {stages, landings, outbound, inbound, height: +height.toFixed(1),
      metres: Math.round(a.dist-distance), seconds: elapsed(), pollinated: f.pollinated,
      summary: $('sumBody').innerText, wins: saved.wins};
    click('sumAgain');
    require(g.dusk !== river && g.dusk.step === 'leave' && !g.dusk.assist, 'dirty restart');
    return result;
  }

  const tour = g.tour, camera = g.camera, chapters = [], inserts = new Set();
  require(tour.species === scenario && tour.duration === 360 && g.autopilot.on, 'wrong film');
  for (let i = 0; i <= hz * tour.duration && !tour.ended; i++) {
    advance();
    if (tour.ended) break;
    if (chapters.at(-1) !== tour.chapter) {
      require(tour.chapter === chapters.length && $('tNote').textContent === tour.note && tour.note,
        'skipped chapter or missing narration');
      chapters.push(tour.chapter);
    }
    if (i % 15 !== 0) continue;
    const position = camera.position.clone(), rotation = camera.quaternion.clone(), fov = camera.fov;
    const shot = tour.scenes.begin();
    if (shot) {
      try {
        require(shot.stage.root.parent === g.scene && !a.model.root.visible, 'film cast not isolated');
        require(camera.position.toArray().every(Number.isFinite) && camera.fov > 0, 'invalid shot camera');
        inserts.add(shot.kind);
      } finally {
        shot.end();
      }
      require(camera.position.equals(position) && camera.quaternion.equals(rotation) &&
        camera.fov === fov && a.model.root.visible, 'shot leaked into flight');
    }
    if (!autoplay && i === hz * 15) {
      const time = tour.time, vision = g.vision.active();
      click('tPause');
      click('bVision');
      advance();
      require(tour.hold && tour.time === time && g.vision.active() !== vision, 'paused vision');
      click('bVision');
      click('tPause');
      click('tReplay');
      require(tour.replay && g.vision.active() === vision, 'replay not started');
      for (let j = 0; j < 11 * hz && tour.replay; j++) advance();
      require(!tour.replay && tour.time === time && camera.position.equals(position), 'replay drift');
    }
  }
  const expected = scenario === 'cockatoo'
    ? ['display','graze','drink','fountain','gumnut','twig','preen','lookout','bin','nest']
    : ['blossom','skim','lick','guard','fig','pup','reunion'];
  require(expected.every(name => inserts.has(name)), 'missing insert among ' + [...inserts]);
  require(chapters.length === 12 && tour.ended && !g.autopilot.on && $('summary').classList.contains('on'),
    'film did not finish');
  const result = {chapters: chapters.length, seconds: elapsed(), inserts: [...inserts],
    autoplay, replay: !autoplay, pausedVision: !autoplay, finalState: a.state, summary: $('sumBody').querySelector('h2').innerText};
  if (autoplay && TWE.exhibit) return result;
  if (autoplay) {
    require(result.summary === tour.film.title, 'wrong film credits');
    document.querySelector('.nextFilm').click();
    require(g.tour && g.tour.species !== scenario && g.autopilot.on, 'next film did not autoplay');
    const narrate = g.save.settings.narrate;
    click('tVoice');
    require(g.save.settings.narrate !== narrate, 'voice control lost after film transition');
    click('tVoice');
    press('ArrowLeft', 3);
    press('KeyR');
    require(g.autopilot.on, 'movement or call key stopped film');
    press('Space');
    require(g.tour.hold, 'Space did not pause');
    press('Space');
    require(!g.tour.hold && g.autopilot.on, 'Space did not resume');
    click('tExit');
  } else click('sumFree');
  require(g.mode === 'free' && !g.tour && !tour.scenes.sets.size, 'stale film');
  return result;
}
