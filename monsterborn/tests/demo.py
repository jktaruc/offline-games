"""Focused Phase 10 regressions. All state fixtures live in the loopback response."""
import shutil
import threading
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright
import journey  # Extends the existing playtest harness with scenario and fresh.

game = journey.game


def check(browser, width, height):
    phone = width < 600
    context = browser.new_context(viewport=dict(width=width, height=height),
                                  has_touch=phone, is_mobile=phone, device_scale_factor=1)
    page = context.new_page()
    errors = game.listen(page)
    click = page.tap if phone else page.click
    ev = page.evaluate

    def js(code):
        return ev("c=>qa.scenario(c)", code)

    def tick(t=.16):
        ev("t=>qa.tick(t)", t)

    def fresh(code):
        ev("qa.fresh()")
        js(code)
        tick()

    def shot(name):
        page.screenshot(path=game.OUT / f'{name}-{width}.png', scale='css')

    try:
        page.goto(game.URL)
        page.wait_for_selector('#nw')
        assert not page.locator('#visit,#fieldStart,#fieldResume').count()
        fresh("Object.assign(P,tp([97,58]));mkMob('boar',P.x+96,P.y,{angry:1,cd:0})")
        assert js("mobs[0].wind.rush")
        page.wait_for_timeout(300)
        tick(.04)
        shot("charge")
        page.keyboard.down('s')
        tick(.6)
        page.keyboard.up('s')
        tick(.4)
        assert js("P.hp===90 && mobs[0].recoil>0")
        fresh("Object.assign(P,tp([97,58]));mkMob('boar',P.x+96,P.y,{angry:1,cd:0})")
        tick(.8)
        assert js("P.hp<90")
        fresh("Object.assign(P,tp([79,48]));mkMob('wolf',P.x-24,P.y,{hp:1})")
        page.keyboard.down('j')
        tick(1.5)
        page.keyboard.up('j')
        assert js("G.kills===1 && !G.st.gather && !thp[tid(79,49)]")
        tick(.5)
        click('[data-a=atk]')
        tick(.26)
        click('[data-a=atk]')
        tick(.28)
        assert js("thp[tid(79,49)]===2")
        fresh("G.q=4;Object.assign(P,tp([97,58]));mkMob('slime',P.x+32,P.y,{hp:4})")
        tap = page.touchscreen.tap if phone else page.mouse.click
        tap(*ev("qa.screen(3152,1872)"))
        tick()
        assert js("S==='play' && !P.tgt && P.mp===40")
        assert page.inner_text('#action') == 'Name'
        click('[data-a=use]')
        page.fill('#nmi', 'Wisp')
        click('#nf button[type=submit]')
        assert js("fols[0].name==='Wisp' && P.mp===25")
        print(width, 'charge dodge/hit, combat hold, buffered strike, explicit naming OK')
        assert not errors, errors
    except Exception:
        print(errors)
        shot('failed-demo')
        raise
    finally:
        context.close()


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), game.Server)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    game.URL = f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        for size in [(1152, 768), (390, 844), (360, 800)]:
            check(browser, *size)
        browser.close()
