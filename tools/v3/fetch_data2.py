"""Round 2: OSM (mirrors), NSW_Elevation (LiDAR) probe + 1 m export, NSW_Hydrography in slice."""
import json, math, os, time, urllib.request, urllib.parse, traceback, io
OUT = 'parramatta-park-v3/data/raw'; os.makedirs(OUT, exist_ok=True)
LON0, LAT0 = 150.995, -33.81
KX = 111320 * math.cos(math.radians(33.81)); KZ = 110950
def ll(x, z): return LON0 + x / KX, LAT0 - z / KZ
log = {}
def get(url, data=None, timeout=180):
    req = urllib.request.Request(url, data=data, headers={'User-Agent': 'parramatta-park-v3-fetch (github.com/jktaruc/offline-games)'})
    with urllib.request.urlopen(req, timeout=timeout) as r: return r.read()
def step(name, fn):
    try: log[name] = fn() or 'ok'
    except Exception as e: log[name] = 'FAILED: ' + repr(e)[:400]; traceback.print_exc()
X0, Z0, X1, Z1 = 40, -60, 680, 460
def osm():
    w, n = ll(X0, Z0); e, s = ll(X1, Z1)
    q = f'[out:json][timeout:150];(nwr({s},{w},{n},{e}););out body geom;'
    errs = []
    for ep in ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter',
               'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']:
        for attempt in range(2):
            try:
                raw = get(ep, data=urllib.parse.urlencode({'data': q}).encode())
                j = json.loads(raw)
                if len(j.get('elements', [])) > 50:
                    open(f'{OUT}/osm_slice.json', 'wb').write(raw); return f'{ep} {len(j["elements"])} elements'
                errs.append(f'{ep}: few elements')
            except Exception as ex: errs.append(f'{ep}: {ex!r}'[:200]); time.sleep(10)
    raise RuntimeError(errs)
def svc_info(name):
    j = json.loads(get(f'https://maps.six.nsw.gov.au/arcgis/rest/services/public/{name}?f=json'))
    json.dump(j, open(f'{OUT}/nsw_{name.split("/")[0]}_info.json', 'w'), indent=1)
    return {k: j.get(k) for k in ['description', 'copyrightText', 'pixelSizeX', 'serviceDataType']} if 'ImageServer' in name else [l.get('name') for l in j.get('layers', [])]
def lidar():
    import numpy as np, tifffile
    w0, n0 = ll(X0, Z0); e1, s1 = ll(X1, Z1); px = 1
    W, Hh = int((X1 - X0) / px), int((Z1 - Z0) / px)
    base = 'https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Elevation/ImageServer/exportImage'
    q = dict(bbox=f'{w0},{s1},{e1},{n0}', bboxSR=4326, imageSR=4326, size=f'{W},{Hh}', format='tiff', pixelType='F32',
             interpolation='RSP_BilinearInterpolation', noData='-9999', f='image')
    raw = get(base + '?' + urllib.parse.urlencode(q))
    a = tifffile.imread(io.BytesIO(raw)).astype('float32')
    if a.ndim == 3: a = a[..., 0]
    a.tofile(f'{OUT}/lidar_slice.f32')
    meta = dict(source='NSW Spatial Services NSW_Elevation ImageServer', x0=X0, z0=Z0, x1=X1, z1=Z1, px=px, shape=list(a.shape),
                min=float(a[a > -1000].min()) if (a > -1000).any() else None, max=float(a.max()), fetched=time.strftime('%Y-%m-%d'))
    json.dump(meta, open(f'{OUT}/lidar_slice.json', 'w'), indent=1); return meta
def hydro():
    w0, n0 = ll(X0 - 200, Z0 - 300); e1, s1 = ll(X1 + 200, Z1)
    j = json.loads(get('https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Hydrography/MapServer?f=json'))
    res = {}
    for l in j.get('layers', []):
        lid = l['id']
        q = dict(geometry=f'{w0},{s1},{e1},{n0}', geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326,
                 spatialRel='esriSpatialRelIntersects', outFields='*', f='geojson')
        try:
            g = json.loads(get(f'https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Hydrography/MapServer/{lid}/query?' + urllib.parse.urlencode(q)))
            n = len(g.get('features', []))
            if n: json.dump(g, open(f'{OUT}/hydro_{lid}.geojson', 'w')); res[f'{lid} {l["name"]}'] = n
        except Exception as e: res[f'{lid} {l["name"]}'] = repr(e)[:120]
    return res
step('osm_slice', osm)
step('nsw_elevation_info', lambda: svc_info('NSW_Elevation/ImageServer'))
step('lidar_1m', lidar)
step('hydro', hydro)
json.dump(log, open(f'{OUT}/fetch_log2.json', 'w'), indent=1); print(json.dumps(log, indent=1))
