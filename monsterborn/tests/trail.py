"""Continue the real opening using controls only. Seeded clock, no state grants."""
import shutil
import threading
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import playtest as game

# Only read world positions and counters. Use the existing path probes to
# choose successive on-screen taps. Every action goes through the UI.
game.FIXTURES += """,
 trail(){
   const quarry=mobs.filter(m=>hostile(m)&&m.k==='wolf'&&!m.groveFlag&&m.y>620)
     .sort((a,b)=>dist(P,a)-dist(P,b))
   const wolf=quarry[0]
   const trees=[]
   for(let y=39;y<54;y++)for(let x=62;x<82;x++)if(get(x,y)===1){
     const pos=tp([x,y])
     if(dist(P,pos)<360&&dist(findPath(P.x,P.y,pos.x,pos.y,true).at(-1)||P,pos)<=34)trees.push(pos)
   }
   return {found:G.found,lv:P.lv,q:G.q,qc:G.qc,skill:G.st.skill,hits:G.deeds.casts,
     wood:G.res.wood,kills:G.kills,order,form:P.form,band:fols.map(f=>[f.name,f.lv,f.xp]),
     tree:trees.sort((a,b)=>dist(a,P)-dist(b,P))[0],S,x:P.x,y:P.y,walk:!!P.tgt,
     wolf:wolf&&[wolf.x,wolf.y,dist(P,wolf),!!wolf.countedCast]}
 }
"""


def north(page, tick, click, travel, shot, form='shaman'):
    ev = page.evaluate

    def read():
        return ev('qa.trail()')

    def talk():
        while read()['S'] == 'talk':
            click('#dlg')
            tick(.06)

    def order(name):
        click('#partyBtn')
        click('[data-order='+name+']')
        tick(.08)
        assert read()['S']=='play' and (name=='attack' or read()['order']==name)

    def tap(x, y):
        u,v = ev('p=>qa.screen(...p)', [x,y])
        assert ev('p=>document.elementFromPoint(...p)?.id',[u,v])=='cv',(u,v)
        page.mouse.click(u,v)

    try:
        travel(2000,1700)
        click('[data-choice="0"]')
        page.fill('#nmi','Fern')
        click('#nf button[type=submit]')
        tick(.5)
        print('Snare', read())
        assert read()['band'][0][0]=='Fern'
        for k in ('hold','defend','retreat','regroup','follow'):
            order(k)
        travel(2256,1552)
        travel(2352,1424)
        talk()
        assert read()['found'].get('stone')
        print('Stone', read())
        shot('meadow')
        focused = False
        for i in range(115):
            d=read()
            if d['qc']>=5 and d['hits']>=6:
                break
            w=d.get('wolf')
            if not w:
                tick(1)
                continue
            x,y,gap,hit=w
            if gap>155:
                way=ev("""p=>{
                  const r=qa.route(...p),s=qa.state()
                  for(const z of r){
                    const d=Math.hypot(z.x-s.x,z.y-s.y)
                    if(d<10)continue
                    return [s.x+(z.x-s.x)*Math.min(1,120/d),s.y+(z.y-s.y)*Math.min(1,120/d)]
                  }
                }""",[x,y])
                if way:
                    tap(*way)
                tick(.45)
                continue
            if not focused and gap<125:
                order('attack')
                x,y,*_=read()['wolf']
                tap(x,y-10)
                tick(.1)
                assert read()['order']=='attack'
                shot('wolves')
                focused=True
            if not hit:
                click('[data-a=skill]')
            tap(x,y-9)
            tick(.44)
        print('Hunt',read())
        assert focused and read()['qc']>=5 and read()['hits']>=6 and read()['skill']<25
        travel(2256,1552)
        for _ in range(16):
            if read()['wood']>=8:
                break
            before=read()['wood']
            # An incoming wolf can interrupt the approach or a later swing.
            wolf=read().get('wolf')
            if wolf and wolf[2]<180:
                tap(wolf[0],wolf[1]-10)
                tick(1.5)
                continue
            tree=read()['tree']
            travel(tree['x'],tree['y'])
            assert read()['wood']==before
            tap(tree['x'],tree['y'])
            tick(1.4)
            if read()['wood']==before:
                print('Gathering interrupted',read().get('wolf'))
                continue
            assert read()['wood']==before+2
        print('Harvest',read())
        assert read()['wood']>=8
        travel(2192,1920)
        talk()
        page.fill('#nmi','Mossgate')
        click('#nf button[type=submit]')
        tick()
        talk()
        travel(2256,1872)
        click('[data-b=hut]')
        click('#vx')
        for _ in range(5):
            tick(.5)
            talk()
        print('Hut',read())
        assert read()['lv']>=6 and read()['q']>=5
        assert page.is_visible('#bEvo')
        # Echo and Fern have unlocked Shaman while the chosen Hobgoblin
        # trial still needs its meals. The badge and panel follow the ready rite.
        assert 'Shaman' in page.inner_text('#trialTrack')
        assert page.inner_text('#trialCount')=='3/3'
        click('#bEvo')
        assert page.get_attribute('[data-n=shaman]','aria-pressed')=='true'
        assert 'Tracking' in page.inner_text('[data-n=hob]')
        if form=='hob':
            click('#ex')
            for _ in range(5):
                click('[data-a=eat]')
            tick()
            assert page.inner_text('#trialCount')=='4/4'
            click('#trialTrack')
            assert page.get_attribute('[data-n=hob]','aria-pressed')=='true'
        click(f'[data-n={form}]')
        if page.is_visible('#trk'):
            click('#trk')
        click('#ex')
        tick()
        shot('pre-rite')
        travel(2192,1920)
        talk()
        tick(3)
        assert read()['form']==form,read()
        shot('post-rite')
        click('#bMenu')
        click('#tt')
        before=read()
        page.reload()
        click('#cont')
        tick()
        after=read()
        for key in ['form','q','lv','band','hits','found','wood','kills']:
            assert before[key]==after[key],(before,after)
        print('Control-only rite and reload',after)
    except Exception:
        print('Interrupted',read(),page.inner_text('#ov')[:240])
        raise


if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),game.Server)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    game.URL=f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        game.run(p.chromium.launch(executable_path=shutil.which('chromium')),False,north)
