// Skyfold quests and story: quest data and state (saved in the character's prog), talk lines by quest state, "!" and "?" markers
// over NPCs, quest relics in the world (shard fragments, Bram's hammer, Wren's shield), the Waystone glow, the cut-scene and
// dialogue runner (letterbox, scripted camera, text cards), a quest tracker and the Bag's quest log.
// To add a quest: add an entry to QD (steps use the types in STEP below). Later chapters (companions, the second island,
// the Hollow Garden, Old Rootmaw) follow the 'gap' stub at the end of the main chain.
window.QUESTS = (() => {
  const W = WORLD, PL = PLAYER, P = PL.P, CB = COMBAT, S = CB.S, LT = LOOT;
  const QA = /^#(qa|perf|shot=)/.test(location.hash);   // tests and screenshots: no opening, no dialogue boxes
  const V3 = THREE.Vector3;
  let scene, lite, hooks, built = false;

  // ---------- places ----------
  // the chapter this build ends on: change the title here (it shows on the ending card and in the quest log)
  const CHAPTER = { n: 1, title: 'The Dimming Light' };
  const QUARRY = { x: 10, z: -45 };
  const ISLET = { x: 126, z: -3 };
  const LEDGE = () => ({ x: W.TOWER.x, z: W.TOWER.z - 4.5, y: W.TOWER.mid });
  const npc = id => window.TOWN && TOWN.T.npcs.find(p => p.id === id);
  for (const id of ['wrenshield', 'wrenorb', 'wrenquiver']) if (LT.ITEMS[id]) LT.ITEMS[id].quest = true;   // quest rewards: never dropped or sold
  const scampWhere = () => { const z = (MONSTERS.D.scampit.zones || [])[0]; return z && Math.hypot(z.cx - QUARRY.x, z.cz - QUARRY.z) < 15 ? 'in the southern quarry' : 'east of the Old Tower'; };
  const lv = () => S.lv, jl = () => S.jlv;

  // ---------- state (saved) ----------
  // q[id] = { st: 'on' | 'done', s: step, n: count, rel: relic drop spot, got: summits rung }
  const Q = { q: {}, opened: false, lit: 0, keys: [], ch: 0 };   // ch: the last chapter ending you have seen
  const on = id => Q.q[id] && Q.q[id].st === 'on';
  const done = id => !!(Q.q[id] && Q.q[id].st === 'done');

  // ---------- quest data ----------
  // step types: talk (npc, lines, take {id: n}, wait lines) · cond (test) · kill (mob, n, drop: leaves a relic) · relic (id, at, name, lines)
  //   · reach (at, r) · boss (mob, at, r, scene: intro, then kill it) · summits (all four) · later (the story continues in an update)
  // any step: hint (text or fn) for the log and tracker, skip() to pass it at once (old saves), then (scene or lines) on completion
  const QD = {
    lantern: { main: true, lv: 1, title: 'Light the First Lantern', blurb: 'Old Wren thinks you are ready for the Trial of the Sky.', auto: () => Q.opened,
      steps: [
        { t: 'talk', npc: 'wren', hint: 'Talk to Old Wren at the far end of the rope bridge', skip: () => S.trialWon,
          lines: [['Old Wren', 'Ah, the new Novice. You have sky in your eyes, I can tell.'], ['Old Wren', 'Past the Old Tower there is a shrine. The Trial of the Sky. Ring its bell, then stand your ground.'], ['Old Wren', 'I would go myself, but my knees voted no.']] },
        { t: 'cond', test: () => S.trialWon || lv() >= 10 && jl() >= 10, hint: () => `Grow stronger: base level 10 and job level 10 (now ${lv()} and ${jl()})` },
        { t: 'cond', test: () => S.trialWon, hint: 'Step on the shrine by the Old Tower and clear the Trial of the Sky' },
        { t: 'cond', test: () => JOBS.hasJob(), hint: 'Choose your path at the shrine' },
        { t: 'talk', npc: 'bram', hint: 'Bram in Hearthrock has something for you',
          lines: [['Bram', 'So you are the one who rang the Sky Bell. Loud thing. Woke my cat.'], ['Bram', 'Here. A shard lantern. Made it from chips of the Waystone.'], ['Bram', 'It hums when shard light is near. Do not drop it off the bridge. Like I did my hammer.']] },
      ],
      reward: { glints: 150, exp: 350, jexp: 210, items: { red: 5 }, key: 'lantern' } },
    dimming: { main: true, lv: 10, title: 'The Dimming', blurb: 'The lantern and the Waystone hum the same note. Something is wrong.', auto: () => done('lantern'),
      steps: [
        { t: 'talk', npc: 'waystone', hint: 'Hold the shard lantern up to the Waystone', scene: 'dimming' },
        { t: 'talk', npc: 'wren', hint: 'Ask Old Wren about the flicker',
          lines: [['Old Wren', 'You saw it too, then. The Waystone is tired.'], ['Old Wren', 'Every island is held close by a Wayshard. When the shards go dim, the islands drift.'], ['Old Wren', 'The last storm knocked three fragments loose. Bring them home and the stone will brighten.'], ['Old Wren', 'One landed in the far west, where that big thorny grump sleeps. Start there. Bring potions. Lots.']] },
      ],
      reward: { glints: 80, exp: 200, jexp: 120, items: { red: 3 } } },
    thorn: { main: true, lv: 11, title: 'Fragment of the Thornwood', blurb: 'A fragment fell in the far west. The Grumblethorn sleeps on top of it, because it is shiny.', auto: () => done('dimming'),
      steps: [
        { t: 'kill', mob: 'grumblethorn', n: 1, drop: true, hint: 'Calm the Grumblethorn in the far west. It is guarding something shiny.' },
        { t: 'relic', id: 'frag', at: 'drop', name: 'Shard Fragment', hint: 'Pick up the glowing fragment', lines: [['', 'The fragment is warm. Your lantern hums the same note.']] },
        { t: 'talk', npc: 'waystone', hint: 'Bring the fragment to the Waystone in Hearthrock', lit: 1, scene: 'relight1' },
      ],
      reward: { glints: 300, exp: 500, jexp: 300, items: { red: 3, blue: 2 } } },
    quarry: { main: true, lv: 13, title: 'The Cracked Quarry', blurb: 'Pip has heard the rocks in the south are grumbling louder than usual.', auto: () => done('thorn'),
      steps: [
        { t: 'talk', npc: 'pip', hint: 'Pip in Hearthrock has heard a rumour',
          lines: [['Pip', 'Psst. The quarry folk say the rocks down south are grumbling. Louder than usual.'], ['Pip', 'A big old Cragback, they say. Shell like a hill. And something glowing under it.'], ['Pip', 'I only trade in rumours, friend. The fighting is all yours.']] },
        { t: 'boss', mob: 'gravelback', at: QUARRY, r: 16, scene: 'gravelback', hint: 'Find what glows in the southern quarry' },
        { t: 'kill', mob: 'gravelback', n: 1, drop: true, hint: 'Calm Old Gravelback' },
        { t: 'relic', id: 'frag', at: 'drop', name: 'Shard Fragment', hint: 'Pick up the second fragment', scene: 'juno' },
        { t: 'talk', npc: 'waystone', hint: 'Bring the second fragment to the Waystone', lit: 2, scene: 'relight2' },
      ],
      reward: { glints: 450, exp: 750, jexp: 450, items: { blue: 3 }, gear: { novice: 'cleaver', bladeguard: 'cleaver', sparkweaver: 'sapstaff', windrunner: 'featherbow' } } },
    gap: { main: true, lv: 13, title: 'Across the Gap', blurb: 'The last fragment is on the next island, drifting just out of glide range.', auto: () => done('quarry'), chapter: 2,
      steps: [{ t: 'later', hint: `Chapter ${CHAPTER.n + 1} is on its way. The world stays open: explore, fight and help out until then.` }] },

    herbs: { lv: 2, title: 'Tilly’s Missing Herbs', giver: 'tilly', blurb: 'Tilly’s herb basket blew right off her stall.',
      offer: [['Tilly', 'Oh no, oh no. My herb basket blew right off the stall!'], ['Tilly', 'Could you bring me 10 Moss Tufts? The Mossbuns are always nibbling them, so they carry plenty.']],
      steps: [{ t: 'talk', npc: 'tilly', take: { moss: 10 }, hint: () => `Bring Tilly 10 Moss Tufts (you have ${LT.count('moss')})`,
        wait: [['Tilly', 'Still 10 Moss Tufts, please. Mossbuns love the meadow near the start.']], lines: [['Tilly', 'You found them! They smell like rain. Here, take some potions. Take more. You look thin.']] }],
      reward: { glints: 40, exp: 40, jexp: 25, items: { red: 5 } } },
    hammer: { lv: 6, title: 'Bram’s Lost Hammer', giver: 'bram', blurb: 'Bram’s good hammer bounced off the bridge and out to sea.',
      offer: [['Bram', 'My good hammer went off the bridge. Bounced twice and landed on the Lower Islet, I would bet.'], ['Bram', 'You have a cape. Glide out there and find it? I will make it worth the trip.']],
      steps: [
        { t: 'relic', id: 'hammer', at: () => ISLET, name: 'Bram’s Hammer', hint: 'Find Bram’s hammer on the Lower Islet (east, a long glide from the Old Tower)', lines: [['', 'A heavy hammer, a little rusty. It has “BRAM” scratched on the handle. Twice.']] },
        { t: 'talk', npc: 'bram', hint: 'Bring the hammer back to Bram', lines: [['Bram', 'There she is. Smells of sea air now.'], ['Bram', 'Take these stones. Good for refining. And thank you. I mean it.']] },
      ],
      reward: { glints: 100, exp: 130, jexp: 80, items: { stone: 3 } } },
    rumours: { lv: 8, title: 'Pip’s Rumour Mill', giver: 'pip', blurb: 'Pip has four rumours and no way to check them.',
      offer: [['Pip', 'Four rumours, friend. A bell on the Old Tower, a nest on Tablerock, a whistle on Needle Spire, a lost kite on the Lower Islet.'], ['Pip', 'Go and stand on top of each one. Tell me which are true. Rumours are worth more when they are true.']],
      steps: [
        { t: 'summits', hint: () => `Stand on top of the Old Tower, Tablerock, Needle Spire and the Lower Islet (${(Q.q.rumours && Q.q.rumours.got || []).length} of 4)` },
        { t: 'talk', npc: 'pip', hint: 'Tell Pip what you saw', lines: [['Pip', 'All four? The bell rings, the nest is real, the whistle is just wind... and the kite? Keep it.'], ['Pip', 'Here, your share of the rumour money.']] },
      ],
      reward: { glints: 150, exp: 190, jexp: 115, items: { blue: 2 } } },
    laundry: { lv: 5, title: 'The Scampit Problem', giver: 'folk3', blurb: 'A pack of Scampits keeps stealing Maple’s washing.',
      offer: [['Maple', 'Those teal Scampits keep stealing my washing! Socks, mostly. Always the left one.'], ['Maple', `Could you chase off four of them? The pack lives ${scampWhere()}.`]],
      steps: [
        { t: 'kill', mob: 'scampit', n: 4, hint: q => `Chase off 4 Scampits ${scampWhere()} (${q.n} of 4)` },
        { t: 'talk', npc: 'folk3', hint: 'Tell Maple the socks are safe', lines: [['Maple', 'Four of them? My socks thank you. Well, my left socks do.']] },
      ],
      reward: { glints: 80, exp: 100, jexp: 60, items: { red: 3 } } },
    soup: { lv: 4, title: 'Spore Season', giver: 'folk2', blurb: 'Kip’s grandpa is making mushroom soup, and he is short on caps.',
      offer: [['Kip', 'Grandpa is making mushroom soup! But he needs Puffcap caps and I am not allowed past the bridge.'], ['Kip', 'Can you get 5 Spore Caps? Puffcaps puff when you get close. Roll away!']],
      steps: [{ t: 'talk', npc: 'folk2', take: { spore: 5 }, hint: () => `Bring Kip 5 Spore Caps (you have ${LT.count('spore')})`,
        wait: [['Kip', 'Five caps, please! Grandpa says four makes it “just soup”.']], lines: [['Kip', 'Five! Grandpa says thank you and you can have a bowl. I said I would carry it, but I spilled it. Here are some potions instead.']] }],
      reward: { glints: 60, exp: 80, jexp: 50, items: { blue: 2 } } },
    shield: { lv: 10, title: 'Wren’s Old Kit', giver: 'wren', req: () => S.trialWon && done('lantern'), blurb: 'Old Wren lost her travelling kit on the Old Tower, long ago.',
      offer: [['Old Wren', 'You climbed the tower for the trial. Then maybe you saw it. No? Hm.'], ['Old Wren', 'When I was your age I dropped my kit bag on the tower’s rest ledge, halfway up. Never could climb back for it.'], ['Old Wren', 'If it is still there, take what suits your path. It always liked brave people.']],
      steps: [
        { t: 'relic', id: 'shield', at: LEDGE, name: 'Wren’s Old Kit', hint: 'Find Wren’s kit on the Old Tower’s rest ledge (south side, 12 m up)', lines: [['', 'A weathered kit bag: a shield, a glass orb and a quiver, each with a small wren painted on it.']] },
        { t: 'talk', npc: 'wren', hint: 'Bring Old Wren her kit', lines: [['Old Wren', 'Ha! Still in one piece. More than I can say for my knees.'], ['Old Wren', 'Take the piece that suits your path. Shield, orb or quiver, it will serve you well.']] },
      ],
      reward: { glints: 150, exp: 300, jexp: 180, gear: { novice: 'wrenshield', bladeguard: 'wrenshield', sparkweaver: 'wrenorb', windrunner: 'wrenquiver' } } },
  };
  const ORDER = Object.keys(QD);
  const KEYS = { lantern: ['Shard Lantern', 'Bram made it from Waystone chips. It hums near shard light.'] };

  // ambient lines that follow the story (each shows once a session, in the shop panel or the talk box)
  const CHAT = {
    wren: [[() => Q.lit >= 2, 'Two fragments home. The air on the bridge feels warmer already.'], [() => Q.lit >= 1, 'The Waystone is brighter. You did that. My knees are proud of you.']],
    tilly: [[() => Q.lit >= 1, 'The Waystone is glowing brighter! I brewed you a celebration potion. Then I drank it. Sorry.']],
    bram: [[() => Q.lit >= 1, 'Brighter stone, better forge light. Thank you for that.']],
    pip: [[() => done('quarry'), 'A courier with a kite-cape? Juno! She owes me a rumour or two.']],
    folk1: [[() => Q.lit >= 1, 'The Waystone is brighter. Did you do that? The bridge sways less, I swear.']],
    folk2: [[() => Q.lit >= 1, 'Grandpa says the islands used to be one big sky. Now he says “maybe again”!']],
    folk3: [[() => Q.lit >= 2, 'I can see the next island better from my window. Or is it closer?']],
    waystone: [[() => Q.lit >= 2, 'The Waystone sings two notes now. One is still missing.'], [() => done('dimming') && Q.lit < 1, 'The Waystone flickers, tired. It is waiting for its fragments.']],
  };
  const said = new Set();
  function chat(id) {
    for (const [c, l] of CHAT[id] || []) if (c() && !said.has(l)) { said.add(l); return l; }
    return null;
  }

  // ---------- engine ----------
  const step = id => { const q = Q.q[id]; return q && q.st === 'on' ? QD[id].steps[q.s] : null; };
  const hintOf = id => { const s = step(id); if (!s) return ''; return typeof s.hint === 'function' ? s.hint(Q.q[id]) : s.hint; };
  // level gates: a quest opens at its lv; until then the log lists it as locked with a "Lv X" tag
  const lvOk = id => lv() >= (QD[id].lv || 1);
  const avail = id => { const d = QD[id]; return !Q.q[id] && lvOk(id) && (!d.req || d.req()); };
  const locked = id => { const d = QD[id]; return !Q.q[id] && !lvOk(id) && (d.main ? !d.auto || d.auto() : !d.req || d.req()); };
  let lastLv = 0;
  let dirty = false;
  function start(id, quiet) {
    Q.q[id] = { st: 'on', s: 0, n: 0 }; dirty = true;
    if (!quiet) { HUD.popup(QD[id].main ? 'New story quest' : 'New quest', QD[id].title); AUDIO.play('quest'); BLOG.add('level', `Quest: ${QD[id].title}`); }
    enter(id);
  }
  function enter(id) {   // a step begins: pass it at once if it is already done (old saves)
    const s = step(id); if (!s) return;
    if (s.skip && s.skip()) return advance(id, true);
    if (s.t === 'cond' && s.test()) return advance(id, true);
  }
  function advance(id, quiet) {
    const q = Q.q[id], s = QD[id].steps[q.s]; dirty = true;
    if (s.lit) Q.lit = Math.max(Q.lit, s.lit);
    q.s++; q.n = 0;
    const finish = () => { if (q.s >= QD[id].steps.length) complete(id); else { if (!quiet) { const h = hintOf(id); if (h) HUD.say(h); AUDIO.play('qstep'); } enter(id); } };
    if (!quiet && s.scene) play(SCENES[s.scene](), { letter: true, then: finish });
    else if (!quiet && s.then) talkBox(s.then, finish);
    else finish();
  }
  function complete(id) {
    const d = QD[id], r = d.reward || {}, q = Q.q[id]; q.st = 'done'; q.s = d.steps.length; dirty = true;
    const got = [];
    if (r.glints) { LT.L.glints += r.glints; got.push(`${r.glints} Glints`); }
    for (const k in r.items || {}) { LT.add(k, r.items[k]); got.push(`${LT.ITEMS[k].name} x${r.items[k]}`); }
    const gear = jobGear(r.gear); if (gear) { LT.add(gear); got.push(LT.ITEMS[gear].name); }
    if (r.key && !Q.keys.includes(r.key)) { Q.keys.push(r.key); got.push(KEYS[r.key][0]); }
    if (r.exp) { CB.gain(r.exp, r.jexp || 0); got.push(`${r.exp} EXP`); }
    HUD.popup('Quest complete!', `${d.title} · ${got.join(' · ')}`); AUDIO.play('qdone'); BLOG.add('rare', `Quest complete: ${d.title} (${got.join(', ')})`);
    FX.burst(P.pos.x, P.pos.y + 1, P.pos.z, 30, { col: new THREE.Color(0xffe38a), sp: 3.5, size: 0.2, life: 1.1, up: 3 });
    CB.derive(false); save();
  }
  const save = () => { dirty = false; if (hooks) hooks.save(); };
  // gear rewards follow your job: { novice, bladeguard, sparkweaver, windrunner } (a later job falls back to the job it grew from, then Novice)
  function jobGear(g) {
    if (!g || typeof g === 'string') return g;
    const J = JOBS.JOBS[S.job] || {}; return g[S.job] || g[J.from] || g[J.base] || g.novice;
  }
  function rewardText(id) {
    const r = QD[id].reward || {}, t = [];
    if (r.glints) t.push(`${r.glints} Glints`); if (r.exp) t.push(`${r.exp} EXP`);
    for (const k in r.items || {}) t.push(`${LT.ITEMS[k].name} x${r.items[k]}`);
    const g = jobGear(r.gear); if (g) t.push(LT.ITEMS[g].name); if (r.key) t.push(KEYS[r.key][0]);
    return t.join(' · ');
  }

  // combat events: kills count for kill steps; a boss's kill leaves the relic where it fell
  function ev(e) {
    if (e.type !== 'kill' || !e.m) return;
    for (const id of ORDER) {
      const s = step(id); if (!s || s.t !== 'kill' || s.mob !== e.m.T.id) continue;
      const q = Q.q[id]; q.n++; dirty = true;
      if (s.drop) q.rel = { x: e.x, y: e.y - 0.5, z: e.z };
      if (q.n >= s.n) advance(id); else HUD.say(hintOf(id));
    }
  }

  // talking: a quest step with this NPC, then a quest they offer; returns true when a talk box took over
  // where the active quests point, for the map (map.js): a person to talk to, a relic, a boss or the shrine
  function targets() {
    const out = [], npc = id => window.TOWN && TOWN.T.npcs.find(p => p.id === id);
    for (const id of ORDER) {
      const s = step(id); if (!s) continue;
      let at = null;
      if (s.t === 'talk') at = npc(s.npc);
      else if (s.t === 'relic' || s.t === 'boss') at = s.at === 'drop' ? Q.q[id].rel : typeof s.at === 'function' ? s.at() : s.at;
      else if (s.t === 'kill') at = CB.mobs.find(m => m.alive && (m.T.base || m.T).id === s.mob);
      else if (s.t === 'cond' && typeof s.hint === 'string' && /shrine/i.test(s.hint)) at = JOBS.SHR;
      if (at) out.push({ x: at.x, z: at.z, ch: s.t === 'talk' ? '?' : '!', main: !!QD[id].main });
    }
    for (const id of ORDER) if (QD[id].giver && avail(id)) { const p = npc(QD[id].giver); if (p) out.push({ x: p.x, z: p.z, ch: '!', main: !!QD[id].main }); }
    return out;
  }
  // which quest this person has for you right now (a step to hand in or a new offer), or null
  function business(p) {
    for (const id of ORDER) { const s = step(id); if (s && s.t === 'talk' && s.npc === p.id) return QD[id].title; }
    for (const id of ORDER) if (QD[id].giver === p.id && avail(id)) return QD[id].title;
    return null;
  }
  function talk(p, shop) {
    if (QA || !built) return false;
    // a shopkeeper with quest business asks first: Quest, Shop or Leave (John, 2026-12-10)
    const biz = business(p);
    if (biz && p.shop && shop && window.TOWN && TOWN.pick) { TOWN.pick(p, biz, () => questTalk(p, null)); return true; }
    return questTalk(p, shop);
  }
  function questTalk(p, shop) {
    const after = () => { if (p.shop && shop) shop(); };
    for (const id of ORDER) {
      const s = step(id); if (!s || s.t !== 'talk' || s.npc !== p.id) continue;
      if (s.take && Object.keys(s.take).some(k => LT.count(k) < s.take[k])) { talkBox(s.wait, after); return true; }
      for (const k in s.take || {}) for (let i = 0; i < s.take[k]; i++) LT.take(k);
      const lines = s.lines;
      if (lines) talkBox(lines, () => { advance(id); if (!busy()) after(); else queueAfter(after); });
      else { advance(id); if (!busy()) after(); else queueAfter(after); }
      return true;
    }
    for (const id of ORDER) {
      const d = QD[id]; if (d.giver !== p.id || !avail(id)) continue;
      talkBox(d.offer, () => { start(id); save(); after(); });
      return true;
    }
    return false;
  }
  let pendingAfter = null;
  const queueAfter = f => { pendingAfter = f; };

  // ---------- relics: glowing things in the world a step asks you to pick up ----------
  const R = { list: [] };
  const RELIC = {
    frag: () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshToonMaterial({ color: 0x8fe6ff, emissive: 0x2a8ab0 })); m.scale.set(0.8, 1.5, 0.8); g.add(m); return g; },
    hammer: () => { const g = new THREE.Group(), w = W.toon(0x8a5a3c), st = W.toon(0x6a6f80); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 6), w); g.add(h); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.2), st); hd.position.y = 0.4; g.add(hd); g.rotation.z = 0.5; return g; },
    shield: () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18), W.toon(0xb9b1c9)); m.rotation.x = Math.PI / 2; g.add(m); const b = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 20), W.toon(0xf2c14e)); g.add(b); const d = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), W.toon(0x8a5a3c)); d.position.z = 0.05; d.scale.set(1.3, 0.8, 0.5); g.add(d); return g; },
  };
  let beamTex = null, fadeT = null;
  function fadeTex() {   // bright at the bottom, gone at the top (light columns)
    if (fadeT) return fadeT;
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 64, 0, 0);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
    return (fadeT = new THREE.CanvasTexture(c));
  }
  function relicFor(id) {   // keeps one relic per active relic step
    const s = step(id); if (!s || s.t !== 'relic') return null;
    let r = R.list.find(o => o.q === id);
    if (r) return r;
    const q = Q.q[id], at = s.at === 'drop' ? q.rel : typeof s.at === 'function' ? s.at() : s.at; if (!at) return null;
    const y = at.y !== undefined ? at.y : W.groundAt(at.x, at.z, 80).y;
    const g = new THREE.Group(); g.position.set(at.x, y, at.z); scene.add(g);
    const body = RELIC[s.id](); body.position.y = 0.9; g.add(body);
    beamTex = beamTex || W.softTex('rgba(200,245,255,0.9)', 'rgba(200,245,255,0)');
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); halo.scale.setScalar(1.8); halo.position.y = 0.9; g.add(halo);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 40, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xbff2ff, map: fadeTex(), transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.position.y = 20.5; g.add(beam);
    r = { q: id, g, body, halo, beam, x: at.x, y, z: at.z, t: 0 }; R.list.push(r);
    return r;
  }
  function dropRelic(r) { scene.remove(r.g); R.list.splice(R.list.indexOf(r), 1); }

  // ---------- per physics step ----------
  let gb = null;   // Old Gravelback when spawned
  const bossPool = [];
  function tick(dt) {
    if (lastLv && lv() > lastLv) { const g = ORDER.find(i => QD[i].lv > lastLv && QD[i].lv <= lv() && avail(i) && QD[i].giver); if (g) HUD.say(`${npcName(QD[g].giver)} in Hearthrock has a new request`); }
    lastLv = lv();
    if (!built) return;
    for (const id of ORDER) { const d = QD[id]; if (d.auto && !Q.q[id] && lvOk(id) && d.auto()) start(id, !Q.opened || !!d.chapter); }
    if (on('gap') && Q.ch < CHAPTER.n && !QA) { Q.ch = CHAPTER.n; dirty = true; MUSIC.sting(); play(SCENES.chapter(), { letter: true, then: () => { HUD.popup(`Chapter ${CHAPTER.n} complete`, 'Thank you for playing!'); AUDIO.play('qdone'); save(); } }); return; }
    for (const id of ORDER) {
      const s = step(id); if (!s) continue; const q = Q.q[id];
      if (s.t === 'cond' && s.test()) advance(id);
      else if (s.t === 'reach' && Math.hypot(P.pos.x - s.at.x, P.pos.z - s.at.z) < s.r) advance(id);
      else if (s.t === 'relic') {
        const r = relicFor(id);
        if (r && !P.dead && Math.hypot(P.pos.x - r.x, P.pos.z - r.z) < 1.5 && Math.abs(P.pos.y + 0.9 - (r.y + 0.9)) < 2.2) {
          FX.burst(r.x, r.y + 0.9, r.z, 30, { col: new THREE.Color(0xbff2ff), sp: 3, size: 0.2, life: 0.9, up: 2 }); AUDIO.play('relic');
          HUD.popup(s.name, 'Found!'); dropRelic(r);
          if (s.lines && !s.scene) { advance(id, true); talkBox(s.lines, () => { const h = hintOf(id); if (h) HUD.say(h); enter(id); save(); }); }
          else advance(id);
          save();
        }
      } else if (s.t === 'summits') {
        q.got = q.got || [];
        for (const sm of W.SUMMITS) {
          if (q.got.includes(sm.name) || P.state !== 'ground' || P.pos.y < sm.y || Math.hypot(P.pos.x - sm.x, P.pos.z - sm.z) > sm.r) continue;
          q.got.push(sm.name); dirty = true; AUDIO.play('qstep'); HUD.say(`Rumour checked: ${sm.name} (${q.got.length} of 4)`);
          if (q.got.length >= W.SUMMITS.length) advance(id);
          save();
        }
      } else if (s.t === 'boss' && !P.dead && Math.hypot(P.pos.x - s.at.x, P.pos.z - s.at.z) < s.r) {
        spawnBoss(s); advance(id);
      } else if (s.t === 'kill' && s.mob === 'gravelback' && (!gb || !gb.alive) && Math.hypot(P.pos.x - QUARRY.x, P.pos.z - QUARRY.z) < 30) spawnBoss({ at: QUARRY });   // after a reload
    }
    if (dirty) save();
  }
  function spawnBoss(s) {
    if (gb && gb.alive) return gb;
    let best = null;   // a flat open spot near the quarry centre
    for (let k = 0; k < 60 && !best; k++) { const a = k * 2.4, d = k * 0.25, x = s.at.x + Math.cos(a) * d, z = s.at.z + Math.sin(a) * d, sm = W.sample(x, z, true); if (sm.h > W.NONE && sm.ny > 0.94 && sm.h < 8 && W.query(x, sm.h + 0.9, z, 1.3).d > 1.3) best = { x, z }; }
    best = best || s.at;
    gb = CB.spawnMob('gravelback', best.x, best.z, bossPool);
    if (gb) {
      gb.aggro = false; CB.emit('mobSpawn', { m: gb });
      if (!gb.shard) { gb.shard = RELIC.frag(); gb.shard.scale.setScalar(1.7); gb.shard.position.set(0, 1.5, -0.2); gb.shard.rotation.z = 0.4; gb.root.add(gb.shard); }   // the fragment glints on its shell
    }
    return gb;
  }

  // ---------- markers over NPCs ("!" offers a quest, "?" waits for you) ----------
  const MK = { list: new Map(), tex: {} };
  function markTex(ch, col) {
    const k = ch + col; if (MK.tex[k]) return MK.tex[k];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = col; x.strokeStyle = '#2c2340'; x.lineWidth = 5; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#2c2340'; x.font = '900 36px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 32, 34);
    return (MK.tex[k] = new THREE.CanvasTexture(c));
  }
  function markFor(p) {
    for (const id of ORDER) { const s = step(id); if (s && s.t === 'talk' && s.npc === p.id) return s.take && Object.keys(s.take).some(k => LT.count(k) < s.take[k]) ? ['?', '#d9d4ea'] : ['?', '#ffc94d']; }
    for (const id of ORDER) if (QD[id].giver === p.id && avail(id)) return ['!', '#ffc94d'];
    return null;
  }

  // ---------- the Waystone glow: brighter for each fragment home, a flicker while it waits ----------
  const G = { shown: 0, flick: 0, beam: null };
  function waystone(dt, t) {
    const T = window.TOWN && TOWN.T; if (!T || !T.crystal) return;
    G.shown += (Q.lit - G.shown) * Math.min(1, dt * 0.8);
    const tired = done('dimming') && Q.lit < 1 || on('dimming');
    G.flick = Math.max(0, G.flick - dt * 0.6);
    const fl = tired || G.flick > 0 ? (Math.sin(t * 13) * Math.sin(t * 7.3) > 0.55 ? 0.35 : 1) * (1 - G.flick * 0.6) : 1;
    const k = (0.75 + G.shown * 0.35) * fl;
    const m = T.crystal.children[0] && T.crystal.children[0].material; if (m && m.emissive) m.emissiveIntensity = k;
    T.crystal.scale.setScalar(1 + G.shown * 0.12);
    T.halo.material.opacity = (0.1 + 0.06 * Math.sin(t * 2.3) + G.shown * 0.07) * fl;
    T.halo.scale.setScalar(1 + G.shown * 0.12);
    if (!G.beam) {   // a column of light over Hearthrock that grows as the shards relight (seen from the main island)
      G.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, map: fadeTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      T.crystal.parent.add(G.beam);
    }
    const h = 4 + G.shown * 30; G.beam.scale.set(1, h, 1); G.beam.position.y = 2.1 + h / 2; const near = Math.min(1, Math.max(0.35, (CAMERA.cam.position.distanceTo(T.crystal.parent.position) - 4) / 14)); G.beam.material.opacity = (0.06 + G.shown * 0.07) * fl * near; G.beam.visible = G.shown > 0.02 || tired;
  }

  // ---------- render ----------
  const v = new V3();
  function animate(dt, t) {
    if (!built) return;
    for (const r of R.list) { r.t += dt; r.body.rotation.y += dt * 1.6; r.body.position.y = 0.9 + Math.sin(r.t * 2.2) * 0.12; r.halo.material.opacity = 0.55 + 0.2 * Math.sin(r.t * 3); r.beam.material.opacity = 0.22 * Math.min(1, Math.max(0.08, (CAMERA.cam.position.distanceTo(r.g.position) - 3) / 16)); }
    for (const p of (window.TOWN ? TOWN.T.npcs : [])) {
      const want = QA ? null : markFor(p); let s = MK.list.get(p);
      if (!want) { if (s) s.visible = false; continue; }
      if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true })); s.renderOrder = 5; scene.add(s); MK.list.set(p, s); }
      const tex = markTex(want[0], want[1]); if (s.material.map !== tex) { s.material.map = tex; s.material.needsUpdate = true; }
      s.visible = !(window.TOWN && TOWN.isOpen()) && !C.on;
      const hy = p.noBody ? 4.2 : 2.35 * (p.scale || 1);
      s.position.set(p.x, p.y + hy + Math.sin(t * 3 + p.x) * 0.08, p.z);
      const d = v.set(p.x, p.y + hy, p.z).distanceTo(CAMERA.cam.position); s.scale.setScalar(Math.min(1.6, 0.32 + d * 0.022)); if (d < 2.8) s.visible = false;
    }
    waystone(dt, t);
    track();
  }

  // ---------- tracker (HUD) ----------
  let trEl = null, trTxt = '';
  function track() {
    if (!trEl) { trEl = document.createElement('div'); trEl.id = 'qtrack'; const h = document.getElementById('hud'); if (!h) return; h.appendChild(trEl); }
    const id = ORDER.find(i => QD[i].main && on(i)) || ORDER.find(i => on(i));
    const nx = !id && ORDER.find(i => QD[i].main && locked(i) && !QD[i].chapter);
    const txt = id ? `<b>${esc(QD[id].title)}</b>${esc(hintOf(id))}` : nx ? `<b>${esc(QD[nx].title)}</b>Reach level ${QD[nx].lv} to continue the story (now ${lv()})` : '';
    if (txt !== trTxt) { trTxt = txt; trEl.innerHTML = txt; trEl.hidden = !txt; trEl.classList.remove('new'); void trEl.offsetWidth; trEl.classList.add('new'); }
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- quest log (a tab in the Bag) ----------
  function logHTML() {
    const row = (id, cls) => { const d = QD[id], q = Q.q[id];
      if (cls === 'lock') return `<div class="qrow lock"><b>${esc(d.title)}<u class="qlv">Lv ${d.lv}</u></b><small>Unlocks at level ${d.lv}${d.giver ? ' · ' + esc(npcName(d.giver)) : ''}</small></div>`;
      return `<div class="qrow ${cls}"><b>${esc(d.title)}${d.lv > 1 ? `<u class="qlv">Lv ${d.lv}</u>` : ''}</b>${cls === 'on' ? `<small>${esc(hintOf(id))}</small><em>${esc(d.blurb)}</em>` : cls === 'av' ? `<small>${esc(npcName(d.giver))} has something to ask you. Look for the “!”.</small>` : ''}${cls !== 'done' && d.reward ? `<i class="qst">Reward: ${esc(rewardText(id))}</i>` : ''}${q && q.st === 'on' && QD[id].steps.length > 1 ? `<i class="qst">Step ${q.s + 1} of ${QD[id].steps.length}</i>` : ''}</div>`; };
    const main = ORDER.filter(i => QD[i].main), side = ORDER.filter(i => !QD[i].main);
    let h = `<p class="bnote">Main story · Chapter ${CHAPTER.n}: ${esc(CHAPTER.title)}</p>`;
    const cur = main.filter(on);
    const ml = main.filter(i => locked(i) && !QD[i].chapter);
    h += cur.length ? cur.map(i => row(i, 'on')).join('') : ml.length ? '' : '<p class="bnone">Talk to Old Wren by the rope bridge to begin.</p>';
    h += ml.slice(0, 1).map(i => row(i, 'lock')).join('') + (ml.length > 1 ? `<p class="qmore">+${ml.length - 1} more story quests unlock later</p>` : '');
    const doneList = ids => `<details class="qdone"><summary>Completed (${ids.length})</summary>${ids.map(i => '<i class="ic check"></i> ' + esc(QD[i].title)).join('<br>')}</details>`;
    const dn = main.filter(done); if (dn.length) h += doneList(dn);
    h += '<p class="bnote">Side quests</p>';
    const son = side.filter(on), sav = side.filter(i => avail(i) && QD[i].giver), sdn = side.filter(done);
    h += son.map(i => row(i, 'on')).join('') + sav.map(i => row(i, 'av')).join('');
    const slk = side.filter(locked).sort((a, b) => QD[a].lv - QD[b].lv);
    h += slk.slice(0, 1).map(i => row(i, 'lock')).join('') + (slk.length > 1 ? `<p class="qmore">+${slk.length - 1} more side quests unlock later</p>` : '');
    if (!son.length && !sav.length && !slk.length) h += '<p class="bnone">No side quests right now.</p>';
    if (sdn.length) h += doneList(sdn);
    const keys = Q.keys.map(k => `<span class="cs on">${esc(KEYS[k][0])}<small>${esc(KEYS[k][1])}</small></span>`);
    if (Q.lit) keys.push(`<span class="cs on">Waystone<small>${Q.lit} of 3 fragments home</small></span>`);
    if (keys.length) h += `<p class="bnote">Key items</p><p class="bcards">${keys.join('')}</p>`;
    return h;
  }
  const npcName = id => { const p = npc(id); return p ? p.name : id; };

  // ---------- cut-scenes and talk boxes ----------
  // play(beats, {letter, then}): each beat {who, text, cam: {p, l, p2, l2, dur, cut}, fx(), auto (seconds), black (fade from black)}
  const C = { on: false, beats: [], i: -1, t: 0, typed: 0, letter: false, then: null, el: null, cp: new V3(), cl: new V3(), fp: new V3(), fl: new V3(), tp: new V3(), tl: new V3(), tp2: null, tl2: null, cam: false, black: 0, shake: 0 };
  function dom() {
    if (C.el) return C.el;
    const d = document.createElement('div'); d.id = 'cine'; d.hidden = true;
    d.innerHTML = '<i class="lb top"></i><i class="lb bot"></i><div class="blk"></div><div class="ctitle"></div><div class="cbox"><b class="who"></b><p class="txt"></p><span class="nxt">▸</span></div>';
    document.body.appendChild(d);
    d.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); next(); });
    addEventListener('keydown', e => { if (!C.on) return; if (e.code === 'Enter' || e.code === 'NumpadEnter') next(); });
    return (C.el = d);
  }
  const talkBox = (lines, then) => play(lines.map(([who, text]) => ({ who, text })), { letter: false, then });
  function play(beats, o = {}) {
    if (QA) { if (o.then) o.then(); return; }
    const d = dom(); C.on = true; C.beats = beats; C.i = -1; C.letter = !!o.letter; C.then = o.then || null; C.cam = false; C.black = 0;
    d.hidden = false; d.classList.toggle('letter', C.letter); d.classList.toggle('talk', !C.letter); document.body.classList.add(C.letter ? 'cine' : 'talking');
    if (C.letter) { const cam = CAMERA.cam; C.cp.copy(cam.position); cam.getWorldDirection(C.cl).multiplyScalar(10).add(cam.position); }
    beat(0);
  }
  function beat(i) {
    C.i = i; C.t = 0; C.typed = 0; C.shown = -1; const b = C.beats[i]; if (!b) return end();
    const d = C.el; d.querySelector('.who').textContent = b.who || ''; d.querySelector('.who').hidden = !b.who; d.querySelector('.txt').textContent = '';
    d.querySelector('.cbox').classList.toggle('narr', !b.who); d.querySelector('.cbox').hidden = !b.text;
    d.querySelector('.ctitle').innerHTML = b.title || ''; d.querySelector('.ctitle').classList.toggle('on', !!b.title);
    if (b.black === 1) C.black = 1;
    if (b.cam && C.letter) {
      const c = typeof b.cam === 'function' ? b.cam() : b.cam; C.cam = true;
      if (b.cam.cut || c.cut || i === 0) { C.cp.copy(c.p); C.cl.copy(c.l); }
      C.fp.copy(C.cp); C.fl.copy(C.cl); C.tp.copy(c.p); C.tl.copy(c.l); C.tp2 = c.p2 || null; C.tl2 = c.l2 || null; C.dur = c.dur || 1.6; C.drift = c.drift || 7;
    }
    if (b.fx) b.fx();
    if (b.text) AUDIO.play('card');
  }
  function next() {
    if (!C.on || C.t < 0.25) return;
    const b = C.beats[C.i]; if (b && b.text && C.typed < b.text.length) { C.typed = b.text.length; return; }
    beat(C.i + 1);
  }
  function skip() { if (!C.on) return; if (C.letter) { C.i = C.beats.length; end(); } else next(); }
  function end() {
    C.on = false; C.cam = false; const d = C.el; d.hidden = true; document.body.classList.remove('cine', 'talking');
    if (C.letter) CAMERA.set(P.yaw, 0.22);
    if (hooks) hooks.resume();
    const f = C.then; C.then = null; if (f) f();
    if (!C.on && pendingAfter) { const g = pendingAfter; pendingAfter = null; g(); }
  }
  // per frame while busy: typewriter, auto-advance, the input that advances or skips
  function input(dt, inp, esc2) {
    if (!C.on) return;
    C.t += dt; const b = C.beats[C.i];
    if (b && b.text) { C.typed += dt * 52; const n = Math.min(b.text.length, Math.floor(C.typed)); if (n !== C.shown) { C.shown = n; C.el.querySelector('.txt').textContent = b.text.slice(0, n); } C.el.querySelector('.nxt').classList.toggle('on', n >= b.text.length); }
    C.black += ((b && b.black !== undefined ? b.black : 0) - C.black) * Math.min(1, dt * (b && b.black === 1 ? 20 : 1.4));
    C.el.querySelector('.blk').style.opacity = C.black.toFixed(3);
    if (esc2) return skip();
    if (inp && (inp.attack || inp.talk || inp.jump)) next();
    if (b && b.auto && C.t > b.auto) beat(C.i + 1);
  }
  // the scripted camera: ease from the last shot to this one, then drift slowly
  const e3 = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  function cam(dt, camera) {
    if (!C.on || !C.letter || !C.cam) return false;
    const k = e3(C.t / C.dur);
    C.cp.lerpVectors(C.fp, C.tp, k); C.cl.lerpVectors(C.fl, C.tl, k);
    if (C.tp2 && C.t > C.dur) { const k2 = Math.min(1, (C.t - C.dur) / C.drift); C.cp.lerpVectors(C.tp, C.tp2, e3(k2)); C.cl.lerpVectors(C.tl, C.tl2 || C.tl, e3(k2)); }
    camera.position.copy(C.cp); C.shake *= Math.exp(-dt * 4);
    if (C.shake > 0.002) camera.position.add(v.set((Math.random() - 0.5) * C.shake, (Math.random() - 0.5) * C.shake, (Math.random() - 0.5) * C.shake));
    camera.lookAt(C.cl); camera.fov += (55 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
    return true;
  }
  const busy = () => C.on;

  // ---------- the scenes ----------
  const vv = (x, y, z) => new V3(x, y, z);
  const head = (o, y = 1.4) => vv(o.x, (o.y !== undefined ? o.y : o.pos.y) + y, o.z !== undefined ? o.z : o.pos.z);
  // is the view from a to b blocked by terrain, a wall or a tree crown?
  function blocked(a, b) {
    for (let i = 1; i < 14; i++) {
      const k = i / 14, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k;
      if (W.dist(x, y, z, 0.25) < 0.25) return true;
      for (const t of W.trees) if (Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3 && Math.hypot(t.x - x, t.z - z) < 2.6 * t.s && y > t.y + 1.8 && y < t.y + 7 * t.s) return true;
    }
    return false;
  }
  // a spot in front of someone (or something), looking back at them; swings around until nothing is in the way
  function front(o, yaw, dist, h, side = 0) {
    const tgt = vv(o.x, o.y + 1.2, o.z);
    for (const d of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const s = Math.sin(yaw + d), c = Math.cos(yaw + d), p = vv(o.x + s * dist + c * side, o.y + h, o.z + c * dist - s * side);
      if (!blocked(p, tgt)) return p;
    }
    return vv(o.x + Math.sin(yaw) * dist, o.y + h + 3, o.z + Math.cos(yaw) * dist);
  }
  const stone = () => { const T = TOWN.T, c = TOWN.C, y = T.crystal ? T.crystal.parent.position.y : W.groundAt(c.x, c.z, 50).y; return { x: c.x, y, z: c.z }; };
  const me = () => ({ x: P.pos.x, y: P.pos.y, z: P.pos.z });
  const SCENES = {
    opening: () => {
      const s = stone(), m = me(), wren = npc('wren') || { x: 0, y: 0, z: 0, yaw: 0 }, sp = { x: W.SPAWN.x, y: W.groundAt(W.SPAWN.x, W.SPAWN.z, 60).y, z: W.SPAWN.z };
      const look = vv(s.x, s.y + 2, s.z), dx = s.x - sp.x, dz = s.z - sp.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      return [
        { black: 1, title: 'Sky<span>fold</span>', auto: 2.6, fx: () => AUDIO.play('hum'), cam: { p: vv(sp.x - ux * 8, sp.y + 30, sp.z - uz * 8), l: look, p2: vv(sp.x + ux * 12, sp.y + 26, sp.z + uz * 12), l2: look, drift: 14, cut: true } },
        { black: 0, text: 'The islands of Skyfold used to sit close enough to walk between.' },
        { text: 'Each one is held near the others by a Wayshard, a crystal that hums and keeps the air warm.' },
        { text: 'But the shards are going dim. Every season, the islands drift a little further apart.', cam: { p: vv(s.x - ux * 16 + uz * 7, s.y + 6, s.z - uz * 16 - ux * 7), l: look, p2: vv(s.x - ux * 11 + uz * 4, s.y + 4, s.z - uz * 11 - ux * 4), l2: look, dur: 2.4, drift: 10 }, fx: () => { G.flick = 1; } },
        { text: 'Hearthrock’s Waystone is the last bright one. Someone will have to climb out to the others.', cam: { p: front(m, P.yaw, 3.6, 1.5, 0.8), l: head(m, 1.2), p2: front(m, P.yaw, 3.0, 1.3, -0.6), l2: head(m, 1.2), dur: 2.2, drift: 8 } },
        { who: 'Old Wren', text: Math.hypot(m.x - s.x, m.z - s.z) < W.TOWN.r + 1 ? 'Novice! Over here, across the bridge. I have a job for young knees.' : 'Novice! Over here, by the bridge. I have a job for young knees.', cam: { p: front(wren, wren.yaw, 3.4, 1.6, 0.9), l: head(wren, 1.1), p2: front(wren, wren.yaw, 2.8, 1.4, 0.3), l2: head(wren, 1.1), dur: 2.2, drift: 8 } },
      ];
    },
    dimming: () => {
      const s = stone(), look = vv(s.x, s.y + 2.1, s.z);
      return [
        { text: 'You lift the shard lantern. It hums, and the Waystone hums back.', cam: { p: vv(s.x + 5, s.y + 2.4, s.z + 3), l: look, p2: vv(s.x + 3, s.y + 2.8, s.z + 5), l2: look, cut: true } },
        { text: 'Then the light stutters. For a moment, all of Hearthrock goes cold.', fx: () => { G.flick = 1.4; AUDIO.play('dim'); C.shake = 0.08; }, cam: { p: vv(s.x + 2.2, s.y + 1.6, s.z + 2.6), l: look, dur: 1.2, p2: vv(s.x + 2.6, s.y + 1.8, s.z + 2.0), l2: look } },
        { text: 'Far out past the cloud sea, the other islands slide a little further away.', cam: { p: vv(s.x - 6, s.y + 7, s.z - 6), l: vv(s.x - 60, s.y - 5, s.z - 30), dur: 2.4, p2: vv(s.x - 7, s.y + 8, s.z - 4), l2: vv(s.x - 60, s.y - 2, s.z + 10) } },
      ];
    },
    chapter: () => {
      const s = stone(), look = vv(s.x, s.y + 6, s.z), sp = { x: W.SPAWN.x, y: W.groundAt(W.SPAWN.x, W.SPAWN.z, 60).y, z: W.SPAWN.z };
      const dx = s.x - sp.x, dz = s.z - sp.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
      return [
        { text: 'Two fragments are home. The Waystone sings, and for now the islands hold still.', cam: { p: vv(s.x - ux * 30 + uz * 12, s.y + 14, s.z - uz * 30 - ux * 12), l: look, p2: vv(s.x - ux * 22 + uz * 16, s.y + 18, s.z - uz * 22 - ux * 16), l2: vv(s.x, s.y + 12, s.z), cut: true, drift: 12 } },
        { text: 'Far past the cloud sea, a kite-cape catches the wind. Juno is waiting for you on the next island.', cam: { p: vv(sp.x, sp.y + 24, sp.z), l: vv(sp.x + 200, sp.y + 4, sp.z), dur: 2.6, p2: vv(sp.x + 10, sp.y + 22, sp.z + 4), l2: vv(sp.x + 200, sp.y + 10, sp.z + 20) } },
        { text: 'And deep below, something with roots turns over in its sleep.', fx: () => { C.shake = 0.12; AUDIO.play('dim'); } },
        { black: 1, title: `Chapter ${CHAPTER.n}<br><span>${CHAPTER.title}</span><small>complete</small>`, auto: 3.2, fx: () => AUDIO.play('relight') },
        { black: 1, title: `<small>The story continues in Chapter ${CHAPTER.n + 1}.<br>The world stays open: keep exploring, fighting and helping out.</small>`, auto: 4 },
        { black: 0, auto: 1.2 },
      ];
    },
    relight1: () => relight('The fragment slides home with a soft click. The Waystone breathes in.', 'Somewhere far off, the islands stop drifting. Just for now.'),
    relight2: () => relight('The second fragment clicks into place. The Waystone sings two notes now.', 'The light reaches past the bridge, out over the cloud sea. One fragment to go.'),
    gravelback: () => {
      const m = gb || { x: QUARRY.x, y: W.groundAt(QUARRY.x, QUARRY.z, 50).y, z: QUARRY.z }, me0 = me(), yaw = Math.atan2(me0.x - m.x, me0.z - m.z);
      return [
        { text: 'The quarry is quiet. Too quiet. Something glows on top of a hill of stone.', cam: { p: front(m, yaw, 12, 5, 3), l: vv(m.x, m.y + 1, m.z), p2: front(m, yaw, 9, 3.5, 1), l2: vv(m.x, m.y + 1.2, m.z), cut: true } },
        { text: 'The hill opens one eye. Old Gravelback has slept on that fragment for a very long time.', fx: () => { C.shake = 0.25; AUDIO.play('slam'); if (gb) { gb.st = 'wind'; gb.t = 0.6; } }, cam: { p: front(m, yaw, 5.5, 1.6, 1.5), l: vv(m.x, m.y + 1.4, m.z), dur: 0.9, p2: front(m, yaw, 5, 1.3, 1), l2: vv(m.x, m.y + 1.5, m.z) } },
        { text: 'It is not happy to be woken.', fx: () => { C.shake = 0.15; } },
      ];
    },
    juno: () => {
      const m = me();
      return [
        { text: 'A gust drops out of the sky, and someone drops with it.', fx: () => AUDIO.play('gust'), cam: { p: front(m, P.yaw + 0.6, 4.5, 2.2), l: head(m, 2.5), p2: front(m, P.yaw + 0.4, 4, 1.6), l2: head(m, 1.2), cut: true } },
        { who: 'Juno', text: 'Whoa, careful! Is that a Wayshard fragment? I am Juno. Courier. I deliver anything, anywhere, mostly on time.' },
        { who: 'Juno', text: 'Feel that tug, deep in the ground? Something down there is pulling the islands apart. Something with roots.' },
        { who: 'Juno', text: 'I will scout the next island from the air. Bring that fragment home, and find me when the wind is right!' },
      ];
    },
  };
  function relight(a, b) {
    const s = stone(), look = vv(s.x, s.y + 2.1, s.z);
    return [
      { text: a, fx: () => { AUDIO.play('relight'); FX.burst(s.x, s.y + 2.1, s.z, 40, { col: new THREE.Color(0xbff2ff), sp: 4, size: 0.24, life: 1.4, up: 2 }); FX.wave(s.x, s.y + 0.2, s.z, 6, 0x9fe8ff, 1.2); }, cam: { p: vv(s.x + 4.5, s.y + 1.8, s.z + 4.5), l: look, p2: vv(s.x + 6, s.y + 5, s.z + 2), l2: look, cut: true } },
      { text: b, cam: { p: vv(s.x + 10, s.y + 9, s.z + 14), l: vv(s.x, s.y + 8, s.z), dur: 2.4, p2: vv(s.x + 12, s.y + 14, s.z + 18), l2: vv(s.x, s.y + 16, s.z) } },
    ];
  }
  // the opening plays the first time a character steps into the world
  function begin() {
    if (QA || Q.opened) return;
    play(SCENES.opening(), { letter: true, then: () => { Q.opened = true; start('lantern'); save(); } });
  }

  // ---------- save / load ----------
  const saveState = () => ({ v: 1, q: JSON.parse(JSON.stringify(Q.q)), opened: Q.opened, lit: Q.lit, keys: Q.keys.slice(), ch: Q.ch });
  function load(o) {
    Q.q = {}; Q.opened = false; Q.lit = 0; Q.keys = []; Q.ch = 0; for (const r of R.list.slice()) dropRelic(r); said.clear(); lastLv = 0;
    if (!o || typeof o !== 'object') return;
    Q.ch = Number.isInteger(o.ch) ? Math.max(0, o.ch) : 0;
    Q.opened = o.opened === true; Q.lit = Number.isInteger(o.lit) ? Math.max(0, Math.min(3, o.lit)) : 0;
    Q.keys = Array.isArray(o.keys) ? o.keys.filter(k => KEYS[k]) : [];
    for (const id in (o.q && typeof o.q === 'object' ? o.q : {})) {
      const d = QD[id], q = o.q[id]; if (!d || !q || (q.st !== 'on' && q.st !== 'done')) continue;
      const s = Number.isInteger(q.s) ? Math.max(0, Math.min(d.steps.length - (q.st === 'on' ? 1 : 0), q.s)) : 0;
      const c = { st: q.st, s, n: Number.isInteger(q.n) ? Math.max(0, q.n) : 0 };
      if (q.rel && [q.rel.x, q.rel.y, q.rel.z].every(n => typeof n === 'number' && isFinite(n))) c.rel = { x: q.rel.x, y: q.rel.y, z: q.rel.z };
      if (Array.isArray(q.got)) c.got = q.got.filter(n => W.SUMMITS.some(sm => sm.name === n));
      Q.q[id] = c;
    }
  }

  // ---------- init ----------
  function init(sc, isLite, h) {
    scene = sc; lite = isLite; hooks = h;
    // Old Gravelback: a bigger, older Cragback that sleeps on the second fragment (spawned by its quest, never respawns)
    const base = MONSTERS.D.cragback;
    MONSTERS.D.gravelback = Object.assign(Object.create(base), { id: 'gravelback', name: 'Old Gravelback', lv: 14, r: 1.5, hp: 2600, atk: 40, def: 26, exp: 620, jexp: 400, respawn: 1e9, leash: 34, sight: 10, boss: true,
      glints: [160, 260], drops: [['cragshell', 1], ['stone', 1], ['red', 0.7], ['blue', 0.5], ['cragplate', 0.12], ['cragshield', 0.12], ['c_cragback', 0.06]],
      reset: m => { if (base.reset) base.reset(m); m.root.scale.setScalar(1.5); } });
    if (AUDIO.add) {
      const { tone, nz, chime } = AUDIO.fx;
      AUDIO.add('quest', () => chime([784, 988, 1175, 1568], { gap: 0.09, dur: 0.6, gain: 0.06 }));
      AUDIO.add('qstep', () => chime([1047, 1319], { gap: 0.07, dur: 0.35, gain: 0.045 }));
      AUDIO.add('qdone', () => { chime([523, 659, 784, 1047, 1319], { gap: 0.1, dur: 0.9, gain: 0.07 }); tone({ type: 'sine', f: 262, dur: 1.2, gain: 0.05, t: 0.4, bus: 'ui' }); });
      AUDIO.add('relic', () => { chime([1568, 2093, 2637], { gap: 0.06, dur: 0.7, gain: 0.05 }); nz({ type: 'highpass', f: 4000, q: 0.5, gain: 0.04, dur: 0.4 }); });
      AUDIO.add('card', () => tone({ type: 'triangle', f: 880, f2: 990, dur: 0.05, gain: 0.025, bus: 'ui' }));
      AUDIO.add('hum', () => { tone({ type: 'sine', f: 110, dur: 3.2, gain: 0.08, a: 0.8, bus: 'ui' }); tone({ type: 'sine', f: 165, dur: 3, gain: 0.05, a: 1, t: 0.3, bus: 'ui' }); chime([659, 988], { gap: 0.6, dur: 1.6, gain: 0.03 }); });
      AUDIO.add('dim', () => { tone({ type: 'sawtooth', f: 330, f2: 110, dur: 1.2, gain: 0.04, lp: 900, bus: 'ui' }); nz({ f: 2000, f2: 200, q: 1, gain: 0.05, dur: 1 }); });
      AUDIO.add('relight', () => { chime([523, 784, 1047, 1568, 2093], { gap: 0.12, dur: 1.4, gain: 0.06 }); tone({ type: 'sine', f: 131, dur: 2.4, gain: 0.06, a: 0.3, bus: 'ui' }); });
      AUDIO.add('gust', () => nz({ type: 'bandpass', f: 400, f2: 1800, q: 0.8, gain: 0.12, a: 0.2, dur: 0.9 }));
    }
    built = true;
  }

  return { targets, CHAPTER, Q, QD, ORDER, SCENES, init, tick, ev, talk, chat, animate, cam, input, busy, play, talkBox, begin, save: saveState, load, logHTML, on, done, start, advance, spawnBoss, lvOk, locked, relics: R.list, get gb() { return gb; } };
})();
