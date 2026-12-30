"""Stage an isolated Pages preview in a separate, clean checkout of the site.

Run from the integration branch. Does not commit, push or change the catalogue.
"""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = 'through-wild-eyes-definitive'
PREVIEW = 'through-wild-eyes-visual-overhaul'


# Keep all seven rigs and behaviours in the park. Only the selection list changes.
FEATURED = ['cockatoo', 'flyingfox']


def stage(site, all_species=False):
    if site == ROOT or (site / PREVIEW).exists():
        raise ValueError('Use a separate checkout without an existing preview')
    if subprocess.check_output(['git', 'status', '--porcelain'], cwd=site):
        raise ValueError('The preview checkout must be clean')
    config = site / 'tools/mobile-touch-targets.json'
    rule = site / 'tools/sync-mobile-touch.py'
    original = config.read_text()
    targets = json.loads(original)
    line, = [row for row in original.splitlines() if f'"{SOURCE}/index.html"' in row]
    registered = original.replace(line, line + '\n' + line.replace(SOURCE, PREVIEW))
    assert json.loads(registered)[PREVIEW + '/index.html'] == targets[SOURCE + '/index.html']
    worker = rule.read_text()
    assert worker.count(repr(SOURCE)) == 1

    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        game = tmp / SOURCE
        shutil.copytree(ROOT / SOURCE, game, ignore=shutil.ignore_patterns('qa', '*.md'))
        # All of these substitutions must precede the build hash and import stamps.
        for name in ['sw.js', 'index.html', 'js/save.js', 'js/game.js', 'js/input.js']:
            path = game / name
            text = path.read_text()
            updated = (text.replace('twe-definitive-', 'twe-visual-overhaul-')
                       .replace(SOURCE, PREVIEW).replace('Definitive Edition', 'Visual Overhaul Preview'))
            assert updated != text, name
            path.write_text(updated)
        if not all_species:
            path = game / 'js/species.js'
            text = path.read_text()
            marker = 'const roster = null;'
            assert text.count(marker) == 1 and all(f"id: '{s}'" in text for s in FEATURED)
            path.write_text(text.replace(marker, 'const roster = ' + json.dumps(FEATURED) + ';'))
        (tmp / 'parramatta-park-v3').symlink_to(site / 'parramatta-park-v3', target_is_directory=True)
        builder = tmp / 'tools/twe/definitive.py'
        builder.parent.mkdir(parents=True)
        shutil.copyfile(ROOT / 'tools/twe/definitive.py', builder)
        subprocess.run([sys.executable, builder], check=True)
        manifest = json.loads((game / 'manifest.json').read_text())
        for name in manifest['files'] + manifest['shared']['code'] + manifest['shared']['assets']:
            if not (game / name).is_file():
                raise FileNotFoundError(name)
        shutil.copytree(game, site / PREVIEW)
    config.write_text(registered)
    rule.write_text(worker.replace(repr(SOURCE), repr(SOURCE) + ',' + repr(PREVIEW)))
    print('Staged', site / PREVIEW)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path, help='Separate Pages worktree')
    parser.add_argument('--all-species', action='store_true', help='Local QA only. Enable all playable rigs.')
    args = parser.parse_args()
    stage(args.site.resolve(), args.all_species)
