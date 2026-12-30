"""Compare two wildlife.cjs SHOTS directories on one renderer. Requires Pillow."""
from pathlib import Path
import json
import sys

from PIL import Image, ImageChops


def compare(before, after):
    reports = [json.loads((path / 'stats.json').read_text()) for path in (before, after)]
    assert reports[0].keys() == reports[1].keys()
    # The first benchmark was deliberately fox-only. Retain its exact
    # identity checks when comparing archived plates from that revision.
    species_pass = 'Sidle' in reports[1]['cockatoo']['actions']
    if species_pass:
        assert len(reports[1]) == 25
    same = changed = 0
    changed_rigs = set()
    for rig in reports[0]:
        if rig == 'flight':
            continue
        assert reports[0][rig]['stats']['label'] == 'baseline'
        assert reports[1][rig]['stats']['label'] == 'wildlife'
        views = ['oblique'] if not species_pass and rig.endswith('NPC') else ['front', 'rear', 'side', 'top', 'oblique']
        for angle in views:
            file = f'{rig}-{angle}.png'
            with Image.open(before / file) as old, Image.open(after / file) as new:
                assert old.getbbox() and new.getbbox(), file
                delta = ImageChops.difference(old.convert('RGB'), new.convert('RGB'))
                if species_pass:
                    bounds = new.getbbox()
                    assert old.size == new.size and bounds, file
                    x, y, right, bottom = bounds
                    assert x > 0 and y > 0 and right < new.width and bottom < new.height, file
                    old_bounds = old.getbbox()
                    def area(box):
                        return (box[2]-box[0]) * (box[3]-box[1])
                    assert 0.3 < area(bounds) / area(old_bounds) < 3.0, file
                    if delta.getbbox():
                        changed += 1
                        changed_rigs.add(rig)
                    else:
                        same += 1
                elif rig == 'flyingfox':
                    assert delta.getbbox(), f'unchanged player fox in {file}'
                    changed += 1
                else:
                    assert not delta.getbbox(), f'unexpected change to {file}'
                    same += 1
    if species_pass:
        assert set(reports[1]) - {'flight'} == changed_rigs, set(reports[1]) - changed_rigs
        for rig, item in reports[1].items():
            if rig == 'flight':
                continue
            stats = item['stats']
            assert stats['calls'] <= 24 and stats['triangles'] <= 26000, (rig, stats)
    print(f'{same} unchanged views, {changed} changed views across {len(reports[1])-1} rigs')
    for path in (before, after):
        for i in range(120):
            with Image.open(path / 'frames' / f'{i:03}.png') as frame:
                x, y, right, bottom = frame.getbbox()
                assert x > 0 and y > 0 and right < frame.width and bottom < frame.height, (path, i)
    print('Both 120-frame clips stay inside the viewport')


if __name__ == '__main__':
    compare(Path(sys.argv[1]), Path(sys.argv[2]))
