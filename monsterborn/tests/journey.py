"""Cumulative browser checks for Greenmire. Use tests/playtest.py for the full early campaign and offline upgrade."""
import os
import shutil
import threading
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import playtest as game

OUT = game.OUT
# Inject only into the local server response. This gives each scenario its own
# real campaign state without exposing cheats or test code on the public page.
game.FIXTURES += """,
 scenario(body){return eval(body)},
 fresh(){
   hide();$('dlg').hidden=true;$('toast').replaceChildren()
   newState('Moss');map.set(BASEMAP);seen.fill(0);fols=[];G.fols=fols
   G.q=2;G.gear=1;resetWorld();begin();this.set(2190,1980)
   G.tod=218;P.face=0;P.hp=P.maxHp;hudT=0;paintMini()
 }
"""


def play(browser, mobile):
    width,height = (390,844) if mobile else (1000,680)
    context = browser.new_context(viewport=dict(width=width,height=height),has_touch=mobile,
                                  is_mobile=mobile,device_scale_factor=1,reduced_motion='reduce')
    page = context.new_page()
    errors = game.listen(page)
    ev = page.evaluate
    click = page.tap if mobile else page.click

    def js(code):
        return ev('code=>qa.scenario(code)', code)

    def tick(t=.12):
        ev('t=>qa.tick(t)',t)
        page.wait_for_timeout(35)

    def shot(name):
        tick(.04)
        page.screenshot(path=OUT/(name+('-touch' if mobile else '')+'.png'),scale='css')

    def fresh(code=''):
        ev('qa.fresh()')
        js(code)
        tick()
        tick()

    def finish():
        while js('S')=='talk':
            click('#dlg')
        tick()

    def resume():
        js('save()')
        page.reload()
        click('#cont')
        tick()

    try:
        page.goto(game.URL)
        page.wait_for_selector('#nw')
        assert not page.locator('#visit,.doc').count()
        shot('02-title')
        click('#nw button')
        tick()
        finish()
        assert js('chamberView && G.q===0')
        fresh()
        click('#bEvo')
        assert not page.locator('[data-n=king]').count()
        click('#ex')
        resume()
        assert js("G.name==='Moss' && rank()===1")
        if not mobile:
            # Paired daylight walk / night attack across the existing locations.
            ev("""()=>{
              const sheet=document.createElement('canvas')
              sheet.width=1200;sheet.height=824
              const g=sheet.getContext('2d')
              g.imageSmoothingEnabled=false
              const points=[[16,14],[35,34],[70,59],[78,22],[21,80],[82,110],[136,15],[118,58]]
              for(const [i,p] of points.entries())for(const night of [0,1]){
                qa.scenario('Object.assign(P,tp(['+p+']));G.tod='+(night?10:220)+';walking='+!night+';P.acd='+(night?.22:0)+';draw()')
                g.drawImage(cv,(i%4)*300,(Math.floor(i/4)*2+night)*206,300,206)
              }
              sheet.id='sheet';sheet.style='position:absolute;left:0;top:0;z-index:100'
              document.body.append(sheet)
            }""")
            page.locator('#sheet').screenshot(path=OUT/'02-atlas.png')
            ev('sheet.remove()')
        print('2 presentation and resume OK',width)

        fresh("Object.assign(P,tp([51,48]));P.x-=32")
        click('[data-a=use]')
        finish()
        assert js('G.found.hearth && G.res.meat===2')
        resume()
        assert js("G.found.hearth && !nearbySite(P,50)")
        fresh("Object.assign(P,tp([97,58]));mkMob('wolf',P.x+30,P.y,{cd:.18})")
        assert js('!!mobs[0].wind && P.hp===90')
        shot('03-windup')
        page.keyboard.down('a')
        tick(.3)
        page.keyboard.up('a')
        assert js('P.hp===90')
        fresh("Object.assign(P,tp([97,58]));mkMob('knight',P.x+40,P.y,{cd:1,avenger:1})")
        click('[data-a=atk]')
        assert js('mobs[0].hp===190')
        tick(.16)
        assert js('mobs[0].hp<190')
        print('3 discovery, attack delay and evasion OK')

        fresh("P.lv=6;G.st.beast=15;G.st.eat=5;G.bld.hut=1;G.track='hob';G.deeds={blows:12,casts:0,survived:true};Object.assign(P,{x:ELDER.x-36,y:ELDER.y})")
        click('[data-a=use]')
        finish()
        assert js("P.form==='hob' && hasGift('blade') && defence()===7")
        resume()
        assert js("P.lineage.join(',')==='goblin,hob' && G.track==='warlord'")
        js("doEvolve('berserker');P.lv=18")
        click('#bEvo')
        click('#master')
        click('#ex')
        tick()
        assert 'Mastery' in page.inner_text('#tqt')
        click('[data-a=use]')
        finish()
        resume()
        assert js("specialist() && P.form==='berserker' && nextForms().length===0 && P.maxHp===190")
        shot('04-mastery')
        fresh("G.found.stone=true;G.deeds.casts=6;doEvolve('shaman')")
        assert js("hasGift('rune')")
        resume()
        click('[data-a=skill]')
        assert js('P.mp===P.maxMp-8')
        print('4 original rite, divergent mastery, skill discount and reload OK')

        fresh("Object.assign(P,tp([62,53]));P.y+=36;G.res.meat=4")
        click('[data-a=use]')
        shot('05-rescue')
        click('[data-choice="0"]')
        page.fill('#nmi','Cedar')
        click('#nf button[type=submit]')
        resume()
        assert js("fols.length===1 && fols[0].name==='Cedar' && G.res.meat===2 && G.found.fern")
        js("G.q=4;G.bld.hut=1;Object.assign(P,{x:VC.x,y:VC.y+20});fols[0].loyalty=32")
        tick()
        click('[data-a=use]')
        click('[data-t=fol]')
        click('[data-m="0"]')
        click('button:text-is("Hunt")')
        assert js("fols[0].mode==='follow' && fols[0].loyalty===30")
        click('[data-m="0"]')
        click('button:has-text("Share meat")')
        click('[data-m="0"]')
        click('button:text-is("Gather")')
        click('#vx')
        js("Object.assign(fols[0],tp([63,60]),{work:24.9})")
        tick(.3)
        resume()
        assert js("fols[0].mode==='gather' && fols[0].xp===9 && G.res.wood===2 && fols[0].uid===1")
        print('5 recruit, refusal, food, work, identity and reload OK')

        fresh("G.q=3;G.res.wood=9;Object.assign(P,tp(tribes.ash.tile));P.y+=38")
        for _ in range(2):
            click('[data-a=use]')
            click('[data-choice="0"]')
            tick()
        click('[data-a=use]')
        shot('06-terms')
        click('[data-choice="1"]')
        resume()
        assert js("loyal('ash') && G.res.wood===2 && G.res.stone===2 && tribeState('ash').supply===2")
        click('[data-a=use]')
        click('[data-choice="1"]')
        resume()
        assert js("G.res.stone===4 && tribeState('ash').supply===1")
        fresh("G.q=3;Object.assign(P,tp(tribes.ash.tile));P.y+=38")
        click('[data-a=use]')
        click('button:text-is("Challenge Kes")')
        js("hit(mobs.find(m=>m.chief),500,{src:'fol'})")
        click('button:text-is("Take the crossing")')
        resume()
        assert js("tribeState('ash').status==='held' && G.infamy===1 && G.res.stone===4 && !mobs.some(m=>m.chief)")
        print('6 treaty, supply, challenge, conquest and reload OK')

        fresh("G.q=6;G.res.meat=6;Object.assign(P,crossing);P.y+=36")
        for _ in range(2):
            click('[data-a=use]')
            click('button:has-text("Buy 2 iron")')
            tick()
        click('[data-a=use]')
        click('button:has-text("Pledge safe passage")')
        tick(.4)
        finish()
        assert js('G.q===7 && peace() && G.res.iron===4')
        js('G.bld.palisade=1;G.bld.forge=1;Object.assign(P,ford);P.y+=36')
        tick(.4)
        finish()
        resume()
        assert js('G.q===8 && !raidTimer && !raid')
        shot('07-ford')
        click('[data-a=use]')
        click('button:has-text("Deliver winter")')
        tick(.4)
        finish()
        assert js('G.q===9 && G.people.winter')
        js("G.q=11;Object.assign(P,tp([138,58]));P.y+=30")
        tick()
        click('[data-a=use]')
        click('button:has-text("Seal the peace")')
        tick(.4)
        finish()
        assert js('G.q===12 && G.flags.won && !G.flags.hero && !raid')
        fresh("G.q=6;Object.assign(P,crossing);P.y+=36")
        click('[data-a=use]')
        click('button:has-text("Raid the caravan")')
        assert js('G.people.rep===-6 && mobs.filter(m=>m.avenger).length===3')
        resume()
        assert js("G.people.sacked && !peace() && hostile(mkMob('archer',P.x+140,P.y))")
        print('7 Eastford trade, winter aid, treaty and retaliation OK')

        fresh("G.q=5;G.bld.hut=G.bld.farm=G.bld.forge=1;markBuildings();G.res.meat=4;Object.assign(P,tp([67,64]));P.y+=39")
        click('[data-a=use]')
        click('button:has-text("Stock the pantry")')
        tick()
        click('[data-a=use]')
        shot('08-hearth')
        click('button:has-text("Welcome a family")')
        resume()
        assert js('G.vil.length===6 && G.camp.food===1 && G.vil[5].job==="wood"')
        click('[data-a=use]')
        click('button:has-text("Stock the pantry")')
        tick()
        click('[data-a=use]')
        click('button:has-text("Feed the watch")')
        assert js('hurtT(TOTEM,20);G.totem===587')
        js("Object.assign(P,tp([75,61]));P.y+=38;G.res.iron=2;G.res.stone=4")
        tick()
        initial=js('atkOf()')
        click('[data-a=use]')
        click('button:has-text("Hone the blades")')
        resume()
        assert js("G.camp.blades&&G.res.iron===0&&G.res.stone===0") and js('atkOf()')==initial+3
        shot('08-forge')
        print('8 beds, meals, immigration, defence and workshop OK')
        # NEXT
        assert not errors,errors
    except Exception:
        print(errors)
        page.screenshot(path=OUT/'failed.png')
        raise
    finally:
        context.close()


if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),game.Server)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    game.URL=f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        for mobile in (False, True):
            play(browser,mobile)
        browser.close()
