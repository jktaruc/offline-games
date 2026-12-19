"""Real, unmodified WebGL run under Playwright touch emulation."""

from playwright.sync_api import sync_playwright
import os, sys

URL = os.getenv("TWE_URL", "http://localhost:3000/through-wild-eyes/")
engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
with sync_playwright() as api:
    browser = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    print(engine, browser.version)
    ctx = browser.new_context(
        is_mobile=True,
        has_touch=True,
        viewport=dict(width=390, height=844),
        device_scale_factor=0.65,
    )
    p = ctx.new_page()
    p.set_default_timeout(85000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console", lambda m: errors.append(m.text[:120]) if m.type == "error" else None
    )
    p.goto(URL)

    def tap(id):
        p.locator("#" + id).tap()

    def status(animal, state):
        p.wait_for_selector(f'#hud[data-species="{animal}"][data-state="{state}"]')

    def sample():
        return p.evaluate(
            """async()=>{let stamps=[];for(let i=0;i<11;i++) stamps.push(await new Promise(requestAnimationFrame)); return {hz:Math.round(100000/(stamps[10]-stamps[0]))/10,pixels:[document.getElementById('world').width,document.getElementById('world').height],...park.renderer.info.render}}"""
        )

    p.evaluate(
        """()=>{for(const k of ['ppark-stamps','ppark-v3-wild','wild-park-trail-best-v1'])localStorage.setItem(k,'sentinel')}"""
    )
    tap("roam")
    tap("guide")
    tap("ok")
    tap("settings")
    assert p.input_value("#quality") == "1"
    p.locator("#left").check()
    p.locator("#reduced").check()
    tap("ok")
    tap("fox")
    status("fox", "Hanging")
    print(
        "First grip, navigation ms",
        p.evaluate("Math.round(performance.now())"),
        sample(),
    )
    assert p.locator("#stick").bounding_box()["x"] > 180
    tap("camera")
    p.wait_for_function("document.querySelector('#camera span').innerText==='1st'")
    tap("flap")
    status("fox", "Gliding")
    p.set_viewport_size(dict(width=844, height=390))
    tap("camera")
    p.wait_for_function("document.querySelector('#camera span').innerText==='3rd'")
    tap("perch")
    status("fox", "Hanging")
    print("Dusk drop, camera changes, glide and hanging OK")
    tap("pause")
    tap("showMap")
    p.wait_for_selector("#map")
    tap("ok")
    p.select_option("#light", "night")
    tap("spots button:nth-child(3)")
    status("fox", "Hanging")
    assert p.evaluate("park.scene.fog.color.getHex()") == 0x4A6487
    tap("pause")
    tap("home")
    tap("cockatoo")
    status("cockatoo", "Perched")
    print("Cockatoo switch, daylight", sample())
    tap("flap")
    status("cockatoo", "Gliding")
    tap("land")
    status("cockatoo", "Landed")
    tap("flap")
    tap("perch")
    status("cockatoo", "Perched")
    assert p.evaluate(
        """['ppark-stamps','ppark-v3-wild','wild-park-trail-best-v1'].every(k=>localStorage.getItem(k)==='sentinel')"""
    )
    assert not errors, errors
    print("Touch launch, landing, perch and save isolation OK")
    if engine == "chromium":
        p.wait_for_function("navigator.serviceWorker.controller?.state==='activated'")
        assert p.evaluate(
            "async()=>!!await caches.match(new URL('materials/canopy-lite.webp',document.baseURI))"
        )
        ctx.set_offline(True)
        p.reload()
        tap("settings")
        assert p.locator("#left").is_checked()
        p.select_option("#quality", "0")
        tap("ok")
        tap("fox")
        status("fox", "Hanging")
        assert p.evaluate("loadedQuality") == 0
        p.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
        tap("pause")
        tap("home")
        tap("cockatoo")
        status("cockatoo", "Perched")
        p.wait_for_function("park.scene.userData.coat.uniforms.pipReady.value===1")
        tap("pause")
        tap("home")
        tap("living")
        tap("cockatoo")
        status("cockatoo", "Perched")
        p.wait_for_function("park.scene.userData.coat.uniforms.pipReady.value===1")
        tap("cue")
        p.wait_for_function("simulation.animal.meals===1")
        tap("pause")
        tap("home")
        tap("adventure")
        tap("fox")
        p.wait_for_selector("#briefing")
        tap("ok")
        status("fox", "Hanging")
        assert p.is_visible("#chapter")
        tap("pause")
        tap("home")
        tap("life")
        tap("fox")
        p.wait_for_selector("#briefing")
        tap("ok")
        status("fox", "Hanging")
        assert p.evaluate("trip.kind==='life' && trip.index===0")
        tap("pause")
        tap("home")
        tap("survival")
        tap("cockatoo")
        p.wait_for_selector("#intensities button")
        tap("ok")
        status("cockatoo", "Perched")
        p.wait_for_function("park.scene.userData.coat.uniforms.pipReady.value===1")
        assert p.evaluate("trip.kind==='survival' && trip.days===0")
        print(
            "Airplane reload, preferences, Low, both animals, feeding and all five modes OK"
        )
        assert not errors, errors
    p.evaluate("world.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))")
    p.wait_for_selector("#error")
    assert p.inner_text("#ok") == "Retry"
    ctx.close()
    for case in ("webgl", "failed-grid"):
        p = browser.new_page(service_workers="block")
        if case == "webgl":
            p.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
        else:
            p.route("**/relief.bin", lambda r: r.abort())
        p.goto(URL)
        p.click("#cockatoo")
        p.wait_for_selector("#error")
        assert p.is_visible("#low") and p.is_visible("#error a")
        print(case, "fallback OK")
        p.close()
    browser.close()
