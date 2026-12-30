"""Run against a staged visual overhaul site, with its park and shared assets.

Requires Pillow, Python Playwright and its WebKit browser. This is a desktop WebKit
check with synthetic pointer contacts, not a physical Safari certification.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import tempfile
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


PREVIEW = 'through-wild-eyes-visual-overhaul'


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_visible(page, shots, label):
    # A successful GL call alone does not prove the compositor displayed a
    # frame. Keep rendering across the resize, then sample a HUD-free region.
    from io import BytesIO
    from PIL import Image, ImageStat

    page.evaluate('''() => {
      window.painted = 0;
      g.renderer.setAnimationLoop(() => { g.frame(); window.painted++; });
    }''')
    page.wait_for_function('() => window.painted >= 4')
    raw = page.screenshot(path=shots / f'wk-{label}.png')
    image = Image.open(BytesIO(raw)).convert('RGB')
    w, h = image.size
    centre = image.crop((w // 4, h // 3, w * 3 // 4, h * 2 // 3))
    contrast = max(ImageStat.Stat(centre).stddev)
    print(label, 'visible frame', image.size, 'contrast', round(contrast, 2))
    assert contrast > 3, 'Blank frame after layout change'
    page.evaluate('() => g.renderer.setAnimationLoop(null)')


def exercise(page, url, shots, featured):
    page.goto(url + '?q=low&autostart=1&species=flyingfox', wait_until='domcontentloaded')
    page.wait_for_function('() => window.__twe?.started')
    ids = ['flyingfox', 'cockatoo']
    if not featured:
        ids.extend(['duck', 'ibis', 'possum', 'waterdragon', 'kookaburra'])
    choices = page.locator('#animals .animal').evaluate_all('buttons => buttons.map(b => b.dataset.id)')
    assert sorted(choices) == sorted(ids), choices
    rows = page.evaluate("""ids => {
      window.g = __twe;
      g.renderer.setAnimationLoop(null);
      return ids.map(id => {
        g.setSpecies(id, {quiet:true});
        g.placeAtStart(g.animal);
        g.rig.set('third');
        g.rig.pos = null;
        g.step(12);
        g.rig.update(.04, g.animal, g.input.read());
        g.frame();
        g.hud.update(.125);
        return [g.animal.species.id, g.animal.state, g.renderer.info.render.calls, g.renderer.getContext().getError()];
      });
    }""", ids)
    assert [row[0] for row in rows] == ids, rows
    print('Landscape', rows)
    assert all(calls > 0 and error == 0 for _, _, calls, error in rows)
    check_visible(page, shots, 'landscape')
    result = page.evaluate("""featured => {
      g.setSpecies(featured ? 'flyingfox' : 'duck');
      g.placeAtStart(g.animal);
      g.input.keys.KeyW = true;
      g.step(60);
      g.input.keys.KeyW = false;
      const state = g.animal.state, speed = g.animal.speed;
      g.onAction('primary-down');
      g.step(30);
      g.onAction('primary-up');
      g.frame();
      return [state, speed, g.animal.state];
    }""", featured)
    if featured:
        assert result[0] == 'hang' and result[2] == 'fly', result
    else:
        assert result[0] == 'swim' and result[1] > 0 and result[2] == 'fly', result
    held = page.evaluate("""() => {
      function down(el, pointerId, clientX, clientY) {
        el.dispatchEvent(new PointerEvent('pointerdown', {
          pointerType:'touch', pointerId, clientX, clientY, bubbles:true, cancelable:true, buttons:1
        }));
      }
      down(g.renderer.domElement, 30, 90, 670);
      down(document.querySelector('#bPrimary'), 31, 960, 700);
      return [g.input.stick.id, g.input.held.primary];
    }""")
    assert held == [30, True], held
    page.evaluate('() => g.renderer.setAnimationLoop(() => g.frame())')
    page.set_viewport_size({'width': 768, 'height': 1024})
    page.wait_for_function('() => g.input.stick.id === null && !g.input.held.primary')
    check_visible(page, shots, 'portrait')
    result = page.evaluate("""() => {
      g.W.resize();
      g.step(5);
      g.hud.update(.12);
      g.frame();
      g.hud.openMenu();
      const box = document.querySelector('#menu .box');
      box.scrollTop = 500;
      return [innerWidth, innerHeight, g.renderer.getContext().getError(), box.scrollTop];
    }""")
    assert result[:3] == [768, 1024, 0] and result[3] > 0, result
    page.evaluate("""() => {
      g.hud.closeMenu();
      g.input.prefs.set({sensitivity:1.25});
      g.save.settings.subtitles = false;
      g.persist();
    }""")
    page.wait_for_function('() => !!navigator.serviceWorker?.controller')
    print('Launch, pointer release, portrait rendering and menu scroll passed')


def check(site, featured=False):
    build = json.loads((site / PREVIEW / 'manifest.json').read_text())['build']
    shots = Path(tempfile.mkdtemp(prefix='twe-webkit-'))
    print('Screenshots', shots)
    errors = []
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=pw.webkit.executable_path)
        page = browser.new_page(viewport={'width': 1024, 'height': 768}, has_touch=True, is_mobile=True)
        page.set_default_timeout(120000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(site))) as server:
            url = f'http://127.0.0.1:{server.server_port}/{PREVIEW}/'
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                print('WebKit', browser.version, build)
                exercise(page, url, shots, featured)
            finally:
                server.shutdown()
                thread.join()
        # The origin is gone. A new query cannot be a previously visited document.
        response = page.goto(url + '?q=low&autostart=1&species=duck&warm=1', wait_until='domcontentloaded')
        assert response.status == 200
        page.wait_for_function('() => window.__twe?.started')
        restored = page.evaluate("""() => [
          __twe.save.settings.subtitles, __twe.input.prefs.get().sensitivity,
          navigator.serviceWorker.controller?.scriptURL, __twe.renderer.getContext().getError(), __twe.animal.species.id
        ]""")
        assert restored == [False, 1.25, url + 'sw.js?v=' + build, 0, 'flyingfox' if featured else 'duck'], restored
        assert not errors, errors
        print('Server stopped, fresh navigation restored settings and WebGL')
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path, help='Root of the isolated staged preview checkout')
    parser.add_argument('--featured', action='store_true', help='Two playable species on Pages')
    args = parser.parse_args()
    check(args.site.resolve(), args.featured)
