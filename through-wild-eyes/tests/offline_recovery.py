"""Warm Low tablet recovery. Disconnect the origin without relying on browser offline emulation."""

import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Uncached(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        # Require the worker's explicit Cache Storage entries for the second load.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
root = Path(__file__).resolve().parents[2]
with sync_playwright() as api:
    browser = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    page = browser.new_page(
        viewport=dict(width=768, height=1024), device_scale_factor=2, has_touch=True, is_mobile=True,
        user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 "
                   "(KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1",
    )
    page.add_init_script('Object.defineProperty(navigator,"maxTouchPoints",{get:()=>5})')
    page.set_default_timeout(65000)
    errors = []
    page.on("pageerror", lambda e: errors.append(e.stack or str(e)))

    handler = partial(Uncached, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        page.goto(f"http://127.0.0.1:{server.server_port}/through-wild-eyes/")
        page.wait_for_function("navigator.serviceWorker.controller?.state==='activated'")
        assert page.evaluate("async()=>!!await caches.match(new URL('startup.js',location.href))")
        assert page.input_value("#quality") == "0"
        page.tap("#duck")
        page.wait_for_selector("#hud[data-state=Swimming]")
        page.tap("#cue")
        page.wait_for_function("book.duck.meals===1")
        page.tap("#pause")
        server.shutdown()

    print(engine, browser.version, "Origin shut down", page.evaluate("caches.keys()"))
    page.reload()
    page.set_viewport_size(dict(width=1024, height=768))
    page.tap("#duck")
    page.wait_for_selector("#hud[data-state=Swimming]")
    assert page.evaluate("loadedQuality===0 && book.duck.meals===1 && world.width>world.height")
    page.tap("#flap")
    page.wait_for_selector("#hud[data-state=Gliding]")
    page.tap("#land")
    page.wait_for_selector("#hud[data-state=Swimming]")
    page.tap("#pause")
    page.tap("#options")
    assert page.input_value("#quality") == "0"
    page.tap("#ok")
    page.tap("#ok")
    page.wait_for_function("active && book.duck.flights>0 && !sheet.open")
    page.evaluate("world.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))")
    page.wait_for_selector("#error")
    with page.expect_navigation():
        page.tap("#low")
    page.wait_for_selector("#hud[data-state=Swimming]")
    assert page.evaluate("active && loadedQuality===0 && book.duck.meals===1 && book.duck.flights>0")
    # HUD visibility can precede presentation. Sample the river inside a live frame.
    page.wait_for_function("""() => {
        if (park.renderer.info.render.frame < 8) return false;
        const gl = park.renderer.getContext(), pixels = new Uint8Array(16 * 4);
        gl.readPixels(world.width >> 1, world.height >> 1, 16, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return pixels.some((component, i) => i % 4 !== 3 && component > 20);
    }""")
    if os.getenv("TWE_SHOTS"):
        out = Path(os.environ["TWE_SHOTS"])
        out.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(out / f"{engine}-offline.jpg"), quality=85, scale="css")
    print("Offline restart PASS", page.evaluate("[book.duck.meals,book.duck.flights,world.width,world.height]"))
    assert not errors, errors
    browser.close()
