"""Round 3: Greater Sydney Tree Canopy Cover 2022 (NSW DPHI, CC BY) raster export for tree placement."""
import json, math, os, time, urllib.request, urllib.parse, traceback
OUT = 'parramatta-park-v2/data/raw'; os.makedirs(OUT, exist_ok=True)
LON0, LAT0 = 150.995, -33.81
KX = 111320 * math.cos(math.radians(33.81)); KZ = 110950
def ll(x, z): return LON0 + x / KX, LAT0 - z / KZ
def get(url, timeout=180):
    req = urllib.request.Request(url, headers={'User-Agent': 'parramatta-park-v2-fetch (github.com/jktaruc/offline-games)'})
    with urllib.request.urlopen(req, timeout=timeout) as r: return r.read()
log = {}
BASE = 'https://mapprod2.environment.nsw.gov.au/arcgis/rest/services/UHGC/Greater_Syd_Tree_Canopy_Cover_2022/MapServer'
try:
    info = json.loads(get(BASE + '?f=json')); json.dump(info, open(f'{OUT}/canopy_service_info.json', 'w'), indent=1)
    log['layers'] = [(l['id'], l['name']) for l in info.get('layers', [])]; log['copyright'] = info.get('copyrightText')
except Exception as e: log['info'] = repr(e); traceback.print_exc()
def export(name, x0, z0, x1, z1, px, layers=''):
    w0, n0 = ll(x0, z0); e1, s1 = ll(x1, z1)
    W, H = int((x1 - x0) / px), int((z1 - z0) / px)
    q = dict(bbox=f'{w0},{s1},{e1},{n0}', bboxSR=4326, imageSR=4326, size=f'{W},{H}', format='png32', transparent='true', dpi=96, f='image')
    if layers: q['layers'] = layers
    raw = get(BASE + '/export?' + urllib.parse.urlencode(q)); open(f'{OUT}/{name}.png', 'wb').write(raw)
    json.dump(dict(x0=x0, z0=z0, x1=x1, z1=z1, px=px, size=[W, H], layers=layers, source=BASE, fetched=time.strftime('%Y-%m-%d')), open(f'{OUT}/{name}.json', 'w'), indent=1)
    return f'{len(raw)} bytes {W}x{H}'
for nm, args in [('canopy_slice', (40, -60, 680, 460, 0.5)), ('canopy_park', (-640, -960, 900, 1090, 2))]:
    try: log[nm] = export(nm, *args)
    except Exception as e: log[nm] = 'FAILED ' + repr(e)[:300]; traceback.print_exc()
try:
    lg = json.loads(get(BASE + '/legend?f=json')); json.dump(lg, open(f'{OUT}/canopy_legend.json', 'w'))
    log['legend'] = [[(x.get('label'), x.get('imageData', '')[:0]) for x in l.get('legend', [])] for l in lg.get('layers', [])]
except Exception as e: log['legend'] = repr(e)
json.dump(log, open(f'{OUT}/fetch_log3.json', 'w'), indent=1); print(json.dumps(log, indent=1))
