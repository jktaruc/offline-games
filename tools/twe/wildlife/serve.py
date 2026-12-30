"""Create a disposable private test origin. Never writes to the checkout."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

LAB = Path(__file__).resolve().parent
ROOT = LAB.parents[2]
BASE = '73e82d7ebb4948286390a6e981e2fce1c27dcf2c'
GAME = 'through-wild-eyes-definitive'


def stage(root, baseline=BASE):
    # Use the real offline build script on namespaced copies. Keep the lab
    # outside the worker scope and out of the manifest.
    (root / 'parramatta-park-v3').symlink_to(ROOT / 'parramatta-park-v3')
    builder = root / 'tools/twe/definitive.py'
    builder.parent.mkdir(parents=True)
    shutil.copy(ROOT / 'tools/twe/definitive.py', builder)
    for label in ['baseline', 'wildlife']:
        game = root / GAME
        if label == 'baseline':
            with subprocess.Popen(['git', 'archive', baseline, GAME], cwd=ROOT, stdout=subprocess.PIPE) as git:
                subprocess.run(['tar', '-x', '-C', root], stdin=git.stdout, check=True)
            if git.returncode:
                raise RuntimeError('Fetch the Definitive baseline before running this lab')
        else:
            shutil.copytree(ROOT / GAME, game)
        for path in ['sw.js', 'index.html', 'js/save.js', 'js/game.js']:
            file = game / path
            file.write_text(file.read_text().replace('twe-definitive-', 'twe-' + label + '-'))
        subprocess.run([sys.executable, builder], check=True)
        # Expose private NPC factories only on the temporary development server.
        for src, names in [('humans', 'dog, animateDog'), ('kookaburras', 'makeChicks')]:
            code = (game / f'js/{src}.js').read_text()
            (game / f'js/lab-{src}.js').write_text(code + '\nexport { ' + names + ' };\n')
        game.rename(root / ('through-wild-eyes-' + label))
    lab = root / 'lab'
    lab.mkdir()
    (lab / 'index.html').symlink_to(LAB / 'index.template')
    (lab / 'lab.js').symlink_to(LAB / 'lab.js')
    (lab / 'wildlife.webp').symlink_to(ROOT / GAME / 'wildlife.webp')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as directory:
        stage(Path(directory))
        port = int(sys.argv[1]) if len(sys.argv) > 1 else 8771
        print(f'http://127.0.0.1:{port}/lab/', flush=True)
        ThreadingHTTPServer(('127.0.0.1', port), partial(SimpleHTTPRequestHandler, directory=directory)).serve_forever()
