"""Build a disposable local Visual Overhaul tree. Never edit either source game."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[2]
PROJECT = 'through-wild-eyes-visual-overhaul'
GAME = ROOT / PROJECT
PARK = ROOT / 'parramatta-park-v3'
MAP = ROOT / 'shared/ronin-parramatta'
IMPORT = re.compile(r"""(['"])(\.{1,2}/[^\s'"]+?\.js)(?:\?v=[\w-]+)?\1""")
STAMP = re.compile(r"var BUILD='[a-zA-Z0-9_-]+'")


def build(out):
    manifest = json.loads((GAME / 'manifest.json').read_text())
    shared = manifest['shared']
    # The district has one module identity across hosts. Its source bytes
    # participate in this game's own build stamp and offline cache.
    map_files = sorted(MAP.rglob('*.js'))
    shared['code'] = [p for p in shared['code'] if not p.startswith('../shared/ronin-parramatta/')]
    shared['code'] += ['../' + p.relative_to(ROOT).as_posix() for p in map_files]
    modules = sorted(p.relative_to(GAME).as_posix() for p in (GAME / 'js').rglob('*.js'))
    assets = [p for p in manifest['files'] if not p.endswith('.js')]
    if not set(manifest['files']).issubset(set(modules + assets)):
        raise ValueError('Existing Visual Overhaul asset missing')
    manifest['files'] = modules + assets
    files = {}
    for name in modules:
        path = GAME / name

        def stamp(match):
            quote, spec = match.groups()
            dest = (path.parent / spec).resolve()
            if dest.is_relative_to(PARK) or dest.is_relative_to(MAP):
                if '../' + dest.relative_to(ROOT).as_posix() not in shared['code']:
                    raise ValueError('Shared module missing from cache list: ' + spec)
                return match[0]
            if not dest.is_relative_to(GAME) or dest.relative_to(GAME).as_posix() not in modules:
                raise ValueError('Unresolved import in ' + name + ': ' + spec)
            return quote + spec + '?v=__TWE_BUILD__' + quote

        files[name] = IMPORT.sub(stamp, path.read_text()).encode()
    page, n = STAMP.subn("var BUILD='__TWE_BUILD__'", (GAME / 'index.html').read_text())
    if n != 1:
        raise ValueError('Unexpected entry stamp')
    files['index.html'] = page.encode()
    files['sw.js'] = (GAME / 'sw.js').read_bytes()
    for name in assets:
        if not (GAME / name).resolve().is_relative_to(GAME):
            raise ValueError('Unexpected asset')
        files[name] = (GAME / name).read_bytes()
    digest = hashlib.sha256(json.dumps(shared, sort_keys=True).encode())
    for name in shared['code']:
        digest.update(hashlib.sha256((GAME / name).read_bytes()).digest())
    for name, content in sorted(files.items()):
        digest.update(name.encode() + b'\0' + hashlib.sha256(content).digest())
    version = manifest['build'] = digest.hexdigest()[:10]
    files['manifest.json'] = (json.dumps(manifest, indent=1) + '\n').encode()
    # The worker uses these exact relative paths. Only copy the required park runtime.
    sources = set(shared['code'] + shared['assets'] + ['../parramatta-park-v3/data/manifest.json',
                                                       '../parramatta-park-v3/data/park_v1.json'])
    paths = [(GAME / item).resolve() for item in sources]
    if any(not (p.is_relative_to(PARK) or p.is_relative_to(MAP)) or not p.is_file() for p in paths):
        raise ValueError('Check the matching shared park snapshot')
    out.mkdir(parents=True, exist_ok=False)
    for name, content in files.items():
        target = out / PROJECT / name
        target.parent.mkdir(exist_ok=True, parents=True)
        if name in modules or name=='index.html':
            content = content.replace(b'__TWE_BUILD__', version.encode())
        target.write_bytes(content)
    for path in paths:
        target = out / path.relative_to(ROOT)
        target.parent.mkdir(exist_ok=True, parents=True)
        copyfile(path, target)
    print(f'{PROJECT} {version} · {len(modules)} modules · {len(assets)} assets · {len(paths)} shared files')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True, help='New local output directory')
    build(parser.parse_args().out.resolve())
