// Bible Story Time: picture stories, each with a little game in the middle. Progress saves in localStorage.
(() => {
  const QA = location.hash === '#qa', KEY = 'bible-v1', $ = s => document.querySelector(s);
  const later = (fn, ms) => QA ? fn() : setTimeout(fn, ms);  // tests run instantly
  const stage = $('#stage');
  const ARK = '<svg viewBox="0 0 200 120" width="100%"><path d="M10 70 H190 L165 115 H35 Z" fill="#a0673c" stroke="#5a3a1e" stroke-width="4"/><rect x="55" y="30" width="90" height="42" fill="#c98a4f" stroke="#5a3a1e" stroke-width="4"/><path d="M45 32 L100 5 L155 32 Z" fill="#8a4f2a" stroke="#5a3a1e" stroke-width="4"/><rect x="88" y="44" width="24" height="28" fill="#5a3a1e"/></svg>';
  const rand = n => Math.random() * n | 0;

  // places an emoji (or svg markup) at x%, y% of the stage, size in vmin
  function add(e, x, y, s = 10, cls = '', tag = 'span') {
    const el = document.createElement(tag); el.className = 'em ' + cls;
    el.style.left = x + '%'; el.style.top = y + '%'; el.style.fontSize = s + 'vmin';
    if (e.startsWith('<')) { el.innerHTML = e; el.style.width = s * 2 + 'vmin'; } else el.textContent = e;
    stage.appendChild(el); return el;
  }
  const scene = (bg, items = []) => { stage.className = 'bg-' + bg; stage.innerHTML = ''; items.forEach(it => add(...it)); };
  const move = (el, x, y) => { el.style.left = x + '%'; el.style.top = y + '%'; };
  const rain = () => { for (let i = 0; i < 18; i++) { const d = add('💧', rand(100), rand(50), 3, 'drop'); d.style.animationDelay = Math.random() + 's'; } };
  const crowd = [['👩', 12, 30], ['👨', 26, 26], ['👵', 40, 30], ['👦', 54, 26], ['👴', 68, 30], ['👧', 82, 26], ['🧒', 18, 50], ['👩', 34, 48], ['👨', 50, 50], ['🧑', 66, 48], ['👧', 82, 50]];

  // ================= the mini-games =================
  // each gets api { done, say, sfx } and may return { step(dt) } for the animation loop
  const GAMES = {
    creation(A) {
      scene('night');
      const DAYS = [
        ['light', 'Day 1: God made light!', []],
        ['sea', 'Day 2: God made the sky and the sea!', [['☁️', 20, 15, 10], ['☁️', 72, 22, 8]]],
        ['land', 'Day 3: God made land, trees and flowers!', [['🌳', 12, 72, 12], ['🌷', 32, 82, 7], ['🌴', 86, 70, 12], ['🌾', 58, 84, 7]]],
        [null, 'Day 4: God made the sun, the moon and the stars!', [['☀️', 12, 14, 10], ['🌙', 88, 14, 8], ['⭐', 62, 9, 5], ['⭐', 40, 20, 4]]],
        [null, 'Day 5: God made fish and birds!', [['🐟', 30, 56, 6], ['🐬', 74, 54, 7], ['🐦', 48, 26, 6], ['🦋', 24, 36, 5]]],
        [null, 'Day 6: God made animals and the first people!', [['🐘', 22, 76, 11], ['🦒', 72, 72, 12], ['🐇', 44, 90, 6], ['👨', 54, 78, 8], ['👩', 62, 78, 8]]],
        [null, 'Day 7: God rested. Everything was very good!', [['💖', 50, 40, 10, 'bob']]],
      ];
      let d = 0;
      const btn = add('✨ Day 1', 50, 50, 4, 'big', 'button'); btn.id = 'daybtn';
      A.say('Tap the button to see what God made each day!');
      btn.onclick = () => {
        const [bg, line, items] = DAYS[d++];
        if (bg) stage.className = 'bg-' + bg;
        items.forEach(it => add(...it).classList.add('pop'));
        A.say(line); A.sfx();
        move(btn, 85, 92); btn.textContent = `✨ Day ${d + 1}`;
        if (d === 7) { btn.remove(); later(A.done, 1500); }
      };
    },

    noah(A) {
      scene('sky', [[ARK, 82, 50, 13], ['👴', 70, 68, 8]]);
      A.say('Tap two animals that match to send them into the ark!');
      const animals = ['🦁', '🐘', '🦒', '🐒', '🐧', '🐢'], deck = [...animals, ...animals].sort(() => Math.random() - .5);
      let sel = null, left = 6;
      deck.forEach((a, i) => {
        const t = add(a, 10 + (i % 4) * 17, 20 + (i / 4 | 0) * 30, 9, 'tile', 'button'); t.dataset.a = a;
        t.onclick = () => {
          if (t === sel || t.disabled) return;
          if (!sel) { sel = t; t.classList.add('sel'); return; }
          if (sel.dataset.a !== a) { sel.classList.remove('sel'); sel = null; t.classList.add('shake'); setTimeout(() => t.classList.remove('shake'), 400); return; }
          [sel, t].forEach(e => { e.disabled = true; e.classList.remove('sel'); move(e, 82, 48); e.style.opacity = 0; later(() => e.remove(), 600); });
          sel = null; A.sfx(); left--;
          A.say(left ? `Two by two! ${left} more pairs.` : 'All the animals are safe inside!');
          if (!left) later(() => { stage.className = 'bg-storm'; rain(); A.say('It rained and rained... then the sun came out!');
            later(() => { stage.className = 'bg-sea'; stage.querySelectorAll('.drop').forEach(e => e.remove()); add('🌈', 50, 25, 26, 'pop'); add('🕊️', 30, 30, 7, 'bob'); A.done(); }, 2000); }, 800);
        };
      });
    },

    moses(A) {
      scene('river', [['🌿', 10, 12, 7], ['🌾', 40, 10, 6], ['🌿', 75, 90, 7], ['👧', 30, 92, 8]]);
      A.say('Help the basket float down the river. Tap ⬆️ or ⬇️ to miss the rocks!');
      const LANES = [38, 55, 72], basket = add('🧺', 16, LANES[1], 10), baby = add('👶', 16, LANES[1] - 5, 6);
      let lane = 1, t = 0, spawn = 1, obs = [];
      const go = dl => { lane = Math.max(0, Math.min(2, lane + dl)); move(basket, 16, LANES[lane]); move(baby, 16, LANES[lane] - 5); };
      const up = add('⬆️', 0, 35, 6, 'ctrl', 'button'), down = add('⬇️', 0, 72, 6, 'ctrl', 'button');
      up.style.left = down.style.left = 'auto'; up.id = 'up'; down.id = 'down';
      up.onclick = () => go(-1); down.onclick = () => go(1);
      const bar = add('', 50, 4, 2); bar.style.cssText += 'width:60%;height:10px;border-radius:5px;background:#fff8;overflow:hidden';
      const fill = document.createElement('i'); fill.style.cssText = 'display:block;height:100%;width:0;background:#ffd93b'; bar.appendChild(fill);
      return {
        lane: () => lane, obs: () => obs,
        step(dt) {
          if (t >= 20) return;
          t += dt; fill.style.width = Math.min(100, t / 20 * 100) + '%';
          if ((spawn -= dt) <= 0 && t < 17) { spawn = 1.6; const l = rand(3); obs.push({ l, x: 105, el: add(Math.random() < .7 ? '🪨' : '🐊', 105, LANES[l], 8) }); }
          for (const o of obs) {
            o.x -= 28 * dt; o.el.style.transition = 'none'; o.el.style.left = o.x + '%';
            if (!o.hit && o.l === lane && Math.abs(o.x - 16) < 6) { o.hit = true; o.el.style.opacity = .3; basket.classList.add('shake'); setTimeout(() => basket.classList.remove('shake'), 400); A.say('Bump! Keep going!'); }
          }
          obs = obs.filter(o => o.x > -10 || o.el.remove());
          if (t >= 20) { obs.forEach(o => o.el.remove()); up.remove(); down.remove(); add('👸', 50, 50, 14, 'pop'); move(basket, 40, 55); move(baby, 40, 50); A.say('A princess found the basket!'); A.sfx(); later(A.done, 1200); }
        },
      };
    },

    david(A) {
      scene('river', [['👦', 12, 88, 10], ['🐑', 85, 12, 7]]);
      A.say('Find 5 smooth stones for David. Bumpy ones won’t work!');
      let got = 0, phase = 1, needle = 0, dir = 1, goliath;
      const bag = add('👜 0/5', 88, 88, 5);
      const spots = [[20, 40], [35, 60], [50, 35], [65, 65], [80, 42], [30, 30], [58, 52], [72, 30]];
      spots.forEach(([x, y], i) => {
        const smooth = i < 5, s = add(smooth ? '' : '🪨', x, y, 7, smooth ? 'stone' : '', 'button');
        s.dataset.smooth = smooth;
        s.onclick = () => {
          if (!smooth) { A.say('Too bumpy! Find a smooth one.'); s.classList.add('shake'); setTimeout(() => s.classList.remove('shake'), 400); return; }
          s.disabled = true; move(s, 88, 88); s.style.opacity = 0; got++; bag.textContent = `👜 ${got}/5`; A.sfx();
          if (got === 5) later(sling, 700);
        };
      });
      function sling() {
        phase = 2;
        scene('hill', [['👦', 14, 62, 12], ['🛡️', 70, 58, 9]]);
        goliath = add('🧔', 80, 46, 28); goliath.id = 'goliath';
        const m = document.createElement('div'); m.className = 'meter'; m.innerHTML = '<div class="needle"></div>'; stage.appendChild(m);
        const b = add('🎯 Sling!', 85, 92, 4, 'big', 'button'); b.id = 'sling';
        A.say('Tap Sling! when the black line is in the green.');
        b.onclick = () => {
          if (phase !== 2) return;
          if (needle < 36 || needle > 64) { A.say('Almost! Try again.'); return; }
          phase = 3; b.remove(); const st = add('', 18, 58, 4, 'stone'); A.sfx();
          requestAnimationFrame(() => move(st, 78, 34));
          later(() => { st.remove(); goliath.style.transform = 'translate(-50%,-30%) rotate(-90deg)'; A.say('Down went the giant!'); later(A.done, 1200); }, 600);
        };
      }
      return {
        phase: () => phase, setNeedle: v => needle = v,
        step(dt) {
          if (phase !== 2) return;
          needle += dir * 70 * dt; if (needle > 100 || needle < 0) { dir = -dir; needle = Math.max(0, Math.min(100, needle)); }
          const n = stage.querySelector('.needle'); if (n) n.style.left = needle + '%';
        },
      };
    },

    daniel(A) {
      scene('den', [['🧔', 50, 82, 12], ['🙏', 58, 88, 5]]);
      A.say('Tap the lions to make them sleepy. 8 sleepy lions!');
      const SPOTS = [[18, 30], [50, 22], [82, 30], [14, 62], [86, 62], [32, 50], [68, 50]];
      let calm = 0, next = .3, lions = [];
      const count = add('😴 0/8', 88, 8, 4);
      return {
        lions: () => lions,
        step(dt) {
          if (calm >= 8) return;
          if ((next -= dt) <= 0 && lions.filter(l => !l.sleep).length < 3) {
            next = 1;
            const free = SPOTS.filter(s => !lions.some(l => l.s === s)), s = free[rand(free.length)];
            if (s) {
              const l = { s, life: 2.6, el: add('🦁', s[0], s[1], 11, 'pop lion', 'button') };
              l.el.onclick = () => {
                if (l.sleep || calm >= 8) return;
                l.sleep = true; l.life = 1; l.el.textContent = '😴'; l.el.classList.add('sleep'); calm++; count.textContent = `😴 ${calm}/8`; A.sfx();
                if (calm === 8) { lions.forEach(x => x.el.remove()); lions = []; add('👼', 50, 35, 16, 'pop bob glow'); A.say('God sent an angel to shut the lions’ mouths!'); later(A.done, 1500); }
              };
              lions.push(l);
            }
          }
          for (const l of lions) if ((l.life -= dt) <= 0) l.el.remove();
          lions = lions.filter(l => l.life > 0);
        },
      };
    },

    feed(A) {
      scene('hill', [['🧺', 50, 82, 12], ['🍞', 44, 76, 5], ['🐟', 56, 76, 5]]);
      A.say('Tap each person to give them bread and fish!');
      let fed = 0;
      crowd.forEach(([e, x, y]) => {
        const p = add(e, x, y, 9, 'person', 'button');
        p.onclick = () => {
          if (p.classList.contains('fed')) return;
          p.classList.add('fed'); fed++; A.sfx();
          const f = add(Math.random() < .6 ? '🍞' : '🐟', 50, 76, 5); requestAnimationFrame(() => { move(f, x, y); f.style.opacity = 0; }); setTimeout(() => f.remove(), 700);
          A.say(fed < crowd.length ? `${crowd.length - fed} more hungry people!` : 'Everyone has food!');
          if (fed === crowd.length) later(A.done, 800);
        };
      });
    },
  };

  // ================= the people she meets =================
  const CHARS = {
    adam: ['👨', 'Adam', 'The first man. God made him and put him in a beautiful garden called Eden.'],
    eve: ['👩', 'Eve', 'The first woman. God made her to be Adam’s helper and friend.'],
    noah: ['👴', 'Noah', 'A man who loved and obeyed God. He built the ark and kept his family and the animals safe.'],
    miriam: ['👧', 'Miriam', 'Moses’ big sister. She watched over baby Moses by the river.'],
    princess: ['👸', 'The princess', 'Pharaoh’s daughter. She found baby Moses in the river and raised him as her son.'],
    moses: ['👶', 'Moses', 'Saved as a baby in a basket. When he grew up, God used him to lead his people out of Egypt.'],
    david: ['👦', 'David', 'A shepherd boy who trusted God. He grew up to be a king and wrote many songs called psalms.'],
    goliath: ['🧔', 'Goliath', 'A giant soldier, almost three metres tall! Everyone was scared of him, except David.'],
    darius: ['🤴', 'King Darius', 'The king who liked Daniel. He was so happy when God kept Daniel safe.'],
    daniel: ['🧔', 'Daniel', 'A man who prayed to God every day, even when it was against the rules.'],
    jesus: ['✨', 'Jesus', 'God’s Son. He taught people about God’s love, healed sick people and did amazing miracles.'],
    boy: ['👦', 'The boy with the lunch', 'A boy who shared his five loaves and two fish with Jesus.'],
  };
  // words in the story text that open a character card
  const NAMES = { Adam: 'adam', Eve: 'eve', Noah: 'noah', Miriam: 'miriam', princess: 'princess', Moses: 'moses', David: 'david', Goliath: 'goliath', Darius: 'darius', Daniel: 'daniel', Jesus: 'jesus' };
  const drops = [...Array(10)].map((_, i) => ['💧', 5 + i * 10, 10 + (i * 37) % 40, 3, 'drop']);

  // ================= the stories =================
  // pages: [background, emoji items, text]. quiz: [question, [emoji, answer], ...] with the right answer first (shuffled on screen)
  const STORIES = [
    { id: 'creation', title: 'God Makes the World', pic: '🌍', game: 'creation', chars: ['adam', 'eve'],
      pages: [['night', [['✨', 50, 45, 14, 'glow bob']], 'In the beginning, there was nothing at all. It was dark and empty. But God was there.'],
              ['night', [['✨', 50, 45, 14, 'glow bob']], 'God said, “Let there be light!” And there was light. God saw that the light was good.']],
      after: [['land', [['🌳', 20, 70, 14], ['🌷', 38, 82, 7], ['👨', 55, 74, 12], ['🌳', 82, 68, 14]], 'God made the first man. His name was Adam. God put him in a beautiful garden called Eden.'],
              ['land', [['👨', 42, 74, 12], ['👩', 56, 74, 12], ['🐇', 25, 86, 7], ['🦒', 80, 68, 13]], 'God made the first woman too. Her name was Eve. Adam and Eve took care of the garden and the animals.']],
      quiz: [['What did God make on the first day?', ['💡', 'Light'], ['🐘', 'Elephants'], ['🌳', 'Trees']],
             ['Who were the first people?', ['👫', 'Adam and Eve'], ['👴', 'Noah'], ['👦', 'David']],
             ['What did God do on the seventh day?', ['😴', 'He rested'], ['🌧️', 'He made rain'], ['🏠', 'He built a house']]],
      lesson: 'God made everything. And he made you too!', verse: ['And God saw every thing that he had made, and, behold, it was very good.', 'Genesis 1:31'] },
    { id: 'noah', title: 'Noah’s Big Boat', pic: '🌈', game: 'noah', chars: ['noah'],
      pages: [['sky', [['😠', 20, 66, 9], ['😠', 32, 70, 9], ['👴', 70, 66, 13], ['🙏', 80, 72, 6]], 'People on the earth were doing bad things. But Noah loved God and did what was right.'],
              ['sky', [['👴', 30, 66, 12], ['✨', 60, 30, 10, 'glow bob']], 'God told Noah, “Build a big boat called an ark. A flood is coming, but I will keep you safe.”'],
              ['sky', [['👴', 28, 66, 12], ['🔨', 38, 70, 6], ['🪵', 46, 76, 7], [ARK, 70, 52, 14]], 'Noah worked hard. He built the ark just the way God told him.'],
              ['sky', [[ARK, 70, 52, 14], ['🦁', 20, 70, 9], ['🦁', 30, 72, 9], ['🐘', 44, 68, 10]], 'God said, “Bring the animals into the ark, two of every kind.”']],
      after: [['storm', [...drops, [ARK, 50, 52, 15]], 'Then it rained for forty days and forty nights. Water covered the earth, but the ark floated safely.'],
              ['sea', [[ARK, 40, 55, 14], ['🕊️', 72, 30, 8, 'bob'], ['🌿', 80, 36, 5]], 'Noah sent out a dove. It came back with a leaf in its beak. The land was drying!'],
              ['sky', [['🌈', 50, 28, 28], ['👴', 40, 70, 11], ['🐘', 60, 70, 9], ['🦒', 75, 66, 11]], 'Everyone came out of the ark. God put a rainbow in the sky. It was his promise to never flood the whole earth again.']],
      quiz: [['What did Noah build?', [ARK, 'An ark'], ['🏰', 'A castle'], ['🧺', 'A basket']],
             ['How did the animals go into the ark?', ['✌️', 'Two by two'], ['☝️', 'One at a time'], ['💯', 'A hundred at once']],
             ['What did God put in the sky as a promise?', ['🌈', 'A rainbow'], ['🌙', 'The moon'], ['⭐', 'A star']]],
      lesson: 'God always keeps his promises.', verse: ['I do set my bow in the cloud, and it shall be for a token of a covenant between me and the earth.', 'Genesis 9:13'] },
    { id: 'moses', title: 'Baby Moses', pic: '🧺', game: 'moses', chars: ['moses', 'miriam', 'princess'],
      pages: [['palace', [['🤴', 50, 56, 15], ['📜', 64, 64, 7]], 'Long ago in Egypt, the king, called Pharaoh, made a mean rule about the baby boys of God’s people.'],
              ['home', [['👩', 40, 60, 14], ['👶', 55, 66, 9]], 'One mother had a baby boy. She hid him and kept him safe for three whole months.'],
              ['river', [['🧺', 40, 55, 12], ['👶', 40, 49, 7], ['🌾', 30, 50, 8], ['👧', 75, 90, 9]], 'Then she made a basket boat and set it in the tall grass by the river. His big sister Miriam watched from far away.']],
      after: [['river', [['👸', 45, 50, 14], ['🧺', 60, 56, 10], ['😢', 60, 48, 5]], 'A princess came to the river and found the basket. The baby was crying, and she felt sorry for him.'],
              ['river', [['👸', 35, 50, 14], ['👧', 60, 52, 11], ['👩', 75, 52, 12]], 'Miriam ran up and asked, “Shall I find a lady to feed the baby?” She brought his very own mother!'],
              ['palace', [['👸', 40, 56, 14], ['👶', 55, 60, 9], ['💖', 48, 36, 7, 'bob']], 'The princess named him Moses. When Moses grew up, God used him to lead his people to freedom.']],
      quiz: [['Where did baby Moses float?', ['🧺', 'In a basket on the river'], ['🚢', 'In a big ship'], ['☁️', 'On a cloud']],
             ['Who watched over baby Moses?', ['👧', 'Miriam, his sister'], ['🦁', 'A lion'], ['👴', 'Noah']],
             ['Who found baby Moses?', ['👸', 'A princess'], ['🧔', 'Goliath'], ['🤴', 'King Darius']]],
      lesson: 'God takes care of us, even when we are little.', verse: ['The LORD is my shepherd; I shall not want.', 'Psalm 23:1'] },
    { id: 'david', title: 'David and the Giant', pic: '🪨', game: 'david', chars: ['david', 'goliath'],
      pages: [['hill', [['👦', 35, 62, 12], ['🐑', 55, 68, 8], ['🐑', 68, 72, 8]], 'David was a young shepherd boy. He took care of his father’s sheep and kept them safe from lions and bears.'],
              ['hill', [['🧔', 72, 46, 28], ['🛡️', 60, 58, 9]], 'One day, a giant named Goliath came to fight God’s people. He was very, very tall.'],
              ['hill', [['🧔', 72, 46, 28], ['😨', 18, 66, 8], ['😨', 30, 68, 8], ['😨', 42, 66, 8]], '“Who will fight me?” Goliath shouted. Everyone was scared, even the soldiers.'],
              ['hill', [['👦', 40, 62, 12], ['💪', 52, 58, 7]], 'But David was not afraid. “God will help me!” he said. He took his sling and went to the stream to find stones.']],
      after: [['hill', [['👦', 50, 58, 14], ['🎉', 30, 40, 9], ['🎉', 70, 40, 9]], 'Down went the giant! Everyone cheered. David was small, but God helped him be brave.'],
              ['palace', [['🤴', 50, 56, 15], ['🎵', 64, 40, 7, 'bob']], 'David kept trusting God. When he grew up, he became the king of Israel and wrote songs to praise God.']],
      quiz: [['What was David’s job?', ['🐑', 'A shepherd'], ['🎣', 'A fisherman'], ['🔨', 'A builder']],
             ['How many smooth stones did David pick?', ['5️⃣', 'Five'], ['2️⃣', 'Two'], ['🔟', 'Ten']],
             ['Who helped David be brave?', ['✨', 'God'], ['🧔', 'Goliath'], ['🦁', 'A lion']]],
      lesson: 'With God’s help, you can be brave.', verse: ['for the battle is the LORD’s', '1 Samuel 17:47'] },
    { id: 'daniel', title: 'Daniel and the Lions', pic: '🦁', game: 'daniel', chars: ['daniel', 'darius'],
      pages: [['palace', [['🤴', 35, 58, 13], ['🧔', 62, 58, 13], ['😊', 75, 46, 5]], 'Daniel lived in the land of King Darius. The king liked Daniel very much.'],
              ['palace', [['🧔', 50, 60, 14], ['🙏', 60, 66, 7], ['🪟', 30, 40, 10]], 'Daniel loved God. Three times every day, he opened his window and prayed.'],
              ['palace', [['😠', 25, 60, 10], ['📜', 45, 62, 8], ['🤴', 72, 58, 13]], 'Some jealous men tricked the king into making a rule: no praying to anyone but the king!'],
              ['palace', [['🧔', 50, 60, 14], ['🙏', 60, 66, 7], ['👀', 20, 50, 7]], 'But Daniel kept on praying to God. So the jealous men told the king.'],
              ['den', [['🧔', 50, 72, 12], ['🦁', 22, 40, 11], ['🦁', 78, 40, 11]], 'The king was sad, but a rule was a rule. Daniel was put into a den full of hungry lions!']],
      after: [['den', [['🤴', 35, 55, 13], ['😟', 46, 44, 5]], 'In the morning, King Darius ran to the den. “Daniel! Did your God keep you safe?”'],
              ['palace', [['🤴', 35, 58, 13], ['🧔', 62, 58, 13], ['😊', 75, 46, 5]], '“Yes!” said Daniel. “God sent his angel to shut the lions’ mouths.” The king was so happy!']],
      quiz: [['How often did Daniel pray?', ['3️⃣', 'Three times a day'], ['1️⃣', 'Once a year'], ['🚫', 'Never']],
             ['Where was Daniel put?', ['🦁', 'In a lions’ den'], ['🌊', 'In the sea'], ['🏰', 'In a tower']],
             ['Who kept Daniel safe?', ['👼', 'God sent an angel'], ['🤴', 'The king'], ['🐑', 'Some sheep']]],
      lesson: 'God is with us when we are scared.', verse: ['My God hath sent his angel, and hath shut the lions’ mouths, that they have not hurt me.', 'Daniel 6:22'] },
    { id: 'feed', title: 'A Lunch for Everyone', pic: '🍞', game: 'feed', chars: ['jesus', 'boy'],
      pages: [['hill', [['✨', 50, 30, 12, 'glow bob'], ...crowd.map(([e, x, y]) => [e, x, y + 30, 7])], 'Jesus was teaching by a big lake. Lots and lots of people came to listen. More than five thousand!'],
              ['hill', crowd.map(([e, x, y]) => [e, x, y + 10, 8]), 'They listened all day long. Soon it was late, and everyone was hungry. But there was no food to buy.'],
              ['hill', [['👦', 40, 60, 13], ['🍞', 55, 62, 6], ['🐟', 63, 62, 6]], 'A boy had a little lunch: five loaves of bread and two small fish. He gave it all to Jesus.'],
              ['hill', [['✨', 50, 45, 14, 'glow bob'], ['🍞', 42, 70, 6], ['🐟', 58, 70, 6]], 'Jesus thanked God for the food and broke the bread. Now help share it with everyone!']],
      after: [['hill', [...Array(12)].map((_, i) => ['🧺', 14 + (i % 6) * 14, 50 + (i / 6 | 0) * 22, 9]), 'Everyone ate until they were full. And there were twelve baskets of food left over!']],
      quiz: [['What did the boy give to Jesus?', ['🍞', 'Five loaves and two fish'], ['🍎', 'An apple'], ['🍰', 'A cake']],
             ['Did everyone get enough to eat?', ['😋', 'Yes, everyone was full'], ['😢', 'No, only a few']],
             ['How many baskets were left over?', ['🧺', 'Twelve'], ['0️⃣', 'None'], ['1️⃣', 'One']]],
      lesson: 'When we share, God can do big things.', verse: ['I am the bread of life', 'John 6:35'] },
  ];

  // ================= state, sound, speech =================
  const fresh = () => ({ stars: {}, met: {}, muted: false });
  const load = () => { try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY))); } catch { return fresh(); } };
  let S = load(), story = null, steps = [], idx = 0, game = null, spoken = '';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

  let ac;
  function tone(f, at, len = .18) {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.frequency.value = f; g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
  }
  const sfx = (win) => { if (S.muted || QA) return; try { win ? [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .3)) : tone(520 + rand(300), 0); } catch {} };
  const hush = () => { if (window.speechSynthesis) speechSynthesis.cancel(); document.querySelectorAll('.w.lit').forEach(w => w.classList.remove('lit')); };
  // speaks text; onWord(charIndex) fires per word where the browser supports it
  function speak(text, onWord) {
    spoken = text; hush();
    if (!window.speechSynthesis || QA) return;
    const u = new SpeechSynthesisUtterance(text); u.rate = .85;
    if (onWord) { u.onboundary = e => e.name !== 'sentence' && onWord(e.charIndex); u.onend = hush; }
    speechSynthesis.speak(u);
  }
  // shows text as tappable words: tap a word to hear it, tap a coloured name to meet that person
  function say(t) {
    const box = $('#text'); box.innerHTML = ''; let at = 0;
    for (const part of t.split(/(\s+)/)) {
      if (!part.trim()) { box.append(part); at += part.length; continue; }
      const w = document.createElement('span'), bare = part.replace(/[^\p{L}\p{N}’']/gu, '').replace(/’s$/, ''), who = NAMES[bare];
      w.className = 'w' + (who ? ' name' : ''); w.textContent = part; w.dataset.at = at; at += part.length;
      w.onclick = () => { if (who) return meet(who); speak(bare); w.classList.add('lit'); setTimeout(() => w.classList.remove('lit'), 700); };
      box.appendChild(w);
    }
  }
  function readAll() {
    const ws = [...document.querySelectorAll('#text .w')];
    speak($('#text').textContent, i => { ws.forEach(w => w.classList.remove('lit')); const w = ws.filter(w => +w.dataset.at <= i).pop(); w && w.classList.add('lit'); });
  }
  function meet(id) {
    const [e, name, bio] = CHARS[id];
    $('#who-e').textContent = e; $('#who-name').textContent = name; $('#who-bio').textContent = bio;
    $('#who').hidden = false; speak(name);
  }

  // ================= screens =================
  function home() {
    story = null; game = null; hush();
    $('#play').hidden = true; $('#lesson').hidden = true; $('#friends').hidden = true; $('#home').hidden = false;
    $('#cards').innerHTML = STORIES.map(s => `<button class="card" data-id="${s.id}"><div class="pic">${s.pic}</div><b>${s.title}</b>${S.stars[s.id] ? '<span class="star">⭐</span>' : ''}</button>`).join('');
    document.querySelectorAll('.card').forEach(c => c.onclick = () => open(c.dataset.id));
    $('#friends-btn').textContent = `👥 Bible Friends ${Object.keys(S.met).length}/${Object.keys(CHARS).length}`;
  }
  function friends() {
    $('#home').hidden = true; $('#friends').hidden = false;
    $('#fcards').innerHTML = STORIES.flatMap(s => s.chars.map(id => S.met[id]
      ? `<button class="fcard" data-id="${id}"><div class="pic">${CHARS[id][0]}</div><b>${CHARS[id][1]}</b></button>`
      : `<div class="fcard locked"><div class="pic">❔</div><span>Read “${s.title}”</span></div>`)).join('');
    document.querySelectorAll('.fcard[data-id]').forEach(c => c.onclick = () => meet(c.dataset.id));
  }
  function open(id) {
    story = STORIES.find(s => s.id === id);
    steps = [...story.pages, 'game', ...story.after, ...story.quiz.map(q => ({ q }))]; idx = 0;
    $('#home').hidden = true; $('#lesson').hidden = true; $('#play').hidden = false; $('#sname').textContent = story.title;
    show();
  }
  function show() {
    const st = steps[idx]; game = null; hush();
    if (st === 'game' || st.q) $('#next').hidden = true, $('#prev').disabled = true;
    if (st === 'game') return game = GAMES[story.game]({ done: () => { sfx(true); $('#next').hidden = false; }, say, sfx }) || null;
    if (st.q) return quiz(st.q);
    const [bg, items, text] = st;
    scene(bg, items); say(text);
    $('#next').hidden = false; $('#prev').disabled = idx === 0 || steps[idx - 1] === 'game';
  }
  function quiz([q, ...opts]) {
    const n = story.quiz.findIndex(x => x[0] === q) + 1;
    scene('quiz'); say(q);
    add(`Question ${n} of ${story.quiz.length}`, 50, 10, 3.6, 'qnum');
    const order = opts.map((o, i) => [o, i === 0]).sort(() => Math.random() - .5);
    order.forEach(([[e, label], right], i) => {
      const k = (i + 1) * 100 / (order.length + 1), tall = stage.clientHeight > stage.clientWidth * 1.1;  // stack answers on upright phones
      const b = tall ? add('', 50, 12 + k * .88, 3.6, 'answer', 'button') : add('', k, 52, 3.6, 'answer', 'button');
      b.innerHTML = `<span class="ae">${e}</span><span class="al">${label}</span>`; b.dataset.right = right;
      b.onclick = () => {
        speak(label);
        if (!right) { b.classList.add('shake', 'wrong'); setTimeout(() => b.classList.remove('shake'), 400); return; }
        b.classList.add('right'); sfx(); stage.querySelectorAll('.answer').forEach(x => x.disabled = true);
        later(next, 900);
      };
    });
  }
  function next() {
    if (idx < steps.length - 1) { idx++; return show(); }
    const met = story.chars.filter(id => !S.met[id]);
    S.stars[story.id] = true; story.chars.forEach(id => S.met[id] = true); save();
    $('#l-title').textContent = story.title; $('#l-text').textContent = story.lesson;
    $('#l-verse').innerHTML = `“${story.verse[0]}”<cite>${story.verse[1]}</cite>`;
    $('#l-met').innerHTML = met.length ? `New Bible Friends: ${met.map(id => `<b>${CHARS[id][0]} ${CHARS[id][1]}</b>`).join(' ')}` : '';
    const i = STORIES.indexOf(story); $('#l-next').hidden = i === STORIES.length - 1;
    $('#lesson').hidden = false; sfx(true);
  }

  $('#next').onclick = next;
  $('#prev').onclick = () => { idx--; show(); };
  $('#back').onclick = home;
  $('#read').onclick = readAll;
  const muteIcon = () => $('#mute').textContent = S.muted ? '🔇' : '🔊';
  $('#mute').onclick = () => { S.muted = !S.muted; save(); muteIcon(); };
  $('#l-home').onclick = home;
  $('#l-next').onclick = () => open(STORIES[STORIES.indexOf(story) + 1].id);
  $('#friends-btn').onclick = friends;
  $('#f-back').onclick = home;
  $('#who-ok').onclick = () => { $('#who').hidden = true; hush(); };
  $('#who-read').onclick = () => speak($('#who-name').textContent + '. ' + $('#who-bio').textContent);

  let last = 0;
  const step = dt => game && game.step && game.step(dt);
  function loop(t) { step(Math.min(.05, (t - last) / 1000 || 0)); last = t; requestAnimationFrame(loop); }
  if (!QA) requestAnimationFrame(loop);
  muteIcon(); home();

  // ================= screenshots (tools/qa.py --shots) =================
  const shot = (location.hash.match(/^#shot=(\w+)/) || [])[1];
  if (shot) {
    localStorage.removeItem(KEY); S = fresh(); S.muted = true;
    const toGame = id => { open(id); idx = steps.indexOf('game'); show(); };
    if (shot === 'home') { S.stars.noah = S.stars.creation = true; S.met.noah = S.met.adam = S.met.eve = true; home(); }
    if (shot === 'friends') { S.met.noah = S.met.adam = S.met.eve = S.met.david = true; friends(); }
    if (shot === 'who') { open('david'); idx = 1; show(); meet('goliath'); }
    if (shot === 'quiz' || shot === 'quizphone') { open('noah'); idx = steps.length - 3; show(); stage.querySelector('[data-right="false"]').classList.add('wrong'); }
    if (shot === 'page') open('noah');
    if (shot === 'noah') { toGame('noah'); stage.querySelector('.tile').click(); }
    if (shot === 'moses') { toGame('moses'); for (let i = 0; i < 60; i++) step(.05); }
    if (shot === 'david') { toGame('david'); [...stage.querySelectorAll('[data-smooth="true"]')].forEach(s => s.click()); setTimeout(() => { for (let i = 0; i < 10; i++) step(.05); }, 800); }
    if (shot === 'daniel') { toGame('daniel'); for (let i = 0; i < 30; i++) step(.1); const l = stage.querySelector('.lion'); l && l.click(); }
    if (shot === 'feed') { toGame('feed'); [...stage.querySelectorAll('.person')].slice(0, 4).forEach(p => p.click()); }
    if (shot === 'creation') { toGame('creation'); for (let i = 0; i < 6; i++) $('#daybtn').click(); }
    if (shot === 'lesson') { open('daniel'); idx = steps.length - 1; show(); next(); }
    if (shot === 'icon') { document.body.innerHTML = `<svg viewBox="0 0 100 100" style="position:fixed;inset:0;width:100vw;height:100vh">
      <defs><linearGradient id="sk" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#c9b6ff"/></linearGradient></defs>
      <rect width="100" height="100" fill="url(#sk)"/>
      ${['#ff4d4d', '#ff9a3c', '#ffd93b', '#3fb67a', '#3a6fe0', '#8e5cd9'].map((c, i) => `<path d="M${14 + i * 4} 62 A${36 - i * 4} ${36 - i * 4} 0 0 1 ${86 - i * 4} 62" fill="none" stroke="${c}" stroke-width="4.2"/>`).join('')}
      <path d="M12 58 Q31 52 50 60 Q69 52 88 58 V88 Q69 82 50 90 Q31 82 12 88 Z" fill="#7b4fd6" stroke="#35284a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M16 56 Q33 50 50 57 V85 Q33 78 16 83 Z" fill="#fff" stroke="#35284a" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M84 56 Q67 50 50 57 V85 Q67 78 84 83 Z" fill="#fff" stroke="#35284a" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M66 62 V76 M61 67 H71" stroke="#e8618c" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M22 63 Q32 60 43 64 M22 69 Q32 66 43 70 M22 75 Q32 72 43 76" stroke="#c9b6ff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`; }
    localStorage.removeItem(KEY);
  }

  // test hooks for qa.js
  window.G = { STORIES, CHARS, open, home, next, step, load, friends, spoken: () => spoken, S: () => S, setS: s => S = s, game: () => game, idx: () => idx, steps: () => steps };
  if (QA) { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();
