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
        assert js("authority()===2 && rankName()==='Recognised Goblin' && folCap()===2")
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
        fresh("G.q=5;P.lv=6;G.st.skill=2;checkEvo();G.deeds.casts=6;G.found.stone=true;G.named=1;Object.assign(P,{x:ELDER.x-38,y:ELDER.y})")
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
        assert 'evob' in page.get_attribute('#bEvo','class')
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
        fresh("G.q=5;P.lv=6;G.st.skill=25;G.named=1")
        assert js("trialDone('shaman') && !trialDone('hob') && !trialDone('sneak')")
        print(width, 'old and alternate requirements, portraits, reveal, skip, reload OK')
        js("G.track='hob';Object.assign(P,{x:ELDER.x-38,y:ELDER.y})")
        click('[data-a=use]')
        assert 'An unexpected path' in page.inner_text('#ov')
        click('#leave')
        assert js("P.form==='goblin' && G.track==='hob'")
        fresh("G.q=3;G.found.stone=G.found.hearth=true;Object.assign(P,{x:ELDER.x-38,y:ELDER.y})")
        click('[data-a=use]')
        click('button:has-text("Report both")')
        tick(.5)
        while js("S==='talk'"):
            click('#dlg')
        tick(.5)
        assert js("G.flags.ranger && G.q===5 && !G.bld.hut && !G.named && !fols.length")
        fresh("G.q=3;G.bld.hut=1;addFol('wolf','Cedar').loyalty=65;Object.assign(P,{x:VC.x,y:VC.y+30})")
        assert js("authority()===3 && folCap()===4 && rankName()==='Warband Leader'")
        click('[data-a=use]')
        click('[data-t=fol]')
        js("G.res.meat=1")
        click('[data-m="0"]')
        shot('trust')
        click('button:has-text("Share meat")')
        assert js("authority()===4 && rankName()==='Chieftain' && folCap()===5")
        shot('warband')
        click('#vx')
        page.reload()
        click('#cont')
        tick()
        assert js("authority()===4 && fols[0].loyalty===77 && P.form==='goblin'")
        js("fols[0].temper='wary';claim('ash','held')")
        assert js("fols[0].loyalty===73 && G.notoriety===4")
        fresh("""Object.assign(P,tp([79,47]))
            const f=addFol('wolf','Cedar')
            Object.assign(f,tp([79,51]))
            mkMob('slime',P.x-48,P.y)
        """)
        tick(1.9)
        assert js("dist(fols[0],P)<105 && !blocked(fols[0].x,fols[0].y,fols[0].r) && !mobs[0].angry")
        page.wait_for_timeout(100)
        tick(.04)
        shot("regroup")
        print(width, 'solo route, authority, extra capacity, regroup and passive target restraint OK')
        # Real drawing path must retain a solid trunk with meadow underneath.
        assert js("get(79,49)===1 && groundMaterial(79,49)===0")
        fresh("Object.assign(P,tp([97,58]));reveal(P.x,P.y)")
        click('#mapBtn')
        assert js("bigmap")
        shot('map')
        box = page.locator('#bm').bounding_box()
        tap(box['x'] + 10, box['y'] + 10)
        assert js("bigmap && !P.tgt")
        tap(*ev("""()=>{
            const c=document.getElementById('bm'),b=c.getBoundingClientRect()
            return [b.left+c.clientLeft+c.clientWidth*101.5/150,
                b.top+c.clientTop+c.clientHeight*58.5/120]
        }"""))
        assert js("!bigmap && P.tgt.mapTrip")
        tick(1.2)
        assert js("P.x>3200 && !P.tgt")
        click('#bMenu')
        page.locator('[data-vol=music]').press('Home')
        page.locator('[data-vol=music]').press('ArrowRight')
        page.locator('[data-vol=effects]').press('Home')
        shot('audio')
        assert js("mix.music===5 && mix.effects===0 && audio.state==='running'")
        assert ev("document.getElementById('ov').scrollWidth<=innerWidth")
        click('#tt')
        page.reload()
        click('#cont')
        tick()
        assert js("mix.music===5 && mix.effects===0 && channels.effects.gain.value===0")
        print(width, 'isolated ground, map fog and walking, audio settings and reload OK')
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
