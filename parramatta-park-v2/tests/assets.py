"""Corridor placement and terrain integrity. Run from any working directory."""

import json
import math
from pathlib import Path
import struct
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[1]


def data(name):
    return json.loads((ROOT / (name + ".json")).read_text())


park = data("park")
detail = data("outlines")
groves = data("groves")
profiles = data("profiles")
assert len(profiles) == 4 and len(groves) == 64
assert groves[0][:2] == detail["8386386964"]["points"]
assert {k for x, z, k, scale in groves} == set(range(4))


def within(x, z, ring):
    result = False
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        if (b > z) != (d > z) and x < a + (c - a) * (z - b) / (d - b):
            result = not result
    return result


def clearance(x, z, line):
    for (a, b), (c, d) in zip(line, line[1:]):
        u, v = c - a, d - b
        t = min(1, max(0, ((x - a) * u + (z - b) * v) / max(0.001, u * u + v * v)))
        yield math.hypot(x - a - t * u, z - b - t * v)


blocks = park["water"] + park["surfaces"] + [item[0] for item in park["buildings"]]
blocks.extend(
    detail[str(i)]["points"]
    for i in (214519085, 214519091, 214519092, 925449560, 1119527209, 1119527212, 1119527213)
)
roads = park["roads"] + [
    (detail[str(i)]["points"], width)
    for i, width in (
        (39338848, 3),
        (282042997, 3),
        (1119532247, 4.8),
        (1200025375, 4.8),
        (1523349268, 4.8),
    )
]
for i, (x, z, k, scale) in enumerate(groves):
    assert any(within(x, z, p) for p in park["park"])
    assert not any(within(x, z, p) for p in blocks), (x, z)
    # OSM memorial tree is on the compacted forecourt, clear of the through paths.
    assert within(x, z, detail["925449559"]["points"]) == (i == 0)
    for points, width in roads:
        assert (
            min(clearance(x, z, points), default=999)
            > width / 2 + profiles[k]["wood"][0][0][3] * scale
        ), (x, z)
    assert all(math.hypot(x - u, z - v) > 1.5 for u, v, *_ in groves[:i])
context = list(struct.iter_unpack("<hhBB", (ROOT / "context.bin").read_bytes()))
assert len(context) == 2290
assert all(
    min(math.hypot(x / 10 - u, z / 10 - v) for u, v, *_ in groves) >= 5 for x, z, *_ in context
)
base = np.fromfile(ROOT / "terrain.bin", np.uint8).reshape(513, 385).astype(float)
original = (base[240:337, 176:305] - 12) / 5
patch = np.fromfile(ROOT / "relief.bin", "<i2").reshape(97, 129) / 100
assert np.allclose(patch[[0, -1]], original[[0, -1]])
assert np.allclose(patch[:, [0, -1]], original[:, [0, -1]])
assert abs(patch[59, 39] + 4.68 - 20.263) < 0.01
assert patch[24, 40] < -0.4
for suffix, width in [("-small", 256), ("-lite", 1024), ("", 2048)]:
    with Image.open(ROOT / "materials" / ("canopy" + suffix + ".webp")) as atlas:
        assert atlas.size == (width, width // 2)
        for i in range(8):
            side = width // 4
            u, v = i % 4 * side, i // 4 * side
            assert atlas.crop((u, v, u + side, v + side)).getchannel("A").getextrema() == (0, 255)
print("64 corridor sites, background clearance, patch seams, hill, water and 24 canopy cells OK")
