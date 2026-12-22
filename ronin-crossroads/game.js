import { stats, restore, sheet } from './progression.js';
const artKeys = ['road', 'forest', 'hero', 'moon', 'relics', 'samurai', 'mirror', 'stride', 'hana'];
import { r as phaser } from './vendor/phaser.js';
import { frame, paint, clamp, lengthOf, spriteSheet } from './paint.js';
import { music, play, wake, toggle, silent } from './audio.js';

const Phaser = phaser();
const $ = (id) => document.getElementById(id);
const visible = (id, on) => ($(id).hidden = !on);
const icon = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const ui = $('game'),
  modal = $('modal'),
  input = window.RoninMobileInput;
const g = {
  mode: 'title',
  zone: 'road',
  time: 0,
  step: 0,
  walk: 0,
  flash: 0,
  x: 465,
  dir: 1,
  target: null,
  found: 0,
  prayed: false,
  style: '',
  duel: null,
  chest: 820,
  trial: false,
  bell: false,
  gear: '',
  skills: [],
  prayerUntil: 0,
  seeking: false,
  lights: [465, 1170, 1860],
};
const holds = new Map();
let f,
  art = {},
  pixel = 1,
  scene,
  notice = 0,
  beat = 0,
  marks = [],
  lockedUntil = 0,
  previousSize = '';
