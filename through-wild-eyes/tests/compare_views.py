"""Quantify a visual review. Compare only identical flight states and camera locations."""
import json
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / "docs" / "visual-review"
def contrast(directory):
    image = Image.open(root / directory / "glide.jpg").convert("RGB")
    assert image.size == (864, 486)
    def linear(c):
        u = c / 255
        return u/12.92 if u <= .04045 else ((u+.055)/1.055)**2.4
    def patch(x, y):
        values = [sum(linear(c)*w for c, w in zip(image.getpixel((i,j)), (.2126,.7152,.0722)))
                  for i in range(x-5,x+6) for j in range(y-5,y+6)]
        return sum(values)/len(values)+.05
    for x in [370,494]:
        a, b = patch(x,229), patch(x,189)
        yield round(max(a/b,b/a),2)

def data(folder):
    return {f["name"]: f for f in json.loads((root / folder / "views.json").read_text())}

candidate = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else "after"
before, after = data("before"), data(candidate)
assert before.keys() == after.keys() and len(before)==8
for name, old in before.items():
    new = after[name]
    for key in ("state","quality","eye"):
        assert old[key]==new[key], (name,key)
    print(name, old["calls"], new["calls"],old["triangles"],new["triangles"])
    assert new["calls"]<65
for folder in ["before",candidate]:
    print(folder, "wing vs background", list(contrast(folder)))
