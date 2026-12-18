"""Round 4: replacement CC0 ground textures from Poly Haven (lawn, path grit, eucalypt leaf litter)."""
import json, os, urllib.request
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'parramatta-park-v2-fetch'}), timeout=120) as r: return r.read()
td = 'parramatta-park-v2/assets/tex/raw4'; os.makedirs(td, exist_ok=True); log = {}
for pid in ['leafy_grass', 'grass_ground', 'sparse_grass', 'sandy_gravel', 'park_dirt', 'gravel_ground_01', 'dry_decay_leaves', 'brown_mud_leaves_01']:
    try:
        f = json.loads(get(f'https://api.polyhaven.com/files/{pid}')); got = []
        for m in ['Diffuse', 'nor_gl', 'arm']:
            try: open(f'{td}/{pid}_{m.lower()}.jpg', 'wb').write(get(f[m]['1k']['jpg']['url'])); got.append(m)
            except Exception as e: pass
        log[pid] = got
    except Exception as e: log[pid] = repr(e)
json.dump(log, open('parramatta-park-v2/data/raw/fetch_log4.json', 'w'), indent=1); print(log)
