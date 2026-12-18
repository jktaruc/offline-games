"""Round 5: 1 m LiDAR DEM for the slice.
1) ELVIS tile index (elevation.fsdf.org.au back end) -> list NSW 1 m DEM tiles intersecting the slice, download, resample to local 1 m grid.
2) Geoscience Australia DEM_LiDAR_5m_2025 WCS as an independent cross-check of the NSW 5 m DEM."""
import json, math, os, io, zipfile, time, traceback, urllib.request, urllib.parse
OUT = 'parramatta-park-v3/data/raw'; os.makedirs(OUT, exist_ok=True)
LON0, LAT0 = 150.995, -33.81; KX = 111320 * math.cos(math.radians(33.81)); KZ = 110950
ll = lambda x, z: (LON0 + x / KX, LAT0 - z / KZ)
X0, Z0, X1, Z1 = 40, -60, 680, 460
log = {}
def get(u, data=None, t=300):
    with urllib.request.urlopen(urllib.request.Request(u, data=data, headers={'User-Agent': 'parramatta-park-v3-fetch'}), timeout=t) as r: return r.read()
w, n = ll(X0, Z0); e, s = ll(X1, Z1)
idx = None
for url in [f'https://elvis2018-ga.fmecloud.com/fmedatastreaming/elvis_indexes/GetIndexesBySpatialExtent.fmw?ymin={s}&ymax={n}&xmin={w}&xmax={e}',
            f'https://elvis2018-ga.fmecloud.com/fmedatastreaming/elvis_indexes/GetIndexesBySpatialExtent.fmw?ymin={s}&ymax={n}&xmin={w}&xmax={e}&isAdmin=false']:
    try: idx = json.loads(get(url)); json.dump(idx, open(f'{OUT}/elvis_index.json', 'w'), indent=1); log['elvis_index'] = url; break
    except Exception as ex: log['elvis_index_err_' + str(len(log))] = repr(ex)[:300]
tiles = []
def walk(o, path=''):
    if isinstance(o, dict):
        u = o.get('download_url') or o.get('url')
        name = (o.get('file_name') or o.get('name') or '') + ' ' + path
        if u and isinstance(u, str) and ('1m' in name.lower() or '1m' in u.lower()) and 'dem' in (name + u).lower() and 'pointcloud' not in (name + u).lower().replace(' ', ''):
            tiles.append({'url': u, 'name': name.strip(), 'size': o.get('file_size')})
        for k, v in o.items(): walk(v, path + '/' + str(k))
    elif isinstance(o, list):
        for v in o: walk(v, path)
if idx: walk(idx)
log['dem1m_tiles_found'] = [t['name'][:120] + ' | ' + t['url'] for t in tiles][:20]
# download and resample
try:
    import numpy as np, rasterio
    from rasterio.io import MemoryFile
    from pyproj import Transformer
    xs = np.arange(X0 + 0.5, X1, 1.0); zs = np.arange(Z0 + 0.5, Z1, 1.0)
    LON = LON0 + xs[None, :] / KX + 0 * zs[:, None]; LAT = LAT0 - zs[:, None] / KZ + 0 * xs[None, :]
    out = np.full(LON.shape, np.nan, 'float32'); used = []
    for t in tiles[:12]:
        try:
            raw = get(t['url'], t=600); blobs = []
            if raw[:2] == b'PK':
                z = zipfile.ZipFile(io.BytesIO(raw))
                for nm in z.namelist():
                    if nm.lower().endswith(('.tif', '.tiff', '.asc')): blobs.append((nm, z.read(nm)))
            else: blobs.append((t['url'], raw))
            for nm, b in blobs:
                with MemoryFile(b) as mf, mf.open() as ds:
                    tr = Transformer.from_crs('EPSG:4326', ds.crs, always_xy=True)
                    E, N = tr.transform(LON, LAT)
                    col, row = ~ds.transform * (E, N)
                    a = ds.read(1).astype('float32'); nd = ds.nodata
                    c0 = np.floor(col - 0.5).astype(int); r0 = np.floor(row - 0.5).astype(int); fc = col - 0.5 - c0; fr = row - 0.5 - r0
                    ok = (c0 >= 0) & (r0 >= 0) & (c0 < a.shape[1] - 1) & (r0 < a.shape[0] - 1)
                    c0c = np.clip(c0, 0, a.shape[1] - 2); r0c = np.clip(r0, 0, a.shape[0] - 2)
                    v = (a[r0c, c0c] * (1 - fc) + a[r0c, c0c + 1] * fc) * (1 - fr) + (a[r0c + 1, c0c] * (1 - fc) + a[r0c + 1, c0c + 1] * fc) * fr
                    if nd is not None: ok &= (a[r0c, c0c] != nd) & (a[r0c + 1, c0c + 1] != nd)
                    ok &= v > -100
                    out = np.where(ok & np.isnan(out), v, out); used.append({'file': nm, 'crs': str(ds.crs), 'res': ds.res})
        except Exception as ex: used.append({'url': t['url'], 'err': repr(ex)[:200]})
    log['dem1m_used'] = used; cov = float(np.isfinite(out).mean()); log['dem1m_coverage'] = cov
    if cov > 0.5:
        out.tofile(f'{OUT}/lidar1m_slice.f32')
        json.dump(dict(source='NSW Spatial Services LiDAR 1 m DEM via ELVIS', x0=X0, z0=Z0, x1=X1, z1=Z1, px=1, shape=list(out.shape), coverage=cov, files=used, fetched=time.strftime('%Y-%m-%d')), open(f'{OUT}/lidar1m_slice.json', 'w'), indent=1)
except Exception: log['dem1m_error'] = traceback.format_exc()[-600:]
# GA 5 m LiDAR DEM WCS cross-check (GeoTIFF)
try:
    q = dict(service='WCS', version='1.0.0', request='GetCoverage', coverage='1', crs='EPSG:4326', bbox=f'{w},{s},{e},{n}', width=128, height=104, format='GeoTIFF')
    raw = get('https://services.ga.gov.au/gis/services/DEM_LiDAR_5m_2025/MapServer/WCSServer?' + urllib.parse.urlencode(q))
    open(f'{OUT}/ga5m_slice.tif', 'wb').write(raw); log['ga5m'] = f'{len(raw)} bytes'
    if raw[:2] in (b'II', b'MM'):
        import tifffile, numpy as np; a = tifffile.imread(io.BytesIO(raw)); log['ga5m_stats'] = [float(a.min()), float(a.max()), list(a.shape)]
    else: log['ga5m_head'] = raw[:300].decode('latin1')
except Exception as ex: log['ga5m'] = repr(ex)[:300]
json.dump(log, open(f'{OUT}/fetch_log5.json', 'w'), indent=1); print(json.dumps(log, indent=1)[:4000])
