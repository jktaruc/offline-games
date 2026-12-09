// Reef monsters: grumpy until she pops enough bubbles, then they join the reef.
// One SVG per monster; moods are classes on the <svg> (.grumpy .wobbly .smiley .happy) that swap the face groups.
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
        <g class="sp-g">${ring(16, 100, 116, a => `<path d="M${pt(100, 116, a - .13, 46)} L${pt(100, 116, a, 84)} L${pt(100, 116, a + .13, 46)} Z" fill="#7a4fc0" ${O}/>`)}</g>
        <g class="sp-h">${ring(16, 100, 116, (a, i) => `<path d="M${pt(100, 116, a, 46)} L${pt(100, 116, a, 70)}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M${pt(100, 116, a, 46)} L${pt(100, 116, a, 70)}" stroke="#c9a8ff" stroke-width="4" stroke-linecap="round"/><circle cx="${pt(100, 116, a, 74).split(' ')[0]}" cy="${pt(100, 116, a, 74).split(' ')[1]}" r="8" fill="${RAINBOW[i % 8]}" stroke="${INK}" stroke-width="3.5"/>`)}</g>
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
  const claw = `<path d="M0 0 C8 -24 46 -28 56 -8 L38 -3 L56 7 C46 26 8 24 0 0 Z" fill="url(#g-crab)" ${O}/><path d="M14 -6 Q24 -13 34 -10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>`;
  const legs = [-1, 1].map(s => [0, 1, 2].map(i => { const x = 100 + s * (46 + i * 8), y = 138 + i * 10, d = `M${x} ${y} Q${x + s * 26} ${y - 6} ${x + s * 34} ${y + 22}`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>`; }).join('')).join('');
  const crab = `<g class="fall">
      <ellipse cx="100" cy="186" rx="72" ry="7" fill="#0003"/>
      <g class="fb">
        ${legs}
        <path d="M84 100 L78 66 M116 100 L122 66" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M84 100 L78 66 M116 100 L122 66" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>
        <g class="cl-h"><g class="clap l"><path d="M54 128 Q30 112 34 86" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M54 128 Q30 112 34 86" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/><g transform="translate(34 88) rotate(-80)">${claw}</g></g>
          <g class="clap r"><path d="M146 128 Q170 112 166 86" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M146 128 Q170 112 166 86" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/><g transform="translate(166 88) rotate(-100) scale(1 -1)">${claw}</g></g></g>
        <ellipse cx="100" cy="134" rx="64" ry="42" fill="url(#g-crab)" ${O}/>
        <path d="M58 150 Q100 172 142 150" fill="none" stroke="#ffb3a3" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="74" cy="116" rx="14" ry="7" fill="#fff" opacity=".35" transform="rotate(-20 74 116)"/>
        <g class="cl-g"><path d="M44 146 Q60 164 80 160 M156 146 Q140 164 120 160" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M44 146 Q60 164 80 160 M156 146 Q140 164 120 160" fill="none" stroke="#ff8a70" stroke-width="4.5" stroke-linecap="round"/>
          <g transform="translate(70 164) rotate(-14)">${claw}</g><g transform="translate(130 164) rotate(194) scale(1 -1)">${claw}</g></g>
      </g>
      <circle cx="78" cy="60" r="15" fill="#fff" ${O} stroke-width="4"/><circle cx="122" cy="60" r="15" fill="#fff" ${O} stroke-width="4"/>
      ${faces([78, 122, 60], [100, 126], [72, 128, 128])}
      <g class="crown"><path d="M80 100 L75 74 L89 86 L100 66 L111 86 L125 74 L120 100 Z" fill="#ffd43b" ${O} stroke-width="4"/>
        <circle cx="100" cy="90" r="4.5" fill="#ff6b8b" stroke="${INK}" stroke-width="2.5"/><circle cx="75" cy="73" r="3.5" fill="#fff3a8" stroke="${INK}" stroke-width="2"/><circle cx="125" cy="73" r="3.5" fill="#fff3a8" stroke="${INK}" stroke-width="2"/><circle cx="100" cy="65" r="3.5" fill="#fff3a8" stroke="${INK}" stroke-width="2"/></g>
      ${steam([[46, 46], [148, 40]])}
    </g>`;

  // at: 'mid' comes after lesson 3, 'boss' after lesson 5. svg: null = still asleep (drawn in slice 4).
  return {
    urchin: { name: 'Sulky Sea Urchin', stage: 1, at: 'mid', need: 12, hi: 'Sulky Sea Urchin is grumpy! Pop bubbles to cheer her up!', svg: urchin },
    crab: { name: 'Grumpy Crab King', stage: 1, at: 'boss', need: 18, hi: 'Grumpy Crab King is grumpy! Pop bubbles to cheer him up!', svg: crab },
    moray: { name: 'Moody Moray', stage: 2, at: 'mid', need: 12, svg: null },
    squid: { name: 'Storm Squid', stage: 2, at: 'boss', need: 18, svg: null },
    clam: { name: 'Cranky Clam', stage: 3, at: 'mid', need: 12, svg: null },
    dragon: { name: 'Rumbly Sea Dragon', stage: 3, at: 'boss', need: 18, svg: null },
  };
})();
