"""Playtest regressions. Each encounter runs in an isolated loopback browser."""
import sys,shutil,threading
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import journey
game=journey.game

def run(browser,which,w=1060,h=750):
    ctx=browser.new_context(viewport=dict(width=w,height=h),has_touch=True,is_mobile=w<900)
    page=ctx.new_page()
    errors=game.listen(page)
    ev=page.evaluate
    page.goto(game.URL)
    page.wait_for_selector('#nw')
    def js(body):
        return ev('code=>qa.scenario(code)',body)
    def fresh(code=''):
        ev("qa.fresh()")
        js(code+';reveal(P.x,P.y)')
        tick()
        page.wait_for_timeout(70)
        tick()
    def tick(t=.1):
        ev('t=>qa.tick(t)',t)
    def shot(name):
        tick(.04)
        page.screenshot(path=game.OUT/f'{name}-{w}.png',scale='css')
    def tap(x,y):
        page.touchscreen.tap(*ev("p=>qa.screen(...p)",[x,y]))
    click=page.tap
    def finish():
        while js("S==='talk'"):
            click('#dlg')
        tick()
    try:
        scenarios[which](**locals())
        assert not errors,errors
        print(which,w,'OK')
    except Exception:
        print(errors)
        shot('error-'+which)
        raise
    finally:
        ctx.close()

scenarios={}
def case(n):
    def register(fn):
        scenarios[str(n)]=fn
        return fn
    return register

@case(1)
def walls(fresh,js,tick,tap,click,shot,page,**kw):
    fresh('G.q=5;G.res.wood=50;G.res.stone=30;P.x=VC.x;P.y=VC.y+36')
    click('[data-a=use]')
    click('[data-b=palisade]')
    click('#vx')
    tick()
    assert js('G.bld.palisade===1')
    result=js("""(()=>{
      const all=[];addVillage(all)
      const fences=all.filter(o=>o.building===8)
      for(const o of fences)if(!blocked(o.x,o.y-12,1))throw Error('missing segment')
      for(const [x,y] of [[0,-10],[0,10],[11,0],[-11,0]])if(blocked(VC.x+x*T,VC.y+y*T,22))throw Error('gate')
      const f=addFol('wolf','Fern'),m=mkMob('hero',VC.x,VC.y,{raid:1}),k=mkMob('knight',VC.x,VC.y)
      for(const e of [P,f,m,k,villagers[0]])for(const [x,y,dx,dy] of [[3,10,0,1],[3,-10,0,1],[11,3,1,0],[-11,3,1,0]]){
        for(const s of [-1,1]){
          const p=tp([70+x,58+y]);e.x=p.x+s*dx*48;e.y=p.y+s*dy*48
          moveEnt(e,-s*dx*128,-s*dy*128)
          if(((e.x-p.x)*dx+(e.y-p.y)*dy)*s<=0)throw Error('tunnel')
          Object.assign(e,p);unstick(e);if(blocked(e.x,e.y,e.r))throw Error('rescue')
        }
      }
      return fences.length
    })()""")
    print(result,'fences, eight approaches × five actors')
    for x,y in [(11,4),(-11,4),(4,10),(4,-10)]:
        fresh(f'G.bld.palisade=1;markBuildings();P.x=VC.x+{x}*32+{48 if x==11 else -48 if x==-11 else 0};P.y=VC.y+{y}*32+{48 if y==10 else -48 if y==-10 else 0}')
        key='a' if x==11 else 'd' if x==-11 else 'w' if y==10 else 's'
        before=js('[P.x,P.y]')
        page.keyboard.down(key)
        tick(.5)
        page.keyboard.up(key)
        assert not js('blocked(P.x,P.y,P.r)')
        assert 0<js('Math.hypot(P.x-%s,P.y-%s)'%tuple(before))<30
    fresh("P.x=400;P.y=550")
    tap(365,586)
    tick(1.3)
    assert js("!chamberView")
    fresh("G.bld.palisade=1;markBuildings();P.x=VC.x+300;P.y=VC.y")
    shot('gate')
    for k in ('hero','knight','archer'):
        r=js("""(k=>{
          mobs=[];P.x=VC.x-200;P.y=VC.y;G.q=5
          const m=mkMob(k,VC.x+500,VC.y+127,{raid:1,angry:1})
          let crossed=false
          for(let i=0;i<520;i++){
             update(.04)
             if(blocked(m.x,m.y,m.r))throw Error('inside wall')
             if(Math.abs(m.x-VC.x-352)<7&&Math.abs(m.y-VC.y)<48)crossed=true
             if(dist(m,VC)<65)break
          }
          return [crossed,dist(m,VC),m.x,m.y]
        })('%s')"""%k)
        print(k,r)
        assert r[0] and r[1]<65,r


@case(2)
def road(fresh,js,click,shot,tick,page,**kw):
    fresh("G.q=6;Object.assign(P,crossing);P.y+=36")
    assert js("mobs.filter(m=>m.fleeing&&hostile(m)).length===2")
    click('[data-a=use]')
    click('button:has-text("Raid the caravan")')
    tick(.35)
    assert js("G.notoriety===18&&G.res.iron===3&&G.people.sacked")
    shot('road')
    fresh("G.q=6;Object.assign(P,tp([131,58]));P.x-=70;P.hp=P.maxHp=600")
    tick(3)
    assert js("G.people.departed.mara&&mobs.some(m=>m.avenger)")
    fresh("G.q=6;Object.assign(P,roan);P.y+=32;G.res.meat=2;G.res.wood=4")
    for cost in ['meat','wood']:
        click('[data-a=use]')
        click('button:has-text("Buy 1 iron"):has-text("'+cost+'")')
        tick()
    assert js("G.res.iron===2&&G.world.stock===0")
    for k in ['novice','archer','mage','cleric','knight','hero']:
        fresh("G.q=6;P.x=VC.x+160;P.y=VC.y;mkMob('%s',P.x+60,P.y)"%k)
        tick(2.3)
        assert js("hostile(mobs[0])&&P.hp<90"),k
    js("raiseThreat(150);startRaid('first')")
    assert js("G.notoriety===100&&raid.left===12&&mobs.some(m=>m.k==='knight'&&m.atk>19)")
    assert 'Whisper' in page.inner_text('#toast')


