"""Build runtime data for Parramatta Park v2 from raw open datasets.

Inputs  (parramatta-park-v2/data/raw): NSW 5 m DEM exports, OSM Overpass JSON, NSW hydrography, canopy raster.
Outputs (parramatta-park-v2/data):     terrain_*.bin, features.json, splat_slice.png, ground_park.jpg, trees.json

Local frame (same as v1): x = metres east, z = metres south of 150.995 E, 33.81 S. One unit = one metre.
Run: python3 tools/v2/build_slice.py
"""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = 'parramatta-park-v2/data'
RAW = f'{ROOT}/raw'
LON0, LAT0 = 150.995, -33.81
KX = 111320 * math.cos(math.radians(33.81)); KZ = 110950
xz = lambda lon, lat: (round((lon - LON0) * KX, 2), round((LAT0 - lat) * KZ, 2))
WATER = 4.45          # m AHD, median DEM inside NSW HydroArea polygon in the slice (see docs/GEOGRAPHIC_DATA_SOURCES.md)
BED = WATER - 1.6     # carved bed depth under the water plane (procedural; no bathymetry available)

def load_dem(name):
    m = json.load(open(f'{RAW}/{name}.json'))
    a = np.fromfile(f'{RAW}/{name}.f32', 'float32').reshape(m['shape'])
    a = np.where(a < -100, np.nan, a)
    if np.isnan(a).any():
        a = np.where(np.isnan(a), np.nanmedian(a), a)
    return a.astype('float64'), m

def poly_mask(shape, meta, rings, scale=1.0):
    H, W = shape
    img = Image.new('L', (W, H), 0); d = ImageDraw.Draw(img)
    for r in rings:
        d.polygon([((x - meta['x0']) / meta['px'] * scale, (z - meta['z0']) / meta['px'] * scale) for x, z in r], fill=255)
    return np.array(img).astype('float32') / 255

# ---------------- hydrography (river polygon) ----------------
def rings_of(geom):
    c = geom['coordinates']
    polys = [c] if geom['type'] == 'Polygon' else c
    return [[xz(p[0], p[1]) for p in poly[0]] for poly in polys]
river_rings = []
for f in json.load(open(f'{RAW}/hydro_12.geojson'))['features']:
    river_rings += rings_of(f['geometry'])
for f in json.load(open(f'{RAW}/hydro_10.geojson'))['features']:
    river_rings += rings_of(f['geometry'])

def carve(a, m):
    mk = poly_mask(a.shape, m, river_rings)
    # soft bank: blur mask so the bed ramps over ~2 cells
    img = Image.fromarray((mk * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2 if m['px'] < 3 else 0.8))
    soft = np.array(img).astype('float32') / 255
    out = a * (1 - soft) + np.minimum(a, BED) * soft
    # keep banks just above water where the photogrammetric surface sits on the water line
    out = np.where((soft < 0.15) & (out < WATER + 0.25), np.maximum(out, WATER + 0.25 - soft), out)
    return out, mk

def save_terrain(name, a, m):
    lo = float(np.floor(a.min()))
    q = np.clip(np.round((a - lo) * 100), 0, 65535).astype('<u2')
    q.tofile(f'{ROOT}/{name}.bin')
    return dict(file=f'data/{name}.bin', x0=m['x0'], z0=m['z0'], px=m['px'], w=a.shape[1], h=a.shape[0], base=lo, scale=0.01)

slice_dem, slice_m = load_dem('dem_slice')
park_dem, park_m = load_dem('dem_park')
slice_c, slice_river = carve(slice_dem, slice_m)
park_c, _ = carve(park_dem, park_m)
terrain = {'slice': save_terrain('terrain_slice', slice_c, slice_m), 'park': save_terrain('terrain_park', park_c, park_m), 'water': WATER}

# ---------------- OSM features ----------------
osm = json.load(open(f'{RAW}/osm_slice.json'))['elements']
X0, Z0, X1, Z1 = slice_m['x0'], slice_m['z0'], slice_m['x1'], slice_m['z1']
inside = lambda p: X0 - 40 <= p[0] <= X1 + 40 and Z0 - 40 <= p[1] <= Z1 + 40
WIDTH = {'primary': 12, 'secondary': 10, 'tertiary': 8, 'residential': 7, 'service': 4, 'pedestrian': 4, 'footway': 2.2,
         'cycleway': 2.6, 'path': 1.8, 'steps': 2, 'track': 3}
