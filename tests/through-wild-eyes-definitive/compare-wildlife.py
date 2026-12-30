"""Compare two wildlife.cjs SHOTS directories on one renderer. Requires Pillow."""
from pathlib import Path
import json
import sys

from PIL import Image, ImageChops


def compare(before, after):
    reports = [json.loads((path / 'stats.json').read_text()) for path in (before, after)]
    assert reports[0].keys() == reports[1].keys()
    same = changed = 0
    for rig in reports[0]:
        if rig == 'flight':
            continue
        assert reports[0][rig]['stats']['label'] == 'baseline'
        assert reports[1][rig]['stats']['label'] == 'wildlife'
        views = ['oblique'] if rig.endswith('NPC') else ['front', 'rear', 'side', 'top', 'oblique']
        for angle in views:
            file = f'{rig}-{angle}.png'
            with Image.open(before / file) as old, Image.open(after / file) as new:
                assert old.getbbox() and new.getbbox(), file
                delta = ImageChops.difference(old.convert('RGB'), new.convert('RGB'))
                if rig == 'flyingfox':
                    assert delta.getbbox(), f'unchanged player fox in {file}'
                    changed += 1
                else:
                    assert not delta.getbbox(), f'unexpected change to {file}'
                    same += 1
    print(f'{same} unchanged views, {changed} changed player views')
    for path in (before, after):
        for i in range(120):
            with Image.open(path / 'frames' / f'{i:03}.png') as frame:
                x, y, right, bottom = frame.getbbox()
                assert x > 0 and y > 0 and right < frame.width and bottom < frame.height, (path, i)
    print('Both 120-frame clips stay inside the viewport')


if __name__ == '__main__':
    compare(Path(sys.argv[1]), Path(sys.argv[2]))