@case(3)
def crusade(fresh,js,click,finish,tick,shot,page,**kw):
    # A dash and a windup each expire at zero. A later telegraph must
    # land at the marked distance, with a safe direction behind the hero.
    fresh("""G.q=11;P.x=VC.x+80;P.y=VC.y
        const m=mkMob('hero',P.x+64,P.y,{raid:1,cd:0,dash:.02,dx:1,dy:0,tele:.01,connected:true})
        m.lockX=-1;m.lockY=0;m.scd=10""")
    tick(.6)
    assert js("mobs[0].dash===0&&mobs[0].tele===0&&mobs[0].wind?.left>0")
    js("P.inv=0;P.hp=P.maxHp")
    tick(1)
    assert js("P.hp<75")
    for k in ['warboss','ssarak','alpha','queen']:
        fresh("G.q=5;G.bld.hut=1;const m=mkMob('%s',P.x+36,P.y,{provoked:true});m.hp=1"%k)
        if k=='queen':
            finish()
            js("mobs[0].hp=1")
        assert js("!dazed(mobs[0])")
        click('[data-a=atk]')
        tick(.5)
        if k=='queen':
            assert js("G.flags.queenVictory&&!G.boss.queen")
            finish()
        assert js("G.boss['%s']==='recruited'"%k),k
        finish()
        assert not page.locator('#nf').count()
        if k=='ssarak':
            assert js("fols.find(f=>f.k==='ssarak').atk===22*.8")
    fresh("G.q=8;G.bld.palisade=1;markBuildings();G.people.pact=true")
    assert js("!QUESTS[8].chk()")
    js("raid={kind:'first',left:1};mkMob('knight',P.x+42,P.y,{raid:1,hp:1})")
    click('[data-a=atk]')
    tick(.6)
    assert js("G.flags.raid1&&G.q===9&&G.notoriety>=10")
    fresh("""G.q=11;raid={kind:'hero',left:4};P.x=VC.x+90;P.y=VC.y
        for(let i=0;i<4;i++)addFol('wolf','Wolf '+i).hp=10
        mkMob('hero',VC.x+320,VC.y,{raid:1,cd:3})""")
    assert js("fols.filter(f=>f.flee).length===1")
    tick(3.5)
    assert js("!fols[0].flee&&fols.filter(f=>f.flee).length<4")
    fresh("""G.q=11;G.vname='Mossgate';P.x=VC.x-490;P.y=VC.y
      raid={kind:'hero',left:2}
      mkMob('knight',P.x+140,P.y,{raid:1});mkMob('hero',P.x+170,P.y,{raid:1})""")
    tick(2)
    assert js("mobs.filter(m=>m.raid).every(m=>dist(m,VC)<260)")
    fresh("""G.q=11;G.vname='Mossgate';P.x=VC.x+80;P.y=VC.y
      raid={kind:'hero',left:7}
      mkMob('hero',P.x+40,P.y,{raid:1,hp:1,cd:0})
      for(let i=0;i<6;i++)mkMob('knight',P.x+210,P.y+i*36,{raid:1})""")
    assert js("mobs[0].atk===22&&mobs[0].wind?.left>.5")
    click('[data-a=atk]')
    tick(.5)
    assert js("G.flags.hero&&!raid&&!mobs.some(m=>m.raid)&&!texts.some(t=>t.s==='subdued!')")
    assert 'Foes left: 0' in page.text_content('#qd'),page.text_content('#qd')
    finish()
    tick(.5)
    finish()
    assert 'Mossgate is a nation' in page.inner_text('#ov')


@case(4)
def raids(fresh,js,click,tick,shot,page,**kw):
    fresh("""G.q=8;G.bld.palisade=G.bld.forge=G.bld.hut=1;markBuildings()
       P.x=VC.x-102;P.y=VC.y+80;P.hp=P.maxHp=3000
       startRaid('first');mkMob('novice',VC.x+501,VC.y+42)""")
    assert js("raid.left===8&&mobs.filter(m=>m.raid).length===8")
    assert page.is_visible('#mini')
    assert js("mx.getImageData(0,0,150,120).data.some((v,i,a)=>i%4===0&&v===255&&a[i+1]===56)")
    click('#mapBtn')
    assert 'Raiders · red (8)' in page.inner_text('#ov')
    assert js("$('bm').getContext('2d').getImageData(0,0,450,360).data.some((v,i,a)=>i%4===0&&v===255&&a[i+1]===56)")
    shot('raid-map')
    click('#mx')
    report=js("""(()=>{
      for(let i=0;i<410;i++)update(.04)
      return mobs.filter(m=>m.raid).map(m=>[m.k,m.inside,Math.round(dist(m,VC))])
    })()""")
    print(report)
    assert len(report)==8 and all(a and d<300 for k,a,d in report)
    shot('raid')
    js("for(const m of mobs)if(m.raid)m.dead=true")
    tick(.4)
    assert js("G.flags.raid1&&!raid&&mobs.some(m=>m.k==='novice'&&!m.raid)")


@case(5)
def map_walk(fresh,js,click,tick,shot,**kw):
    for q in range(2,13):
        fresh("""G.q=%d;G.flags.raid1=true;G.bld.palisade=1
          markBuildings();P.x=VC.x+65;P.y=VC.y+50
          if(G.q===7)G.bld.forge=0
          if(G.q===4)G.named=0
          // Suppress encounter spawns, so this test measures travel alone.
          qT=1000;spawnT=1000;raidTimer=0"""%q)
        goal=js("QUESTS[G.q].tg()")
        click('#mapBtn')
        if q==9:shot('guided')
        assert js("!!$('walkQuest')"),(q,goal)
        click('#walkQuest')
        assert js('P.tgt?.mapTrip&&P.tgt.questTrip')
        gap=js("""(()=>{
           const goal=QUESTS[G.q].tg()
           for(let i=0;P.tgt&&i<1800;i++)update(.04)
           return Math.round(dist(P,goal))
        })()""")
        print(q,gap)
        assert gap<=60,(q,goal,js('[P.x,P.y]'))
        if q==10:shot('mire')


