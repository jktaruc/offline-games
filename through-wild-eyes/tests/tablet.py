"""WebKit desktop-UA iPad layout, plus Chromium WebGL 1 fallback. No physical device."""

import os, sys
from playwright.sync_api import sync_playwright

engine = sys.argv[1] if len(sys.argv) > 1 else "webkit"
with sync_playwright() as api:
    b = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    p = b.new_page(
        viewport={"width": 768, "height": 1024},
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
        service_workers="block",
        user_agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1",
    )
    p.set_default_timeout(60000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console", lambda m: errors.append(m.text[:230]) if m.type == "error" else None
    )
    p.add_init_script('Object.defineProperty(navigator,"maxTouchPoints",{get:()=>5})')
    if engine == "chromium":
        p.add_init_script("""const context = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(k,...args){
          return k==='webgl2'?null:context.call(this,k,...args);
        };""")
    p.goto("http://localhost:3000/through-wild-eyes/")

    def tap(id):
        p.locator("#" + id).tap()

    def layout(ids):
        for id in ids:
            box = p.locator("#" + id).bounding_box()
            assert (
                box
                and box["x"] >= 0
                and box["y"] >= 0
                and box["x"] + box["width"] <= p.viewport_size["width"] + 1
                and box["y"] + box["height"] <= p.viewport_size["height"] + 1
            ), (id, box)

    assert p.input_value("#quality") == "0"
    layout(["living", "roam", "cockatoo", "fox", "settings"])
    tap("living")
    tap("cockatoo")
    p.wait_for_selector("#hud[data-state=Perched],#error")
    assert p.is_hidden("#error"), (errors, p.inner_text("#error"))
    layout(["stick", "cue", "camera", "flap", "sleep", "needs"])
    data = p.evaluate(
        """()=>({q:loadedQuality,gl2:park.renderer.capabilities.isWebGL2,width:world.width,height:world.height,draws:park.renderer.info.render.calls,triangles:park.renderer.info.render.triangles})"""
    )
    p.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
    print(engine, b.version, data, errors)
    p.wait_for_function("park.scene.userData.coat.uniforms.pipReady.value===1")
    assert data["q"] == 0 and data["width"] * data["height"] <= 235000
    if engine == "chromium":
        assert not data["gl2"]
    tap("flap")
    p.wait_for_selector("#hud[data-state=Gliding]")
    p.set_viewport_size({"width": 1024, "height": 768})
    p.wait_for_function("world.width>world.height")
    layout(["stick", "cue", "camera", "flap", "land", "needs"])
    tap("perch")
    p.wait_for_selector("#hud[data-state=Perched]")
    tap("pause")
    tap("showMap")
    layout(["map", "ok"])
    tap("ok")
    tap("home")
    tap("fox")
    p.wait_for_selector("#hud[data-state=Hanging]")
    print(
        "Hanging",
        p.evaluate(
            "[park.renderer.info.render.calls,park.renderer.info.render.triangles]"
        ),
    )
    tap("flap")
    p.wait_for_selector("#hud[data-state=Gliding]")
    tap("land")
    p.wait_for_selector("#hud[data-state=Hanging]")
    tap("pause")
    tap("home")
    tap("adventure")
    tap("cockatoo")
    p.wait_for_selector("#briefing")
    layout(["steps", "ok"])
    tap("ok")
    layout(["chapter", "needs", "cue", "flap"])
    tap("cue")
    tap("flap")
    p.wait_for_selector("#hud[data-state=Gliding]")
    tap("cue")
    p.wait_for_selector("#hud[data-state=Perched]")
    p.wait_for_function(
        "document.querySelector('#actionText').innerText==='Eat berries'"
    )
    tap("cue")
    p.wait_for_function("trip.index===1")
    p.set_viewport_size({"width": 768, "height": 1024})
    p.wait_for_function("world.width<world.height")
    layout(["chapter", "needs", "cue", "camera", "flap"])
    assert not errors, errors
    print("Tablet layout, launch, grip, map, animal switching and first objective PASS")
    b.close()