const walking = () => g.mode === 'road' || g.mode === 'forest';
const allLit = () => g.found === 7;
const storageKey = 'ronin-crossroads.checkpoint.v1';
let save = null;
try {
  const raw = JSON.parse(localStorage.getItem(storageKey));
  if (
    raw &&
    ['road', 'forest', 'hana', 'ready'].includes(raw.mode) &&
    Number.isFinite(raw.x) &&
    Number.isInteger(raw.found) &&
    raw.found >= 0 &&
    raw.found <= 7 &&
    ['', 'stone', 'flame'].includes(raw.style)
  )
    save = raw;
} catch {}
function record(mode) {
  save = mode
    ? {
        mode,
        prayed: g.prayed,
        found: g.found,
        style: g.style,
        x: g.x,
        skills: [...g.skills],
        gear: g.gear,
        bell: g.bell,
      }
    : null;
  try {
    if (save) localStorage.setItem(storageKey, JSON.stringify(save));
    else localStorage.removeItem(storageKey);
  } catch {}
}
function toast(message) {
  $('toast').textContent = message;
  notice = 2.2;
}
function quiet() {
  g.seeking = false;
  holds.clear();
  g.target = null;
  g.walk = 0;
}
function journalLabel() {
  const { level, points } = stats(g);
  $('journal').innerHTML =
    icon('scroll') + '<span>Lv. ' + level + '</span>' + (points ? '<em>+' + points + '</em>' : '');
}
function journal() {
  if (modal.open || $('journal').hidden) return;
  quiet();
  sheet(
    g,
    modal,
    () => {
      play('select');
      record(g.mode === 'loss' ? 'ready' : g.mode);
      journalLabel();
      if (g.mode === 'ready') updateSummary();
    },
    () => {
      if (g.mode !== 'forest') {
        g.x = 1660;
        g.style = '';
        mode('forest');
      }
      seekChest();
    },
  );
}
$('journal').onclick = journal;
function mode(name) {
  quiet();
  g.mode = name;
  ui.dataset.mode = name;
  lockedUntil = performance.now() + 280;
  $('toast').textContent = '';
  const title = name === 'title',
    walk = walking(),
    battle = name === 'duel';
  g.zone =
    g.trial || name === 'chest' || name === 'wonChest'
      ? 'forest'
      : title || name === 'road'
        ? 'road'
        : name === 'forest' || name === 'hana'
          ? 'forest'
          : 'moon';
  visible('brand', title);
  visible('screen', title && !!document.fullscreenEnabled);
  visible('menu', !title);
  visible('title', title);
  visible('travel', walk);
  visible('journal', walk || ['ready', 'hana', 'loss'].includes(name));
  journalLabel();
  visible('duel', battle);
  visible('story', !walk && !title && !battle);
  $('story').className = name === 'hana' ? 'hana' : '';
  if (title) {
    $('begin').disabled = false;
    $('begin').querySelector('span').textContent = save ? 'Continue' : 'Begin Journey';
    visible('new', !!save);
    return;
  }
  if (walk) landmarks();
  if (walk || name === 'hana' || name === 'ready') record(name);
}
function resumeRun() {
  wake();
  play('light');
  g.flash = 0.55;
  g.x = save?.x ?? 465;
  g.trial = false;
  g.seeking = false;
  g.prayerUntil = 0;
  g.prayed = !!save?.prayed;
  g.found = save?.found ?? 0;
  g.style = save?.style ?? '';
  restore(g, save);
  g.duel = null;
  g.dir = 1;
  switch (save?.mode) {
    case 'ready':
      brief();
      break;
    case 'hana':
      meet();
      break;
    default:
      mode(save?.mode || 'road');
  }
}
function arrive() {
  if (g.mode === 'road') {
    if (Math.abs(g.x - 146) < 46 && !g.prayed) {
      g.prayed = true;
      g.prayerUntil = g.time + 0.8;
      if (!g.gear) g.gear = 'jade';
      play('light');
      g.flash = 0.32;
      toast('Pine jade · +1 health · 25 XP');
      record('road');
      landmarks();
    }
    if (g.x >= 847) {
      g.x = 105;
      mode('forest');
      g.flash = 0.7;
      play('light');
    }
    return;
  }
  if (g.seeking && Math.abs(g.x - g.chest) < 15) {
    chest();
    return;
  }
  g.lights.forEach((x, i) => {
    if (Math.abs(g.x - x) < 56 && !(g.found & (1 << i))) {
      g.found |= 1 << i;
      play('light');
      g.flash = 0.26;
      record('forest');
      landmarks();
      const s = stats(g);
      toast(
        allLit()
          ? 'Oni mask found · +25 XP'
          : s.xp % 50 === 0
            ? 'Level ' + s.level + ' · Training point earned'
            : 'Lantern lit · +25 XP',
      );
    }
  });
  if (g.x >= 2395 && allLit()) meet();
}
function seekChest() {
  if (g.mode !== 'forest' || g.bell) return;
  if (Math.abs(g.x - g.chest) < 15) chest();
  else {
    walkTo(g.chest);
    g.seeking = true;
  }
}
function chest() {
  g.seeking = false;
  record('forest');
  panel(
    'chest',
    'Side quest · The lost bell',
    'A sealed chest',
    'You hear a small bronze bell inside. A sentry in rusted armor steps from the mist. “I swore to guard this until the keeper returned.”',
    [
      [
        'Challenge him',
        () => {
          g.trial = true;
          battle();
        },
        'Parry gold, dodge blue, then strike',
      ],
      ['Leave it', () => mode('forest'), 'Continue to Hana'],
    ],
  );
}
function trialResult(won) {
  g.trial = false;
  if (won) {
    g.bell = true;
    g.gear = 'bell';
    play('win');
    record('forest');
    panel(
      'wonChest',
      'Side quest complete · +25 XP',
      'The temple bell',
      'The sentry bows. “Take it to Hana. Tell her I kept my word.” The bell is equipped. It will save you from one fatal blow.',
      [['Continue', () => mode('forest')]],
    );
  } else {
    panel(
      'chest',
      'The lost bell',
      'Driven back',
      'The sentry bars your way. Match his signal, then counter when his guard drops.',
      [
        [
          'Retry',
          () => {
            g.trial = true;
            battle();
          },
        ],
        ['Leave it', () => mode('forest'), 'The forest path is still open'],
      ],
    );
  }
}
function landmarks() {
  journalLabel();
  const road = g.mode === 'road';
  $('area').textContent = road ? 'I  ·  The Crossroads' : 'II  ·  Bamboo Forest';
  const count = g.lights.filter((x, i) => g.found & (1 << i)).length;
  $('task').textContent = road
    ? 'Enter the bamboo forest'
    : allLit()
      ? 'Speak with Hana'
      : 'Light the lanterns · ' + count + ' / 3';
  marks = road
    ? [{ x: 880, label: 'Forest', action: 'To forest', lift: 0.45 }]
    : g.lights
        .map((x, i) => ({ x, label: 'Light', action: 'To light', i, lift: 0.86 }))
        .filter((m) => !(g.found & (1 << m.i)))
        .slice(0, 1);
  if (road && !g.prayed) marks.push({ x: 146, label: 'Shrine', action: 'To shrine', lift: 0.78 });
  if (!road && allLit()) marks.push({ x: 2440, label: 'Hana', action: 'Meet Hana', lift: 1.1 });
  if (!road && !g.bell)
    marks.push({ x: g.chest, label: 'Chest', action: 'Chest', lift: 0.45, optional: true });
  $('labels').replaceChildren();
  for (const marker of marks) {
    const b = document.createElement('button');
    b.innerHTML = '<span></span><i></i>';
    marker.b = b;
    b.setAttribute('aria-label', 'Walk to ' + marker.label);
    b.onclick = marker.optional ? seekChest : () => walkTo(marker.x);
    if (marker.optional) b.className = 'side';
    $('labels').append(b);
  }
  $('interact').innerHTML = marks[0].action + icon(marks[0].x < g.x ? 'back' : 'next');
}
function positionMarks() {
  for (const m of marks) {
    const x = f.screen(m.x);
    if (m.optional) {
      m.b.hidden = !g.found;
      if (m.b.hidden) continue;
    }
    const edge = x < 40 ? '← ' : x > f.w - 40 ? ' →' : '';
    const label = edge === '← ' ? edge + m.label : m.label + edge;
    if (m.b.firstChild.textContent !== label) m.b.firstChild.textContent = label;
    m.b.style.left = clamp(x, 54, f.w - 54) + 'px';
    const lift = m.optional && Math.abs(x - f.screen(g.x)) < f.height * 0.47 ? 1.09 : m.lift;
    m.b.style.top = f.floor - f.height * lift + 'px';
  }
}
function walkTo(x) {
  if (!walking() || modal.open) return;
  g.seeking = false;
  g.target = x;
  wake();
}
function travel(dt) {
  let direction = Math.sign([...holds.values()].reduce((a, v) => a + v, 0));
  if (g.target !== null) direction = Math.sign(g.target - g.x);
  const distance = dt * 330;
  const old = g.x;
  g.x = clamp(
    g.target !== null && Math.abs(g.target - g.x) <= distance ? g.target : g.x + direction * distance,
    65,
    lengthOf(g.zone) - 70,
  );
  if (g.target !== null && (g.x === g.target || old === g.x)) g.target = null;
  if (g.x !== old) {
    g.dir = direction;
    g.prayerUntil = 0;
    const step = g.step;
    g.step += (Math.abs(g.x - old) * f.unit * 6.3) / f.height;
    if (Math.floor(step / Math.PI) !== Math.floor(g.step / Math.PI)) play('step');
    arrive();
  }
  g.walk = clamp(g.walk + (old === g.x ? -1 : 1) * dt * 11, 0, 1);
}
function panel(id, eyebrow, title, copy, buttons) {
  mode(id);
  const box = document.createElement('div');
  box.className = 'panel';
  box.innerHTML = '<small>' + eyebrow + '</small><h2>' + title + '</h2><p>' + copy + '</p>';
  for (const [label, act, detail] of buttons) {
    const b = document.createElement('button');
    b.className = detail ? 'choice' : 'brush';
    b.innerHTML = label + (detail ? '<span>' + detail + '</span>' : icon('next'));
    b.onclick = () => {
      if (g.mode !== id || modal.open || performance.now() < lockedUntil) return;
      wake();
      play('select');
      act();
    };
    box.append(b);
  }
  $('story').replaceChildren(box);
  box.tabIndex = -1;
  box.focus({ preventScroll: true });
}
function meet() {
  g.flash = 0.45;
  panel(
    'hana',
    'Keeper of the gate',
    'Hana',
    g.bell
      ? '“That bell belonged to my brother. If you hear his voice inside the mirror, ring it. Promise me you will listen before you strike.”'
      : '“I lit these lanterns with my brother. Tonight you carried his flame. Beyond the gate, your own shadow holds the blade. How will you meet it?”',
    [
      ['Like stone', () => choose('stone'), 'More time to parry and dodge'],
      ['Like fire', () => choose('flame'), 'Stronger counterattacks'],
    ],
  );
}
function choose(style) {
  g.style = style;
  g.flash = 0.6;
  brief();
}
function updateSummary() {
  const s = stats(g);
  $('summary').textContent =
    'Lv. ' + s.level + '   ·   ' + s.life + ' health   ·   ' + s.damage + ' damage';
}
function brief() {
  g.duel = makeDuel();
  panel(
    'ready',
    'III  ·  The mirror gate',
    'Mirror Ronin',
    'Match the signal before it fades. <b style="color:#ffd076">Parry</b> a gold slash. <b style="color:#8ee5ff">Dodge</b> a blue sweep. Then <b>Strike</b> while your reflection is open.',
    [['Draw sword', battle]],
  );
  $('story').querySelector('p').insertAdjacentHTML('afterend', '<small id="summary"></small>');
  updateSummary();
}
function makeDuel() {
  const { life, damage, delay, heal } = stats(g);
  return {
    phase: 'rest',
    duration: 1,
    left: 1,
    life,
    maxLife: life,
    hp: g.trial ? 4 : 8,
    maxHP: g.trial ? 4 : 8,
    damage,
    delay,
    heal,
    turn: 0,
    kind: '',
    defense: '',
  };
}
const colors = { parry: '#ffcf68', dodge: '#83e5ff', strike: '#ffad97' };
const moves = Object.keys(colors);
function phase(name, length, text, action = '') {
  const d = g.duel;
  d.phase = name;
  d.duration = length;
  d.left = length;
  $('duel').dataset.phase = name;
  $('call').querySelector('span').textContent = text;
  $('call').style.setProperty('--cue', colors[action] || '#fff1d7');
  moves.forEach((k) => {
    $(k).classList.toggle('lit', action === k);
    $(k).style.setProperty('--cue', colors[k]);
  });
}
function bars() {
  const d = g.duel;
  for (const [id, n, max] of [
    ['life', d.life, d.maxLife],
    ['enemy', d.hp, d.maxHP],
  ]) {
    $(id).innerHTML = '<i></i>'.repeat(n) + '<i class="lost"></i>'.repeat(max - n);
    $(id).setAttribute('aria-label', n + ' of ' + max);
  }
}
function battle() {
  mode('duel');
  g.flash = 0.55;
  g.duel = makeDuel();
  bars();
  $('foe').innerHTML = g.trial ? 'Sentry' : 'Mirror<span class="long"> Ronin</span>';
  phase('rest', 1.55, g.trial ? 'Forest sentry' : 'Read the blade');
}
function defend() {
  const d = g.duel;
  const success = d.kind === d.defense;
  phase('clash', 0.56, success ? (d.kind === 'parry' ? 'Parried' : 'Evaded') : 'Wounded');
  if (!success) {
    if (d.life === 1 && d.heal) {
      d.heal = false;
      play('bell');
      phase('clash', 0.85, 'Bell · Saved');
      return;
    }
    d.life--;
    g.flash = 0.36;
    bars();
    play('hurt');
  } else play(d.kind);
}
function action(key) {
  if (g.mode !== 'duel' || modal.open) return;
  if (!moves.includes(key)) return;
  const d = g.duel;
  if (d.phase === 'cue' && !d.defense) {
    if (key === 'strike') return;
    d.defense = key;
    defend();
  } else if (d.phase === 'open' && key === 'strike') {
    d.hp = Math.max(0, d.hp - d.damage);
    phase('hit', 0.6, 'Counter  −' + d.damage);
    bars();
    play('hit');
    g.flash = 0.2;
  }
}
function fight(dt) {
  const d = g.duel;
  d.left -= dt;
  const ratio = clamp(d.left / d.duration, 0, 1);
  $('call').lastChild.style.transform = 'scaleX(' + ratio + ')';
  if (d.left > 0) return;
  switch (d.phase) {
    case 'rest':
      d.defense = '';
      d.kind =
        d.turn === 0 ? 'parry' : d.turn === 1 ? 'dodge' : Math.random() < 0.5 ? 'dodge' : 'parry';
      play('threat');
      phase(
        'cue',
        1.18 - Math.min(d.turn * 0.085, 0.35) + d.delay,
        d.kind === 'parry' ? 'Parry' : 'Dodge',
        d.kind,
      );
      d.turn++;
      break;
    case 'cue':
      defend();
      break;
    case 'clash':
      if (d.life === 0) {
        if (g.trial) return trialResult(false);
        panel(
          'loss',
          'The broken mirror',
          'Fallen',
          'Hana’s voice reaches you through the mist. “Wait for the signal. One motion, then a counter.”',
          [
            ['Retry duel', battle],
            ['Change style', meet, 'Train with Hana again'],
          ],
        );
      } else if (d.kind === d.defense) phase('open', 1.18, 'Strike', 'strike');
      else phase('rest', 0.85, 'Recover');
      break;
    case 'open':
      phase('rest', 0.85, 'Opening lost');
      break;
    case 'hit':
      if (d.hp === 0) {
        if (g.trial) return trialResult(true);
        play('win');
        panel(
          'win',
          'The last choice',
          'A blade at rest',
          'Your reflection kneels. In its eyes you see every fight you ever walked away from.',
          [
            ...(g.bell ? [['Ring the bell', peace, 'Keep your promise to Hana']] : []),
            ['Lower your sword', () => end(true), 'Offer your reflection a hand'],
            ['Cut the mirror', () => end(false), 'Shatter the spell'],
          ],
        );
      } else phase('rest', 0.78, 'Watch closely');
      break;
  }
}
function peace() {
  play('bell');
  record(null);
  g.flash = 0.6;
  panel(
    'peace',
    'Journey complete · Hidden ending',
    'The fourth flame',
    'A single note. The armor falls away. Hana runs past you and catches her brother before he hits the stones. At sunrise, three travelers leave the pass.',
    [
      ['Walk again', resumeRun],
      ['Title screen', () => mode('title'), 'Return to the crossroads'],
    ],
  );
}
function end(spare) {
  record(null);
  g.flash = 0.65;
  panel(
    spare ? 'spare' : 'blade',
    'Journey complete',
    spare ? 'Ronin Reborn' : 'Blade Ascendant',
    spare
      ? 'Your hands meet. The reflection becomes your shadow once more. At dawn, two sets of footprints lead out of the forest. Hana walks beside you.'
      : 'The mirror scatters into a thousand moons. You sheath your blade. Somewhere among the bamboo a fourth lantern catches fire.',
    [
      ['Walk again', resumeRun],
      ['Title screen', () => mode('title'), 'Return to the crossroads'],
    ],
  );
}
function showMenu(help = false, restart = false) {
  quiet();
  modal.innerHTML =
    '<button id="dismiss" aria-label="Close">' +
    icon('close') +
    '</button><small>Path of the Ronin</small>';
  const add = (label, fn, cls = 'choice') => {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = cls;
    b.onclick = () => {
      modal.close();
      fn();
    };
    modal.append(b);
  };
  const content = document.createElement('div');
  content.innerHTML =
    '<h2 id="dialogTitle">' +
    (restart ? 'Begin again?' : help ? 'How to play' : 'Journey paused') +
    '</h2>';
  modal.append(content);
  if (restart) {
    content.innerHTML += '<p>This replaces your checkpoint in this adventure.</p>';
    add(
      'New journey',
      () => {
        record(null);
        resumeRun();
      },
      'brush',
    );
    add('Cancel', () => {});
  } else if (help) {
    content.innerHTML +=
      '<p><b>Walk</b> · Tap a destination or hold the arrows. On a keyboard, use A / D or ← / →. Space follows the objective.</p><p><b>Explore</b> · Visit the shrine for an extra life. Walk past all three lanterns to light them and find Hana.</p><p><b>Journal (I)</b> · Tap your level to train or equip a charm. Seek the guarded chest between the first two lanterns to find Hana’s lost bell.</p><p><b>Duel</b> · Tap Parry (J) on gold, Dodge (K) on blue. When Strike (L) lights up, tap it to counter. One press per signal.</p><p><b>Pause</b> · Tap Ⅱ or press Esc. Returning to the title during a duel restarts that duel from the gate.</p>';
    add(g.mode === 'title' ? 'Back' : 'Resume', () => {}, 'brush');
  } else {
    add('Resume', () => {}, 'brush');
    if (!$('journal').hidden) add('Ronin’s journal', journal);
    add('How to play', () => showMenu(true));
    add('Title screen', () => {
      if (walking()) record(g.mode);
      g.trial = false;
      mode('title');
    });
  }
  $('dismiss').onclick = () => modal.close();
  modal.showModal();
  modal.scrollTop = 0;
}
function soundIcon() {
  $('audio').innerHTML = icon(silent() ? 'mute' : 'sound');
  $('audio').setAttribute('aria-label', silent() ? 'Enable sound' : 'Mute sound');
}
soundIcon();
$('begin').onclick = resumeRun;
$('new').onclick = () => showMenu(false, true);
$('help').onclick = () => showMenu(true);
$('menu').onclick = () => showMenu();
$('audio').onclick = () => {
  toggle();
  soundIcon();
};
$('screen').onclick = async () => {
  if (!(await input.fullscreen())) toast('Fullscreen unavailable');
};
$('interact').onclick = () => walkTo(marks[0].x);
for (const k of moves) $(k).onclick = () => action(k);
for (const id of ['left', 'right']) {
  const release = (e) => holds.delete(e.pointerId);
  input.bindPointers($(id), {
    down(e) {
      if (!walking() || modal.open) return false;
      g.target = null;
      g.seeking = false;
      holds.set(e.pointerId, id === 'left' ? -1 : 1);
    },
    up: release,
    cancel: release,
  });
}
function suspend() {
  if (g.mode === 'duel' && !modal.open) showMenu();
}
// A focused button also blurs when its panel closes. Only pause on window blur.
window.addEventListener('blur', suspend);
input.onReset((reason) => {
  quiet();
  if (['hidden', 'pagehide', 'orientation'].includes(reason)) suspend();
});
$('stage').onclick = (e) => {
  if (walking() && f) walkTo(clamp((e.clientX + f.cam) / f.unit, 65, lengthOf(g.zone) - 70));
};
window.addEventListener('keydown', (e) => {
  if (modal.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === 'KeyI') {
    journal();
    return;
  }
  if (e.code === 'Escape' && g.mode !== 'title') {
    showMenu();
    return;
  }
  if (
    g.mode === 'title' &&
    e.code === 'Enter' &&
    !e.repeat &&
    document.activeElement === document.body
  ) {
    $('begin').click();
    return;
  }
  if (!walking() && g.mode !== 'duel') return;
  const dir = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 }[e.code];
  if (walking() && dir) {
    e.preventDefault();
    g.target = null;
    g.seeking = false;
    holds.set(e.code, dir);
  }
  if (e.repeat) return;
  if (walking() && e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {
    e.preventDefault();
    $('interact').click();
  }
  action({ KeyJ: 'parry', KeyK: 'dodge', KeyL: 'strike' }[e.code]);
});
window.addEventListener('keyup', (e) => holds.delete(e.code));
function layout() {
  const w = ui.clientWidth,
    h = ui.clientHeight;
  if (!w || !h) return;
  const size = w + 'x' + h;
  if (previousSize === size) return;
  if (previousSize) input.active.release('resize');
  previousSize = size;
  pixel = Math.min(window.devicePixelRatio || 1, 2, 2048 / Math.max(w, h));
  scene.scale.resize(Math.round(w * pixel), Math.round(h * pixel));
  f = frame(g, w, h);
}
class InkLayer extends Phaser.GameObjects.GameObject {
  constructor(scene) {
    super(scene, 'InkLayer');
  }
  renderCanvas(renderer) {
    if (!f) return;
    const ctx = renderer.currentContext;
    ctx.save();
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
    paint(ctx, g, f, art);
    ctx.restore();
  }
}
class Journey extends Phaser.Scene {
  preload() {
    this.load.on('loaderror', (file) => {
      toast('Could not load ' + file.key + '. Reload to retry.');
    });
    for (const key of artKeys) this.load.image(key, 'art/' + key + '.webp');
  }
  create() {
    scene = this;
    for (const key of artKeys) {
      if (!this.textures.exists(key)) return;
      const img = this.textures.get(key).getSourceImage();
      art[key] = key === 'mirror' || key === 'stride' ? spriteSheet(img) : img;
    }
    art.sentry = spriteSheet(art.mirror, true);
    layout();
    new ResizeObserver(layout).observe(ui);
    this.add.existing(new InkLayer(this));
    mode('title');
  }
  update(_, delta) {
    if (!f || modal.open) return;
    const dt = Math.min(0.06, delta / 1000);
    g.time += dt;
    g.flash = Math.max(0, g.flash - 2.6 * dt);
    if (notice > 0 && (notice -= dt) <= 0) $('toast').textContent = '';
    if (g.mode !== 'title' && (beat -= dt) <= 0) {
      music(g.mode === 'duel');
      beat = g.mode === 'duel' ? 0.56 : 1.2;
    }
    if (walking()) travel(dt);
    if (g.mode === 'duel') fight(dt);
    f = frame(g, f.w, f.h);
    if (walking()) positionMarks();
  }
}
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'stage',
  width: ui.clientWidth,
  height: ui.clientHeight,
  backgroundColor: '#13191c',
  scene: Journey,
  input: { mouse: false, touch: false, keyboard: false, gamepad: false },
  audio: { noAudio: true },
  banner: false,
  autoFocus: false,
  scale: { mode: Phaser.Scale.NONE },
  fps: { target: 60 },
});
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => toast('Offline mode unavailable'));
