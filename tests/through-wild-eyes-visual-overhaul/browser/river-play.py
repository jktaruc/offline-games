"""Play River of Blossom at the browser's normal clock rate, with Guide off.

Run from the repository root with Playwright installed, for example
    python3 tests/through-wild-eyes-visual-overhaul/browser/river-play.py . /tmp/river

Set TWE_BROWSER to webkit or chromium. TWE_WEBKIT and TWE_CHROMIUM can point
to a local Playwright executable. The output includes every input, the visible
course and instructions, and milestone screenshots. Allow extra wall time on
software WebGL. No knowledge of the map, game objects or clock is needed.
"""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import re
from threading import Thread
import time

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def keys_for(screen):
    """Follow the cue and let the wings level out on small corrections."""
    if 'Hold Let go' in screen or 'Hold Take off' in screen:
        return {'Space'}, None
    if 'Tap Sniff' in screen:
        return set(), 'f'
    if 'Tap Hang' in screen or 'Tap Feed' in screen:
        return set(), 'e'
    keys = set()
    turn = re.search(r'(Left|Right) (\d+)°', screen)
    if turn and int(turn[2]) >= 15:
        keys.add('Arrow' + turn[1])
    if '· Climb ·' in screen:
        keys.update({'Space', 'ArrowUp'})
    elif '· Descend ·' in screen:
        keys.add('ArrowDown')
    return keys, None


def play(browser, url, args):
    start = time.monotonic()
    output = args.evidence
    page = browser.new_page(viewport={'width': args.width, 'height': args.height},
                            device_scale_factor=1, has_touch=True, is_mobile=True)
    page.set_default_timeout(180_000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url, wait_until='domcontentloaded')
    page.get_by_role('button', name=re.compile('River of Blossom')).tap()
    hud = page.locator('#obj:visible, #prompt.on, #summary.on, #bAuto.on')
    stages, shots, pressed = [], set(), set()
    last_cue, last_tap = '', 0
    with (output / 'flight.log').open('w', encoding='utf-8') as stream:
        def log(*items):
            print(f'{time.monotonic()-start:8.2f}', *items, file=stream, flush=True)

        def capture(name):
            if name not in shots:
                page.screenshot(path=output / (name + '.png'))
                shots.add(name)

        log(args.browser, browser.version, args.width, args.height, args.quality)
        while time.monotonic() - start < args.timeout:
            time.sleep(.1)
            if errors:
                raise RuntimeError(errors)
            panels = hud.all_inner_texts()
            screen = ' | '.join(' '.join(p.split()) for p in panels)
            if screen != last_cue:
                log(screen)
                last_cue = screen
            if 'Guide' in panels:
                raise RuntimeError('Guide was activated')
            if 'Back among the colony' in screen:
                capture('home')
                if stages != list('1234567') or '2 flowering trees' not in screen:
                    raise RuntimeError(f'Incomplete flight {stages} {screen}')
                print(screen)
                return
            step = re.search(r'([1-7])/7\b', screen)
            if not step:
                continue
            number = step[1]
            if not stages or stages[-1] != number:
                stages.append(number)
                print(f'{time.monotonic()-start:.1f}s', screen, flush=True)
                capture(number)
                if args.first_gum and stages == list('1234'):
                    log('Smoke check completed at the first feed')
                    print('First gum only. Return flight was not tested in this session.')
                    return
            desired, tap = keys_for(screen)
            for key in sorted(pressed - desired):
                page.keyboard.up(key)
                log('Release', key)
            for key in sorted(desired - pressed):
                page.keyboard.down(key)
                log('Hold', key)
            pressed = desired
            if tap and time.monotonic() - last_tap > .6:
                page.keyboard.press(tap)
                log('Press', tap)
                last_tap = time.monotonic()
            if 'Drinking nectar' in screen:
                capture('nectar-' + number)
            if 'Branch in reach' in screen:
                capture('branch-' + number)
            if number == '6':
                distance = re.search(r'· (\d+) m\b', screen)
                if distance and int(distance[1]) < 112:
                    capture('powerhouse')
        capture('timeout')
        raise TimeoutError('Flight timed out. See flight.log for headings and keys.')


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
                        help='Smoke check only. Stop after the first feed, before the carry leg.')
    args = parser.parse_args()
    args.evidence.mkdir(parents=True, exist_ok=False)
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=args.root)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/through-wild-eyes-visual-overhaul/?q={args.quality}'
        try:
            with sync_playwright() as pw:
                engine = getattr(pw, args.browser)
                binary = os.environ.get('TWE_' + args.browser.upper())
                browser = engine.launch(executable_path=binary, timeout=90_000)
                try:
                    play(browser, url, args)
                finally:
                    browser.close()
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
