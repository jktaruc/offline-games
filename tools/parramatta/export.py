"""Produce a standalone, relocatable copy of the shared map and its local assets."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[2]
PARK = ROOT / 'parramatta-park-v3'
MAP = ROOT / 'shared/ronin-parramatta'
IMPORT = re.compile(r"""(?:from\s*|import\s*\(?\s*)['"]([^'"]+\.js(?:\?[^'"]*)?)['"]""")


def dependencies():
    pending = [MAP / 'index.js']
    seen = set()
    while pending:
        path = pending.pop().resolve()
        if path in seen:
            continue
        if not any(path.is_relative_to(folder) for folder in (MAP, PARK / 'js')):
            raise ValueError(f'Unexpected runtime dependency {path}')
        seen.add(path)
        if path.name == 'three-bundle.min.js':
            continue
        for specifier in IMPORT.findall(path.read_text()):
            if not specifier.startswith('.') or '?' in specifier:
                raise ValueError(f'Expected a local module in {path}, got {specifier}')
            pending.append(path.parent / specifier)
    return sorted(seen)


def export(out):
    source = json.loads((PARK / 'data/manifest.json').read_text())
    modules = dependencies()
    assets = [PARK / name for name in source['files'] if name.startswith(('data/', 'assets/'))]
    for path in assets:
        if not path.resolve().is_relative_to(PARK) or not path.is_file():
            raise ValueError(f'Invalid park asset {path}')
    out.mkdir(parents=True, exist_ok=False)
    def write(path, content):
        target = out / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
    # Exclude the explorer, audio, game saves and workers. Every URL is relative
    # to this new root so a game can mount it below any Pages subdirectory.
    digest = sha256()
    sizes = {}
    for path in modules + assets:
        name = path.relative_to(ROOT).as_posix()
        data = path.read_bytes()
        digest.update(name.encode() + b'\0' + sha256(data).digest())
        write(name, data)
        if path.is_relative_to(PARK):
            sizes[path.relative_to(PARK).as_posix()] = len(data)
    version = digest.hexdigest()[:12]
    manifest = 'parramatta-park-v3/data/manifest.json'
    write(manifest, json.dumps(dict(build=version, files=sizes), indent=2).encode())
    files = [p.relative_to(ROOT).as_posix() for p in modules]
    files.append(manifest + '?v=parramatta')
    files.extend(f'{p.relative_to(ROOT).as_posix()}?v={version}' for p in assets)
    write('precache.json', json.dumps(dict(version=version, files=files), indent=2).encode())
    for path in [PARK / 'js/vendor/THREE_LICENSE', PARK / 'docs/ASSET_MANIFEST.md',
                 PARK / 'docs/GEOGRAPHIC_DATA_SOURCES.md']:
        write(path.relative_to(ROOT), path.read_bytes())
    copyfile(MAP / 'README.md', out / 'README.md')
    copyfile(Path(__file__).with_name('viewer.html.in'), out / 'index.html')
    print(f'Parramatta {version} · {len(modules)} modules · {len(assets)} local assets')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', required=True, type=Path, help='New output directory')
    export(parser.parse_args().out.resolve())
