"""Verify matched camera metadata and produce paired screenshots plus a metrics CSV.

Example file pairs are before-low.json and after-low.json from vegetation.cjs.
The optional merged-low.json is the unoptimised merge on the same renderer.
"""
import csv
import json
from pathlib import Path
import sys

from PIL import Image, ImageChops, ImageStat


def compare(folder):
    count = 0
    with (folder / 'metrics.csv').open('w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(['quality', 'view', 'version', 'build', 'start_ms', 'transfer_MiB',
                         'samples', 'mean_ms', 'GL_elapsed_ms', 'GPU_process_CPU_cores',
                         'draw_calls', 'triangles', 'JS_heap_MiB', 'textures', 'geometries',
                         'rebuild_ms'])
        for original in sorted(folder.glob('before-*.json')):
            quality = original.stem.removeprefix('before-')
            versions = {}
            for variant in ['before', 'merged', 'after']:
                path = folder / f'{variant}-{quality}.json'
                if variant == 'merged' and not path.exists():
                    continue
                versions[variant] = json.loads(path.read_text())
            old = versions['before']
            for data in versions.values():
                assert data['quality'] == old['quality']
                assert data['terrain'] == old['terrain'] and data['masks'] == old['masks']
                assert data['views'].keys() == old['views'].keys()
                assert data['renderer'] == old['renderer']
            for view, ref in old['views'].items():
                pair = []
                for key, data in versions.items():
                    stats = data['views'][view]
                    for field in ['camera', 'quaternion', 'fov']:
                        assert stats[field] == ref[field], (quality, view, field)
                    assert stats['triangles'] > 0 and stats['calls'] > 0
                    writer.writerow([quality, view, key, data['build'], data['bootMs'], data['transferMiB'],
                                     len(stats['times']), stats['ms'], stats['gpuMs'], stats.get('gpuProcessCpuCores'),
                                     stats['calls'], stats['triangles'], stats['heapMiB'], stats['textures'],
                                     stats['geometries'], stats.get('plants', {}).get('rebuildMs')])
                    with Image.open(folder / f'{key}-{quality}-{view}.jpg') as shot:
                        assert max(ImageStat.Stat(shot).stddev) > 3, (quality, view, 'flat frame')
                        if key != 'merged':
                            pair.append(shot.convert('RGB'))
                a, b = pair
                assert a.size == b.size
                assert ImageChops.difference(a, b).getbbox(), (quality, view, 'unchanged render')
                out = Image.new('RGB', (2*a.width+2, a.height))
                out.paste(a)
                out.paste(b, (a.width+2, 0))
                out.save(folder / f'pair-{quality}-{view}.jpg', quality=95, subsampling=0)
                count += 1
    assert count
    print(f'{count} matched pairs with identical poses, fields of view, dimensions, masks and terrain')


if __name__ == '__main__':
    compare(Path(sys.argv[1]))
