import { herbSpot } from './valley.js';
const { sin, cos, PI, min, max, abs } = Math;
export const clamp = (x, lo, hi) => min(hi, max(lo, x));
const TAU = 2 * PI;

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

// Source bounds and foot pivots for the individually drawn frames. Keep each
// fighter planted on the same ground plane as their center of mass moves.
const atlas = {
  stride: [
    [65, 0, 365, 502, 249, 495, 490],
    [554, 0, 972, 503, 765, 493, 495],
    [1096, 0, 1392, 502, 1290, 494, 481],
    [60, 516, 484, 1020, 265, 1007, 490],
    [589, 516, 916, 1016, 782, 1003, 480],
    [1100, 580, 1444, 1000, 1255, 979, 492],
  ],
  samurai: [
    [12, 0, 486, 508, 239, 494, 483],
    [514, 0, 902, 505, 738, 493, 431],
    [936, 68, 1536, 495, 1214, 477, 471],
    [0, 514, 427, 1024, 231, 1007, 480],
    [514, 518, 955, 913, 767, 892, 484],
    [1040, 599, 1444, 1014, 1255, 999, 486],
  ],
  mirror: [
    [30, 0, 469, 505, 213, 482, 472],
    [549, 0, 932, 495, 743, 478, 428],
    [976, 71, 1536, 481, 1210, 458, 463],
    [56, 516, 412, 1010, 238, 989, 459],
    [508, 514, 985, 904, 768, 883, 470],
    [1034, 572, 1450, 1001, 1261, 980, 478],
  ],
};
// The mist in the source sheets extends to the edge of each pose. Apply
// an alpha cutoff once at load time, preserving soft edges on cloth and steel.
export function spriteSheet(source, rust = false) {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(source, 0, 0);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < frame.data.length; i += 4) {
    const a = clamp((frame.data[i] - 135) / 100, 0, 1);
    frame.data[i] = 255 * a * a * (3 - 2 * a);
    if (rust && a > 0) {
      frame.data[i - 3] *= 1.38;
      frame.data[i - 2] *= 0.82;
      frame.data[i - 1] *= 0.57;
    }
  }
  ctx.putImageData(frame, 0, 0);
  return canvas;
}
function shadow(x, y, h) {
  for (let i = 0; i < 5; i++)
    circle(x, y + h * 0.004, h * (0.2 + i * 0.061), '#04040832', h * (0.013 + i * 0.007));
}
function actor(art, key, index, x, floor, h, dir, air = 0) {
  const [l, t, r, b, px, py, size] = atlas[key === 'sentry' ? 'mirror' : key][index];
  const scale = h / size;
  shadow(x, floor, h);
  c.save();
  c.translate(x, floor - h * air);
  c.scale(dir, 1);
  c.drawImage(
    art[key],
    l,
    t,
    r - l,
    b - t,
    (l - px) * scale,
    (t - py) * scale,
    (r - l) * scale,
    (b - t) * scale,
  );
  c.restore();
}
function relic(art, index, x, y, size) {
  c.drawImage(
    art.relics,
    (index % 3) * 512,
    Math.floor(index / 3) * 512,
    512,
    512,
    x - size / 2,
    y - size,
    size,
    size,
  );
}
function shrine(art, x, y, size, t, lit) {
  shadow(x, y, size * 0.63);
  relic(art, 0, x, y, size);
  const center = y - size * 0.68;
  if (lit) {
    glow(x, center, size * (0.56 + 0.08 * sin(t * 7)), '#ff9e16d9');
    glow(x, center, size * 0.27, '#fff89de6');
  } else {
    circle(x, center, size * 0.092, '#201f1aaf', size * 0.07);
    const py = y - size * 1.16 + sin(t * 3) * 3;
    glow(x, py, 25, '#ffb635ec');
    circle(x, py, 3, '#ffedbb');
  }
}
function leaves(w, h, time, zone) {
  const bamboo = zone !== 'road' && zone !== 'bridge';
  for (let i = 0; i < 26; i++) {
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
    const size = clamp(h / 850, 0.6, 1.4) * (0.2 + (i % 7) * 0.09);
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
    duel = g.zone === 'moon' || g.trial;
  const length = lengthOf(g.zone),
    unit = max(w / 1000, h * 0.00105);
  const floor = h * (forest ? 0.79 : 0.776);
  const cam = clamp(g.x * unit - w * 0.45, 0, length * unit - w);
  const height = min(h * (duel ? 0.386 : 0.355), w * (duel ? 0.46 : 0.53));
  return { w, h, unit, floor, cam, height, screen: (x) => x * unit - cam };
}
function fighters(g, f, art) {
  const { floor, w, height } = f,
    d = g.duel;
  if (!d) return;
  const { phase, kind } = d;
  const p = clamp(1 - d.left / d.duration, 0, 1);
  const attack = phase === 'clash',
    hit = phase === 'hit',
    cue = phase === 'cue';
  const span = min(w * 0.256, height * 1.08);
  const dist = span * 2 - height * 0.65;
  const evade = attack && d.defense === 'dodge';
  const blocked = attack && d.defense === 'parry';
  const bruised = attack && kind !== d.defense;
  const impulse = sin(PI * clamp((p - 0.22) / 0.78, 0, 1));
  const wind = min(1, p * 3.6);
  const rush = wind * wind * (3 - 2 * wind);
  const strike = hit ? rush * min(1, (1 - p) * 2) : 0;
  const lunge = attack
    ? rush * (1 - 0.44 * max(0, (p - 0.6) / 0.4))
    : phase === 'open'
      ? 0.56 * (1 - p)
      : hit
        ? 0.56 * (1 - rush)
        : 0;
  const recoil = height * 0.08 * impulse;
  const hx = w / 2 - span + dist * strike - (bruised ? recoil : 0);
  const mx = w / 2 + span - dist * lunge + (hit ? recoil : 0);
  const defeated = ['win', 'spare', 'blade', 'peace', 'wonChest'].includes(g.mode);
  const raised = kind === 'parry' ? 1 : 3;
  let enemy = cue ? raised : attack ? (p < 0.18 ? raised : p < 0.74 ? 2 : 3) : phase === 'open' ? 3 : 0;
  if (defeated) enemy = 5;
  const hero =
    g.mode === 'loss' ? 5 : evade ? 4 : blocked ? 3 : hit ? (p < 0.17 ? 1 : p < 0.76 ? 2 : 0) : 0;
  if (cue) glow(mx, floor - height * 0.7, height * 0.62, kind === 'parry' ? '#ffa220a3' : '#74eaff99');
  if (d.gale || d.shield)
    glow(hx, floor - height * 0.48, height * 0.7, d.shield ? '#7bddfc9a' : '#fb47199a');
  actor(art, g.trial ? 'sentry' : 'mirror', enemy, mx, floor, height, -1);
  actor(art, 'samurai', hero, hx, floor, height, 1, evade ? 0.47 * sin(PI * p) : 0);
  if ((attack || hit) && p > 0.16 && p < 0.53) {
    const k = (p - 0.16) / 0.37;
    c.save();
    c.translate(hit ? hx : mx, floor - height * 0.56);
    c.scale((hit ? 1 : -1) * height, height);
    c.globalAlpha = sin(k * PI);
    c.strokeStyle = hit ? '#ffebc1' : '#c8f2ff';
    c.lineWidth = 0.012;
    c.beginPath();
    if (attack && kind === 'dodge') {
      c.moveTo(-0.19, 0.36);
      c.quadraticCurveTo(0.36, 0.52, 0.8, 0.25);
    } else c.arc(0.05, -0.07, 0.58, -1.9 + 0.9 * k, 0.3 * k);
    c.stroke();
    c.restore();
  }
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
function villager(art, index, x, y, h) {
  const w = h * 0.5;
  shadow(x, y, h * 0.68);
  c.drawImage(art.people, 512 * index, 0, 512, 1024, x - w / 2, y - h, w, h);
}
function flowers(x, floor, h, t) {
  glow(x, floor - h * 0.17, h * 0.28, '#b6f79098');
  for (let i = 0; i < 13; i++) {
    const dy = h * (0.12 + 0.12 * Math.abs(cos(i))),
      dx = h * (0.14 * sin(i * 6.8) + 0.01 * sin(i + t * 3));
    ink('#77a65b', [x, floor, x + dx, floor - dy], 2);
    for (let j = 0; j < 5; j++)
      circle(
        x + dx + h * 0.02 * cos(j * 1.26),
        floor - dy + h * 0.012 * sin(j * 1.26),
        h * 0.014,
        '#fffced',
      );
    circle(x + dx, floor - dy, h * 0.01, '#f9c255');
  }
}
export function paint(ctx, g, f, art) {
  c = ctx;
  const { h, w, cam, screen, height, floor, unit } = f;
  const title = g.mode === 'title',
    forest = g.zone === 'forest',
    duel = g.zone === 'moon' || g.trial;
  const time = g.time;
  c.save();

  if (title) {
    const tall = w / h < 1.07;
    const bh = max(h, w / 1.777),
      bw = bh * 1.777;
    // Portrait keeps the traveller in view, with sky above the horizon.
    const dx = min(0, w * (tall ? 0.32 : 0.275) - bw * 0.275);
    c.drawImage(art.hero, dx, -(bh - h) * 0.42, bw, bh);
    leaves(w, h, time, 'title');
    c.restore();
    return;
  }
  const fraction = cam / max(1, lengthOf(g.zone) * unit - w);
  const bh = max(h, w / 1.777) * (forest && !duel ? 1.18 : 1);
  const bw = bh * 1.777;
  const offset =
    (bw - w) * (duel ? 0.5 : forest || g.zone === 'town' ? fraction : 0.18 + 0.64 * fraction);
  c.drawImage(art[g.zone], -offset, floor - 0.777 * bh, bw, bh);
  if (duel) {
    const fade = c.createLinearGradient(0, 0, 0, h * 0.38);
    fade.addColorStop(0, '#060e1be6');
    fade.addColorStop(1, '#0b132200');
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h * 0.38);
    if (g.trial) {
      c.fillStyle = '#12213455';
      c.fillRect(0, 0, w, h);
    }
    fighters(g, f, art);
  } else if (!['hana', 'sumi', 'toma', 'ren'].includes(g.mode)) {
    if (g.zone === 'town') {
      const y = floor - height * 0.1;
      villager(art, 0, screen(209), y, height * 0.89);
      villager(art, 1, screen(510), y, height * 0.86);
      glow(screen(865), floor - height * 0.45, height * 0.45, '#ffbd463e');
    } else if (g.zone === 'bridge') {
      if (!g.crossing) villager(art, 2, screen(771), floor, height);
    } else if (forest) {
      if (g.herb === 'asked') flowers(screen(herbSpot), floor, height, time);
      g.lights.forEach((pos, i) => {
        const x = screen(pos);
        if (abs(x - w / 2) < w * 0.7)
          shrine(art, x, floor, height * 0.61, time + i, !!(g.found & (1 << i)));
      });
      if (!g.bell) {
        const x = screen(g.chest);
        shadow(x, floor, height * 0.53);
        glow(x, floor - height * 0.17, height * 0.37, '#ff9e2070');
        relic(art, 1, x, floor + height * 0.045, height * 0.45);
      }
      const x = screen(2530);
      shadow(x, floor, height * 0.7);
      c.drawImage(art.hana, x - height * 0.305, floor - height * 0.97, height * 0.65, height * 0.975);
    } else shrine(art, screen(146), floor, height * 0.78, time, g.prayed);
    if (g.target !== null) circle(screen(g.target), floor, 14, '#ffe7a6cc', 2.6);
    const walk = g.walk > 0.18;
    const step = 1 + (Math.floor(g.step / (PI / 2)) % 4);
    actor(art, 'stride', time < g.prayerUntil ? 5 : walk ? step : 0, screen(g.x), floor, height, g.dir);
  }
  leaves(w, h, time, g.zone);
  if (g.flash > 0) {
    c.fillStyle = 'rgba(252,235,196,' + g.flash + ')';
    c.fillRect(0, 0, w, h);
  }
  c.restore();
}