feat = {'paths': [], 'buildings': [], 'points': [], 'fences': [], 'areas': []}
for e in osm:
    t = e.get('tags', {}); g = e.get('geometry')
    if e['type'] == 'node':
        p = xz(e['lon'], e['lat'])
        if not inside(p): continue
        kind = (t.get('amenity') if t.get('amenity') in ('bench', 'waste_basket', 'bbq', 'picnic_table', 'drinking_water', 'toilets') else
                'tree' if t.get('natural') == 'tree' else
                'info' if t.get('tourism') == 'information' else
                'memorial' if t.get('historic') in ('memorial', 'monument') else
                'bollard' if t.get('barrier') == 'bollard' else
                'tap' if t.get('man_made') == 'water_tap' else None)
        if kind: feat['points'].append({'k': kind, 'x': p[0], 'z': p[1], 'name': t.get('name', '')})
        continue
    if not g or e['type'] != 'way': continue
    pts = [xz(q['lon'], q['lat']) for q in g]
    if not any(inside(p) for p in pts): continue
    if 'highway' in t and t['highway'] in WIDTH:
        w = float(t.get('width', WIDTH[t['highway']])) if str(t.get('width', '')).replace('.', '').isdigit() else WIDTH[t['highway']]
        feat['paths'].append({'id': e['id'], 'h': t['highway'], 's': t.get('surface', 'asphalt' if t['highway'] in ('primary', 'secondary', 'tertiary', 'residential', 'service') else 'compacted'),
                              'w': w, 'name': t.get('name', ''), 'bridge': t.get('bridge') == 'yes', 'pts': pts})
    elif 'building' in t or 'building:part' in t:
        lv = t.get('building:levels'); ht = t.get('height')
        h = float(ht) if ht and ht.replace('.', '').isdigit() else (float(lv) * 3.3 if lv and lv.replace('.', '').isdigit() else 3.5)
        feat['buildings'].append({'id': e['id'], 'name': t.get('name', ''), 'b': t.get('building', t.get('building:part')), 'h': round(h, 1),
                                  'hist': t.get('historic') == 'building', 'mat': t.get('building:material', ''), 'pts': pts})
    elif t.get('barrier') in ('fence', 'wall', 'retaining_wall', 'hedge'):
        feat['fences'].append({'k': t['barrier'], 'pts': pts})
    elif t.get('landuse') in ('grass',) or t.get('leisure') in ('garden', 'park', 'pitch', 'playground') or t.get('amenity') == 'parking':
        feat['areas'].append({'k': t.get('landuse') or t.get('leisure') or t.get('amenity'), 'pts': pts})
feat['river'] = [[(round(x, 1), round(z, 1)) for x, z in r] for r in river_rings]
feat['terrain'] = terrain
feat['slice'] = [X0, Z0, X1, Z1]
json.dump(feat, open(f'{ROOT}/features.json', 'w'), separators=(',', ':'))

# ---------------- splat map for the slice (0.5 m / px) ----------------
S = 2  # px per metre
SW, SH = int((X1 - X0) * S), int((Z1 - Z0) * S)
layers = {k: Image.new('L', (SW, SH), 0) for k in 'gravel asphalt mud leaves'.split()}
D = {k: ImageDraw.Draw(v) for k, v in layers.items()}
P = lambda pts: [((x - X0) * S, (z - Z0) * S) for x, z in pts]
SURF = {'asphalt': 'asphalt', 'concrete': 'asphalt', 'paved': 'asphalt', 'paving_stones': 'asphalt',
        'compacted': 'gravel', 'fine_gravel': 'gravel', 'gravel': 'gravel', 'unpaved': 'gravel', 'dirt': 'mud', 'ground': 'mud', 'grass': None}
for a in feat['areas']:
    if a['k'] == 'parking': D['asphalt'].polygon(P(a['pts']), fill=255)
for p in sorted(feat['paths'], key=lambda p: p['w']):
    lay = SURF.get(p['s'], 'gravel')
    if not lay: continue
    D[lay].line(P(p['pts']), fill=255, width=max(2, int(p['w'] * S)), joint='curve')
    for q in P(p['pts']): D[lay].ellipse([q[0] - p['w'] * S / 2, q[1] - p['w'] * S / 2, q[0] + p['w'] * S / 2, q[1] + p['w'] * S / 2], fill=255)
for b in feat['buildings']:  # aprons around buildings read as gravel/paving in the park
    pass
# river banks: mud band around the hydro polygon
rv = Image.new('L', (SW, SH), 0); ImageDraw.Draw(rv).polygon(P(river_rings[0]), fill=255)
for r in river_rings[1:]: ImageDraw.Draw(rv).polygon(P(r), fill=255)
band = rv.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(4))
layers['mud'] = Image.fromarray(np.maximum(np.array(layers['mud']), np.array(band)))
# soften edges a touch (keeps path edges crisp at 0.5 m)
out = np.stack([np.array(layers[k].filter(ImageFilter.GaussianBlur(0.7))) for k in 'gravel asphalt mud leaves'.split()], -1)
Image.fromarray(out.astype('uint8'), 'RGBA').save(f'{ROOT}/splat_slice.png', optimize=False)
print('terrain', terrain); print({k: len(v) for k, v in feat.items() if isinstance(v, list)})
