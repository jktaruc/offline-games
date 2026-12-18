"""Build runtime data for Parramatta Park v2 from raw open datasets.

Inputs  (parramatta-park-v3/data/raw): NSW 5 m DEM exports, OSM Overpass JSON, NSW hydrography, canopy raster.
Outputs (parramatta-park-v3/data):     terrain_*.bin, features.json, splat_slice.png, ground_park.jpg, trees.json

Local frame (same as v1): x = metres east, z = metres south of 150.995 E, 33.81 S. One unit = one metre.
Run: python3 tools/v3/build_slice.py
"""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = 'parramatta-park-v3/data'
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
# reference-based: broad gravel carriage forecourt in front of Old Government House (photographs; not in OSM)
F0x, F0z, fx_, fz_, nx_, nz_ = 229.3, 229.0, -0.278, 0.961, 0.961, 0.278
fore = []
for k in range(0, 41):
    t = k / 40 * 2 * math.pi
    a_ = 10.5 + 17.5 * math.cos(t); d_ = 1.0 + 11.0 * (1 + math.sin(t)) / 2 * 1.0 + 0.0
    fore.append((F0x + fx_ * a_ + nx_ * d_, F0z + fz_ * a_ + nz_ * d_))
D['gravel'].polygon(P(fore), fill=255)
# river banks: mud band around the hydro polygon
rv = Image.new('L', (SW, SH), 0); ImageDraw.Draw(rv).polygon(P(river_rings[0]), fill=255)
for r in river_rings[1:]: ImageDraw.Draw(rv).polygon(P(r), fill=255)
band = rv.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(4))
layers['mud'] = Image.fromarray(np.maximum(np.array(layers['mud']), np.array(band)))
# soften edges a touch (keeps path edges crisp at 0.5 m)
out = np.stack([np.array(layers[k].filter(ImageFilter.GaussianBlur(0.7))) for k in 'gravel asphalt mud leaves'.split()], -1)
Image.fromarray(out.astype('uint8'), 'RGBA').save(f'{ROOT}/splat_slice.png', optimize=False)
print('terrain', terrain); print({k: len(v) for k, v in feat.items() if isinstance(v, list)})

# =====================================================================================
# Trees: reference-informed procedural placement (NOT surveyed tree positions).
#  - density guided by Greater Sydney Tree Canopy 2022 (% canopy per modified mesh block)
#  - exclusions from OSM paths/buildings, NSW hydro river polygon, v1 whole-park OSM roads/surfaces
#  - documented heritage vista kept open: George St axis between Old Government House and the gatehouse
#  - OSM natural=tree nodes kept at their mapped positions
# =====================================================================================
import random
random.seed(1885)
V1 = json.load(open(f'{ROOT}/park_v1.json'))
cmeta = json.load(open(f'{RAW}/canopy_park.json'))
can = np.array(Image.open(f'{RAW}/canopy_park.png').convert('RGB')).astype(int)
PCT = {(34, 102, 51): .45, (74, 135, 89): .35, (118, 168, 130): .25, (167, 207, 180): .15, (255, 235, 191): .06, (178, 178, 178): 0}
def canopy_at(x, z):
    i = int((z - cmeta['z0']) / cmeta['px']); j = int((x - cmeta['x0']) / cmeta['px'])
    if not (0 <= i < can.shape[0] and 0 <= j < can.shape[1]): return 0
    c = tuple(can[i, j]); return min(PCT.items(), key=lambda kv: sum((a - b) ** 2 for a, b in zip(kv[0], c)))[1]
def pip(x, z, ring):
    f = False; n = len(ring)
    for i in range(n):
        (a, b), (c, d) = ring[i], ring[i - 1]
        if (b > z) != (d > z) and x < (c - a) * (z - b) / (d - b) + a: f = not f
    return f
def seg_d(px, pz, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = dx * dx + dz * dz or 1
    t = max(0, min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L)); return math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz)
