"""Cumulative browser checks for Greenmire. Use tests/playtest.py for the full early campaign and offline upgrade."""
import shutil
import threading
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
        assert not page.locator('#visit,.doc,#fieldStart,#fieldResume').count()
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
        assert js("S==='menu' && fols[0].mode==='follow' && fols[0].loyalty===30")
        click('[data-m="0"]')
        click('button:has-text("Share meat")')
        click('[data-m="0"]')
        click('button:text-is("Gather")')
        click('#vx')
        js("Object.assign(fols[0],tp([63,60]),{work:24.9})")
        tick(.3)
        resume()
        assert js("fols[0].mode==='gather' && fols[0].xp===9 && G.res.wood===2 && fols[0].uid===1")
        # A final training session triggers evolution. The companion survives a defeat.
        js("Object.assign(fols[0],{lv:5,xp:319,mode:'train',work:24.98},tp([74,60]));P.hp=-2")
        tick(.8)
        click('#wake')
        resume()
        assert js("fols[0].name==='Cedar' && fols[0].evo && fols[0].lv===6 && fols[0].mode==='train'")
        print('5 recruit, refusal, food, work, evolution, defeat and reload OK')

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
        # Talk to a pack that is still at full strength. This banner must be approachable.
        fresh("G.q=5;G.res.meat=7;Object.assign(P,tp(tribes.alpha.tile));P.y+=36")
        assert js("!blocked(P.x,P.y,P.r) && !mobs.find(m=>m.k==='alpha').hunting")
        for _ in range(2):
            click('[data-a=use]')
            click('button:has-text("Trade 2 meat")')
            tick()
        click('[data-a=use]')
        click('button:has-text("Ally ·")')
        tick(.5)
        finish()
        resume()
        assert js("G.q===6 && G.res.meat===0 && loyal('alpha') && !mobs.some(m=>m.k==='alpha')")
        print('6 treaty, supply, challenge, conquest, pack loyalty and reload OK')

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

        # Scripted guards retain their own allegiance even in peacetime.
        fresh("G.q=6;Object.assign(P,tp([132,53]));qT=0")
        assert js("mobs.filter(m=>m.stray==='cage'&&hostile(m)).length===3")
        js("startRaid('first')")
        assert js("mobs.filter(m=>m.raid&&hostile(m)).length===8")
        fresh("G.q=5;Object.assign(P,tp([94,57]));P.x-=38;G.res.wood=6;G.res.meat=1")
        origin=js('roan.x')
        tick(.4)
        assert js('roan.x')>origin and js('!blocked(P.x,P.y,P.r)')
        shot('09-trader')
        # Direct tap on a moving actor.
        point=ev("qa.screen(...qa.scenario('[roan.x,roan.y-12]'))")
        (page.touchscreen.tap if mobile else page.mouse.click)(*point)
        tick()
        click('button:has-text("Buy 1 iron")')
        assert js('G.world.stock===1 && G.res.iron===1 && G.res.wood===3')
        js("Object.assign(P,tp([96,55]));P.y+=36")
        tick()
        click('[data-a=use]')
        shot('09-market')
        click('button:has-text("Post a watch")')
        resume()
        assert js("G.world.crossing==='camp' && G.world.ward===2 && G.res.wood===1 && G.res.meat===0")
        # Split a fractional turn at save and compare across two update rates.
        start=js('JSON.stringify(G.world)')
        simulate='''hz=>qa.scenario('(()=>{for(let i=0;i<'+hz+'*120;i++)worldTick(1/'+hz+');return JSON.stringify({...G.world,elapsed:+G.world.elapsed.toFixed(5)})})()')'''
        expected=ev(simulate,30)
        assert js('G.world.turn===6 && G.world.ward===0 && G.world.stock===3')
        js('G.world='+start)
        resume()
        js('G.world.elapsed-=.12')  # account for resume() ticking 120 ms
        assert expected==ev(simulate,120)
        js('for(let i=0;i<3;i++)regionalTurn(G.world)')
        assert js("G.world.crossing!=='camp' && G.q===5 && !G.flags.won")
        stats=js('''(()=>{
          const w=G.world,owners=new Set(),visits=new Set(),pack=new Set()
          const bytes=()=>new Blob([JSON.stringify(snapshot())]).size
          const before=bytes(),start=performance.now()
          for(let i=0;i<10000;i++){
            regionalTurn(w);owners.add(w.crossing);visits.add(w.patrol);pack.add(w.pack)
            if(w.herd<4||w.herd>16||w.pack<2||w.pack>8||w.stock>4)throw Error('unbounded world')
          }
          return {ms:performance.now()-start,before,after:bytes(),owners:owners.size,patrol:visits.size,pack:pack.size}
        })()''')
        assert stats['owners']==3 and stats['patrol']==2 and stats['pack']>3 and stats['after']-stats['before']<60,stats
        print('9 guards, trade, watch, 30/120 Hz replay and 10k regional turns OK',stats)
        fresh('''G.q=5;Object.assign(P,tp([105,58]))
            const spot=tp([94,58])
            mkMob('wolf',spot.x,spot.y,{cd:0})
            mkMob('boar',spot.x+28,spot.y,{hp:10})
            pairHunters()''')
        tick(.2)
        assert js("!mobs.some(m=>m.k==='boar') && !G.st.beast && G.kills===0")
        js("spawnT=0;for(let i=0;i<30;i++)spawnTick()")
        print("Frame samples",ev('''async()=>{
          const times=[]
          for(let i=0;i<80;i++){
            await new Promise(requestAnimationFrame)
            const t=performance.now();qa.tick(1/30,30);times.push(performance.now()-t)
          }
          times.sort((a,b)=>a-b)
          return {actors:qa.scenario('mobs.length'),median:times[40],p95:times[75],max:times[79],
            heapMB:performance.memory?.usedJSHeapSize/1048576}
        }'''))
        assert js("S==='play' && G.q===5")
        print('9 wild hunting with no trial credit OK')
        fresh('G.q=5;G.bld.farm=G.bld.forge=1;markBuildings()')
        probes=js('''sites.map(o=>{
          const route=findPath(P.x,P.y,o.x,o.y,true)
          return [o.id,Math.round(dist(route.at(-1)||P,o)),route.some(p=>blocked(p.x,p.y,pr()))]
        })''')
        assert all(d<56 and not blocked for _,d,blocked in probes),probes
        print('All',len(probes),'site approaches in reach OK')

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
