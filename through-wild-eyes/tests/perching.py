"""Free Roam calls, shared branch landings and departures at a fixed physics rate."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1]
out = os.getenv("TWE_SHOTS")
with sync_playwright() as api:
    browser = getattr(api, engine).launch(executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [])
    p = browser.new_page(is_mobile=True, has_touch=True, service_workers="block",
        viewport=dict(width=390, height=844))
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on("console", lambda m: errors.append(m.text[:220]) if m.type=="error" else None)
    instrument(p)
    if "--webgl1" in sys.argv:
        p.add_init_script("""const context=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(k,...args){
                return k==="webgl2"?null:context.call(this,k,...args);
            };""")
    p.goto(os.getenv("TWE_URL","http://localhost:3000/through-wild-eyes/"))
    js = p.evaluate
    def tap(*names):
        for name in names:
            p.tap("#"+name)
    def step(seconds):
        return js("""s=>{let state;
          for(let k=0;k<Math.round(20*s);k++) state=sim.step(.05);
          return state[0];
        }""",seconds)
    def shot(label):
        data=js("""()=>{
          sim.capture();
          const info=park.renderer.info.render;
          return [info.calls,info.triangles,guests().map(g=>g.position.clone().project(sim.camera).toArray())];
        }""")
        print(id,label,data[:2],[[round(x,2),round(y,2)] for x,y,z in data[2]])
        if out:
            js("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
            p.screenshot(path=str(Path(out)/f"{id}-{label}.jpg"),quality=93)
    def together():
        assert js("""()=>{
          if(sim.contact<0 || guests().length!==2) return false;
          const b=park.perches[sim.contact];
          return guests().every((g,i)=>{
            const pos=b.pos.clone().addScaledVector(b.out,i?.35:-.35);
            pos.y+=wildlife[prefs.animal].grip*g.scale.y;
            return g.position.distanceTo(pos)<.001;
          });
        }""")
    js("""()=>{
        window.guests=()=>park.scene.children.filter(o=>o.visible && o.name.endsWith(" companion"));
        const chirp=audio.chirp;
        window.calls=[];
        audio.chirp=(kind,volume,pitch)=>{
            if(pitch) calls.push([kind,pitch]);
            chirp(kind,volume,pitch);
        };
    }""")
    tap("settings")
    p.select_option("#quality","0")
    tap("ok","roam")
    for id,rest in (("cockatoo","Perched"),("fox","Hanging")):
        p.set_viewport_size(dict(width=390,height=844))
        tap(id)
        p.wait_for_selector("#hud[data-state="+rest+"]")
        p.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
        assert step(.1)==rest and p.is_visible("#callFlock")
        saved=js("JSON.stringify(simulation.snapshot())")
        assert js("guests().length===0")
        js("calls.length=0")
        tap("callFlock")
        box=p.locator("#callFlock").bounding_box()
        p.touchscreen.tap(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        step(.25)
        shot("call")
        step(.9)
        shot("arrive")
        step(1.15)
        together()
        assert js("calls")==[[id,.88],[id,1.04],[id,.78]]
        shot("portrait")
        step(1.8)
        p.set_viewport_size(dict(width=1024,height=768))
        p.wait_for_function("world.width>world.height")
        step(1.25)
        shot("tablet")
        p.keyboard.press("e")
        step(1.5)
        together()
        assert js("calls.length===6")
        tap("flap")
        step(.2)
        shot("leave")
        assert step(2.2)=="Gliding"
        tap("callFlock")
        step(1.5)
        assert js("calls.length===9 && guests().length===2")
        shot("flight")
        tap("perch")
        assert step(14)==rest
        together()
        shot("return")
        assert js("JSON.stringify(simulation.snapshot())")==saved
        tap("pause","home")
    tap("duck")
    step(.15)
    assert js("guests().length===0") and p.is_hidden("#callFlock")
    tap("pause","home","living","cockatoo")
    step(.15)
    assert js("guests().length===0") and p.is_hidden("#callFlock")
    assert not errors,errors
    print(engine,"PASS")
    browser.close()