# exclusion raster at 1 m over the whole park DEM extent (cheap lookups)
EX0, EZ0, EW, EH = park_m['x0'], park_m['z0'], int(park_m['x1'] - park_m['x0']), int(park_m['z1'] - park_m['z0'])
ex = Image.new('L', (EW, EH), 0); ed = ImageDraw.Draw(ex)
E = lambda pts: [(x - EX0, z - EZ0) for x, z in pts]
for r in river_rings: ed.polygon(E(r), fill=255); ed.line(E(r + r[:1]), fill=255, width=6)
for p in feat['paths']: ed.line(E(p['pts']), fill=255, width=int(p['w'] + 5))
for b in feat['buildings']: ed.polygon(E(b['pts']), fill=255); ed.line(E(b['pts'] + b['pts'][:1]), fill=255, width=9)
for a, w in V1['roads']: ed.line(E(a), fill=255, width=int(w + 5))
for a in V1['tracks']: ed.line(E(a), fill=255, width=8)
for a, h in V1['buildings']: ed.polygon(E(a), fill=255); ed.line(E(a + a[:1]), fill=255, width=9)
for i, a in enumerate(V1['surfaces']): ed.polygon(E(a), fill=255)        # sports surfaces / ovals stay open
for a in V1['water']: ed.polygon(E(a), fill=255)
ed.line(E(V1['creek']), fill=255, width=5)
# open heritage vista: OGH portico -> George St gatehouse, 50 m wide, plus the carriage loop lawn in front of the house
ax0, ax1 = (229, 238), (478, 305)
exa = np.array(ex)
ys, xs = np.mgrid[0:EH:1, 0:EW:1]
def open_corridor(a, b, half):
    global exa
    X = xs + EX0; Z = ys + EZ0; dx, dz = b[0] - a[0], b[1] - a[1]; L = dx * dx + dz * dz
    t = np.clip(((X - a[0]) * dx + (Z - a[1]) * dz) / L, 0, 1); d = np.hypot(a[0] + dx * t - X, a[1] + dz * t - Z)
    exa = np.where(d < half, 255, exa)
open_corridor(ax0, ax1, 24)
excl = lambda x, z: not (0 <= x - EX0 < EW and 0 <= z - EZ0 < EH) or exa[int(z - EZ0), int(x - EX0)] > 0
in_park = lambda x, z: any(pip(x, z, r) for r in V1['park'])
trees = []
for e in feat['points']:
    if e['k'] == 'tree': trees.append([round(e['x'], 1), round(e['z'], 1), 1, 1.0, round(random.random() * 6.28, 2), 1])  # last flag: OSM-mapped
