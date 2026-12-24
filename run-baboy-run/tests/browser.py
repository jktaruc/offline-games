"""Run against the repository served under /offline-games/ (see README)."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=os.environ.get('GAME_URL','http://127.0.0.1:3100/offline-games/run-baboy-run/')
webgl='--webgl' in sys.argv
folder=Path(os.environ.get('EVIDENCE','/workspace'))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=[
        '--no-sandbox','--enable-precise-memory-info','--enable-unsafe-swiftshader',
        '--use-angle=swiftshader' if webgl else '--disable-webgl'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:240]) if m.type=='error' else None)
    page.set_default_timeout(45000)
    def shot(name):
        page.screenshot(path=str(folder/(('webgl-' if webgl else 'canvas-')+name+'.png')))
    page.add_init_script("""let seed=17; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296; if(!localStorage.getItem('ronin-baboy-best-v1'))
      localStorage.setItem('ronin-baboy-best-v1','{"seconds":38.4,"dodges":3}');""")
    page.goto(url)
    page.wait_for_selector('#start')
    assert page.inner_text('#best')=='38.4s'
    assert page.evaluate("!!document.querySelector('canvas').getContext('webgl2')")==webgl
    page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    print('cold start',page.evaluate('performance.now()'),flush=True)
    shot('menu')
    page.tap('#start')
    if webgl:
        shot('portrait')
        print('fps, JS heap',page.evaluate('''async()=>{let a=[]; for(let i=0;i<20;i++)a.push(await new Promise(requestAnimationFrame));return [19000/(a[19]-a[0]),performance.memory.usedJSHeapSize]}'''),flush=True)
        page.set_viewport_size({'width':844,'height':390})
        shot('landscape')
        page.wait_for_selector('#grip',timeout=45000)
        shot('grab')
        for _ in range(7):
            if not page.is_visible("#grip"):break
            page.evaluate("document.getElementById('dash').click()")
            page.wait_for_timeout(35)
        page.wait_for_selector('#grip',state='hidden')
        shot('escape')
        page.wait_for_timeout(1250)
        shot('tumble')
        ctx.set_offline(True)
        page.goto(url+'?v=offline')
        page.wait_for_selector('#start')
        page.tap('#start')
        page.wait_for_selector('#dash')
    else:
        cdp=ctx.new_cdp_session(page)
        def finger(kind,*contacts):
            cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=i) for i,x,y in contacts]))
        finger('Start',(1,90,550))
        finger('Move',(1,155,550))
        finger('Start',(1,155,550),(2,335,780))
        finger('End',(2,335,780))
        assert page.is_visible('#joystick')
        page.wait_for_timeout(150)
        assert page.inner_text('#dashStatus')!='READY'
        finger('Cancel')
        assert not page.is_visible('#joystick')
        assert page.evaluate("""()=>['gesturestart','gesturechange','selectstart','dragstart','contextmenu'].every(k=>!document.querySelector('#scene').dispatchEvent(new PointerEvent(k,{bubbles:true,cancelable:true,pointerType:'touch'})))""")
        finger('Start',(1,140,420),(2,220,420))
        finger('Move',(1,45,420),(2,330,420))
        finger('End')
        page.touchscreen.tap(111,333);page.touchscreen.tap(111,333)
        assert page.evaluate('visualViewport.scale')==1
        finger('Start',(3,90,555))
        page.evaluate("window.dispatchEvent(new Event('orientationchange'))")
        assert not page.is_visible('#joystick')
        finger('Cancel')
        page.keyboard.down('ArrowUp')
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        assert page.is_visible('#resume')
        value=page.inner_text('#time')
        page.wait_for_timeout(1050)
        assert value==page.inner_text('#time')
        page.keyboard.up('ArrowUp')
        page.set_viewport_size({'width':844,'height':390})
        page.tap('#settings')
        page.select_option('[name="hand"]','right')
        page.select_option('[name="text"]','large')
        page.locator('[name="sensitivity"]').press('ArrowRight')
        assert page.evaluate("""()=>{let p=document.querySelector('#panel');p.scrollTop=180;return p.scrollTop>0&&getComputedStyle(p).touchAction==='auto'}""")
        shot('settings')
        page.tap('#done');page.tap('#restart')
        assert page.inner_text('#dashStatus')=='READY'
        assert page.locator('#dash').bounding_box()['x']<100
        shot('landscape')
        page.evaluate("""Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden""")
        page.click('#resume')
        page.wait_for_selector('#grip')
        # A second diver can break a grip between taps. Send one physical
        # contact per attempt, without retrying a stale tap through cooldown.
        button=page.locator('#dash').bounding_box()
        for i in range(7):
            if not page.is_visible('#grip'):break
            page.touchscreen.tap(button['x']+button['width']/2,button['y']+button['height']/2)
            page.wait_for_timeout(65)
        assert not page.is_visible('#grip') and page.is_visible('#pause')
        page.tap('#pause');page.tap('#restart')
        page.wait_for_selector('#again')
        page.tap('#again')
        assert page.inner_text('#time')=='60s'
        page.evaluate("caches.open('ronin-other-test').then(()=>true)")
        page.reload()
        page.wait_for_selector('#start')
        assert page.evaluate("caches.has('ronin-other-test')")
        ctx.set_offline(True)
        page.goto(url+'?v=offline')
        page.wait_for_selector('#start')
        assert page.inner_text('#best')=='38.4s'
        page.tap('#start')
        page.tap('#dash')
        page.wait_for_timeout(150)
        assert page.inner_text('#dashStatus')!='READY'
        ctx.set_offline(False)
        page=ctx.new_page()
        page.on("pageerror",lambda e:errors.append(e.stack))
        page.set_content('<iframe width=390 height=330 src="'+url+'"></iframe>')
        frame=page.frame_locator('iframe')
        frame.locator('#start').click()
        frame.locator('#dash').click()
        page.wait_for_timeout(150)
        assert frame.locator('#dashStatus').inner_text()!='READY'
    assert not errors,errors
    print('PASS', 'WebGL SwiftShader' if webgl else 'Canvas / touch / offline / iframe')