@case(6)
def unlock(fresh,js,click,tick,finish,shot,page,tap,**kw):
    fresh("G.q=3;P.x=VC.x;P.y=VC.y+40;G.res.wood=8")
    assert not page.is_visible('#bEvo')
    click('#bMenu')
    assert not page.is_visible('#evb')
    click('#res')
    click('[data-a=use]')
    click('[data-b=hut]')
    click('#vx')
    tick(.45)
    assert js("G.q===4&&S==='talk'")
    click('#dlg')
    assert 'Evolution' in page.inner_text('#dtext')
    finish()
    assert js("G.track==='hob'&&$('bEvo').classList.contains('evob')")
    click('#bEvo')
    assert page.locator('[data-n=hob]').get_attribute('aria-pressed')=='true'
    click('#ex')
    click('#bMenu')
    click('#tt')
    page.reload()
    click('#cont')
    tick()
    assert page.is_visible('#bEvo')
    fresh("""G.q=5;G.bld.hut=2;doEvolve('hob');P.lv=14;tribeState('ash').status='allied'
      P.x=VC.x+90;P.y=VC.y;addFol('wolf','Fern');mkMob('boar',P.x+60,P.y,{hp:220,max:220,spd:0})""")
    assert not js("trialDone('warlord')")
    click('#partyBtn')
    click('[data-order=attack]')
    tap(*js("[mobs[0].x,mobs[0].y-10]"))
    tick(1.3)
    assert js("G.deeds.commandStrike&&trialDone('warlord')")
    click('#bEvo')
    shot('warlord')
    click('#ex')
    js("G.deeds.commandStrike=false;for(let i=0;i<4;i++)addFol('goblin','Guard');raid={left:0,kind:'ambient'}")
    tick()
    assert js("G.deeds.fiveDefenders&&trialDone('warlord')")


@case(7)
def layout(fresh,js,tick,click,shot,page,**kw):
    fresh("""G.q=8;G.bld.palisade=G.bld.hut=1;markBuildings()
     G.notoriety=38;G.st.beast=4;G.st.eat=2;G.track='hob';P.lv=7
     addFol('wolf','Fern');startRaid('first')""")
    tick(.6)
    shot('quest')
    def check():
        return page.evaluate("""()=>{
          const boxes=['#questCard','#trialTrack','#bEvo','#pads','#mini','#partyBtn','#bMenu','#mapBtn','.stats','#kit','#hres','#htod'].map(k=>[k,document.querySelector(k).getBoundingClientRect()])
          const errors=[]
          for(const [k,b] of boxes){
            if(!b.height)continue
            for(const [l,a] of boxes)
              if(k<l&&a.height&&b.left<a.right&&b.right>a.left&&b.top<a.bottom&&b.bottom>a.top)errors.push([k,l])
            if(b.left<0||b.right>innerWidth||b.bottom>innerHeight)errors.push(k)
          }
          const s=qa.state(),[x,y]=qa.screen(s.x,s.y)
          if(document.elementFromPoint(x,y-16)?.id!=='cv')errors.push('player')
          return errors
        }""")
    assert not check(),check()
    assert page.inner_text('#brief')=='Raiders left: 9'
    assert page.inner_text('#trialCount')=='2/4'
    js('G.st.eat++')
    tick(.2)
    assert 'meat 3/5' in page.inner_text('#toast')
    click('#questCard')
    assert 'Defend the village totem' in page.inner_text('#ov')
    click('#questClose')
    click('#bEvo')
    assert '3/5' in page.inner_text('#ov')
    click('#ex')
    js('G.st.eat=5;G.st.beast=15')
    tick(.5)
    assert js("$('bEvo').classList.contains('evob')&&$('trialCount').textContent==='4/4'")
    page.wait_for_timeout(3300)
    shot('ready')


@case(8)
def controls(fresh,js,tick,click,tap,shot,page,**kw):
    fresh("""G.q=5;G.bld.hut=1;P.x=VC.x;P.y=VC.y+126
     mkMob('boar',P.x+32,P.y,{hp:1,spd:0})""")
    tick(.25)
    page.keyboard.press('e')
    assert page.is_visible('#nmi')
    before=page.input_value('#nmi')
    assert len(before)>1,before
    page.keyboard.press('e')
    assert page.input_value('#nmi')=='e'
    click('#nc')
    fresh("""G.q=5;P.x=ELDER.x+24;P.y=ELDER.y
      mkMob('knight',ELDER.x-8,ELDER.y)
      mkMob('novice',ELDER.x+8,ELDER.y)""")
    js("mobs[0].x=ELDER.x-8;mobs[1].x=ELDER.x+8")
    tap(2200,1906)
    assert js("S==='play'&&P.tgt?.m?.k==='novice'")
    fresh("G.q=5;P.x=ELDER.x+14;P.y=ELDER.y")
    tap(2256,1800)
    if js("S==='play'"):
        click('[data-a=use]')
        tick(.6)
    assert page.is_visible('#vx')
    click('#vx')
    fresh("""G.q=6;P.x=VC.x;P.y=VC.y+120;tribeState('alpha').status='allied'
       G.bld.hut=3
       for(let i=0;i<4;i++){addFol('wolf','Fern'+i);mkMob('wolf',P.x+i,P.y+2*i)}""")
    tick(1)
    assert js("mobs.filter(m=>m.ally).length>=4&&mobs.filter(m=>m.ally).every(m=>dist(P,m)>54)")
    shot('formation')
    perf=js("[P.x,P.y,travelSpeed()]")
    tap(perf[0]+140,perf[1])
    tick(.45)
    moved=js("P.x")-perf[0]
    print('Crowd',moved,'of',perf[2]*.45)
    assert moved>=perf[2]*.45*.95
    fresh("""G.q=3;Object.assign(P,tp([72,46]))
       for(let i=72;i<78;i++)for(let j=43;j<48;j++)setTile(i,j,0)
       setTile(76,46,1)""")
    tap(2448,1446)  # canopy
    assert js("!P.tgt?.resource")
    tick(1)
    js("Object.assign(addFol('wolf','Fern'),tp([76,45]))")
    tap(2448,1488)
    assert js("P.tgt?.resource?.x===2448")
    tick(2)
    assert js("!thp[tid(76,46)]&&get(76,46)===1")
    tap(2448,1488)
    tick(2.3)
    assert js('get(76,46)===0&&G.res.wood===2')
    fresh("G.q=3;Object.assign(P,tp([71,66]))")
    report=js("""(()=>{
      let pairs=0
      for(let i=0;i<60;i++){
        const n=mobs.length;spawnTick()
        const band=mobs.slice(n)
        if(band.length>=2&&band.every(m=>['slime','boar'].includes(m.k)))pairs++
        mobs.splice(n)
      }
      return pairs
    })()""")
    assert report>3,report
    print('Meadow pairs',report)


