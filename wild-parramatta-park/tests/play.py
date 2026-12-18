"""Run beside a static server on :3000 from the repository root.
Playwright phone emulation. No physical device claims.
"""

import os
import sys
from playwright.sync_api import sync_playwright

URL = os.getenv("FLIGHT_URL", "http://localhost:3000/wild-parramatta-park/")
engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"

with sync_playwright() as api:
    browser = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    print(engine, browser.version)
    ctx = browser.new_context(
        device_scale_factor=0.58,
        is_mobile=True,
        has_touch=True,
        viewport=dict(width=390, height=844),
    )
    page = ctx.new_page()
    page.set_default_timeout(60000)
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on(
        "console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None
    )
    page.goto(URL)
    page.locator("#guide").tap()
    page.wait_for_selector("#tips")
    page.locator("#ok").tap()
    page.evaluate("localStorage.setItem('ppark-stamps','[\"bath\"]')")
    page.locator("#play").tap()
    page.wait_for_selector("#hud[data-state=Perched]")
    print("Started", page.inner_text("#readout").splitlines()[0])
    page.locator("#camera").tap()
    page.wait_for_function("document.querySelector('#camera').innerText.trim()==='1st'")
    page.locator("#flap").tap()
    page.wait_for_selector("#hud[data-state=Gliding]")
    page.set_viewport_size(dict(width=844, height=390))
    page.locator("#camera").tap()
    page.wait_for_function("document.querySelector('#camera').innerText.trim()==='3rd'")
    page.locator("#land").tap()
    print("After land tap", page.inner_text("#readout"), page.inner_text("#hint"))
    page.wait_for_selector("#hud[data-state=Landed]")
    print("Glide, views and landing OK")
    page.locator("#flap").tap()
    page.locator("#perch").tap()
    page.wait_for_selector("#hud[data-state=Perched]")
    page.locator("#pause").tap()
    page.locator("#spots button:nth-child(2)").tap()
    page.wait_for_function(
        "document.querySelector('#hint').textContent.includes('River')"
    )
    assert page.evaluate("localStorage.getItem('ppark-stamps')") == '["bath"]'
    print("Perch, pause, travel, isolated save OK", errs)
    assert page.is_hidden("#mission")
    page.locator("#pause").tap()
    page.locator("#home").tap()
    page.locator("#trail").tap()
    page.wait_for_selector("#mission[data-step='1']")
    assert "Fly above" in page.inner_text("#mission")
    page.locator("#flap").tap()
    page.wait_for_selector("#mission[data-step='2']")
    page.locator("#pause").tap()
    assert page.is_hidden("#spots") and page.locator("#checklist .done").count() == 1
    page.locator("#restart").tap()
    page.wait_for_selector("#mission[data-step='1']")
    page.set_viewport_size(dict(width=390, height=844))
    page.locator("#pause").tap()
    page.locator("#switchRoam").tap()
    page.wait_for_selector("#hud[data-mode='roam']")
    assert page.is_hidden("#mission") and page.is_hidden("#waypoint")
    assert page.evaluate("localStorage.getItem('ppark-stamps')") == '["bath"]'
    print("Trail from title, flyover, progress, restart and return to Free Roam OK")
    assert not errs, errs
    if engine == "chromium":
        page.wait_for_function("navigator.serviceWorker.controller!==null")
        page.wait_for_function(
            "async()=>!!await caches.match(new URL('materials/canopy-lite.webp',document.baseURI))"
        )
        ctx.set_offline(True)
        page.reload()
        page.locator("#play").tap()
        page.wait_for_selector("#hud[data-state=Perched]")
        page.locator("#pause").tap()
        page.locator("#startTrail").tap()
        page.wait_for_selector("#mission[data-step='1']")
        print("Both modes offline OK")
        assert not errs, errs
    ctx.close()
    for case in ["webgl", "grid"]:
        page = browser.new_page(service_workers="block")
        if case == "webgl":
            page.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
        else:
            page.route("**/relief.bin", lambda r: r.abort())
        page.goto(URL)
        page.click("#play")
        page.wait_for_selector("#error")
        assert page.inner_text("#ok") == "Retry"
        print(case, "retry OK")
        page.close()
    browser.close()
