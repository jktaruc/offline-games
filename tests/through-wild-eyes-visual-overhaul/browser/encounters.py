"""Reproduce both neighbourhood stories in the local, prebuilt game with Playwright."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
import time
from playwright.sync_api import sync_playwright
import growing as pilot

# Tap real controls. Advance the normal simulation in small steps between
# actions. No actors, trust, save data, destinations or stock are injected.
step = """([until,seconds]) => {
  const g=__twe, x=g.encounters, n=g.neighbours;
  const done=()=>({
    lost:x.active?.kind==='lost',returning:x.active?.stage==='return',
    landed:x.active?.stage==='landed', food:x.choices().includes('food'),
    wing:x.choices().includes('wing'),close:x.active?.kind==='food' &&
       x.message().startsWith('Yield one'), idle:!x.active
  }[until]);
  let i=0;
  for(;i<seconds*30 && (!until || !done());i++)g.advance(1/30);
  const s=growingPilot.status();
  return {...s,hit:!until || !!done(),kind:x.active?.kind||null,
    choices:x.choices(),reason:x.reason(),step:x.active?.stage||null,
    history:g.rec().wild.encounters?.recent||[],stock:n.node?.uses,
    text:x.active && x.message(),time:Math.round(g.t*100)/100};
}"""

# Hold the flight stick and flap, then release within call range of the patch.
steer = """() => {
  const g=__twe,x=g.encounters,a=g.animal,stick=g.input.stick;
  const clamp=x=>Math.max(-1,Math.min(1,x)),trail=[];
  try {
    for(let i=0;i<60*30 && x.active && a.state==='fly';i++){
      const p=x.target(),d=a.pos.distanceTo(p);
      if(i%30===0)trail.push([g.t,d,a.pos.y,g.neighbours.adult.state]);
      if(d<=15 && x.message().startsWith('Yield one'))break;
      const delta=Math.atan2(a.pos.x-p.x,a.pos.z-p.z)-a.yaw;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      const height=g.env.floor(p.x,p.z)+(p.kind==='lawn'?7:12);
      stick.id=991;stick.x=clamp(-turn*1.5+a.roll*.60);
      stick.y=clamp((height-a.pos.y)*.13-a.vy*.12);
      g.input.held.primary=a.pos.y<height+2 || a.speed<4;
      g.advance(1/30);
    }
  } finally {stick.id=null;stick.x=stick.y=0;g.input.held.primary=false;}
  return trail;
}"""


def play(p, sp):
    bird=sp=='cockatoo'
    row=results[sp]={}
    def tap(control):
        p.locator('#'+control).tap(timeout=20000)
    def state(key, until='', seconds=.15):
        data=row[key]=p.evaluate(step,[until,seconds])
        pilot.write('encounters.json',results)
        pilot.log(sp,key,data['time'],data['kind'],data['text'],data['choices'],data['history'])
        assert data['hit'], data
        return data
    def choose(kind):
        tap('bMenu')
        for name in ('wildGuide','wildEncounters'):
            if not p.locator('#'+name).evaluate('e=>e.open'):
                tap(name+' > summary')
        b=p.locator('[data-encounter="'+kind+'"]')
        assert b.count()==1, p.locator('#wildEncounters').inner_text()
        box=b.bounding_box()
        assert box and min(box['width'],box['height'])>=43.9,box
        b.tap(timeout=20000)
        assert p.evaluate('__twe.encounters.active?.kind')==kind
    def frame(tag):
        p.evaluate('growingPilot.draw()')
        dest=args.evidence/f'{sp}-{tag}.png'
        p.wait_for_timeout(350)
        if args.painted:
            from painted import capture
            row[tag]['readback']=capture(p,dest)
        else:
            p.screenshot(path=str(dest))
        layout=row[tag]['layout']=p.evaluate(Path(__file__).with_name('layout.js').read_text())
        assert not any(layout[k] for k in ('bad','hits','small','overlap')),layout
        # Check the slower controls and the intervening camera frames.
        if tag=='patch':
            assert p.evaluate('''() => {
              const clear=()=>{
                const panels=[...document.querySelectorAll('#marker,#prompt.on')]
                  .map(el=>el.getBoundingClientRect()).filter(r=>r.width);
                return [...document.querySelectorAll('#marks .smark')].every(el=>{
                  const s=el.getBoundingClientRect();
                  return !s.width || panels.every(r=>s.right<r.left || s.left>r.right ||
                    s.top>r.bottom || s.bottom<r.top);
                });
              };
              if(!clear())return false;
              __twe.hud.update(1/60);
              return clear();
            }''')
        pilot.write('encounters.json',results)

    if args.tablet:
        p.set_viewport_size({'width':768,'height':1024} if bird else {'width':1024,'height':768})
    p.evaluate("""sp=>{
      const g=__twe;
      if(g.paused)g.hud.closeMenu();
      g.setMode('free');g.setSpecies(sp);g.placeAtStart(g.animal);
    }""",sp)
    state('initial')
    if bird:
        tap('bMenu')
        p.locator('#qWeather').select_option('calm')
        tap('menuX')
    choose('listen')
    data=state('lost','lost',20)
    assert data['call']=='Answer'
    # Cross paths must not offer to replace an active neighbour task.
    def immersive(enabled):
        tap('bMenu')
        if not p.locator('#onePark').evaluate('e=>e.open'):
            tap('onePark > summary')
        assert p.locator('#visitFamily').count()==0
        p.locator('#parkImmersive').set_checked(enabled)
        tap('menuX')
        state('immersive' if enabled else 'normal','',.65)
        assert p.locator('#obj').is_visible()
        assert p.locator('#mapWrap').is_visible()!=enabled
        assert p.locator('#bCall').get_attribute('aria-label')=='Answer'
        assert p.evaluate('__twe.park.immersive')==enabled
        if enabled:
            assert p.locator('#objNav').is_hidden()
            assert p.locator('#marks .smark:visible').count()==0
        else:
            assert p.evaluate('__twe.hud.markPts===__twe.encounters.marker')
    immersive(True)
    immersive(False)
    p.evaluate('growingPilot.look()')
    frame('lost')
    tap('bCall')
    state('response','returning',1)
    assert state('found','idle',70)['history']==['found']
    choose('visit')
    state('guest','landed',80)
    p.evaluate('growingPilot.advance(26)')
    frame('guest')
    tap('bCall')
    assert state('visit')['history']==['visit','found']
    state('back','wing',210)
    choose('wing')
    state('guard')
    tap('bCall')
    assert state('resting','',2)['step']=='watch'
    p.evaluate('growingPilot.look()')
    frame('resting')
    assert state('rested','idle',8)['history'][0]=='guarded'
    stock=state('out','food',120)['stock']
    choose('food')
    state('following')
    # Let the resident land, then fly toward them using ordinary stick inputs.
    p.evaluate("""() => {
      const g=__twe,n=g.neighbours;
      for(let i=0;i<90*30 && g.encounters.active && g.res.at(n.adult)!==n.node;i++)g.advance(1/30);
      window.observedFood=n.node;
    }""")
    state('approach')
    tap('bPrimary')
    row['flight']=p.evaluate(steer)
    data=state('patch','close',1)
    assert data['call']=='Yield'
    frame('patch')
    tap('bCall')
    data=state('result')
    assert data['history']==['yielded','guarded','visit','found']
    assert p.evaluate('observedFood.uses')==stock-1
    meal=row['sharedPark']=p.evaluate('''()=>{
      const f=observedFood;
      const key=f.kind+'@'+Math.round(f.x*10)+'/'+Math.round(f.z*10);
      const record=JSON.parse(localStorage.getItem('twe-visual-overhaul-save'));
      return record.parkHabitat.food.find(e=>e.key===key);
    }''')
    assert meal and meal['left']==stock-1,meal
    assert not data['kind'] and not data['stage']
    tap('bMenu')
    if not p.locator('#wildEncounters').evaluate('e=>e.open'):
        tap('wildEncounters > summary')
    assert p.locator('#wildEncounters li').count()==4
    p.locator('#wildEncounters').evaluate("e=>e.scrollIntoView({block:'center'})")
    p.wait_for_timeout(300)
    p.screenshot(path=str(args.evidence/f'{sp}-journal.png'))
    tap('menuX')
    row['passed']=True
    pilot.write('encounters.json',results)


def run(browser,url):
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
    page=pilot.open_page(ctx,url)
    for sp in ('cockatoo','flyingfox'):
        play(page,sp)
    if args.offline:
        page.wait_for_function('!!navigator.serviceWorker.controller')
        cached=page.evaluate("""async () => {
          const key=(await caches.keys()).find(k=>k.includes(TWE.build));
          const entries=await (await caches.open(key)).keys();
          return {key,count:entries.length,code:entries.some(e=>e.url.includes('wild-encounters.js?v='+TWE.build))};
        }""")
        assert cached['code']
        assert page.evaluate('''() => {
          const g=__twe;
          return g.park.habitat.state.food.every(f=>g.park.habitat.sites.get(f.key)?.uses===f.left);
        }''')
        page.close()
        http.shutdown()
        http.server_close()
        ctx.set_offline(True)
        tab=pilot.open_page(ctx,url,offline=True)
        assert tab.evaluate('!navigator.onLine')
        for sp in ('cockatoo','flyingfox'):
            tab.evaluate('sp=>__twe.setSpecies(sp)',sp)
            saved=tab.evaluate(step,['',.25])
            assert saved['history']==results[sp]['result']['history']
            assert saved['kind'] is None and saved['neighbours']['helped']
        for row in results.values():
            meal=row['sharedPark']
            assert tab.evaluate('key=>__twe.park.habitat.sites.get(key)?.uses',meal['key'])==meal['left'],meal
        pilot.write('offline.json',{'stopped':True,'restoredBoth':True,'sharedFood':True,'cache':cached})
    assert not pilot.errors,pilot.errors
    pilot.log('PASS both species, four encounters each')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path)
    parser.add_argument('evidence',type=Path)
    for flag in ('webkit','tablet','painted','offline','reuse-reflection'):
        parser.add_argument('--'+flag,action='store_true')
    args=pilot.args=parser.parse_args()
    args.kin=True
    args.evidence.mkdir(parents=True,exist_ok=False)
    pilot.started=time.monotonic()
    pilot.errors=[]
    results={}
    with ThreadingHTTPServer(('127.0.0.1',0),partial(pilot.Quiet,directory=args.root)) as http:
        Thread(target=http.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser=(pw.webkit.launch(executable_path=pw.webkit.executable_path,timeout=90000)
                    if args.webkit else pw.chromium.launch(executable_path=os.getenv('TWE_CHROMIUM'),timeout=90000,
                    args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',
                          '--use-gl=angle','--use-angle=swiftshader','--no-zygote','--disable-breakpad',
                          '--disable-accelerated-2d-canvas','--disable-gpu-compositing']))
                try:
                    run(browser,f'http://127.0.0.1:{http.server_port}/through-wild-eyes-visual-overhaul/?q=low')
                finally:
                    browser.close()
        finally:
            pilot.write('errors.json',pilot.errors)
            http.shutdown()