@case(9)
def treaties(fresh,js,tick,tap,click,finish,**kw):
    for leader,member in [('alpha','wolf'),('ssarak','lizard'),('warboss','orc')]:
        fresh("""G.q=5;Object.assign(P,tp([97,58]));P.hp=P.maxHp=500
          addFol('wolf','Fern');addFol('goblin','Reed')
          window.chief=mkMob('%s',P.x+64,P.y)
          window.scoutMob=mkMob('%s',P.x-50,P.y,{spd:0})
          qT=1000"""%(leader,member))
        # Proximity, regular orders, guard duty, focus and a pending player swing
        # are all distinct from a player hit.
        assert js("""(()=>{
          for(const command of ['follow','defend','hold','attack']){
            for(const target of [chief,scoutMob]){
              setOrder(command,target)
              for(let i=0;i<20;i++)update(.04)
              if(fols.some(f=>f.foe)||companionTarget(fols[0],target,true))return false
              hit(target,40,{src:'fol'})
              if(target.hp!==target.max||chief.hunting||chief.pursuing)return false
            }
          }
          setOrder('follow')
          return true
        })()"""),leader
        x,y=js('[chief.x,chief.y]')
        tap(x,y-12)
        assert js("P.tgt.m===chief&&!companionTarget(fols[0],P,false)")
        tick(.85)
        assert js("chief.provoked&&chief.hp<chief.max&&fols.some(f=>f.foe===chief)&&scoutMob.hp===scoutMob.max"),leader
        js("hit(scoutMob,1,{melee:true});setOrder('attack',scoutMob)")
        assert js("companionTarget(fols[0],P,false)===scoutMob")
        js("claim('%s','allied');hit(scoutMob,120,{src:'fol'})"%leader)
        tick(.4)
        assert js("scoutMob.ally&&scoutMob.hp===scoutMob.max-1&&!fols.some(f=>f.foe)"),leader
        fresh("""G.q=10;Object.assign(P,tp([97,58]));addFol('wolf','Fern')
            window.rival=mkMob('%s',P.x+52,P.y);doEvolve('hob')"""%leader)
        click('[data-a=skill]')
        tick(.2)
        assert js("rival.hp===rival.max&&!rival.provoked"),leader
        if leader!='ssarak':
            js("border('%s')"%leader)
            click('button:has-text("Challenge the leader")')
            tick(.6)
            assert js("rival.provoked&&rival.pursuing&&fols[0].foe===rival")
        print(leader,member,'neutral, first strike, assistance, alliance OK')


@case(10)
def keyboard_and_trial(fresh,js,tick,click,page,shot,**kw):
    for key in ['Space','e']:
        fresh('G.qc=5;Object.assign(P,{x:ELDER.x-32,y:ELDER.y})')
        page.keyboard.press('e')
        assert js("S==='talk'")
        while js('dlgQ.length'):
            page.keyboard.press(key)
        page.keyboard.down(key)
        page.keyboard.down(key)  # the OS repeat goes to the newly focused input
        page.keyboard.up(key)
        assert 'Name your village' in page.inner_text('#ov')
        assert page.input_value('#nmi')=='Greenhollow'
        if key=='Space':shot('greenhollow')
        page.keyboard.press('e')
        assert page.input_value('#nmi')=='e'
        click('#nf button')
        assert js("G.vname==='e'")
    fresh("G.q=5;G.track='hob';G.res.meat=6;P.hp=P.maxHp")
    for i in range(5):
        click('[data-a=eat]')
        tick(.13)
        assert js('P.hp===P.maxHp&&G.st.eat===%d'%(i+1))
    page.keyboard.press('q')
    assert js("fulfilled('hob',1)&&G.res.meat===1&&G.st.eat===5")
    print('Space and E held across naming, five full-HP portions and no waste after trial OK')


@case(11)
def humans_and_captions(fresh,js,tick,shot,**kw):
    fresh("G.q=5;G.bld.hut=3;Object.assign(P,tp([97,58]))")
    types=js("""(()=>{
        const kinds=Object.keys(MOB).filter(k=>MOB[k].sp==='human'||MOB[k].human)
        for(const k of kinds){
          const m=mkMob(k,P.x+32,P.y,{hp:1})
          if(dazed(m)||nameable(m)||available(m)||actionLabel(m)==='Name'||recruitTarget())throw Error(k)
          nameMob(m);addFol(k,'Human')
          if(S!=='play'||fols.length)throw Error(k)
          m.dead=1
        }
        const mage=mkMob('mage',P.x+32,P.y)
        hit(mage,1000,{melee:true})
        if(!mage.dead||texts.some(t=>t.s==='subdued!'))throw Error('mage survived')
        return kinds
    })()""")
    assert len(types)>=7
    print('No human naming, recruitment or subdual',types)
    fresh("""G.q=11;Object.assign(P,tp([97,58]));raid={kind:'hero',left:5}
      for(const k of ['wolf','goblin','orc'])addFol(k,'Friend '+k)
      for(const [i,k] of ['hero','knight','mage','novice','cleric'].entries())
        mkMob(k,P.x+66,P.y+40*(i-2),{raid:1,cd:3})""")
    names=js("""(()=>{
       const words=[],fill=cx.fillText
       cx.fillText=function(word,...args){words.push(String(word));return fill.call(this,word,...args)}
       try{draw()}finally{cx.fillText=fill}
       return words
    })()""")
    assert any('Aldric' in word for word in names),names
    assert 'Moss' in names,names
    assert not any(s in word for word in names for s in ['Friend','Knight','Mage','Novice','Cleric','15 MP']),names
    shot('clash')


