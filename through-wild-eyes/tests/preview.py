"""Smoke-test the isolated release shell, play each species and reopen without a network."""
import os
import sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

url = sys.argv[1]
assert urlparse(url).path.endswith("/through-wild-eyes-beta/")
game = Path(__file__).resolve().parents[1]
with sync_playwright() as api:
    browser = api.chromium.launch(
        executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader"]
    )
    p = browser.new_page(is_mobile=True, has_touch=True, viewport=dict(width=390, height=844))
    p.set_default_timeout(90000)
    errors = []
    p.on("pageerror", lambda exc: errors.append(str(exc)))
    p.on("console", lambda m: errors.append(m.text[:180]) if m.type=="error" else None)
    p.on("response", lambda r: print(r.status,r.url) if r.status>=400 else None)
    p.on("requestfailed",lambda r: print(r.failure,r.url))
    response = p.goto(url, wait_until="domcontentloaded")
    assert response.ok and response.body()==(game/"index.html").read_bytes()
    # Use the page's actual connection for the worker too. Playwright's separate
    # APIRequestContext can resolve a different address or bypass a browser proxy.
    worker = p.evaluate("""async () => {
        const r = await fetch(new URL('sw.js',location.href), {cache:'no-store'});
        if (!r.ok) throw Error('Worker HTTP ' + r.status);
        return await r.text();
    }""")
    assert worker.encode()==(game/"sw.js").read_bytes()
    p.wait_for_function("document.getElementById('offlineStatus').textContent.startsWith('Ready offline')")
    print("Verified entry page, worker and complete offline manifest")
    assert p.evaluate("prefKey==='through-wild-eyes-beta.v2' && !!navigator.serviceWorker.controller")
    for animal in ("cockatoo","fox","duck"):
        p.tap("#"+animal)
        p.wait_for_selector("#hud[data-species="+animal+"][data-state]")
        if p.is_visible("#skipLesson"):
            p.tap("#skipLesson")
        if animal=="duck":
            p.tap("#cue")
            p.wait_for_function("book.duck.meals===1")
        else:
            p.tap("#flap")
            p.wait_for_selector('#hud[data-state=Flying],#hud[data-state=Gliding]')
        print(animal,p.evaluate("[hud.dataset.state,park.renderer.info.render.calls]"))
        p.tap("#pause")
        p.tap("#home")
    assert p.evaluate("!!localStorage.getItem(prefKey) && !localStorage.getItem('through-wild-eyes.v2')")
    p.context.set_offline(True)
    assert p.reload().from_service_worker
    p.tap("#duck")
    p.wait_for_selector("#hud[data-state=Swimming]")
    assert p.evaluate("book.duck.meals===1 && !failed")
    assert not errors, errors
    print("Verified offline Duck checkpoint with no console or page errors")
    browser.close()
