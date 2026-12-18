# Original procedural textures for eucalypts (project's own work): patchy smooth-gum bark + pendulous leaf clump cards.
import numpy as np, cairocffi as cairo, math, random
from PIL import Image, ImageFilter
rng = np.random.default_rng(7)
def fbm(h, w, octaves, seed, sx=1.0, sy=1.0):
    r = np.random.default_rng(seed); out = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(octaves):
        gh, gw = max(2, int(4 * sy * 2 ** o)), max(2, int(4 * sx * 2 ** o))
        g = r.random((gh, gw)); img = Image.fromarray((g * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
        out += amp * np.asarray(img) / 255; tot += amp; amp *= 0.55
    return out / tot
# ---- bark: smooth gum with shed patches (cream / grey / salmon / olive), vertical streaking. Tileable horizontally by wrap-blending.
W, H = 512, 1024
base = fbm(H, W, 4, 1, sx=0.8, sy=2.0)
patch = fbm(H, W, 3, 2, sx=0.9, sy=2.2)
streak = fbm(H, W, 4, 3, sx=6, sy=0.6)
cols = np.array([[232, 226, 212], [206, 202, 190], [222, 196, 168], [190, 188, 168], [240, 236, 224]], float)
t = np.clip((patch - 0.35) * 3.2, 0, 3.999)
i0 = np.floor(t).astype(int); f = (t - i0)[..., None]
c = cols[i0] * (1 - f) + cols[np.minimum(i0 + 1, 4)] * f
c *= (0.86 + 0.22 * base[..., None]) * (0.93 + 0.1 * streak[..., None])
# dark patch edges
edge = np.abs(np.gradient(patch, axis=0)) + np.abs(np.gradient(patch, axis=1))
c *= (1 - np.clip(edge * 25, 0, 0.18))[..., None]
img = Image.fromarray(np.clip(c, 0, 255).astype('uint8'))
# horizontal wrap blend so u wraps around the trunk
a = np.asarray(img).astype(float); k = 48; ramp = np.linspace(0, 1, k)[None, :, None]
a[:, -k:] = a[:, -k:] * (1 - ramp) + a[:, :k] * ramp
Image.fromarray(a.astype('uint8')).save('bark_euc_d.jpg', quality=86)
hgt = base * 0.6 + patch * 0.3 + streak * 0.1
gy, gx = np.gradient(hgt * 6)
n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
Image.fromarray(((n * 0.5 + 0.5) * 255).astype('uint8')).save('bark_euc_n.jpg', quality=90)
# ---- leaf clump cards (RGBA). Eucalypt adult leaves: lanceolate/falcate, pendulous, 10–20 cm, dull grey-green, isobilateral.
def leaf(ctx, x, y, ang, L, Wd, col, curve):
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang)
    ctx.move_to(0, 0); ctx.curve_to(Wd, L * 0.25, Wd * 0.8 + curve * 0.3, L * 0.7, curve, L)
    ctx.curve_to(-Wd * 0.6 + curve * 0.3, L * 0.7, -Wd, L * 0.25, 0, 0); ctx.close_path()
    ctx.set_source_rgba(*col, 1); ctx.fill_preserve(); ctx.set_source_rgba(col[0] * .7, col[1] * .7, col[2] * .7, .5); ctx.set_line_width(0.8); ctx.stroke()
    ctx.move_to(0, 0); ctx.curve_to(curve * .1, L * .4, curve * .5, L * .75, curve, L); ctx.set_source_rgba(.85, .85, .7, .35); ctx.set_line_width(0.7); ctx.stroke(); ctx.restore()
def card(name, seed, palette, nclusters, leaves_per, Lr, Wr, droop):
    S = 512; surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); ctx = cairo.Context(surf); r = random.Random(seed)
    for k in range(nclusters):
        ox, oy = 70 + (k + r.random()) * 372 / nclusters, r.uniform(40, 170)
        # twig
        ctx.move_to(ox + r.uniform(-60, 60), 0); ctx.curve_to(ox, oy * .3, ox, oy * .7, ox, oy)
        ctx.set_source_rgba(.42, .33, .25, 1); ctx.set_line_width(2.5); ctx.stroke()
        for i in range(leaves_per):
            hsl = r.choice(palette); jitter = r.uniform(-.04, .04)
            col = tuple(max(0, min(1, v + jitter)) for v in hsl)
            ang = r.uniform(-droop, droop) + r.choice([-.25, .25])
            leaf(ctx, ox + r.uniform(-18, 18), oy + r.uniform(-10, 30), ang, r.uniform(*Lr), r.uniform(*Wr), col, r.uniform(-30, 30))
    surf.write_to_png(name)
euc_pal = [(.47, .52, .40), (.42, .48, .37), (.55, .58, .46), (.38, .44, .33), (.50, .50, .38), (.60, .62, .50)]
card('leaf_euc.png', 11, euc_pal, 6, 14, (130, 230), (11, 17), .35)
card('leaf_euc_young.png', 12, [(.40, .50, .36), (.45, .55, .40), (.36, .45, .32)], 8, 12, (100, 180), (12, 18), .5)
print('ok')
