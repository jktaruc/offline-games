"""Write data/manifest.json (sizes for real progress + offline cache list) and stamp build id + landmarks into index.html."""
import json, os, hashlib, sys
R = 'parramatta-park-v3'
files = {}
for d in ['data', 'assets', 'js']:
    for root, _, fs in os.walk(f'{R}/{d}'):
        if '/raw' in root: continue
        for f in fs:
            p = os.path.join(root, f)[len(R) + 1:]
            if p.endswith(('.json', '.bin', '.png', '.jpg', '.glb', '.js')) and p != 'data/manifest.json': files[p] = os.path.getsize(f'{R}/{p}')
h = hashlib.sha1()
for p in sorted(files): h.update(open(f'{R}/{p}', 'rb').read())
src = open('tools/v3/index.template.html').read()
h.update(src.encode()); build = sys.argv[1] if len(sys.argv) > 1 else h.hexdigest()[:10]
json.dump({'build': build, 'files': files}, open(f'{R}/data/manifest.json', 'w'), indent=0)
lm = open(f'{R}/data/landmarks.json').read()
open(f'{R}/index.html', 'w').write(src.replace('/*LANDMARKS*/', lm).replace('/*BUILD*/', build))
print('build', build, 'files', len(files), 'bytes', sum(files.values()))