cell = 7.5; grid = {}
def ok_spacing(x, z, r):
    gx, gz = int(x // cell), int(z // cell)
    for i in range(gx - 2, gx + 3):
        for j in range(gz - 2, gz + 3):
            for (u, v, rr) in grid.get((i, j), []):
                if math.hypot(u - x, v - z) < (r + rr) * 0.85: return False
    return True
for t in trees: grid.setdefault((int(t[0] // cell), int(t[1] // cell)), []).append((t[0], t[1], 5))
cands = 0
for _ in range(180000):
    x = random.uniform(-640, 900); z = random.uniform(-960, 1090)
    inside_slice = X0 <= x <= X1 and Z0 <= z <= Z1
    if not in_park(x, z) and not (inside_slice and canopy_at(x, z) > 0.3): continue
    if excl(x, z): continue
    c = canopy_at(x, z)
    driver = min(polyD for polyD in [min((seg_d(x, z, r[i], r[i - 1]) for r in river_rings for i in range(0, len(r), 3)), default=999)])
    riparian = driver < 35
    p_acc = c * (1.25 if riparian else 0.6)
    if random.random() > p_acc: continue
    u = random.random()
    if riparian: typ = 3 if u < .45 else (1 if u < .8 else 0)
    else:
        near_ogh = math.hypot(x - 215, z - 240) < 140
        typ = 2 if (near_ogh and u < .14) else (0 if u < .48 else (1 if u < .85 else 3))
    if typ == 0 and random.random() < (0.6 if riparian else 0.4): typ = 4      # forest red gum (spreading) on the flats
    r = [7, 5.5, 10, 4.5, 9][typ]
    if not ok_spacing(x, z, r): continue
    grid.setdefault((int(x // cell), int(z // cell)), []).append((x, z, r))
    trees.append([round(x, 1), round(z, 1), typ, round(random.uniform(.8, 1.2), 2), round(random.random() * 6.28, 2), 0])
json.dump({'types': ['gum_tall', 'gum_med', 'fig', 'paperbark', 'gum_spread'], 'classification': 'procedural approximation (canopy-density guided)',
           'trees': trees}, open(f'{ROOT}/trees.json', 'w'), separators=(',', ':'))
print('trees', len(trees), 'in slice', sum(1 for t in trees if X0 <= t[0] <= X1 and Z0 <= t[1] <= Z1))

# leaf litter channel under slice trees
sp = np.array(Image.open(f'{ROOT}/splat_slice.png')).astype('float32')
lit = Image.new('L', (SW, SH), 0); ld = ImageDraw.Draw(lit)
for x, z, typ, s, rot, f in trees:
    if X0 - 15 <= x <= X1 + 15 and Z0 - 15 <= z <= Z1 + 15:
        r = [5.5, 4.5, 8, 3.5, 7.5][typ] * s * S
        cx, cz = (x - X0) * S, (z - Z0) * S; ld.ellipse([cx - r, cz - r, cx + r, cz + r], fill=170)
lit = np.array(lit.filter(ImageFilter.GaussianBlur(6))).astype('float32')
sp[..., 3] = np.maximum(sp[..., 3], lit * (1 - np.maximum(sp[..., 0], sp[..., 1]) / 255))
Image.fromarray(sp.astype('uint8'), 'RGBA').save(f'{ROOT}/splat_slice.png')

# outer-park ground albedo (2.5 m/px) painted from v1 OSM extract (ODbL) — used only outside the slice
G = 0.4; GW, GH = int(EW * G), int(EH * G)
gi = Image.new('RGB', (GW, GH), (150, 146, 128)); gd = ImageDraw.Draw(gi)
Gp = lambda pts: [((x - EX0) * G, (z - EZ0) * G) for x, z in pts]
for a in V1['park']: gd.polygon(Gp(a), fill=(112, 128, 74))
for i, a in enumerate(V1['surfaces']): gd.polygon(Gp(a), fill=[(104, 136, 70), (104, 136, 70), (190, 170, 130), (100, 125, 66), (140, 142, 140), (170, 160, 140)][i])
for a in V1['tracks']: gd.line(Gp(a), fill=(160, 150, 130), width=2)
for a, w in V1['roads']: gd.line(Gp(a), fill=(128, 128, 126) if w > 4 else (196, 180, 140), width=max(1, int(w * G)))
for a, h in V1['buildings']: gd.polygon(Gp(a), fill=(150, 146, 140))
for a in V1['water']: gd.polygon(Gp(a), fill=(62, 84, 70))
for r in river_rings: gd.polygon(Gp(r), fill=(62, 84, 70))
gd.line(Gp(V1['creek']), fill=(70, 90, 72), width=3)
for x, z, typ, s, rot, f in trees:
    r = [5.5, 4.5, 8, 3.5, 7.5][typ] * s * G; gd.ellipse([(x - EX0) * G - r, (z - EZ0) * G - r, (x - EX0) * G + r, (z - EZ0) * G + r], fill=(78, 92, 56))
gi = gi.filter(ImageFilter.GaussianBlur(0.6)); gi.save(f'{ROOT}/ground_park.jpg', quality=84)
json.dump(dict(x0=EX0, z0=EZ0, w=EW, h=EH, scale=G), open(f'{ROOT}/ground_park.json', 'w'))
