"""Regenerate a worker revision and optionally stage only playable files."""
from pathlib import Path
import base64, hashlib, json, re, shutil, sys
game = Path(__file__).resolve().parents[1]
park = game.parent / "parramatta-park-v2"
worker = game / "sw.js"
text = worker.read_text()
clean = re.sub('^const name = .*?;$', 'const name = "dev-input2";', text, flags=re.M)
clean = re.sub('^const hashes = .*?;$', 'const hashes = {};', clean, flags=re.M)
runtime = sorted(p for p in game.iterdir() if p.suffix in [".js",".css",".webp",".html"] and p!=worker)
files = {"./" if f.name=="index.html" else f.name:f for f in runtime}
font = "../wild-parramatta-park/barlow.ttf"
files[font]=game/font
for name in ("park.json outlines.json terrain.bin relief.bin profiles.json groves.json context.bin "
             "three.min.js landscape.js vegetation.js heritage.js").split():
    files["../"+park.name+"/"+name]=park/name
for f in sorted((park/"materials").glob("*.webp")):
    files["../"+park.name+"/materials/"+f.name]=f
def digest(p):
    return base64.b64encode(hashlib.sha256(p.read_bytes()).digest()).decode()
manifest = json.dumps({k:digest(v) for k,v in files.items()},separators=(",",":"))
release = hashlib.sha256((clean+manifest).encode()).hexdigest()[:16]
output = clean.replace('"dev-input2"',f'"{release}-input2"').replace("const hashes = {};",f"const hashes = {manifest};")
if "--check" in sys.argv:
    assert text == output, "Refresh the preview worker with python tests/release.py"
else:
    worker.write_text(output)
if "--stage" in sys.argv:
    target = Path(sys.argv[sys.argv.index("--stage")+1]).resolve()
    assert target.name=="through-wild-eyes-beta"
    target.mkdir(exist_ok=True)
    for key,src in files.items():
        if key.startswith("../"):
            assert digest(target/key)==digest(src), "Shared park asset changed: "+key
    for f in [*runtime,worker]:
        shutil.copyfile(f,target/f.name)
print(release,len(files),"assets",sum(f.stat().st_size for f in files.values()),"bytes")
