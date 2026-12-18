"""Run with Playwright and a static server at port 3000 from repository root.
Supply CHROMIUM or WEBKIT for custom executable paths. No physical device implied.
"""
import os
import sys
from playwright.sync_api import sync_playwright

url = os.getenv('PARK_URL', 'http://127.0.0.1:3000/parramatta-park-v2/')
engine = sys.argv[1] if len(sys.argv)>1 else 'chromium'
with sync_playwright() as api:
    browser = getattr(api,engine).launch(executable_path=os.getenv(engine.upper()),
        args=['--enable-unsafe-swiftshader'] if engine=='chromium' else [])
    print(engine, browser.version)
    mobile = browser.new_context(has_touch=True, is_mobile=True, viewport={'width':390,'height':844})
    page = mobile.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text[:200]) if m.type=='error' else None)
    page.set_default_timeout(60000)
    page.goto(url)
    assert page.locator('#quality').input_value()=='Medium'
    assert page.locator('#go').is_visible()
    page.screenshot(path=engine+'-entry.jpg')
    page.evaluate("""localStorage.setItem('ppark-stamps','["mays","bath"]')""")
    # Measure a fresh navigation with the default Medium preset and immediate entry.
    page.add_init_script("""new MutationObserver(()=>{
     if(document.body?.dataset.ready && !window.firstFrame)window.firstFrame=performance.now()
    }).observe(document,{attributes:true,subtree:true,attributeFilter:['data-ready']})""")
    page.goto(url+'?view=path')
    page.wait_for_function("window.firstFrame || document.querySelector('#go').textContent.includes('Retry')")
    print('ready ms',page.evaluate('window.firstFrame'), page.locator('#help').inner_text())
    assert page.evaluate('window.firstFrame')
    assert page.inner_text('#sc')=='2/12'
    page.evaluate("""() => {document.querySelector('#bikeBtn').click();document.querySelector('#nightBtn').click()}""")
    for control in ['bikeBtn','nightBtn']:
        assert page.get_attribute('#'+control,'aria-pressed')=='true'
    page.set_viewport_size({'width':844,'height':390})
    page.evaluate("""() => {document.querySelector('#mapWrap').click();document.querySelector('#in').click()}""")
    assert page.locator('#fly').is_visible()
    page.evaluate("""() => {document.querySelector('#land').click();document.querySelector('#stops').lastElementChild.click()}""")
    page.wait_for_function("document.querySelector('#sc').textContent=='3/12'")
    assert 'river' in page.evaluate("JSON.parse(localStorage.getItem('ppark-stamps'))")
    print('landscape, passport, bike, night and aerial passed',errors)
    assert not errors
    if engine=='chromium':
        page.wait_for_function('navigator.serviceWorker.controller!==null')
        page.wait_for_function("async()=>!!(await caches.match('terrain.bin'))")
        mobile.set_offline(True)
        page.goto(url+'?view=house&low')
        page.wait_for_selector('body[data-ready]')
        assert page.inner_text('#sc')=='3/12'
        print('offline navigation OK')
        mobile.set_offline(False)
    mobile.close()
    for fail in ['webgl','terrain']:
        page=browser.new_page(service_workers='block')
        if fail=='webgl':
            page.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
        else:
            page.route('**/terrain.bin',lambda route:route.abort())
        page.goto(url+'?view=gate')
        page.wait_for_selector('#flat[open] svg')
        assert 'Retry' in page.inner_text('#go')
        print(fail,'fallback OK')
        page.close()
    browser.close()
