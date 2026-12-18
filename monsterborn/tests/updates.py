"""Actual cached main and two subsequent deploys on the same origin."""
from http.server import ThreadingHTTPServer
import re
import shutil
import threading
from playwright.sync_api import sync_playwright
import playtest as game

build = re.search(r"PREFIX \+ '(.+)'", (game.ROOT/'sw.js').read_text())[1]
version = build


class Deploy(game.Server):
    def do_GET(self):
        if game.mode == 'old' or self.path.split('?')[0] not in ('/monsterborn/', '/monsterborn/sw.js'):
            return super().do_GET()
        worker = self.path.startswith('/monsterborn/sw')
        body = (game.ROOT / ('sw.js' if worker else 'index.html')).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'text/javascript' if worker else 'text/html')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body.replace(build.encode(), version.encode()))


def run(browser):
    global version
    ctx = browser.new_context(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
    page = ctx.new_page()
    # A normal first visit after deployment, without manually calling update().
    game.OLD, game.mode = '36a94d8', 'old'
    page.goto(game.URL)
    page.wait_for_function('!!navigator.serviceWorker.controller')
    assert 'phase13-01' in page.inner_text('#build')
    nav = []
    page.on('framenavigated', lambda f: nav.append(f.url) if f == page.main_frame else None)
    game.mode = 'release'
    page.reload()
    page.wait_for_function("v=>document.querySelector('#build')?.textContent.includes(v)", arg=build)
    page.wait_for_timeout(800)
    assert page.locator('[name=monsterborn-build]').get_attribute('content') == build
    assert len(nav)==2, nav  # Visit and one automatic reload.
    page.fill('#pn', 'Laurel')
    page.tap('#nw button')
    for _ in range(5):
        page.tap('#dlg')
    ctx.set_offline(True)
    page.wait_for_timeout(350)
    nav.clear()
    version = build+'-next'
    ctx.set_offline(False)
    page.wait_for_selector('#updateGame')
    assert page.inner_text('#updateGame') == 'Update available, tap to reload'
    assert not nav
    page.tap('#updateGame')
    page.wait_for_selector('#cont')
    assert version in page.inner_text('#build') and len(nav)==1, nav
    page.tap('#cont')
    page.wait_for_function("hname.textContent==='Laurel'")
    ctx.close()
    version = build
    print('Phase 13 first navigation, in-game banner and save before reload OK')
    ctx = browser.new_context(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errors = game.listen(page)
    page.set_default_timeout(15000)
    ev = page.evaluate
    wait = page.wait_for_function
    game.OLD, game.mode = '3838071', 'old'
    page.goto(game.URL)
    wait('!!navigator.serviceWorker.controller')
    page.fill('#pn', 'Juniper')
    page.tap('#nw button')
    for _ in range(5):
        page.tap('#dlg')
    page.tap('#bMenu')
    page.tap('#sv')
    stored = f"localStorage.getItem('{game.SAVE}')"
    initial = ev(stored)
    ctx.set_offline(True)
    page.wait_for_timeout(350)
    assert page.reload().from_service_worker
    page.tap('#cont')
    wait("hname.textContent==='Juniper'")
    page.tap("#bMenu")
    ctx.set_offline(False)
    game.OLD = '2f8493f'
    ev("""async()=>{const r=await navigator.serviceWorker.ready
       const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener("controllerchange",()=>resolve(),{once:true}))
       await r.update();await changed}""")
    wait("navigator.serviceWorker.controller.state==='activated'")
    wait("async()=> (await caches.keys()).length===1 && (await caches.keys())[0].endsWith('phase12f-01')")
    assert ev(stored) == initial
    page.reload()
    page.tap('#cont')
    wait("hname.textContent==='Juniper'")
    page.keyboard.down('d')
    page.wait_for_timeout(220)
    page.keyboard.up('d')
    nav = []
    page.on('framenavigated', lambda f: nav.append(f.url) if f == page.main_frame else None)
    wait("offlineState.textContent.includes('Saved')")
    game.mode = 'release'
    ctx.set_offline(True)
    page.wait_for_timeout(350)
    ctx.set_offline(False)
    page.wait_for_selector('#updateGame', timeout=25000)
    assert page.inner_text('#updateGame') == 'New version ready — tap to update'
    page.screenshot(path=game.OUT / 'upgrade.png')
    ev("()=>{window.write=Storage.prototype.setItem; Storage.prototype.setItem=()=>{throw Error('full')}}")
    page.tap('#updateGame')
    assert 'Save failed' in page.inner_text('#updateGame')
    assert not nav and ev(stored) == initial
    ev('()=>{Storage.prototype.setItem=window.write}')
    page.tap('#updateGame')
    page.wait_for_selector('#cont')
    assert version in page.inner_text('#build')
    assert page.title()=='Monsterborn: Fang to Crown'
    saved = ev(stored)
    assert saved != initial and len(nav) == 1, nav
    ctx.set_offline(True)
    page.wait_for_timeout(350)
    assert page.reload().from_service_worker and ev(stored) == saved
    page.tap('#cont')
    wait("hname.textContent==='Juniper'")
    page.tap('#bMenu')
    page.tap('#tt')
    saved = ev(stored)
    nav.clear()
    version = build+'-title'
    ctx.set_offline(False)
    wait("document.querySelector('#build')?.textContent.includes('-title')")
    page.wait_for_timeout(800)
    assert len(nav) == 1 and saved == ev(stored), nav
    assert not errors, errors
    print('Cached Phase 11 to 12F to candidate, resume, reconnect, failed save, retry, single reload, offline continue and title update OK')
    ctx.close()


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', 0), Deploy)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    game.URL = f'http://127.0.0.1:{server.server_port}/monsterborn/'
    with sync_playwright() as p:
        run(p.chromium.launch(executable_path=shutil.which('chromium')))
