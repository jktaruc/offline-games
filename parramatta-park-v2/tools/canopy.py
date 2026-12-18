"""Offline vegetation baker. Run with Python 3, Pillow and NumPy.
Original, illustrative growth forms. Coordinates in metres with Y up.
Each skeleton drives both the runtime crown clusters and the distant silhouette.
"""

from pathlib import Path
from random import Random
from math import sin, cos, pi
import json
import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1]
SIZE = 512
# Height, half spread, first fork, trunk radius, leaf spray scale, branching.
FORMS = [
    (17, 7, 5.1, 0.48, 5.0, 7),
    (14, 7.3, 3.3, 0.43, 4.9, 8),
    (13, 8.4, 2.4, 0.71, 6.1, 10),
    (14, 4.4, 2.8, 0.35, 4.3, 8),
]
# Art-directed centre lines for the main leader. Interpolate the limbs from
# different heights rather than placing every bough at the same node.
LINES = [
    [
        (0, -0.25, 0),
        (0.07, 0.7, 0.02),
        (0.22, 2, -0.07),
        (0.13, 4.3, -0.2),
        (-0.08, 5.1, -0.34),
        (-0.71, 6.8, -0.17),
        (-0.6, 8.7, 0.49),
        (-1.11, 10.1, 0.35),
        (-0.99, 12.8, 0.13),
    ],
    [
        (0, -0.3, 0),
        (-0.14, 0.86, 0.06),
        (-0.34, 2, 0.04),
        (-0.83, 3.3, 0.13),
        (-1.3, 4.7, 0.21),
        (-1.19, 5.5, 0.44),
        (-1.91, 7.2, 0.85),
        (-1.94, 9.6, 0.62),
    ],
    [
        (0, -0.35, 0),
        (-0.08, 0.35, 0.01),
        (-0.17, 1.42, 0.1),
        (0.12, 2.4, 0.1),
        (0.44, 3.7, 0.05),
        (0.32, 5, 0.33),
        (-0.2, 6.3, 0.28),
        (-0.68, 8.5, -0.5),
    ],
    [
        (0, -0.2, 0),
        (0.12, 0.97, 0.08),
        (0.45, 2.8, 0.24),
        (0.5, 3.9, 0.62),
        (0.62, 5, 0.7),
        (0.35, 6.3, 0.75),
        (0.02, 7.6, 1.16),
        (0.13, 10.8, 1.49),
    ],
]
PALETTES = [(102, 119, 79), (125, 132, 77), (77, 105, 51), (103, 120, 73)]


def spray(k):
    """Eucalypt lances, broader glossy fig leaves and fine paperbark foliage."""
    rng = Random(758 + k)
    u = rng.uniform
    m = 1024
    im = Image.new("RGBA", (m, m))
    draw = ImageDraw.Draw(im)
    for j in range(46 if k != 2 else 62):
        a = j * 2.4
        r = 340 * (rng.random() ** 0.5)
        x, y = 512 + r * cos(a), 483 + r * sin(a) * 0.8
        draw.line([(512, 564), ((x + 512) * 0.5, 0.5 * (y + 564) - 50), (x, y)], (87, 75, 55), 4)
        shade = u(0.5, 1.32) * (0.91 + (512 - y) * 0.00098)
        for i in range(8):
            t = u(0, 6.28)
            dx, dy = u(63, 135) * cos(t), u(63, 135) * sin(t) + 18
            draw.line([(x, y), (x + dx, y + dy)], (94, 96, 58), 2)
            for n in range(13):
                f = rng.random()
                xx = x + dx * f + u(-25, 25)
                yy = y + dy * f + u(-27, 27)
                rot = t + u(-1.2, 1.2) if k == 2 else u(0.15, 2.97)
                length = u(13, 42) if k in [0, 1] else u(9, 27)
                w = (0.42 if k == 2 else 0.135) * length
                vx, vy = cos(rot), sin(rot)
                l = shade * u(0.63, 1.32)
                color = tuple(min(245, round(l * c)) for c in PALETTES[k])
                draw.polygon(
                    [
                        (xx - vx * length * 0.6, yy - vy * length * 0.6),
                        (xx + vy * w, yy - vx * w),
                        (xx + vx * length, yy + vy * length),
                        (xx - vy * w * 0.8, yy + vx * w * 0.8),
                    ],
                    color,
                )
    return im.resize((SIZE, SIZE), Image.Resampling.LANCZOS)


