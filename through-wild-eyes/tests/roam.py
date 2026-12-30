"""Unmodified Low tablet runtime. Check nearby actors, rotation and Free Roam offline."""
import os, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Uncached(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

engine = sys.argv[1]
url = os.getenv("TWE_URL")
server = None
if not url:
    # Disconnect the actual origin. WebKit's network emulation can block
    # navigations before they reach the service worker.
    game = Path(os.getenv("TWE_GAME", Path(__file__).resolve().parents[1])).resolve()
    server = ThreadingHTTPServer(("127.0.0.1",0), partial(Uncached,directory=str(game.parent)))
    Thread(target=server.serve_forever,daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/{game.name}/"
with sync_playwright() as pw:
    browser = getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine=="chromium" else [])
    ctx = browser.new_context(viewport=dict(width=768,height=1024),is_mobile=True,has_touch=True,
        device_scale_factor=2,user_agent="Mozilla/5.0 (iPad; CPU OS 15_8_7 like Mac OS X) AppleWebKit/605.1.15 Version/15.6 Mobile/15E148 Safari/604.1")
    p = ctx.new_page()
    p.add_init_script('Object.defineProperty(navigator,"maxTouchPoints",{get:()=>5})')
    p.set_default_timeout(85000)
    errors = []
    p.on("pageerror", lambda e:errors.append(str(e)))
    p.on("console", lambda m:errors.append(m.text[:180]) if m.type=="error" else None)
    p.goto(url)
    def tap(*names):
        for name in names:
            p.tap("#"+name)
    def visible(name, count=1):
        p.wait_for_function("""([name,count])=>park.scene.children.filter(o=>o.name===name &&
            o.visible && (!o.isInstancedMesh || o.count>0)).length===count""",arg=[name,count])
    def swimmers(count=1):
        for name in ("River ducks", "River ducklings", "Swimming wakes"):
            visible(name, count)
    def companions(animal=None):
        visible("Cockatoo companion", 2 if animal=="cockatoo" else 0)
        visible("Flying fox companion", 2 if animal=="fox" else 0)
    def settled(animal):
        companions(animal)
        p.wait_for_function("document.getElementById('hint').textContent.includes('together')")
    def verify(animal):
        p.wait_for_selector("#hud[data-species="+animal+"][data-state]")
        assert p.is_hidden("#chapter") and p.is_hidden("#needs")
        assert p.evaluate("loadedQuality===0 && !prefs.living && !guide.tired && !trip")
        assert p.evaluate("JSON.stringify(simulation.snapshot())")==original
        print(animal,p.evaluate("[park.renderer.info.render.calls,park.renderer.info.render.triangles]"))
    p.wait_for_selector("#roam")
    assert p.input_value("#quality")=="0"
    tap("roam","cockatoo")
    p.wait_for_selector("#hud[data-state=Perched]")
    original = p.evaluate("JSON.stringify(simulation.snapshot())")
    verify("cockatoo")
    companions()
    tap("callFlock")
    settled("cockatoo")
    visible("Foraging cockatoo")
    visible("Path visitors")
    swimmers(0)
    tap("pause","spots button:nth-child(2)")
    swimmers()
    tap("flap")
    p.wait_for_selector("#hud[data-state=Gliding]")
    companions("cockatoo")
    swimmers()
    tap("perch")
    p.wait_for_selector("#hud[data-state=Perched]")
    settled("cockatoo")
    tap("pause","home","fox")
    verify("fox")
    tap("callFlock")
    settled("fox")
    visible("Foraging flying fox")
    visible("Path visitors")
    swimmers()
    tap("pause")
    p.select_option("#light","night")
    tap("ok")
    visible("Path visitors",0)
    visible("Foraging flying fox")
    tap("flap")
    p.wait_for_selector("#hud[data-state=Gliding]")
    companions("fox")
    swimmers()
    p.set_viewport_size(dict(width=1024,height=768))
    p.wait_for_function("world.width>world.height")
    companions("fox")
    tap("pause","home","duck")
    verify("duck")
    companions()
    assert p.is_hidden("#callFlock")
    swimmers()
    visible("Duckling",0)
    visible("Path visitors")
    tap("cue")
    visible("Duckling",2)
    swimmers()
    assert p.evaluate("guide.canLaunch()")
    tap("flap")
    p.wait_for_selector("#hud[data-state=Gliding]")
    visible("Duckling",0)
    swimmers()
    companions()
    p.wait_for_function("document.getElementById('offlineStatus').textContent.startsWith('Ready offline')")
    tap("pause")
    if server:
        server.shutdown()
        server.server_close()
    else:
        ctx.set_offline(True)
    response = p.reload()
    assert response.ok and (server or response.from_service_worker)
    tap("cockatoo")
    verify("cockatoo")
    tap("callFlock")
    settled("cockatoo")
    visible("Path visitors")
    visible("Foraging cockatoo")
    tap("pause","spots button:nth-child(2)")
    swimmers()
    tap("flap")
    p.wait_for_selector("#hud[data-state=Gliding]")
    companions("cockatoo")
    tap("pause","home","duck")
    verify("duck")
    companions()
    swimmers()
    visible("Duckling",0)
    assert not errors, errors
    print(engine,browser.version,"Free Roam Low and offline PASS")
    browser.close()
