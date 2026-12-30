"""Controlled Low river flight. Compare identical views with and without swimmers."""
import base64
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from driver import instrument

engine = sys.argv[1]
out = os.getenv("TWE_SHOTS")
with sync_playwright() as api:
    browser = getattr(api, engine).launch(
        executable_path=os.getenv(engine.upper()),
        args=["--enable-unsafe-swiftshader"] if engine == "chromium" else [],
    )
    page = browser.new_page(
        is_mobile=True, has_touch=True, service_workers="block",
        viewport=dict(width=1024, height=768),
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text[:250]) if m.type == "error" else None)
    instrument(page)
    page.goto(os.getenv("TWE_URL", "http://localhost:3000/through-wild-eyes/"))

    def tap(*ids):
        for name in ids:
            page.tap("#" + name)

    tap("settings")
    page.select_option("#quality", "0")
    tap("ok", "roam")
    for animal in ("cockatoo", "fox"):
        tap(animal)
        page.wait_for_selector("#hud[data-species=" + animal + "]")
        page.wait_for_function("park.scene.userData.coat.uniforms.ready.value===1")
        tap("pause", "spots button:nth-child(2)", "flap")
        state = page.evaluate("""()=>{
            const seconds = prefs.animal === "cockatoo" ? 1.7 : 2.7;
            for (let i=0; i<Math.round(seconds*20); i++) sim.step(.05);
            return sim.step(0);
        }""")
        print(animal, state[:4])
        assert state[0] == "Gliding"
        for view in ("chase", "overhead", "close"):
            before, after, groups, image = page.evaluate("""view=>{
                const meshes = ["River ducks","River ducklings","Swimming wakes"]
                    .map(name=>park.scene.getObjectByName(name));
                if (!meshes.every(m=>m.visible && m.count)) throw Error("Missing river family");
                const [adults, chicks, wakes] = meshes;
                const groups = adults.count/2;
                if (chicks.count!==3*groups || wakes.count!==5*groups) throw Error("Incomplete family");
                // Frame the upstream family using its first adult's local axes.
                if(view!=="chase"){
                    const matrix=new THREE.Matrix4(), at=new THREE.Vector3();
                    for(let i=0;i<adults.count;i+=2){
                        adults.getMatrixAt(i,matrix);
                        at.setFromMatrixPosition(matrix);
                        if (at.x>185 && at.x<220) break;
                    }
                    const aim = new THREE.Vector3(.35,0,.95).applyMatrix4(matrix);
                    if(view==="overhead"){
                        const dir = sim.position.clone().sub(aim).normalize();
                        sim.camera.position.copy(sim.position).addScaledVector(dir,1.7);
                        sim.camera.position.y+=.80;
                    }else sim.camera.position.set(-1.8,1.45,.38).applyMatrix4(matrix);
                    sim.camera.lookAt(aim);
                    sim.camera.updateMatrixWorld();
                }
                function profile(visible) {
                    for(const m of meshes) m.visible=visible;
                    sim.capture();
                    const info=park.renderer.info.render;
                    return [info.calls,info.triangles];
                }
                const before=profile(false), after=profile(true);
                return [before,after,groups,park.renderer.domElement.toDataURL("image/jpeg",.94).split(",")[1]];
            }""", view)
            print(view, groups, before, after)
            assert after[0] == before[0] + 3 and after[1] > before[1]
            if out:
                (Path(out) / f"river-{animal}-{view}.jpg").write_bytes(base64.b64decode(image))
        tap("pause", "home")
    assert not errors, errors
    browser.close()
