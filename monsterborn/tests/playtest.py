"""Run with Python Playwright and Chromium. All instrumentation is loopback-only."""
import os
import shutil
import subprocess
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.getenv("CAPTURES", "captures"))
OUT.mkdir(exist_ok=True)
OLD = "c7869e1"
SAVE = "goblinReborn.save.v1"
PREVIEW = "monsterborn.woodland.v1"
# Run the normal frame function with deterministic elapsed time between real
# browser events. Only the local test response gets this closure.
HOOK = """
Math.random=rng(764)
window.qa={
 tick(seconds,hz=25){
   for(let left=seconds;left>1e-8;left-=1/hz)frame(last+1000*Math.min(left,1/hz))
 },
 state(){return {x:P.x,y:P.y,q:G.q,gear:rank(),hp:P.hp,scene:woodland?'grove':chamberView?'birth':'world',
    S,walk:!!P.tgt,camG,Z,VW,VH,now,track:G.track,flags:G.flags}},
 route(x,y){return findPath(P.x,P.y,x,y,true)},
 screen(x,y){const r=cv.getBoundingClientRect();return [r.left+(x-camG.x)*Z,r.top+(y-camG.y)*Z]},
 FIXTURES
}
"""
FILES = ['index.html','sw.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']
mode = "test"
class Server(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        name = self.path.split('?')[0].removeprefix('/monsterborn/') or 'index.html'
        if name not in FILES:
            self.send_error(404)
            return
        if mode == 'old':
            data = subprocess.check_output(['git','show',f'{OLD}:monsterborn/{name}'],cwd=ROOT)
        else:
            data = (ROOT/name).read_bytes()
        if mode == 'test' and name == 'index.html':
            data = data.replace(b'requestAnimationFrame(frame)', b'void 0')
            data = data.replace(b'const hot=',HOOK.replace("FIXTURES", FIXTURES).encode()+b'const hot=')
        self.send_response(200)
        self.send_header('Content-Type',{'html':'text/html','js':'text/javascript','webmanifest':'application/manifest+json'}.get(name.split('.')[-1],'image/png'))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)


