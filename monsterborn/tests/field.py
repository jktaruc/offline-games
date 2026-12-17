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
        ev('qa.set(2576,1530)')
        tick()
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
        page.tap('#mapBtn')
        page.get_by_role('button',name='Heartwell',exact=False).tap()
        tick(2.2)
        assert js('G.found.herbalLore')
        page.tap('#mapBtn')
        page.get_by_role('button',name='Echo stone',exact=False).tap()
        tick(2)
        page.tap('[data-a=use]')
        assert js("fulfilled('shaman',0) && G.st.skill===0 && !G.kills")
        page.tap('#dlg')
        tick()
        page.tap('#portrait')
        assert 'Standing' in page.inner_text('#ov')
        shot('authority')
        page.tap('#rankParty')
        page.tap('#partyBack')
        print(w,'noncombat trial from visiting both sites with an herbalist OK')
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
        # The HUD can resize the canvas. Let the layout settle, then
        # render the frame that the controlled clock otherwise withholds.
        page.wait_for_timeout(100)
        tick()
        assert js('cx.getImageData(cv.width/2,cv.height/2,1,1).data[3]===255')
        shot('strip')
        assert ev("""Array.from(document.querySelectorAll('#quick button')).every(b=>{
          const r=b.getBoundingClientRect()
          return r.right<=innerWidth&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
        })""")
        page.tap('#roster')
        shot('roster')
        page.tap('#partyBack')
        # One contribution short of Lv 6. The last hit, second rite,
        # delegation and persistence are driven through the game controls.
        fresh(3120,1872,"""G.q=5;G.bld.hut=1;G.found.stone=true
          P.mp=0
          const f=addFol('wolf','Fern')
          Object.assign(f,{lv:5,xp:319,loyalty:80})
          f.history.wins=3
          mkMob('boar',P.x+66,P.y,{hp:150,max:150,spd:0,wt:10,cd:3})""")
        page.tap('#partyBtn')
        page.tap('[data-order=attack]')
        tap(3186,1862)
        tick(1.3)
        assert js('fols[0].lv===6 && fols[0].evo && canAwaken(fols[0])')
        page.tap('#partyBtn')
        page.tap('#roster')
        assert 'Rite ready' in page.inner_text('#ov')
        page.tap('[data-bond="0"]')
        page.get_by_text('Choose a permanent rite').tap()
        shot('second-rite')
        path='briar' if w in (390,768) else 'echo'
        page.tap('[data-choice="0"]' if path=='briar' else '[data-choice="1"]')
        tick(.2)
        for _ in range(15):
            if js('!!(fols[0].brace || fols[0].echoAt)'):
                break
            tick(.1)
        if path=='briar':
            assert js("roleOf(fols[0])==='Sentinel' && fols[0].brace>now && fols[0].max===104")
        else:
            assert js("roleOf(fols[0])==='Flanker' && fols[0].echoAt>now && fols[0].foe.slow>0 && P.mp>=4")
        page.wait_for_function("!document.querySelector('#toast div')")
        tick(.04)
        shot('adapted')
        identity=js('[fols[0].uid,fols[0].name,fols[0].lv,fols[0].max,fols[0].history,fols[0].loyalty]')
        assert identity[4]['rite']==path and identity[4]['wins']==3
        page.tap('#partyBtn')
        page.tap('#roster')
        page.tap('[data-bond="0"]')
        page.get_by_text('Delegate a duty').tap()
        page.get_by_role('button',name='Train',exact=True).tap()
        page.tap('#partyBack')
        page.reload()
        page.tap('#cont')
        tick()
        assert js("fols[0].mode==='train' && !canAwaken(fols[0])")
        assert js('[fols[0].uid,fols[0].name,fols[0].lv,fols[0].max,fols[0].history,fols[0].loyalty]')==identity
        print(w, path, 'identity, rite, delegation and reload OK')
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
