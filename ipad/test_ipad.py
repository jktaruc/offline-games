"""Run with Python, Playwright and Chromium. Layout and API simulation only."""
import shutil
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, width, height, platform):
    screen = dict(width=width, height=height)
    context = browser.new_context(
        viewport=screen, screen=screen, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent=f'Mozilla/5.0 ({platform}) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Safari/605.1.15')
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""
        Object.defineProperty(navigator,'maxTouchPoints',{value:5})
        delete CanvasRenderingContext2D.prototype.roundRect
        delete window.OffscreenCanvas
        HTMLImageElement.prototype.decode = () => Promise.reject(Error('decode unavailable'))
    """)
    home = f'http://127.0.0.1:{server.server_port}/ipad/'
    page.goto(home)
    page.wait_for_function('!!navigator.serviceWorker.controller')
    context.set_offline(True)
    page.reload()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && [...document.images].every(i=>i.naturalWidth)')
    context.set_offline(False)
    games = {
        'monsterborn': ('#nw button', '#dlg'),
        'crayon-corner': ('#cards > :first-child', '#palette'),
        'little-doctor': ('#play', '.pcard'),
        'embervault': ('nav button:nth-of-type(3)', 'text=Turn 1'),
        'tideborn': ('button.hero.primary', 'text=Willow Bay'),
    }
    assert page.locator('.game,.hero').count() == len(games)
    for slug, (start, target) in games.items():
        print(width, slug, flush=True)
        page.tap(f'a[href="../{slug}/"]')
        page.wait_for_url(f'**/{slug}/')
        page.tap(start)
        page.wait_for_selector(target)
        page.wait_for_function('!!navigator.serviceWorker.controller')
        if slug == 'monsterborn':
            for _ in range(5):
                page.tap('#dlg')
            assert page.evaluate("""stage.classList.contains('miniPad') &&
                cv.width===Math.round(cv.getBoundingClientRect().width) &&
                [...document.querySelectorAll('#dock .pads button')].filter(b=>b.offsetHeight)
                    .every(b=>b.offsetHeight>=44 && b.getBoundingClientRect().right<=innerWidth)""")
            page.tap('[data-a=skill]')
            page.wait_for_function("parseInt(document.querySelector('#mpt').textContent)<40")
            page.tap('#bMenu')
            page.tap('#sv')
            page.tap('#bMenu')
            page.tap('#tt')
            page.wait_for_selector('#cont')
            key = "localStorage.getItem('goblinReborn.save.v1')"
            save = page.evaluate(key)
            assert save
        if slug == 'little-doctor':
            page.locator('.pcard').first.tap()
        context.set_offline(True)
        page.reload()
        if slug == 'monsterborn':
            page.wait_for_selector('#cont')
            assert save == page.evaluate(key)
            page.tap('#cont')
            page.wait_for_selector('#hname')
            assert page.inner_text('#hname') == 'Gob'
        else:
            page.wait_for_selector(start)
        page.goto(home)
        page.wait_for_selector('.hero')
        context.set_offline(False)
        assert not errors, errors
    context.close()


if __name__ == '__main__':
    handler = partial(Handler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as playwright:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = playwright.chromium.launch(executable_path=shutil.which('chromium'),
                                             args=['--enable-unsafe-swiftshader'])
        check(browser, 768, 1024, 'iPad; CPU OS 15_8_7 like Mac OS X')
        check(browser, 1024, 768, 'Macintosh; Intel Mac OS X 10_15_7')
        browser.close()
        server.shutdown()