def run(browser, mobile, continue_north=None):
    context = browser.new_context(viewport=dict(width=390,height=844) if mobile else dict(width=1280,height=800),
                                  is_mobile=mobile,has_touch=mobile,device_scale_factor=3 if mobile else 1)
    page = context.new_page()
    errors = listen(page)
    ev = page.evaluate
    page.goto(URL)
    tap = page.touchscreen.tap if mobile else page.mouse.click
    def click(sel):
        (page.tap if mobile else page.click)(sel)
    def state():
        return ev('qa.state()')
    def tick(t=.16):
        ev('t=>qa.tick(t)',t)
        page.wait_for_timeout(35)  # let ResizeObserver deliver the new HUD geometry
    def shot(name):
        page.wait_for_timeout(270)
        page.wait_for_function("!document.querySelector('#toast div')")
        tick(.04)
        page.screenshot(path=OUT/(name+'.png'),scale='css')
    def dialogue():
        n = 0
        while state()['S']=='talk' and n<12:
            if mobile:
                click('#dlg')
            else:
                page.keyboard.press('e')
            n+=1
        tick()
        assert state()['S']=='play',state()
        return n
    def point(x,y):
        return ev('p=>qa.screen(...p)',[x,y])
    def visible(x,y):
        u,v=point(x,y)
        return ev('([u,v])=>document.elementFromPoint(u,v)?.id==="cv" && v>4 && v<cv.clientHeight-4',[u,v])
    def go(x,y):
        assert visible(x,y),(x,y,point(x,y),state())
        tap(*point(x,y))
        tick(.08)
        for _ in range(22):
            s=state()
            if not s['walk'] or s['S']!='play':
                break
            tick(.2)
        assert not state()['walk'] or state()['S']=='talk',state()
    def travel(x,y):
        # Follow reachable destinations inside the current camera using only pointer input.
        for _ in range(36):
            s=state()
            if abs(x-s['x'])+abs(y-s['y'])<4 or s['S']=='talk':
                return
            if visible(x,y):
                go(x,y)
                return
            route=ev('p=>qa.route(...p)',[x,y])
            prev=s
            samples=[]
            for wp in route:
                for i in range(1,11):
                    samples.append([round(prev[k]+(wp[k]-prev[k])*i/10) for k in ('x','y')])
                prev=wp
            dest=ev("""pts=>pts.reverse().find(([x,y])=>{
              const [u,v]=qa.screen(x,y),r=cv.getBoundingClientRect()
              return u>r.left+8 && u<r.right-8 && v>r.top+10 && v<r.bottom-8 &&
                document.elementFromPoint(u,v)?.id==='cv'
            })""",samples)
            assert dest,(x,y,s,route)
            go(*dest)
            after=state()
            if abs(x-after['x'])+abs(y-after['y'])<4 or after['S']=='talk':
                return
            assert abs(s['x']-after['x'])+abs(s['y']-after['y'])>3,(x,y,dest,s,after)
        raise AssertionError(state())
    def keys(names,t):
        for k in names: page.keyboard.down(k)
        tick(t)
        for k in names: page.keyboard.up(k)
        tick(.04)
    try:
        page.wait_for_selector('#nw')
        assert page.title()=='Monsterborn: Fang to Crown'
        assert page.inner_text('#ov h2')=='MONSTERBORN'
        assert page.inner_text('#ov h3')=='FANG TO CROWN'
        page.screenshot(path=OUT/('title-mobile.png' if mobile else 'title.png'),scale='css')
        click('#nw button')
        tick()
        assert dialogue()==5
        assert ev("typeof window.qa==='object'")
        assert state()['scene']=='birth'
        assert ev("document.getElementById('cv').getBoundingClientRect().bottom<=pads.getBoundingClientRect().top && bEvo.hidden")
        if mobile:
            travel(688,624)
        else:
            keys('sd',1.2)
            keys('s',.3)
        assert state()['scene']=='world',state()
        travel(1020,970)
        assert dialogue()==2
        travel(1020,995)
        assert state()['scene']=='grove'
        print('Awakening and cave OK',mobile,state(),flush=True)
        assert page.inner_text('#qd')=='Talk to Pip.'
        travel(1072,1051)
        assert dialogue()==1
        assert 'fallen rogue' in page.inner_text('#qd')
        travel(1250,1168)
        keys('s',.7)
        assert state()['scene']=='grove' and state()['gear']==0 and state()['hp']==90,state()
        # Approach the rogue with the phone camera following the player.
        travel(1304,1007)
        assert state()['gear']==1,state()
        print('Pip and rogue OK',state(),flush=True)
        travel(1250,1168)
        tick(2.9)
        shot('pip-mobile' if mobile else 'pip-exit')
        assert visible(1254,1231)
        if mobile:
            go(1254,1231)
        else:
            keys('s',.46)
        assert state()['scene']=='world',state()
        print('Trail OK',state(),flush=True)
        travel(2192,1920)
        assert state()['S']=='talk',state()
        assert dialogue()==4
        assert state()['q']==2
        tick(3)
        shot('village-mobile' if mobile else 'village')
        assert not page.is_visible('#bEvo')
        click('[data-a=skill]')
        tick()
        if continue_north:
            continue_north(page, tick, click, travel, shot)
            assert not errors, errors
            return
        travel(2256,1552)
        travel(2384,1232)
        assert state()['y']<1280
        if mobile:
            page.set_viewport_size(dict(width=320,height=640))
            tick()
            shot('narrow')
        print('Camp, trial, north OK',mobile,state(),flush=True)
        checks(page,shot,tick,mobile)
        assert not errors,errors
    except Exception:
        print('Errors',errors,flush=True)
        page.screenshot(path=OUT/'failure.png',scale='css')
        raise
    finally:
        context.close()


def listen(page):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.set_default_timeout(5000)
    return errors


