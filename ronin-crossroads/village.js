import { equip, purse, swords } from './valley.js';

// Record at the point of commitment. Closing a conversation, losing a duel
// or reloading a reward screen returns to a safe spot in the same region.
export function encounters(g, { panel, mode, record, play, travel, battle }) {
  const leaveTown = () => mode('town');
  const leaveBridge = () => mode('bridge');
  const reward = (zone) => {
    play('light');
    record(zone);
  };
  function sumi() {
    const leave = ['Back to village', leaveTown];
    if (g.herb === 'given')
      return panel(
        'sumi',
        'A healer’s favor · Complete',
        'Sumi',
        g.crossing === 'cured'
          ? '“I found a peach blossom inside the bottle Ren sent back.”'
          : g.crossing
            ? '“You brought back the rice. Now I can get something warm into these children.”'
            : '“I packed a second flask for the soldiers. Tell Ren the bitter taste means it’s working.”',
        [
          !g.crossing
            ? ['Go to the bridge', () => travel('ren')]
            : ['Visit the forge', () => travel('toma')],
          leave,
        ],
      );
    if (g.herb === 'picked')
      return panel(
        'sumi',
        'A healer’s favor',
        'Sumi',
        '“There it is. Help me grind the flowers. One batch for the village, and another for the men at the bridge.”',
        [
          [
            'Give her the yarrow',
            () => {
              g.herb = 'given';
              reward('town');
              panel(
                'sumi',
                'Quest complete · 25 XP · 12 mon',
                'Bitter medicine',
                g.crossing
                  ? 'By dawn the fever has broken. Sumi slips a dozen coins into your sleeve.'
                  : 'Sumi hands you a flask. “Ren stopped the rice carts because his men are sick. Perhaps now he’ll listen.”',
                [
                  [
                    g.crossing ? 'Visit the forge' : 'Bring medicine to Ren',
                    () => travel(g.crossing ? 'toma' : 'ren'),
                  ],
                  leave,
                ],
              );
            },
            'Earn 25 XP and 12 mon',
          ],
          leave,
        ],
      );
    panel(
      'sumi',
      'Village healer · A healer’s favor',
      'Sumi',
      '“The fever reached the last house this morning. White yarrow grows past the second stone lantern. Bring me a handful before dark.”',
      [
        [
          g.herb ? 'Find the yarrow' : 'I’ll gather it',
          () => {
            g.herb = 'asked';
            record('town');
            travel('herb');
          },
          'Bamboo forest · 25 XP and 12 mon',
        ],
        [
          'Tell me about Ren',
          () => {
            panel(
              'sumi',
              'Reedbank · The rice toll',
              'Sumi',
              '“Toma taught his son to mend things. Then the lord gave Ren a sword and took him across the river. Ask the old man how often he sets a second bowl.”',
              [['Ask about the fever', sumi], leave],
            );
          },
        ],
        leave,
      ],
    );
  }
  function yarrow() {
    if (g.herb !== 'asked') return;
    g.herb = 'picked';
    reward('forest');
    panel(
      'yarrow',
      'A healer’s favor · Quest item',
      'White yarrow',
      'You cut a handful of white flowers, leaving the roots for next spring. Sumi will be waiting at her shop.',
      [
        ['Return to Sumi', () => travel('sumi')],
        ['Stay in the forest', () => mode('forest')],
      ],
    );
  }
  function forge() {
    const offers = ['reed', 'pine'].map((id) => {
      const sword = swords[id],
        owned = g.blades.includes(id);
      return [
        (owned ? (g.sword === id ? 'Equipped · ' : 'Equip · ') : 'Buy · ') + sword.name,
        () => {
          if (equip(g, id)) {
            record('town');
            play('parry');
            forge();
          }
        },
        sword.bonus + (owned ? '' : ' · ' + sword.price + ' mon'),
        owned ? g.sword === id : purse(g) < sword.price,
      ];
    });
    panel(
      'toma',
      'Bladesmith · ' + purse(g) + ' mon',
      'Toma’s forge',
      '“A good blade should suit the hand.” Earn mon at shrines and lanterns. Swap owned swords in your journal.',
      [...offers, ['Leave forge', leaveTown]],
    );
  }
  function toma() {
    const shop = ['Browse blades', forge, purse(g) + ' mon in your purse'];
    if (g.crossing && !g.forged) {
      panel(
        'toma',
        'A father’s blade · The rice carts',
        'Toma',
        {
          cured:
            '“You brought my son back. He’s out there unloading the rice with the others. Come here. I have something for you.”',
          paid: '“The carts are here. My son stayed at his post, then? Well. Take this blade before I change my mind.”',
          won: '“I heard you beat my boy. Thank you for letting him live. Take the sword I meant for him. I can make another.”',
        }[g.crossing],
        [
          [
            'Accept Kingfisher',
            () => {
              g.forged = true;
              g.blades.push('king');
              g.sword = 'king';
              reward('town');
              panel(
                'toma',
                'Quest complete · 25 XP',
                'Kingfisher',
                'The smith fits a blue cord to your new sword. Every second successful strike deals 2 extra damage.',
                [['Equip and leave', leaveTown], shop],
              );
            },
            'A family heirloom · 25 XP',
          ],
          shop,
          ['Back to village', leaveTown],
        ],
      );
      return;
    }
    panel(
      'toma',
      g.forged ? 'A father’s blade · Complete' : 'A father’s blade · Bladesmith',
      'Toma',
      g.forged
        ? '“Keep the edge dry. A blade remembers how you treated it.”'
        : '“' +
            ({
              blade: 'I know a duelist’s grip.',
              guard: 'You once stood watch, like my boy.',
              monk: 'I remember you from the temple.',
            }[g.origin] || 'You’ve come a long way.') +
            ' My son Ren is holding our rice carts on the bridge. Get them home and I’ll give you my finest blade.”',
      [
        shop,
        ...(g.forged ? [] : [['Speak with Ren', () => travel('ren'), 'Go to the bridge']]),
        ['Back to village', leaveTown],
      ],
    );
  }
  function duel() {
    g.trial = 'ren';
    battle();
  }
  function settle(result) {
    if (
      g.crossing ||
      (result === 'paid' && purse(g) < 16) ||
      (result === 'cured' && g.herb !== 'given')
    )
      return;
    g.crossing = result;
    reward('bridge');
    panel(
      'ren',
      'The rice toll · 25 XP',
      'The road opens',
      {
        won: 'Ren drops to one knee. You let him keep his sword. Without a word, he waves the carts through.',
        paid: 'Ren counts your coins twice. “Enough for a doctor.” The carts roll by. Behind you, a fresh rope goes up across the road.',
        cured:
          'Ren tastes the medicine, then calls for his men. “Take the carts home. I’m coming with you.” He slips a letter for his father into your hand.',
      }[result],
      [
        ['Return to Toma', () => travel('toma'), 'Claim the family sword'],
        ['Stay on the bridge', leaveBridge],
      ],
    );
  }
  function ren() {
    if (g.crossing)
      return panel(
        'ren',
        'The bridge · Passage granted',
        'The empty road',
        'The rice carts are gone. A loose strand of rope taps against the boards.',
        [
          [g.forged ? 'Back to the village' : 'Visit Toma', () => travel(g.forged ? 'town' : 'toma')],
          ['Stay here', leaveBridge],
        ],
      );
    panel(
      'ren',
      'The rice toll · ' + purse(g) + ' mon',
      'Ren',
      '“My men are burning up. The lord hasn’t paid us in months. Those carts stay here until we can afford a doctor.”',
      [
        g.herb === 'given'
          ? ['Offer Sumi’s medicine', () => settle('cured'), 'Treat both sides without a fight']
          : ['Ask Sumi for help', () => travel('sumi'), 'Seek a peaceful way in Reedbank'],
        [
          'Pay the toll',
          () => settle('paid'),
          '16 mon · ' + (purse(g) < 16 ? 'Not enough coins' : 'Free the carts'),
          purse(g) < 16,
        ],
        ['Draw your blade', duel, '12 health · Every third attack hits for 2'],
        ['Step away', leaveBridge],
      ],
    );
  }
  function result(won) {
    if (won) return settle('won');
    panel(
      'ren',
      'The rice toll · Defeat',
      'Driven back',
      'Ren lowers his sword. “I don’t want your life.” Every third blow deals two wounds. Save your art for when it counts.',
      [
        ['Retry challenge', duel],
        ['Talk to Ren', ren],
        ['Back to the village', () => travel('town')],
      ],
    );
  }
  return { toma, sumi, ren, yarrow, result };
}
