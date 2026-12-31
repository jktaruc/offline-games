import { random } from './field.js?v=9bcd90c681';

// Work in leaf lengths. A crooked midrib, alternating light and dark
// halves, small tears and hooked tips survive the close-up cutout.
function blade(ctx, x, y, length, angle, seed, detail) {
  const r = random(seed);
  const bend = (r() - 0.5) * 0.69;
  const width = 0.049 + r() * 0.114;
  const hue = 9 + r() * 28,
    light = (detail ? 44 : 32) + r() * 29;
  const rib = (t) => t * (1 - t) * (bend * 3 + 0.29 * (t - 0.4));
  const side = (t) => Math.sin(t * Math.PI) * (1.25 - 0.48 * t) * width;
  const colour = (offset) => `hsl(${hue},${17 + r() * 21}%,${light + offset}%)`;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(length, length);
  ctx.translate(-0.5, 0);
  const steps = detail ? 18 : 9;
  const outline = new Path2D();
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= steps; i++) {
      const t = sign < 0 ? i / steps : 1 - i / steps;
      const nick = r() < 0.12 ? 0.51 : 0.93 + 0.15 * r();
      outline.lineTo(t, rib(t) + sign * side(t) * nick);
    }
  }
  outline.closePath();
  ctx.save();
  ctx.translate(0.012, 0.036);
  // Offset the silhouette itself for a small occlusion edge.
  ctx.fillStyle = detail ? '#50392e' : 'rgba(24,17,15,.79)';
  ctx.fill(outline);
  ctx.restore();
  // Deeper curled margins on the dry leaves. A narrow sunlit lip
  // separates the top leaf from the cast shadow of the one beneath.
  const fold = ctx.createLinearGradient(0.46, -width, 0.54, width);
  for (const [t, v] of [
    [0, -21],
    [0.26, 16],
    [0.51, 4],
    [0.63, -20],
    [1, 14],
  ])
    fold.addColorStop(t, colour(v));
  ctx.fillStyle = fold;
  ctx.fill(outline);
  ctx.clip(outline);
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.lineTo(t, rib(t));
    if (i % (detail ? 2 : 3) === 1) {
      for (const s of [-1, 1]) {
        ctx.lineTo(t + 0.09, rib(t) + s * width);
        ctx.moveTo(t, rib(t));
      }
    }
  }
  ctx.lineWidth = detail ? 0.011 : 0.013;
  ctx.strokeStyle = 'rgba(251,222,174,.66)';
  ctx.stroke();
  if (detail) {
    ctx.fillStyle = 'rgba(48,29,28,.46)';
    for (let i = 0; i < 51; i++) {
      const t = r(),
        d = 0.008 + 0.034 * r() ** 4;
      ctx.fillRect(t, rib(t) + (2 * r() - 1) * side(t), d, d * 0.8);
    }
  }
  ctx.restore();
}

// Use the existing repeating litter scan. Copy the same seeded shape
// across boundaries including twigs and the soft edge beneath the leaves.
export function leafBed(ctx, scan) {
  const r = random(3707);
  ctx.fillStyle = '#574638';
  ctx.fillRect(0, 0, 512, 512);
  if (scan) {
    // Keep the soil scan visible without letting its cold highlights
    // overpower the folded ochre leaves in the top layer.
    ctx.globalAlpha = 0.54;
    ctx.drawImage(scan, 0, 0, 512, 512);
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < (scan ? 812 : 1150); i++) {
    const x = r() * 512,
      y = r() * 512,
      angle = r() * Math.PI * 2;
    const twig = i % 8 === 0;
    const len = twig ? 19 + r() * 46 : 14 + r() * 43;
    const margin = len * 0.72;
    for (const u of x < margin ? [x, x + 512] : x > 512 - margin ? [x, x - 512] : [x])
      for (const v of y < margin ? [y, y + 512] : y > 512 - margin ? [y, y - 512] : [y]) {
        if (!twig) blade(ctx, u, v, len, angle, i + 139, false);
        else {
          const dx = Math.sin(angle) * len * 0.5,
            dy = Math.cos(angle) * len * 0.5;
          ctx.beginPath();
          ctx.moveTo(u - dx, v - dy);
          ctx.quadraticCurveTo(u + 3, v - 2, u + dx, v + dy);
          ctx.strokeStyle = '#32241e';
          ctx.lineWidth = 1.7;
          ctx.stroke();
          ctx.strokeStyle = '#b89878';
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }
      }
  }
}

// Four independent drifts in one 256px mip chain. Keep an empty border
// around every cell so the mip filter never picks up the adjacent tips.
export function drifts(ctx) {
  for (let j = 0; j < 4; j++) {
    const r = random(7712 + 39 * j);
    ctx.save();
    ctx.translate((j % 2) * 256, Math.floor(j / 2) * 256);
    for (let i = 0; i < 19 + j * 2; i++) {
      const a = r() * Math.PI * 2,
        d = Math.sqrt(r()) * 73;
      const x = 128 + Math.cos(a) * d,
        y = 128 + Math.sin(a) * d;
      const length = Math.min(23 + r() * 67, (117 - d) * 1.72);
      blade(ctx, x, y, length, a + 4.5 * r(), 124 + i + 29 * j, true);
    }
    ctx.restore();
  }
}