def offline(browser, revision, cache):
    global mode, OLD
    OLD=revision
    original_cache='offline-games-monsterborn-'+cache
    mode='old'
    context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page=context.new_page()
    errors=listen(page)
    ev=page.evaluate
    page.goto(URL+'?dev=1')
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    page.fill('#pn','Moss')
    page.tap('#nw button')
    for _ in range(5):
        page.tap('#dlg')
    page.tap('#bMenu')
    page.tap('#tt')
    page.tap('#visit')
    page.tap('#bMenu')
    page.tap('#tt')
    before=ev('keys=>keys.map(k=>localStorage.getItem(k))',[SAVE,PREVIEW])
    assert all(before)
    assert original_cache in ev('caches.keys()')
    ev("caches.open('unrelated-game')")
    mode='release'
    ev("""async()=>{
      const r=await navigator.serviceWorker.ready
      const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}))
      await r.update()
      await changed
    }""")
    page.wait_for_function("navigator.serviceWorker.controller.state==='activated'")
    names=ev('caches.keys()')
    assert 'unrelated-game' in names and original_cache not in names,names
    version=(ROOT/'sw.js').read_text().split("PREFIX + '")[1].split("'")[0]
    assert 'offline-games-monsterborn-'+version in names
    context.set_offline(True)
    response=page.reload()
    assert response.from_service_worker
    page.wait_for_selector('#dock',state='attached')
    page.wait_for_function("offlineState.textContent.includes('Saved')")
    assert before==ev('keys=>keys.map(k=>localStorage.getItem(k))',[SAVE,PREVIEW])
    page.tap('#cont')
    assert page.inner_text('#hname')=='Moss'
    page.tap('#bMenu')
    page.tap('#tt')
    page.goto(URL+'?dev=1')
    page.tap('#back')
    page.wait_for_selector('.grove')
    page.tap('#bMenu')
    page.tap('#tt')
    # Dev entry can be used offline after an update. Exercise a rite and
    # resume via the actual UI, checking byte-for-byte isolation throughout.
    slots=[SAVE,PREVIEW]
    read_slots='keys=>keys.map(k=>localStorage.getItem(k))'
    original=ev(read_slots,slots)
    page.tap('#fieldStart')
    page.wait_for_function("bEvo.classList.contains('evob') && !bEvo.hidden")
    page.tap('[data-a=use]')
    assert 'Kneel, chief' in page.inner_text('#dtext')
    for _ in range(3):
        page.tap('#dlg')
    page.wait_for_function("hform.textContent==='Hobgoblin'")
    page.tap('#bMenu')
    page.tap('#tt')
    page.reload()
    page.tap('#fieldResume')
    page.wait_for_function("hform.textContent==='Hobgoblin'")
    assert ev(read_slots,slots)==original
    assert ev("JSON.parse(localStorage.getItem('monsterborn.field-test.v1')).G.fols[0].name")=='Briar'
    page.wait_for_function("offlineState.hidden && !document.querySelector('#toast div')",timeout=8500)
    page.screenshot(path=OUT/'field-test.png',scale='css')
    page.tap('#bMenu')
    page.tap('#tt')
    # Extend a release save with representative persistent data and legacy equipment.
    ev("""key=>{
      const d=JSON.parse(localStorage.getItem(key))
      Object.assign(d.G,{q:2,track:'hob',cut:[43*150+92],rescued:['lake'],
        fols:[{name:'Ash',k:'wolf',lv:3,xp:11,max:65,atk:10,mode:'follow',evo:0,boss:0}]})
      d.G.flags.stolen=true
      delete d.G.gear
      d.G.st={beast:3}
      d.G.res.iron=6
      d.G.vil[0].name='Briar'
      Object.assign(d.P,{x:2192,y:1980,spd:172.5})
      localStorage.setItem(key,JSON.stringify(d))
    }""",SAVE)
    page.goto(URL+'index.html?offline')
    page.wait_for_selector('#cont')
    assert not page.locator('#fieldStart,#fieldResume,#visit').count()
    page.tap('#cont')
    page.wait_for_function("bEvo.hidden && grip.textContent==='Dagger'")
    page.tap('#bMenu')
    page.tap('#sv')
    d=ev('key=>JSON.parse(localStorage.getItem(key))',SAVE)
    g=d['G']
    assert d['version']==2 and g['fols'][0]['history']['wins']==0
    assert d['P']['spd']==172.5 and g['track']=='hob' and g['st']['beast']==3 and g['st']['skill']==0
    assert g['res']['iron']==6 and g['cut']==[6542] and g['rescued']==['lake']
    assert g['vil'][0]['name']=='Briar' and g['fols'][0]['name']=='Ash' and g['fols'][0]['xp']==11
    assert not errors,errors
    assert g['world']['turn']==0 and g['camp']['food']==0 and 0<=g['notoriety']<=100
    assert g['fols'][0]['uid']==1 and g['fols'][0]['loyalty']==55
    # Populate existing form histories without the optional 2–9 fields.
    # Restore each from the same source to catch accidental stat reapplication.
    for path in [['goblin','shaman'],['goblin','sneak','assassin'],['goblin','hob','warlord','king']]:
        ev('''([key,data,lineage])=>{
          const d=JSON.parse(data)
          Object.assign(d.P,{lineage,form:lineage.at(-1),lv:23,maxHp:370,hp:370,maxMp:128,atk:70})
          Object.assign(d.G,{q:5,track:null,gear:2})
          localStorage.setItem(key,JSON.stringify(d))
        }''',[SAVE,before[0],path])
        page.reload()
        page.tap('#cont')
        page.tap('#bMenu')
        page.tap('#sv')
        d=ev('key=>JSON.parse(localStorage.getItem(key))',SAVE)
        assert d['P']['form']==path[-1] and d['P']['lineage']==path
        assert d['P']['maxHp']==370 and d['P']['atk']==70 and d['G']['gear']==2
        assert 'mastery' not in d['G'] and d['G']['world']['turn']==0
    assert not errors,errors
    print(revision,'upgrade, two save slots, legacy fixture, all tiers, offline reload and save OK',ev('caches.keys()'))
    context.close()
    mode='test'


