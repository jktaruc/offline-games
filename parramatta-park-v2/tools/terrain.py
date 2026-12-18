"""Rebuild only the corridor relief using the pinned GA export and v1 vector shoreline.
Run python tools/terrain.py [local GeoTIFF], requires numpy and Pillow.
"""

import hashlib, io, json, sys
from pathlib import Path
from urllib.request import urlopen
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
info = json.loads((ROOT / "tools/dem.json").read_text())
src = (
    Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urlopen(info["url"], timeout=50).read()
)
if hashlib.sha256(src).hexdigest() != info["sha256_tif"]:
    raise ValueError("Source changed. Verify extent, spacing and licence before updating.")
raster = np.asarray(Image.open(io.BytesIO(src)), float)
assert list(raster.shape) == info["shape"] and np.isfinite(raster).all()
old = (np.fromfile(ROOT / "terrain.bin", np.uint8).reshape(513, 385).astype(float) - 12) / 5
# 129 x 97 at 4 m. Last row and column also match the old grid.
Z, X = np.mgrid[0:385:4, 64:577:4]
base = old[240:337, 176:305]


def sample(x, z):
    u = (x - info["x0"]) / info["dx"]
    v = (z - info["z0"]) / info["dz"]
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    a, b = u - i, v - j
    return (1 - b) * ((1 - a) * raster[j, i] + a * raster[j, i + 1]) + b * (
        (1 - a) * raster[j + 1, i] + a * raster[j + 1, i + 1]
    )


def distance(a, b):
    x, z = a
    dx, dz = b[0] - x, b[1] - z
    t = np.clip(((X - x) * dx + (Z - z) * dz) / max(0.0001, dx * dx + dz * dz), 0, 1)
    return np.hypot(X - x - t * dx, Z - z - t * dz)


# Approximate local datum: align the DEM river sample to v1 water y=-0.4.
datum = 4.68
dem = sample(X, Z) - datum
# Depress the water interior for rendering only, never infer bathymetry.
ring = json.loads((ROOT / "park.json").read_text())["water"][0]
inside = np.zeros_like(X, bool)
bank = np.full(X.shape, np.inf)
for a, b in zip(ring, ring[1:] + ring[:1]):
    bank = np.minimum(bank, distance(a, b))
    if b[1] != a[1]:
        inside ^= ((a[1] > Z) != (b[1] > Z)) & (
            X < a[0] + (Z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])
        )
wet = np.where(inside, -0.4 - np.clip(bank * 0.17, 0.14, 1.6), np.maximum(dem, -0.22))
# Change only the walk and its view corridor. No new hills outside the slice.
route = [
    (150, 73),
    (222, 98),
    (228, 196),
    (220, 236),
    (225, 267),
    (360, 292),
    (480, 308),
    (502, 312),
]
d = np.minimum.reduce([distance(a, b) for a, b in zip(route, route[1:])])
edge = np.minimum.reduce([X - 64, 576 - X, Z, 384 - Z])
t = np.clip(np.minimum((91 - d) / 44, edge / 36), 0, 1)
result = base + (wet - base) * t * t * (3 - 2 * t)
packed = np.rint(result * 100).astype("<i2")
assert np.max(abs(result - packed / 100)) <= 0.00501
assert np.allclose(packed[edge == 0] / 100, base[edge == 0])
packed.tofile(ROOT / "relief.bin")
# Evaluate transfer back at the source cell centres using the same triangulation as H.
zz, xx = np.indices(raster.shape)
cx = info["x0"] + xx * info["dx"]
cz = info["z0"] + zz * info["dz"]
u = (cx - 64) / 4
v = cz / 4
i = np.clip(np.floor(u).astype(int), 0, 127)
j = np.clip(np.floor(v).astype(int), 0, 95)
a = u - i
b = v - j


def ground(data):
    return np.where(
        a + b <= 1,
        data[j, i] * (1 - a - b) + a * data[j, i + 1] + b * data[j + 1, i],
        data[j + 1, i + 1] * (a + b - 1) + data[j, i + 1] * (1 - b) + data[j + 1, i] * (1 - a),
    )


valid = (t == 1) & ~inside & (bank > 8)
use = (
    (a >= 0)
    & (b >= 0)
    & (a <= 1)
    & (b <= 1)
    & valid[j, i]
    & valid[j + 1, i]
    & valid[j, i + 1]
    & valid[j + 1, i + 1]
)
for label, data in [("prior", base), ("new", packed / 100)]:
    diff = (ground(data) + datum - raster)[use]
    print(
        label,
        len(diff),
        "RMSE vs source",
        round(np.mean(diff**2) ** 0.5, 3),
        "max",
        round(abs(diff).max(), 3),
    )
for x, z in [(220, 236), (480, 305), (379, 294.6), (224, 98), (234.3, 71), (211.5, 125.5)]:
    print(x, z, "source", round(sample(x, z), 3))

# Optional second argument: original NSW comparison GeoTIFF from the research
# branch. Read the returned extent, as the server adjusted the requested aspect.
# This independent product comparison never contributes heights to the scene.
if len(sys.argv) > 2:
    nsw = Image.open(sys.argv[2])
    nsw_data = np.asarray(nsw, dtype="<f4")
    assert hashlib.sha256(nsw_data.tobytes()).hexdigest() == (
        "f2b9ad9021464676d5718f46aab09b4e61865154f6ab94da69789d7ee8785af0"
    )
    _, _, _, lon, lat, _ = nsw.tag_v2[33922]
    dx, dy, _ = nsw.tag_v2[33550]
    # Compare at the same 1,507 GA centres, using pixel centre coordinates.
    uu = (150.995 + cx[use] / 92500 - lon) / dx - 0.5
    vv = (lat + 33.81 + cz[use] / 111000) / dy - 0.5
    ii, jj = np.floor(uu).astype(int), np.floor(vv).astype(int)
    assert (
        ii.min() >= 0 and jj.min() >= 0 and ii.max() + 1 < nsw.width and jj.max() + 1 < nsw.height
    )
    f, g = uu - ii, vv - jj
    nsw_heights = (
        (1 - f) * (1 - g) * nsw_data[jj, ii]
        + f * (1 - g) * nsw_data[jj, ii + 1]
        + (1 - f) * g * nsw_data[jj + 1, ii]
        + f * g * nsw_data[jj + 1, ii + 1]
    )
    for label, data in [("prior", base), ("new", packed / 100)]:
        diff = ground(data)[use] + datum - nsw_heights
        centered = diff - diff.mean()
        print(
            label,
            len(diff),
            "vs NSW: mean, RMS, centered RMS, p95 abs., max abs.",
            np.round(
                [
                    diff.mean(),
                    np.mean(diff**2) ** 0.5,
                    np.mean(centered**2) ** 0.5,
                    np.percentile(abs(diff), 95),
                    max(abs(diff)),
                ],
                3,
            ),
        )