@case(12)
def balance(fresh,js,click,tick,finish,shot,**kw):
    fresh("""G.q=9;G.flags.raid1=1;P.lv=11;doEvolve('hob');P.maxHp=P.hp=238
        P.x=SSNPC.x+38;P.y=SSNPC.y;P.inv=0""")
    click('[data-a=use]')
    click('button:has-text("Challenge Ssarak")')
    finish()
    assert js("G.flags.duel&&mobs.find(m=>m.k==='ssarak').provoked")
    tick(1.1)
    shot('duel')
    tick(1.76)
    hp=js('P.hp')
    print('238 HP solo Hobgoblin after three seconds with Ssarak',round(hp,1))
    assert 158<hp<238,hp
    fresh("""G.q=8;G.bld.palisade=G.bld.forge=1;markBuildings()
        G.people.pact=true;doEvolve('hob');P.maxHp=P.hp=238;P.atk=36
        P.x=VC.x+17*T;P.y=VC.y;startRaid('first')""")
    assert js("!QUESTS[8].chk()&&!G.flags.raid1&&raid.left===8")
    click('[data-a=skill]')
    assert js("mobs.some(m=>m.raid&&m.hp<m.max)")
    tick(2)
    print('Raiders left after a direct Ground Slam and two seconds',js('raid?.left'))
    assert js("G.q===8&&!G.flags.raid1&&raid.left>=5&&mobs.some(m=>m.raid&&m.hp===m.max)")


@case(13)
def interruptions(fresh,js,click,tick,tap,page,**kw):
    fresh("""G.q=9;G.bld.palisade=1;markBuildings()
        P.x=VC.x+64;P.y=VC.y+50;qT=1000;spawnT=1000""")
    click('#mapBtn')
    click('#walkQuest')
    tick(.6)
    assert js("P.tgt?.questTrip&&dist(P,SSNPC)>800")
    js("P.tgt.path.length=0")
    tick(.2)
    assert js('P.tgt?.path.length>0')
    js("P.tgt.slow=1;P.tgt.t=1;P.tgt.retried=true;P.tgt.path=[{x:VC.x+11*T,y:VC.y+4*T}]")
    gap=js("""(()=>{
       for(let i=0;P.tgt&&i<1800;i++)update(.04)
       return dist(P,SSNPC)
    })()""")
    assert gap<58,gap
    js('G.q=10')
    click('#mapBtn')
    click('#walkQuest')
    tick(.6)
    assert js('P.tgt?.questTrip')
    js('hurtP(20)')
    assert js('!P.tgt')
    click('#mapBtn')
    click('#resumeTrip')
    assert js('P.tgt?.questTrip')
    fresh("""G.q=3;Object.assign(P,tp([72,46]))
       for(let i=72;i<78;i++)for(let j=43;j<48;j++)setTile(i,j,0)
       setTile(76,46,7);setTile(75,45,1)""")
    tap(2448,1488)
    tap(2448,1488)
    tick(.8)
    assert js("P.tgt?.resource&&thp[tid(76,46)]>0")
    page.keyboard.down('a')
    tick(.2)
    page.keyboard.up('a')
    tick(1.3)
    assert js("!P.tgt&&get(76,46)===7&&!G.st.gather")
    tap(2448,1488)
    tick(1)
    click('[data-a=atk]')
    tick(2)
    assert js("get(76,46)===0&&get(75,45)===1&&G.res.stone===2&&!G.res.wood")
    print('Route recovery, combat interruption, gathering cancellation and exact rock OK')


@case(14)
def night(fresh,js,tick,click,shot,page,tap,**kw):
    fresh("""G.q=12;G.flags.won=G.flags.hero=G.flags.raid1=1;G.bld.hut=1;P.lv=16;
        G.tod=4;doEvolve('hob');addFol('alpha','Alpha',1);claim('alpha','joined');save()""")
    for load in (False,True):
        if load:
            page.reload()
            click('#cont')
        tick(.5)
        assert page.inner_text('#trialCount')=='1/2'
        assert 'Attack' in page.inner_text('#trialTrack')
        assert page.inner_text('#htod')=='Night · 1 follower'
        click('#trialTrack')
        assert page.get_attribute('[data-n=warlord]','aria-pressed')=='true'
        click('#ex')
    js('Object.assign(fols[0],ELDER,{r:17});G.deeds.commandStrike=true')
    tick(1)
    assert js("dist(ELDER,fols[0])>55")
    assert 'Return to Elder' in page.inner_text('#trialTrack')
    shot('night')
    # A different branch can become ready before the tracked one.
    js("G.track='berserker'")
    tick(.5)
    assert page.inner_text('#trialCount')=='2/2' and 'Warlord' in page.inner_text('#trialTrack')
    click('#bEvo')
    assert page.get_attribute('[data-n=warlord]','aria-pressed')=='true'
    click('#ex')
    fresh("G.q=10;Object.assign(P,tp([70,98]))")
    tap(2256,3204)
    tick(1.2)
    assert js('!G.found.ore&&!G.res.iron&&dist(P,tp([70,100]))<58')
    click('[data-a=use]')
    assert js('G.found.ore&&G.res.iron===3')


