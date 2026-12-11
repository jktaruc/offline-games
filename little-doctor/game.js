// Little Doctor Clinic: a pretend-play doctor game for kids 5–9. Vanilla JS + inline SVG, no build step.
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const SAVE = 'clinic-v1';
  const QA = location.hash === '#qa';
  const later = (fn, ms) => (QA ? fn() : setTimeout(fn, ms));   // tests run every step instantly
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  // ================= tools =================
  const INK = '#3a4a66';
  const ICON = {
    steth: `<path d="M14 6v12a10 10 0 0 0 20 0V6" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><path d="M24 28v6a8 8 0 0 0 16 0v-4" fill="none" stroke="${INK}" stroke-width="3.5"/><circle cx="40" cy="27" r="6" fill="#9ad0f5" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="6" r="3" fill="${INK}"/><circle cx="34" cy="6" r="3" fill="${INK}"/>`,
    thermo: `<rect x="20" y="4" width="10" height="30" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/><rect x="23" y="16" width="4" height="20" fill="#e2574c"/><circle cx="25" cy="38" r="7" fill="#e2574c" stroke="${INK}" stroke-width="3"/>`,
    xray: `<rect x="6" y="6" width="36" height="36" rx="6" fill="#16324f" stroke="${INK}" stroke-width="3"/><path d="M16 32 L32 16" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="14" cy="30" r="4" fill="#fff"/><circle cx="18" cy="34" r="4" fill="#fff"/><circle cx="30" cy="14" r="4" fill="#fff"/><circle cx="34" cy="18" r="4" fill="#fff"/>`,
    lens: `<circle cx="20" cy="20" r="13" fill="#d9f1ff" stroke="${INK}" stroke-width="4"/><path d="M30 30 L42 42" stroke="#c0773a" stroke-width="7" stroke-linecap="round"/><path d="M14 16a8 8 0 0 1 6-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    soap: `<rect x="6" y="18" width="30" height="20" rx="8" fill="#ffb3d1" stroke="${INK}" stroke-width="3"/><circle cx="36" cy="12" r="6" fill="#e8f7ff" stroke="#8cc4e6" stroke-width="2"/><circle cx="26" cy="8" r="4" fill="#e8f7ff" stroke="#8cc4e6" stroke-width="2"/><circle cx="42" cy="24" r="3" fill="#e8f7ff" stroke="#8cc4e6" stroke-width="2"/>`,
    tweezers: `<path d="M22 4 L10 40 M26 4 L38 40" stroke="#9aa8bb" stroke-width="5" stroke-linecap="round"/><path d="M22 4 h4" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    mask: `<path d="M8 22 Q24 6 40 22 Q40 34 24 34 Q8 34 8 22Z" fill="#b9a6f2" stroke="${INK}" stroke-width="3"/><path d="M8 24 L2 20 M40 24 L46 20" stroke="${INK}" stroke-width="3"/><text x="17" y="46" font-size="12" font-weight="700" fill="#6b5bc8">z z</text>`,
    medicine: `<rect x="12" y="14" width="24" height="28" rx="6" fill="#ff8f8f" stroke="${INK}" stroke-width="3"/><rect x="16" y="6" width="16" height="8" rx="2" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M24 22v12M18 28h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
    bandage: `<g transform="rotate(-35 24 24)"><rect x="4" y="16" width="40" height="16" rx="8" fill="#f3c08a" stroke="${INK}" stroke-width="3"/><rect x="17" y="18" width="14" height="12" rx="2" fill="#fbe0bd"/></g>`,
    cast: `<rect x="8" y="12" width="32" height="24" rx="10" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M16 12v24M24 12v24M32 12v24" stroke="#cfd8e3" stroke-width="2"/><circle cx="20" cy="22" r="2.5" fill="#ff7aa8"/><circle cx="29" cy="28" r="2.5" fill="#4fa3e0"/>`,
    torch: `<rect x="8" y="26" width="26" height="12" rx="5" fill="#8896ad" stroke="${INK}" stroke-width="3"/><path d="M34 24 L44 18 V46 L34 40Z" fill="#ffe27a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M38 6 L42 12 M30 6 L32 12 M46 8 L44 13" stroke="#f2b134" stroke-width="3" stroke-linecap="round"/>`,
    hammer: `<path d="M10 40 L30 16" stroke="#c0773a" stroke-width="6" stroke-linecap="round"/><path d="M26 8 Q40 6 44 18 Q34 22 24 16Z" fill="#ff8f8f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    ice: `<rect x="8" y="12" width="30" height="30" rx="8" fill="#bfe6ff" stroke="${INK}" stroke-width="3"/><path d="M23 18v18M14 27h18M16 20l14 14M30 20L16 34" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M40 8l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#7cc6f2"/>`,
    cuff: `<rect x="6" y="14" width="30" height="22" rx="6" fill="#5fa3e8" stroke="${INK}" stroke-width="3"/><path d="M12 18v14M18 18v14M24 18v14M30 18v14" stroke="#9fc8f5" stroke-width="2"/><path d="M36 28 Q44 28 42 40" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="42" cy="42" r="5" fill="#ff8f8f" stroke="${INK}" stroke-width="3"/>`,
    cream: `<rect x="10" y="18" width="26" height="22" rx="5" fill="#7cd6b0" stroke="${INK}" stroke-width="3"/><path d="M14 18 L18 8 H28 L32 18Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="40" cy="38" r="6" fill="#fff" stroke="#9aa8bb" stroke-width="2"/>`,
  };
  const TOOLS = { steth: 'stethoscope', thermo: 'thermometer', xray: 'X-ray', lens: 'magnifier', soap: 'soap', tweezers: 'tweezers', mask: 'sleepy mask', medicine: 'medicine', bandage: 'bandage', cast: 'cast', torch: 'torch', hammer: 'reflex hammer', ice: 'ice pack', cuff: 'pressure cuff', cream: 'cream' };
  const DESC = {
    steth: 'Listen to the heart and lungs', thermo: 'Check for a fever', xray: 'See the bones inside', lens: 'Look really closely',
    soap: 'Wash away dirt and germs', tweezers: 'Pull out tiny things', mask: 'Help the patient have a sleepy nap', medicine: 'Help someone feel better',
    bandage: 'Cover a cut or a scrape', cast: 'Hold a broken bone still', torch: 'Shine a light to see inside', hammer: 'Tap the knee to test reflexes', ice: 'Cool a bump or a sore spot', cuff: 'Squeeze the arm to check blood pressure', cream: 'Soothe itchy or sunburnt skin',
  };
  const kind = t => (t === 'xray' || t === 'lens' ? 'scan' : t === 'tweezers' ? 'pull' : t === 'soap' ? 'scrub' : 'tap');
  const TIP = {
    xray: 'Slide the X-ray over the body to see the bones inside!',
    lens: 'Move the magnifier around to look really closely.',
    pull: 'Grab it with the tweezers and pull gently along the dotted line.',
    scrub: 'Scrub scrub! Rub the soap on the sore spot.',
    tap: 'Now tap the glowing circle.',
  };
  const icon = (t, extra = '') => `<svg viewBox="0 0 48 48" ${extra}>${ICON[t]}</svg>`;

  // ================= patients =================
  // Body spots in the patient picture (viewBox 400×520): the patient faces you, so armL is on your left.
  const Z = { mouth: [200, 122], chest: [200, 205], tummy: [210, 264], armL: [118, 282], armR: [281, 270], handR: [290, 330], kneeL: [178, 395], shinR: [223, 432] };
  const PULL_TO = { handR: [352, 246], armR: [350, 214], tummy: [318, 176] };
  const SCRUB = 600;   // how much rubbing cleans a scrape
  const CASES = [
    { id: 'mia', name: 'Mia', tag: '🦴 Sore arm', says: 'I fell off my bike and my arm really hurts!', skin: '#f2c9a0', hair: '#6b3e26', style: 'pony', shirt: '#ff7aa8', pants: '#3f6fd0', hurt: 'armL',
      steps: [{ tool: 'xray', zone: 'armL', done: 'There it is! A little crack in the radius bone.' }, { tool: 'cast', zone: 'armL', done: 'A cast keeps the bone still while it heals.' }],
      fact: { t: 'Bones', w: 'Radius', x: 'Your forearm has two long bones, the radius and the ulna. A cast holds a broken bone still so it can grow back together. You have 206 bones in your body!' } },
    { id: 'leo', name: 'Leo', tag: '🤧 Fever and cough', says: 'Achoo! I feel hot and I keep coughing.', skin: '#c68a5c', hair: '#1d1d1d', style: 'short', shirt: '#4fa3e0', pants: '#5a5f73', hurt: 'fever',
      steps: [{ tool: 'thermo', zone: 'mouth', reading: '38.5 °C', done: '38.5 °C. That\'s a fever!' }, { tool: 'steth', zone: 'chest', sound: 'lungs', done: 'I can hear your lungs. A bit crackly!' }, { tool: 'medicine', zone: 'mouth', done: 'Mmm, strawberry! Rest and drink lots of water.' }],
      fact: { t: 'Lungs', w: 'Trachea', x: 'Air goes down your windpipe, the trachea, into your two lungs. Lungs are like spongy balloons that fill up every time you breathe in.' } },
    { id: 'ana', name: 'Ana', tag: '🌵 Something in my hand', says: 'Ouch! Something is stuck in my hand.', skin: '#8d5a3b', hair: '#2a1a10', style: 'puffs', shirt: '#ffc93c', pants: '#e2574c', hurt: 'handR',
      steps: [{ tool: 'lens', zone: 'handR', done: 'I see it! A tiny wooden splinter.' }, { tool: 'tweezers', zone: 'handR', done: 'Got it! Out it comes.' }, { tool: 'bandage', zone: 'handR', done: 'A bandage keeps germs out.' }],
      fact: { t: 'Skin', w: 'Epidermis', x: 'Skin is your body\'s biggest organ! Its top layer, the epidermis, works like a raincoat that keeps water and germs out.' } },
    { id: 'ben', name: 'Ben', tag: '🔮 Swallowed a marble', says: 'My tummy hurts… I think I swallowed my toy marble!', skin: '#f5d5b8', hair: '#e0a83a', style: 'short', shirt: '#6cc070', pants: '#3f6fd0', hurt: 'tummy',
      steps: [{ tool: 'xray', zone: 'tummy', done: 'Yes, there\'s the marble, in his stomach!' }, { tool: 'mask', zone: 'mouth', done: 'Time for a little nap. Ben won\'t feel a thing.' }, { tool: 'tweezers', zone: 'tummy', done: 'The gentle operation worked. Marble out!' }, { tool: 'bandage', zone: 'tummy', done: 'All patched up. Wake up, Ben!' }],
      fact: { t: 'Stomach', w: 'Esophagus', x: 'When you swallow, food slides down a tube called the esophagus into your stomach. Your stomach squishes food into mush that gives you energy.' } },
    { id: 'zoe', name: 'Zoe', tag: '❤️ Check-up', says: 'I\'m here for my check-up! Is my heart OK?', skin: '#e8b48a', hair: '#b8452a', style: 'curly', shirt: '#a88be8', pants: '#3a8f8f', hurt: '',
      steps: [{ tool: 'steth', zone: 'chest', sound: 'heart', done: 'Thump-thump! A strong, happy heart.' }, { tool: 'hammer', zone: 'kneeL', done: 'Boing! Her knee kicked. Great reflexes!' }, { tool: 'thermo', zone: 'mouth', reading: '37 °C', done: '37 °C. Just right!' }],
      fact: { t: 'Heart', w: 'Muscle', x: 'Your heart is a strong muscle about the size of your fist. It beats about 100,000 times a day to pump blood all around your body.' } },
    { id: 'sam', name: 'Sam', tag: '🩹 Scraped knee', says: 'I fell on the playground and scraped my knee.', skin: '#d9a273', hair: '#3b2a1a', style: 'short', shirt: '#ff8a3d', pants: '#3f6fd0', hurt: 'kneeL',
      steps: [{ tool: 'soap', zone: 'kneeL', done: 'Squeaky clean! No more dirt.' }, { tool: 'bandage', zone: 'kneeL', done: 'Bandage on. Brave knee!' }],
      fact: { t: 'Blood', w: 'Platelets', x: 'When you get a scrape, tiny helpers in your blood called platelets stick together and make a scab, a natural bandage!' } },
    { id: 'noah', name: 'Noah', tag: '😮 Sore throat', says: 'It hurts when I swallow. Ow!', skin: '#a8714a', hair: '#1d1d1d', style: 'curly', shirt: '#3fb6a8', pants: '#5a5f73', hurt: 'fever',
      steps: [{ tool: 'torch', zone: 'mouth', done: 'Say ahh! Your throat is red and sore.' }, { tool: 'thermo', zone: 'mouth', reading: '38 °C', done: '38 °C. A little fever.' }, { tool: 'medicine', zone: 'mouth', done: 'Medicine and a warm drink will help.' }],
      fact: { t: 'Throat', w: 'Tonsils', x: 'At the back of your throat are two tonsils. They catch germs that come in through your mouth, like little goalkeepers!' } },
    { id: 'lily', name: 'Lily', tag: '🐝 Bee sting', says: 'A bee stung my arm! It\'s itchy and sore.', skin: '#f5d0b5', hair: '#d9a03a', style: 'long', shirt: '#ffb3d1', pants: '#3f6fd0', hurt: 'armR', sting: 'armR',
      steps: [{ tool: 'lens', zone: 'armR', done: 'There\'s the stinger, still in the skin.' }, { tool: 'tweezers', zone: 'armR', done: 'Stinger out!' }, { tool: 'soap', zone: 'armR', done: 'All clean.' }, { tool: 'bandage', zone: 'armR', done: 'Bandage on. The itch will go away soon.' }],
      fact: { t: 'Immune system', w: 'Antibodies', x: 'Your immune system is your body\'s team of defenders. When something gets in, it makes antibodies to fight it. That\'s why a sting can swell up while it heals.' } },
    { id: 'max', name: 'Max', tag: '🦵 Hurt leg', says: 'I jumped off the trampoline and my leg hurts!', skin: '#e0b088', hair: '#7a4a24', style: 'short', shirt: '#e2574c', pants: '#3a8f8f', hurt: 'shinR',
      steps: [{ tool: 'xray', zone: 'shinR', done: 'A crack in the tibia, your shin bone.' }, { tool: 'cast', zone: 'shinR', done: 'A leg cast. Your friends can sign it!' }],
      fact: { t: 'Legs', w: 'Tibia', x: 'Your shin bone is called the tibia. It\'s the second-longest bone in your body. The longest is the femur, in your thigh.' } },
    { id: 'ella', name: 'Ella', tag: '😮‍💨 Puffed out', says: 'When I run, I get puffed and my chest feels tight.', skin: '#6e4a32', hair: '#1d120b', style: 'puffs', shirt: '#7cc6f2', pants: '#a88be8', hurt: '',
      steps: [{ tool: 'steth', zone: 'chest', sound: 'lungs', done: 'I hear a little whistle. That\'s a wheeze.' }, { tool: 'medicine', zone: 'mouth', done: 'Puff! This medicine helps your air tubes open wide.' }, { tool: 'steth', zone: 'chest', sound: 'lungs', done: 'Much better! Nice clear breathing.' }],
      fact: { t: 'Air tubes', w: 'Bronchi', x: 'Inside your lungs, air travels through little tubes called bronchi. Some medicine helps them open wide so breathing is easy.' } },
    { id: 'ruby', name: 'Ruby', tag: '🦶 Twisted ankle', says: 'I twisted my foot playing tag. It really hurts to stand!', skin: '#b87a52', hair: '#2a1a10', style: 'pony', shirt: '#e8564f', pants: '#5a5f73', hurt: 'shinR',
      steps: [{ tool: 'xray', zone: 'shinR', done: 'No break! Just a sprain, the joint got stretched.' }, { tool: 'ice', zone: 'shinR', done: 'Ice calms the swelling.' }, { tool: 'bandage', zone: 'shinR', done: 'A snug wrap helps it rest. No tag for a few days!' }],
      fact: { t: 'Joints', w: 'Ligament', x: 'Joints like your ankle are held together by stretchy bands called ligaments. A sprain happens when a ligament stretches too far.' } },
    { id: 'ivy', name: 'Ivy', tag: '🚲 Scraped elbow', says: 'I slid on the path and scraped my elbow!', skin: '#f2c9a0', hair: '#a8452a', style: 'curly', shirt: '#5fbf8a', pants: '#3f6fd0', hurt: 'armR',
      steps: [{ tool: 'soap', zone: 'armR', done: 'Clean as a whistle. Germs washed away!' }, { tool: 'bandage', zone: 'armR', done: 'Bandage on. Great job, Ivy!' }],
      fact: { t: 'Skin', w: 'Scab', x: 'A scab is a crust of dried blood. It protects the new skin growing underneath. Try not to pick it!' } },
    { id: 'kai', name: 'Kai', tag: '😷 Bad cough', says: 'Cough cough! My chest feels itchy inside.', skin: '#d9a273', hair: '#1d1d1d', style: 'short', shirt: '#9a7be0', pants: '#3a8f8f', hurt: 'fever',
      steps: [{ tool: 'steth', zone: 'chest', sound: 'lungs', done: 'Crackly lungs. You have a chest cold.' }, { tool: 'thermo', zone: 'mouth', reading: '37.8 °C', done: '37.8 °C. A tiny fever.' }, { tool: 'medicine', zone: 'mouth', done: 'Cough syrup, plus rest and warm tea.' }],
      fact: { t: 'Lungs', w: 'Diaphragm', x: 'Under your lungs is a dome-shaped muscle called the diaphragm. It pulls down when you breathe in and a cough is a big push from it!' } },
    { id: 'theo', name: 'Theo', tag: '🦷 Toothache', says: 'My tooth hurts when I eat ice cream.', skin: '#e8b48a', hair: '#7a4a24', style: 'short', shirt: '#f2b134', pants: '#3f6fd0', hurt: 'fever',
      steps: [{ tool: 'torch', zone: 'mouth', done: 'Open wide! The torch shows a little cavity.' }, { tool: 'medicine', zone: 'mouth', done: 'That helps. Brush twice a day, Theo!' }],
      fact: { t: 'Teeth', w: 'Enamel', x: 'Enamel covers your teeth and is the hardest part of your whole body. Sugar and germs can still make holes in it, so brush!' } },
    { id: 'nina', name: 'Nina', tag: '✋ Sore wrist', says: 'I landed on my hand and my wrist is sore.', skin: '#8d5a3b', hair: '#1d120b', style: 'long', shirt: '#2aa9c9', pants: '#e2574c', hurt: 'armL',
      steps: [{ tool: 'xray', zone: 'armL', done: 'Good news! The bones are fine, just a bruise.' }, { tool: 'ice', zone: 'armL', done: 'A cold pack feels nice.' }, { tool: 'bandage', zone: 'armL', done: 'A wrap keeps it comfy while it heals.' }],
      fact: { t: 'Bones', w: 'Carpals', x: 'Your wrist is made of eight small bones called carpals. They let your hand bend and twist in every direction.' } },
    { id: 'rosa', name: 'Rosa', tag: '🎒 School check-up', says: 'I need a check-up before school starts!', skin: '#f5d0b5', hair: '#3b2a1a', style: 'pony', shirt: '#ff7aa8', pants: '#a88be8', hurt: '',
      steps: [{ tool: 'steth', zone: 'chest', sound: 'heart', done: 'A strong, steady heartbeat!' }, { tool: 'steth', zone: 'chest', sound: 'lungs', done: 'Nice clear breathing.' }, { tool: 'cuff', zone: 'armL', done: '120 over 80. Perfect blood pressure!' }, { tool: 'thermo', zone: 'mouth', reading: '36.8 °C', done: '36.8 °C. Perfect. Ready for school!' }],
      fact: { t: 'Blood', w: 'Pulse', x: 'Each heartbeat pushes blood through your arteries. You can feel it as a pulse on your wrist or neck. Try it!' } },
    { id: 'omar', name: 'Omar', tag: '🍬 Tummy ache', says: 'My tummy hurts after too much candy!', skin: '#c68a5c', hair: '#1d1d1d', style: 'short', shirt: '#f2b134', pants: '#3f6fd0', hurt: 'tummy',
      steps: [{ tool: 'xray', zone: 'tummy', done: 'Nothing stuck. Just a very full tummy!' }, { tool: 'medicine', zone: 'mouth', done: 'A little medicine and no more sweets today.' }],
      fact: { t: 'Intestines', w: 'Villi', x: 'Your small intestine is covered in tiny finger-like bumps called villi. They soak up goodness from your food.' } },
    { id: 'pia', name: 'Pia', tag: '☀️ Sunburn', says: 'My arm is red and hot from the sun.', skin: '#f5d5b8', hair: '#d9a03a', style: 'pony', shirt: '#ff8a3d', pants: '#3a8f8f', hurt: 'armR',
      steps: [{ tool: 'lens', zone: 'armR', done: 'Red, hot skin. A sunburn.' }, { tool: 'cream', zone: 'armR', done: 'Cooling cream. Wear a hat next time!' }],
      fact: { t: 'Skin', w: 'Melanin', x: 'Melanin is the colour in your skin. It helps block the sun, but you still need sunscreen.' } },
    { id: 'jun', name: 'Jun', tag: '🤸 Sore chest', says: 'I fell off the monkey bars and my chest hurts.', skin: '#e8b48a', hair: '#1d1d1d', style: 'short', shirt: '#4fa3e0', pants: '#5a5f73', hurt: '',
      steps: [{ tool: 'xray', zone: 'chest', done: 'Just a bruise. Your ribs are safe!' }, { tool: 'bandage', zone: 'chest', done: 'A wrap and some rest will do it.' }],
      fact: { t: 'Ribs', w: 'Ribcage', x: 'Your ribs form a cage that guards your heart and lungs. They move a little every time you breathe.' } },
    { id: 'mae', name: 'Mae', tag: '🌿 Itchy rash', says: 'My arm is itchy and bumpy!', skin: '#f2c9a0', hair: '#6b3e26', style: 'long', shirt: '#6cc070', pants: '#e2574c', hurt: 'armL',
      steps: [{ tool: 'lens', zone: 'armL', done: 'Little red bumps. A rash from a plant.' }, { tool: 'cream', zone: 'armL', done: 'Soothing cream. Don\'t scratch!' }],
      fact: { t: 'Skin', w: 'Nerves', x: 'Tiny nerves in your skin tell your brain about touch, heat and itch.' } },
    { id: 'dan', name: 'Dan', tag: '🩸 Cut knee', says: 'I tripped on the stairs and cut my knee.', skin: '#a8714a', hair: '#1d1d1d', style: 'curly', shirt: '#e2574c', pants: '#3f6fd0', hurt: 'kneeL',
      steps: [{ tool: 'lens', zone: 'kneeL', done: 'A small cut with a bit of grit.' }, { tool: 'soap', zone: 'kneeL', done: 'Squeaky clean!' }, { tool: 'bandage', zone: 'kneeL', done: 'Bandage on. Tough knee!' }],
      fact: { t: 'Blood', w: 'Platelets', x: 'Platelets rush to a cut and stick together to stop the bleeding.' } },
    { id: 'tess', name: 'Tess', tag: '🤢 Yucky tummy', says: 'I feel hot and my tummy is gurgly.', skin: '#d9a273', hair: '#3b2a1a', style: 'pony', shirt: '#a88be8', pants: '#3a8f8f', hurt: 'fever',
      steps: [{ tool: 'thermo', zone: 'mouth', reading: '37.9 °C', done: '37.9 °C. A small fever.' }, { tool: 'xray', zone: 'tummy', done: 'All clear inside. A tummy bug.' }, { tool: 'medicine', zone: 'mouth', done: 'Sip water and rest.' }],
      fact: { t: 'Stomach', w: 'Acid', x: 'Your stomach makes acid strong enough to break down food and wipe out many germs.' } },
    { id: 'eli', name: 'Eli', tag: '🤧 Sneezy', says: 'Achoo! My nose is itchy and my chest is tight.', skin: '#e0b088', hair: '#7a4a24', style: 'short', shirt: '#3fb6a8', pants: '#5a5f73', hurt: 'fever',
      steps: [{ tool: 'torch', zone: 'mouth', done: 'Red throat from the pollen.' }, { tool: 'steth', zone: 'chest', sound: 'lungs', done: 'A little wheeze.' }, { tool: 'medicine', zone: 'mouth', done: 'Allergy medicine helps!' }],
      fact: { t: 'Nose', w: 'Mucus', x: 'Mucus in your nose traps dust and pollen so it stays out of your lungs.' } },
    { id: 'bea', name: 'Bea', tag: '🧊 Bumped knee', says: 'I bumped my knee on the table. Ow!', skin: '#8d5a3b', hair: '#2a1a10', style: 'puffs', shirt: '#ffb3d1', pants: '#3f6fd0', hurt: 'kneeL',
      steps: [{ tool: 'lens', zone: 'kneeL', done: 'A big bump, but the skin is fine.' }, { tool: 'ice', zone: 'kneeL', done: 'Cold ice makes the bump shrink.' }, { tool: 'bandage', zone: 'kneeL', done: 'A cool wrap helps the bump.' }],
      fact: { t: 'Blood', w: 'Bruise', x: 'A bruise is blood that leaked under the skin. It changes colour as it heals.' } },
    { id: 'gus', name: 'Gus', tag: '👟 Sore foot', says: 'My foot hurts when I walk.', skin: '#f5d5b8', hair: '#e0a83a', style: 'short', shirt: '#6cc070', pants: '#3f6fd0', hurt: 'shinR',
      steps: [{ tool: 'lens', zone: 'shinR', done: 'A blister from new shoes.' }, { tool: 'bandage', zone: 'shinR', done: 'Soft bandage on. Comfy shoes tomorrow!' }],
      fact: { t: 'Feet', w: 'Arch', x: 'Each foot has 26 bones and an arch that works like a spring when you walk.' } },
    { id: 'yuki', name: 'Yuki', tag: '🌹 Thorn', says: 'I got pricked by a rose thorn!', skin: '#f2c9a0', hair: '#1d1d1d', style: 'long', shirt: '#ff7aa8', pants: '#3f6fd0', hurt: 'armR',
      steps: [{ tool: 'lens', zone: 'armR', done: 'There is the tiny thorn.' }, { tool: 'tweezers', zone: 'armR', done: 'Thorn out!' }, { tool: 'bandage', zone: 'armR', done: 'All better.' }],
      fact: { t: 'Skin', w: 'Dermis', x: 'Under the top skin is the dermis. It holds nerves, sweat glands and hair roots.' } },
    { id: 'pablo', name: 'Pablo', tag: '🌵 Prickly hand', says: 'Ouch! Something sharp is in my hand.', skin: '#c68a5c', hair: '#2a1a10', style: 'curly', shirt: '#f2b134', pants: '#e2574c', hurt: 'handR',
      steps: [{ tool: 'lens', zone: 'handR', done: 'A cactus spine!' }, { tool: 'tweezers', zone: 'handR', done: 'Out it comes.' }, { tool: 'soap', zone: 'handR', done: 'Washed clean.' }, { tool: 'bandage', zone: 'handR', done: 'Bandage on.' }],
      fact: { t: 'Hands', w: 'Fingerprints', x: 'Your fingerprints are unique. Nobody else has the same ones as you!' } },
    { id: 'lola', name: 'Lola', tag: '😴 Sleepy and hot', says: 'I feel tired and warm.', skin: '#e8b48a', hair: '#b8452a', style: 'curly', shirt: '#7cc6f2', pants: '#a88be8', hurt: 'fever',
      steps: [{ tool: 'thermo', zone: 'mouth', reading: '38.2 °C', done: '38.2 °C. A fever.' }, { tool: 'steth', zone: 'chest', sound: 'heart', done: 'Heart is racing a bit.' }, { tool: 'cuff', zone: 'armL', done: 'Blood pressure is fine.' }, { tool: 'medicine', zone: 'mouth', done: 'Rest and lots of water.' }],
      fact: { t: 'Heart', w: 'Pulse', x: 'When you have a fever your heart beats faster to help your body fight germs.' } },
    { id: 'sol', name: 'Sol', tag: '🛹 Sore elbow', says: 'I fell off my skateboard on my elbow.', skin: '#d9a273', hair: '#3b2a1a', style: 'short', shirt: '#ff8a3d', pants: '#5a5f73', hurt: 'armR',
      steps: [{ tool: 'xray', zone: 'armR', done: 'A small crack in the humerus.' }, { tool: 'cast', zone: 'armR', done: 'A cast to keep it still!' }],
      fact: { t: 'Arm', w: 'Humerus', x: 'The humerus is the long bone of your upper arm. The bump at your elbow is its end.' } },
    { id: 'hana', name: 'Hana', tag: '👅 Mouth sore', says: 'I have a sore spot in my mouth.', skin: '#f5d0b5', hair: '#1d120b', style: 'pony', shirt: '#9a7be0', pants: '#3a8f8f', hurt: 'fever',
      steps: [{ tool: 'torch', zone: 'mouth', done: 'A small mouth ulcer.' }, { tool: 'thermo', zone: 'mouth', reading: '37 °C', done: '37 °C. No fever.' }, { tool: 'medicine', zone: 'mouth', done: 'A little gel will help.' }],
      fact: { t: 'Mouth', w: 'Saliva', x: 'Your mouth makes about a litre of spit a day. It starts digesting food and keeps your mouth clean.' } },
    { id: 'cleo', name: 'Cleo', tag: '😬 Hard to swallow', says: 'My throat feels scratchy and big.', skin: '#e8b48a', hair: '#2a1a10', style: 'long', shirt: '#ff7aa8', pants: '#3f6fd0', hurt: 'fever',
      steps: [{ tool: 'torch', zone: 'mouth', done: 'Red, puffy tonsils at the back.' }, { tool: 'thermo', zone: 'mouth', reading: '37.6 °C', done: '37.6 °C. Almost normal.' }, { tool: 'medicine', zone: 'mouth', done: 'Warm honey drink and rest.' }],
      fact: { t: 'Throat', w: 'Uvula', x: 'The little dangly bit at the back of your throat is the uvula. It helps stop food going up your nose.' } },
    { id: 'dev', name: 'Dev', tag: '🦷 Wobbly tooth', says: 'My tooth is wobbly and it is bleeding a bit!', skin: '#c68a5c', hair: '#1d1d1d', style: 'short', shirt: '#f2b134', pants: '#3a8f8f', hurt: '',
      steps: [{ tool: 'torch', zone: 'mouth', done: 'A baby tooth, ready to fall out!' }, { tool: 'medicine', zone: 'mouth', done: 'A dab of gel. The tooth fairy is coming!' }],
      fact: { t: 'Teeth', w: 'Molars', x: 'Kids grow 20 baby teeth. Grown-ups have 32, with big flat molars at the back for chewing.' } },
    { id: 'fern', name: 'Fern', tag: '👃 Stuffy and snuffly', says: 'I can\'t smell and my chest rattles.', skin: '#f5d0b5', hair: '#a8452a', style: 'pony', shirt: '#6cc070', pants: '#a88be8', hurt: 'fever',
      steps: [{ tool: 'torch', zone: 'mouth', done: 'Lots of mucus at the back of the throat.' }, { tool: 'steth', zone: 'chest', sound: 'lungs', done: 'A little rattle.' }],
      fact: { t: 'Nose', w: 'Sinuses', x: 'Behind your cheeks are air-filled spaces called sinuses. They fill with mucus when you have a cold.' } },
    { id: 'mo', name: 'Mo', tag: '🍦 Sore after party', says: 'My throat hurts after yelling at the party!', skin: '#a8714a', hair: '#1d1d1d', style: 'curly', shirt: '#e2574c', pants: '#5a5f73', hurt: 'fever',
      steps: [{ tool: 'torch', zone: 'mouth', done: 'Tired, scratchy voice box. Time for quiet.' }, { tool: 'medicine', zone: 'mouth', done: 'A warm drink will soothe it.' }],
      fact: { t: 'Voice', w: 'Vocal cords', x: 'Your voice is made by two stretchy bands in your throat called vocal cords. They buzz when you talk.' } },
    { id: 'remy', name: 'Remy', tag: '🤹 Clumsy lately', says: 'I keep tripping over my feet!', skin: '#f5d5b8', hair: '#7a4a24', style: 'short', shirt: '#3fb6a8', pants: '#3f6fd0', hurt: '',
      steps: [{ tool: 'hammer', zone: 'kneeL', done: 'Boing! Reflexes work well.' }, { tool: 'steth', zone: 'chest', sound: 'heart', done: 'Strong heart. Maybe just big feet!' }],
      fact: { t: 'Nerves', w: 'Reflex', x: 'A reflex is a super-fast reaction. The message goes to your spinal cord and back, before your brain even thinks.' } },
    { id: 'stan', name: 'Stan', tag: '⚽ Sports check', says: 'I need a check-up for soccer team!', skin: '#d9a273', hair: '#3b2a1a', style: 'short', shirt: '#4fa3e0', pants: '#e2574c', hurt: '',
      steps: [{ tool: 'thermo', zone: 'mouth', reading: '36.9 °C', done: '36.9 °C. Great.' }, { tool: 'hammer', zone: 'kneeL', done: 'Boing! Quick legs for soccer.' }, { tool: 'cuff', zone: 'armL', done: 'Blood pressure is perfect.' }],
      fact: { t: 'Muscles', w: 'Quadriceps', x: 'The quadriceps on the front of your thigh are some of the strongest muscles. They kick the ball!' } },
    { id: 'uma', name: 'Uma', tag: '🥅 Knee after soccer', says: 'My knee clicks and aches after the game.', skin: '#8d5a3b', hair: '#2a1a10', style: 'puffs', shirt: '#ffc93c', pants: '#3a8f8f', hurt: 'kneeL',
      steps: [{ tool: 'xray', zone: 'kneeL', done: 'The bones are fine. Just a tired knee.' }, { tool: 'hammer', zone: 'kneeL', done: 'Boing! The knee works well.' }, { tool: 'ice', zone: 'kneeL', done: 'Ice to cool it down.' }],
      fact: { t: 'Knee', w: 'Kneecap', x: 'Your kneecap, the patella, is a small shield bone that protects your knee joint.' } },
    { id: 'hugo', name: 'Hugo', tag: '🏐 Hit by the ball', says: 'A ball hit my tummy really hard!', skin: '#f2c9a0', hair: '#e0a83a', style: 'short', shirt: '#9a7be0', pants: '#3f6fd0', hurt: 'tummy',
      steps: [{ tool: 'lens', zone: 'tummy', done: 'A red mark, no cut.' }, { tool: 'ice', zone: 'tummy', done: 'Ice helps the sore spot.' }],
      fact: { t: 'Muscles', w: 'Abdominals', x: 'The muscles in your tummy are called abs. They help protect your insides like a soft shield.' } },
    { id: 'faye', name: 'Faye', tag: '🧗 Sore shoulder', says: 'I hung on the climbing bars and my arm hurts.', skin: '#e8b48a', hair: '#6b3e26', style: 'long', shirt: '#ff8a3d', pants: '#5a5f73', hurt: 'armL',
      steps: [{ tool: 'xray', zone: 'armL', done: 'Bones are fine. Just a stretched muscle.' }, { tool: 'ice', zone: 'armL', done: 'Cold pack to calm it.' }, { tool: 'bandage', zone: 'armL', done: 'Snug wrap. Rest it for a few days.' }],
      fact: { t: 'Shoulder', w: 'Socket', x: 'Your shoulder is a ball-and-socket joint. It can spin your arm around in a circle!' } },
    { id: 'cal', name: 'Cal', tag: '🏉 Swollen shin', says: 'I got kicked in the shin at football.', skin: '#d9a273', hair: '#1d1d1d', style: 'curly', shirt: '#e2574c', pants: '#3f6fd0', hurt: 'shinR',
      steps: [{ tool: 'lens', zone: 'shinR', done: 'A big red lump, no break.' }, { tool: 'ice', zone: 'shinR', done: 'Ice shrinks the lump.' }, { tool: 'bandage', zone: 'shinR', done: 'A wrap and a rest.' }],
      fact: { t: 'Legs', w: 'Shin guard', x: 'Your shin has little padding. That is why shin guards matter in football!' } },
    { id: 'dot', name: 'Dot', tag: '🌀 Dizzy', says: 'The room spun when I stood up fast.', skin: '#f2c9a0', hair: '#b8452a', style: 'pony', shirt: '#7cc6f2', pants: '#a88be8', hurt: '',
      steps: [{ tool: 'cuff', zone: 'armL', done: 'A little low. Standing up too fast!' }, { tool: 'thermo', zone: 'mouth', reading: '37 °C', done: '37 °C. No fever.' }, { tool: 'medicine', zone: 'mouth', done: 'A drink of water and a snack.' }],
      fact: { t: 'Blood', w: 'Pressure', x: 'Blood pressure is how hard blood pushes on your artery walls. It changes when you stand up or run.' } },
    { id: 'vic', name: 'Vic', tag: '🏃 After the race', says: 'My heart is going boom boom after the race!', skin: '#c68a5c', hair: '#2a1a10', style: 'short', shirt: '#3fb6a8', pants: '#e2574c', hurt: '',
      steps: [{ tool: 'steth', zone: 'chest', sound: 'heart', done: 'Fast, strong thumps!' }, { tool: 'cuff', zone: 'armL', done: 'Pressure up a bit from running.' }, { tool: 'steth', zone: 'chest', sound: 'lungs', done: 'Slower now. Nice recovery.' }],
      fact: { t: 'Heart', w: 'Heart rate', x: 'When you run your heart beats faster to send more oxygen to your muscles.' } },
    { id: 'lena', name: 'Lena', tag: '🥱 Pale and tired', says: 'I feel tired and shaky.', skin: '#f5d5b8', hair: '#7a4a24', style: 'long', shirt: '#ffb3d1', pants: '#3f6fd0', hurt: '',
      steps: [{ tool: 'cuff', zone: 'armR', done: 'Pressure is a little low.' }, { tool: 'thermo', zone: 'mouth', reading: '36.5 °C', done: '36.5 °C. Normal.' }],
      fact: { t: 'Blood', w: 'Red cells', x: 'Red blood cells carry oxygen around your body. You make millions of new ones every second.' } },
    { id: 'cam', name: 'Cam', tag: '🦟 Mosquito bites', says: 'I have itchy bumps from mosquitoes!', skin: '#e0b088', hair: '#3b2a1a', style: 'short', shirt: '#6cc070', pants: '#5a5f73', hurt: 'armR',
      steps: [{ tool: 'lens', zone: 'armR', done: 'Three red bites.' }, { tool: 'cream', zone: 'armR', done: 'Cool cream. The itch fades!' }],
      fact: { t: 'Immune', w: 'Histamine', x: 'When a mosquito bites, your body releases histamine. It makes the bite swell and itch.' } },
    { id: 'dee', name: 'Dee', tag: '🌵 Dry skin', says: 'My arm is dry, red and itchy.', skin: '#f2c9a0', hair: '#1d120b', style: 'puffs', shirt: '#ffc93c', pants: '#3a8f8f', hurt: 'armL',
      steps: [{ tool: 'lens', zone: 'armL', done: 'Rough, dry patches.' }, { tool: 'cream', zone: 'armL', done: 'Moisturising cream soothes it.' }, { tool: 'bandage', zone: 'armL', done: 'A soft wrap keeps it from scratching.' }],
      fact: { t: 'Skin', w: 'Sweat glands', x: 'Skin has tiny sweat glands that cool you down. Dry skin needs extra moisture.' } },
    { id: 'ned', name: 'Ned', tag: '🌿 Nettle sting', says: 'I walked through stinging nettles!', skin: '#d9a273', hair: '#7a4a24', style: 'curly', shirt: '#4fa3e0', pants: '#e2574c', hurt: 'shinR',
      steps: [{ tool: 'lens', zone: 'shinR', done: 'Tiny white bumps from the nettles.' }, { tool: 'soap', zone: 'shinR', done: 'Washed the sting away.' }, { tool: 'cream', zone: 'shinR', done: 'Cream takes the sting out.' }],
      fact: { t: 'Plants', w: 'Nerves', x: 'Nettle hairs push a little chemical in your skin. Your nerves send the stinging message.' } },
  ];
  const ORGAN_OF = { mia: 'bones', leo: 'lungs', ana: 'skin', ben: 'stomach', zoe: 'heart', sam: 'blood', noah: 'lungs', lily: 'skin', max: 'bones', ella: 'lungs', ruby: 'bones', ivy: 'skin', kai: 'lungs', theo: 'stomach', nina: 'bones', rosa: 'heart', omar: 'stomach', pia: 'skin', jun: 'bones', mae: 'skin', dan: 'blood', tess: 'stomach', eli: 'lungs', bea: 'blood', gus: 'bones', yuki: 'skin', pablo: 'skin', lola: 'heart', sol: 'bones', hana: 'stomach', cleo: 'lungs', dev: 'stomach', fern: 'lungs', mo: 'lungs', remy: 'brain', stan: 'bones', uma: 'bones', hugo: 'stomach', faye: 'bones', cal: 'bones', dot: 'blood', vic: 'heart', lena: 'blood', cam: 'skin', dee: 'skin', ned: 'skin' };   // which 3D organ goes with each patient
  const BY_ID = Object.fromEntries(CASES.map(c => [c.id, c]));

  // ================= save =================
  function load() {
    let raw = {};
    try { raw = JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (e) { raw = {}; }
    const done = {};
    if (raw.done && typeof raw.done === 'object') for (const id of Object.keys(raw.done)) if (BY_ID[id] && raw.done[id] === true) done[id] = true;
    const organs = {};
    if (raw.organs && typeof raw.organs === 'object') for (const k of window.BODY3D.ORDER) if (raw.organs[k] === true) organs[k] = true;
    const ids = CASES.map(k => k.id), order = Array.isArray(raw.order) ? raw.order.filter(id => BY_ID[id]) : [];
    return { done, organs, muted: raw.muted === true, order: order.length ? [...order, ...ids.filter(id => !order.includes(id))] : ids };
  }
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { /* private mode: play on without saving */ } };
  let S = load();

  // ================= sound =================
  let ac = null;
  const au = () => ac || (ac = new (window.AudioContext || window.webkitAudioContext)());
  function tone(f, d, type = 'sine', v = 0.2, when = 0) {
    if (S.muted) return;
    try {
      const a = au(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.05);
    } catch (e) { /* no audio */ }
  }
  function noise(d, freq, v, when = 0) {
    if (S.muted) return;
    try {
      const a = au(), n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v;
      s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + when);
    } catch (e) { /* no audio */ }
  }
  const sfx = {
    pop: () => tone(620, 0.08, 'triangle', 0.15),
    boop: () => tone(220, 0.16, 'triangle', 0.15),
    chime: () => { tone(660, 0.15); tone(880, 0.2, 'sine', 0.18, 0.12); tone(1320, 0.3, 'sine', 0.15, 0.24); },
    cheer: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, i * 0.12)),
    heart1: () => { tone(70, 0.15, 'sine', 0.7); tone(58, 0.18, 'sine', 0.55, 0.22); },
    breath: () => noise(0.9, 600, 0.45),
    gulp: () => { tone(300, 0.08, 'sine', 0.3); tone(160, 0.14, 'sine', 0.3, 0.07); },
    heart: () => { for (let i = 0; i < 3; i++) { tone(70, 0.15, 'sine', 0.7, i * 0.75); tone(58, 0.18, 'sine', 0.55, i * 0.75 + 0.22); } },
    torch: () => { tone(900, 0.06, 'square', 0.08); tone(1200, 0.12, 'sine', 0.12, 0.07); },
    hammer: () => { tone(180, 0.07, 'square', 0.25); tone(340, 0.18, 'triangle', 0.2, 0.18); },
    ice: () => { noise(0.4, 3000, 0.25); tone(1500, 0.2, 'sine', 0.1, 0.1); },
    cuff: () => { noise(1.2, 400, 0.35); tone(70, 0.15, 'sine', 0.5, 1.2); tone(70, 0.15, 'sine', 0.5, 1.7); },
    cream: () => { noise(0.35, 900, 0.3); tone(760, 0.15, 'sine', 0.1, 0.1); },
    lungs: () => { noise(1.1, 700, 0.5); noise(1.1, 500, 0.4, 1.2); for (let i = 0; i < 8; i++) tone(1800 + Math.random() * 800, 0.02, 'square', 0.04, 0.2 + Math.random() * 2); },
  };

  // ================= drawing =================
  const limb = (pts, w, col) => `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const HAIR = {
    short: h => `<path d="M140 98 Q138 32 200 32 Q262 32 260 98 Q246 60 200 58 Q154 60 140 98Z" fill="${h}"/>`,
    pony: h => `<ellipse cx="266" cy="74" rx="18" ry="34" fill="${h}" transform="rotate(25 266 74)"/><path d="M140 100 Q136 30 200 30 Q264 30 260 100 Q250 56 200 56 Q150 56 140 100Z" fill="${h}"/><circle cx="252" cy="54" r="8" fill="#ffd23c"/>`,
    puffs: h => `<circle cx="146" cy="48" r="26" fill="${h}"/><circle cx="254" cy="48" r="26" fill="${h}"/><path d="M142 96 Q140 36 200 36 Q260 36 258 96 Q246 62 200 60 Q154 62 142 96Z" fill="${h}"/>`,
    long: h => `<path d="M140 100 Q136 30 200 30 Q264 30 260 100 L266 170 Q250 176 240 160 L244 104 Q232 62 200 60 Q168 62 156 104 L160 160 Q150 176 134 170Z" fill="${h}"/>`,
    curly: h => [[150, 66], [164, 46], [186, 36], [212, 36], [236, 46], [250, 66], [142, 90], [258, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="${h}"/>`).join(''),
  };
  const mouthPath = { sad: 'M182 132 Q200 120 218 132', ok: 'M184 128 Q200 136 216 128', happy: 'M178 122 Q200 146 222 122' };
  const bandageAt = ([x, y], rot = -20) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-27" y="-11" width="54" height="22" rx="10" fill="#f3c08a" stroke="#d9a066" stroke-width="2"/><rect x="-9" y="-8" width="18" height="16" rx="3" fill="#fbe0bd"/></g>`;
  const ouch = ([x, y]) => `<g stroke="#e2574c" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M${x - 24} ${y - 26} l-9 -10"/><path d="M${x} ${y - 34} v-13"/><path d="M${x + 24} ${y - 26} l9 -10"/></g>`;

  // The whole patient. f = what has happened in this visit (casts, bandages, mood…).
  function body(c, f = {}) {
    const sk = c.skin, sh = c.shirt, mood = f.mood || 'sad', fixed = mood === 'happy';
    let s = '';
    s += limb('180,312 178,395 176,462', 30, sk) + limb('220,312 222,395 224,462', 30, sk);
    s += `<ellipse cx="172" cy="474" rx="24" ry="13" fill="#3b4a6b"/><ellipse cx="228" cy="474" rx="24" ry="13" fill="#3b4a6b"/>`;
    if (c.hurt === 'kneeL') {   // scrape, dirt and soap foam
      const clean = f.clean || 0;
      if (!f.band || !f.band.kneeL) s += `<ellipse cx="178" cy="397" rx="13" ry="10" fill="#e2574c" opacity=".75"/>`;
      s += [[170, 390], [186, 392], [176, 404], [188, 402], [168, 400]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#7a5230" opacity="${(1 - clean).toFixed(2)}"/>`).join('');
      if (clean > 0 && clean < 1) s += [[166, 384], [190, 386], [178, 410], [196, 400], [160, 398]].slice(0, 1 + Math.floor(clean * 5)).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#bfe3f5" stroke-width="2"/>`).join('');
    }
    s += `<rect x="146" y="292" width="108" height="58" rx="16" fill="${c.pants}"/>`;
    s += limb('146,180 124,246 112,316', 26, sk) + limb('254,180 276,246 288,316', 26, sk);
    s += limb('146,180 136,214', 32, sh) + limb('254,180 264,214', 32, sh);
    s += `<circle cx="110" cy="328" r="16" fill="${sk}"/><circle cx="290" cy="328" r="16" fill="${sk}"/>`;
    if (f.cast && f.cast.shinR) s += limb('222,402 224,460', 36, '#fbfbfb') + `<circle cx="220" cy="420" r="3.5" fill="#e2574c"/><circle cx="226" cy="444" r="3.5" fill="#ffd23c"/><path d="M218 432 q4 -6 8 0" stroke="#3a8fd8" stroke-width="2.5" fill="none"/>`;
    if (f.cast && f.cast.armL) s += limb('125,248 112,318', 34, '#fbfbfb') + `<circle cx="118" cy="268" r="3.5" fill="#ff7aa8"/><circle cx="114" cy="292" r="3.5" fill="#4fa3e0"/><path d="M120 280 l4 6 l-6 2" stroke="#3fb67a" stroke-width="2.5" fill="none"/>`;
    s += `<path d="M148 168 Q200 150 252 168 L258 302 Q200 314 142 302 Z" fill="${sh}"/>`;
    s += `<rect x="186" y="140" width="28" height="30" fill="${sk}"/>`;
    if (c.hurt === 'tummy' && f.sleep && !(f.out && f.out.tummy)) s += `<ellipse cx="210" cy="264" rx="34" ry="24" fill="#ffd9de" stroke="#f0a6b0" stroke-width="3"/>`;
    if (c.hurt === 'tummy' && f.out && f.out.tummy && !(f.band && f.band.tummy)) s += `<ellipse cx="210" cy="264" rx="20" ry="12" fill="#ffd9de"/>`;
    s += `<circle cx="142" cy="102" r="13" fill="${sk}"/><circle cx="258" cy="102" r="13" fill="${sk}"/><circle cx="200" cy="96" r="58" fill="${sk}"/>`;
    s += HAIR[c.style](c.hair);
    // face
    if (f.sleep) s += `<path d="M170 100 q8 6 16 0 M214 100 q8 6 16 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/><text x="250" y="44" font-size="26" font-weight="700" fill="#6b7bd6">z z z</text>`;
    else s += `<circle cx="178" cy="98" r="7.5" fill="${INK}"/><circle cx="222" cy="98" r="7.5" fill="${INK}"/><circle cx="180" cy="95" r="2.5" fill="#fff"/><circle cx="224" cy="95" r="2.5" fill="#fff"/>`
      + (mood === 'sad' ? `<path d="M166 84 l18 -4 M234 84 l-18 -4" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` : '');
    const fever = c.hurt === 'fever' && !fixed && !f.medicine;
    s += `<circle cx="166" cy="118" r="10" fill="#ff8a8a" opacity="${fever ? 0.7 : 0.35}"/><circle cx="234" cy="118" r="10" fill="#ff8a8a" opacity="${fever ? 0.7 : 0.35}"/>`;
    if (fever) s += `<path d="M244 60 q8 12 0 18 q-8 -6 0 -18Z" fill="#7cc6f2"/>`;
    s += `<path d="${mouthPath[f.sleep ? 'ok' : mood]}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    // things the doctor did
    if (c.hurt === 'handR' && !(f.out && f.out.handR)) s += `<path d="M286 324 l9 8" stroke="#7a4a1c" stroke-width="${f.found ? 4 : 1.5}" stroke-linecap="round"/>`;
    if (c.sting && !(f.out && f.out[c.sting])) { const [x, y] = Z[c.sting]; s += `<circle cx="${x}" cy="${y}" r="11" fill="#ff8a8a" opacity=".55"/><path d="M${x - 3} ${y - 3} l6 6" stroke="#222" stroke-width="${f.found ? 3.5 : 1.2}" stroke-linecap="round"/>`; }
    if (f.band) for (const z of Object.keys(f.band)) s += bandageAt(Z[z], z === 'tummy' ? 0 : -20);
    if (f.therm) s += `<g transform="translate(210 126) rotate(-20)"><rect x="0" y="-4" width="62" height="8" rx="4" fill="#fff" stroke="#9aa8bb" stroke-width="2"/><circle cx="62" cy="0" r="7" fill="#e2574c"/></g>`;
    if (f.fx) { const [x, y] = Z[f.fx.zone], t = f.fx.tool; s += ({
      torch: `<path d="M${x + 70} ${y - 12} L${x} ${y} L${x + 70} ${y + 18}Z" fill="#ffe27a" opacity=".55"><animate attributeName="opacity" values=".2;.7;.2" dur=".6s" repeatCount="indefinite"/></path><rect x="${x + 66}" y="${y - 12}" width="40" height="22" rx="8" fill="#8896ad"/>`,
      hammer: `<g transform="translate(${x + 10} ${y - 40})"><g><animateTransform attributeName="transform" type="rotate" values="0;-40;10;0" dur=".5s" repeatCount="2"/><rect x="0" y="0" width="8" height="46" rx="4" fill="#c0773a"/><rect x="-12" y="-8" width="32" height="16" rx="8" fill="#ff8f8f"/></g></g><text x="${x + 30}" y="${y + 30}" font-size="26" font-weight="700" fill="#e2574c">boing!</text>`,
      ice: `<g transform="translate(${x - 22} ${y - 22})"><rect width="44" height="44" rx="10" fill="#bfe6ff" stroke="#5fa3e8" stroke-width="3"><animate attributeName="opacity" values="1;.8;1" dur=".8s" repeatCount="indefinite"/></rect><text x="8" y="31" font-size="26">❄️</text></g>`,
      cuff: `<rect x="${x - 26}" y="${y - 20}" width="52" height="40" rx="10" fill="#5fa3e8" stroke="${INK}" stroke-width="3"><animate attributeName="height" values="40;30;40" dur=".9s" repeatCount="indefinite"/></rect><text x="${x + 34}" y="${y + 6}" font-size="22" font-weight="700" fill="#e2574c">120/80</text>`,
      cream: `<ellipse cx="${x}" cy="${y}" rx="22" ry="15" fill="#fff" opacity=".9"><animate attributeName="rx" values="4;22" dur=".6s" fill="freeze"/></ellipse><text x="${x - 10}" y="${y + 8}" font-size="22">✨</text>`,
    })[t] || ''; }
    if (f.spoon) s += `<g transform="translate(212 128) rotate(-15)"><rect x="18" y="-3" width="50" height="6" rx="3" fill="#c7cfdb"/><ellipse cx="12" cy="0" rx="14" ry="8" fill="#ff8f8f" stroke="#c7cfdb" stroke-width="3"/></g>`;
    if (f.steth) s += `<circle cx="200" cy="205" r="12" fill="#9ad0f5" stroke="${INK}" stroke-width="3"/><path d="M200 193 Q190 150 175 140" stroke="${INK}" stroke-width="3.5" fill="none"/><text x="226" y="200" font-size="22" font-weight="700" fill="#e2574c">${f.steth === 'heart' ? '♥ thump' : '〰 crackle'}</text>`;
    if (c.hurt && !fixed && !f.sleep && Z[c.hurt] && !(f.cast && f.cast[c.hurt])) s += ouch(Z[c.hurt]);
    if (fixed) s += `<text x="300" y="70" font-size="34">✨</text><text x="70" y="150" font-size="28">✨</text>`;
    return s;
  }
  const avatar = (c, mood = 'sad', cls = '') => `<svg viewBox="128 18 144 150" class="${cls}" aria-hidden="true">${body(c, { mood })}</svg>`;

  // What the X-ray shows: bones, plus the problem for this patient.
  function skeleton(c) {
    const W = 'stroke="#eaf6ff" stroke-linecap="round" fill="none"';
    let s = `<rect width="400" height="520" fill="#0d2b45"/>`;
    s += `<ellipse cx="200" cy="90" rx="46" ry="52" ${W} stroke-width="6"/><ellipse cx="182" cy="96" rx="10" ry="12" fill="#eaf6ff" opacity=".35"/><ellipse cx="218" cy="96" rx="10" ry="12" fill="#eaf6ff" opacity=".35"/><path d="M178 132 Q200 146 222 132" ${W} stroke-width="5"/>`;
    for (let y = 150; y < 300; y += 14) s += `<rect x="194" y="${y}" width="12" height="10" rx="3" fill="#eaf6ff"/>`;
    for (let i = 0; i < 5; i++) { const y = 182 + i * 17; s += `<path d="M196 ${y} Q166 ${y - 6} 160 ${y + 16}" ${W} stroke-width="5"/><path d="M204 ${y} Q234 ${y - 6} 240 ${y + 16}" ${W} stroke-width="5"/>`; }
    s += `<path d="M158 300 Q200 344 242 300 Q232 332 200 336 Q168 332 158 300Z" fill="#eaf6ff" opacity=".85"/>`;
    s += `<path d="M146 180 L125 246 M254 180 L275 246" ${W} stroke-width="9"/><path d="M128 250 L117 316 M122 250 L106 314 M272 250 L283 316 M278 250 L294 314" ${W} stroke-width="6"/>`;
    s += `<path d="M182 322 L178 392 M218 322 L222 392" ${W} stroke-width="11"/><path d="M180 400 L178 462 M172 402 L170 460 M220 400 L222 462 M228 402 L230 460" ${W} stroke-width="6"/>`;
    s += [110, 290].map(x => `<circle cx="${x}" cy="328" r="10" ${W} stroke-width="4"/>`).join('') + [178, 222].map(x => `<circle cx="${x}" cy="396" r="9" fill="#eaf6ff"/>`).join('');
    if (c.id === 'max') s += `<polyline points="216,424 227,429 217,434 228,439" stroke="#ff6b6b" stroke-width="4.5" fill="none" stroke-linejoin="round"/>`;
    if (c.id === 'mia') s += `<polyline points="113,276 123,281 114,286 124,291" stroke="#ff6b6b" stroke-width="4.5" fill="none" stroke-linejoin="round"/>`;
    if (c.id === 'ben') s += `<ellipse cx="210" cy="264" rx="34" ry="24" fill="#ff9fb0" opacity=".35"/><circle cx="212" cy="262" r="12" fill="#ffd23c" stroke="#fff" stroke-width="3"/>`;
    return s;
  }

  // ================= one visit =================
  const R = { c: null, i: 0, tool: null, wrong: 0, idle: 0, hint: false, ptr: null, down: false, dwell: 0, scrub: 0, last: null, pull: null, f: {}, busy: false };
  const step = () => (R.c ? R.c.steps[R.i] : null);
  const pt = $('#pt');

  function say(t) { $('#bubble').textContent = t; }

  function startCase(id) {
    const c = BY_ID[id];
    Object.assign(R, { c, i: 0, tool: null, wrong: 0, idle: 0, hint: false, ptr: null, down: false, dwell: 0, scrub: 0, last: null, pull: null, f: { mood: 'sad' }, busy: false });
    pt.classList.remove('hop');
    show('room'); say(c.says); render(); renderTray(); renderSteps();
  }

  function setupPull() {
    const st = step();
    R.pull = st && kind(st.tool) === 'pull' ? { a: Z[st.zone].slice(), b: PULL_TO[st.zone], pos: Z[st.zone].slice(), drag: false, item: R.c.hurt === 'tummy' ? 'marble' : R.c.sting ? 'stinger' : 'splinter' } : null;
  }

  function pickTool(t) {
    if (R.busy || !step()) return;
    const st = step(); R.idle = 0;
    if (t === st.tool) {
      R.tool = t; sfx.pop();
      say(TIP[t] || TIP[kind(t)]);
      setupPull();
    } else {
      R.wrong++; sfx.boop();
      say(`The ${TOOLS[t]} won't help right now. Try another tool!`);
      if (R.wrong >= 2) R.hint = true;
    }
    renderTray(); overlay();
  }

  function complete() {
    const st = step(), f = R.f;
    if (!st || R.busy) return;
    if (st.tool === 'xray') f.xray = true;
    if (st.tool === 'lens') f.found = true;
    if (st.tool === 'thermo') { f.therm = true; later(() => { f.therm = false; if (R.c) render(); }, 2500); }
    if (st.tool === 'steth') { f.steth = st.sound; sfx[st.sound](); later(() => { f.steth = false; if (R.c) render(); }, 2600); }
    if (st.tool === 'medicine') { f.medicine = true; f.spoon = true; later(() => { f.spoon = false; if (R.c) render(); }, 1800); }
    if (st.tool === 'mask') f.sleep = true;
    if (['torch', 'hammer', 'ice', 'cuff', 'cream'].includes(st.tool)) { f.fx = { tool: st.tool, zone: st.zone }; sfx[st.tool](); later(() => { f.fx = null; if (R.c) render(); }, st.tool === 'ice' ? 99999 : 2200); }
    if (st.tool === 'tweezers') (f.out = f.out || {})[st.zone] = true;
    if (st.tool === 'soap') f.clean = 1;
    if (st.tool === 'bandage') (f.band = f.band || {})[st.zone] = true;
    if (st.tool === 'cast') (f.cast = f.cast || {})[st.zone] = true;
    if (f.mood === 'sad') f.mood = 'ok';
    say(st.done); sfx.chime();
    Object.assign(R, { i: R.i + 1, tool: null, wrong: 0, idle: 0, hint: false, dwell: 0, scrub: 0, down: false, pull: null });
    render(); renderTray(); renderSteps();
    if (R.i >= R.c.steps.length) { R.busy = true; later(finish, 1400); }
  }

  function finish() {
    const c = R.c;
    Object.assign(R.f, { mood: 'happy', sleep: false });
    render(); pt.classList.add('hop'); sfx.cheer(); confetti();
    say(`Thank you, doctor! I feel all better!`);
    S.done[c.id] = true; save();
    later(() => showCard(c), 1600);
  }

  // ---- pointer, in picture coordinates ----
  function down(x, y) {
    R.ptr = [x, y]; R.down = true; R.last = [x, y]; R.idle = 0;
    const st = step();
    if (!st || R.busy) return;
    if (!R.tool) { say('Pick a tool from the tray first!'); return; }
    const k = kind(R.tool), [zx, zy] = Z[st.zone];
    if (k === 'tap') { if (dist(x, y, zx, zy) < 50) return complete(); say('Not there. Tap the glowing circle!'); }
    if (k === 'pull') { if (dist(x, y, ...R.pull.pos) < 46) R.pull.drag = true; else say('Grab it with the tweezers, gently!'); }
    overlay();
  }
  function move(x, y) {
    R.ptr = [x, y];
    const st = step();
    if (!st || R.busy || !R.tool) return;
    const k = kind(R.tool), [zx, zy] = Z[st.zone];
    if (k === 'pull' && R.pull.drag) {
      const { a, b } = R.pull, dx = b[0] - a[0], dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      const px = a[0] + dx * t, py = a[1] + dy * t;
      if (dist(x, y, px, py) > 30) { R.pull.drag = false; R.pull.pos = a.slice(); sfx.boop(); say('Oops! Gently, stay on the dotted line.'); }
      else { R.pull.pos = [px, py]; if (t > 0.95) return complete(); }
    }
    if (k === 'scrub' && R.down && R.last) {
      if (dist(x, y, zx, zy) < 60) {
        R.scrub += dist(x, y, ...R.last);
        R.f.clean = Math.min(1, R.scrub / SCRUB);
        if (R.scrub >= SCRUB) { R.last = null; return complete(); }
        render();
      }
      R.last = [x, y];
    }
    overlay();
  }
  function up() { R.down = false; R.last = null; if (R.pull) R.pull.drag = false; }

  // called every frame (and by the tests with a fake dt)
  function tick(dt) {
    const st = step();
    if (!R.c || R.busy || !st) return;
    R.idle += dt;
    if (R.idle > 8 && !R.hint) { R.hint = true; renderTray(); }
    if (R.tool && kind(R.tool) === 'scan' && R.ptr && dist(...R.ptr, ...Z[st.zone]) < 36) { R.dwell += dt; if (R.dwell > 0.6) complete(); }
    else R.dwell = 0;
  }

  // ---- render ----
  function render() {
    if (!R.c) return;
    pt.innerHTML = `<g id="pbody">${body(R.c, R.f)}</g><g id="ov"></g>`;
    overlay();
  }
  function overlay() {
    const ov = $('#ov'); if (!ov) return;
    const st = step(), t = R.tool;
    let s = '';
    if (st && t && kind(t) !== 'scan' && !(R.pull && R.pull.drag)) { const [x, y] = Z[st.zone]; s += `<circle class="ring" cx="${x}" cy="${y}" r="42"/>`; }
    if (R.pull) {
      const { a, b, pos, item } = R.pull;
      s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#3a8fd8" stroke-width="4" stroke-dasharray="4 10" stroke-linecap="round"/>`;
      s += `<ellipse cx="${b[0]}" cy="${b[1] + 8}" rx="30" ry="10" fill="#dfe6ef" stroke="#9aa8bb" stroke-width="3"/>`;
      s += item === 'marble' ? `<circle cx="${pos[0]}" cy="${pos[1]}" r="12" fill="#ffd23c" stroke="#e0a400" stroke-width="3"/><circle cx="${pos[0] - 4}" cy="${pos[1] - 4}" r="3" fill="#fff"/>`
        : `<path d="M${pos[0] - 6} ${pos[1] - 6} l12 12" stroke="${item === 'stinger' ? '#222' : '#7a4a1c'}" stroke-width="${item === 'stinger' ? 4 : 5}" stroke-linecap="round"/>`;
    }
    if (t && kind(t) === 'scan' && R.ptr) {
      const [x, y] = R.ptr, r = 62;
      const inside = t === 'xray' ? skeleton(R.c)
        : `<rect width="400" height="520" fill="#fffbe0" opacity=".45"/>` + (R.c.hurt === 'handR' ? `<path d="M280 318 l22 20" stroke="#7a4a1c" stroke-width="6" stroke-linecap="round"/>` : '')
        + (R.c.sting ? `<path d="M${Z[R.c.sting][0] - 9} ${Z[R.c.sting][1] - 9} l18 18" stroke="#222" stroke-width="5" stroke-linecap="round"/>` : '')
        + (R.c.id === 'noah' ? `<ellipse cx="200" cy="128" rx="22" ry="14" fill="#7a1f2a"/><circle cx="188" cy="132" r="6" fill="#e2574c"/><circle cx="212" cy="132" r="6" fill="#e2574c"/>` : '');
      s += `<defs><clipPath id="scan"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath></defs><g clip-path="url(#scan)">${inside}</g>`;
      s += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${t === 'xray' ? '#9ad0f5' : INK}" stroke-width="7"/>`;
      if (t === 'lens') s += `<path d="M${x + 44} ${y + 44} l34 34" stroke="#c0773a" stroke-width="14" stroke-linecap="round"/>`;
    } else if (t && R.ptr && !(R.pull && R.pull.drag)) {
      s += `<svg class="held" x="${R.ptr[0] - 10}" y="${R.ptr[1] - 52}" width="58" height="58" viewBox="0 0 48 48">${ICON[t]}</svg>`;
    }
    if (R.pull && R.pull.drag) s += `<svg class="held" x="${R.pull.pos[0] - 26}" y="${R.pull.pos[1] - 54}" width="52" height="52" viewBox="0 0 48 48">${ICON.tweezers}</svg>`;
    ov.innerHTML = s;
  }
  function renderTray() {
    const st = step();
    $('#tray').innerHTML = Object.keys(ICON).map(t => `<button class="tool${R.tool === t ? ' on' : ''}${R.hint && st && st.tool === t ? ' hint' : ''}" data-tool="${t}" aria-label="${TOOLS[t]}: ${DESC[t]}">${icon(t)}<span class="tip"><b>${TOOLS[t][0].toUpperCase() + TOOLS[t].slice(1)}</b>${DESC[t]}</span></button>`).join('');
  }
  function renderSteps() {
    $('#steps').innerHTML = R.c.steps.map((st, i) => i < R.i ? `<span class="st done">${icon(st.tool)}</span>` : `<span class="st${i === R.i ? ' now' : ''}">?</span>`).join('');
  }

  // ================= screens =================
  function show(id) { for (const s of ['title', 'waiting', 'room', 'explore']) $('#' + s).hidden = s !== id; if (id !== 'room') R.c = null; }
  function renderWaiting() {
    const n = CASES.filter(c => S.done[c.id]).length; $('#wr-count').textContent = `${n}/${CASES.length}`;
    $('#patients').innerHTML = (S.order || CASES.map(k => k.id)).map(id => BY_ID[id]).map(c => `<button class="pcard${S.done[c.id] ? ' done' : ''}" data-id="${c.id}">${avatar(c, S.done[c.id] ? 'happy' : 'sad')}<b>${c.name}</b><span>${c.tag}</span></button>`).join('');
  }
  function resetGame() {   // clears stickers and stars, shuffles the waiting room so the next round feels fresh
    S.done = {}; S.organs = {};
    const o = CASES.map(k => k.id);
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    S.order = o; save();
  }
  function waiting() { $('#card').hidden = true; show('waiting'); renderWaiting(); }
  function showCard(c) {
    const all = CASES.every(k => S.done[k.id]);
    $('#card-body').innerHTML = `<h2>All better! 🎉</h2>${avatar(c, 'happy', 'av')}<div class="sticker">⭐ ${c.name}'s sticker is in your Body Book</div>
      <div class="fact"><h3>Body fact: ${c.fact.t}</h3><span class="word">Big word: ${c.fact.w}</span><div>${c.fact.x}</div></div>
      ${all ? '<p><b>Every patient is better. You\'re a super doctor! 🩺</b></p>' : ''}<div class="card-btns"><button class="big blue" id="card-3d">🔬 See it in 3D</button><button class="big" id="card-ok">${all ? 'Play again' : 'Next patient'}</button></div>`;
    $('#card').dataset.organ = ORGAN_OF[c.id];
    $('#card').hidden = false;
  }
  function renderBook() {
    $('#book-list').innerHTML = CASES.map(c => S.done[c.id]
      ? `<div class="fact"><h3>${c.fact.t}</h3><span class="word">${c.fact.w}</span><div>${c.fact.x}</div></div>`
      : `<div class="fact locked"><h3>? ${c.fact.t}</h3><div>Help ${c.name} to learn this fact.</div></div>`).join('')
      + `<div class="fact"><h3>🔬 Body Explorer games</h3><div>${window.BODY3D.ORDER.map(k => `${window.BODY3D.ORG[k].emoji} ${S.organs[k] ? '⭐' : '☆'}`).join(' &nbsp;')}</div></div>`;
    $('#book').hidden = false;
  }
  function confetti() {
    if (QA) return;
    const box = $('#confetti'), cols = ['#e2574c', '#ffd23c', '#3fb67a', '#3a8fd8', '#ff7aa8'];
    for (let i = 0; i < 40; i++) { const e = document.createElement('i'); e.style.left = Math.random() * 100 + 'vw'; e.style.background = cols[i % 5]; e.style.animationDelay = Math.random() * 0.5 + 's'; box.appendChild(e); }
    setTimeout(() => (box.innerHTML = ''), 2600);
  }
  const muteUI = () => ($('#mute').textContent = S.muted ? '🔇' : '🔊');

  // ================= wiring =================
  const svgPt = e => { const p = pt.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(pt.getScreenCTM().inverse()); return [q.x, q.y]; };
  pt.addEventListener('pointerdown', e => { try { pt.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } down(...svgPt(e)); });
  pt.addEventListener('pointermove', e => move(...svgPt(e)));
  pt.addEventListener('pointerup', up);
  pt.addEventListener('pointercancel', up);
  $('#tray').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) pickTool(b.dataset.tool); });
  $('#patients').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) startCase(b.dataset.id); });
  $('#play').addEventListener('click', () => { au(); sfx.pop(); waiting(); });
  $('#back').addEventListener('click', waiting);
  $('#card').addEventListener('click', e => { if (e.target.id === 'card-ok') { if (CASES.every(k => S.done[k.id])) resetGame(); waiting(); } if (e.target.id === 'card-3d') { $('#card').hidden = true; window.BODY3D.open($('#card').dataset.organ); } });
  $('#explore-btn').addEventListener('click', () => window.BODY3D.open());
  $('#book-btn').addEventListener('click', renderBook);
  $('#reset-btn').addEventListener('click', () => ($('#reset').hidden = false));
  $('#reset-no').addEventListener('click', () => ($('#reset').hidden = true));
  $('#reset-yes').addEventListener('click', () => { resetGame(); $('#reset').hidden = true; sfx.chime(); renderWaiting(); });
  $('#book-close').addEventListener('click', () => ($('#book').hidden = true));
  $('#mute').addEventListener('click', () => { S.muted = !S.muted; save(); muteUI(); });
  $('#title-art').innerHTML = ['mia', 'leo', 'ana'].map(id => avatar(BY_ID[id], 'happy')).join('');
  muteUI();
  window.BODY3D.init({ S: () => S, save, sfx, show, waiting });
  let lastT = 0;
  (function frame(t) { const dt = Math.min(0.1, (t - lastT) / 1000 || 0); lastT = t; tick(dt); requestAnimationFrame(frame); })(0);

  // ================= screenshots (tools/qa.py --shots) =================
  const shot = (location.hash.match(/^#shot=([\w-]+)/) || [])[1];
  if (shot) {
    if (shot.startsWith('waiting')) { S.done = { mia: true, zoe: true }; waiting(); }
    if (shot.startsWith('xray')) { startCase('mia'); pickTool('xray'); move(150, 255); }
    if (shot === 'pull') { startCase('ana'); R.f.found = true; R.f.mood = 'ok'; R.i = 1; pickTool('tweezers'); down(...Z.handR); move(318, 292); render(); renderSteps(); say(TIP.pull); }
    if (shot === 'operation') { startCase('ben'); Object.assign(R.f, { sleep: true, mood: 'ok' }); R.i = 2; pickTool('tweezers'); down(...Z.tummy); move(262, 222); render(); renderSteps(); }
    if (shot === 'cast') { startCase('mia'); Object.assign(R.f, { cast: { armL: true }, mood: 'ok' }); R.i = 2; render(); renderSteps(); say(BY_ID.mia.steps[1].done); }
    if (shot.startsWith('card')) { S.done = { mia: true }; showCard(BY_ID.mia); }
    if (shot === 'icon') { show('none'); $('#mute').hidden = true; document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;inset:0;display:grid;place-items:center;background:#dff3ee">${avatar(BY_ID.mia, 'happy').replace('<svg', '<svg style="width:92vmin;height:92vmin"')}<div style="position:fixed;right:6vmin;bottom:6vmin;width:30vmin;height:30vmin;background:#fff;border-radius:8vmin;display:grid;place-items:center;box-shadow:0 1vmin 0 #0002">${icon('steth', 'style="width:22vmin"')}</div></div>`); }
    if (shot.startsWith('explore')) { const m = shot.match(/^explore-(\w+)$/); window.BODY3D.open(m && window.BODY3D.ORG[m[1]] ? m[1] : undefined); }
    if (shot.startsWith('game-')) { const id = shot.slice(5); window.BODY3D.open(id); window.BODY3D.startGame(id); for (let i = 0; i < 30; i++) window.BODY3D.update(0.03); }
    if (shot.startsWith('scan-')) { const c = BY_ID[shot.slice(5)]; startCase(c.id); pickTool(c.steps[0].tool); move(Z[c.steps[0].zone][0] + 18, Z[c.steps[0].zone][1] + 10); }
    if (shot === 'maxcast') { startCase('max'); Object.assign(R.f, { cast: { shinR: true }, mood: 'ok' }); R.i = 2; render(); renderSteps(); say(BY_ID.max.steps[1].done); }
    if (shot === 'tooltip') { startCase('mia'); say(BY_ID.mia.says); document.querySelectorAll('.tool')[2].classList.add('tipshow'); }
    if (shot === 'book') { S.done = { mia: true, leo: true, zoe: true }; waiting(); renderBook(); }
  }

  // test hooks for qa.js
  window.G = { resetGame, S: () => S, setS: v => (S = v), load, save, CASES, Z, PULL_TO, SCRUB, kind, R: () => R, startCase, pickTool, down, move, up, tick, waiting, renderBook, showCard, sfx, show, svgPt };
  if (QA) { const s = document.createElement('script'); s.src = 'qa.js'; document.body.appendChild(s); }
})();
