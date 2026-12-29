// Quest outcomes are also the reward ledger. A trip back to a previous
// location never pays for the same event a second time.
export const origins = {
  guard: {
    name: 'Retainer',
    art: 'Iron guard',
    effect: 'Block the next wound',
    story: 'You held the castle gate until the last family escaped.',
  },
  blade: {
    name: 'Duelist',
    art: 'Gale cut',
    effect: '+2 on your next strike',
    story: 'You crossed six provinces looking for a worthy rival.',
  },
  monk: {
    name: 'Monk',
    art: 'Still water',
    effect: 'Recover up to 2 health',
    story: 'You put down your prayer beads when the temple burned.',
  },
};
export const swords = {
  worn: { name: 'Old katana', price: 0, bonus: 'Your first blade' },
  reed: { name: 'Reed cutter', price: 12, bonus: '+1 damage after a dodge' },
  pine: { name: 'Iron pine', price: 12, bonus: '+1 damage after a parry' },
  king: { name: 'Kingfisher', price: 0, bonus: '+2 damage every second strike' },
};
export const routes = ['road', 'town', 'bridge', 'forest'];
export const herbSpot = 1500;
export function lightCount(g) {
  return [1, 2, 4].filter((bit) => bit & g.found).length;
}
export function income(g) {
  return (
    8 +
    4 * (lightCount(g) + Number(g.prayed)) +
    (g.bell ? 8 : 0) +
    (g.herb === 'given' ? 12 : 0) -
    (g.crossing === 'paid' ? 16 : 0)
  );
}
export function purse(g) {
  return income(g) - g.blades.reduce((sum, id) => sum + swords[id].price, 0);
}
export function equip(g, id) {
  if (!Object.hasOwn(swords, id)) return false;
  if (!g.blades.includes(id)) {
    if (id === 'king' || purse(g) < swords[id].price) return false;
    g.blades.push(id);
  }
  g.sword = id;
  return true;
}
export function pack(g) {
  const { origin, alias, herb, crossing, forged, blades, sword } = g;
  return { origin, alias, herb, crossing, forged, blades: [...blades], sword };
}
export function unpack(g, raw) {
  const data = raw || {};
  g.origin = Object.hasOwn(origins, data.origin) ? data.origin : '';
  g.alias = typeof data.alias === 'string' ? data.alias.trim().slice(0, 16) : '';
  g.herb = ['asked', 'picked', 'given'].includes(data.herb) ? data.herb : '';
  g.crossing = ['won', 'paid', 'cured'].includes(data.crossing) ? data.crossing : '';
  if ((g.crossing === 'cured' && g.herb !== 'given') || income(g) < 0) g.crossing = '';
  g.forged = Boolean(g.crossing && data.forged);
  g.blades = g.forged ? ['worn', 'king'] : ['worn'];
  g.sword = 'worn';
  if (Array.isArray(data.blades))
    for (const id of ['reed', 'pine']) if (data.blades.includes(id)) equip(g, id);
  g.sword = g.blades.includes(data.sword) ? data.sword : 'worn';
}
export function power(g, d) {
  const bonus =
    (g.sword === 'reed' && d.defense === 'dodge') || (g.sword === 'pine' && d.defense === 'parry');
  return d.damage + Number(bonus) + (g.sword === 'king' && d.hits % 2 === 1 ? 2 : 0) + (d.gale ? 2 : 0);
}
export function epilogue(g) {
  if (g.crossing === 'cured')
    return ' Across the pass, Ren and his men carry the rice home. Sumi has kept a place for you at her table.';
  if (g.crossing === 'paid')
    return ' The villagers eat well this winter. At the bridge, Ren turns your coins over in his hand and waits for the next cart.';
  if (g.crossing === 'won')
    return ' The rice carts reach Reedbank by dusk. At his forge, Toma waits for a son too proud to come home.';
  if (g.herb === 'given') return ' Sumi lights a lamp for you in the window of her shop.';
  return '';
}
export function quests(g) {
  const n = lightCount(g);
  return [
    [
      'The mirror gate',
      n === 3
        ? 'Speak to Hana. Choose a style and face the Mirror Ronin.'
        : n + ' / 3 lanterns lit in the bamboo forest.',
      n === 3 ? 'hana' : 'forest',
      false,
    ],
    [
      'A healer’s favor',
      {
        asked: 'Gather white yarrow beyond the second lantern.',
        picked: 'Bring the yarrow back to Sumi.',
        given: 'Sumi made enough medicine for the village and the soldiers.',
      }[g.herb] || 'Ask Sumi about the fever in Reedbank.',
      g.herb === 'asked' ? 'herb' : 'sumi',
      g.herb === 'given',
    ],
    [
      'The rice toll',
      g.crossing
        ? {
            won: 'You fought Ren and freed the rice carts.',
            paid: 'You paid Ren to let the carts through.',
            cured: 'You treated Ren’s soldiers. They escort the carts home.',
          }[g.crossing]
        : 'Meet Ren on the bridge. Free the village’s rice carts.',
      'ren',
      !!g.crossing,
    ],
    [
      'A father’s blade',
      g.forged
        ? 'Toma entrusted Kingfisher to you.'
        : g.crossing
          ? 'Tell Toma what happened to Ren.'
          : 'Settle the toll at the bridge, then see Toma.',
      g.crossing ? 'toma' : 'ren',
      g.forged,
    ],
    [
      'The lost bell',
      g.bell
        ? 'Ring the bell when the Mirror Ronin yields.'
        : 'Challenge the sentry between the first two lanterns.',
      'chest',
      g.bell,
    ],
  ];
}
export function chooseOrigin(g, modal, done) {
  modal.className = 'origin';
  modal.innerHTML = `
    <button id="dismiss" aria-label="Close"><svg><use href="#close"/></svg></button>
    <small>Before the crossroads</small>
    <h2 id="dialogTitle">Who were you?</h2>
    <label for="alias">Name <span>Optional</span></label>
    <input data-ronin-native id="alias" placeholder="Ronin" maxlength="16" autocomplete="off">
    <p>Choose your past for this journey. Use its art once per duel.</p>
    ${Object.entries(origins)
      .map(
        ([id, o]) =>
          `<button class="choice" data-origin="${id}"><b>${o.name}</b><span>${o.story}</span><strong>${o.art} · ${o.effect}</strong></button>`,
      )
      .join('')}`;
  modal.querySelector('#dismiss').onclick = () => modal.close();
  for (const btn of modal.querySelectorAll('[data-origin]')) {
    btn.onclick = () => {
      if (g.origin) return;
      g.alias = modal.querySelector('input').value.trim().slice(0, 16);
      g.origin = btn.dataset.origin;
      modal.close();
      done();
    };
  }
  modal.showModal();
  modal.scrollTop = 0;
}
export function worldMap(g, modal, travel) {
  const from = ['ready', 'hana', 'loss'].includes(g.mode) ? 'hana' : g.mode;
  const nodes = [
    ['road', 'Crossroads'],
    ['town', 'Reedbank'],
    ['bridge', 'Bridge'],
    ['forest', 'Forest'],
    ['hana', 'Mirror gate'],
  ];
  modal.className = 'world';
  modal.innerHTML = `
    <button id="dismiss" aria-label="Close"><svg><use href="#close"/></svg></button>
    <small>Fast travel · ${purse(g)} mon</small>
    <h2 id="dialogTitle">The valley</h2>
    <div class="chart">${nodes.map(([id, label]) => `<button data-place="${id}" ${id === from ? 'aria-current="location"' : ''} ${id === 'hana' && g.found !== 7 ? 'disabled' : ''}><i></i><b>${label}</b></button>`).join('')}</div>
    <p>Tap a destination to travel. ${g.found === 7 ? 'The mirror gate is open.' : 'Light three lanterns to open the mirror gate.'}</p>
    <h3>Quest log</h3>
    ${quests(g)
      .map(
        ([title, task, id, complete]) =>
          `<button class="mission" data-go="${id}" ${complete ? 'disabled' : ''}><b>${title}</b><span>${task}</span><em>${complete ? 'Done' : 'Go →'}</em></button>`,
      )
      .join('')}`;
  modal.querySelector('#dismiss').onclick = () => modal.close();
  for (const b of modal.querySelectorAll('[data-place],[data-go]')) {
    b.onclick = () => {
      modal.close();
      const { place, go } = b.dataset;
      if (place !== from) travel(place || go);
    };
  }
  modal.showModal();
  modal.scrollTop = 0;
}
