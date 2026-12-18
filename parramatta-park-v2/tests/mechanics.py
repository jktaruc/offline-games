"""Exercise the v1 save contract, keyboard and simulated pointers deterministically.
Intercept only in the test browser. Skip drawing while stepping the simulation.
Use smoke.py and compare.py for actual WebGL tests.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

source=(Path(__file__).resolve().parents[1]/'explorer.js').read_text()
source=source.replace('renderer.render(scene, lens);','').replace('requestAnimationFrame(tick);','')
source=source.replace('start({});','''
  clock.getDelta=()=>.05;
  window.sim={LM,p,tick,state:()=>({yaw,bike,first,fly,zoom}),jump};
  start({});
''')
with sync_playwright() as api:
    b=api.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader'])
    p=b.new_page(service_workers='block',has_touch=True)
    p.route('**/explorer.js',lambda route:route.fulfill(body=source,content_type='text/javascript'))
    p.goto('http://127.0.0.1:3000/parramatta-park-v2/?view=gate&low')
    p.wait_for_selector('body[data-ready]')
    p.keyboard.down('w')
    distance="""() => {const {x,z}=sim.p;sim.tick();return Math.hypot(sim.p.x-x,sim.p.z-z)}"""
    assert .08<p.evaluate(distance)<.09
    p.keyboard.press('b')
    assert .27<p.evaluate(distance)<.29
    p.keyboard.up('w')
    p.evaluate("""() => {
      const fire=(type,id,x,y)=>document.getElementById('c').dispatchEvent(
        new PointerEvent(type,{pointerType:'touch',pointerId:id,clientX:x,clientY:y}));
      window.fire=fire;
      fire('pointerdown',1,90,260);fire('pointermove',1,90,202);
      fire('pointerdown',2,850,260);
    }""")
    assert p.evaluate(distance)>.26
    yaw=p.evaluate('sim.state().yaw')
    p.evaluate("fire('pointermove',2,790,250);fire('pointerup',1,90,202);fire('pointerup',2,790,250)")
    assert p.evaluate('sim.state().yaw')!=yaw
    p.click('#perspective')
    assert not p.evaluate('sim.state().first')
    p.click('#mapWrap')
    p.click('#in')
    assert p.evaluate('sim.state().fly && sim.state().zoom>1')
    p.click('#land')
    ids=p.evaluate("""() => sim.LM.map(l=>{
        sim.p.x=l.x;sim.p.z=l.z;sim.tick();return l.id
    })""")
    assert len(ids)==12 and set(ids)==set(p.evaluate("JSON.parse(localStorage.getItem('ppark-stamps'))"))
    p.reload()
    p.wait_for_selector('body[data-ready]')
    assert p.inner_text('#sc')=='12/12'
    p.click('#stampBtn')
    assert p.locator('.got').count()==12
    print('walk, bike, two pointers, first/third person, aerial zoom and 12 persisted stamps OK')
