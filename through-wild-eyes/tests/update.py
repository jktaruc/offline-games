"""Install, reject a mixed release, upgrade once and restore a real published checkpoint."""
import json, os, shutil, subprocess, sys, tempfile
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

class Fresh(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def end_headers(self):
        self.send_header("Cache-Control","no-store")
        super().end_headers()

game=Path(__file__).resolve().parents[1]
engine=sys.argv[1]
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    root=Path(folder)
    for d in ("parramatta-park-v2","wild-parramatta-park"):
        (root/d).symlink_to(game.parent/d,target_is_directory=True)
    # Use only the reviewed release's tracked web assets on a disposable origin.
    previous=root/"through-wild-eyes"
    previous.mkdir()
    for f in game.iterdir():
        if f.suffix in [".html",".webp",".js",".css"] and f.name not in ("waterways.js","startup.js"):
            (previous/f.name).write_bytes(subprocess.check_output(
                ["git","show","213ec76:through-wild-eyes/"+f.name],cwd=game))
    stage=root/"through-wild-eyes-beta"
    subprocess.run([sys.executable,game/"tests/release.py","--check","--stage",stage],check=True)
    sw=stage/"sw.js"
    good=sw.read_text()
    sw.write_text(good.replace('const name = "', 'const name = "previous-'))
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Fresh,directory=folder))
    Thread(target=server.serve_forever,daemon=True).start()
    origin=f"http://127.0.0.1:{server.server_port}/"
    browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine=="chromium" else [])
    p=browser.new_page(is_mobile=True,has_touch=True,viewport=dict(width=390,height=844))
    p.set_default_timeout(50000)
    js=p.evaluate
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(origin+previous.name+"/")
    p.tap("#duck")
    p.wait_for_selector("#hud[data-state=Swimming]")
    p.tap("#cue")
    p.wait_for_function("book.duck.meals===1")
    p.tap("#pause")
    p.wait_for_function("navigator.serviceWorker.controller?.state==='activated'")
    production=js("localStorage.getItem('through-wild-eyes.v2')")
    assert json.loads(production)["progression"]["duck"]["meals"]==1
    caches=js("caches.keys()")
    p.goto(origin+stage.name+"/?v=before")
    p.wait_for_function("document.querySelector('#offlineStatus')?.textContent.includes('Ready offline')")
    assert js("book.duck.meals===0 && !localStorage.getItem('through-wild-eyes-beta.v2')")
    p.tap("#book")
    p.set_input_files("#saveFile",dict(name="published.json",mimeType="application/json",buffer=production.encode()))
    with p.expect_navigation(wait_until="domcontentloaded"):
        p.tap("#replaceSave")
    p.wait_for_selector("#duck")
    assert js("book.duck.meals===1")
    print("Published 213ec76 Duck import and storage isolation PASS")
    # A material mismatch in a required file must leave the current cache usable.
    css=stage/"flight.css"
    original=css.read_bytes()
    css.write_bytes(original+b"/* partial deployment */")
    sw.write_text(good.replace('const name = "', 'const name = "mixed-'))
    js("async()=>{await (await navigator.serviceWorker.ready).update()}")
    p.wait_for_function("$('offlineStatus').textContent.includes('incomplete')")
    assert js("async()=>!(await navigator.serviceWorker.ready).waiting")
    print("Mixed core refused PASS")
    css.write_bytes(original)
    print("Launching Life Story")
    p.tap("#life")
    p.tap("#duck")
    p.wait_for_selector("#briefing")
    p.tap("#ok")
    p.tap("#cue")
    p.wait_for_function("trip.index===1")
    p.tap("#pause")
    p.tap("#options")
    print("Saved first story meal",js("storageOK"))
    sw.write_text(good)
    js("async()=>{await (await navigator.serviceWorker.ready).update()}")
    p.wait_for_selector("#applyBuild")
    print("Waiting install verified",js("$('offlineStatus').textContent"))
    if os.getenv("TWE_SHOTS"):
        p.screenshot(path=str(Path(os.environ["TWE_SHOTS"])/"update.jpg"),quality=90)
    nav=[]
    p.on("framenavigated",lambda f:nav.append(f.url) if f==p.main_frame else None)
    with p.expect_navigation(wait_until="domcontentloaded"):
        p.tap("#applyBuild")
        print("Apply requested")
    p.wait_for_selector("#briefing")
    print("After reload",js("""async()=>[navigator.serviceWorker.controller?.state,(await navigator.serviceWorker.ready).active?.state,document.getElementById('offlineStatus').textContent,await caches.keys()]"""))
    p.wait_for_function("navigator.serviceWorker.controller?.state==='activated'", timeout=22000)
    print("Resumed",nav)
    assert js("trip.id==='duck' && trip.index===1 && book.duck.meals===2")
    assert js("localStorage.getItem('through-wild-eyes.v2')")==production
    assert js("sessionStorage.getItem(restartKey)===null")
    current=js("caches.keys()")
    assert set(caches).issubset(current) and not any("previous-" in k or "mixed-" in k for k in current),current
    assert len(nav)==1,nav
    assert not errors,errors
    print(engine,"Single activation, session restore and production cache preserved PASS")
    browser.close()
    server.shutdown()
