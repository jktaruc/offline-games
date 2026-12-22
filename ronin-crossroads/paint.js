// All characters in motion use joint coordinates in a 180-unit, feet-at-origin rig.
const { sin, cos, PI, min, max, abs, pow } = Math;
export const clamp = (x, lo, hi) => min(hi, max(lo, x));
const mix = (a, b, k) => a + (b - a) * k;
const TAU = 2 * PI;
const dark = '#0b1016';
const pathCache = new Map();
let c;
function ink(color, d, weight = 0) {
  if (typeof d === 'string') {
    if (!pathCache.has(d)) pathCache.set(d, new Path2D(d));
    d = pathCache.get(d);
  } else {
    const p = new Path2D();
    p.moveTo(d[0], d[1]);
    for (let i = 2; i < d.length; i += 2) p.lineTo(d[i], d[i + 1]);
    d = p;
  }
  if (weight) {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke(d);
  } else {
    c.fillStyle = color;
    c.fill(d);
  }
}
function circle(x, y, r, fill, ry = r) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, TAU);
  c.fill();
}
function glow(x, y, r, color) {
  const grad = c.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color.slice(0, 7) + '00');
  circle(x, y, r, grad);
}
function leg(foot, lift, hip, near, enemy) {
  const fabric = near ? (enemy ? '#22324b' : '#25272b') : '#101319';
  const y = -6 - lift,
    knee = foot * 0.55 + 8 + lift * 0.88,
    ky = (y + hip) / 2 - 2;
  ink(dark, [
    foot - 6,
    y - 14,
    foot + 5,
    y - 15,
    foot + 6,
    y - 5,
    foot + 15,
    y - 1,
    foot + 16,
    y + 5,
    foot - 8,
    y + 5,
  ]);
  ink('#ac906d', [foot - 8, y + 4, foot + 15, y + 4], 1.5);
  for (let i = 0; i < 3; i++) ink('#847768', [foot - 6, y - i * 4, foot + 5, y - 3 - i * 4], 1.6);
  ink('#080d13', [
    -15,
    hip - 6,
    14,
    hip - 4,
    knee + 14,
    ky - 6,
    foot + 17,
    y - 14,
    foot + 2,
    y - 9,
    foot - 24,
    y - 14,
    foot - 34,
    y - 19,
    knee - 20,
    ky - 2,
  ]);
  ink(fabric, [
    -12,
    hip,
    10,
    hip,
    knee + 10,
    ky,
    foot + 10,
    y - 17,
    foot + 2,
    y - 13,
    foot - 21,
    y - 17,
    knee - 17,
    ky + 3,
  ]);
  ink('#090e15', [
    1,
    hip,
    knee + 5,
    ky - 3,
    foot + 5,
    y - 13,
    knee - 2,
    ky + 4,
    foot - 10,
    y - 13,
    knee - 9,
    ky + 5,
  ]);
  ink('#fddc9952', [12, hip + 6, knee + 12, ky - 6, foot + 14, y - 16, knee + 8, ky]);
  ink('#020911', [0, hip + 8, knee - 12, ky - 6, foot - 20, y - 16, knee - 9, ky - 10]);
}
function ribbon(x, y, t, color, length, w, wind) {
  const points = [],
    bottom = [];
  for (let i = 0; i <= 24; i++) {
    const p = i / 24;
    const v = y + p * (8 + sin(6 * p - t * 4) * 12 + 4 * cos(t * 7 - 13 * p) - wind * 14) + p * p * 13;
    points.push(x - p * length, v);
    bottom.unshift(x - p * length, v + w * (1 - 0.75 * p) + sin(p * 4) * 2);
  }
  ink(color, points.concat(bottom));
}
function sword(x, y, angle, enemy, swing) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const light = enemy ? '#9af3ff' : '#fff6d7';
  if (swing > 0) {
    c.globalAlpha = swing;
    ink(enemy ? '#87e6ff9c' : '#ffe3a693', 'M111 -4 Q113 -82 34 -115 Q99 -59 54 -2 Z');
    ink(light, 'M114 1 Q117 -94 18 -124 Q108 -82 103 -2 Z');
    ink(light, 'M122 -22 Q117 -85 58 -111', 1.6);
    c.globalAlpha = 1;
  }
  ink('#090e11', 'M7 -4 Q78 -3 111 -13 L104 -6 Q69 1 8 2Z', 2);
  ink('#a4a9ad', 'M7 -4 Q78 -3 111 -13 L104 -6 Q69 1 8 2Z');
  ink(light, 'M10 0 Q74 -2 107 -9', 2.2);
  ink('#101820', [-20, 0, 10, 0], 7);
  ink('#e2b673', [9, -9, 9, 8], 3.6);
  for (let k = -19; k < 9; k += 5) ink('#caa775', [k, -2, k + 2, 2], 1.4);
  c.restore();
}
function warrior(x, y, height, dir, t, pose = {}) {
  const {
    enemy = false,
    walk = 0,
    step = 0,
    guard = 0,
    sweep = 0,
    ready = 0,
    cut = 0,
    arc = 0,
    hurt = 0,
    air = 0,
    down = 0,
    battle = false,
  } = pose;
  c.save();
  c.translate(x, y);
  c.scale((dir * height) / 180, height / 180);
  circle(0, -1, 47, '#070a0ebd', 5);
  c.translate(0, -air * 62);
  const trim = enemy ? '#8acdea' : '#d8b379',
    tone = enemy ? '#164976' : '#aa1313',
    bright = enemy ? '#6aeeff' : '#ef301e';
  const bob = sin(t * 3) * 1.45 + abs(sin(step)) * walk * 5;
  const hip = -88 + bob + guard * 8 + cut * 11 + down * 42 + 30 * sweep + (battle ? 8 : 0);
  const reach = sin(step) * 33 * walk;
  leg(
    -20 * (1 - walk) + reach - 10 * cut - 5 * air,
    walk * max(0, cos(step)) * 18 + air * 19,
    hip,
    false,
    enemy,
  );
  leg(
    20 * (1 - walk) - reach + 15 * cut + air * 15,
    walk * max(0, -cos(step)) * 18 + air * 22,
    hip,
    true,
    enemy,
  );
  c.translate(0, hip + 88);
  c.translate(0, -88);
  c.rotate(
    0.19 * walk + 0.32 * cut + guard * 0.06 - 0.2 * ready + 0.26 * sweep - 0.29 * hurt + 0.73 * down,
  );
  c.translate(0, 88);
  // Scabbard and outer robe
  ink('#0c1017', [-95, -48, 11, -92], 7);
  ink('#937653', [-95, -50, 10, -94], 1);
  ink(trim, [-96, -51, -93, -45], 3);
  const coat = enemy ? '#18233b' : '#18191e',
    fold = enemy ? '#304562' : '#393638';
  ink(
    dark,
    'M-14 -138 L-25 -113 Q-28 -86 -61 -52 L-46 -57 L-54 -48 Q-34 -60 -22 -49 L8 -60 L18 -87 L22 -125 L8 -145Z',
  );
  ink(coat, 'M-19 -130 Q-21 -88 -51 -56 L-23 -68 L-24 -59 L1 -68 L4 -117Z');
  ink(fold, 'M-12 -103 Q-23 -74 -46 -58 L-11 -77 L-28 -56 L-2 -86Z');
  ink(coat, 'M-18 -134 L5 -148 L23 -131 L13 -89 L-12 -83Z');
  ink(fold, 'M15 -136 L-10 -100 L13 -115 L21 -127 L12 -103 L20 -116 L23 -129Z');
  ink(trim, 'M12 -142 L20 -135 L17 -125 L-8 -97 L13 -127Z');
  ink('#090e13', 'M-17 -100 L20 -96 L19 -85 L-19 -89Z');
  ink(trim, [-16, -96, 19, -92], 1.6);
  ink(tone, [-16, -93, 19, -89], 2);
  // Profile, hair and scarf
  ink(
    '#090d12',
    'M-13 -168 L12 -167 L15 -157 L19 -152 L16 -151 L14 -140 L-3 -141 L-7 -148 L-26 -136 L-19 -150 L-33 -143 L-12 -165Z',
  );
  ink(enemy ? '#dce7ef' : '#b88669', 'M3 -161 L13 -160 L18 -152 L14 -151 L13 -146 L8 -146Z');
  ink('#090d12', 'M0 -157 L14 -156 L11 -153 L0 -151Z');
  circle(11, -155, 2, enemy ? '#56ecff' : '#ffdf9a', 1);
  ribbon(-6, -142, t, tone, 82, 9, walk + cut);
  ribbon(-8, -139, t + 0.38, bright, 99, 8, walk + cut);
  ink(tone, 'M-17 -149 Q1 -143 15 -151 L15 -139 L2 -130 L-18 -138Z');
  ink(bright, 'M-19 -147 Q-2 -141 14 -146 L5 -140 L-8 -141 L-1 -136 L-18 -141Z');
  if (enemy) {
    ink('#080f20', 'M-19 -151 Q-26 -180 0 -181 Q17 -181 19 -158 L6 -162 L0 -147 L-6 -159 L-14 -146Z');
    ink(
      '#c9eaff',
      'M0 -166 Q15 -168 23 -187 Q23 -170 9 -161 L4 -156 L-6 -162 Q-20 -169 -21 -186 Q-14 -171 0 -166',
    );
    ink(bright, [5, -154, 16, -156], 1.7);
    glow(13, -155, 14, '#32dcffcc');
  } else {
    c.save();
    c.translate(-1, -162);
    c.rotate(0.1 + hurt * -0.2);
    ink('#0d1012', 'M-44 6 Q-24 -5 -4 -18 L6 -18 Q22 -9 45 5 Q11 9 -44 6');
    ink('#4b4137', 'M-41 4 L-4 -17 L6 -17 L42 3 L1 0Z');
    for (let i = -38; i <= 40; i += 4) ink(i % 3 ? '#151417' : '#91704c', [i * 0.1, -16, i, 4], 1.2);
    ink(trim, 'M-43 5 Q4 0 44 5', 1.4);
    ink('#d3ad70', [6, -17, 44, 4, 15, -9]);
    ink('#191a1d', [-6, -17, 6, -17], 3);
    c.restore();
  }
  // Front sleeve tracks the sword hand.
  const handX = 13 + guard * 14 + ready * 6 + cut * 33 - walk * 5;
  const handY = -99 - guard * 15 - ready * 53 + sweep * 24 - cut * 4 + air * 8;
  const elbowX = -12 + 19 * cut + 19 * guard + 15 * ready;
  const elbowY = -105 - 24 * ready + 8 * cut;
  ink(dark, [-9, -129, elbowX, elbowY, handX, handY], 15);
  ink(fold, [elbowX, elbowY - 3, handX, handY - 3], 6);
  for (let i = 0.45; i < 1; i += 0.15) {
    let a = mix(elbowX, handX, i),
      b = mix(elbowY, handY, i);
    ink(trim, [a - 1, b - 5, a + 1, b + 4], 1);
  }
  ink('#080d12', [
    -15,
    -138,
    0,
    -132,
    elbowX + 14,
    elbowY + 4,
    elbowX - 4,
    elbowY + 24,
    elbowX - 25,
    elbowY + 14,
    -29,
    -125,
  ]);
  ink(fold, [-15, -136, 0, -129, elbowX + 10, elbowY, elbowX - 21, elbowY + 10, -26, -123]);
  ink(coat, [
    -18,
    -136,
    -9,
    -118,
    elbowX - 13,
    elbowY + 1,
    elbowX + 9,
    elbowY,
    elbowX - 12,
    elbowY + 8,
    elbowX - 21,
    elbowY + 12,
    -28,
    -121,
  ]);
  circle(-14, -123, 6, trim);
  circle(-14, -123, 4, coat);
  circle(-14, -123, 2, trim);
  if (battle)
    sword(
      handX,
      handY,
      -0.57 - 0.74 * guard - 1.58 * ready + 0.59 * cut + hurt * 0.7 + sweep * (0.52 - 0.72 * cut),
      enemy,
      arc,
    );
  else {
    ink(dark, [7, -91, 41, -106], 7);
    ink(trim, [10, -99, 16, -87], 3);
    ink(trim, [39, -108, 41, -104], 3);
  }
  circle(handX, handY, 6, enemy ? '#92aec7' : '#ab755a', 5);
  c.restore();
}
function flame(x, y, t, lit) {
  c.save();
  c.translate(x, y);
  glow(0, 0, 48 + sin(4 * t) * 5, lit ? '#ffad39dc' : '#ffe197ee');
  c.rotate(0.15 * sin(t * 5));
  c.scale(1, 1 + 0.1 * sin(6 * t));
  ink('#ed6716', 'M0 10 Q-19 5 -8 -11 Q-8 -3 -5 -7 Q1 -13 -1 -25 Q16 -3 9 5 Q6 11 0 10');
  ink('#ffdd73', 'M0 8 Q-11 6 -3 -4 L2 -14 Q13 8 0 8');
  circle(1, 2, 4, '#fffdd5', 6);
  c.restore();
}
function shrine(x, y, size, t, lit) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  ink(
    '#191c1e',
    'M-24 0 L-22 -10 L-13 -16 L-9 -42 L-20 -49 L-20 -56 H20 L20 -49 L9 -42 L13 -16 L22 -10 L24 0Z',
  );
  ink('#4b504c', 'M-12 -15 L-9 -42 L-5 -41 L-5 -15 L7 -13 L-19 -10Z');
  ink('#181c1b', 'M-18 -55 V-86 H18 V-55Z');
  ink('#ac6033', 'M-13 -81 H13 V-61 H-13Z');
  ink('#ffe29a', 'M-12 -80 H12 V-62 H-12Z');
  ink('#202323', 'M-36 -79 Q-20 -81 -8 -96 L0 -116 L7 -96 Q18 -81 36 -79 L23 -77 L-25 -77Z');
  ink('#706c58', 'M-31 -81 L-8 -96 L-18 -83 L15 -81Z');
  circle(0, -103, 7, dark);
  if (lit) flame(0, -70, t, true);
  ink(dark, [-14, -71, 14, -71], 2);
  ink(dark, [0, -80, 0, -60], 2);
  c.restore();
}
function leaves(w, h, time, zone) {
  const bamboo = zone === 'forest';
  for (let i = 0; i < 35; i++) {
    const u = (time * (0.038 + (i % 6) * 0.006) + i * 0.2743) % 1;
    let x = ((i * 343.35 + u * w * 0.8 + cos(i + time) * 16) % (w + 90)) - 35,
      y = u * h * 0.92 + sin(i + time * 1.4) * 12;
    if (bamboo) {
      glow(x, y, 8, '#ffe04e9f');
      circle(x, y, 1.7, '#fffbb0');
      continue;
    }
    c.save();
    c.translate(x, y);
    c.rotate(time * 0.95 + i * 25);
    const size = clamp(h / 850, 0.6, 1.4) * (0.25 + (i % 7) * 0.12);
    c.scale(size, size * (0.3 + 0.7 * abs(cos(i + time * 2))));
    c.globalAlpha = 0.52 + (i % 5) * 0.095;
    ink(
      ['#ac160a', '#e43314', '#951911', '#ed4a22'][i % 4],
      'M0 5 L-8 6 L-6 3 L-12 -2 L-6 -1 L-8 -8 L-2 -4 L0 -13 L2 -5 L8 -8 L6 -1 L12 -3 L7 3 L9 5 L1 5 L2 12Z',
    );
    c.restore();
  }
}
export const lengthOf = (zone) => (zone === 'forest' ? 2800 : 1000);
export function frame(g, w, h) {
  const forest = g.zone === 'forest',
    duel = g.zone === 'moon';
  const length = lengthOf(g.zone),
    unit = max(w / 1000, h * 0.00105);
  const floor = h * (forest ? 0.78 : 0.765);
  const cam = clamp(g.x * unit - w * 0.45, 0, length * unit - w);
  const height = min(h * (duel ? 0.32 : 0.29), w * (duel ? 0.4 : 0.38));
  return { w, h, unit, floor, cam, height, screen: (x) => x * unit - cam };
}
function bamboo(f) {
  const { h, w, cam, floor } = f;
  c.save();
  c.globalAlpha = 0.48;
  for (let i = 0; i < 16; i++) {
    const cx = i * 244 * f.unit - cam * 1.06;
    if (cx < -h * 0.3 || cx > w + h * 0.3) continue;
    c.save();
    c.translate(cx, floor);
    c.scale(h / 820, h / 820);
    c.rotate(0.1 * Math.sin(i * 432));
    const color = '#13261e',
      width = 9 + (i % 4) * 4;
    c.fillStyle = color;
    c.fillRect(-width / 2, -700, width, 700);
    for (let j = 0; j < 6; j++) {
      const y = -j * 120 - (i % 3) * 17;
      circle(0, y, width * 0.63, color, 4);
      ink('#a5b67c', [0, y - 4, width * 0.48, y - 2], 2);
      if (j < 3) continue;
      c.save();
      c.translate(0, y);
      c.scale(j % 2 ? 1 : -1, 1);
      ink(color, 'M0 0 Q69 -66 136 -55', 2);
      for (let k = 0; k < 6; k++) {
        c.save();
        c.translate(22 + k * 17, -14 - 12 * k + k * k * 0.7);
        c.rotate(sin(i + k) * 0.7);
        ink(color, 'M0 0 Q28 -2 54 32 Q33 13 0 0');
        c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  c.restore();
}
function fighters(g, f, t) {
  const { floor, w, height } = f,
    d = g.duel;
  if (!d) return;
  const { phase, kind } = d;
  const p = clamp(1 - d.left / d.duration, 0, 1),
    attack = phase === 'clash',
    hit = phase === 'hit';
  const ease = sin(PI * min(1, p * 1.15));
  const cue = phase === 'cue';
  const lunge = attack ? min(1, p * 3) : phase === 'open' ? 1 - p * 0.6 : 0;
  const span = min(w * 0.251, height * 1.18);
  const distance = span * 2 - height * 0.67;
  const stop = attack && d.defense === kind;
  const prep = cue ? 0.48 + p * 0.5 : attack ? max(0, 1 - p * 4) : 0;
  const strike = hit ? min(1, 4 * p, 3 * (1 - p)) : 0;
  const hx = w / 2 - span + distance * strike,
    mx = w / 2 + span - distance * lunge;
  const blocked = attack && d.defense === 'parry';
  const evade = attack && d.defense === 'dodge';
  const bruised = attack && !stop;
  const knee = ['win', 'spare', 'blade', 'loss'].includes(g.mode);
  const low = kind === 'dodge' && (cue || attack);
  const mirror = {
    battle: true,
    enemy: true,
    ready: low ? 0 : prep,
    sweep: low ? (cue ? prep : 1 - p * 0.4) : 0,
    cut: attack ? min(1, p * 4) : 0,
    hurt: phase === 'open' ? 0.65 : hit ? ease * 0.95 : 0,
    arc: attack ? max(0, 1 - abs(p - 0.35) * 4) : 0,
    down: knee && g.mode !== 'loss' ? 1 : 0,
  };
  const hero = {
    battle: true,
    guard: blocked ? 1 : d.defense === 'parry' && cue ? 0.92 : 0,
    air: evade ? sin(PI * p) : 0,
    cut: strike,
    arc: hit ? max(0, 1 - abs(p - 0.34) * 3.7) : 0,
    hurt: bruised ? ease : 0,
    down: g.mode === 'loss' ? 1 : 0,
  };
  if (cue)
    glow(
      mx - height * 0.12,
      floor - height * 0.95,
      height * 0.46,
      kind === 'parry' ? '#ffa220c9' : '#74eaffcd',
    );
  warrior(mx, floor, height, -1, t, mirror);
  warrior(hx, floor, height, 1, t, hero);
  if ((attack || hit) && p > 0.25 && p < 0.87 && !evade) {
    const at = hit ? w / 2 + span - height * 0.22 : hx + height * (blocked ? 0.27 : 0.08);
    const ry = floor - height * 0.6;
    const a = (p - 0.25) * 1.65;
    c.save();
    c.globalAlpha = 1 - a;
    glow(at, ry, height * 0.64, bruised ? '#fb2d21' : '#fff7bd');
    for (let i = 0; i < 22; i++) {
      const v = i * 4.3,
        len = height * a * (0.36 + (i % 5) * 0.13);
      ink(
        bruised ? '#d52f21' : i % 2 ? '#ffbb3a' : '#fffedc',
        [at + cos(v) * len, ry + sin(v) * len, at + cos(v) * len * 0.55, ry + sin(v) * len * 0.55],
        2.4,
      );
    }
    c.restore();
  }
}
export function paint(ctx, g, f, art) {
  c = ctx;
  const { h, w, cam, screen, height, floor, unit } = f;
  const title = g.mode === 'title',
    forest = g.zone === 'forest',
    duel = g.zone === 'moon';
  const time = g.time;
  c.save();
  const bh = max(h, w / 1.777),
    bw = bh * 1.777;
  const offset = clamp(
    (bw - w) *
      (forest
        ? 0.1 + (0.8 * cam) / (2800 * unit - w)
        : duel
          ? 0.5
          : title
            ? 0.56
            : 0.32 + (0.36 * cam) / max(1, unit * 1000 - w)),
    0,
    bw - w,
  );
  const base = forest ? 0.786 : duel ? 0.772 : 0.765;
  c.drawImage(art[g.zone], -offset, floor - base * bh, bw, bh);
  if (title) {
    const portrait = w / h <= 1;
    const hh = min(h * (portrait ? 0.35 : 0.5), w * 0.89);
    c.drawImage(
      art.hero,
      w * (portrait ? 0.425 : w / h < 1.4 ? 0.21 : 0.246) - hh * 0.405,
      floor - hh * 0.979,
      hh / 1.5,
      hh,
    );
  } else if (duel) {
    const fade = c.createLinearGradient(0, 0, 0, h * 0.4);
    fade.addColorStop(0, '#060e1bcf');
    fade.addColorStop(1, '#0b132200');
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h * 0.4);
    fighters(g, f, time);
  } else if (g.mode !== 'hana') {
    if (forest) {
      bamboo(f);
      for (let i = 0; i < 3; i++) {
        const x = screen(g.lights[i]);
        if (abs(x - w / 2) > w * 0.6) continue;
        shrine(x, floor, height / 255, time, !!(g.found & (1 << i)));
        if (!(g.found & (1 << i)))
          flame(x, floor - height * 0.66 + sin(time * 3 + i) * 5, time + i, false);
      }
      const x = screen(2520);
      c.drawImage(art.hana, x - height * 0.27, floor - height * 0.97, height * 0.65, height * 0.975);
    } else {
      shrine(screen(146), floor, height / 182, time, g.prayed);
      if (!g.prayed) glow(screen(146), floor - height * 0.38, height * 0.24, '#ffe9a6c2');
    }
    if (g.target !== null) circle(screen(g.target), floor, 14, '#ffe7a6cc', 2.6);
    warrior(screen(g.x), floor, height, g.dir, time, { step: g.step, walk: g.walk });
  }
  leaves(w, h, time, g.zone);
  if (g.flash > 0) {
    c.fillStyle = 'rgba(252,235,196,' + g.flash + ')';
    c.fillRect(0, 0, w, h);
  }
  c.restore();
}
