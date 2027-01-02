"""Run with old and new extracted package roots, or two disposable builds.
TWE_CHROMIUM selects a local Chromium executable. This is a worker and
storage regression, not a rendered playthrough or a physical-device test.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import argparse
import os
import json
import time

GAME = 'through-wild-eyes-visual-overhaul'
KEY = 'twe-visual-overhaul-save'
OTHER = 'unrelated-game-offline'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('old', type=Path)
parser.add_argument('new', type=Path)
args = parser.parse_args()
versions = [json.loads((directory/GAME/'manifest.json').read_text())['build']
            for directory in (args.old, args.new)]
assert versions[0] != versions[1]


class Local(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.endswith('/hold.html'):
            self.send_response(200)
            self.send_header('Content-Type','text/html')
            self.end_headers()
            self.wfile.write(b'<!doctype html><title>Holding previous edition</title>')
            return
        self.directory = str(self.server.root)
        super().do_GET()

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def run(b, server):
    ctx = b.new_context(viewport={'width': 390, 'height': 700}, has_touch=True, is_mobile=True)
    ctx.set_default_timeout(240000)
    url = f'http://127.0.0.1:{server.server_port}/{GAME}/'
    errors = []

    def tab():
        p = ctx.new_page()
        p.on('pageerror', lambda e: errors.append(str(e)))
        return p

    original = tab()
    # Use a small same-origin page as a controlled old tab. This permits
    # old and new workers to be tested without competing 3D renderers.
    original.goto(url+'hold.html')
    original.evaluate("""async v=>{
      await navigator.serviceWorker.register('sw.js?v='+v);
      await navigator.serviceWorker.ready;
    }""", versions[0])
    original.wait_for_function('!!navigator.serviceWorker.controller')
    seed = {'schema':5, 'current':'cockatoo','settings':{'audio':{'master':0,'calls':.45,'music':.31}},
            'species':{'cockatoo':{'wild':{'story':{'step':'fly','seed':818},
                                           'lostFeather':{'version':1,'friend':'Cloud','step':'reply','clue':True}}},
                       'flyingfox':{'wild':{'story':{'step':'depart','seed':516}},'story':{'dusk':{'wins':4}}}}}
    original.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[KEY,seed])
    original.evaluate('key=>caches.open(key).then(()=>true)',OTHER)
    server.root = args.new
    original.reload()
    assert original.evaluate('navigator.serviceWorker.controller.scriptURL').endswith('?v='+versions[0])
    update = tab()
    update.goto(url+'?q=low',wait_until='domcontentloaded')
    assert update.evaluate('TWE.build') == versions[1]
    for _ in range(450):
        actual = original.evaluate('''async ()=>{
          const r=await navigator.serviceWorker.getRegistration();
          return [r.active,r.waiting].map(w=>w && new URL(w.scriptURL).searchParams.get('v'));
        }''')
        if actual==versions or actual[0]==versions[1]:
            break
        time.sleep(.4)
    assert versions == actual, actual
    print('Old tab active, queued update',actual,flush=True)
    original.close()
    # The personal menu migrates missing defaults when it closes. Let it
    # finish loading so the test covers both its save and guest isolation.
    update.wait_for_function('window.TWE?.tReady || window.TWE?.failed',timeout=240000)
    assert update.evaluate('Boolean(TWE.tReady) && !TWE.failed')
    update.close()
    # Observe activation from outside the worker scope. Opening the next game
    # too early can race the old service worker on a busy browser.
    monitor = tab()
    monitor.goto(f'http://127.0.0.1:{server.server_port}/hold.html')
    for _ in range(300):
        status = monitor.evaluate("""async url=>{
            const r=await navigator.serviceWorker.getRegistration(url);
            return [r?.active?.scriptURL,r?.active?.state];
        }""",url)
        if status[0] and status[0].endswith('?v='+versions[1]) and status[1]=='activated':
            break
        time.sleep(.2)
    assert status[0] and status[0].endswith('?v='+versions[1]) and status[1]=='activated',status
    print('Activated',status,flush=True)
    before_guest = monitor.evaluate('key => localStorage.getItem(key)', KEY)
    personal = json.loads(before_guest)
    # Check all seeded progress and preferences before the guest enters.
    # Extra settings from a normal schema migration are allowed here only.
    def contains_seed(actual, expected):
        if isinstance(expected, dict):
            for key, item in expected.items():
                contains_seed(actual[key], item)
        else:
            assert actual == expected, (actual, expected)

    contains_seed(personal, seed)
    print('Personal menu closed, all seeded values intact',flush=True)
    monitor.close()
    server.shutdown()
    server.server_close()
    ctx.set_offline(True)
    guest = tab()
    # Software shader compilation can take longer than an unattended visit.
    # This migration test uses the staff idle-off option. Test resets explicitly.
    r=guest.goto(url+'?exhibit=1&q=low&staff=1&idle=0',wait_until='domcontentloaded')
    assert r.from_service_worker
    print('Station entry',guest.evaluate('[TWE.build,document.getElementById("ldStatus").textContent,navigator.serviceWorker.controller?.scriptURL]'),flush=True)
    assert guest.evaluate('TWE.build') == versions[1]
    guest.wait_for_function("window.TWE?.failed || document.getElementById('st-night') || document.getElementById('fallback').classList.contains('on')",timeout=45000)
    assert guest.locator('#st-night').count(),guest.locator('body').inner_text()[:380]
    caches = guest.evaluate('caches.keys()')
    assert OTHER in caches and not any(versions[0] in x for x in caches), caches
    assert guest.evaluate('async()=>{try{await fetch("/cannot-be-cached");return false;}catch{return true;}}')
    guest.locator('#stAccess').tap()
    guest.locator('[data-setting=mute]').tap()
    guest.locator('#stResume').tap()
    guest.locator('#st-feather').tap()
    guest.locator('#objHead').filter(has_text='Meet Pip').wait_for()
    assert guest.evaluate('__twe.save.settings.audio.master') == 0
    print('Guest ready',flush=True)
    guest.locator('#bAuto').tap()
    guest.wait_for_selector('#bAuto[aria-pressed=true]')
    assert guest.evaluate('__twe.feather.shared===null && __twe.animal.state==="perch"')
    print('Guide on, first decision still pending',flush=True)
    guest.locator('#bMenu').tap()
    guest.locator('#stExit').tap()
    with guest.expect_navigation():
        guest.locator('#stEnd').tap()
    guest.locator('#st-night').wait_for()
    assert 'staff=' not in guest.url and 'idle=60' in guest.url, guest.url
    # A guest must not change even one byte of the personal profile.
    assert guest.evaluate('key => localStorage.getItem(key)', KEY) == before_guest
    print('Offline station muted, Guide respected opening choice, reset preserved personal profile',flush=True)
    guest.close()
    p=tab()
    r=p.goto(url+'?q=low&mode=story&adventure=lostFeather&autostart=1',wait_until='domcontentloaded')
    assert r.from_service_worker
    p.locator('#objHead').filter(has_text='Listen for Pip').wait_for()
    state=p.evaluate("k=>JSON.parse(localStorage.getItem(k))",KEY)
    for species in seed['species']:
        assert state['species'][species]['wild']['story']==seed['species'][species]['wild']['story']
    cp=state['species']['cockatoo']['wild']['lostFeather']
    assert cp['partner']=='pip-1' and cp['step']=='answer'
    assert state['species']['flyingfox']['story']['dusk']['wins']==4
    for key, value in seed['settings']['audio'].items():
        assert state['settings']['audio'][key]==value
    assert p.evaluate('__twe.feather.assist===false')
    assert not errors, errors
    print('PASS offline personal return at step 5, earlier stories, mixer, unrelated cache and four prior wins intact')


if __name__=='__main__':
    ThreadingHTTPServer.request_queue_size=128
    with ThreadingHTTPServer(('127.0.0.1',0),Local) as server, sync_playwright() as pw:
        server.root=args.old
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('TWE_CHROMIUM'),
                                 args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-gpu-compositing'])
        try:
            run(browser,server)
        finally:
            browser.close()
            server.shutdown()
