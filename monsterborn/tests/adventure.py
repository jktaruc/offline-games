"""Phase 11 browser regressions. All fixtures stay in the local Playwright server."""
import shutil
import threading
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright
import journey

game = journey.game


def run(browser, width, height):
    phone = width < 600
    ctx = browser.new_context(viewport=dict(width=width, height=height), has_touch=phone, is_mobile=phone)
    page = ctx.new_page()
    errors = game.listen(page)
    click = page.tap if phone else page.click
    tap = page.touchscreen.tap if phone else page.mouse.click
    key = page.keyboard
    ev = page.evaluate

    def js(code):
        return ev("c=>qa.scenario(c)", code)

    def tick(t=.16):
        ev("t=>qa.tick(t)", t)

    def fresh(code=''):
        ev("qa.fresh()")
        if code:
            js(code)
        tick()
        page.wait_for_timeout(100)
        tick(.04)

    def world(x, y):
        tap(*ev('([x,y])=>qa.screen(x,y)', [x, y]))

    def shot(name):
        page.screenshot(path=game.OUT / f'{name}-{width}.png', scale='css')

    def map_at(x, y):
        tap(*ev("""([x,y])=>{
          const m=document.getElementById('bm'),r=m.getBoundingClientRect()
          return [r.left+m.clientLeft+m.clientWidth*x/150,r.top+m.clientTop+m.clientHeight*y/120]
        }""", [x, y]))

    try:
        page.goto(game.URL)
        page.wait_for_selector('#nw')
        assert js('!audio && mix.music===10')
        fresh("Object.assign(P,tp([97,58]));for(let i=0;i<3;i++)mkMob('wolf',P.x,P.y,{cd:1})")
        tick(.45)
        gap = js("Math.min(...mobs.map(m=>dist(m,P)))")
        assert gap >= 31, gap
        shot('spacing')
        key.down('d')
        tick(.8)
        key.up('d')
        assert js('P.x>3220')
        print(width, 'three wolves, gap and escape OK', gap)
        fresh('Object.assign(P,{x:1568,y:1552})')
        world(1648,1540)
        tick(.04)
        assert page.inner_text('#action') == 'Search'
        click('[data-a=use]')
        tick(.6)
        assert js("S==='talk' && G.found.hearth && !P.tgt")
        fresh('Object.assign(P,{x:1568,y:1552})')
        world(1648,1540)
        tick(.04)
        key.down('a')
        tick(.22)
        key.up('a')
        assert js('!P.tgt && !G.found.hearth')
        fresh('Object.assign(P,{x:1568,y:1552})')
        world(1648,1540)
        click('[data-a=atk]')
        tick(.6)
        assert js('!P.tgt && !G.found.hearth')
        fresh('Object.assign(P,{x:1918,y:1712});G.res.meat=2')
        world(2000,1700)
        tick(.04)
        assert page.inner_text('#action') == 'Help'
        tick(.5)
        assert 'Free her' in page.inner_text('#ov')
        print(width, 'locked Search, cancellation and rescue approach OK')
        fresh("G.st.beast=3;G.track='hob';addFol('wolf','Fern')")
        assert 'or ' in page.inner_text('#tqd') and '(3/15)' in page.inner_text('#tqd')
        click('#tqb')
        assert 'Lead the northern pack' in page.inner_text('#ov')
        click('#ex')
        js("tribeState('alpha').status='allied'")
        tick(.04)
        assert js("curStep('hob')===1 && G.st.beast===3")
        click('#bMenu')
        assert 'Standing' in page.inner_text('#ov')
        page.locator('[data-vol=music]').press('Home')
        click('#tt')
        page.reload()
        click('#cont')
        tick()
        assert js("mix.music===0 && fols[0].name==='Fern' && G.st.beast===3")
        print(width, 'trial alternate, authority and saved mute OK')
        fresh('Object.assign(P,tp([97,58]));reveal(P.x,P.y)')
        click('#mapBtn')
        map_at(77, 27)
        assert 'Unexplored' in page.inner_text('#legend')
        assert js('bigmap && !P.tgt')
        shot('fog')
        map_at(101.5,58.5)
        assert js('P.tgt?.mapTrip')
        click('#mapBtn')
        shot('route')
        click('#stopTrip')
        assert js('!P.tgt && !bigmap')
        js('for(let y=0;y<MH;y++)seen[tid(99,y)]=0')
        click('#mapBtn')
        map_at(103.5,58.5)
        assert 'No explored trail' in page.inner_text('#legend')
        click('#mx')
        print(width, 'fog, connected route, cancellation and gap in discovered path OK')
        # Form perks and alternate credit must work without touching original counters.
        fresh("G.track='shaman';G.found.stone=true;G.deeds.casts=4;G.st.skill=5")
        assert 'Echo hits 4/6' in page.inner_text('#tqd')
        click('#tqb')
        assert '4/6 foes' in page.inner_text('#ov')
        shot('echo-deeds')
        click('#ex')
        fresh("""Object.assign(P,tp([97,58]));doEvolve('shaman')
          const f=addFol('wolf','Fern');f.hp=30;f.x=P.x-50;f.y=P.y
          mkMob('orc',P.x+86,P.y,{cd:3})""")
        click('[data-a=skill]')
        tick(.45)
        assert js("fols[0].hp>=36 && G.deeds.casts===1 && nextMend>now")
        js('P.scd=0')
        click('[data-a=skill]')
        tick(.45)
        assert js("fols[0].hp<40 && G.deeds.casts===1")
        fresh("""Object.assign(P,tp([97,58]));doEvolve('hob')
            mkMob('wolf',P.x+52,P.y,{cd:3,max:90,hp:90})""")
        click('[data-a=skill]')
        assert js("mobs[0].recoil>=.59")
        fresh("""Object.assign(P,tp([97,58]));doEvolve('sneak')
              mkMob('wolf',P.x+170,P.y,{cd:3,wt:10})""")
        assert js("P.spd>150 && P.crit>.15 && heritage('sneak') && mobs[0].x===P.x+170")
        js("mobs[0].x-=25")
        tick(.2)
        assert js("mobs[0].x<P.x+140")
        js("G.deeds.blows=12;G.deeds.champion=true")
        assert js("fulfilled('hob',1) && G.st.eat===0")
        fresh("G.rescued=['lake'];G.bld.hut=1;addFol('wolf','Fern').loyalty=75;addFol('boar','Bud').loyalty=75")
        assert js("fulfilled('warlord',1) && fulfilled('hexer',0) && !loyal('alpha') && !G.named")
        print(width, 'deed progress, Life spark on hit, Slam, Sneak and legacy counters OK')
        for count in (2,4,6):
            fresh(f"""G.q=5;G.bld.hut=2;G.vname='Ivy';Object.assign(P,tp([97,58]));
              for(const k of ['wolf','spider','orc','goblin','lizard','outcast'].slice(0,{count}))
                addFol(k,k==='wolf'?'Fern':MOB[k].n)
            """)
            tick(1.35)
            assert js("fols.every(f=>dist(f,P)>=30 && !blocked(f.x,f.y,f.r))")
            assert js("fols.every(f=>fols.every(g=>f===g||dist(f,g)>23))")
            if count==2 and not phone:
                key.press('r')
            else:
                click('#partyBtn')
                assert js("S==='play'")
                if count==2: shot('quick')
                click('#roster')
            assert page.locator('[data-order]').count()==6
            assert page.locator('.partyInfo').count()==count
            assert 'Shadow Wolf' in page.inner_text('#ov')
            assert ev("document.getElementById('ov').scrollWidth<=innerWidth")
            if count==6:
                shot('orders')
            click('[data-order=hold]')
            key.down('d')
            tick(.64)
            key.up('d')
            assert js("order==='hold' && fols.every(f=>dist(f,f.post)<20)")
            click('#partyBtn')
            click('[data-order=regroup]')
            tick(2.15)
            assert js("order==='follow' && fols.every(f=>dist(f,P)<125)")
            click('#partyBtn')
            click('[data-order=defend]')
            tick(.6)
            assert js("order==='defend'")
            js("window.boarTest=mkMob('boar',P.x+78,P.y,{hp:750,max:750,spd:0,cd:10,wt:10})")
            tick(.1)
            assert js("boarTest.hp===750")
            click('#partyBtn')
            click('[data-order=attack]')
            assert js('pickEnemy')
            tap(*ev("qa.screen(...qa.scenario('[boarTest.x,boarTest.y-10]'))"))
            assert js("focus===boarTest && order==='attack'")
            assert 'Tap a foe' not in page.inner_text('#toast')
            tick(.85)
            shot(f'fight-{count}')
            assert js("boarTest.hp<750 && fols.some(f=>f.xp>0)")
            assert js("fols.every(f=>dist(f,P)>25)")
            click('#partyBtn')
            click('[data-order=retreat]')
            hp=js('boarTest.hp')
            tick(1.15)
            assert js("order==='retreat' && !focus && fols.every(f=>!f.foe)")
            assert js("boarTest.hp") == hp
            click('#partyBtn')
            click('[data-order=follow]')
            assert js("order==='follow'")
            print(width, count, 'formation, six orders, focus, XP and retreat OK')
        # A test-only rock enclosure leaves the foe visible but unreachable.
        fresh("""G.q=5;G.bld.hut=1;Object.assign(P,tp([97,58]))
             addFol('wolf','Fern')
             for(let y=57;y<=59;y++)for(let x=99;x<=101;x++)
               if(x!==100||y!==58)setTile(x,y,3)
             const pos=tp([100,58])
             window.caged=mkMob('boar',pos.x,pos.y,{hp:400,max:400,spd:0,cd:10,wt:10})
             setOrder('attack',caged)""")
        tick(3.2)
        assert js("caged.hp===400 && !focus && fols[0].avoid===caged && !fols[0].foe")
        print(width, 'unreachable target abandoned without damage OK')
        fresh("""G.q=5;G.bld.hut=1;Object.assign(P,tp([97,58]))
             const f=addFol('wolf','Fern');f.temper='wary';f.hp=9
             addFol('goblin','Reed').mode='gather'
             mkMob('orc',P.x+88,P.y,{cd:2})""")
        tick(.8)
        assert js("fols[0].flee && !fols[0].foe && fols[0].mode==='follow'")
        click('#partyBtn')
        click('[data-order=regroup]')
        tick(.6)
        assert js("fols[1].mode==='gather' && fols[1].work>0")
        click('#bMenu')
        click('#tt')
        page.reload()
        click('#cont')
        tick()
        assert js("fols[0].name==='Fern' && fols[1].mode==='gather' && order==='follow'")
        print(width, 'injury, regroup, duty isolation and identity across save OK')
        assert not errors, errors
    except Exception:
        page.screenshot(path=game.OUT / f'adventure-error-{width}.png', scale='css')
        print(js("[S,P.x,P.y,P.tgt?.npc?.id]"), errors)
        raise
    finally:
        ctx.close()


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), game.Server)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    game.URL = f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        for viewport in ((1060,705),(390,844),(360,800)):
            run(browser, *viewport)
        browser.close()
