"""Unmodified game, every species and mode, real taps or desktop clicks, two viewports."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

engine=sys.argv[1]
url=os.getenv("TWE_URL","http://localhost:3000/through-wild-eyes/")
screens=os.getenv("TWE_SHOTS")
with sync_playwright() as api:
    b=getattr(api,engine).launch(executable_path=os.getenv(engine.upper()),
            args=["--enable-unsafe-swiftshader"] if engine=="chromium" else [])
    errors=[]
    for mobile in (True,False):
        size=dict(width=390,height=844) if mobile else dict(width=1280,height=720)
        p=b.new_page(is_mobile=mobile,has_touch=mobile,viewport=size,device_scale_factor=1)
        p.set_default_timeout(60000)
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.on("console",lambda m:errors.append(m.text[:200]) if m.type=="error" else None)
        p.goto(url)
        press=p.tap if mobile else p.click
        def shot(name):
            if screens:
                if name!="menu":
                    # WebKit can present the previous animal for the first compositor frame.
                    start=p.evaluate("park.renderer.info.render.frame")
                    p.wait_for_function("n=>park.renderer.info.render.frame>=n+4",arg=start)
                path=Path(screens)
                path.mkdir(exist_ok=True,parents=True)
                p.screenshot(path=str(path/(( "phone-" if mobile else "desktop-")+name+".jpg")),quality=90)
        p.wait_for_selector("#cockatoo")
        shot("menu")
        for mode in (["roam","living","life","survival","adventure"] if mobile else ["roam"]):
            press("#"+mode)
            for animal in ["cockatoo","fox","duck"]:
                press("#"+animal)
                if mode=="survival":
                    press("#intensities button[value=normal]")
                    press("#ok")
                if mode in ["life","adventure"]:
                    p.wait_for_selector("#briefing")
                    press("#ok")
                p.wait_for_selector("#hud[data-species="+animal+"][data-state]")
                p.wait_for_function("active && park.renderer.info.render.frame>1 && !sheet.open")
                assert p.is_hidden("#chapter")== (mode in ["living","roam"])
                assert p.is_hidden("#needs")== (mode=="roam")
                assert p.evaluate("a=>prefs.animal===a && !failed",animal)
                if mode=="roam":
                    p.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
                    shot(animal)
                    if not mobile:
                        p.keyboard.press("c")
                        p.wait_for_function("document.getElementById('camera').textContent.includes('1st')")
                        p.keyboard.press("c")
                        p.keyboard.press("Space")
                        p.wait_for_selector('#hud[data-state=Flying],#hud[data-state=Gliding],#hud[data-state="Water run"]')
                if mode=="living" and p.is_visible("#skipLesson"): press("#skipLesson")
                if mode=="adventure" and animal=="duck":shot("river-route")
                if mode=="survival" and animal=="fox":
                    p.set_viewport_size(dict(width=844,height=390))
                    p.wait_for_function("world.width>world.height")
                    shot("landscape")
                    p.set_viewport_size(size)
                    p.wait_for_function("world.width<world.height")
                for key in ["pause","stick","flap","cue","chapter"]:
                    box=p.locator("#"+key).bounding_box()
                    if box:
                        assert box["x"]>=-1 and box["y"]>=-1 and box["x"]+box["width"]<=size["width"]+1 and box["y"]+box["height"]<=size["height"]+1, (key,box)
                print(engine,mobile,mode,animal,p.evaluate("[park.renderer.info.render.calls,park.renderer.info.render.triangles]"))
                press("#pause")
                press("#home")
                assert not errors,errors
        p.close()
    b.close()
