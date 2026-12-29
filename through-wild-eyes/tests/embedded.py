"""Real cross-origin game frame. Serve the repository on localhost:3000 first."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
from threading import Thread

from playwright.sync_api import sync_playwright


class Parent(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html")
        self.end_headers()
        self.wfile.write(b"""<!doctype html>
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <style>*{margin:0;border:none}iframe{width:100vw;height:100vh}</style>
            <iframe name="game" src="http://localhost:3000/through-wild-eyes/"></iframe>""")


# Serve the parent from loopback too. Chromium may classify a synthetic
# response as a public page and block the request to the local game.
with ThreadingHTTPServer(("127.0.0.1", 0), Parent) as server, sync_playwright() as api:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = api.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                  args=["--enable-unsafe-swiftshader"])
    try:
        page = browser.new_page(viewport=dict(width=390, height=844),
                                is_mobile=True, has_touch=True)
        page.set_default_timeout(60000)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        game = page.frame(name="game")
        storage = game.evaluate("""() => {
          try { localStorage.getItem('probe'); return 'available' }
          catch (error) { return error.name }
        }""")
        print("Embedded storage policy", storage)
        game.tap("#roam")
        game.tap("#duck")
        game.wait_for_selector("#hud[data-state=Swimming]")
        page.set_viewport_size(dict(width=844, height=390))
        game.tap("#flap")
        game.wait_for_selector('#hud[data-state="Water run"], #hud[data-state=Flying], #hud[data-state=Gliding]')
        assert not errors, errors
        print("Embedded swim, rotation and launch PASS")
    finally:
        browser.close()
        server.shutdown()
