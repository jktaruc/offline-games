import { origins, swords, purse, equip, unpack, lightCount } from './valley.js';
// XP comes from unique milestones. Reloading an old checkpoint or revisiting a
// lantern can never award the same experience twice.
export function stats(g) {
  const lights = lightCount(g);
  const xp =
    25 *
    (lights +
      Number(g.prayed) +
      Number(g.bell) +
      Number(g.herb === 'given') +
      Number(!!g.crossing) +
      Number(!!g.forged));
  const level = 1 + Math.floor(xp / 50);
  const skills = g.skills;
  return {
    xp,
    level,
    lights,
    points: level - 1 - skills.length,
    life: 3 + Number(g.prayed) + Number(skills.includes('heart')),
    damage:
      2 + Number(g.style === 'flame') + Number(skills.includes('edge')) + Number(g.gear === 'mask'),
    delay:
      (g.style === 'stone' ? 0.48 : 0) +
      (skills.includes('focus') ? 0.25 : 0) +
      (g.gear === 'jade' ? 0.25 : 0),
    heal: g.gear === 'bell',
    opening: skills.includes('patience') ? 0.45 : 0,
  };
}
const perks = [
  ['heart', 'Vitality', '+1 health'],
  ['edge', 'Swordcraft', '+1 damage'],
  ['focus', 'Awareness', '+0.25 s to defend'],
  ['patience', 'Patience', '+0.45 s to strike'],
  ['resolve', 'Resolve', '+1 damage at 1 HP'],
];
const items = [
  {
    id: 'jade',
    tile: 2,
    name: 'Pine jade',
    bonus: '+0.25 s to defend',
    locked: 'Visit the shrine',
    owned: (g) => g.prayed,
  },
  {
    id: 'mask',
    tile: 5,
    name: 'Oni mask',
    bonus: '+1 counter damage',
    locked: 'Light all lanterns',
    owned: (g) => g.found === 7,
  },
  {
    id: 'bell',
    tile: 4,
    name: 'Temple bell',
    bonus: 'Survive one fatal blow',
    locked: 'Defeat the sentry',
    owned: (g) => g.bell,
  },
];
export function restore(g, save) {
  g.bell = !!save?.bell;
  unpack(g, save);
  g.skills = [];
  const spent = Array.isArray(save?.skills) ? save.skills : [];
  g.skills = perks
    .map(([id]) => id)
    .filter((id) => spent.includes(id))
    .slice(0, stats(g).points);
  g.gear = items.find(({ id, owned }) => id === save?.gear && owned(g))?.id || '';
}
export function sheet(g, modal, onSave, onSeek, onOrigin, onMap) {
  const redraw = () => {
    const s = stats(g);
    const o = origins[g.origin];
    const atGate = ['ready', 'hana', 'loss'].includes(g.mode);
    const optional = g.bell
      ? 'Recovered the bell. You can ring it when the Mirror Ronin yields.'
      : atGate
        ? 'The bell is still in the forest. Return before the duel to retrieve it.'
        : 'Open the chest between the first two lanterns. Defeat its sentry to recover the bell.';
    modal.innerHTML = `
      <button id="dismiss" aria-label="Close"><svg><use href="#close"/></svg></button>
      <small>Level ${s.level} · ${s.xp} XP · ${purse(g)} mon</small>
      <h2 id="dialogTitle">Ronin’s journal</h2>
      <div class="sheetTop">${o ? '<strong id="heroName"></strong>' : '<button id="past">Choose origin</button>'}<button id="showMap">Map & quests →</button></div>
      ${o ? `<p class="tip">${o.art} · ${o.effect} once per duel</p>` : ''}
      <div class="record"><b>${s.life} health</b><b>${s.damage} damage</b><b>+${s.delay.toFixed(2)} s guard</b></div>
      <h3>Training · ${s.points} ${s.points === 1 ? 'point' : 'points'} left</h3>
      <div class="talents">${perks
        .map(([id, label, bonus]) => {
          const active = g.skills.includes(id);
          return `<button data-skill="${id}" aria-pressed="${active}" ${!active && !s.points ? 'disabled' : ''}>${label}<span>${bonus}</span></button>`;
        })
        .join('')}</div>
      <p class="tip">${s.level === 5 ? 'Max level.' : s.level * 50 - s.xp + ' XP to level up.'} Tap a learned skill to refund it.</p>
      <h3>Weapons · ${swords[g.sword].name}</h3>
      ${g.blades.map((id) => `<button data-sword="${id}" aria-pressed="${g.sword === id}"><svg><use href="#sword"/></svg><strong>${swords[id].name}<span>${swords[id].bonus}</span></strong><em>${g.sword === id ? 'Equipped' : 'Equip'}</em></button>`).join('')}
      <h3>Charms · Choose one</h3>
      ${items
        .map(({ id, tile, name, bonus, locked, owned }) => {
          const active = g.gear === id;
          return `<button data-gear="${id}" aria-pressed="${active}" ${owned(g) ? '' : 'disabled'}><i class="relic r${tile}"></i><strong>${name}<span>${owned(g) ? bonus : locked}</span></strong><em>${active ? 'Equipped' : owned(g) ? 'Equip' : 'Locked'}</em></button>`;
        })
        .join('')}
      <h3>Lost bell · ${g.bell ? 'Complete' : 'Side quest'}</h3>
      <p>${optional}</p>
      ${!g.bell && g.mode !== 'road' ? '<button id="seek" class="choice">Find the chest</button>' : ''}
      <button id="return" class="brush">Back</button>`;
    modal.querySelector('#dismiss').onclick = modal.querySelector('#return').onclick = () =>
      modal.close();
    if (o) modal.querySelector('#heroName').textContent = (g.alias || 'Ronin') + ' · ' + o.name;
    else
      modal.querySelector('#past').onclick = () => {
        modal.close();
        onOrigin();
      };
    modal.querySelector('#showMap').onclick = () => {
      modal.close();
      onMap();
    };
    const seek = modal.querySelector('#seek');
    if (seek)
      seek.onclick = () => {
        modal.close();
        onSeek();
      };
    for (const button of modal.querySelectorAll('[data-gear],[data-skill],[data-sword]')) {
      button.onclick = () => {
        const { skill, gear, sword } = button.dataset;
        if (sword) equip(g, sword);
        else if (gear) g.gear = g.gear === gear ? '' : gear;
        else if (g.skills.includes(skill)) g.skills = g.skills.filter((x) => x !== skill);
        else if (s.points) g.skills.push(skill);
        const y = modal.scrollTop;
        onSave();
        redraw();
        modal
          .querySelector(
            sword
              ? '[data-sword="' + sword + '"]'
              : gear
                ? '[data-gear="' + gear + '"]'
                : '[data-skill="' + skill + '"]',
          )
          .focus({ preventScroll: true });
        modal.scrollTop = y;
      };
    }
  };
  modal.className = 'journal';
  modal.addEventListener('close', () => modal.classList.remove('journal'), { once: true });
  redraw();
  modal.showModal();
  modal.scrollTop = 0;
}
