"""Play the seven River of Blossom objectives at normal clock speed, with Guide off.

Run from the repository root with Playwright for Python and its browser installed.
Tested with Playwright 1.62 and WebKit 26.5. The included Node driver exposes
WebKit's private multi-touch protocol. Chromium uses CDP for equivalent holds.
No state is read from the page beyond visible controls and cues. The score in
browser storage is checked only after the result appears.
Examples (use a new output directory for each run):

    python3 tests/through-wild-eyes-visual-overhaul/browser/river-play.py . /tmp/keys --direct --call
    python3 tests/through-wild-eyes-visual-overhaul/browser/river-play.py . /tmp/touch --touch --mute --direct

TWE_BROWSER selects webkit or chromium. TWE_WEBKIT and TWE_CHROMIUM can point
to a local Playwright executable. Allow extra wall time on software WebGL.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
from threading import Thread

import playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path)
    parser.add_argument('evidence', type=Path)
    parser.add_argument('--browser', choices=['webkit', 'chromium'],
                        default=os.environ.get('TWE_BROWSER', 'webkit'))
    parser.add_argument('--width', type=int, default=390)
    parser.add_argument('--height', type=int, default=700)
    parser.add_argument('--quality', choices=['low', 'high'], default='low')
    parser.add_argument('--timeout', type=float, default=3600)
    parser.add_argument('--first-gum', action='store_true',
                        help='Smoke only. Stop after the first feed.')
    parser.add_argument('--direct', action='store_true', help='Open the legacy River deep link.')
    parser.add_argument('--touch', action='store_true', help='Hold, drag and tap with touch only.')
    parser.add_argument('--mute', action='store_true', help='Set Master to zero in the pause menu.')
    parser.add_argument('--call', action='store_true', help='Call after seeing Powerhouse.')
    parser.add_argument('--skip', action='store_true', help='Skip the ending through its visible button.')
    parser.add_argument('--replay', action='store_true', help='Replay after the result and verify the opening objective.')
    parser.add_argument('--video', action='store_true', help='Record the full wall-clock session.')
    parser.add_argument('--feather', action='store_true', help='Play The Lost Feather.')
    parser.add_argument('--keep', action='store_true', help='Choose the twig response in The Lost Feather.')
    parser.add_argument('--far', action='store_true', help='Select the alternate shelter with Look.')
    args = parser.parse_args()
    args.evidence.mkdir(parents=True, exist_ok=False)
    driver = Path(playwright.__file__).parent / 'driver'
    node = os.getenv('PLAYWRIGHT_NODEJS_PATH') or driver / ('node.exe' if os.name == 'nt' else 'node')
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=args.root)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/through-wild-eyes-visual-overhaul/?q={args.quality}'
        if args.direct:
            url += ('&mode=story&species=cockatoo&adventure=lostFeather&autostart=1' if args.feather
                    else '&mode=river&species=flyingfox&autostart=1')
        try:
            subprocess.run([node, Path(__file__).with_name('story-pilot.cjs'), driver / 'package',
                            url, json.dumps(vars(args), default=str)], check=True)
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