@case(15)
def smith(fresh,js,click,tick,tap,shot,page,**kw):
    fresh("""G.q=6;Object.assign(P,tp([115,58]));G.people.departed={nell:1,porter:1,walker:1}""")
    tap(3696,1811)
    assert '+3 ATK' in page.inner_text('#ov') and not js('G.people.sacked')
    shot('supplies')
    click('button:has-text("Take the Shortsword")')
    assert js("rank()===2&&mobs.find(m=>m.k==='knight').avenger")
    js("mobs.find(m=>m.k==='knight').hp=1")
    tap(3760,1832)
    tick(1.5)
    assert js('G.flags.armourPlate')
    js("""G.q=9;G.bld.forge=1;markBuildings();Object.assign(P,tp([75,62]));G.res.iron=4""")
    tick(.4)
    click('[data-a=use]')
    shot('forge')
    click('button:has-text("Craft Warblade")')
    assert js('rank()===3&&!G.res.iron')
    page.reload()
    click('#cont')
    assert js("rank()===3&&G.flags.armourPlate&&G.q===9")
    fresh("G.q=7;Object.assign(P,tp([83,58]));mkMob('mage',P.x+136,P.y,{cd:0})")
    assert js('mobs[0].wind.zone')
    shot('cast')
    click('#evade')
    tick(.84)
    assert js("P.hp===90&&!P.webT&&dodgeWait>0")
    fresh("""G.q=11;doEvolve('hob');Object.assign(P,tp([85,58]));mkMob('hero',P.x+62,P.y,{hp:1431,cd:3})""")
    page.keyboard.press('j')
    tick(.32)
    assert js('mobs[0].wind?.zone&&mobs[0].enraged')
    shot('sunfall')
    click('[data-a=skill]')
    tick(.2)
    assert js('!mobs[0].wind&&mobs[0].recoil>0')
    fresh("""G.q=8;startRaid('first');G.totem=0;G.res.wood=14""")
    assert js('!raid&&G.res.wood===7&&raidTimer>20&&!G.flags.raid1')
    js('for(let i=0;i<650;i++)update(.04)')
    assert js("raid?.kind==='first'&&G.totem>0&&G.q===8")


@case(16)
def paths(fresh,js,tick,click,finish,shot,page,**kw):
    paths=[
      ('hob','warlord',"G.deeds.commandStrike=true;claim('alpha','joined')"),
      ('hob','berserker',"G.boss.alpha='recruited';G.deeds.blows=24;G.st.human=15"),
      ('shaman','hexer',"G.found.stone=true;G.named=5;G.deeds.casts=12"),
      ('shaman','storm',"G.bld.shrine=1;G.deeds.breaks=2"),
      ('sneak','assassin',"G.deeds.ambush=6;reveal(ford.x,ford.y);G.rescued.push('cage')"),
      ('sneak','trapper',"G.found.snareKit=G.found.fern=true;G.bld.tower=1")]
    for parent,form,deeds in paths:
        fresh(f"""G.q=9;G.flags.raid1=1;doEvolve('{parent}');G.track='{form}';P.lv=9;
              Object.assign(P,{{x:ELDER.x-36,y:ELDER.y}});{deeds}""")
        assert js("!riteReady()"),form
        js("gainXp(xpNeed(9))")
        tick(.4)
        assert js("riteReady()") == form
        assert 'Return to Elder' in page.inner_text('#trialTrack')
        click('[data-a=use]')
        click('#leave')
        assert js('P.form')==parent
        click('[data-a=use]')
        click('button:has-text("Become")')
        finish()
        tick(3)
        assert js("P.form")==form and js("G.track")== 'king'
        assert 'King' in page.inner_text('#trialTrack')
        if form=='storm':
            shot('storm')
            page.reload()
            click('#cont')
            tick(.35)
            assert js("P.form==='storm'&&G.deeds.breaks===2&&P.lv===10")
    fresh("G.q=9;doEvolve('hob');P.lv=14;G.deeds.fiveDefenders=true")
    assert js("trialDone('warlord')&&!G.flags.raid1")
    fresh("G.q=10;doEvolve('hob');P.lv=10;G.flags.raid1=1;G.named=5;claim('alpha','allied');claim('ssarak','allied')")
    assert js("trialDone('warlord')&&!G.deeds.commandStrike&&!G.deeds.fiveDefenders")


@case(17)
def interrupted_ending(fresh,js,tick,finish,click,page,**kw):
    fresh("G.q=11;G.flags.hero=1;G.vname='Reeds'")
    tick(.5)
    assert js("G.q===12&&S==='talk'&&!G.flags.won")
    xp=js('[P.lv,P.xp]')
    page.reload()
    click('#cont')
    finish()
    assert 'Reeds is a nation' in page.inner_text('#ov')
    click('#cont')
    page.reload()
    click('#cont')
    tick()
    assert js("S==='play'&&G.flags.won&&G.q===12") and js('[P.lv,P.xp]')==xp


@case(18)
def tusker(fresh,js,tick,click,page,shot,**kw):
    fresh("""G.q=5;G.bld.hut=1;G.rescued=['lake'];G.res.meat=4;
        Object.assign(P,tp([89,58]));mkMob('boar',P.x+50,P.y,{spd:0});P.hp=32""")
    click('[data-a=use]')
    assert page.is_disabled('[data-choice="0"]')
    click('#leave')
    js('P.hp=90')
    click('[data-a=use]')
    click('[data-choice="0"]')
    click('#nf button[type=submit]')
    assert js("G.res.meat===1&&fols[0].history.origin==='meal'&&G.kills===0")
    js("""fols[0].temper='wary';claim('ash','held');assign(fols[0],'gather',()=>{})
        Object.assign(fols[0],tp([63,60]))
        for(let i=0;i<3;i++)dutyTick(fols[0],25,fols[0])
        save()""")
    page.reload()
    click('#cont')
    tick(.5)
    assert js("G.res.stone===1&&G.res.wood===6&&fols[0].history.verdict.includes('surrender')")
    page.keyboard.press('r')
    assert 'Specialist' in page.inner_text('#ov')
    shot('specialist')


