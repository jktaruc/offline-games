"""Fetch open datasets for Parramatta Park v2 (runs on GitHub Actions).
Local frame: x metres east, z metres south of 150.995 E, 33.81 S (same as v1)."""
import json, math, os, sys, time, urllib.request, urllib.parse, traceback
OUT = 'parramatta-park-v2/data/raw'
os.makedirs(OUT, exist_ok=True)
LON0, LAT0 = 150.995, -33.81
KX = 111320 * math.cos(math.radians(33.81)); KZ = 110950
def ll(x, z): return LON0 + x / KX, LAT0 - z / KZ
log = {}
def get(url, data=None, timeout=180):
    req = urllib.request.Request(url, data=data, headers={'User-Agent': 'parramatta-park-v2-fetch (github.com/jktaruc/offline-games)'})
    with urllib.request.urlopen(req, timeout=timeout) as r: return r.read()
def step(name, fn):
    try: log[name] = fn() or 'ok'
    except Exception as e: log[name] = 'FAILED: ' + repr(e)[:400]; traceback.print_exc()

def dem(name, x0, z0, x1, z1, px):
    import numpy as np, tifffile, io
    w0, n0 = ll(x0, z0); e1, s1 = ll(x1, z1)
    W, Hh = int((x1 - x0) / px), int((z1 - z0) / px)
    base = 'https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_5M_Elevation/ImageServer/exportImage'
    q = dict(bbox=f'{w0},{s1},{e1},{n0}', bboxSR=4326, imageSR=4326, size=f'{W},{Hh}', format='tiff', pixelType='F32',
             interpolation='RSP_BilinearInterpolation', noData='-9999', f='image')
    raw = get(base + '?' + urllib.parse.urlencode(q))
    open(f'{OUT}/{name}.tif', 'wb').write(raw)
    a = tifffile.imread(io.BytesIO(raw)).astype('float32')
    meta = dict(source='NSW Spatial Services NSW_5M_Elevation ImageServer', x0=x0, z0=z0, x1=x1, z1=z1, px=px,
                shape=list(a.shape), min=float(a[a > -1000].min()), max=float(a.max()), bbox_lonlat=[w0, s1, e1, n0],
                fetched=time.strftime('%Y-%m-%d'))
    a.tofile(f'{OUT}/{name}.f32'); json.dump(meta, open(f'{OUT}/{name}.json', 'w'), indent=1)
    return meta

def services():
    r = {}
    for folder in ['public', 'Elevation', '']:
        try: r[folder or 'root'] = json.loads(get(f'https://maps.six.nsw.gov.au/arcgis/rest/services/{folder}?f=json'))
        except Exception as e: r[folder or 'root'] = repr(e)
    json.dump(r, open(f'{OUT}/nsw_services_index.json', 'w'), indent=1)
    try:
        info = json.loads(get('https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_5M_Elevation/ImageServer?f=json'))
        json.dump({k: info.get(k) for k in ['description', 'copyrightText', 'pixelSizeX', 'spatialReference', 'extent', 'serviceDescription']},
                  open(f'{OUT}/nsw_5m_service_info.json', 'w'), indent=1)
    except Exception as e: return repr(e)

def osm(name, x0, z0, x1, z1):
    w, n = ll(x0, z0); e, s = ll(x1, z1)
    q = f'[out:json][timeout:120];(nwr({s},{w},{n},{e}););out body geom;'
    for ep in ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']:
        try:
            raw = get(ep, data=urllib.parse.urlencode({'data': q}).encode()); break
        except Exception as ex: err = ex
    else: raise err
    open(f'{OUT}/{name}.json', 'wb').write(raw)
    return f'{len(raw)} bytes'

WANT = {  # role: candidate Poly Haven ids, first that exists wins
 'grass': ['grass_path_3', 'sparse_grass', 'aerial_grass_rock', 'grass_medium_01', 'leafy_grass'],
 'lawn_leaves': ['forest_leaves_02', 'brown_mud_leaves_01', 'forest_leaves_04'],
 'gravel': ['gravel_concrete_03', 'gravelly_sand', 'gravel_floor_02', 'coast_sand_rocks_02', 'gravel_road'],
 'asphalt': ['asphalt_02', 'asphalt_track', 'asphalt_04', 'asphalt_01'],
 'brick': ['red_brick_03', 'red_brick', 'brick_wall_006', 'red_bricks_04', 'brick_wall_001'],
 'sandstone': ['sandstone_blocks_08', 'castle_brick_07', 'sandstone_brick_wall_01', 'stone_brick_wall_001', 'rough_block_wall'],
 'plaster': ['white_plaster_02', 'beige_wall_001', 'painted_plaster_wall', 'plastered_wall_04'],
 'roof_slate': ['roof_slates_02', 'roof_slates_03', 'slate_roof_tiles', 'grey_roof_tiles'],
 'roof_shingle': ['wood_shingles', 'roof_tiles_14', 'clay_roof_tiles_02'],
 'timber': ['painted_wood_planks', 'wood_planks', 'wood_planks_grey'],
 'bark_gum': ['bark_platanus', 'bark_willow_02', 'bark_brown_02', 'tree_bark_03'],
 'riverbank': ['brown_mud_02', 'brown_mud_rocks_01', 'muddy_ground', 'coast_sand_01'],
}
def polyhaven():
    allt = json.loads(get('https://api.polyhaven.com/assets?t=textures'))
    idx = {k: {'c': v.get('categories'), 't': v.get('tags')} for k, v in allt.items()}
    json.dump(idx, open(f'{OUT}/polyhaven_index.json', 'w'))
    td = 'parramatta-park-v2/assets/tex'; os.makedirs(td, exist_ok=True); chosen = {}
    for role, cands in WANT.items():
        pid = next((c for c in cands if c in allt), None)
        if not pid:
            kw = role.split('_')[0]; pid = next((k for k in allt if kw in k), None)
        if not pid: chosen[role] = None; continue
        files = json.loads(get(f'https://api.polyhaven.com/files/{pid}'))
        got = {}
        for mapn in ['Diffuse', 'nor_gl', 'Rough', 'AO', 'arm']:
            try:
                u = files[mapn]['1k']['jpg']['url']; open(f'{td}/{role}_{mapn.lower()}.jpg', 'wb').write(get(u)); got[mapn] = u
            except Exception: pass
        chosen[role] = {'id': pid, 'files': got, 'licence': 'CC0', 'page': f'https://polyhaven.com/a/{pid}'}
    json.dump(chosen, open(f'{OUT}/polyhaven_chosen.json', 'w'), indent=1)
    return {k: (v or {}).get('id') for k, v in chosen.items()}

step('services', services)
step('dem_slice_2m', lambda: dem('dem_slice', 40, -60, 680, 460, 2))
step('dem_park_5m', lambda: dem('dem_park', -640, -960, 900, 1090, 5))
step('osm_slice', lambda: osm('osm_slice', 40, -60, 680, 460))
step('polyhaven', polyhaven)
json.dump(log, open(f'{OUT}/fetch_log.json', 'w'), indent=1)
print(json.dumps(log, indent=1))
