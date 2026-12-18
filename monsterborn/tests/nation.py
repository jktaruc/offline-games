"""Play a seeded new game through the ending using pointer and keyboard input."""
import shutil
import threading
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import trail

game = trail.game
# Read positions from the game to select actions, never modify the save or world.
game.FIXTURES += """,
 view(){
   const goal=QUESTS[G.q].tg()
   const near=mobs.filter(m=>hostile(m)&&m.k!=='civilian'&&(m.raid||dist(P,m)<400))
       .sort((a,b)=>dist(P,a)-dist(P,b))
   const target=near[0],hero=near.find(m=>m.k==='hero')
   const foe=m=>m&&[m.k,Math.ceil(m.hp),Math.round(dist(m,P)),m.x,m.y]
   return {S,q:G.q,progress:G.qc,lv:P.lv,hp:Math.ceil(P.hp),max:P.maxHp,mp:Math.floor(P.mp),
     x:Math.round(P.x),y:Math.round(P.y),goal:goal&&[goal.x,goal.y,Math.round(dist(P,goal))],
     time:Math.round(now),trip:!!P.tgt?.mapTrip,walking:!!P.tgt,authority:authority(),gear:rank(),
     notoriety:G.notoriety,...G.res,party:fols.map(f=>f.down?0:Math.ceil(f.hp)),totem:G.totem,
     left:raid?.left||0,raid:raid?.kind,hero:foe(hero),near:foe(target),ready:P.scd<=0,
     won:G.flags.won,heroDown:G.flags.hero,sacked:G.people.sacked,
     live:mobs.filter(m=>m.raid&&!m.dead).length,withdrawn:!mobs.some(m=>m.raid)}
 }
"""


