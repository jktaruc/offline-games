"""Player input against the regular menu and HUD. Fixed physics clock for predictable turns."""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1] if len(sys.argv)>1 else "chromium"
with sync_playwright() as api:
    b = getattr(api, engine).launch(executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine=="chromium" else [])
    ctx = b.new_context(is_mobile=True, has_touch=True, viewport=dict(width=390,height=844),
                        service_workers="block")
    p = ctx.new_page()
    p.set_default_timeout(45000)
    instrument(p)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto("http://localhost:3000/through-wild-eyes/")
    def tap(key):
        p.tap("#"+key)
    def screenshot(name):
        if os.getenv("TWE_SHOTS"):
            folder = Path(os.environ["TWE_SHOTS"])
            folder.mkdir(parents=True,exist_ok=True)
            p.screenshot(path=str(folder/(engine+"-"+name+".jpg")),quality=89)
    def step(n=1):
        return p.evaluate("""n=>{let result;for(let i=0;i<n;i++)result=sim.step(.05);return result}""",n)
    def drag(key,dx,dy):
        box=p.locator("#"+key).bounding_box()
        x=box['x']+box['width']/2
        y=box['y']+box['height']*.56
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x+dx,y+dy,steps=4)
        step(5)
        p.mouse.up()
    def fit(keys):
        for key in keys:
            a=p.locator("#"+key).bounding_box()
            assert a and a['x']>=-1 and a['y']>=-1 and a['x']+a['width']<=p.viewport_size['width']+1 and a['y']+a['height']<=p.viewport_size['height']+1, (key,a,p.viewport_size)
    p.wait_for_selector("#cockatoo.recommended")
    for w,h in [(1280,720),(768,1024),(1024,768),(320,568),(568,320),(844,390),(390,844)]:
        p.set_viewport_size(dict(width=w,height=h))
        fit(["life","survival","adventure","living","roam","cockatoo","fox","duck","guide","settings"])
        if w in (390,844,320,1280):screenshot("menu"+str(w))
    tap("settings")
    for key in ["simple","left","reduced"]:p.check("#"+key)
    tap("ok")
    for animal in ["cockatoo","fox","duck"]:
        tap(animal)
        p.wait_for_selector("#lesson")
        step()
        p.evaluate("sim.capture()")
        screenshot("intro-"+animal)
        assert "Drag" in p.inner_text("#instruction")
        drag("world",38,7)
        fit(["lesson","skipLesson","flap","stick"])
        assert p.evaluate("prefs.simple && prefs.reduced && prefs.left")
        if animal=="duck":
            drag("stick",0,-35)
            tap("cue")
            step(40)
        else:
            tap("flap")
            step(3)
            drag("stick",42,0)
            assert step(18)[0]=="Gliding"
            assert ("Perch" if animal=="cockatoo" else "Hang") in p.inner_text("#instruction")
            tap("perch")
            for k in range(24):
                if step(5)[0] in ["Perched","Hanging"]:break
        assert p.is_hidden("#lesson"), (animal,p.inner_text("#instruction"))
        print(animal,p.inner_text("#hint"))
        tap("pause")
        tap("home")
    p.reload()
    p.wait_for_selector("#cockatoo")
    assert p.evaluate("prefs.lessons===7")
    tap("settings")
    tap("replayLessons")
    tap("ok")
    tap("cockatoo")
    tap("skipLesson")
    assert p.is_hidden("#lesson")
    tap("pause")
    tap("home")
    tap("roam")
    tap("fox")
    assert p.is_hidden("#lesson") and p.is_hidden("#needs")
    assert not errors,errors
    print(engine,"PASS")
    b.close()
