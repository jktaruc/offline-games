"""Deterministic route, flock, resource and culling checks using the real park."""

import base64
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1] if len(sys.argv) > 1 else "chromium"
out = Path(__file__).resolve().parents[1] / "docs" / "benchmark"
with sync_playwright() as api:
    browser = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    page = browser.new_page(
        is_mobile=True, has_touch=True, service_workers="block",
        viewport=dict(width=390, height=844),
    )
    page.set_default_timeout(50000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:160]) if m.type == "error" else None)
    instrument(page)
    page.goto("http://localhost:3000/through-wild-eyes/")
    js = page.evaluate

    def tap(*ids):
        for id in ids:
            page.locator("#" + id).tap()

    def start(animal):
        tap(animal)
        page.wait_for_selector('#hud[data-species="' + animal + '"]')
        page.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
        js("sim.step(0)")

    def step(t):
        js("""t=>{for(let i=0;i<Math.round(t*20);i++) sim.step(.05)}""", t)

    def capture(name, camera=None):
        info, raw = js("""angles=>{
            if (angles==="flier") {
                const flier=actors().find(a=>a.name.startsWith("Foraging"));
                const at=flier.position;
                const offset=new THREE.Vector3(.8,.42,-1.34).applyAxisAngle(new THREE.Vector3(0,1,0),flier.rotation.y);
                sim.camera.position.copy(at).add(offset);
                sim.camera.lookAt(at);
            } else if(angles){
                const [x,y,z,a,b,c] = angles;
                sim.camera.position.set(x,y,z);
                sim.camera.lookAt(a,b,c);
            }
            sim.capture();
            return [park.renderer.info.render,park.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]];
        }""", camera)
        print(name, info["calls"], info["triangles"])
        if "--capture" in sys.argv:
            (out / (name + ".jpg")).write_bytes(base64.b64decode(raw))

    start("cockatoo")
    js("""()=>{
      window.actors = () => park.scene.children.filter(a=>a.visible && /^(Path visitors|Foraging )/.test(a.name));
      window.flock = () => actors().filter(a=>a.name==='Foraging cockatoo');
      window.nearTree = id => flock().every(a=>a.position.distanceTo(park.perches[id].pos)<8);
    }""")
    assert js("actors().length===3 && flock().length===2 && nearTree(0)")
    assert js("guide.branch.id===0 && document.getElementById('time').textContent.includes('Rich crop')")
    capture("flock-start")
    tap("food")
    step(3)
    assert js("guide.branch.id===0")
    step(2)
    assert js("document.getElementById('hint').textContent.includes('Footsteps')")
    if "--capture" in sys.argv:
        js("sim.capture()")
        page.screenshot(path=str(out / "flock-hud.jpg"), quality=94)
    step(4)
    assert js("guide.branch.id===3 && simulation.minutes===438")
    assert js("simulation.available(forageSites.find(f=>f.id===0))")
    print("Walker passed, seed tree 0 → berries 3")
    step(1.5)
    capture("path-visitors", [245, 16.7, 229, 250.2, 16.3, 234.3])
    step(2)
    assert js("flock().length===2 && nearTree(3)")
    capture("flock-route", "flier")
    tap("food")
    step(.05)
    assert js("guide.branch.id===0")
    step(12)
    assert js("flock().length===2 && nearTree(0)")
    tap("cue")
    step(1.3)
    assert js("simulation.animal.meals===1 && simulation.ready[0]-simulation.minutes===120")
    js("sim.reset(23);sim.step(0)")
    assert js("actors().length===0")
    tap("pause", "home")
    start("fox")
    assert js("actors().length===1 && actors()[0].name==='Foraging flying fox'")
    capture("fox-forager", "flier")
    tap("cue")
    step(1.3)
    assert js("simulation.animal.pollen===1 && simulation.ready[1]-simulation.minutes===90")
    js("simulation.minutes=1200")
    step(.6)
    assert js("actors().every(a=>a.name!=='Path visitors')")
    tap("pause", "home", "roam")
    start("cockatoo")
    assert js("actors().length===0")
    assert not errors, errors
    print(engine, "PASS")
    browser.close()
