"""Serve v1.1-input2, update in the same scope, then launch v0.2 offline."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import subprocess,tempfile,shutil,os
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as directory:
    os.chdir(directory)
    game=Path('offline-games/run-baboy-run')
    game.mkdir(parents=True)
    for file in ('index.html','game.js','style.css','three.min.js','manifest.webmanifest','sw.js'):
        (game/file).write_bytes(subprocess.check_output(['git','show','0eec840:run-baboy-run/'+file],cwd=base))
    # Simulate a returning phone with a fresh HTTP cache entry at the
    # bundle's stable URL, even though the worker revision has changed.
    shutil.copy(game/'game.js',game/'fiesta.js')
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
        def end_headers(self):
            self.send_header('Cache-Control','max-age=600' if self.path.endswith('/fiesta.js') else 'no-store')
            super().end_headers()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(server.server_port)+'/'+str(game)+'/'
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-webgl'])
        ctx=b.new_context()
        page=ctx.new_page()

        page.goto(url)

        # The old production shell auto-registers only on HTTPS.
        page.evaluate("""async()=>{
         localStorage.setItem('ronin-baboy-best-v1','{"seconds":32.8,"dodges":2}')
         await caches.open('ronin-neighbour')
         await (await fetch('./fiesta.js')).arrayBuffer()
         await navigator.serviceWorker.register('./sw.js')
         await navigator.serviceWorker.ready
        }""")
        assert 'ronin-baboy-v1.1-input2' in page.evaluate('caches.keys()')
        for name in ('index.html','style.css','fiesta.js','sw.js','manifest.webmanifest'):shutil.copy(base/name,game/name)
        shutil.copytree(base/'assets',game/'assets')
        page.evaluate("navigator.serviceWorker.ready.then(reg=>reg.update()).then(()=>true)")
        page.wait_for_function("async()=> (await caches.keys()).some(k=>k.startsWith('ronin-baboy-v02-'))")

        page.close()
        page=ctx.new_page()
        page.goto(url+'manifest.webmanifest')
        page.wait_for_function("async()=> !(await caches.keys()).includes('ronin-baboy-v1.1-input2')")
        assert page.evaluate("caches.has('ronin-neighbour')")

        ctx.set_offline(True)
        page.goto(url+'?v=next')
        page.wait_for_selector('#start')
        assert page.inner_text('#best')=='32.8s'
        assert page.evaluate("fetch('./fiesta.js').then(r=>r.arrayBuffer()).then(b=>b.byteLength)") == (base/'fiesta.js').stat().st_size
        page.click('#start')
        page.wait_for_selector('#dash')
        print('PASS old worker → current worker → offline start, other cache and save intact')
    server.shutdown()
