"""Low Free Roam chase and first-person views, using real controls and a fixed clock."""
import base64
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1]
out = os.getenv("TWE_SHOTS")
with sync_playwright() as api:
    browser = getattr(api, engine).launch(executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [])
    page = browser.new_page(is_mobile=True, has_touch=True, service_workers="block",
        viewport=dict(width=390, height=844))
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:220]) if m.type == "error" else None)
    instrument(page)
    if "--webgl1" in sys.argv:
        page.add_init_script("""const context = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(k,...args){
            return k==='webgl2'?null:context.call(this,k,...args);
          };""")
    page.goto(os.getenv("TWE_URL", "http://localhost:3000/through-wild-eyes/"))
    js = page.evaluate

    def tap(*names):
        for name in names:
            page.tap("#" + name)

    def step(t):
        return js("""t=>{
            let state;
            for(let i=0; i<Math.round(t*20); i++) state=sim.step(.05);
            return state[0];
        }""",t)

    def view(name):
        labels, points, before, after, image = js("""()=>{
            const pair=companions();
            function render(show){
                for(const animal of pair) animal.visible=show;
                sim.capture();
                const info=park.renderer.info.render;
                return [info.calls,info.triangles];
            }
            const before=render(false), after=render(true);
            return [pair.map(a=>a.name),pair.map(a=>a.position.clone().project(sim.camera).toArray()),
                before,after,park.renderer.domElement.toDataURL("image/jpeg",.94).split(",")[1]];
        }""")
        print(animal,name,[[round(x,2),round(y,2)] for x,y,z in points],before,after)
        assert labels == [label] * 2
        if out:
            (Path(out)/f"{animal}-{name}.jpg").write_bytes(base64.b64decode(image))
        assert -0.9 < points[0][0] < -0.15 and 0.15 < points[1][0] < 0.9
        assert all(abs(y)<0.8 and -1<z<1 for x,y,z in points)
        assert 0 < after[0]-before[0] <= 10 and 0 < after[1]-before[1] <= 8000

    js("()=>{window.companions=()=>park.scene.children.filter(a=>a.visible && a.name.endsWith(' companion'))}")
    tap("settings")
    page.select_option("#quality","0")
    tap("ok","roam")
    for animal,label,rest in (("cockatoo","Cockatoo companion","Perched"),("fox","Flying fox companion","Hanging")):
        page.set_viewport_size(dict(width=390,height=844))
        tap(animal)
        page.wait_for_selector("#hud[data-state=" +rest+ "]")
        page.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
        assert js("loadedQuality===0")
        if "--webgl1" in sys.argv:
            assert js("!park.renderer.capabilities.isWebGL2")
        assert step(.1)==rest and not js("companions().length")
        saved=js("JSON.stringify(simulation.snapshot())")
        page.keyboard.down("Space")
        assert step(1.8)=="Flying"
        view("portrait")
        page.keyboard.up("Space")
        assert step(.75)=="Gliding"
        view("glide")
        tap("camera")
        step(.8)
        view("portrait-first")
        tap("camera")
        page.set_viewport_size(dict(width=1024,height=768))
        page.wait_for_function("world.width>world.height")
        step(.95)
        view("tablet")
        page.keyboard.down("d")
        step(.75)
        view("turn")
        page.keyboard.up("d")
        tap("camera")
        step(.95)
        assert js("sim.step(0)[8]")
        view("first")
        tap("camera","perch")
        assert step(16)==rest
        assert js("companions().length===2")
        assert js("JSON.stringify(simulation.snapshot())")==saved
        tap("pause","home")
    tap("living","cockatoo")
    page.wait_for_selector("#hud[data-state=Perched]")
    tap("flap")
    assert step(1.5)=="Gliding" and not js("companions().length")
    assert not errors, errors
    print(engine,"paired flights and returns PASS")
    browser.close()