@case(19)
def economy(fresh,js,tick,click,page,shot,**kw):
    fresh("""G.q=7;Object.assign(P,{x:VC.x,y:VC.y+38})
        G.vil.forEach((v,i)=>{v.name='Worker'+i;v.job=i<3?'wood':'stone'})
        G.res.iron=4;spawnT=1000""")
    click('[data-a=use]')
    click('[data-t=gob]')
    assert '22 stone · ~99s' in page.inner_text('#ov')
    shot('jobs')
    click('#vx')
    elapsed=js("""(()=>{
        let t=0
        while(t<140 && (G.res.wood<30||G.res.stone<22)){update(.04);t+=.04}
        return t
    })()""")
    print('Fortification material seconds',elapsed)
    assert 87 < elapsed < 90
    fresh("""G.q=9;G.flags.raid1=1;G.bld.hut=1;claim('alpha','allied');G.res.wood=7
       Object.assign(P,{x:SSNPC.x-36,y:SSNPC.y})""")
    click('[data-a=use]')
    assert page.is_disabled('[data-choice="1"]')
    shot('jetty')
    for _ in range(2):
        click('[data-choice="0"]')
        tick(.25)
        click('[data-a=use]')
    assert page.is_disabled('button:has-text("Prove yourself first")')
    assert js("!loyal('ssarak')&&G.res.wood===3&&G.res.iron===2")
    fresh("""G.q=9;G.flags.raid1=1;claim('alpha','allied');reveal(...Object.values(tp(tribes.alpha.tile)))
          Object.assign(P,{x:VC.x,y:VC.y+50});addFol('goblin','Thorn');P.inv=2""")
    click('#mapBtn')
    assert not page.locator('[data-trip]').count()
    click('#mx')
    tick(2.5)
    click('#mapBtn')
    shot('escort')
    click('[data-trip="0"]')
    tick(.25)
    assert js("dist(P,tp(tribes.alpha.tile))<2&&dist(fols[0],P)<135&&tribeState('alpha').supply===1")
    click('#mapBtn')
    click('[data-trip="0"]')
    tick(.4)
    page.reload()
    click('#cont')
    assert js("dist(P,VC)<90&&!tribeState('alpha').supply")


@case(20)
def borders(fresh,js,tick,click,page,shot,tap,ev,**kw):
    fresh("""G.q=12;G.flags.won=G.flags.hero=1;G.notoriety=100;P.lv=17
      G.people.departed={nell:true,porter:true,walker:true,mara:true,farmer:true}
      G.res={wood:10,iron:10,stone:10,meat:10};P.maxHp=P.hp=450;P.atk=100
      G.gear=3;doEvolve('hob');doEvolve('warlord')
      Object.assign(P,tp([120,58]));P.y+=36""")
    for i in range(4):
        if i:
            js(f"Object.assign(P,tp(charters[{i}].tile));P.y+=36")
            tick(.4)
        click('[data-a=use]')
        if i==0:
            shot('mill')
            click('[data-choice="0"]')
            assert js('G.people.croft.pact&&G.res.wood===6&&G.notoriety===85')
        elif i<3:
            click('[data-choice="0"]')
        else:
            shot('charter')
            click('[data-choice="1"]')
            assert js("mobs.filter(m=>m.company).length>=4")
            shot('guild')
            for _ in range(140):
                if js('!!G.people.keep'): break
                foe=js("mobs.filter(m=>m.company&&!m.dead).sort((a,b)=>dist(a,P)-dist(b,P)).map(m=>[m.x,m.y-8])[0]")
                x,y=ev('p=>qa.screen(...p)',foe)
                el=ev('p=>document.elementFromPoint(...p)?.id',[x,y])
                if el=='cv':
                    tap(*foe)
                else:
                    # Walk until the distant archer clears the HUD.
                    key='d' if js('P.x')<foe[0] else 'a'
                    page.keyboard.down(key)
                    tick(.24)
                    page.keyboard.up(key)
                page.keyboard.press('j')
                page.keyboard.press('k')
                tick(.25)
            assert js("G.people.keep?.trust===1&&!G.people.keep.pact&&charterCount()===3")
    assert 'Greywatch guild occupied' in page.inner_text('#ov')
    assert 'Restore trust or collect stores' in page.inner_text('#ov')
    click('[data-choice="1"]')
    js("for(let i=0;i<3;i++)regionalTurn(G.world);save()")
    page.reload()
    click('#cont')
    tick(.4)
    assert js('G.people.keep.stores===2&&charterCount()===4&&!mobs.some(m=>m.company)')
    assert js("G.flags.united&&G.notoriety<=20&&!G.world.watch&&!G.world.patrol")
    assert not js("fulfilled('king',4)")
    js("P.lv=18;G.boss.queen='recruited';P.webT=2")
    click('#evade')
    assert js("fulfilled('king',4)&&!P.webT")
    assert js('!nextCharter()&&!QUESTS[12].tg()')
    shot('watch')
    fresh("""G.q=12;G.flags.won=G.flags.hero=1;G.notoriety=0;G.world.watch=0
      G.boss.queen='recruited';Object.assign(P,tp([120,58]));P.y+=36""")
    assert js('dist(QUESTS[12].tg(),P)<50')
    click('[data-a=use]')
    assert 'Copper' in page.inner_text('[data-choice="1"]')
    click('[data-choice="1"]')
    js("Object.assign(P,VC);spawnT=0")
    tick(.2)
    assert js('!mobs.some(m=>m.company)&&!G.people.croft')


