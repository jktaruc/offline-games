"""Targeting, cover and UI checks on a seeded field using real controls."""
import shutil
import threading
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import journey
game=journey.game


def run(browser, w, h):
    ctx=browser.new_context(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
    page=ctx.new_page()
    ev=page.evaluate
    errors=game.listen(page)
    page.goto(game.URL)
    page.wait_for_selector('#nw')

    def js(code):
        return ev("c=>qa.scenario(c)",code)

    def tick(t=.15):
        ev('t=>qa.tick(t)',t)

    def fresh(x,y,setup=''):
        ev('qa.fresh()')
        ev('p=>qa.set(...p)',[x,y])
        js(setup+';reveal(P.x,P.y)')
        tick()
        page.wait_for_timeout(100)
        tick()

    def shot(name):
        page.screenshot(path=game.OUT / f'{name}-{w}.png',scale='css')

    def tap(x,y):
        page.touchscreen.tap(*ev('p=>qa.screen(...p)',[x,y]))

    try:
        fresh(2256,1488)
        shot('north')
        page.tap('#mapBtn')
        box=page.locator('#bm').bounding_box()
        page.touchscreen.tap(box['x']+10,box['y']+10)
        assert 'Unexplored' in page.inner_text('#legend')
        shot('atlas')
        assert page.locator('#bm').bounding_box()==box
        page.get_by_role('button',name='Heartwell').tap()
        assert js('P.tgt?.mapTrip')
        tick(1.5)
        assert js("!G.found.spring && dist(P,tp([66,45]))<25")
        shot("heartwell")
        page.tap('[data-a=use]')
        assert js("G.found.spring && P.maxHp===106")
        page.tap('#dlg')
        page.reload()
        page.tap('#cont')
        tick()
        assert js("G.found.spring && P.maxHp===106 && !sites.find(o=>o.id==='spring').visible()")
        fresh(2576,1530)
        tap(2576,1488)
        tick(.3)
        assert js("G.found.snareKit && G.res.meat===2")
        page.tap('#dlg')
        tick()
        # Move the fixture to Reed, retaining the item acquired through play.
        ev('qa.set(1968,1520)')
        tick()
        page.tap('[data-a=use]')
        page.tap('[data-choice="0"]')
        page.fill('#nmi','Thyme')
        page.tap('#nf button[type=submit]')
        tick()
        assert js("fols[0].history.origin==='reed' && fols[0].name==='Thyme'")
        page.tap('#partyBtn')
        page.tap('#roster')
        page.tap('[data-bond="0"]')
        page.tap('[data-choice="0"]')
        assert js('G.res.meat===1 && fols[0].loyalty===84')
        page.tap('#partyBack')
        page.tap('#bMenu')
        page.tap('#tt')
        page.reload()
        page.tap('#cont')
        tick()
        assert js("fols[0].history.meals===1 && roleOf(fols[0])==='Herbalist' && !sites.find(o=>o.id==='reed').visible()")
        js('P.hp=45')
        tick(1.1)
        assert js('P.hp>=57')
        print(w, 'landmark walk, health, pack, recruit, care, reload and healing OK')
        fresh(2478,1552,"""addFol('wolf','Fern')
          window.quarry=mkMob('wolf',2544,1552,{cd:4,spd:0,wt:8})""")
        tap(2544,1540)
        assert js('P.tgt?.m===quarry')
        tick(.15)
        assert js('cover.size>0')
        shot('pine')
        tick(.8)
        assert js('quarry.hp<quarry.max && !G.cut.length')
        fresh(2224,1500,"addFol('wolf','Fern')")
        page.tap('#partyBtn')
        shot('strip')
        assert ev("""Array.from(document.querySelectorAll('#quick button')).every(b=>{
          const r=b.getBoundingClientRect()
          return r.right<=innerWidth&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
        })""")
        page.tap('#roster')
        shot('roster')
        page.tap('#partyBack')
        assert not errors, errors
        print(w,h,'field, cover, target and strip OK')
    except Exception:
        print(w,h,errors)
        shot('field-error')
        raise
    finally:
        ctx.close()


if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),game.Server)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    game.URL=f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        for dims in [(390,844),(844,390),(768,1024),(1280,800)]:
            run(browser,*dims)