def finish(page):
    page.set_default_timeout(7500)
    ev=page.evaluate
    click=page.click
    key=page.keyboard.press

    def read():
        return ev('qa.view()')

    def tick(seconds=.3):
        ev('t=>qa.tick(t,8)',seconds)
        return read()

    def shot(name):
        page.screenshot(path=game.OUT/(name+'.png'),scale='css')

    def log(name):
        s=read()
        print(name,{k:v for k,v in s.items() if k not in ('ready','walking','trip','party','sacked')})

    def talk():
        while read()['S']=='talk':
            print(page.inner_text('#dtext'))
            key('e')
        return tick(.35)

    def tap(x,y):
        u,v=ev('p=>qa.screen(...p)',[x,y])
        if ev('p=>document.elementFromPoint(...p)?.id==="cv"',[u,v]):
            page.mouse.click(u,v)
            return True
        return False

    def eat(s):
        if s['hp']<=s['max']-40 and s['meat'] and s['S']=='play':
            key('q')

    def walk():
        click('#mapBtn')
        click('#walkQuest')

    def objective():
        q=read()['q']
        for i in range(90):
            s=read()
            if s['q']!=q:
                return
            assert s['S']=='play',s
            if s['goal'][2]<53:
                print('Reached',q,'gap',s['goal'][2])
                return
            if not s['trip']:
                eat(s)
                if i and s.get('near') and s['near'][2]<140:
                    key('k')
                    key('j')
                    tick(.22)
                walk()
            tick(.56)
        raise AssertionError(read())

    def tap_goal():
        x,y,_=read()['goal']
        assert tap(x,y-9)
        tick(.25)

    def village():
        assert tap(2256,1848)
        tick(.65)
        click('[data-t=gob]')

    def ally():
        tap_goal()
        for _ in range(2):
            if page.is_enabled('[data-choice="1"]'):
                break
            click('[data-choice="0"]')
            tick(.2)
            tap_goal()
        click('[data-choice="1"]')
        tick(.5)
        talk()

    def combat(q,limit):
        s=read()
        start=s['notoriety']
        counts=[]
        first_contact=None
        low=s['hp']
        for i in range(limit):
            if s['S']=='talk' or s['q']!=q:
                break
            assert s['S']=='play',s
            low=min(low,s['hp'])
            if s['left'] and (not counts or counts[-1]!=s['left']):
                counts.append(s['left'])
                if q==8 and len(counts)==2:
                    first_contact=s['time']
                assert s['left']==s['live']
            foe=s.get('hero') or s.get('near')
            if i%12==0:
                print('Fight',s['time'],s['lv'],s['hp'],s['mp'],s['totem'],s['left'],s['party'],foe and foe[:3])
            if q==11 and i in (20,42,63):
                shot('aldric-'+str(i))
            if q==8 and i==20:
                shot('defence')
            eat(s)
            if foe:
                _,_,d,x,y=foe
                if d<235:
                    tap(x,y-12)
                if d<325 and s['ready'] and s['mp']>=8:
                    key('k')
                if d<68:
                    key('j')
            s=tick(.32)
        log('Battle result')
        if q in (8,11):
            print('Raid counts',counts+[s['left']],'lowest HP',low,'notoriety',start,s['notoriety'])
            assert counts and s['left']==s['live']==0 and s['notoriety']>=min(100,start+8)
        if q==8:
            assert first_contact and s['time']-first_contact>=4
            print('First raider down to wave cleared',s['time']-first_contact,'seconds')
        if q==11:
            assert s['heroDown'] and s['withdrawn'] and 'yield' in page.inner_text('#dtext')
            key('e')
            tick(.2)
            assert 'Foes left: 0' in page.inner_text('#dtext')
            shot('surrender')
        talk()
        talk()
        assert read()['q']==q+1,read()

    try:
        log('At the first rite')
        village()
        for i,name in enumerate(['Bay','Ash','Thorn','Pike','Beech']):
            click(f'[data-nm="{i}"]')
            page.fill('#nmi',name)
            click('#nf button[type=submit]')
            for _ in range(1 if i<3 else 2):
                click(f'[data-j="{i}"]')
        if read()['authority']<4:
            click('[data-t=fol]')
            click('[data-m="0"]')
            click('button:has-text("Share meat")')
        click('[data-t=rest]')
        click('#rest')
        tick()
        objective()
        log('North Pack')
        ally()
        assert read()['q']==6
        objective()
        log('Caravan')
        if read()['q']==6:
            tap_goal()
            click('button:has-text("Raid the caravan")')
            tick()
            shot('ambush')
            combat(6,100)
        else:
            talk()
        assert read()['q']==7
        log('Fortify')
        objective()
        # Five named workers supply the two building projects while we are away.
        for _ in range(35):
            s=read()
            if s['stone']>=22 and s['wood']>=34:
                break
            tick(5)
        log('Materials')
        village()
        for _ in range(3):
            click('[data-p="0"]')
        click('[data-t=build]')
        click('[data-b=forge]')
        click('[data-b=palisade]')
        click('[data-t=rest]')
        click('#rest')
        tick(.5)
        talk()
        assert read()['q']==8
        combat(8,175)
        objective()
        log('Lake shore')
        ally()
        assert read()['q']==10
        objective()
        log('Mire Clan')
        ally()
        assert read()['q']==11
        objective()
        log('Crusade')
        shot('crusade')
        assert 12<=read()['lv']<=14
        combat(11,260)
        assert read()['won'] and 'Mossgate is a nation' in page.inner_text('#ov')
        assert page.inner_text('#ov h3')=='Monsterborn: Fang to Crown'
        assert page.title()=='Monsterborn: Fang to Crown'
        shot('nation')
        print('Mossgate is a nation')
        click('#cont')
        tick()
        assert read()['q']==12
        click('#bMenu')
        click('#tt')
        page.reload()
        click('#cont')
        s=tick(.65)
        assert s['q']==12 and s['won'] and s['heroDown'] and s['live']==0
        print('Win persisted in free roam after reloading')
    except Exception:
        print('Interrupted',read(),page.inner_text('#ov')[:350],page.inner_text('#toast')[-200:])
        shot('stopped')
        raise


def campaign(page,*args):
    trail.north(page,*args)
    finish(page)


if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),game.Server)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    game.URL=f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        game.run(p.chromium.launch(executable_path=shutil.which('chromium')),False,campaign)
