"""Stage a private vegetation preview. Never write to the source tree or an existing deployment."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[2]
dist = Path(tempfile.mkdtemp(prefix='ronin-vegetation-'))
game = dist / 'through-wild-eyes-definitive'
shutil.copytree(root / game.name, game, ignore=shutil.ignore_patterns('qa'))
for src in [game / 'index.html', game / 'sw.js', game / 'js/save.js', game / 'js/game.js']:
    text = src.read_text()
    assert 'twe-definitive-' in text
    src.write_text(text.replace('twe-definitive-', 'twe-vegetation-lab-'))
# Keep build stamps, the namespace substitution and the generated manifest out
# of both feature branches. Use the real generator on a disposable copy.
builder = dist / 'tools/twe/definitive.py'
builder.parent.mkdir(parents=True)
shutil.copy(root / 'tools/twe/definitive.py', builder)
shutil.copytree(root / 'parramatta-park-v3', dist / 'parramatta-park-v3')
subprocess.run([sys.executable, str(builder)], check=True)
preview = dist / 'through-wild-eyes-vegetation'
game.rename(preview)
# The optional test fixture serves the same isolated build at the paths used
# by existing Playwright tests. Do not publish the fixture.
if '--fixture' in sys.argv:
    game.symlink_to(preview, target_is_directory=True)
    for path in root.iterdir():
        if path.name.startswith('.') or (dist / path.name).exists():
            continue
        (dist / path.name).symlink_to(path, target_is_directory=path.is_dir())
print(dist)