def tree(k, leaves):
    height, width, fork, radius, scale, count = FORMS[k]
    rng = Random(415 + k)
    u = rng.uniform
    thick = [1.42, 1.02, 0.87, 0.76, 0.61, 0.46, 0.35, 0.22, 0.14]
    wood = []
    tips = []

    def line(points, radii):
        wood.append([[round(t, 3) for t in (*p, r)] for p, r in zip(points, radii)])

    leader = np.array(LINES[k])
    line(leader, [r * radius for r in thick])

    def direction(a):
        return np.array([cos(a), 0, sin(a)])

    for j in range(6 if k != 2 else 10):
        a = j * 2.4
        root = direction(a) * radius
        line(
            [leader[2], 0.88 * root + [0, 0.35, 0], root * u(1.6, 3.4) - [0, 0.13, 0]],
            [0.25 * radius, 0.52 * radius, 0.069],
        )
    for j in range(count):
        a = j * 2.4 + k
        p = leader[(2 if k == 3 else 3) + j // 3]
        t = j / (count - 1)
        spread = width * u(0.72, 1.08) * (1 - 0.46 * t)
        end = direction(a) * spread + [0, height * (0.51 + 0.39 * t + u(-0.04, 0.05)), 0]
        joint = 0.47 * p + 0.53 * end + direction(a + pi / 2) * u(-0.95, 0.95)
        joint[1] += u(-0.35, 1.05)
        bend = 0.55 * p + 0.45 * joint + direction(a) * u(-0.42, 0.23)
        line([p, bend, joint], [radius * u(0.37, 0.61), radius * 0.34, radius * 0.22])
        for side in [-1, 1]:
            tail = end + side * direction(a + pi / 2) * u(0.75, 2.25)
            tail[1] += u(-0.72, 0.94)
            elbow = 0.52 * joint + 0.48 * tail + direction(a) * u(-0.5, 0.5)
            elbow[1] += u(-0.35, 0.62)
            line([joint, elbow, tail], [radius * 0.23, radius * 0.132, 0.043])
            for branch in [-1, 1, 0]:
                tip = tail + direction(a + branch * 1.8) * u(0.47, 1.53)
                tip[1] += u(0.25, 1.63)
                start = elbow if branch == -1 else tail
                line(
                    [start, (start + tip) * 0.5 + direction(a + 0.8) * 0.35, tip],
                    [0.077, 0.041, 0.018],
                )
                s = scale * u(0.77, 1.23)
                tips.append([round(v, 2) for v in (*tip, s, u(-0.48, 0.48))])
    tips.append([*leader[-1], scale, 0])
    # Bake distant tree in the same 24 m square local frame as the shader.
    im = Image.new("RGBA", (1024, 1024))
    d = ImageDraw.Draw(im)
    unit = 1024 / 24

    def project(x, y, z):
        return (512 + x * unit, 1019 - y * unit)

    for path in wood:
        for a, b in zip(path, path[1:]):
            start, end = project(*a[:3]), project(*b[:3])
            d.line(
                [start, end],
                ("#77654a" if k == 2 else "#978b78"),
                max(1, round(unit * (a[3] + b[3]))),
            )
    for x, y, z, s, r in sorted(tips, key=lambda a: a[2]):
        img = leaves.resize((int(s * unit), int(s * unit * 0.87))).rotate(r * 57)
        gain = 0.63 + 0.38 * y / height + 0.025 * z
        lut = [min(255, int(i * gain)) for i in range(256)]
        img = img.point(lut * 3 + list(range(256)))
        a, b = project(x, y, z)
        im.alpha_composite(img, (round(a - img.width / 2), round(b - img.height / 2)))
    return dict(wood=wood, tips=tips), im.resize((SIZE, SIZE), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    atlas = Image.new("RGBA", (4 * SIZE, 2 * SIZE))
    profiles = []
    for k in range(4):
        leaves = spray(k)
        profile, far = tree(k, leaves)
        profiles.append(profile)
        atlas.paste(leaves, (k * SIZE, 0))
        atlas.paste(far, (k * SIZE, SIZE))
    atlas.save(OUT / "materials" / "canopy.webp", quality=76, method=6)
    (OUT / "profiles.json").write_text(json.dumps(profiles, separators=(",", ":")) + "\n")
    atlas.resize((1024, 512), Image.Resampling.LANCZOS).save(
        OUT / "materials" / "canopy-lite.webp", quality=71, method=5
    )
    atlas.resize((256, 128), Image.Resampling.LANCZOS).save(
        OUT / "materials" / "canopy-small.webp", quality=62, method=4
    )
