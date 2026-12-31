"""Write the private comparison studio as one offline HTML file.

Requires the esbuild CLI on PATH (or ESBUILD=/absolute/path/to/esbuild).
Only the rig modules, original coat atlas and viewer are bundled. No remote
reference media or localStorage is read. The file stays outside the game.
"""
import argparse
import base64
import html
import json
import os
from pathlib import Path
import subprocess
import tempfile

from serve import BASE, LAB, ROOT, stage


def make(destination, baseline=BASE):
    # Only archive a locally available commit. Display the resolved identity
    # so a branch name cannot silently change the meaning of a saved plate.
    commit = subprocess.check_output(
        ['git', 'rev-parse', '--verify', '--end-of-options', baseline + '^{commit}'],
        cwd=ROOT, text=True).strip()
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        stage(root, commit)
        atlas = (root / 'lab/wildlife.webp').read_bytes()
        modules = {}
        skins = {}
        for version in ('baseline', 'wildlife'):
            folder = root / ('through-wild-eyes-' + version)
            assert (folder / 'wildlife.webp').read_bytes() == atlas
            build = json.loads((folder / 'manifest.json').read_text())['build']
            modules[version] = {
                name: './' + folder.name + '/js/' + name + '.js?v=' + build
                for name in ('species', 'portrait', 'lab-kookaburras', 'models/duck',
                             'companions', 'lab-humans', 'ambient')
            }
            skins[version] = {p.stem: base64.b64encode(p.read_bytes()).decode('ascii')
                              for p in (folder / 'wildlife').glob('*.glb')}
            coat = folder / 'js/models/coat.js'
            old = 'new URL("wildlife.webp", location.href).href'
            if old not in coat.read_text():
                raise ValueError('Check the coat asset URL before exporting')
            coat.write_text(coat.read_text().replace(old, 'window.studioAtlas'))

        imports = ','.join(
            f"'{version}':{{" + ','.join(
                f"'{name}':()=>import('{url}')" for name, url in table.items()) + '}'
            for version, table in modules.items())
        js = (LAB / 'lab.js').read_text().replace('../parramatta-park-v3/', './parramatta-park-v3/')
        i = js.index('    const dir =')
        j = js.index('    const [', i)
        js = js[:i] + '    const load=file=>({' + imports + '})[label][file]();\n' + js[j:]
        (root / 'studio.js').write_text(js)
        subprocess.run([os.environ.get('ESBUILD','esbuild'), 'studio.js', '--bundle',
                        '--target=safari15,ios15', '--format=esm', '--minify',
                        '--outfile=viewer.js'], cwd=root, check=True)
        script = (root / 'viewer.js').read_text()
        assert 'fetch(dir' not in script and '</script' not in script.lower()
        license_text = html.escape((root / 'parramatta-park-v3/js/vendor/THREE_LICENSE').read_text())
        template = (LAB / 'index.template').read_text()
        template = template.replace('<h1>Wildlife Lab</h1>',
                                    f'<h1>Wildlife Lab</h1><small>Baseline · {commit[:7]}</small>')
        template = template.replace('<a href="../through-wild-eyes-wildlife/">Play private build ↗</a>',
                                    '<details><summary>Three.js licence</summary>' + license_text + '</details>')
        data = base64.b64encode(atlas).decode('ascii')
        template = template.replace('<script type="module" src="lab.js"></script>',
                                    '<script type="module">window.studioAtlas="data:image/webp;base64,'
                                    + data + '";window.studioSkins=' + json.dumps(skins) + ';\n' + script + '</script>')
        destination.write_text(template)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--baseline', default=BASE,
                        help='Local source revision for the left model in the paired view')
    args = parser.parse_args()
    make(args.output, args.baseline)