@case(22)
def retest(fresh,js,tick,click,page,finish,**kw):
    fresh("G.res.meat=0")
    click('#mapBtn')
    click('#walkQuest')
    assert js("P.tgt.questTrip&&zoneAt(P.tgt.x>>5,P.tgt.y>>5)==='north'&&dist(P.tgt,tp(LOC.den))>600")
    fresh("G.res.meat=2;Object.assign(P,tp(tribes.alpha.tile))")
    click('[data-a=use]')
    click('[data-choice="0"]:has-text("Trade 2 meat")')
    assert js("G.res.meat===0&&QUESTS[2].tg()===ELDER&&!loyal('alpha')")
    js("Object.assign(P,ELDER)")
    page.keyboard.press('e')
    finish()
    assert 'Name your village' in page.inner_text('#ov')
    click('#nf button')
    finish()
    assert js('G.q===3')
    print('Wolf route and one-trade hand-in OK')

    fresh("""G.q=4;G.bld.hut=1;Object.assign(P,tp(tribes.ash.tile))
          mkMob('boar',P.x+40,P.y,{hp:1,spd:0})""")
    assert page.inner_text('#action')=='Name'
    js("P.tgt={npc:nearbySite(P,58)};shownTarget=P.tgt.npc")
    page.keyboard.press('e')
    assert 'Name this' in page.inner_text('#ov')
    fresh("""G.q=4;Object.assign(P,tp([33,94]));P.x+=64;spawnT=1000;P.inv=60""")
    js("for(let i=0;i<750;i++)update(.04)")
    assert js("contextTarget()?.stray?.id==='lake'")
    page.keyboard.press('e')
    assert js("S==='talk'")
    finish()
    assert js("G.rescued.includes('lake')")
    print('Name before banner and shy goblin after 30 seconds OK')

    fresh("""G.q=10;G.gear=2;claim('warboss','joined');Object.assign(P,caches[1])
         stealCache(caches[1])""")
    assert js("rank()===2&&!available(caches[1])&&!cacheNear(P,58)&&!mobs.some(m=>m.avenger)")
    fresh("G.q=5;Object.assign(P,tp([109,58]))")
    click('[data-a=use]')
    click('button:has-text("Raid the caravan")')
    assert js("""G.people.sacked&&mobs.filter(m=>m.avenger).length===2""")
    js("callWatch(P);callWatch(P)")
    assert js("mobs.filter(m=>m.avenger).length===2")
    js("now+=25;callWatch(P)")
    assert js("mobs.filter(m=>m.avenger).length===4")
    print('Protected stores and 25-second reinforcement interval OK')

    fresh("G.q=4;Object.assign(P,VC)")
    opacity=js("""(()=>{
        const sprite=stageSprite,coverTest=canopy
        let alpha
        try{
          canopy=()=>.24
          stageSprite=(sheet,frame,...args)=>{
            if(sheet==='buildings'&&frame===4)alpha=cx.globalAlpha
            sprite(sheet,frame,...args)
          }
          draw()
        }finally{stageSprite=sprite;canopy=coverTest}
        return alpha
    })()""")
    assert opacity==.5,opacity
    fresh("""G.q=9;raid={kind:'ambient',left:1};mkMob('orc',P.x+40,P.y,{raid:1,hp:1})""")
    js("hit(mobs.find(m=>m.raid),100)")
    tick()
    assert js("!raid&&tribeState('warboss').proven&&!tribeState('ssarak').proven")
    print('Totem opacity and faction-specific raid credit OK')


@case(23)
def coronation(fresh,js,tick,click,page,finish,shot,**kw):
    fresh("""G.q=12;G.flags.won=G.flags.hero=1;G.vname='Mossgate'
       P.lv=19;doEvolve('hob');doEvolve('warlord')
       for(const [k,b] of Object.entries(BLD))G.bld[k]=b.max
       for(const k of ['ssarak','warboss','queen'])G.boss[k]='recruited'
       for(let i=0;i<6;i++)addFol('wolf','Fern')
       Object.assign(P,ELDER);markBuildings();G.tod=479;G.kills=73""")
    page.set_viewport_size(dict(width=390,height=844))
    tick(.4)
    page.set_viewport_size(dict(width=844,height=390))
    tick(.4)
    assert js("S==='play'")
    page.set_viewport_size(dict(width=390,height=844))
    tick(.4)
    assert js("S==='play'&&G.day===2")
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    assert js("S==='pause'")
    click('#res')
    page.evaluate("""()=>{
      Object.defineProperty(document,'hidden',{value:true,configurable:true})
      document.dispatchEvent(new Event('visibilitychange'))
      delete document.hidden
    }""")
    assert js("S==='pause'")
    click('#res')
    click('#bEvo')
    assert 'Reach level 22' in page.inner_text('#ov') and not js("trialDone('king')")
    click('#ex')
    js("""for(const c of charters)G.people[c.id]={trust:2,stores:1,turn:0}
        G.notoriety=96;mkMob('knight',crossing.x,crossing.y,{avenger:1});uniteRoad()
        callWatch(crossing);checkEvo()""")
    assert js("""G.notoriety===20&&!mobs.some(m=>m.avenger&&!m.dead)&&riteReady()==='king'""")
    click('#bEvo')
    assert 'Reach level 18' in page.inner_text('#ov') and 'level 22' not in page.inner_text('#ov')
    click('#ex')
    click('[data-a=use]')
    click('button:has-text("Become Goblin King")')
    finish()
    tick(3)
    summary=page.inner_text('#ov')
    for text in ['Monsterborn: Fang to Crown','Long live the Goblin King','Credits','Level 19',
                 'Followers 6','Towns united 4/4','Days 2','Kills 73','Keep playing']:
        assert text in summary,summary
    shot('coronation')
    click('#continueKing')
    assert js("S==='play'&&P.form==='king'")
    page.reload()
    click('#cont')
    tick()
    assert js("S==='play'&&P.form==='king'&&G.flags.united&&G.day===2")
    js("""Object.assign(P,crossing)
       for(let i=0;i<100;i++){regionalTurn(G.world);spawnTick()}""")
    assert js("!G.world.watch&&!G.world.patrol&&!mobs.some(m=>human(m.k)&&!m.dead)")
    print('Resize, blur, visibility, crown levels, summary, King resume and peaceful road OK')


if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),game.Server)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    game.URL=f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=shutil.which('chromium'))
        for n in sys.argv[1:] or scenarios:
            for size in ([(320,640),(390,844),(844,390),(768,1024),(1280,800)] if n=='7' else [(1060,750)]):
                run(browser,n,*size)
