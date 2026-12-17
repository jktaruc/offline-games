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
        fresh("P.lv=6;G.st.skill=2;G.deeds.casts=6;G.found.stone=true;G.named=1;Object.assign(P,{x:ELDER.x-38,y:ELDER.y})")
        click('#bEvo')
        assert page.locator('[data-portrait]').count()==4
        assert not page.locator('[data-n=king]').count()
        shot('paths')
        click('[data-n=shaman]')
        assert ev('document.getElementById("ov").scrollWidth<=innerWidth')
        click('#trk')
        shot('echo')
        click('#ex')
        tick()
        assert 'Return to Elder' in page.inner_text('#tqd')
        click('[data-a=use]')
        for _ in range(3):
            click('#dlg')
        tick(.78)
        assert js("ceremony.old==='goblin' && P.form==='shaman' && G.st.skill===2")
        shot('rite')
        tick(.75)
        shot('new-form')
        tap(width//2,height//2)
        tick()
        assert js("!ceremony && !P.tgt && P.lineage.length===2 && hasGift('rune')")
        page.reload()
        click('#cont')
        tick()
        assert js("P.form==='shaman' && !ceremony && P.maxMp===80")
        assert page.inner_text('#magic')=='Fireball'
        fresh("P.lv=6;G.st.skill=25;G.named=1")
        assert js("trialDone('shaman') && !trialDone('hob') && !trialDone('sneak')")
        print(width, 'old and alternate requirements, portraits, reveal, skip, reload OK')
        js("G.track='hob';Object.assign(P,{x:ELDER.x-38,y:ELDER.y})")
        click('[data-a=use]')
        assert 'An unexpected path' in page.inner_text('#ov')
        click('#leave')
        assert js("P.form==='goblin' && G.track==='hob'")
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
