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
    page.set_default_timeout(45000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script("""
        Object.defineProperty(navigator,'maxTouchPoints',{value:5})
        delete CanvasRenderingContext2D.prototype.roundRect
        delete window.OffscreenCanvas
        const supports = CSS.supports.bind(CSS)
        CSS.supports = (...args) => !args.join('').includes('cqw') && supports(...args)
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
        'through-wild-eyes': ('#cockatoo', '#hud[data-state="Perched"]'),
        'through-wild-eyes-beta': ('#duck', '#hud[data-state="Swimming"]'),
        'cube-quest': ('text=Continue Adventure', 'text=Meet your cube'),
        'sunny-isle': ('#play', '#jump'),
        'detective-pip': ('#go-myst', '#pop-ok'),
        'jeepney': ('#start', '#gas'),
        'pandesal': ('#start', '#load-go'),
        'bubble-reef': ('#play-btn', '#homerow'),
        'sari-sari': ('#cv', '#amount'),
        'skyfold': ('.sl-new', '#c-go'),
        'monsterborn': ('#nw button', '#dlg'),
        'crayon-corner': ('#cards > :first-child', '#palette'),
        'little-doctor': ('#play', '.pcard'),
        'embervault': ('nav button:nth-of-type(3)', 'text=Turn 1'),
        'tideborn': ('button.hero.primary', 'text=Willow Bay'),
    }
    assert page.locator('.game,.hero').count() == len(games)
    for slug, (start, target) in games.items():
        print(width, slug, flush=True)
        if slug == 'through-wild-eyes-beta':
            original = page.evaluate("localStorage.getItem('through-wild-eyes.v2')")
            assert original
        page.tap(f'a[href="../{slug}/"]')
        page.wait_for_url(f'**/{slug}/')
        # Animated title buttons may never be stationary. Tap their visible center.
        control = page.locator(start).first
        control.wait_for()
        control.evaluate('el => el.scrollIntoView({block:"center"})')
        control.tap(force=True)
        page.wait_for_selector(target)
        page.wait_for_function('!!navigator.serviceWorker.controller')
        if slug == 'through-wild-eyes':
            assert page.input_value('#quality') == '0'
            page.tap('#flap')
            page.wait_for_selector('#hud[data-state="Gliding"]')
        if slug == 'through-wild-eyes-beta':
            assert page.input_value('#quality') == '0'
            if page.is_visible('#skipLesson'):
                page.tap('#skipLesson')
            page.tap('#cue')
            page.wait_for_function('book.duck.meals === 1')
            page.wait_for_function("document.querySelector('#offlineStatus').textContent.startsWith('Ready offline')")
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
        if slug == 'cube-quest':
            page.tap('text=Six')
        if slug == 'sunny-isle':
            page.tap('#jump')
        if slug == 'detective-pip':
            page.tap('#pop-ok')
            page.wait_for_selector('#m-hint')
            page.goto(home + '../detective-pip/simple/index.html')
            page.tap('#play', force=True)
            page.tap('#go')
            page.wait_for_function("document.querySelector('#scene').offsetWidth > 300")
            page.goto(home + '../detective-pip/')
        if slug == 'jeepney':
            page.tap('#horn')
        if slug == 'pandesal':
            page.tap('#load-go')
            page.tap('#call')
        if slug == 'bubble-reef':
            for letter in 'fj':
                page.tap(f'.key[data-k="{letter}"]', force=True)
            page.wait_for_selector('.bub.s0')
            page.wait_for_function("document.querySelector('#stage').offsetWidth > 300 && document.querySelector('.bub.s0').offsetWidth > 80")
        if slug == 'sari-sari':
            page.wait_for_function("document.querySelector('#amount').textContent !== '₱0'")
        if slug == 'skyfold':
            page.tap('#c-go')
            page.wait_for_selector('#cine')
            if width < height:
                page.tap('#rot-ok')
            if page.is_visible('#a2hs-ok'):
                page.tap('#a2hs-ok')
            page.touchscreen.tap(width / 2, height / 2)
            assert page.locator('#touch:not([hidden])').count()
            start = '.sl-play'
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
            if slug == 'through-wild-eyes':
                page.tap('#fox')
                page.wait_for_selector('#hud[data-state="Hanging"]')
            if slug == 'through-wild-eyes-beta':
                page.tap('#duck')
                page.wait_for_selector(target)
                assert page.evaluate('book.duck.meals === 1')
                assert page.evaluate("localStorage.getItem('through-wild-eyes.v2')") == original
            if slug in ('cube-quest', 'sunny-isle', 'detective-pip', 'jeepney',
                        'pandesal', 'bubble-reef', 'sari-sari', 'skyfold'):
                assert page.evaluate("window.mini4Graphics && !!CanvasRenderingContext2D.prototype.roundRect")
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
