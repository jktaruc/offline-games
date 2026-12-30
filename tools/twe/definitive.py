#!/usr/bin/env python3
"""Version Through Wild Eyes (Definitive Edition, through-wild-eyes-definitive/) for deployment.

Writes through-wild-eyes-definitive/manifest.json (own files plus the shared v3 world files to precache) and stamps the build id
into index.html. The build id hashes this game's files and the Definitive Edition id, so the offline cache refreshes when either
one changes. Run from the repository root:  python3 tools/twe/definitive.py
"""
import hashlib, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
G, V3 = ROOT / 'through-wild-eyes-definitive', ROOT / 'parramatta-park-v3'
v3m = json.loads((V3 / 'data' / 'manifest.json').read_text())
own = sorted(str(p.relative_to(G)) for p in (G / 'js').rglob('*.js')) + ['eyes.webp','wildlife.webp']
# Optional local vegetation atlases. Include their bytes in the existing build hash and offline manifest.
own += sorted(str(p.relative_to(G)) for p in (G / 'js/ronin-vegetation').glob('*.webp'))
shared_code = sorted('../parramatta-park-v3/' + str(p.relative_to(V3)) for p in (V3 / 'js').rglob('*.js')
                     if p.name in {'park.js', 'world.js', 'landmarks.js', 'vegetation.js', 'player.js', 'audio.js', 'sun.js', 'three-bundle.min.js'})
shared_assets = sorted('../parramatta-park-v3/' + p for p in v3m['files'] if p.startswith(('data/', 'assets/')) and not p.startswith('data/raw'))
idx = G / 'index.html'
html = re.sub(r"var BUILD='[^']*'", "var BUILD='dev'", idx.read_text())
# Every import between this game's own modules carries ?v=<build>, so a browser or offline cache can never mix files
# from two builds (an old cached movement.js with a new companions.js stops the game starting). Shared v3 modules stay
# unversioned: each must keep a single URL, or the page would load two copies of three.js.
OWN_IMPORT = re.compile(r"""(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}/[^'"]*?\.js)(?:\?v=\w+)?\2""")
def stamp(text, v):
    def one(m):
        if 'parramatta-park-v3' in m.group(3): return m.group(0)
        return m.group(1) + m.group(2) + m.group(3) + ('?v=' + v if v else '') + m.group(2)
    return OWN_IMPORT.sub(one, text)
src = {p: stamp((G / p).read_text(), '') for p in own if p.endswith('.js')}
h = hashlib.sha1(v3m['build'].encode())
for p in own: h.update(src[p].encode() if p in src else (G / p).read_bytes())
for p in shared_code: h.update((G / p).resolve().read_bytes())
h.update(html.encode()); h.update((G / 'sw.js').read_bytes())
build = h.hexdigest()[:10]
(G / 'manifest.json').write_text(json.dumps({'build': build, 'files': own, 'shared': {'build': v3m['build'], 'code': shared_code, 'assets': shared_assets}}, indent=1))
idx.write_text(html.replace("var BUILD='dev'", f"var BUILD='{build}'"))
for p in src: (G / p).write_text(stamp(src[p], build))
print('build', build, 'own', len(own), 'shared code', len(shared_code), 'shared assets', len(shared_assets))
