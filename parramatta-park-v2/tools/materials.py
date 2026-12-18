"""Pack CC0 Poly Haven sources for WebGL. Pass a local cache of *_diff_1k and *_nor_gl_1k JPEGs.
Decode diffuse to sRGB in the browser and sample normal maps as data.
"""

import sys
from pathlib import Path
from PIL import Image
import numpy as np

root = Path(__file__).resolve().parents[1] / "materials"
for name in (
    "grass_ground",
    "sandy_gravel",
    "asphalt_01",
    "brick_wall_005",
    "roof_slates_02",
    "bark_bluegum",
    "plastered_wall_02",
):
    for normal in [False, True] if name in ("brick_wall_005", "roof_slates_02") else [False]:
        output = name + ("_nor" if normal else "")
        src = Path(sys.argv[1]) / (name + ("_nor_gl_1k.jpg" if normal else "_diff_1k.jpg"))
        if not src.exists():
            src = src.with_name(output + ".jpg")
        im = Image.open(src).convert("RGB").resize((512, 512), Image.Resampling.LANCZOS)
        if normal:
            field = np.asarray(im) / 127.5 - 1
            field /= np.maximum(0.0001, np.linalg.norm(field, axis=-1, keepdims=True))
            im = Image.fromarray(np.rint((field + 1) * 127.5).astype("uint8"))
        im.save(root / (output + ".webp"), quality=85 if normal else 78, method=5)