# Isolated fixtures below run only AFTER the new-game route. No saved state is
# injected into the campaign playthrough.
FIXTURES = """
 set(x,y){P.tgt=null;P.acd=0;P.inv=0;P.x=x;P.y=y;spawnT=1000;mobs=[];fols=[];G.fols=fols;cover.clear();hudT=0},
 node(tx,ty){return [get(tx,ty),thp[tid(tx,ty)],G.st.gather,P.mp,cover.size,P.acd>0]},
 openingWalls(){
   const results=[]
   for(const [x,y,dx,dy] of [[150,84,0,-1],[590,190,1,0],[41,200,-1,0],[310,352,0,1]]){
     const p=localPoint(x,y)
     this.set(p.x,p.y)
     for(let i=0;i<20;i++)moveEnt(P,dx,dy)
     results.push(inGrove(P))
   }
   return results
 },
 coverTest(x,y){
   const o={x,y:y+14},size=71+Math.floor(44*hsh(49,88))
   const alpha=()=>canopy(o,'props',1,size,true)
   const player=alpha()
   P.x-=72
   const original=now
   now+=.125
   const midway=alpha()
   now+=.2
   const clear=alpha()
   const f=addFol('wolf','Ash')
   Object.assign(f,{x,y:y-32})
   const follower=alpha()
   const unrelated=canopy({x:x+190,y:y+14},'props',1,size,true)
   fols.length=0;P.x+=72;now=original;cover.clear()
   return [player,midway,clear,follower,unrelated]
 },
 ready(){G.q=5;G.track='hob';G.st.beast=15;G.st.eat=5;G.bld.hut=1;P.lv=6;checkEvo();updateTrial()},
 crowd(){
   while(G.vil.length<10)G.vil.push(newVil())
   for(const k of Object.keys(G.bld))G.bld[k]=1
   markBuildings();rebuildVil()
   let min=Infinity,moved=0
   const initial=villagers.map(v=>({...v}))
   for(let i=0;i<900;i++){
     update(1/30)
     for(const v of villagers){
       if(reserved(v.x,v.y)||blocked(v.x,v.y,10)||reserved(v.tx,v.ty))throw Error('reserved')
       for(const w of villagers)if(v!==w)min=Math.min(min,dist(v,w))
     }
   }
   return [min,villagers.filter((v,i)=>dist(v,initial[i])>T).length]
 },
 speed(){
   const result=[]
   keys={d:true}
   for(const tile of [0,5]){
     for(let x=65;x<76;x++)map[tid(x,58)]=tile
     for(const hz of [20,30,60,120]){
       this.set(2100,1872)
       for(let i=0;i<hz;i++)update(1/hz)
       result.push([tile,hz,P.x-2100])
     }
   }
   keys={};P.acd=.2;result.push(travelSpeed())
   return result
 },
 boundaries(){
   // Check reachability of every major map anchor and all four margins.
   const targets={...LOC,west:[3,63],south:[74,116],top:[78,3],east:[147,58],side:[11,27]}
   const result={}
   for(const [key,loc] of Object.entries(targets)){
     const p=tp(loc),path=findPath(P.x,P.y,p.x,p.y,true)
     result[key]=Math.round(dist(p,path.at(-1)))
     if(path.some(w=>blocked(w.x,w.y,pr())))throw Error('blocked waypoint: '+key)
   }
   return result
 },
 labels(){
   const list=['novice','archer','mage','cleric','knight','goblin','alpha','queen','ssarak','warboss','hero','wolf','boar','spider','lizard','slime','orc']
   for(const k of list)for(const evo of [0,1]){
     const top=monster({x:0,y:100,k,r:MOB[k].r,evo,face:1,cd:0})
     if(!Number.isFinite(top)||top>=98||top<0)throw Error('label: '+k)
   }
   return list.length
 }
"""


