// Reef monsters: grumpy until she pops enough bubbles, then they join the reef.
// One SVG per monster; moods are classes on the <svg> (.grumpy .wobbly .smiley .happy) that swap the face groups.
// Parts in .xg show until the monster is happy; parts in .xh show only when it is happy.
window.FOES = (() => {
  const INK = '#3b2a4a', O = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const ring = (n, cx, cy, fn) => [...Array(n)].map((_, i) => fn(Math.PI * 2 * i / n - Math.PI / 2, i)).join('');
  const pt = (cx, cy, a, r) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  // the four faces: e = eye centres [x1, x2, y], m = mouth [x, y], c = cheeks [x1, x2, y]
  function faces([x1, x2, y], [mx, my], [c1, c2, cy]) {
    const pup = (x, yy, r) => `<circle cx="${x}" cy="${yy}" r="${r}" fill="#2a1840"/><circle cx="${x + r * .35}" cy="${yy - r * .4}" r="${r * .38}" fill="#fff"/>`;
    const swirl = x => `<path d="M${x} ${y} m0 0 a2 2 0 1 1 4 0 a5 5 0 1 1 -10 0 a8 8 0 1 1 16 0" fill="none" stroke="#2a1840" stroke-width="3.2" stroke-linecap="round"/>`;
    const cheeks = (rx, op) => `<ellipse cx="${c1}" cy="${cy}" rx="${rx}" ry="${rx * .6}" fill="#ff8fb8" opacity="${op}"/><ellipse cx="${c2}" cy="${cy}" rx="${rx}" ry="${rx * .6}" fill="#ff8fb8" opacity="${op}"/>`;
    return `<g class="fg">${pup(x1, y + 3, 5.5)}${pup(x2, y + 3, 5.5)}
        <path d="M${x1 - 12} ${y - 15} L${x1 + 9} ${y - 7} M${x2 + 12} ${y - 15} L${x2 - 9} ${y - 7}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
        <path d="M${mx - 11} ${my + 5} Q${mx} ${my - 6} ${mx + 11} ${my + 5}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="${mx}" cy="${my + 6}" rx="5" ry="3" fill="#ff8fa8" stroke="${INK}" stroke-width="2.5"/></g>
      <g class="fw"><g class="sw">${swirl(x1)}</g><g class="sw">${swirl(x2)}</g>
        <path d="M${mx - 14} ${my} Q${mx - 7} ${my - 7} ${mx} ${my} Q${mx + 7} ${my + 7} ${mx + 14} ${my}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/></g>
      <g class="fs">${pup(x1, y + 1, 6.5)}${pup(x2, y + 1, 6.5)}${cheeks(7, .7)}
        <path d="M${mx - 8} ${my} Q${mx} ${my + 7} ${mx + 8} ${my}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/></g>
      <g class="fh"><path d="M${x1 - 9} ${y + 4} Q${x1} ${y - 9} ${x1 + 9} ${y + 4} M${x2 - 9} ${y + 4} Q${x2} ${y - 9} ${x2 + 9} ${y + 4}" fill="none" stroke="#2a1840" stroke-width="5" stroke-linecap="round"/>
        ${cheeks(9, .85)}<path d="M${mx - 15} ${my - 3} Q${mx} ${my + 22} ${mx + 15} ${my - 3} Z" fill="#c2405f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M${mx - 7} ${my + 8} Q${mx} ${my + 3} ${mx + 7} ${my + 8} Q${mx} ${my + 13} ${mx - 7} ${my + 8} Z" fill="#ff8fa8"/></g>`;
  }
  const steam = (pts) => `<g class="steam">${pts.map(([x, y], i) => `<g style="--i:${i}"><circle cx="${x}" cy="${y}" r="7" fill="#fff" opacity=".85"/><circle cx="${x + 7}" cy="${y - 5}" r="5" fill="#fff" opacity=".85"/></g>`).join('')}</g>`;
  const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#7c8cff', '#f783ac', '#38d9a9'];

  // Sulky Sea Urchin: a purple spike ball with a pout. Happy: the spikes go soft and rainbow.
  const urchin = `<g class="fall">
      <ellipse cx="100" cy="182" rx="56" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xg">${ring(16, 100, 116, a => `<path d="M${pt(100, 116, a - .13, 46)} L${pt(100, 116, a, 84)} L${pt(100, 116, a + .13, 46)} Z" fill="#7a4fc0" ${O}/>`)}</g>
        <g class="xh">${ring(16, 100, 116, (a, i) => `<path d="M${pt(100, 116, a, 46)} L${pt(100, 116, a, 70)}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M${pt(100, 116, a, 46)} L${pt(100, 116, a, 70)}" stroke="#c9a8ff" stroke-width="4" stroke-linecap="round"/><circle cx="${pt(100, 116, a, 74).split(' ')[0]}" cy="${pt(100, 116, a, 74).split(' ')[1]}" r="8" fill="${RAINBOW[i % 8]}" stroke="${INK}" stroke-width="3.5"/>`)}</g>
        <ellipse cx="78" cy="168" rx="12" ry="7" fill="#9b6bd6" ${O}/><ellipse cx="122" cy="168" rx="12" ry="7" fill="#9b6bd6" ${O}/>
        <circle cx="100" cy="116" r="52" fill="url(#g-urchin)" ${O}/>
        <ellipse cx="80" cy="90" rx="16" ry="8" fill="#fff" opacity=".4" transform="rotate(-30 80 90)"/>
        <circle cx="128" cy="96" r="4" fill="#c9a8ff"/><circle cx="66" cy="132" r="5" fill="#c9a8ff"/><circle cx="136" cy="140" r="3.5" fill="#c9a8ff"/>
      </g>
      <circle cx="84" cy="112" r="12" fill="#fff" ${O} stroke-width="3.5"/><circle cx="116" cy="112" r="12" fill="#fff" ${O} stroke-width="3.5"/>
      ${faces([84, 116, 112], [100, 140], [70, 130, 132])}
      ${steam([[52, 52], [140, 46]])}
    </g>`;

  // Grumpy Crab King: a big red crab with a wobbly crown and crossed claws. Happy: claps and tips his crown.
  const CLAW = 'M0 0 C8 -24 46 -28 56 -8 L38 -3 L56 7 C46 26 8 24 0 0 Z';
  const claw = `<path d="${CLAW}" fill="url(#g-crab)" ${O}/><path d="M14 -6 Q24 -13 34 -10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>`;
  // crossed claws: the back one is shaded, the front one gets a light rim so the two never read as one blob
  const clawBack = `<path d="${CLAW}" fill="#ea5d4e" ${O}/>`, clawFront = `<path d="${CLAW}" fill="none" stroke="#ffe3dc" stroke-width="13" stroke-linejoin="round"/>${claw}`;
  const legs = [-1, 1].map(s => [0, 1, 2].map(i => { const x = 100 + s * (46 + i * 8), y = 138 + i * 10, d = `M${x} ${y} Q${x + s * 26} ${y - 6} ${x + s * 34} ${y + 22}`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>`; }).join('')).join('');
  const crab = `<g class="fall">
      <ellipse cx="100" cy="186" rx="72" ry="7" fill="#0003"/>
      <g class="fb">
        ${legs}
        <path d="M84 100 L78 66 M116 100 L122 66" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M84 100 L78 66 M116 100 L122 66" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>
        <g class="xh"><g class="clap l"><path d="M54 128 Q30 112 34 86" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M54 128 Q30 112 34 86" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/><g transform="translate(34 88) rotate(-80)">${claw}</g></g>
          <g class="clap r"><path d="M146 128 Q170 112 166 86" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M146 128 Q170 112 166 86" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/><g transform="translate(166 88) rotate(-100) scale(1 -1)">${claw}</g></g></g>
        <ellipse cx="100" cy="134" rx="64" ry="42" fill="url(#g-crab)" ${O}/>
        <path d="M58 150 Q100 172 142 150" fill="none" stroke="#ffb3a3" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="74" cy="116" rx="14" ry="7" fill="#fff" opacity=".35" transform="rotate(-20 74 116)"/>
        <g class="xg"><path d="M38 144 Q42 160 52 163 M162 144 Q158 160 148 163" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M38 144 Q42 160 52 163 M162 144 Q158 160 148 163" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>
          <g transform="translate(50 165) rotate(-10)">${clawBack}</g><g transform="translate(150 165) rotate(190) scale(1 -1)">${clawFront}</g></g>
      </g>
      <circle cx="78" cy="60" r="15" fill="#fff" ${O} stroke-width="4"/><circle cx="122" cy="60" r="15" fill="#fff" ${O} stroke-width="4"/>
      ${faces([78, 122, 60], [100, 126], [72, 128, 128])}
      <g class="crown"><path d="M80 100 L75 74 L89 86 L100 66 L111 86 L125 74 L120 100 Z" fill="#ffd43b" ${O} stroke-width="4"/>
        <circle cx="100" cy="90" r="4.5" fill="#ff6b8b" stroke="${INK}" stroke-width="2.5"/><circle cx="75" cy="73" r="3.5" fill="#fff3a8" stroke="${INK}" stroke-width="2"/><circle cx="125" cy="73" r="3.5" fill="#fff3a8" stroke="${INK}" stroke-width="2"/><circle cx="100" cy="65" r="3.5" fill="#fff3a8" stroke="${INK}" stroke-width="2"/></g>
      ${steam([[46, 46], [148, 40]])}
    </g>`;


  const two = (d, w, c) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w - 9}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eyes = (x1, x2, y, r = 13) => `<circle cx="${x1}" cy="${y}" r="${r}" fill="#fff" ${O} stroke-width="4"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#fff" ${O} stroke-width="4"/>`;
  const shine = (x, y, rx, ry, a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".4" transform="rotate(${a} ${x} ${y})"/>`;

  // Moody Moray: a green eel peeking from a rock, frowning. Happy: wiggles out (tail and all) and grins.
  const moray = `<g class="fall">
      <ellipse cx="100" cy="186" rx="76" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xh tail">${two('M150 170 C176 166 166 140 184 130 C196 124 198 112 190 102', 26, '#6fd49a')}<path d="M186 108 L202 90 L178 96 Z" fill="#ffd43b" ${O} stroke-width="4"/></g>
        <path d="M22 186 C18 150 42 124 74 122 C90 104 122 104 134 120 C166 118 186 148 180 186 Z" fill="url(#g-rock)" ${O}/>
        <path d="M60 128 Q70 116 82 124 M128 122 Q142 114 152 126" fill="none" stroke="#5fbf6f" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="48" cy="164" rx="9" ry="5" fill="#fff" opacity=".25"/><ellipse cx="156" cy="170" rx="7" ry="4" fill="#fff" opacity=".2"/>
        <ellipse cx="100" cy="160" rx="31" ry="17" fill="#3b2a4a"/>
        <g class="xg">${two('M100 164 C100 144 98 132 100 112', 40, '#6fd49a')}</g>
        <g class="xh">${two('M100 164 C78 150 124 134 100 112', 40, '#6fd49a')}</g>
        <path d="M72 46 Q78 24 90 36 Q98 18 108 34 Q118 20 124 40 Q134 32 134 52" fill="#ffd43b" ${O} stroke-width="4"/>
        <path d="M56 84 C56 50 78 34 100 34 C122 34 144 50 144 84 C144 110 124 124 100 124 C76 124 56 110 56 84 Z" fill="url(#g-moray)" ${O}/>
        ${shine(76, 52, 13, 7, -30)}
        <circle cx="130" cy="96" r="4.5" fill="#3fa96e"/><circle cx="70" cy="100" r="4" fill="#3fa96e"/><circle cx="136" cy="74" r="3" fill="#3fa96e"/>
      </g>
      ${eyes(82, 118, 72)}
      ${faces([82, 118, 72], [100, 98], [66, 134, 96])}
      ${steam([[40, 56], [160, 50]])}
    </g>`;

  // Storm Squid: a grey-blue squid with a tiny rain cloud overhead. Happy: the cloud turns into a rainbow.
  const tent = [64, 82, 96, 104, 118, 136].map((x, i) => { const s = i < 3 ? -1 : 1, o = [26, 14, 4, 4, 14, 26][i]; return two(`M${x} 118 Q${x + s * o * .5} 150 ${x + s * o} 168 q${s * 6} 12 ${s * 16} 4`, 14, '#a9b9dd'); }).join('');
  const squid = `<g class="fall">
      <ellipse cx="100" cy="186" rx="62" ry="7" fill="#0003"/>
      <g class="fb">
        ${tent}
        <path d="M64 52 C40 30 18 40 26 62 C32 80 48 88 56 86 Z M136 52 C160 30 182 40 174 62 C168 80 152 88 144 86 Z" fill="url(#g-squid)" ${O} stroke-width="4"/>
        <path d="M100 22 C128 22 150 56 150 96 C150 122 128 134 100 134 C72 134 50 122 50 96 C50 56 72 22 100 22 Z" fill="url(#g-squid)" ${O}/>
        ${shine(80, 52, 12, 7, -30)}
        <circle cx="104" cy="42" r="4" fill="#dbe5fa"/><circle cx="118" cy="54" r="3" fill="#dbe5fa"/><circle cx="94" cy="56" r="2.5" fill="#dbe5fa"/>
      </g>
      ${eyes(80, 120, 96)}
      ${faces([80, 120, 96], [100, 118], [64, 136, 114])}
      <g class="xg storm"><g class="drops">${[134, 146, 158].map((x, i) => `<path class="drop" style="--i:${i}" d="M${x} 32 q-4 7 0 9 q4 -2 0 -9 Z" fill="#7fc8ff" stroke="${INK}" stroke-width="2"/>`).join('')}</g>
        <path d="M128 28 C118 28 118 14 128 14 C128 4 142 0 148 8 C152 0 168 2 168 14 C178 14 178 28 168 28 Z" fill="#8a93b8" ${O} stroke-width="4"/>
        <path d="M138 16 L146 19 M158 16 L150 19" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>
      <g class="xh">${['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7'].map((c, i) => `<path d="M${120 + i * 5} 34 A${30 - i * 5} ${30 - i * 5} 0 0 1 ${180 - i * 5} 34" fill="none" stroke="${c}" stroke-width="5.5"/>`).join('')}
        <path d="M112 36 a7 7 0 0 1 12 -4 a6 6 0 0 1 8 6 Z M168 36 a7 7 0 0 1 12 -4 a6 6 0 0 1 8 6 Z" fill="#fff" ${O} stroke-width="3"/></g>
    </g>`;

  // Cranky Clam: a giant clam that snaps shut. Happy: opens to show a shiny pearl.
  const ridges = (y0, y1) => [-48, -24, 0, 24, 48].map(dx => `<path d="M${100 + dx * .4} ${y0} Q${100 + dx * 1.1} ${(y0 + y1) / 2} ${100 + dx * 1.3} ${y1}" fill="none" stroke="${INK}" stroke-width="3" opacity=".22" stroke-linecap="round"/>`).join('');
  const clam = `<g class="fall">
      <ellipse cx="100" cy="188" rx="78" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xh"><path d="M34 102 C26 46 66 14 100 14 C134 14 174 46 166 102 Z" fill="url(#g-clam)" ${O}/>
          <path d="M48 100 C44 58 72 32 100 32 C128 32 156 58 152 100 Z" fill="#ffd6e4"/>${ridges(30, 98)}
          <ellipse cx="100" cy="104" rx="66" ry="12" fill="#ff9fbf" ${O} stroke-width="4"/>
          <circle cx="100" cy="90" r="17" fill="url(#g-pearl)" ${O} stroke-width="4"/><circle cx="94" cy="84" r="5" fill="#fff"/>
          <path class="glint" d="M124 66 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 Z" fill="#fff8c4" stroke="${INK}" stroke-width="2"/></g>
        <path d="M24 104 C24 160 60 184 100 184 C140 184 176 160 176 104 Z" fill="url(#g-clam)" ${O}/>
        ${ridges(108, 178)}
        ${shine(52, 124, 11, 6, -40)}
        <g class="xg lid"><path d="M24 106 C22 66 60 44 100 44 C140 44 178 66 176 106 Z" fill="url(#g-clam)" ${O}/>${ridges(50, 102)}
          <path d="M30 104 ${[...Array(14)].map((_, i) => `Q${36 + i * 10} ${i % 2 ? 110 : 98} ${40 + i * 10} 104`).join(' ')}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
          ${shine(66, 66, 14, 6, -20)}</g>
      </g>
      ${eyes(78, 122, 132)}
      ${faces([78, 122, 132], [100, 156], [58, 142, 152])}
      ${steam([[30, 66], [168, 60]])}
    </g>`;

  // Rumbly Sea Dragon: a leafy sea dragon huffing bubbles from her snout. Happy: does a twirly dance.
  const leaf = (x, y, a, s = 1) => `<path d="M0 0 C6 -16 26 -18 32 -4 C24 -6 20 2 30 8 C16 16 4 12 0 0 Z" transform="translate(${x} ${y}) rotate(${a}) scale(${s})" fill="#8fdc6a" ${O} stroke-width="${(3.5 / s).toFixed(1)}"/>`;
  const dragon = `<g class="fall"><g transform="translate(-15 -26) scale(1.14)">
      <ellipse cx="102" cy="188" rx="56" ry="7" fill="#0003"/>
      <g class="fb">
        ${leaf(72, 104, 196, .9)}${leaf(130, 58, -20)}${leaf(134, 106, 10)}${leaf(132, 132, 40, .9)}${leaf(120, 172, 20, .8)}${leaf(70, 128, 160, .8)}
        ${two('M116 146 C142 160 140 186 116 186 C98 186 98 166 112 166', 26, '#ffc34d')}
        <path d="M128 92 l12 -4 l-4 11 l12 -2 l-6 11 l12 1 l-9 9 l11 4 l-11 6" fill="#ff9f43" ${O} stroke-width="3.5" stroke-linejoin="round"/>
        <ellipse cx="104" cy="124" rx="33" ry="35" fill="url(#g-dragon)" ${O}/>
        <path d="M84 110 Q104 116 124 110 M82 126 Q104 132 126 126 M86 142 Q104 148 122 142" fill="none" stroke="#fff3a8" stroke-width="4" stroke-linecap="round"/>
        ${leaf(90, 28, -112)}${leaf(110, 26, -68)}
        ${two('M68 72 L48 68', 18, '#ffc34d')}<ellipse cx="45" cy="67" rx="6" ry="9" fill="#ffb347" ${O} stroke-width="4"/>
        <circle cx="100" cy="62" r="38" fill="url(#g-dragon)" ${O}/>
        ${shine(82, 40, 12, 6, -30)}
        <path d="M72 40 L50 -2 L86 26 Z M124 34 L142 -6 L134 40 Z" fill="#ff9f43" ${O} stroke-width="3.5" stroke-linejoin="round"/>
      </g>
      ${eyes(86, 118, 58, 12)}
      ${faces([86, 118, 58], [102, 82], [72, 132, 78])}
      ${steam([[36, 50], [26, 34]])}
      <g class="xh notes">${[[30, 44], [166, 30], [160, 92]].map(([x, y], i) => `<g style="--i:${i}"><path d="M${x} ${y} v-16 l10 -3 v14" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="${x - 3}" cy="${y}" rx="5" ry="4" fill="#ff7aa8" stroke="${INK}" stroke-width="2.5"/><ellipse cx="${x + 7}" cy="${y - 3}" rx="5" ry="4" fill="#ff7aa8" stroke="${INK}" stroke-width="2.5"/></g>`).join('')}</g>
    </g></g>`;


  // ---- word reef monsters (slice 5) ----
  // Bossy Lobster: an orange-red lobster in a little captain's cap, claws on hips. Happy: waves both claws high.
  const lclaw = `<path d="${CLAW}" fill="url(#g-lobster)" ${O}/><path d="M14 -6 Q24 -13 34 -10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>`;
  const llegs = [-1, 1].map(s => [0, 1, 2].map(i => two(`M${100 + s * 34} ${126 + i * 12} q${s * 18} 2 ${s * 24} ${14 + i * 2}`, 11, '#ff9f80')).join('')).join('');
  const lobster = `<g class="fall">
      <ellipse cx="100" cy="190" rx="60" ry="7" fill="#0003"/>
      <g class="fb">
        ${two('M88 66 C80 40 60 22 40 12', 9, '#ff9f80')}${two('M112 66 C120 40 140 22 160 12', 9, '#ff9f80')}
        ${llegs}
        <path d="M70 172 Q100 198 130 172 L118 158 H82 Z" fill="url(#g-lobster)" ${O} stroke-width="4.5"/>
        <path d="M100 160 V186 M86 162 L80 180 M114 162 L120 180" stroke="${INK}" stroke-width="3" opacity=".35" stroke-linecap="round"/>
        <g class="xg">${two('M64 116 Q38 120 36 144', 13, '#ff9f80')}${two('M136 116 Q162 120 164 144', 13, '#ff9f80')}
          <g transform="translate(36 146) rotate(112)">${lclaw}</g><g transform="translate(164 146) rotate(68) scale(1 -1)">${lclaw}</g></g>
        <g class="xh"><g class="clap l">${two('M64 104 Q38 96 36 66', 13, '#ff9f80')}<g transform="translate(36 66) rotate(-104)">${lclaw}</g></g>
          <g class="clap r">${two('M136 104 Q162 96 164 66', 13, '#ff9f80')}<g transform="translate(164 66) rotate(-76) scale(1 -1)">${lclaw}</g></g></g>
        <path d="M100 58 C132 58 144 84 144 112 C144 146 126 162 100 162 C74 162 56 146 56 112 C56 84 68 58 100 58 Z" fill="url(#g-lobster)" ${O}/>
        <path d="M66 136 Q100 148 134 136 M70 150 Q100 160 130 150" fill="none" stroke="${INK}" stroke-width="3" opacity=".28" stroke-linecap="round"/>
        ${shine(80, 80, 12, 6, -30)}
        <g class="capt"><path d="M72 64 C74 40 126 40 128 64 Z" fill="#fff" ${O} stroke-width="4"/><path d="M68 64 H134 Q136 72 128 72 H74 Q66 72 68 64 Z" fill="#4dabf7" ${O} stroke-width="4"/>
          <path d="M92 52 l8 -6 l8 6 l-8 6 Z" fill="#ffd43b" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></g>
      </g>
      ${eyes(84, 116, 94, 12)}
      ${faces([84, 116, 94], [100, 122], [70, 130, 114])}
      ${steam([[52, 60], [150, 54]])}
    </g>`;

  // Glum Anglerfish: a round dusky fish with a lantern on a stalk. Grumpy: the light is dim. Happy: it shines bright.
  const angler = `<g class="fall">
      <ellipse cx="100" cy="188" rx="64" ry="7" fill="#0003"/>
      <g class="fb">
        <path d="M150 112 L190 80 Q180 112 190 144 Z" fill="#6f6aa8" ${O} stroke-width="4.5"/>
        <path d="M70 66 L78 44 L90 60 L100 40 L110 60 L122 44 L130 66 Z" fill="#6f6aa8" ${O} stroke-width="4"/>
        <circle cx="100" cy="114" r="60" fill="url(#g-angler)" ${O}/>
        <path d="M40 124 Q24 132 30 150 Q44 146 50 134 Z M160 124 Q176 132 170 150 Q156 146 150 134 Z" fill="#8a84c4" ${O} stroke-width="4"/>
        ${shine(74, 80, 14, 7, -32)}
        <circle cx="128" cy="84" r="4" fill="#b3aee0"/><circle cx="140" cy="100" r="3" fill="#b3aee0"/><circle cx="62" cy="146" r="4" fill="#b3aee0"/>
        <path d="M100 56 C100 26 118 10 140 14" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M100 56 C100 26 118 10 140 14" fill="none" stroke="#8a84c4" stroke-width="3" stroke-linecap="round"/>
        <g class="xg"><circle cx="144" cy="18" r="10" fill="#c9c393" ${O} stroke-width="3.5"/><circle cx="141" cy="15" r="3" fill="#eee9c4"/></g>
        <g class="xh lure"><circle cx="144" cy="18" r="26" fill="#fff6a8" opacity=".45"/>
          ${ring(8, 144, 18, a => `<path d="M${pt(144, 18, a, 19)} L${pt(144, 18, a, 28)}" stroke="#ffe066" stroke-width="4" stroke-linecap="round"/>`)}
          <circle cx="144" cy="18" r="12" fill="#ffe066" ${O} stroke-width="3.5"/><circle cx="140" cy="14" r="4" fill="#fff"/></g>
      </g>
      ${eyes(78, 122, 104, 13)}
      ${faces([78, 122, 104], [100, 136], [62, 138, 126])}
      <g class="xg">${[90, 110].map(x => `<path d="M${x - 4} 150 L${x} 142 L${x + 4} 150 Z" fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`).join('')}</g>
      ${steam([[40, 60], [164, 60]])}
    </g>`;

  // Prickly Lionfish: a striped fish with stiff spines. Happy: the spines go soft into a rainbow fan.
  const lstripes = [70, 86, 102, 118, 134].map(x => { const h = 44 * Math.sqrt(1 - ((x - 100) / 58) ** 2) - 5; return `<path d="M${x} ${(112 - h).toFixed(1)} Q${x + 6} 112 ${x} ${(112 + h).toFixed(1)}" fill="none" stroke="#fff3ec" stroke-width="7" stroke-linecap="round"/>`; }).join('');
  const spineA = [...Array(9)].map((_, i) => Math.PI * (1.08 + i * .105));
  const lion = `<g class="fall">
      <ellipse cx="100" cy="186" rx="60" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xg">${spineA.map(a => two(`M${pt(100, 112, a, 40)} L${pt(100, 112, a, 84)}`, 14, '#fff3ec')).join('')}
          ${[2.3, 2.6, .55, .85].map(a => two(`M${pt(100, 112, a, 40)} L${pt(100, 112, a, 70)}`, 13, '#ff8a70')).join('')}</g>
        <g class="xh">${spineA.map((a, i) => `<path d="M${pt(100, 112, a - .06, 40)} Q${pt(100, 112, a - .16, 86)} ${pt(100, 112, a, 86)} Q${pt(100, 112, a + .16, 86)} ${pt(100, 112, a + .06, 40)} Z" fill="${RAINBOW[i % 8]}" ${O} stroke-width="3.5"/>`).join('')}
          ${[2.3, 2.6, .55, .85].map((a, i) => `<path d="M${pt(100, 112, a - .07, 40)} Q${pt(100, 112, a - .18, 74)} ${pt(100, 112, a, 74)} Q${pt(100, 112, a + .18, 74)} ${pt(100, 112, a + .07, 40)} Z" fill="${RAINBOW[(i + 3) % 8]}" ${O} stroke-width="3.5"/>`).join('')}</g>
        <path d="M152 112 L186 90 Q178 112 186 134 Z" fill="#ff9a7a" ${O} stroke-width="4.5"/>
        <ellipse cx="100" cy="112" rx="58" ry="44" fill="url(#g-lion)" ${O}/>
        ${lstripes}
        <ellipse cx="100" cy="112" rx="58" ry="44" fill="none" ${O}/>
        ${shine(76, 86, 13, 6, -25)}
      </g>
      ${eyes(82, 118, 104, 12)}
      ${faces([82, 118, 104], [100, 128], [66, 134, 122])}
      ${steam([[40, 50], [160, 46]])}
    </g>`;

  // Mopey Manta Ray: a wide blue ray with droopy wings and a long thin tail. Happy: the wings lift and flap.
  const manta = `<g class="fall">
      <ellipse cx="100" cy="188" rx="76" ry="7" fill="#0003"/>
      <g class="fb">
        ${two('M100 140 C104 164 124 178 150 184', 9, '#6f9fd6')}
        <g class="xg"><path d="M100 76 C64 74 26 108 6 152 C40 140 72 138 100 146 C128 138 160 140 194 152 C174 108 136 74 100 76 Z" fill="url(#g-manta)" ${O}/></g>
        <g class="xh wings"><path d="M100 84 C64 74 32 44 4 40 C16 84 60 132 100 142 C140 132 184 84 196 40 C168 44 136 74 100 84 Z" fill="url(#g-manta)" ${O}/>
          <path d="M30 60 Q50 80 64 104 M170 60 Q150 80 136 104" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".5"/></g>
        <path d="M78 80 C70 64 74 54 84 56 M122 80 C130 64 126 54 116 56" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M78 80 C70 64 74 54 84 56 M122 80 C130 64 126 54 116 56" fill="none" stroke="#8fb8e8" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="100" cy="110" rx="42" ry="38" fill="url(#g-manta)" ${O}/>
        ${shine(82, 88, 12, 6, -25)}
        <circle cx="124" cy="92" r="3.5" fill="#cfe2fb"/><circle cx="134" cy="106" r="2.5" fill="#cfe2fb"/>
      </g>
      ${eyes(84, 116, 104, 12)}
      ${faces([84, 116, 104], [100, 126], [70, 130, 122])}
      ${steam([[36, 92], [164, 92]])}
    </g>`;


  // ---- sentence reef monsters (slice 6) ----
  // Huffy Hermit Crab: a pink crab in a big spiral shell, claws crossed and huffing. Happy: pops out and waves both claws.
  const hclaw = `<path d="${CLAW}" fill="url(#g-hermit)" ${O}/><path d="M14 -6 Q24 -13 34 -10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>`;
  const hermit = `<g class="fall">
      <ellipse cx="100" cy="188" rx="76" ry="7" fill="#0003"/>
      <g class="fb">
        <path d="M128 26 C170 26 192 62 188 100 C184 140 156 160 124 158 C100 156 92 134 96 116 C80 96 92 26 128 26 Z" fill="url(#g-shell)" ${O}/>
        <path d="M150 104 m0 0 a8 8 0 1 1 -11 -10 a18 18 0 1 1 28 21 a30 30 0 1 1 -45 -33" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".45"/>
        ${shine(140, 46, 13, 6, -25)}<circle cx="176" cy="70" r="4" fill="#fff6e0"/><circle cx="172" cy="130" r="3" fill="#fff6e0"/>
        ${[0, 1, 2].map(i => two(`M${46 + i * 22} 150 q${-6 + i * 6} 12 ${-12 + i * 12} 26`, 11, '#ffb3a3')).join('')}
        ${two('M60 84 L52 60', 9, '#ffb3a3')}${two('M90 84 L98 60', 9, '#ffb3a3')}
        <circle cx="50" cy="58" r="6" fill="#ffb3a3" ${O} stroke-width="3"/><circle cx="100" cy="58" r="6" fill="#ffb3a3" ${O} stroke-width="3"/>
        <ellipse cx="76" cy="122" rx="50" ry="42" fill="url(#g-hermit)" ${O}/>
        ${shine(56, 100, 11, 6, -28)}
        <g class="xg">${two('M30 136 Q14 144 14 162', 12, '#ffb3a3')}<g transform="translate(14 164) rotate(110)">${hclaw}</g>
          ${two('M122 136 Q138 144 138 162', 12, '#ffb3a3')}<g transform="translate(138 164) rotate(70) scale(1 -1)">${hclaw}</g></g>
        <g class="xh"><g class="clap l">${two('M30 120 Q12 110 14 84', 12, '#ffb3a3')}<g transform="translate(14 84) rotate(-104)">${hclaw}</g></g>
          <g class="clap r">${two('M122 120 Q140 110 138 84', 12, '#ffb3a3')}<g transform="translate(138 84) rotate(-76) scale(1 -1)">${hclaw}</g></g></g>
      </g>
      ${eyes(60, 92, 112, 12)}
      ${faces([60, 92, 112], [76, 138], [46, 106, 132])}
      ${steam([[30, 50], [122, 40]])}
    </g>`;

  // Old Grumbletooth the Kraken: a big, soft, round sea-green kraken with one wobbly tooth. Happy: tentacles curl up and hearts float.
  const ktent = [40, 62, 84, 116, 138, 160].map((x, i) => { const s = i < 3 ? -1 : 1, o = [30, 18, 6, 6, 18, 30][i]; return two(`M${x} 140 Q${x + s * o * .4} 166 ${x + s * o * .8} 178 q${s * 10} 10 ${s * 20} -2`, 17, '#9fdcc2'); }).join('');
  const kraken = `<g class="fall">
      <ellipse cx="100" cy="190" rx="84" ry="7" fill="#0003"/>
      <g class="fb">
        <g class="xg">${ktent}</g>
        <g class="xh">${[40, 62, 84, 116, 138, 160].map((x, i) => { const s = i < 3 ? -1 : 1; return two(`M${x} 140 Q${x + s * 26} 158 ${x + s * 30} 138 q${s * 2} -14 ${-s * 10} -12`, 17, '#9fdcc2'); }).join('')}</g>
        <path d="M100 18 C156 18 184 60 182 104 C180 140 150 154 100 154 C50 154 20 140 18 104 C16 60 44 18 100 18 Z" fill="url(#g-kraken)" ${O}/>
        ${shine(68, 44, 18, 9, -30)}
        <circle cx="136" cy="40" r="6" fill="#bdeedb"/><circle cx="154" cy="60" r="4" fill="#bdeedb"/><circle cx="46" cy="118" r="5" fill="#bdeedb"/><circle cx="156" cy="122" r="4" fill="#bdeedb"/>
      </g>
      ${eyes(78, 122, 86, 15)}
      ${faces([78, 122, 86], [100, 116], [60, 140, 108])}
      <path class="tooth" d="M104 120 L104 132 Q110 136 114 130 L114 118 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      ${steam([[34, 36], [166, 30]])}
      <g class="xh notes">${[[26, 50], [174, 44], [168, 110]].map(([x, y], i) => `<g style="--i:${i}"><path d="M${x} ${y + 6} C${x - 12} ${y - 4} ${x - 6} ${y - 14} ${x} ${y - 6} C${x + 6} ${y - 14} ${x + 12} ${y - 4} ${x} ${y + 6} Z" fill="#ff7aa8" stroke="${INK}" stroke-width="2.5"/></g>`).join('')}</g>
    </g>`;


  // ---- chapter 2 monsters (reefs 7-9): flat-colour bodies, same grumpy/happy face system ----
  const body = (d, c) => `<path d="${d}" fill="${c}" ${O}/>`;

  // Pouty Pufferfish: a round yellow puffer with soft spikes. Happy: the spikes turn into little stars.
  const puffer = `<g class="fall"><ellipse cx="100" cy="186" rx="64" ry="7" fill="#0003"/><g class="fb">
      <g class="xg">${ring(14, 100, 112, a => `<path d="M${pt(100, 112, a - .14, 52)} L${pt(100, 112, a, 74)} L${pt(100, 112, a + .14, 52)} Z" fill="#f2a93b" ${O} stroke-width="4"/>`)}</g>
      <g class="xh">${ring(8, 100, 112, a => `<circle cx="${pt(100, 112, a, 70).split(' ')[0]}" cy="${pt(100, 112, a, 70).split(' ')[1]}" r="7" fill="#fff3a8" ${O} stroke-width="3.5"/>`)}</g>
      ${body('M38 112 C20 100 16 130 34 136 C42 126 42 120 38 112 Z', '#f2a93b')}${body('M162 112 C180 100 184 130 166 136 C158 126 158 120 162 112 Z', '#f2a93b')}
      <ellipse cx="100" cy="112" rx="60" ry="56" fill="#ffd45e" ${O}/>
      <path d="M60 140 Q100 168 140 140 Q100 156 60 140 Z" fill="#fff3c4"/>${shine(76, 78, 15, 8, -30)}
      <circle cx="132" cy="94" r="4" fill="#fff3c4"/><circle cx="68" cy="124" r="4" fill="#fff3c4"/>
    </g>${eyes(78, 122, 100, 14)}${faces([78, 122, 100], [100, 132], [60, 140, 120])}${steam([[44, 46], [150, 40]])}</g>`;

  // Grumpy Giant Turtle: a big green turtle with a mossy shell. Happy: waves both flippers.
  const turtle = `<g class="fall"><ellipse cx="100" cy="188" rx="82" ry="7" fill="#0003"/><g class="fb">
      ${body('M60 160 Q52 184 74 182 Q82 174 84 160 Z', '#7bc47f')}${body('M140 160 Q148 184 126 182 Q118 174 116 160 Z', '#7bc47f')}
      <g class="xg">${body('M40 120 Q16 130 22 150 Q44 150 56 134 Z', '#7bc47f')}${body('M160 120 Q184 130 178 150 Q156 150 144 134 Z', '#7bc47f')}</g>
      <g class="xh"><g class="clap l">${body('M44 112 Q14 92 22 70 Q44 76 58 100 Z', '#7bc47f')}</g><g class="clap r">${body('M156 112 Q186 92 178 70 Q156 76 142 100 Z', '#7bc47f')}</g></g>
      <path d="M30 130 C30 62 170 62 170 130 C170 160 30 160 30 130 Z" fill="#4c9a5a" ${O}/>
      <path d="M100 74 L100 150 M56 100 L144 100 M44 130 L156 130" stroke="${INK}" stroke-width="3.5" opacity=".35" fill="none"/>${shine(70, 92, 16, 7, -25)}
      ${body('M64 104 C64 70 136 70 136 104 C136 124 64 124 64 104 Z', '#9adb8a')}
    </g>${eyes(82, 118, 94, 12)}${faces([82, 118, 94], [100, 114], [68, 132, 110])}${steam([[40, 70], [158, 66]])}</g>`;

  // Fussy Seahorse: a tall curly pink seahorse with a tiny crest. Happy: the tail uncurls and sparkles.
  const seahorse = `<g class="fall"><ellipse cx="100" cy="188" rx="52" ry="7" fill="#0003"/><g class="fb">
      <path d="M98 150 C70 160 60 186 86 184 C108 182 104 168 96 170" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M98 150 C70 160 60 186 86 184 C108 182 104 168 96 170" fill="none" stroke="#ff9ec4" stroke-width="13" stroke-linecap="round"/>
      ${body('M58 90 C56 60 78 40 108 44 C142 48 146 76 126 82 C112 86 118 100 118 116 C118 150 100 164 84 156 C64 148 62 120 66 104 Z', '#ff9ec4')}
      ${body('M130 62 L168 56 L162 80 Z', '#ff9ec4')}${body('M96 46 L88 22 L108 36 L120 18 L122 44 Z', '#ffd43b')}${shine(84, 86, 12, 6, -35)}
      <g class="xg">${body('M62 110 Q40 108 40 126 Q58 134 66 122 Z', '#ffc2d9')}</g><g class="xh">${body('M62 110 Q36 96 32 116 Q40 136 66 124 Z', '#ffc2d9')}</g>
      <path d="M72 120 Q96 132 114 118 M74 136 Q96 146 112 134" stroke="#ffd6e6" stroke-width="5" fill="none" stroke-linecap="round"/>
    </g>${eyes(92, 122, 80, 11)}${faces([92, 122, 80], [112, 100], [86, 130, 94])}${steam([[54, 40], [140, 36]])}</g>`;

  // Gruff Shark: a chubby blue shark with a big fin and a few round teeth. Happy: gives a big toothy grin and a fin wave.
  const shark = `<g class="fall"><ellipse cx="100" cy="188" rx="84" ry="7" fill="#0003"/><g class="fb">
      ${body('M92 62 L112 14 L132 66 Z', '#6aa4d8')}${body('M24 120 L2 88 L2 150 Z', '#6aa4d8')}
      <g class="xg">${body('M70 150 L52 182 L96 160 Z', '#6aa4d8')}${body('M130 150 L148 182 L106 160 Z', '#6aa4d8')}</g><g class="xh"><g class="clap l">${body('M72 146 L40 128 L50 168 Z', '#6aa4d8')}</g><g class="clap r">${body('M128 146 L160 128 L150 168 Z', '#6aa4d8')}</g></g>
      <path d="M20 120 C20 66 60 54 100 54 C150 54 182 84 180 124 C178 160 140 168 100 168 C56 168 20 160 20 120 Z" fill="#8cc4f2" ${O}/>
      <path d="M44 144 Q100 176 160 144 Q150 168 100 168 Q52 168 44 144 Z" fill="#e4f3ff"/>${shine(66, 78, 18, 8, -20)}
      <path d="M72 122 L80 134 L88 122 M112 122 L120 134 L128 122" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    </g>${eyes(70, 130, 92, 13)}${faces([70, 130, 92], [100, 124], [52, 148, 112])}${steam([[34, 50], [162, 46]])}</g>`;

  // Stompy Starfish: a fat orange starfish with dotted arms. Happy: spins and the dots glow.
  const star = `<g class="fall"><ellipse cx="100" cy="186" rx="70" ry="7" fill="#0003"/><g class="fb">
      <path d="${[...Array(10)].map((_, i) => { const a = Math.PI * 2 * i / 10 - Math.PI / 2, r = i % 2 ? 40 : 88; return (i ? 'L' : 'M') + pt(100, 112, a, r); }).join(' ')} Z" fill="#ffa24d" ${O} stroke-linejoin="round"/>
      ${ring(5, 100, 112, a => `<circle cx="${pt(100, 112, a, 62).split(' ')[0]}" cy="${pt(100, 112, a, 62).split(' ')[1]}" r="5" fill="#ffd9a8"/>`)}
      <g class="xh">${ring(5, 100, 112, a => `<circle cx="${pt(100, 112, a, 80).split(' ')[0]}" cy="${pt(100, 112, a, 80).split(' ')[1]}" r="6" fill="#fff3a8" ${O} stroke-width="3"/>`)}</g>
      ${shine(78, 84, 14, 7, -35)}
    </g>${eyes(82, 118, 108, 13)}${faces([82, 118, 108], [100, 136], [64, 136, 126])}${steam([[40, 40], [158, 38]])}</g>`;

  // Grand Grouch Whale: a huge round whale with a water spout. Happy: the spout turns into a rainbow.
  const whale = `<g class="fall"><ellipse cx="100" cy="190" rx="86" ry="7" fill="#0003"/><g class="fb">
      ${body('M164 120 C190 110 196 80 186 62 C174 74 160 80 152 96 Z', '#5a8fe0')}
      <g class="xg"><path d="M96 46 Q96 22 80 12 M96 46 Q96 22 112 12" fill="none" stroke="#bfe6ff" stroke-width="8" stroke-linecap="round"/></g>
      <g class="xh">${RAINBOW.slice(0, 6).map((c, i) => `<path d="M${64 + i * 5} 52 Q100 ${-6 + i * 5} ${136 - i * 5} 52" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`).join('')}</g>
      <path d="M18 116 C18 62 56 46 100 46 C150 46 172 80 170 120 C168 162 136 170 96 170 C50 170 18 162 18 116 Z" fill="#79aef0" ${O}/>
      <path d="M36 140 Q96 176 160 142 Q150 170 96 170 Q50 170 36 140 Z" fill="#e2efff"/>${shine(62, 72, 18, 8, -22)}
      ${body('M62 160 Q48 184 76 182 Q90 176 90 164 Z', '#5a8fe0')}
    </g>${eyes(66, 114, 100, 13)}${faces([66, 114, 100], [90, 130], [48, 132, 120])}${steam([[30, 52], [150, 44]])}</g>`;

  // at: 'mid' comes after lesson 3, 'boss' after lesson 5. silly: the flavour of the harmless splash at half (word, colour, kind of bits)
  return {
    urchin: { name: 'Sulky Sea Urchin', stage: 1, at: 'mid', need: 12, hi: 'Sulky Sea Urchin is grumpy! Pop bubbles to cheer her up!', svg: urchin, silly: { word: 'Splash!', c: '#bff3ff', kind: 'wave' } },
    crab: { name: 'Grumpy Crab King', stage: 1, at: 'boss', need: 18, hi: 'Grumpy Crab King is grumpy! Pop bubbles to cheer him up!', svg: crab, silly: { word: 'Royal splash!', c: '#ffd9cf', kind: 'wave' } },
    moray: { name: 'Moody Moray', stage: 2, at: 'mid', need: 12, hi: 'Moody Moray is grumpy! Pop bubbles to cheer him up!', svg: moray, silly: { word: 'Wiggle wave!', c: '#c4f5d6', kind: 'wiggle' } },
    squid: { name: 'Storm Squid', stage: 2, at: 'boss', need: 18, hi: 'Storm Squid is grumpy! Pop bubbles to cheer her up!', svg: squid, silly: { word: 'Drizzle!', c: '#cfe0ff', kind: 'rain' } },
    clam: { name: 'Cranky Clam', stage: 3, at: 'mid', need: 12, hi: 'Cranky Clam is grumpy! Pop bubbles to cheer him up!', svg: clam, silly: { word: 'Snap splash!', c: '#ffe0ec', kind: 'pearl' } },
    dragon: { name: 'Rumbly Sea Dragon', stage: 3, at: 'boss', need: 18, hi: 'Rumbly Sea Dragon is grumpy! Pop bubbles to cheer her up!', svg: dragon, silly: { word: 'Bubble huff!', c: '#fff3c4', kind: 'huff' } },
    // word monsters: need counts words, and one finished word fires one blast
    lobster: { name: 'Bossy Lobster', stage: 4, at: 'mid', need: 5, hi: 'Bossy Lobster is grumpy! Type words to cheer him up!', svg: lobster, silly: { word: 'Pinchy splash!', c: '#ffd6c9', kind: 'wave' } },
    angler: { name: 'Glum Anglerfish', stage: 4, at: 'boss', need: 7, hi: 'Glum Anglerfish is grumpy! Type words to cheer her up!', svg: angler, silly: { word: 'Blink blink!', c: '#fff3a8', kind: 'glow' } },
    lion: { name: 'Prickly Lionfish', stage: 5, at: 'mid', need: 5, hi: 'Prickly Lionfish is grumpy! Type words to cheer him up!', svg: lion, silly: { word: 'Prickle puff!', c: '#ffe0d4', kind: 'huff' } },
    manta: { name: 'Mopey Manta Ray', stage: 5, at: 'boss', need: 7, hi: 'Mopey Manta Ray is grumpy! Type words to cheer her up!', svg: manta, silly: { word: 'Big flap!', c: '#cfe2fb', kind: 'wiggle' } },
    // sentence monsters: need counts sentences (one sentence = one blast); cap = most letters in a battle (27 = 135 s at 12 LPM)
    hermit: { name: 'Huffy Hermit Crab', stage: 6, at: 'mid', need: 2, cap: 24, hi: 'Huffy Hermit Crab is grumpy! Type sentences to cheer him up!', svg: hermit, silly: { word: 'Shell shake!', c: '#ffe3c4', kind: 'pearl' } },
    kraken: { name: 'Old Grumbletooth', stage: 6, at: 'boss', need: 3, cap: 27, hi: 'Old Grumbletooth is grumpy! Type sentences to cheer him up!', svg: kraken, silly: { word: 'Tentacle tickle!', c: '#c8f2e0', kind: 'wiggle' } },
    // chapter 2 (reefs 7-9)
    puffer: { name: 'Pouty Pufferfish', stage: 7, at: 'mid', need: 5, hi: 'Pouty Pufferfish is grumpy! Type words to cheer her up!', svg: puffer, silly: { word: 'Puff puff!', c: '#fff0b8', kind: 'huff' } },
    turtle: { name: 'Grumpy Giant Turtle', stage: 7, at: 'boss', need: 7, hi: 'Grumpy Giant Turtle is grumpy! Type words to cheer him up!', svg: turtle, silly: { word: 'Shell slam!', c: '#cdeccf', kind: 'wave' } },
    seahorse: { name: 'Fussy Seahorse', stage: 8, at: 'mid', need: 5, hi: 'Fussy Seahorse is grumpy! Type words to cheer her up!', svg: seahorse, silly: { word: 'Curly twirl!', c: '#ffd6e6', kind: 'pearl' } },
    shark: { name: 'Gruff Shark', stage: 8, at: 'boss', need: 7, hi: 'Gruff Shark is grumpy! Type words to cheer him up!', svg: shark, silly: { word: 'Chomp splash!', c: '#cfe6fb', kind: 'wave' } },
    starfish: { name: 'Stompy Starfish', stage: 9, at: 'mid', need: 2, cap: 30, hi: 'Stompy Starfish is grumpy! Type sentences to cheer him up!', svg: star, silly: { word: 'Stomp stomp!', c: '#ffe0c0', kind: 'wiggle' } },
    whale: { name: 'Grand Grouch Whale', stage: 9, at: 'boss', need: 3, cap: 42, hi: 'Grand Grouch Whale is grumpy! Type sentences to cheer her up!', svg: whale, silly: { word: 'Big spout!', c: '#cfe2fb', kind: 'rain' } },
  };
})();