def checks(page,shot,tick,mobile):
    ev=page.evaluate
    tap=page.touchscreen.tap if mobile else page.mouse.click
    # An actual harvestable tree and boulder on the release grid.
    for x,y,t,hits in [(79,49,1,3),(82,42,7,4)]:
        wx,wy=x*32+16,y*32+16
        ev('p=>qa.set(...p)',[wx,wy-64])
        tick(.6)
        before=ev('p=>qa.node(...p)',[x,y])
        assert before[0]==t and before[1]==0,before
        tap(*ev('p=>qa.screen(...p)',[wx,wy]))
        tick(.5)
        after=ev('p=>qa.node(...p)',[x,y])
        assert after[0]==t and after[1]==0 and after[2:4]==before[2:4],after
        assert abs(ev('qa.state().y')-wy+32)<1
        if t==1:
            assert after[4]>0,after
            opacity=ev('p=>qa.coverTest(...p)',[wx,wy])
            assert opacity==[.24,.62,1,.24,1],opacity
            shot('canopy-mobile' if mobile else 'canopy')
        tick(1.6)
        assert ev('p=>qa.node(...p)',[x,y])[:3]==before[:3]
        if t==1:
            page.keyboard.press('j')
        else:
            tap(*ev('p=>qa.screen(...p)',[wx,wy]))
        tick(2)
        cut=ev('p=>qa.node(...p)',[x,y])
        assert cut[0]==0 and cut[2]==before[2]+2,cut
    # Test the one-way north entrance and the painted chamber passages.
    for origin,goal,scene in [
        ((1020,1004),(1020,974),'grove'),
        ((1020,912),(1020,1000),'grove'),
        ((610,550),(658,585),'world'),
        ((400,550),(365,586),'world'),
        ((656,624),(600,566),'birth'),
    ]:
        ev('p=>qa.set(...p)',origin)
        tick()
        u,v=ev('p=>qa.screen(...p)',goal)
        assert ev('p=>document.elementFromPoint(...p)?.id',[u,v])=='cv',(goal,u,v)
        tap(u,v)
        tick(1.3)
        assert ev('qa.state().scene')==scene,(goal,ev('qa.state()'))
    ev('qa.ready()')
    assert page.inner_text('#trialCount')=='4/4'
    if mobile:
        for w,h in [(390,844),(390,700),(844,390),(568,320),(320,568),(768,1024)]:
            page.set_viewport_size(dict(width=w,height=h))
            ev('qa.set(1254,1170)')
            tick()
            tick()
            if w==844:
                safe=page.add_style_tag(content='.stage{--left:47px;--right:47px}#dock{padding-bottom:21px}')
                tick()
                shot('landscape')
            assert ev("""()=>{
              const [x,y]=qa.screen(1254,1231)
              const r=cv.getBoundingClientRect(),trial=bEvo.getBoundingClientRect(),a=pads.getBoundingClientRect()
              return document.elementFromPoint(x,y)?.id==='cv' && r.bottom<=a.top &&
                (trial.right<=a.left || trial.bottom<=a.top) && a.right<=innerWidth && a.bottom<=innerHeight
            }"""),(w,h,ev('qa.state()'))
            if w==844:
                safe.evaluate('el=>el.remove()')
        print('Mobile geometry and resize OK')
    else:
        ev('qa.set(2140,1945)')
        tick()
        assert ev('qa.openingWalls()')==[True]*4
        ev('qa.set(2140,1945)')
        distances=ev('qa.boundaries()')
        assert max(distances.values())<=32,distances
        print('Routes (px from anchors)',distances)
        assert ev('qa.labels()')==17
        crowd=ev('qa.crowd()')
        assert crowd[0]>=30 and crowd[1]>=6,crowd
        speeds=ev('qa.speed()')
        assert speeds[-1]==150,speeds
        for tile,hz,d in speeds[:-1]:
            assert abs(d-(271.875 if tile==5 else 187.5))<.001,speeds
        print('Movement, crowd and label fixtures OK',crowd,speeds)
    print('Gathering, occlusion and rite OK',mobile)


if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Server)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    URL=f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        if not os.getenv("ROUTE_ONLY"):
            offline(browser,'c7869e1','b69c2460f17231')
            offline(browser,'c88c677','phase1-01')
            offline(browser,'c57e8c8','phase9-05')
            offline(browser,'18ae0fd','phase10-03')
            offline(browser,'0de93bc','phase10-04')
            offline(browser,'7e35688','phase11-01')
            offline(browser,'44eb4d7','phase11-02')
            offline(browser,'3838071','phase11-03')
        if not os.getenv("OFFLINE_ONLY"):
            run(browser,False)
            run(browser,True)
        browser.close()
